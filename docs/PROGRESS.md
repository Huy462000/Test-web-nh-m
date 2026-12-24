# Tiến độ dự án Trekaholic

File này ghi lại tiến độ **code** của dự án, cập nhật sau mỗi tính năng làm xong.
Kế hoạch tổng và phân công xem ở `PROJECT_PLAN.md`; thứ tự xây dựng xem ở `docs/ARCHITECTURE.md` mục 8.

Cách ghi:
- Mục mới nhất đặt **trên cùng** trong phần "Nhật ký tính năng".
- Mỗi mục gồm đủ 5 phần: tính năng đã xong, file đã tạo/sửa, quyết định quan trọng, lỗi còn tồn, việc tiếp theo.
- Cập nhật luôn bảng "Tổng quan" và phần "Lỗi còn tồn (tổng hợp)" cho khớp.
- Ghi ngày theo dạng YYYY-MM-DD.

## 1. Tổng quan

Cập nhật lần cuối: 2026-12-24

| Bước (ARCHITECTURE.md mục 8) | Mã chức năng | Trạng thái |
|---|---|---|
| 1. Khung dự án (`package.json`, `src/app.js`, `config/`, `.env.example`) | – | Xong |
| 2. CSDL (`database/trekaholic.sql`, `database/seed.sql`) | – | Chưa làm |
| 3. Giao diện chung (partials, `style.css`) | – | Đang làm |
| 4. Trang khách: trang chủ, danh sách + lọc, chi tiết | F01, F02, F03 | Chưa làm |
| 5. Đăng ký, đăng nhập, quên mật khẩu, hồ sơ | F05, F06, F08 | Chưa làm |
| 6. Giỏ hàng, đặt tour, giữ chỗ | F09, F10, F39, F40 | Chưa làm |
| 7. VNPay, email xác nhận | F12, F41 | Chưa làm |
| 8. Tài khoản: đơn hàng, lịch sử, hủy/dời | F13, F14 | Chưa làm |
| 9. Trang quản trị | F17, F20–F23, F26, F27, F31, F32 | Chưa làm |
| 10. Trang phụ, "Nên có", kiểm thử, rà soát bảo mật | F07, F04, F11, F15, F24, F25, F42… | Chưa làm |

Trạng thái dùng: `Chưa làm` / `Đang làm` / `Xong` / `Xong (còn lỗi)`.

## 2. Lỗi còn tồn (tổng hợp)

| Mã | Mô tả | Chức năng liên quan | Trạng thái |
|---|---|---|---|
| L01 | Chưa so sánh giao diện bằng screenshot với `Frontend-draft/` (chờ nhóm chụp 375/768/1280px) | Giao diện chung | Mở |
| L02 | `public/img/logo.jpg` nặng ~870 KB, nên nén lại (< 50 KB) | Giao diện chung | Mở |

## 3. Việc tiếp theo

- Bước 2 – CSDL: trước khi viết `database/trekaholic.sql`, chốt và cập nhật `docs/DATABASE.md` + BR-03 về giá theo đợt khởi hành (quyết định 2026-12-24).
- Bước 3 – hoàn thiện giao diện chung sau khi so sánh screenshot (L01).

## 4. Nhật ký tính năng

<!-- Mẫu cho mỗi lần cập nhật (chép khối dưới, đặt lên trên cùng):

### YYYY-MM-DD – <Tên tính năng> (<Mã F..>)

**Tính năng đã xong**
- ...

**File đã tạo/sửa**
- Tạo: `...`
- Sửa: `...`

**Quyết định quan trọng**
- ... (lý do)

**Lỗi còn tồn**
- ... (hoặc "Không có")

**Việc tiếp theo**
- ...
-->

### 2026-12-24 – Khung dự án (Giai đoạn 0)

**Tính năng đã xong**
- Khung Express + EJS chạy được bằng `npm run dev` (http://localhost:3000), chưa cần MySQL thật.
- Header/footer dùng chung (Bootstrap 5 navbar, menu thu gọn trên điện thoại), màu và font Be Vietnam Pro lấy theo `Frontend-draft/`.
- Trang chủ tạm "Trekaholic – đang xây dựng", hiệu ứng `.reveal` khi cuộn (tắt khi prefers-reduced-motion).
- Trang 404 và 500 (chi tiết lỗi chỉ hiện khi `NODE_ENV=development`).
- Trang kiểm tra CSDL `/kiem-tra-csdl` và trang thử lỗi `/thu-loi-500` (chỉ bật khi development).

**File đã tạo/sửa**
- Tạo: `package.json`, `package-lock.json`, `src/server.js`, `src/app.js`, `src/config/env.js`, `src/config/db.js`, `src/routes/index.routes.js`, `src/routes/home.routes.js`, `src/controllers/home.controller.js`, `src/middlewares/locals.js`, `src/middlewares/errorHandler.js`, `src/views/partials/{head,header,footer,scripts,flash}.ejs`, `src/views/home/index.ejs`, `src/views/errors/{404,500}.ejs`, `public/css/style.css`, `public/js/reveal.js`, `public/img/logo.jpg`, các file `.gitkeep` giữ thư mục trống.
- Sửa: `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Tách `src/server.js` (mở cổng) khỏi `src/app.js` (cấu hình app) để sau này test app mà không cần mở cổng; ARCHITECTURE.md chỉ ghi `app.js`.
- Thư viện đã cài: Express 5, EJS 7, mysql2 3, express-session, bcrypt 6, dotenv, nodemailer, multer 2; nodemon (dev). Express 5 tự chuyển lỗi của hàm async tới `errorHandler`.
- Không dùng `express-ejs-layouts`; mỗi trang tự `include` các partial head/header/footer/scripts.
- `db.js` kiểm tra kết nối bằng `connection.ping()` (không viết SQL ngoài models).
- Thiếu `SESSION_SECRET`: development dùng chuỗi tạm + cảnh báo; production dừng app.
- Không lấy nội dung tour, giá, đánh giá, khuyến mãi, wishlist, nút đổi ngôn ngữ từ `Frontend-draft/`; hero dùng gradient, chưa dùng ảnh tour.
- Hiệu ứng `.reveal` chỉ ẩn phần tử khi có class `js` trên `<html>` → tắt JavaScript vẫn thấy nội dung.

**Lỗi còn tồn**
- L01, L02 (xem mục 2). Các link trên menu (`/tours`, `/tu-van`, `/gio-hang`, `/dang-nhap`…) hiện ra trang 404 vì chưa làm.

**Việc tiếp theo**
- Bước 2 – CSDL (xem mục 3).

### 2026-12-22 – Khởi tạo file theo dõi tiến độ

**Tính năng đã xong**
- Tạo `docs/PROGRESS.md` để theo dõi tiến độ code. Hiện repo mới có tài liệu, chưa có mã nguồn.

**File đã tạo/sửa**
- Tạo: `docs/PROGRESS.md`
- Sửa: `CLAUDE.md` (thêm quy tắc cập nhật PROGRESS.md sau mỗi tính năng)

**Quyết định quan trọng**
- Mỗi tính năng làm xong phải cập nhật file này trước khi đề xuất commit.

**Lỗi còn tồn**
- Không có.

**Việc tiếp theo**
- Bước 1 – Khung dự án (xem mục 3).
