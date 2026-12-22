# Tiến độ dự án Trekaholic

File này ghi lại tiến độ **code** của dự án, cập nhật sau mỗi tính năng làm xong.
Kế hoạch tổng và phân công xem ở `PROJECT_PLAN.md`; thứ tự xây dựng xem ở `docs/ARCHITECTURE.md` mục 8.

Cách ghi:
- Mục mới nhất đặt **trên cùng** trong phần "Nhật ký tính năng".
- Mỗi mục gồm đủ 5 phần: tính năng đã xong, file đã tạo/sửa, quyết định quan trọng, lỗi còn tồn, việc tiếp theo.
- Cập nhật luôn bảng "Tổng quan" và phần "Lỗi còn tồn (tổng hợp)" cho khớp.
- Ghi ngày theo dạng YYYY-MM-DD.

## 1. Tổng quan

Cập nhật lần cuối: 2026-12-22

| Bước (ARCHITECTURE.md mục 8) | Mã chức năng | Trạng thái |
|---|---|---|
| 1. Khung dự án (`package.json`, `src/app.js`, `config/`, `.env.example`) | – | Chưa làm |
| 2. CSDL (`database/trekaholic.sql`, `database/seed.sql`) | – | Chưa làm |
| 3. Giao diện chung (partials, `style.css`) | – | Chưa làm |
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
| – | Chưa có | – | – |

## 3. Việc tiếp theo

- Bước 1 – Khung dự án: tạo `package.json`, `src/app.js`, `src/config/env.js`, `src/config/db.js`, trang kiểm tra kết nối CSDL.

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
