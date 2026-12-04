# Mục mua Robux theo rate admin

## Mục tiêu
Khách nhập số tiền và tên Roblox, thấy trước lượng Robux nhận được, rồi mua bằng số dư shop. Admin điều chỉnh rate trong phần cài đặt hiện có và xử lý đơn giao Robux.

## Phạm vi thực hiện
- Thêm khu vực mua Robux trên trang chủ; rate mặc định 150đ/RB, cập nhật trực tiếp từ cài đặt shop. Lượng Robux là số nguyên; nếu số tiền nhập không chia hết cho rate, chỉ trừ đúng giá trị của số Robux nguyên và hiển thị rõ trước khi xác nhận.
- Thêm trường rate Robux vào trang cài đặt admin và kiểm tra rate là số nguyên dương.
- Tạo thao tác mua an toàn phía máy chủ: chỉ tài khoản đăng nhập được đặt, tên Roblox gắn với đơn, trừ số dư và tạo đơn trong cùng giao dịch; dùng trạng thái `paid` và mã VAK hiện có.
- Hoàn thiện phần admin để xem tên Roblox, chuyển đơn sang đang xử lý, nhập thông tin giao và xác nhận đã giao; hiển thị trạng thái cho khách ở lịch sử và chi tiết đơn.
- Cập nhật schema snapshot, quy tắc kiến trúc, roadmap và kiểm thử công thức cụ thể 150.000đ / 150 = 1.000 RB.

## Kỹ thuật
- Dùng `shop_settings` cho rate và `orders` cho đơn; không tạo bảng mới.
- Dùng RPC bảo vệ bằng `auth.uid()` để tính giá, khóa số dư, trừ tiền và tạo đơn nguyên tử; không tin phép tính hay `user_id` từ trình duyệt.
- Giữ việc giao hàng theo các trạng thái đơn hiện có; yêu cầu thông tin giao trước khi đánh dấu đã giao.
