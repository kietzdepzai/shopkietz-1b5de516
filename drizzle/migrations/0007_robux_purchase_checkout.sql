INSERT INTO public.shop_settings (key, value)
VALUES ('robux_rate', '150')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.purchase_robux(p_amount integer, p_roblox_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_rate integer := 150;
  v_robux integer;
  v_charge integer;
  v_username text := btrim(coalesce(p_roblox_username, ''));
  v_order_code text := 'VAK';
  v_order_id uuid;
  v_chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  v_i integer;
  v_balance integer;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Vui lòng đăng nhập để mua Robux');
  END IF;

  IF p_amount IS NULL OR p_amount < 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số tiền không hợp lệ');
  END IF;

  IF v_username !~ '^[A-Za-z0-9_]{3,20}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Tên Roblox phải từ 3 đến 20 ký tự, chỉ gồm chữ, số hoặc dấu gạch dưới');
  END IF;

  SELECT CASE
    WHEN value ~ '^[1-9][0-9]{0,8}$' THEN value::integer
    ELSE 150
  END
  INTO v_rate
  FROM public.shop_settings
  WHERE key = 'robux_rate';

  IF NOT FOUND THEN
    v_rate := 150;
  END IF;

  v_robux := floor(p_amount::numeric / v_rate)::integer;
  IF v_robux < 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số tiền tối thiểu là ' || v_rate || 'đ');
  END IF;

  v_charge := v_robux * v_rate;

  SELECT balance INTO v_balance
  FROM public.profiles
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy tài khoản shop');
  END IF;

  IF v_balance < v_charge THEN
    RETURN jsonb_build_object('success', false, 'error', 'Số dư không đủ. Cần ' || v_charge || 'đ');
  END IF;

  FOR v_i IN 1..12 LOOP
    v_order_code := v_order_code || substr(v_chars, floor(random() * 36 + 1)::integer, 1);
  END LOOP;

  INSERT INTO public.orders (user_id, product_name, product_category, price, account_info, order_code, status)
  VALUES (
    v_user_id,
    'Robux ' || v_robux::text || ' RB - @' || v_username,
    'Robux',
    v_charge,
    NULL,
    v_order_code,
    'paid'
  )
  RETURNING id INTO v_order_id;

  UPDATE public.profiles
  SET balance = balance - v_charge
  WHERE user_id = v_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_code', v_order_code,
    'robux_amount', v_robux,
    'rate', v_rate,
    'requested_amount', p_amount,
    'total_price', v_charge,
    'unused_amount', p_amount - v_charge
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purchase_robux(integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_robux(integer, text) TO authenticated;