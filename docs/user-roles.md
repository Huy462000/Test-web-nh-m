# Vai trò người dùng Trekaholic

_Viết 2026-12-27 (Phần 5), khớp với code hiện tại. Danh sách vai trò lấy từ REQUIREMENTS.md mục 3; quyền chi tiết theo BR-09, BR-12 (`docs/BUSINESS_RULES.md`)._

Vai trò lưu ở cột `nguoi_dung.vai_tro`: `khach`, `dieu_hanh`, `quan_tri`, `marketing`. Khách chưa đăng nhập không có tài khoản.
Quyền **thật** do API kiểm tra (`requireLogin`, `requireRole`, kiểm tra chủ đơn trong service). Menu và trang trong trình duyệt chỉ ẩn/hiện cho tiện, vì file HTML ai cũng mở được.

## 1. Tóm tắt

| Vai trò | Giá trị | Tạo tài khoản bằng cách nào | Vào được |
|---|---|---|---|
| Khách chưa đăng nhập | – | – | Trang công khai |
| Khách hàng | `khach` | Tự đăng ký ở `/dang-ky` | Trang công khai + trang tài khoản |
| Nhân viên điều hành và tư vấn | `dieu_hanh` | Quản trị tạo ở `/quan-tri/nguoi-dung` (mật khẩu tạm) | Nhóm "Vận hành" của trang quản trị |
| Marketing | `marketing` | Quản trị tạo (mật khẩu tạm) | Nhóm "Nội dung" của trang quản trị |
| Quản trị hệ thống | `quan_tri` | Tài khoản mẫu / Quản trị khác đổi vai trò | Toàn bộ |

- Mỗi nhân viên dùng tài khoản riêng. Tài khoản do Quản trị tạo nhận **mật khẩu tạm 12 ký tự (chỉ hiện 1 lần)**; lần đăng nhập đầu phải đổi mật khẩu ở `/doi-mat-khau` trước khi dùng chức năng khác (BR-09).
- Tài khoản bị khóa (F24) bị đăng xuất ngay ở request tiếp theo và không đăng nhập lại được.

## 2. Khách chưa đăng nhập
- Xem trang chủ, danh sách tour, bộ lọc, chi tiết tour kèm số chỗ trống và đánh giá (F01–F03).
- Đọc giới thiệu, chính sách, câu hỏi thường gặp, tin tức (F04).
- Đăng ký, đăng nhập, quên mật khẩu (F05, F06).
- Gửi yêu cầu tư vấn ở `/tu-van` (F07) – tối đa 3 lần / 10 phút.
- Thêm tour vào giỏ hàng; bấm tiếp tục thì phải đăng nhập (BR-08).

## 3. Khách hàng (`khach`)
Tất cả quyền của khách chưa đăng nhập, cộng thêm:
- Hồ sơ cá nhân, đổi mật khẩu – `/tai-khoan` (F08).
- Đặt tour: giỏ hàng → thông tin người đi + tick miễn trừ → giữ chỗ 15 phút – `/gio-hang`, `/dat-tour`, `/xac-nhan-don` (F09–F11, F39, F40). _Thanh toán VNPay chưa làm (Bước 7)._
- Xem **chỉ đơn của mình**, tự hủy đơn đang chờ thanh toán – `/don-hang`, `/don-hang-chi-tiet` (F13).
- Gửi yêu cầu hủy/dời đơn đã xác nhận, trước ngày khởi hành (F14, BR-10).
- Lịch sử tour đã đi + đánh giá đơn hoàn thành – `/lich-su-tour` (F13, F15, BR-11).
- Được giảm 5% tiền vé nếu đã có ít nhất 1 đơn hoàn thành (F42, BR-04).

## 4. Nhân viên điều hành và tư vấn (`dieu_hanh`)
Vào `/quan-tri/`, chỉ thấy nhóm menu **Vận hành**:

| Mục | Được làm | Không được làm |
|---|---|---|
| Tổng quan `/quan-tri/` | Xem số liệu nhanh | – |
| Tour `/quan-tri/tour` | Xem danh sách, chi tiết | Thêm, sửa, ẩn, xóa, tải ảnh (chỉ Quản trị) |
| Đợt khởi hành `/quan-tri/lich-khoi-hanh` | Mở / đóng / hoãn đợt, sửa số chỗ và số khách tối thiểu, tải CSV người đi (F26, F27) | Tạo đợt, đổi ngày/giá, hủy cả đợt (chỉ Quản trị) |
| Đơn hàng `/quan-tri/don-hang` | Xem đơn, chuyển "Hoàn thành", ghi nhận đã hoàn tiền (F23) | – |
| Yêu cầu hủy/dời `/quan-tri/yeu-cau` | Duyệt hủy, duyệt dời, từ chối kèm lý do (F32) | – |
| Tư vấn `/quan-tri/tu-van` | Đổi trạng thái, ghi chú nội bộ (F31) | – |

Không vào được: Người dùng, Thống kê, Bài viết, Banner, Đánh giá (API trả 403).

## 5. Marketing (`marketing`)
Vào `/quan-tri/`, được chuyển thẳng sang Bài viết; chỉ thấy nhóm menu **Nội dung**:
- Bài viết `/quan-tri/bai-viet`, `/quan-tri/bai-viet-sua`: thêm, sửa, tải ảnh, ẩn/hiện; không xóa (F34).
- Banner trang chủ `/quan-tri/banner`: thêm, sửa, tải ảnh, bật/tắt, hẹn giờ, xóa (F35).
- Đánh giá `/quan-tri/danh-gia`: ẩn (bắt buộc lý do) / hiện lại (F38).

Mở trang vận hành thì thấy "Trang này không dành cho vai trò Marketing"; mọi API vận hành trả 403 (BR-12).

## 6. Quản trị hệ thống (`quan_tri`)
Toàn bộ quyền của Điều hành và Marketing, cộng thêm:
- Tour: thêm, sửa, ẩn/hiện, xóa (tour đã có đơn chỉ ẩn được), tải ảnh (F20).
- Đợt khởi hành: tạo đợt, đổi ngày và giá, **hủy cả đợt** kèm lý do (F22).
- Người dùng `/quan-tri/nguoi-dung`: tạo tài khoản nhân viên (Điều hành / Marketing / Quản trị), đổi vai trò, khóa (bắt buộc lý do) / mở khóa (F17, F24). Không tự khóa chính mình.
- Thống kê `/quan-tri/thong-ke`: doanh thu, số khách theo tháng (F25).
- Không có trang danh mục riêng (F21 làm một phần): cấp độ cố định theo BR-05, tỉnh/miền nhập trong form tour.

## 7. Tài khoản demo
Tạo bằng `npm run db:reset`, mật khẩu chung = `DEMO_PASSWORD` trong `.env` (xem README): `admin@`, `dieuhanh@`, `marketing@`, `khach1@`, `khach2@trekaholic.local`.

## 8. Ngoài phạm vi
Vai trò Hướng dẫn viên và Đối tác, cổng riêng cho đối tác, nhân viên tạo đơn thay khách (F30) – không làm (REQUIREMENTS mục 2).
