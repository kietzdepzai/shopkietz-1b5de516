import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Coins, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { calculateRobuxPurchase } from "@/lib/robux";
import { useToast } from "@/hooks/use-toast";

const ROBLOX_USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
const formatVND = (amount: number) => amount.toLocaleString("vi-VN") + "đ";

type PurchaseRobuxResult = {
  success?: boolean;
  error?: string;
  order_id?: string;
  order_code?: string;
};

const RobuxPurchaseSection = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [rate, setRate] = useState(150);
  const [amountInput, setAmountInput] = useState("");
  const [robloxUsername, setRobloxUsername] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    let active = true;
    const loadRate = async () => {
      const { data } = await supabase
        .from("shop_settings")
        .select("value")
        .eq("key", "robux_rate")
        .maybeSingle();
      const loadedRate = Number(data?.value);
      if (active && Number.isSafeInteger(loadedRate) && loadedRate > 0) setRate(loadedRate);
    };
    void loadRate();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) {
      setBalance(null);
      return;
    }
    let active = true;
    setBalanceLoading(true);
    supabase.from("profiles").select("balance").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (active) {
        setBalance(data?.balance ?? 0);
        setBalanceLoading(false);
      }
    });
    return () => { active = false; };
  }, [user]);

  const quote = calculateRobuxPurchase(Number(amountInput), rate);
  const cleanUsername = robloxUsername.trim();
  const usernameValid = ROBLOX_USERNAME_PATTERN.test(cleanUsername);
  const canBuy = Boolean(user) && !authLoading && !balanceLoading && quote !== null && usernameValid && !buying && (balance === null || quote.totalPrice <= balance);

  const handlePurchase = async () => {
    if (!user || !quote || !usernameValid) return;
    setBuying(true);
    const { data, error } = await supabase.rpc("purchase_robux", {
      p_amount: Number(amountInput),
      p_roblox_username: cleanUsername,
    });
    const result = data as unknown as PurchaseRobuxResult | null;

    if (error || !result?.success || !result.order_id) {
      toast({
        title: "Chưa thể tạo đơn Robux",
        description: result?.error || "Vui lòng thử lại sau.",
        variant: "destructive",
      });
      setBuying(false);
      return;
    }

    setConfirmOpen(false);
    toast({
      title: "Đặt mua Robux thành công",
      description: `Đơn ${result.order_code || "đã được tạo"} sẽ được admin xử lý.`,
    });
    navigate(`/don-hang/${result.order_id}`);
    setBuying(false);
  };

  return (
    <section id="mua-robux" className="scroll-mt-24">
      <div className="grid gap-6 overflow-hidden rounded-xl border border-primary/25 bg-card p-5 shadow-lg shadow-primary/5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.9fr)] lg:gap-10 lg:p-8">
        <div className="flex flex-col justify-center">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold uppercase text-primary">
            <Coins className="h-5 w-5" /> Mua Robux
          </div>
          <h2 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">Đổi số dư thành Robux</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Nhập số tiền muốn mua và tên Roblox. Hệ thống tự tính Robux theo rate hiện tại; admin sẽ giao vào đúng tài khoản bạn cung cấp.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" /> Đơn được lưu trong lịch sử</span>
            <Link to="/lich-su-mua" className="inline-flex items-center gap-1 text-primary hover:text-foreground">
              Xem đơn hàng <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="space-y-4 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">Rate hiện tại</span>
            <span className="font-display text-lg font-bold text-yellow-500">{formatVND(rate)} / RB</span>
          </div>

          <div className="space-y-2">
            <label htmlFor="robux-amount" className="text-sm font-semibold text-foreground">Số tiền muốn mua</label>
            <div className="relative">
              <Input
                id="robux-amount"
                type="number"
                min={rate}
                step={rate}
                inputMode="numeric"
                value={amountInput}
                onChange={(event) => setAmountInput(event.target.value)}
                placeholder="150000"
                className="pr-12"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">đ</span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="robux-username" className="text-sm font-semibold text-foreground">Tên tài khoản Roblox</label>
            <Input
              id="robux-username"
              value={robloxUsername}
              onChange={(event) => setRobloxUsername(event.target.value)}
              placeholder="Nhập username Roblox"
              autoComplete="off"
              maxLength={20}
            />
            {robloxUsername && !usernameValid && (
              <p className="text-xs text-destructive">Tên Roblox gồm 3–20 chữ cái, số hoặc dấu gạch dưới.</p>
            )}
          </div>

          <div className="border-y border-border py-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">Bạn nhận</span>
              <span className="font-display text-xl font-bold text-primary">
                {quote ? `${quote.robuxAmount.toLocaleString("vi-VN")} RB` : "—"}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">Thực trừ</span>
              <span className="font-bold text-foreground">{quote ? formatVND(quote.totalPrice) : "—"}</span>
            </div>
            {quote && quote.unusedAmount > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">Phần lẻ {formatVND(quote.unusedAmount)} không bị trừ.</p>
            )}
            {amountInput && !quote && (
              <p className="mt-2 text-xs text-muted-foreground">Nhập tối thiểu {formatVND(rate)} để mua 1 RB.</p>
            )}
            {quote && balance !== null && quote.totalPrice > balance && (
              <p className="mt-2 text-xs text-destructive">Số dư hiện tại chưa đủ cho đơn này.</p>
            )}
          </div>

          {user ? (
            <>
              <p className="text-xs text-muted-foreground">
                Số dư: {balanceLoading ? "Đang tải..." : formatVND(balance ?? 0)}
              </p>
              <Button className="w-full gradient-primary text-primary-foreground" disabled={!canBuy} onClick={() => setConfirmOpen(true)}>
                Xác nhận mua Robux <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          ) : authLoading ? (
            <Button className="w-full" disabled><Loader2 className="h-4 w-4 animate-spin" /> Đang kiểm tra tài khoản</Button>
          ) : (
            <Button asChild className="w-full gradient-primary text-primary-foreground">
              <Link to="/dang-nhap">Đăng nhập để mua Robux <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          )}
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={(open) => { if (!buying) setConfirmOpen(open); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-foreground">Xác nhận mua Robux</DialogTitle>
            <DialogDescription>Số dư sẽ được trừ ngay khi tạo đơn. Admin sẽ giao Robux vào tài khoản bên dưới.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 rounded-lg border border-border bg-muted p-4 text-sm">
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Tên Roblox</span><strong className="break-all text-foreground">@{cleanUsername}</strong></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Robux nhận</span><strong className="text-primary">{quote?.robuxAmount.toLocaleString("vi-VN")} RB</strong></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Thực trừ</span><strong className="text-yellow-500">{quote ? formatVND(quote.totalPrice) : "—"}</strong></div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={buying} onClick={() => setConfirmOpen(false)}>Quay lại</Button>
            <Button className="gradient-primary text-primary-foreground" disabled={buying} onClick={() => void handlePurchase()}>
              {buying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
              {buying ? "Đang tạo đơn..." : "Xác nhận và trừ số dư"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default RobuxPurchaseSection;