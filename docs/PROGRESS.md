# Tiến độ dự án Trekaholic

File này ghi lại tiến độ **code** của dự án, cập nhật sau mỗi tính năng làm xong.
Kế hoạch tổng và phân công xem ở `PROJECT_PLAN.md`; thứ tự xây dựng xem ở `docs/ARCHITECTURE.md` mục 8.

Cách ghi:
- Mục mới nhất đặt **trên cùng** trong phần "Nhật ký tính năng".
- Mỗi mục gồm đủ 5 phần: tính năng đã xong, file đã tạo/sửa, quyết định quan trọng, lỗi còn tồn, việc tiếp theo.
- Cập nhật luôn bảng "Tổng quan" và phần "Lỗi còn tồn (tổng hợp)" cho khớp.
- Ghi ngày theo dạng YYYY-MM-DD.

## 1. Tổng quan

Cập nhật lần cuối: 2026-12-29 (Giao diện theo Frontend-final – xong Đợt 1–6 và Đợt 5b – trang Cung đường; trước đó: Phần 5 – tài liệu; trước đó: Phần 4 – rà soát và hoàn thiện; trước đó: vai trò Marketing + F34 bài viết + F35 banner, F15 + F38 đánh giá, F14 + F32 yêu cầu hủy/dời)

| Bước (ARCHITECTURE.md mục 8) | Mã chức năng | Trạng thái |
|---|---|---|
| 1. Khung dự án (`package.json`, `src/app.js`, `config/`, `.env.example`, `GET /api/health`) | – | Xong |
| 2. CSDL (`database/schema.sql`, `scripts/seed.js` – trước đây ghi `database/trekaholic.sql`, `database/seed.sql`) | – | Xong |
| 3. Giao diện chung (`public/js/layout.js`, `api.js`, `css/style.css`, `404.html`, `500.html`) | – | Xong |
| 4. Trang khách: trang chủ, danh sách + lọc, chi tiết | F01, F02, F03 | Xong (`expireOrders` đã làm ở Bước 6) |
| 5. Đăng ký, đăng nhập, quên mật khẩu, hồ sơ | F05, F06, F08 | Xong (F08 + đổi mật khẩu xong 2026-12-26) |
| 6. Giỏ hàng, đặt tour, giữ chỗ | F09, F10, F39, F40 (+ F11 bắt buộc tick) | Xong (nút Thanh toán chờ Bước 7) |
| 7. VNPay, email xác nhận | F12, F41 | Chưa làm |
| 8. Tài khoản: đơn hàng, lịch sử, hủy/dời | F13, F14 | Xong (F13 xem đơn + lịch sử tour + khách tự hủy đơn chờ thanh toán; F14 yêu cầu hủy/dời đơn đã thanh toán xong 2026-12-27 – dùng đơn `da_xac_nhan` của dữ liệu mẫu, chưa cần VNPay) |
| 9. Trang quản trị | F17, F20–F23, F26, F27, F31, F32 | Xong (còn lỗi) (lần 1/2 xong 2026-12-26: khung quản trị, F20, F22, F26; lần 2/2 xong 2026-12-26: F23 đơn hàng, hủy cả đợt, F27 CSV người đi, F31 tư vấn, F17 đổi vai trò. F32 duyệt hủy/dời + ghi nhận hoàn tiền (số tiền, ngày) xong 2026-12-27. F17 tạo tài khoản nhân viên + mật khẩu tạm xong 2026-12-26. F21 làm một phần: không có trang danh mục riêng – cấp độ cố định theo BR-05, tỉnh/miền nhập trong form tour rồi tự hiện ở bộ lọc; chờ nhóm chốt) |
| 10. Trang phụ, "Nên có", kiểm thử, rà soát bảo mật | F07, F04, F11, F15, F24, F25, F42… | Đang làm (F07 gửi tư vấn + F04 trang tĩnh: giới thiệu, chính sách, tin tức, FAQ xong 2026-12-26; F24 khóa tài khoản + F25 thống kê xong 2026-12-26 cùng Bước 9; F11 bắt buộc tick + F42 ưu đãi khách cũ 5% đã xong từ Bước 6. F15 đánh giá sau chuyến + F38 ẩn/hiện đánh giá + phần đánh giá của F04 xong 2026-12-27. Vai trò Marketing + F34 bài viết + F35 banner xong 2026-12-27. Phần 4 – rà soát bảo mật, L09, kiểm thử HTTP, chụp mọi trang xong 2026-12-27. Còn: Phần 5 tài liệu, Bước 7) |
| Cập nhật giao diện theo `Frontend-final/` (6 đợt + 5b, thêm 2026-12-28) | – | Đang làm (xong Đợt 1–6 và 5b – trang Cung đường; còn 10 điểm lệch chờ nhóm chọn sửa – L39) |

Trạng thái dùng: `Chưa làm` / `Đang làm` / `Xong` / `Xong (còn lỗi)`.

**Trạng thái theo mã chức năng (thêm 2026-12-27 – Phần 5, đối chiếu REQUIREMENTS.md mục 4):**

| Mã | Chức năng | Ưu tiên | Trạng thái |
|---|---|---|---|
| F01 | Xem danh sách tour | Bắt buộc | Xong |
| F02 | Chi tiết tour + lịch khởi hành, số chỗ trống | Bắt buộc | Xong |
| F03 | Tìm kiếm, lọc kết hợp | Bắt buộc | Xong |
| F04 | Chính sách, FAQ, blog, đánh giá | Nên có | Xong |
| F05 | Đăng ký | Bắt buộc | Xong |
| F06 | Đăng nhập, quên mật khẩu | Bắt buộc | Xong (giới hạn số lần – L09, L38) |
| F07 | Gửi yêu cầu tư vấn | Bắt buộc | Xong |
| F08 | Hồ sơ cá nhân | Bắt buộc | Xong |
| F09 | Chọn đợt, số người, hạng vé, trang bị | Bắt buộc | Xong |
| F10 | Đặt chỗ, tự tính giá | Bắt buộc | Xong |
| F11 | Xác nhận miễn trừ trách nhiệm | Nên có | Xong |
| F12 | Thanh toán VNPay Sandbox | Bắt buộc | **Chưa làm** (Bước 7) |
| F13 | Theo dõi đơn, lịch sử tour | Bắt buộc | Xong |
| F14 | Yêu cầu hủy/dời | Bắt buộc | Xong |
| F15 | Đánh giá sau chuyến | Nên có | Xong |
| F16 | Tích lũy lượt đi, hạng | Nâng cao | Không làm |
| F17 | Tài khoản nội bộ, phân quyền | Bắt buộc | Xong |
| F18, F19 | Cấu hình hệ thống; nhật ký, sao lưu | Nâng cao | Không làm |
| F20 | Quản lý tour | Bắt buộc | Xong |
| F21 | Quản lý danh mục | Bắt buộc | Một phần (cấp độ cố định BR-05; tỉnh/miền nhập trong form tour – chờ nhóm chốt) |
| F22 | Lịch khởi hành và giá | Bắt buộc | Xong |
| F23 | Quản lý đơn đặt | Bắt buộc | Xong |
| F24 | Khóa tài khoản khách | Nên có | Xong |
| F25 | Báo cáo thống kê | Nên có | Xong (tính theo ngày đặt – L26) |
| F26 | Mở/đóng/hoãn đợt | Bắt buộc | Xong |
| F27 | Danh sách khách theo chuyến | Bắt buộc | Xong (CSV) |
| F28, F29, F30 | Phân bổ hậu cần; thông báo hàng loạt; tạo đơn thay khách | Nâng cao | Không làm |
| F31 | Trả lời yêu cầu tư vấn | Bắt buộc | Xong |
| F32 | Xử lý yêu cầu hủy/dời | Bắt buộc | Xong |
| F33 | Xử lý khiếu nại | Nâng cao | Không làm |
| F34 | Bài viết kinh nghiệm | Nên có | Xong |
| F35 | Banner trang chủ | Nên có | Xong |
| F36, F37 | Mã giảm giá; SEO | Nâng cao | Không làm |
| F38 | Duyệt / ẩn đánh giá | Nên có | Xong |
| F39 | Giỏ hàng | Bắt buộc | Xong |
| F40 | Giữ chỗ 15 phút | Bắt buộc | Xong |
| F41 | Email xác nhận đơn | Bắt buộc | **Chưa làm** (Bước 7) |
| F42 | Ưu đãi khách cũ | Nên có | Xong |

Còn lại mức Bắt buộc: **F12, F41** (Bước 7) và F21 (một phần).

## 2. Lỗi còn tồn (tổng hợp)

| Mã | Mô tả | Chức năng liên quan | Trạng thái |
|---|---|---|---|
| L01 | So sánh trang chủ với `Frontend-draft/index.html` bằng screenshot 375/768/1280px – đã sửa lỗi khối ưu điểm, cột footer, màu số 404; các điểm khác còn lại là cố ý (xem nhật ký 2026-12-24 – Kiểm tra giao diện) | Giao diện chung | Đã xử lý |
| L02 | `public/images/logo.jpg` nặng ~870 KB, nên nén lại (< 50 KB) – nhóm đã nén còn 3,6 KB (60×60 px) | Giao diện chung | Đã xử lý |
| L03 | Header gọi `/api/auth/me` nhưng API này chưa có (F06) → trình duyệt báo 404 trong Console; menu vẫn hiện bản khách. Đã làm API ở F06: chưa đăng nhập trả **401 có chủ ý** (ARCHITECTURE 9.4, nhóm chọn giữ 401), Console vẫn có 1 dòng 401 – không phải lỗi | Giao diện chung, F06 | Đã xử lý |
| L04 | Mỗi thành viên phải tự thêm dòng `DEMO_PASSWORD=...` vào `.env` của mình (đã có trong `.env.example`); thiếu thì `npm run db:seed` dừng và báo lỗi | CSDL | Mở (mỗi người tự làm) |
| L06 | Chưa có middleware `expireOrders` (BR-01): đơn `cho_thanh_toan` quá hạn chưa được chuyển sang `het_han`. Số chỗ trống vẫn đúng vì câu BR-01 đã bỏ qua đơn hết hạn. Làm cùng `changeOrderStatus` ở Bước 6 – đã làm 2026-12-26 (`src/middlewares/expireOrders.js`) | F02, F40 | Đã xử lý |
| L07 | Nút "Đặt tour" ở trang chi tiết đang tắt (chưa có giỏ hàng); tổng tiền ở khung đặt tour chỉ là tạm tính – đã bật nút 2026-12-26 (vào giỏ hàng; tổng chính thức do server tính) | F09, F39 | Đã xử lý |
| L08 | Menu đã đăng nhập có link `/tai-khoan`, `/don-hang`, `/lich-su-tour` nhưng các trang này chưa có → 404 – đã làm 3 trang + `/don-hang-chi-tiet` (2026-12-26) | F08, F13 | Đã xử lý |
| L09 | Chưa giới hạn số lần gửi "Quên mật khẩu" theo IP/email (cần thư viện hoặc bảng mới – đề xuất sau) | F06 | Đã xử lý (2026-12-27: 5 lần/15 phút theo IP/phiên → 429; 3 link/60 phút theo tài khoản, đếm bằng bảng `dat_lai_mat_khau` sẵn có; không thêm thư viện/bảng) |
| L10 | `npm audit` còn 2 cảnh báo mức moderate của `minimatch` trong `nodemon` (chỉ dùng khi phát triển, có từ trước). Sửa bằng `npm audit fix --force` sẽ hạ cấp nodemon → chưa làm | Khung dự án | Mở |
| L11 | Máy của từng thành viên: bảng `sessions` được thư viện tự tạo khi chạy server; nên chạy lại `npm run db:reset` khi tiện để bảng tạo đúng theo `database/schema.sql` | CSDL | Mở (mỗi người tự làm) |
| L12 | Nút "Thanh toán qua VNPay" ở `/xac-nhan-don` đang tắt; khách chưa tự hủy được đơn chờ thanh toán (chỉ chờ hết 15 phút) – phần tự hủy đã làm 2026-12-26 (nút "Hủy đơn" ở `/don-hang-chi-tiet`) | F12, F13 | Mở (còn nút VNPay – Bước 7) |
| L13 | Trên máy chạy thử, mật khẩu demo trong `.env` khác `Trekaholic@2026` ghi ở README → không đăng nhập được khach1 bằng curl; Bước 6 kiểm tra khach1/khach2 bằng `scripts/test-booking-db.js` (gọi thẳng service) | CSDL | Mở (mỗi người kiểm tra `.env` của mình) |
| L14 | Đổi mật khẩu chưa giới hạn số lần nhập sai mật khẩu hiện tại, và không đăng xuất các phiên khác đang đăng nhập (chưa có cách tìm phiên theo người dùng trong bảng `sessions`) | F08 | Mở (đề xuất sau) |
| L15 | Đổi số điện thoại không cần xác minh (OTP) – chỉ kiểm tra đúng định dạng và không trùng người khác | F08 | Mở (ngoài phạm vi đồ án) |
| L16 | Giới hạn gửi tư vấn theo IP lưu trong bộ nhớ server: khởi động lại server thì mất đếm; chạy sau proxy/ngrok mà chưa bật `app.set('trust proxy', …)` thì mọi khách chung 1 IP (có thể bị chặn nhầm) | F07 | Mở |
| L17 | Chưa có trang quản trị xem yêu cầu tư vấn (F31) – yêu cầu đã lưu vào `tu_van` nhưng nhân viên chỉ xem được trong CSDL. `/quan-tri/` đang là trang tạm – đã thay trang tạm bằng khung quản trị thật (2026-12-26), mục Tư vấn còn "Đang xây dựng" | F07, F31 | Đã xử lý (2026-12-26: trang `/quan-tri/tu-van`) |
| L18 | Máy của từng thành viên cần thêm cột `tu_van.ngay_du_kien`: chạy lại `npm run db:reset` (hoặc `ALTER TABLE tu_van ADD COLUMN ngay_du_kien DATE NULL AFTER so_nguoi_du_kien`); thiếu cột thì gửi tư vấn báo lỗi 500 | CSDL, F07 | Mở (mỗi người tự làm) |
| L19 | Số liệu ở trang Giới thiệu (30 tour, 3 miền…) và bài viết tin tức là nội dung tĩnh viết tay; đổi dữ liệu tour thì phải sửa tay. Bài viết sẽ lấy từ CSDL khi làm F34 | F04 | Mở một phần (2026-12-27: bài viết đã lấy từ CSDL – F34; còn số liệu trang Giới thiệu) |
| L20 | Chưa chụp ảnh màn hình trang quản trị ở 375/768/1280px (Claude không có trình duyệt) – thành viên tự chụp và kiểm tra. Cập nhật 2026-12-26: Claude đã chụp bằng Chrome headless 7 trang quản trị × 3 độ rộng × 2 vai trò, không còn cuộn ngang (đã sửa nút Đăng xuất tràn ở 375px). Chưa chụp tour.html, tour-sua.html; thành viên nên xem lại trên điện thoại thật | Bước 9 | Đã xử lý (2026-12-27: chụp đủ 38 trang khách + quản trị × 3 độ rộng, không cuộn ngang; sửa cột tên tour bị bóp ở `/quan-tri/tour` 375px. Vẫn nên thử trên điện thoại thật) |
| L21 | Chưa kiểm tra qua HTTP các trường hợp cần đăng nhập ở `/api/admin` (khach1 → 403, dieu_hanh tạo tour → 403, tải ảnh) do mật khẩu demo khác README (L13); đã kiểm tra bằng script gọi service. Cập nhật 2026-12-26: `scripts/test-admin-db.js` đăng nhập qua HTTP được (khach2 → 403, dieu_hanh → 403 ở người dùng/thống kê/hủy đợt); còn tạo tour + tải ảnh qua HTTP chưa thử | Bước 9 | Đã xử lý (2026-12-27: `scripts/test-e2e-http.js` – tạo tour, tải ảnh thật/giả/quá cỡ, phân quyền, đặt tour đầu–cuối qua HTTP) |
| L22 | Máy của từng thành viên cần đổi bảng `tu_van` (thêm trạng thái `dang_xu_ly`, cột `ghi_chu_noi_bo`): chạy lại `npm run db:reset` hoặc câu `ALTER TABLE` ở `docs/DATABASE.md` mục 2.13; thiếu thì trang Tư vấn báo lỗi 500 | CSDL, F31 | Mở (mỗi người tự làm) |
| L23 | Bước 7 (VNPay) cần lưu ý: đơn `cho_thanh_toan` bị "Hủy cả đợt" chuyển `da_huy`, nhưng khách có thể đang ở trang VNPay và trả tiền sau đó. BR-02 chưa có bước `da_huy → can_hoan_tien` → IPN phải xử lý trường hợp này (đề xuất thêm bước vào BR-02 khi làm Bước 7) | F12, hủy cả đợt | Mở |
| L24 | F32 (duyệt yêu cầu hủy/dời) chưa làm vì khách chưa gửi được yêu cầu (F14); chi tiết đơn `yeu_cau_huy_doi` chỉ hiện ghi chú | F14, F32 | Đã xử lý (2026-12-27) |
| L25 | F17: chưa có form tạo tài khoản nội bộ; nhân viên tự đăng ký rồi Quản trị đổi vai trò ở `/quan-tri/nguoi-dung`. Khóa tài khoản không lưu lý do | F17, F24 | Đã xử lý (2026-12-26: nút "Tạo tài khoản nhân viên" + mật khẩu tạm, khóa bắt buộc lý do) |
| L26 | Doanh thu theo tháng tính theo **ngày đặt** đơn (chưa có ngày thanh toán thật vì chưa làm VNPay); sau Bước 7 có thể đổi sang ngày thanh toán (`thanh_toan.ngay_tao`) | F25 | Mở |
| L27 | Máy của từng thành viên cần thêm 4 cột vào `nguoi_dung` (`phai_doi_mat_khau`, `ly_do_khoa`, `khoa_luc`, `nguoi_khoa_id`): chạy lại `npm run db:reset` hoặc câu `ALTER TABLE` ở `docs/DATABASE.md` mục 2.1; thiếu thì đăng nhập báo lỗi 500 | CSDL, F17, F24 | Mở (mỗi người tự làm) |
| L28 | Mật khẩu tạm không có hạn dùng (dùng được tới khi đổi); quản trị làm mất mật khẩu tạm thì nhân viên dùng "Quên mật khẩu" (cần email thật) – chưa có nút "cấp lại mật khẩu tạm" | F17 | Mở (đề xuất sau) |
| L29 | Chỉ lưu lần khóa gần nhất (lý do, lúc nào, ai khóa); khóa lần 2 ghi đè lần 1, không có lịch sử khóa/mở khóa | F24 | Mở (đề xuất sau nếu cần) |
| L30 | Máy của từng thành viên cần thêm 2 cột `don_dat.so_tien_hoan`, `ngay_hoan_tien` (+ 2 chỉ mục `yeu_cau_huy_doi`): chạy lại `npm run db:reset` hoặc câu `ALTER TABLE` ở `docs/DATABASE.md` mục 2.7; thiếu thì xem đơn báo lỗi 500 | CSDL, F14, F32 | Mở (mỗi người tự làm) |
| L31 | Yêu cầu dời của đơn khác đang chờ mà **đợt muốn dời tới** bị "Hủy cả đợt" thì vẫn ở `cho_xu_ly`; bấm Đồng ý sẽ báo lỗi 409 → nhân viên phải bấm Từ chối (chưa tự đóng) | F32 | Đã xử lý (2026-12-27: tự từ chối với lý do "Đợt khởi hành mới đã bị hủy", đơn về `da_xac_nhan`, email báo khách) |
| L32 | Email kết quả hủy/dời/hoàn tiền chưa gửi thật (chưa cấu hình Gmail – in ra terminal); khi làm Bước 7/F41 kiểm tra lại với Gmail thật | F32, F41 | Mở |
| L33 | Máy của từng thành viên cần thêm 3 cột `danh_gia.ly_do_an`, `an_luc`, `nguoi_an_id` (+ 1 chỉ mục, 1 khóa ngoại): chạy lại `npm run db:reset` hoặc câu `ALTER TABLE` ở `docs/DATABASE.md` mục 2.15; thiếu thì trang tour/lịch sử tour báo lỗi 500 | CSDL, F15, F38 | Mở (mỗi người tự làm) |
| L34 | Quyền ẩn đánh giá (F38) hiện chỉ có Quản trị; vai trò Marketing làm ở Phần 3. Đánh giá không có bộ lọc từ ngữ tự động – nhân viên ẩn tay | F38 | Đã xử lý phần quyền (2026-12-27: Marketing ẩn/hiện được); bộ lọc từ ngữ – không làm |
| L35 | Máy của từng thành viên cần thêm `marketing` vào `nguoi_dung.vai_tro` và 2 bảng `bai_viet`, `banner`: nên chạy `npm run db:reset` (có luôn bài viết, banner, tài khoản mẫu) hoặc câu ALTER/CREATE ở `docs/DATABASE.md` mục 2.18; thiếu thì trang chủ dùng slide mặc định, `/tin-tuc` báo lỗi. Ảnh bài viết/banner tải lên nằm trong `public/uploads/` (không đưa lên GitHub) | CSDL, F34, F35 | Mở (mỗi người tự làm) |
| L36 | Chưa có `app.set('trust proxy', …)`: chạy sau ngrok/HTTPS với `NODE_ENV=production` thì cookie `secure` không được đặt, và mọi khách chung 1 IP ở bộ giới hạn (L16). Đề xuất biến `TRUST_PROXY` trong `.env` | Bảo mật, F07, F06 | Đã xử lý (2026-12-27: biến `TRUST_PROXY` – mặc định tắt, không nhận `true`; cookie `secure: 'auto'` – http localhost vẫn đăng nhập được kể cả `NODE_ENV=production`, HTTPS qua proxy đã tin thì có cờ Secure) |
| L37 | Chưa cấu hình Gmail thì `mail.service.js` in **nội dung** email (kể cả link đặt lại mật khẩu) ra terminal – kể cả khi `NODE_ENV=production` | F06, F41 | Mở (rà soát 2026-12-27 – nhóm chưa chọn sửa; làm cùng Bước 7/F41) |
| L38 | Đăng nhập chỉ khóa theo tài khoản (BR-09), chưa giới hạn theo IP (1 máy thử được nhiều tài khoản); có thể dùng lại `rateLimit.js` | F06 | Đã xử lý (2026-12-27: mỗi IP/phiên tối đa 20 lần đăng nhập **sai** / 15 phút → 429, dùng lại `rateLimit.js`; đăng nhập đúng không bị tính) |
| L05 | Ảnh tour mới là 3 ảnh giữ chỗ SVG theo loại hình (`public/images/tours/`), 30 tour dùng chung | CSDL, F01, F02 | Đã xử lý một phần (2026-12-28: 6 tour có ảnh thật; 24 tour còn dùng hình vẽ) |
| L39 | Giao diện Đợt 1–2 còn 13 điểm lệch so với `Frontend-final/` (A1–A13, xem mục "So sánh giao diện" 2026-12-28), nặng nhất là nút và bố cục 768px ở trang chi tiết tour | Giao diện | Mở – A8, A9, A10 (nút, tiêu đề, khoảng trắng ở trang đặt tour) đã sửa ở Đợt 4 (2026-12-28); còn 10 điểm A1–A7, A11–A13 chờ nhóm chọn |
| L40 | Máy của từng thành viên cần chạy lại `npm run db:reset` để thấy 6 ảnh tour mới (lệnh này xóa dữ liệu thử trong `trekaholic`) | CSDL | Mở (mỗi người tự làm) |
| L41 | Trang Cung đường: danh sách 6 cung và tọa độ viết trong `public/js/cung-duong.js`, quản trị viên không đổi được từ trang quản trị; ảnh `sinchai.jpg` chưa rõ nguồn | Giao diện | Mở (chấp nhận cho đồ án) |

## 3. Việc tiếp theo

**Cập nhật giao diện theo `Frontend-final/` (2026-12-28) – làm từng đợt, xong mỗi đợt thì dừng chờ nhóm xem:**
- ~~Đợt 1 – CSS chung, header, footer~~, ~~Đợt 2 – trang chủ, danh sách, chi tiết tour~~: đã xong 2026-12-28.
- ~~Đợt 3 – đăng nhập, đăng ký, quên / đặt lại / đổi mật khẩu, hồ sơ~~: đã xong 2026-12-28. Các điểm lệch của Đợt 1–2 (L39) sửa khi nhóm chọn mục.
- ~~Đợt 4 – giỏ hàng, đặt tour, đơn hàng (gồm A8–A10)~~: đã xong 2026-12-28. ~~Đợt 5 – trang thông tin, tư vấn, tin tức~~: đã xong 2026-12-28. ~~Đợt 5b – trang Cung đường (mới)~~: đã xong 2026-12-29. ~~Đợt 6 – màu trang quản trị~~: đã xong 2026-12-28.

**Kế hoạch hoàn thiện (cập nhật 2026-12-27):** Bước 7 (VNPay F12, email xác nhận F41) để sau, nút VNPay giữ trạng thái tắt.
- ~~Phần 1 – F14 + F32 yêu cầu hủy/dời, duyệt, ghi nhận hoàn tiền (+ L31)~~: đã xong 2026-12-27.
- ~~Phần 2 – F15 + F38 đánh giá sau chuyến đi, ẩn/hiện đánh giá~~: đã xong 2026-12-27.
- ~~Phần 3 – vai trò Marketing + F34 bài viết + F35 banner trang chủ~~: đã xong 2026-12-27.
- ~~**Phần 4 – rà soát và hoàn thiện:** rà soát `/ra-soat` (phân quyền mọi API, kiểm tra dữ liệu vào, tham số SQL, upload, thông báo lỗi, session/cookie); sửa L09 (giới hạn "Quên mật khẩu") nếu không cần thư viện mới; kiểm thử HTTP (tạo tour + tải ảnh – L21, đặt tour đầu–cuối, hủy/dời, đánh giá, quản trị); chụp mọi trang ở 375/768/1280 kể cả `tour.html`, `tour-sua.html` (L20) và sửa lỗi bố cục; liệt kê nội dung giữ chỗ (ảnh tour, liên hệ ở footer, số liệu trang Giới thiệu).~~ Đã xong 2026-12-27.
- ~~**Phần 5 – tài liệu:** README.md (giới thiệu, công nghệ, cài đặt từ đầu với Node + XAMPP + `.env` + `db:reset`, tài khoản demo theo vai trò, cấu trúc thư mục, chức năng, giới hạn); cập nhật PROGRESS.md (bảng tổng quan đầy đủ), ARCHITECTURE.md, DATABASE.md, BUSINESS_RULES.md; tạo `docs/DEMO_SCRIPT.md` (kịch bản demo 10 phút theo vai trò).~~ Đã xong 2026-12-27 (`docs/user-roles.md` được điền thêm). Tiếp theo: Bước 7 – VNPay + F41 (khi nhóm sẵn sàng).

**Thứ tự đề xuất (rà soát 2026-12-26):**
1. Bước 7 – F12 VNPay Sandbox + F41 email xác nhận (chặn F14, F32, F15). Đề xuất thêm bước `da_huy → can_hoan_tien` vào BR-02 cho L23; xong thì đổi doanh thu F25 sang ngày thanh toán (L26).
2. ~~F14 + F32 – yêu cầu hủy/dời và duyệt~~: đã xong 2026-12-27 (đóng L24). Mỗi thành viên chạy ALTER `don_dat` (L30).
3. F21 – nhóm chốt: giữ cách hiện tại hay làm trang quản lý địa điểm riêng (cần bảng mới).
4. Rà soát + kiểm thử phần Bắt buộc: L21 (tạo tour, tải ảnh qua HTTP), L20 (chụp `tour.html`, `tour-sua.html`), `/ra-soat` bảo mật, L09 nếu kịp.
5. ~~F15 + F38 – đánh giá sau chuyến + ẩn đánh giá~~: đã xong 2026-12-27. Mỗi thành viên chạy ALTER `danh_gia` (L33).
6. ~~Vai trò Marketing + F34 bài viết + F35 banner~~: đã xong 2026-12-27 (đóng L34). Mỗi thành viên chạy `npm run db:reset` (L35).
7. Phần 4 – rà soát (`/ra-soat`), L09, kiểm thử HTTP, chụp mọi trang; Phần 5 – README, DEMO_SCRIPT.

- ~~Bước 2 – CSDL~~: đã xong 2026-12-24 (giá theo đợt đã ghi vào `docs/DATABASE.md` + BR-03).
- ~~Bước 4~~: đã xong 2026-12-24 (API tour, `tours.html`, `tour-chi-tiet.html`, tour nổi bật trang chủ).
- ~~Bước 6 – giỏ hàng/đặt tour~~: đã xong 2026-12-26 (đóng L06, L07).
- ~~F08 + xem đơn (Bước 8)~~: đã xong 2026-12-26 (đóng L08). Còn F14 – yêu cầu hủy/dời đơn đã thanh toán (BR-10), làm sau Bước 7 tại `/don-hang-chi-tiet`.
- ~~Bước 9 lần 1/2 (tour, đợt khởi hành, khung quản trị)~~: đã xong 2026-12-26. ~~Lần 2: đơn hàng (F23, F27), tư vấn (F31), người dùng (F17, F24), thống kê (F25), hủy cả đợt~~: đã xong 2026-12-26 (đóng L17). Còn F32 – làm cùng F14.
- ~~Trang tư vấn + trang tĩnh (F07, F04)~~: đã xong 2026-12-26. Bước 9 làm F31 (danh sách `tu_van`, mới nhất trước, đánh dấu `da_xu_ly`) và thay `public/quan-tri/index.html` tạm.
- ~~F17 tạo tài khoản nhân viên (L25)~~: đã xong 2026-12-26. Mỗi thành viên chạy ALTER `nguoi_dung` (L27).
- Bước 7 – VNPay + email: xem L23 (đơn bị hủy cùng đợt nhưng khách vẫn trả tiền); bật nút ở `/xac-nhan-don`; IPN đổi trạng thái bằng `booking.service.changeOrderStatus` (đã có đủ bảng bước chuyển BR-02); trang kết quả dùng lại `GET /api/account/orders/:maDon`.
- (cũ) Bước 6 – giỏ hàng/đặt tour: nối nút "Đặt tour" ở trang chi tiết vào giỏ (đóng L07); làm `changeOrderStatus` + `expireOrders` (đóng L06); dùng lại `departure.model.findUpcomingWithSeats` / `SEATS_LEFT_SQL` khi tính chỗ trống trong transaction.
- ~~Bước 5 – F06 đăng nhập~~: đã xong 2026-12-24 (đóng L03). Còn F08 hồ sơ cá nhân (`/tai-khoan`, `GET/PUT /api/account/profile`).
- API cần đăng nhập/phân quyền dùng `src/middlewares/requireLogin.js` và `requireRole('quan_tri', 'dieu_hanh')`.
- Khi chép từng trang từ `Frontend-draft/`, đổi tên theo quy ước tiếng Việt không dấu (ARCHITECTURE.md mục 4); ảnh mới thêm vào `public/images/` thì nén trước và ghi vào `public/images/CREDITS.md`.

## 4. Nhật ký tính năng

### 2026-12-29 – Giao diện theo Frontend-final, Đợt 5b: trang Cung đường
**Tính năng đã xong**
- Trang mới `/cung-duong`: hero 3 cảnh tự chuyển, 6 thẻ cung đường, bản đồ, lịch khởi hành lọc theo cung. Tên, số liệu, giá, ngày đi, số chỗ đều lấy từ `GET /api/tours/:slug`; không sửa `src/`, `database/`.
- Menu (máy tính, điện thoại) và footer có mục "Cung đường". Menu đủ 7 mục không xuống dòng ở 992–1060px.
- Nút "Đặt chỗ" mở trang chi tiết tour và chọn sẵn đúng đợt (`?dot=<id>`). Đợt không còn đặt được thì trang báo và chọn đợt đầu tiên.

**File đã tạo/sửa:** tạo `public/cung-duong.html`, `public/css/cung-duong.css`, `public/js/cung-duong.js`, `public/images/sinchai.jpg`; sửa `public/js/layout.js`, `public/css/header.css`, `public/js/tour-chi-tiet.js`, `public/images/CREDITS.md`, `docs/ARCHITECTURE.md`, file này.

**Quyết định quan trọng**
- Hiện 6 cung (bản mẫu có 3) vì đã có ảnh thật; danh sách nằm ở mảng `ROUTES` đầu file `cung-duong.js`. Muốn lịch gộp cả 30 tour thì cần thêm API trong `src/`.
- Bản đồ nhúng Google Maps, không cần khóa API; chỉ tải khi khách cuộn tới gần, lúc đó trình duyệt của khách kết nối tới Google. CSDL không có tọa độ nên tọa độ đặt trong JS.
- Sửa tọa độ Tà Năng của bản mẫu (chỉ nhầm vùng Di Linh). Các điểm còn lại chỉ là vị trí khu vực.
- Khác Frontend-final (cố ý): lịch chỉ hiện các tháng có đợt thật thay vì cả năm 2027; nhãn thẻ là miền thay cho "Bán chạy"; số liệu trên thẻ xếp 2×2 để hiện đủ giá; bỏ "khảo sát thực địa từng tháng", "tối đa 12 khách", "hủy miễn phí trước 48 giờ" vì không có căn cứ hoặc trái BR-10.

**Kiểm thử đã chạy:** `npm test` 94/94; `test-e2e-http.js` tất cả đạt; 375/768/1280 không cuộn ngang, không lỗi JavaScript; mọi đợt trên lịch khớp API về giá, số chỗ, link; thử 1 tour lỗi, API lỗi hết rồi thử lại, `dot` sai, bật giảm chuyển động. Ảnh so sánh: `so-sanh-giao-dien/cd-cung-duong-*.png`.

**Lỗi còn tồn:** L41.

**Việc tiếp theo:** nhóm chọn mục cần sửa trong L39; sau đó Bước 7 – VNPay.

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 6: màu trang quản trị
**Tính năng đã xong**
- Đổi bộ màu của 14 trang quản trị sang phong cách mới: chữ và mục đang chọn `#165B33`, nút chính `#345C32` (rê chuột `#9CAC54`), ô nhập bo 9px, thẻ bo 16px có bóng nhẹ, đầu bảng nền xanh nhạt. Không đổi menu, phân quyền, bảng, form.
- Nhãn trạng thái đơn cùng màu với trang khách (trước đây "Đã hủy", "Yêu cầu hủy/dời", "Chờ hoàn tiền"… mỗi bên một màu). Chữ trên nhãn đạt độ tương phản từ 5:1.
- Sửa lỗi có từ trước: nút "Tắt" banner màu vàng khó đọc, chữ nút "Đổi ảnh" bị lệch, chữ "Quản trị" xuống dòng ở 768px.
- Sửa lỗi chức năng phát hiện khi kiểm tra: ô lọc tour ở trang Đánh giá bị trống với vai trò Marketing, vì trang gọi `/api/admin/tours/options` (Marketing bị 403) thay vì `/api/admin/reviews/tour-options` đã có sẵn.

**File đã sửa:** `public/css/admin.css`, `public/css/account.css` (nhãn "Hết hạn giữ chỗ" đậm hơn cho dễ đọc), `public/js/quan-tri/danh-gia.js`, file này.

**Khác Frontend-final (cố ý giữ):** Final không có trang quản trị nên giữ nguyên bố cục, chỉ đồng bộ màu, nút, ô nhập. Nút quản trị bo 7px (trang khách bo 2–7px tùy trang) và cao 34–38px trong bảng để bảng gọn.

**Kiểm thử đã chạy:** `npm test` 94/94; `test-e2e-http.js` tất cả đạt; 14 trang × 375/768/1280 không cuộn ngang, không lỗi JavaScript; vào thử bằng Quản trị, Điều hành, Marketing, khách (đúng mục được phép); mở hộp thoại tạo nhân viên (gửi thiếu báo 3 lỗi), sửa đợt, thêm banner; lọc đơn; menu điện thoại. Không bấm các nút làm đổi dữ liệu (khóa, xóa, hủy đợt) vì chỉ đổi màu. Ảnh so sánh: `so-sanh-giao-dien/d6-*.png`.

**Lỗi còn tồn:** không phát sinh. Còn L39 (10 điểm lệch của Đợt 1–2).

**Việc tiếp theo:** nhóm chọn mục cần sửa trong L39, quyết định ảnh có người và trang Cung đường (Đợt 5b); sau đó Bước 7 – VNPay.

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 5: trang thông tin, tư vấn, tin tức
**Tính năng đã xong**
- Giới thiệu: thẻ giá trị kiểu mới của Final (biểu tượng, số 01–03, vạch màu dài ra và thẻ nhấc nhẹ khi rê chuột), thẻ cam kết an toàn cùng kiểu, vòng tròn đội ngũ 190px, khối kêu gọi và nút viền trắng có bóng.
- Chính sách, FAQ, tư vấn, tin tức, đọc bài: dùng cùng kiểu thẻ (viền `#dce6da`, bo 18px, bóng nhẹ), tiêu đề `#123F33`, cùng kiểu nút; mỗi câu hỏi FAQ là một thẻ riêng.
- 404/500: đã đúng phong cách từ Đợt 1, chụp lại để kiểm tra, không sửa.
- Sửa lỗi có từ trước: ảnh bài viết bị cắt mất chữ ở đáy (nay giữ tỉ lệ 16:9); ô nhập sai ở form tư vấn không có viền đỏ; khoảng trống thừa trước footer.

**File đã tạo:** `public/images/gia-tri/minh-bach.svg`, `vua-suc.svg`, `thien-nhien.svg`.
**File đã sửa:** `public/css/pages.css`, `public/gioi-thieu.html`, `public/images/CREDITS.md`, `docs/ARCHITECTURE.md`, file này.

**Khác Frontend-final (cố ý giữ)** – Final chỉ có mẫu `ve-trekaholic.html`; các trang còn lại làm theo phong cách của trang này.
| Điểm khác | Lý do |
|---|---|
| Không dùng số "2019", "1.420 khách", "4.9/5", "1:6" | Số liệu không có thật; giữ 30 cung đường, 3 miền, 3 cấp độ, 15 phút |
| Không ghi "có bộ đàm, bình oxy", "hướng dẫn viên có chứng chỉ sơ cứu" | Không có căn cứ trong tài liệu dự án |
| Đội ngũ: chữ cái đầu và tên rút gọn, vai trò trong đồ án | Final dùng ảnh chân dung và họ tên đầy đủ – cần từng thành viên đồng ý |
| Điện thoại: đội ngũ 2 cột (Final 1 cột) | Không có đoạn mô tả nên 2 cột gọn hơn |
| Có thêm bảng cấp độ, cam kết an toàn | Nội dung đang có (BR-05) |
| Biểu tượng đứng yên (Final chuyển động lặp liên tục) | Hiệu ứng trong SVG không tắt được khi người dùng bật giảm chuyển động |
| Biểu tượng "Vừa sức" tự vẽ | Final có thẻ "An toàn trước tiên" thay cho thẻ này |
| Ảnh nền giữ `lao-than.jpg`, `ta-nang-phan-dung.jpg` | `leo-nui.png`, `story.png` của Final có người – chờ nhóm quyết định |

**Kiểm thử đã chạy:** `npm test` 94/94; `test-e2e-http.js` tất cả đạt; 9 trang × 375/768/1280 không cuộn ngang, không lỗi JavaScript; bấm thử mục lục chính sách, mở/đóng FAQ, tư vấn thiếu ô (4 lỗi) và gửi đúng (đã xóa dữ liệu thử), đọc bài, bài không tồn tại, hiệu ứng khi cuộn, chế độ giảm chuyển động. Ảnh so sánh: `so-sanh-giao-dien/d5-*.png`.

**Lỗi còn tồn:** không phát sinh.

**Việc tiếp theo:** Đợt 6 – màu trang quản trị.

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 4: đặt tour và đơn hàng
**Tính năng đã xong**
- Giỏ hàng, đặt tour, xác nhận đơn: nút phẳng `#345C32`, rê chuột `#9CAC54` (A8); tiêu đề 32px ở mọi độ rộng (A9); bỏ khoảng trắng thừa khi giỏ trống (A10).
- Đơn hàng, lịch sử tour: đầu danh sách có tiêu đề và nút "Khám phá tour" màu cát như `.orders-heading` của Final (điện thoại xếp dọc).
- Chi tiết đơn: thẻ giá bớt đệm để dòng "2.690.000đ × 1 người" không xuống dòng.
- Form đánh giá: câu "Vui lòng chọn số sao" nằm dòng riêng và biến mất khi đã chọn sao (trước đây vẫn còn).

**File đã sửa:** `public/css/booking.css`, `public/css/account.css`, `public/don-hang.html`, `public/lich-su-tour.html`, `public/js/lich-su-tour.js`, file này.

**Khác Frontend-final (cố ý giữ)** – Final chỉ có `cart.html` và khối đơn hàng trong `account.html`; đặt tour, xác nhận, chi tiết đơn, lịch sử không có mẫu.
| Điểm khác | Lý do |
|---|---|
| Thanh 3 bước, hạng vé, số người, thuê trang bị, tóm tắt giá ở cột phải | Chức năng đang có (F09, F10, F39) |
| Nút đặt tour cao 46px, nút Xóa 44px | Dễ bấm bằng ngón tay |
| Giỏ trống có nút "Khám phá tour", không có khung tổng tiền rỗng | Khung rỗng của Final không có nội dung |
| Thẻ đơn có ảnh, nút Xem chi tiết; bộ lọc trạng thái; mỗi trạng thái một màu | 8 trạng thái đơn theo BR-02, Final chỉ có 1 màu |
| Giá tiền màu nâu cam | Giữ theo quy tắc đã chốt cho trang danh sách, chi tiết tour |
| Nút "Thanh toán qua VNPay" vẫn tắt | Chờ Bước 7, không làm giả |

**Kiểm thử đã chạy:** `npm test` 94/94; `test-e2e-http.js` tất cả đạt; 11 màn hình × 375/768/1280 không cuộn ngang, không lỗi JavaScript; bấm thử thêm người, thuê trang bị, chưa đăng nhập, thiếu thông tin người đi, đặt tour, đồng hồ giữ chỗ chạy, tự hủy, gửi yêu cầu dời (sai/đúng), đánh giá (sai/đúng), xóa giỏ. Tài khoản và đơn thử đã xóa. Ảnh so sánh: `so-sanh-giao-dien/d4-*.png`.

**Lỗi còn tồn:** không phát sinh.

**Việc tiếp theo:** Đợt 5 – trang thông tin, tư vấn, tin tức, 404/500.

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 3: trang tài khoản
**Tính năng đã xong**
- Đăng nhập, đăng ký, quên / đặt lại / đổi mật khẩu: tiêu đề, tab, ô nhập, nút theo đúng số đo của `Frontend-final/account.html`; form hiện nhẹ 0,22 giây (tắt khi giảm chuyển động).
- Hồ sơ: thêm khối "Xin chào + tên + Đăng xuất" như Final (dùng API đăng xuất có sẵn), tiêu đề "Chào mừng bạn trở lại", thẻ rộng 860px.
- Sửa lỗi có từ trước: ô "Số điện thoại" lệch 11px so với ô bên cạnh; tab chưa chọn bị đen như tab đang chọn; khoảng trắng thừa trước footer trên điện thoại.

**File đã sửa:** `public/css/auth.css`, `public/css/account.css`, `public/tai-khoan.html`, `public/js/tai-khoan.js`, file này.

**Khác Frontend-final (cố ý giữ)**
| Điểm khác | Lý do |
|---|---|
| Đăng nhập và đăng ký là 2 trang, không phải 2 tab trong 1 trang | Mỗi trang có URL riêng, giữ được `?next=` |
| Có thêm nút Hiện mật khẩu, link Quên mật khẩu, liên hệ khẩn cấp, đổi mật khẩu | Chức năng đang có (F06, F08) |
| Hồ sơ không có khung trắng bọc ngoài; đơn hàng và lịch sử nằm ở tab riêng | Mỗi mục là một trang; khung ngoài chỉ làm hẹp form trên điện thoại |
| Nút cao 44px (Final 42px) | Dễ bấm bằng ngón tay |
| Không có gợi ý "email UEH nhận ưu đãi sinh viên", không có mục Admin trong hồ sơ | Hệ thống không có ưu đãi này; quản trị vào từ menu Tài khoản |

**Kiểm thử đã chạy:** `npm test` 94/94; `test-e2e-http.js` tất cả đạt; 6 trang × 375/768/1280 không cuộn ngang, không lỗi JavaScript; bấm thử đăng ký sai (5 ô báo lỗi), đăng nhập sai/đúng, quay lại đúng trang, quên mật khẩu, link đặt lại sai, lưu hồ sơ sai/đúng, đăng xuất, đổi mật khẩu tạm (tài khoản thử đã xóa). Ảnh so sánh: `so-sanh-giao-dien/d3-*.png`.

**Lỗi còn tồn:** không phát sinh.

**Việc tiếp theo:** Đợt 4 – giỏ hàng, đặt tour, đơn hàng.

### 2026-12-28 – So sánh giao diện Đợt 1–2 với Frontend-final (không sửa giao diện)
**Đã làm**
- Tóm tắt Đợt 1–2 (chi tiết ở hai mục bên dưới): menu Tour xổ xuống, dải đường mòn, footer, 404/500; khối "Cam kết" ở trang chủ, thẻ đầu trang chi tiết tour, ảnh thật cho 6 tour.
- Chụp trang chủ, danh sách tour, chi tiết tour, giỏ hàng (có hàng và trống) ở 1280/768/375px, bản Final và bản đang chạy; ghép từng cặp (trái Final, phải bản đang chạy). Chụp thêm menu, bộ lọc, tìm kiếm, rê chuột.
- Đo cỡ chữ, màu, khoảng cách, hiệu ứng rê chuột rồi chia khác biệt thành 3 loại: lỗi cần sửa (A), cố ý giữ (B), do dữ liệu thật (C).
- Kết quả khớp: hiệu ứng rê chuột ở trang chủ và danh sách tour; thẻ tour, slider, khối Cam kết; không trang nào cuộn ngang.

**File đã tạo/sửa**
- Tạo: `so-sanh-giao-dien/` (31 ảnh ghép, chỉ có trên máy đã chụp, không đưa lên GitHub).
- Sửa: `.gitignore` (thêm `so-sanh-giao-dien/`), file này.

**Quyết định quan trọng – 11 quy tắc đổi giao diện (áp dụng cho mọi đợt)**
1. Chỉ đổi giao diện (HTML, CSS, phần dựng giao diện trong `public/js`). Không sửa `src/`, `database/`, API, quy tắc nghiệp vụ, phân quyền.
2. Giữ `id`, `name`, `data-*` và phần tử mà JS đang dùng để gọi API; đổi cấu trúc thì sửa JS cho khớp, không làm hỏng chức năng.
3. Hiển thị an toàn: dùng `textContent`, không dùng `innerHTML` với dữ liệu người dùng.
4. Chức năng web có mà Final không có (giữ chỗ 15 phút, hủy/dời, đánh giá, quản trị…): giữ lại, làm theo phong cách mới.
5. Thứ Final có mà hệ thống chưa có (yêu thích, flash sale, % giảm giá, đánh giá giả…): không làm giả, liệt kê để nhóm quyết định.
6. Không dùng số liệu, ảnh người thật, thông tin liên hệ giả ghi sẵn trong Final nếu không có trong dữ liệu.
7. Ảnh lấy từ Final thì chép vào `public/images/`, tên không dấu, không khoảng trắng; không trang nào trỏ vào `Frontend-final/` (không có trên GitHub).
8. Ảnh trên 500 KB phải nén hoặc thu nhỏ (rộng tối đa khoảng 1600px) trước khi dùng.
9. Ảnh từng tour lấy từ CSDL, không gắn cứng trong HTML; muốn thêm ảnh thì đề xuất cách đưa vào `scripts/seed-data` và chờ duyệt.
10. Ảnh có người thật (khách, HDV, thành viên nhóm): liệt kê trước, không tự dùng.
11. Cuối mỗi đợt liệt kê ảnh đã chép và ảnh chưa dùng.

**Cố ý khác Frontend-final**
- **Font:** Be Vietnam Pro (DM Sans của Final làm vỡ dấu tiếng Việt).
- **Header:** nền trắng, dính khi cuộn, rộng hơn; menu có Giới thiệu, Tin tức, Tư vấn, Chính sách; chưa có Cung đường (Đợt 5b). Nền trang giữ `#FBF9F4` (giỏ hàng `#F7F8F5`), Final hiện `#F6F5F0`.
- **Không có:** yêu thích, đổi ngôn ngữ, so sánh tour, % giảm giá, giá gạch, sao mẫu, số khách, tỷ lệ HDV, bảo hiểm 100 triệu.
- **Trang chủ:** khối "Cam kết" ghi 4 điều website có trong phạm vi, vẽ lại 2 biểu tượng; có thêm khối Cấp độ tour (BR-05); thẻ tour hiện cấp độ, số chỗ, ngày đi.
- **Danh sách tour:** 3 cột, phân trang 9 tour (Final 2 cột, hiện hết); bộ lọc theo dữ liệu thật (loại hình, 3 miền + tỉnh, khoảng ngày).
- **Chi tiết tour:** dưới thẻ đầu trang giữ tab, lịch khởi hành, khung đặt, đánh giá, chính sách; nút "Cần tư vấn" thay "Thêm vào giỏ" vì phải chọn đợt trước.
- **Giỏ hàng:** giữ 3 bước, hạng vé, số người, thuê trang bị, tóm tắt giá (F09, F39).
- **Điện thoại, máy tính bảng:** vùng bấm lớn hơn Final ở footer, bộ lọc và nút.
- **Do dữ liệu thật:** loại tour, tên, giá, banner, link và liên hệ footer; 24 tour chưa có ảnh; số trên giỏ đếm tour (BR-08), Final đếm khách.

**Lỗi còn tồn (L39 – chờ nhóm chọn mục cần sửa)**
- Chi tiết tour: A1 màu và góc nút ở thẻ đầu trang; A2 hiệu ứng rê chuột của nút; A3 ở 768px Final xếp dọc, web vẫn 2 cột; A4 thẻ nhỏ hơn (1100×422 so với 1160×478); A5 vị trí và kiểu chữ địa điểm; A6 màu và cỡ chữ lịch trình; A7 nút khung đặt tour bo tròn.
- Giỏ hàng: A8 kiểu nút đặt tour; A9 tiêu đề ở 375px nhỏ (26px so với 32px); A10 giỏ trống dư khoảng trắng trước footer.
- Chung: A11 tỷ lệ cột và giãn chữ logo footer; A12 ô tìm kiếm chưa có tour gợi ý; A13 kiểu dòng nhỏ trên tiêu đề danh sách tour.
- Có ở cả hai bản: ở 768px mũi tên trái của slider đè nhẹ lên chữ.

**Việc tiếp theo:** Đợt 3 – đăng nhập, đăng ký, quên / đặt lại / đổi mật khẩu, hồ sơ. Đề xuất sửa A1–A7, A11, A12 khi nhóm đồng ý; A8–A10 làm ở Đợt 4; A13 tùy nhóm. Vẫn chờ nhóm: ảnh có người (Lảo Thẩn, Tà Xùa), liên hệ thật cho footer, 6 thành viên đồng ý hiện tên ở mục Đội ngũ (trước Đợt 5).

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 2: trang chủ, chi tiết tour, ảnh tour
**Tính năng đã xong**
- Trang chủ: khối "Cam kết" mới (4 thẻ, biểu tượng động, 3 chỉ số). Chỉ ghi điều website thật sự có; số tour đang mở lấy từ API.
- Chi tiết tour: thẻ đầu trang ảnh trái, thông tin phải; giữ nguyên tab, lịch khởi hành, khung đặt, đánh giá, chính sách.
- Ảnh thật cho 6 tour (Fansipan, Tà Năng – Phan Dũng, Bạch Mộc Lương Tử, Nhìu Cồ San, Bidoup, Lang Biang); 24 tour còn lại dùng hình vẽ.
- Danh sách tour đã khớp Final từ trước, chỉ đổi ảnh.

**File đã tạo/sửa**
- Tạo: 6 ảnh `.jpg` trong `public/images/tours/`.
- Sửa: `public/index.html`, `public/tour-chi-tiet.html`, `public/css/home.css`, `style.css`, `tour-chi-tiet.css`, `public/js/home.js`, `tour-chi-tiet.js`, `scripts/seed.js`, `scripts/seed-data/tours.js`, `public/images/CREDITS.md`, `docs/DATABASE.md`, file này.

**Quyết định quan trọng**
- Trường `anh` trong seed là tùy chọn; ghi ảnh không có file thì seed báo lỗi trước khi xóa dữ liệu.
- Không dùng số liệu mẫu của Final (1.420 khách, HDV 1:6, bảo hiểm 100 triệu, % giảm giá, đánh giá giả).
- Lảo Thẩn và Tà Xùa: ảnh có người, nhóm chưa duyệt nên vẫn dùng hình vẽ.
- **Mỗi thành viên cần chạy lại `npm run db:reset`** để thấy ảnh mới (lệnh này xóa dữ liệu thử trong `trekaholic`).

**Kiểm thử đã chạy:** `npm test` 94/94; `node scripts/test-e2e-http.js` tất cả đạt; chụp 375/768/1280 không cuộn ngang, không lỗi JavaScript; chọn đợt → giỏ hàng đúng tiền; tour không tồn tại → báo lỗi; giảm chuyển động → biểu tượng đứng yên.

**Lỗi còn tồn:** thẻ "Thanh toán trực tuyến" nhắc tới VNPay nhưng phần này chưa làm (Bước 7); hai ảnh Fansipan, Tà Năng chưa rõ nguồn gốc, chỉ dùng cho demo.

**Việc tiếp theo:** Đợt 3 – đăng nhập, đăng ký, hồ sơ.

### 2026-12-28 – Giao diện theo Frontend-final, Đợt 1: CSS chung, header, footer
**Tính năng đã xong**
- Menu "Tour" xổ xuống 3 cột Trekking / Hiking / Cắm trại (điện thoại: bấm để mở). Tên tour lấy từ API ở lần mở đầu tiên, không viết cứng.
- Dải đường mòn có người leo núi phía trên footer ở mọi trang khách; đứng yên khi bật giảm chuyển động. Footer đổi sang `#165B33`.
- Trang 404/500 theo màu và kiểu nút mới; logo nét hơn; dọn CSS cũ không trang nào dùng.

**File đã tạo/sửa**
- Tạo: `public/images/trail-divider.svg`.
- Sửa: `public/js/layout.js`, `public/css/style.css`, `header.css`, `home.css`, `public/images/logo.jpg`, `public/images/CREDITS.md`, `docs/ARCHITECTURE.md`, file này. (`.gitignore` có dòng `Frontend-final/` do nhóm thêm trước đó.)

**Quyết định quan trọng**
- Giữ font Be Vietnam Pro: DM Sans trong `Frontend-final/css/style.css` thiếu dấu tiếng Việt nên chữ bị vỡ. Giữ header dính trên cùng khi cuộn.
- Phân loại theo `loai_hinh` trong CSDL, không dùng Nature Walking / Mountain Hiking.
- Không làm yêu thích, đổi ngôn ngữ, flash sale, % giảm giá, số liệu và liên hệ giả – chờ nhóm quyết định.
- Ảnh tour và ảnh có người: chỉ dùng sau khi nhóm duyệt.

**Kiểm thử đã chạy**
- `npm test` 94/94; `node scripts/test-e2e-http.js` tất cả đạt.
- Chrome headless 375/768/1280: 10 trang khách công khai + 404, 500 không cuộn ngang, không lỗi JavaScript; bấm thử menu Tour, phím Esc, bấm ra ngoài, tìm kiếm. Trang cần đăng nhập và giao diện chi tiết từng trang kiểm tra ở các đợt sau.

**Lỗi còn tồn:** liên hệ ở footer (`0900 000 000`, `lienhe@trekaholic.local`) vẫn là thông tin giữ chỗ.

**Việc tiếp theo:** nhóm duyệt đề xuất ảnh tour và ảnh có người, sau đó Đợt 2 (trang chủ, danh sách, chi tiết tour).

### 2026-12-27 – Phần 5: tài liệu (README, DEMO_SCRIPT, vai trò, đối chiếu tài liệu kỹ thuật)
**Tính năng đã xong**
- `README.md` (sửa tại chỗ, không xóa mục cũ): bảng trạng thái chức năng (ghi rõ F12, F41 chưa làm); "Công nghệ dự kiến" → "Công nghệ"; cách cài từ đầu (XAMPP, bảng giải thích biến `.env` gồm `NODE_ENV`, `TRUST_PROXY`, `DEMO_PASSWORD`; 18 bảng); lỗi thường gặp; 5 tài khoản demo kèm việc dùng để thử; chạy kiểm thử (`npm test` + 7 script); chạy qua ngrok; mục 8 cấu trúc thư mục rút gọn; mục 9 giới hạn hiện tại; thêm link tài liệu kỹ thuật.
- Tạo `docs/DEMO_SCRIPT.md`: chuẩn bị (3 cửa sổ trình duyệt cho 3 phiên, `db:reset` ngay trước demo, dự phòng mất mạng), kịch bản 10 phút 6 phần theo vai trò (bấm gì – nói gì), câu hỏi hay gặp kèm chỗ xem, xử lý sự cố.
- Điền `docs/user-roles.md` (trước đây trống): quyền từng vai trò, trang vào được, việc không được làm – đối chiếu với routes, `requireRole`, `departure.service.buildUpdate`, `order.service.STAFF_ACTIONS`, menu `js/quan-tri/layout.js`.
- Đối chiếu tài liệu kỹ thuật với code:
  - `docs/DATABASE.md` ↔ `database/schema.sql`: 18 bảng, mọi cột và giá trị ENUM khớp; số liệu seed mục 4 khớp CSDL (30 tour 10/8/12, 3–4 đợt/tour, 12–20 chỗ, 6 trang bị, 5 đơn mẫu) – không cần sửa.
  - `docs/BUSINESS_RULES.md`: ngưỡng BR-05 (`utils/level.js`), giảm 5% làm tròn nghìn (BR-04), 1.000 ký tự nhận xét, 5 đánh giá/lần, 6 bài/trang, tối đa 20 banner, lý do hủy/dời 10–500 – khớp code, không cần sửa.
  - `docs/ARCHITECTURE.md`: ghi chú các file trong cây thư mục **chưa có** (`payment.routes/controller/service.js`, `ket-qua-thanh-toan.html` – Bước 7) hoặc **đã thay** (`pages.routes.js`, `page.controller.js` → consultation; `don-dat.html` → `don-hang.html`).
- Bảng "Trạng thái theo mã chức năng" F01–F42 ở mục 1 của file này.

**File đã tạo/sửa**
- Tạo: `docs/DEMO_SCRIPT.md`. Điền: `docs/user-roles.md` (file có sẵn, trước đó rỗng).
- Sửa: `README.md`, `docs/ARCHITECTURE.md` (ghi chú cây thư mục), file này. Không sửa code.

**Quyết định quan trọng**
- README và tài liệu chỉ thêm/sửa tại chỗ kèm ghi chú ngày, không ghi đè (CLAUDE.md).
- Kịch bản demo **không** có bước thanh toán; tranh chỗ cuối dùng đợt "Còn 1 chỗ" của Núi Bà Đen, hủy/dời dùng đơn Bidoup của khach2, đánh giá dùng đơn Lảo Thẩn hoàn thành của khach1.

**Lỗi còn tồn:** không phát sinh lỗi mới. Vẫn mở: L37, L05, L19, L16, L26 và Bước 7 (F12, F41); F21 một phần.

**Việc tiếp theo:** nhóm tập theo `docs/DEMO_SCRIPT.md` (chạy `npm run db:reset` trước); sau đó Bước 7 – VNPay Sandbox + email xác nhận (lưu ý L23, L26, L37).

### 2026-12-27 – Phần 4: rà soát bảo mật, L09, kiểm thử HTTP, chụp mọi trang
**Tính năng đã xong**
- Rà soát `/ra-soat` toàn bộ `src/` + `public/js/` (không chỉ phần thay đổi): **không có lỗi Nghiêm trọng**. Đã kiểm: mọi `/api/admin` có `requireLogin` + đúng vai trò (Marketing chỉ nội dung, BR-12); đơn, yêu cầu hủy/dời, đánh giá lọc theo `nguoi_dung_id`; SQL đều dùng `?` (chỗ ghép chuỗi chỉ là hằng số / danh sách trắng `ORDER BY`); `innerHTML` chỉ với khung HTML cố định; ảnh/link banner chỉ đường dẫn nội bộ; upload kiểm tra byte đầu file và xóa file khi lỗi; `checkOrigin` phủ mọi POST/PUT/PATCH/DELETE; đăng nhập tạo lại phiên; `?next=` an toàn; giá tính lại ở server; `.env`, `node_modules/`, `public/uploads/` không bị commit; `npm audit --omit=dev` 0 lỗ hổng.
- Nhóm chọn sửa 2 mục "Nên sửa": (1) **header bảo mật** – `X-Content-Type-Options: nosniff`, chặn nhúng iframe (`X-Frame-Options: DENY` + `frame-ancestors 'none'`), `Referrer-Policy`, tắt `X-Powered-By`; (2) **chống dò email ở "Quên mật khẩu"** – email gửi chạy nền nên email có thật không trả lời chậm hơn.
- **L09:** "Quên mật khẩu" mỗi IP/phiên tối đa 5 lần/15 phút → 429; mỗi tài khoản tối đa 3 link/60 phút (lần sau không gửi nhưng vẫn trả câu chung). Bộ giới hạn tách thành `rateLimit.js` dùng chung với form tư vấn (hành vi tư vấn giữ nguyên 3 lần/10 phút).
- **Kiểm thử HTTP (L21):** script mới `scripts/test-e2e-http.js` – 44 mục đạt (sau khi sửa thêm L36, L38: 52 mục).
- **Chụp màn hình (L20):** 38 trang (15 trang khách công khai, 8 trang cần đăng nhập khách, 15 trang quản trị gồm `tour.html`, `tour-sua.html` cả sửa lẫn thêm mới) × 375/768/1280 = 114 ảnh bằng Chrome headless + DevTools Protocol, đo `scrollWidth`: **không trang nào cuộn ngang, không lỗi JavaScript**. So `/tours` với `Frontend-draft/tours.html` ở 1280px: bố cục, màu, font, khoảng cách khớp.
- Đồng bộ giao diện: cột tên tour ở `/quan-tri/tour` (375px) bị bóp còn 1 chữ/dòng → thêm `.ad-clip` (rộng tối thiểu 140px, bảng cuộn trong khung); chấm chuyển slide trang chủ cao 8px → vùng bấm ~36px (hình giữ nguyên); tiêu đề `404.html`, `500.html` dùng dấu "|" như các trang khác. `.reveal` có ở mọi section trang khách (gắn ở section hoặc khối con); tiền đều qua `formatVND`.

**File đã tạo/sửa**
- Tạo: `src/middlewares/rateLimit.js`, `src/middlewares/securityHeaders.js`, `scripts/test-e2e-http.js`.
- Sửa backend: `src/app.js` (header + tắt X-Powered-By), `src/middlewares/limitConsultation.js` (dùng rateLimit.js), `src/routes/auth.routes.js`, `src/controllers/auth.controller.js` (`forgotLimiter`), `src/services/auth.service.js` (`canSendResetLink`, gửi mail chạy nền), `src/models/passwordReset.model.js` (`countRecentOfUser`), `src/config/env.js` (`resetMaxPerUser`, `resetWindowMinutes`).
- Sửa giao diện: `public/js/quan-tri/tour.js`, `public/css/home.css`, `public/404.html`, `public/500.html`.
- Test: `tests/auth.service.test.js` (+3 test: bộ giới hạn theo phiên/IP, ngưỡng 3 link, header bảo mật).
- Tài liệu: `docs/BUSINESS_RULES.md` (BR-09), `docs/ARCHITECTURE.md` (mục 3, 6), file này.

**Quyết định quan trọng**
- L09 làm **không cần thư viện và bảng mới**: đếm theo IP/phiên trong bộ nhớ (như form tư vấn), đếm theo tài khoản bằng cột `dat_lai_mat_khau.ngay_tao` có sẵn. Quá giới hạn theo tài khoản **không báo lỗi** (tránh lộ email có tồn tại); quá giới hạn theo IP mới báo 429.
- Không bật Content-Security-Policy đầy đủ (trang dùng CDN Bootstrap/Google Fonts và style nội tuyến) – chỉ `frame-ancestors`.
- Các mục rà soát nhóm **chưa chọn sửa** (Góp ý): `trust proxy` khi chạy sau ngrok/HTTPS (L36); production chưa cấu hình Gmail vẫn in nội dung email ra terminal (L37); đăng nhập chưa giới hạn theo IP (L38); thiếu `NODE_ENV` thì mặc định development → lỗi 500 kèm `detail` – sẽ ghi trong README (Phần 5).
- Điểm khác so với `Frontend-draft/` là cố ý (đã chốt trước): lưới 3 cột, ảnh giữ chỗ SVG, không % giảm giá / yêu thích / so sánh / đánh giá giả / cờ, menu thêm Tin tức – Tư vấn – Chính sách.

**Kiểm thử đã chạy**
- `npm test`: 93/93 đạt (thêm 3).
- `node scripts/test-e2e-http.js`: tất cả đạt – Điều hành/khách/Marketing tạo tour → 403; tạo tour → 201, cấp độ tự tính (bỏ qua `cap_do` gửi lên); ảnh JPG thật (thư viện + đại diện) → 201, tên file ngẫu nhiên; file .txt đổi đuôi .jpg / ảnh > 2 MB / GIF / loại ảnh sai → 400 (không để lại file); khach2 thêm giỏ → tổng tiền do server tính (bỏ qua `tong_tien` gửi lên) → chưa tick miễn trừ 400 → đặt 201 → khach1 thấy 0 chỗ, thêm giỏ 409, xem/hủy đơn khach2 404 → khach2 tự hủy → chỗ mở lại; xóa tour có đơn 409, ẩn → không hiện ở danh sách, chi tiết 404; thiếu Origin / Origin lạ 403; gửi form thường 400; header bảo mật ở `/`, `/quan-tri/`, `/api/health`; quên mật khẩu 4 lần cùng email → 3 link, cùng 1 câu trả lời, email không tồn tại cùng câu trả lời, lần 6 → 429.
- `test-booking-db` (21), `test-account-db` (23), `test-admin-db` (70), `test-change-request-db` (43, gồm hủy/dời qua HTTP), `test-review-db` (34, gồm đánh giá qua HTTP), `test-content-db` (54): đều đạt.
- Chạy xong đã `npm run db:reset` lại dữ liệu mẫu.

**Nội dung mẫu cần thay trước khi dùng thật** (không sửa trong Phần 4)
| Nội dung | Ở đâu | Ghi chú |
|---|---|---|
| Ảnh 30 tour + 4 bài viết | `public/images/tours/{trekking,hiking,camping}.svg` (seed `scripts/seed-data/`) | Ảnh giữ chỗ tự vẽ, có chữ "TREKKING/CAMPING" (L05). Thay bằng ảnh tự chụp/có giấy phép, tải ở trang quản trị |
| 3 ảnh phong cảnh (hero, banner mẫu) | `public/images/lao-than.jpg`, `fansipan-dinh.jpg`, `ta-nang-phan-dung.jpg` | `CREDITS.md`: chưa rõ nguồn, chỉ dùng cho demo |
| SĐT, email, địa chỉ liên hệ | footer `public/js/layout.js` dòng 70, `public/tu-van.html` dòng 117–118 | Đang là `0900 000 000`, `lienhe@trekaholic.local`, "TP. Hồ Chí Minh" |
| Số liệu trang Giới thiệu | `public/gioi-thieu.html` dòng 31–34 | "30 cung đường", "3 miền"… viết tay (L19) |
| Nội dung chính sách, FAQ, giới thiệu | `chinh-sach.html`, `cau-hoi-thuong-gap.html`, `gioi-thieu.html` | Claude tự viết – nhóm cần đọc duyệt (nhất là chính sách hủy/dời, bảo mật) |
| Bài viết, banner mẫu | `scripts/seed-data/content.js` | Sửa ở trang quản trị sau khi `db:reset` |
| Tài khoản demo + mật khẩu | `.env` `DEMO_PASSWORD`, `@trekaholic.local` | Chỉ dùng trên máy; đổi/xóa khi chạy thật |
| Logo | `public/images/logo.jpg` | Logo của nhóm (60×60) – giữ nguyên |

**Lỗi còn tồn:** L09, L20, L21 đã xử lý. Thêm L36–L38 (Góp ý chưa sửa) – sau đó nhóm yêu cầu sửa L36, L38 (xem mục "Sửa thêm L36, L38" bên dưới); L37 để lại. L05, L19 vẫn mở (nội dung mẫu). Bước 7 (VNPay, F41) chưa làm, nút VNPay vẫn tắt.

**Sửa thêm L36, L38 (cùng ngày, theo yêu cầu nhóm; L37 để lại làm cùng Bước 7/F41)**
- L36 – chạy qua ngrok/HTTPS: biến mới `TRUST_PROXY` (`.env.example`; mặc định trống = không tin proxy; `1` = tin 1 lớp proxy như ngrok trên cùng máy; `true` bị đổi thành `1` vì tin mọi proxy thì khách giả được IP). `app.set('trust proxy', …)` trong `src/app.js`. Cookie phiên đổi `secure: !isDev` → `secure: 'auto'` (`src/config/session.js`): request http → không có cờ Secure (localhost vẫn đăng nhập được, kể cả `NODE_ENV=production` – trước đây trường hợp này **không đăng nhập được**); request HTTPS (trực tiếp, hoặc qua proxy đã tin) → có Secure. Chạy qua ngrok nhớ đổi cả `APP_URL` thành địa chỉ ngrok (API kiểm tra Origin theo `APP_URL`).
- L38 – `POST /api/auth/login` mỗi IP/phiên tối đa 20 lần **sai** / 15 phút → 429 "Bạn đăng nhập sai quá nhiều lần…" (`loginLimiter` trong `auth.controller.js`, dùng lại `rateLimit.js`). Chỉ đếm lần sai; khóa từng tài khoản sau 5 lần sai (BR-09) giữ nguyên.
- File: `src/config/env.js` (`parseTrustProxy`, `trustProxy`), `src/app.js`, `src/config/session.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js`, `.env.example`, `tests/auth.service.test.js` (+1 test), `scripts/test-e2e-http.js` (+8 mục), `docs/BUSINESS_RULES.md` (BR-09), `docs/ARCHITECTURE.md` (mục 6).
- Kiểm thử: `npm test` 94/94; `test-e2e-http.js` 52 mục đạt – http → cookie không Secure; chưa tin proxy thì `X-Forwarded-Proto: https` giả bị bỏ qua; tin proxy + HTTPS → Secure; 20 lần sai (tài khoản không tồn tại) vẫn 401, lần 21 → 429, phiên mới cùng IP mật khẩu đúng vẫn 429, giả `X-Forwarded-For` khi chưa tin proxy vẫn 429, không tài khoản thật nào bị tính sai. Chạy thật `NODE_ENV=production node src/server.js` trên `http://localhost:3000`: đăng nhập 200, `/api/auth/me` 200. 6 script cũ vẫn đạt; chạy xong `npm run db:reset`.
- Mỗi thành viên: thêm dòng `TRUST_PROXY=` vào `.env` của mình (để trống khi chạy localhost; đặt `1` khi demo qua ngrok).

**Việc tiếp theo:** Phần 5 – README, cập nhật tài liệu, `docs/DEMO_SCRIPT.md` (chờ nhóm xác nhận Phần 4).

### 2026-12-27 – Vai trò Marketing + F34 bài viết + F35 banner trang chủ
**Tính năng đã xong**
- Vai trò `marketing`: Quản trị tạo tài khoản ở `/quan-tri/nguoi-dung` (mật khẩu tạm như F17). Marketing chỉ thấy nhóm menu "Nội dung" (Bài viết, Banner, Đánh giá); mở trang vận hành thì thấy "Trang này không dành cho vai trò Marketing"; API vận hành trả 403. Điều hành không vào được 3 mục nội dung. Tài khoản mẫu `marketing@trekaholic.local`.
- F34: `/tin-tuc` lấy bài từ CSDL (6 bài/trang, mới nhất trước); trang đọc bài riêng `/tin-tuc-chi-tiet?slug=` (ảnh, tóm tắt, nội dung, 3 bài khác; bài ẩn/không có → "Không tìm thấy bài viết"). Quản trị `/quan-tri/bai-viet` (lọc, tìm, phân trang) + `/quan-tri/bai-viet-sua` (thêm/sửa, xem trước nội dung, tải ảnh, Hiện/Ẩn). 4 bài viết cũ của `tin-tuc.html` chuyển thành dữ liệu mẫu.
- F35: slider trang chủ lấy banner từ `/api/banners` (tối đa 5 banner đang bật, có ảnh, trong thời gian hiển thị); không có banner → giữ 3 slide mặc định. Quản trị `/quan-tri/banner`: thẻ banner kèm trạng thái hiển thị (Đang hiện / Tắt / Thiếu ảnh / Chưa tới giờ / Hết hạn), form thêm/sửa trong modal, tải ảnh, bật/tắt, xóa. 3 slide cũ chuyển thành banner mẫu.
- F38: Marketing được ẩn/hiện đánh giá (đóng L34); bộ lọc tour ở trang đánh giá dùng API riêng `/api/admin/reviews/tour-options`.

**File đã tạo/sửa**
- CSDL + seed: `database/schema.sql` (vai_tro thêm `marketing`, bảng `bai_viet`, `banner` – 18 bảng), `scripts/db-schema.js`, `scripts/seed.js`, `scripts/seed-data/others.js` (tài khoản marketing), tạo `scripts/seed-data/content.js`.
- Tạo backend: `src/models/post.model.js`, `banner.model.js`; `src/services/post.service.js`, `banner.service.js`, `admin/post.service.js`, `admin/banner.service.js`; `src/controllers/content.controller.js`, `admin/post.controller.js`, `admin/banner.controller.js`; `src/routes/content.routes.js`, `admin/posts.routes.js`, `admin/banners.routes.js`.
- Sửa backend: `src/routes/index.routes.js`, `admin/index.routes.js` (nhóm nội dung trước chốt `quan_tri`/`dieu_hanh`), `admin/reviews.routes.js`, `src/controllers/admin/review.controller.js`, `user.controller.js`, `src/services/admin/user.service.js`, `src/middlewares/requireRole.js`, `upload.js` (hàm tạo upload theo thư mục), `src/utils/uploads.js` (3 thư mục tours/posts/banners).
- Tạo giao diện: `public/tin-tuc-chi-tiet.html`, `js/tin-tuc.js`, `js/tin-tuc-chi-tiet.js`, `js/post-content.js`, `quan-tri/bai-viet.html`, `bai-viet-sua.html`, `banner.html`, `js/quan-tri/bai-viet.js`, `bai-viet-sua.js`, `banner.js`.
- Sửa giao diện: `public/tin-tuc.html`, `index.html`, `js/slider.js`, `js/layout.js`, `js/doi-mat-khau.js`, `js/quan-tri/layout.js` (menu theo vai trò, trang từ chối, `Admin.upload`), `quan-tri/nguoi-dung.html`, `css/pages.css`, `css/admin.css`.
- Test: tạo `tests/content.service.test.js`, `scripts/test-content-db.js`.
- Tài liệu: `docs/DATABASE.md` (2.1, 2.17, 2.18, mục 4), `docs/BUSINESS_RULES.md` (BR-12, BR-11), `docs/ARCHITECTURE.md`, file này.

**Quyết định quan trọng (nhóm chốt 2026-12-27)**
- Nội dung bài = văn bản thường + quy ước (dòng trống = đoạn, `## ` = tiêu đề nhỏ, `- ` = gạch đầu dòng), không lưu HTML; trang khách dựng bằng `textContent`.
- Đọc bài ở trang riêng `/tin-tuc-chi-tiet`. Bài mới là nháp (ẩn); bài chỉ ẩn, không xóa. Banner được xóa hẳn (kèm file ảnh).
- Link banner chỉ trong website (bắt đầu `/`, không `//`, không khoảng trắng/`\`); banner chỉ bật được khi có ảnh; tối đa 20 banner, trang chủ hiện 5.
- Quyền: Marketing = Bài viết + Banner + Đánh giá; Quản trị vào tất cả.

**Kiểm thử đã chạy**
- `npm run db:reset`: 18 bảng; 5 tài khoản, 4 bài viết, 3 banner.
- `npm test`: 90/90 đạt (thêm 10 test: quy ước nội dung, slug, link nội bộ, ngày giờ, trạng thái hiển thị banner).
- `node scripts/test-content-db.js`: tất cả đạt (marketing vào tours/orders/dashboard → 403, điều hành vào posts/banners → 403, bài nháp không hiện ở trang khách, slug trùng → 409, upload sai loại → 400, bật banner thiếu ảnh → 409, xóa banner xóa luôn file, quản trị tạo được tài khoản marketing).
- Script cũ `test-booking-db`, `test-account-db`, `test-admin-db`, `test-change-request-db`, `test-review-db` vẫn đạt.
- Chụp Chrome headless 375/768/1280: trang chủ (slider từ CSDL giống hệt 3 slide cũ), `/tin-tuc`, trang đọc bài, bài không tồn tại, `/quan-tri/bai-viet`, `bai-viet-sua` (sửa + thêm mới), `/quan-tri/banner` (+ modal), Marketing mở trang đơn hàng, Điều hành mở trang bài viết – không cuộn ngang.

**Lỗi còn tồn:** L35 (máy cũ cần ALTER `vai_tro` + tạo 2 bảng mới), L05 (ảnh bài viết mẫu dùng ảnh giữ chỗ SVG, hero bài viết hiện chữ "CAMPING"), L19 (số liệu trang Giới thiệu vẫn tĩnh).

**Việc tiếp theo:** Phần 4 – rà soát bảo mật, L09, kiểm thử HTTP, chụp toàn bộ trang.

### 2026-12-27 – F15 + F38: đánh giá sau chuyến đi, ẩn/hiện đánh giá (phần đánh giá của F04)
**Tính năng đã xong**
- Khách có đơn "Hoàn thành" đánh giá ở `/lich-su-tour`: modal 5 sao (radio, dùng được bằng bàn phím) + nhận xét ≤ 1.000 ký tự. Mỗi đơn 1 lần, gửi rồi không sửa. Đã đánh giá thì hiện lại đánh giá của mình; bị ẩn thì ghi "đã bị ẩn" kèm lý do. Chi tiết đơn hoàn thành có nút "Đánh giá chuyến đi" dẫn về lịch sử tour.
- Trang chi tiết tour: tab + section "Đánh giá" (`.reveal`) – điểm trung bình, số đánh giá, danh sách 5 đánh giá/lần + nút "Xem thêm"; chưa có thì ghi "Chưa có đánh giá…". Hero có dòng "★ 4,6 (5 đánh giá)" như `detail-rating` của bản nháp.
- Thẻ tour ở `/tours` và trang chủ: dòng "★ 4,6 (5 đánh giá)" (kiểu `.tour-rating` của bản nháp), chỉ hiện khi tour đã có đánh giá.
- Quản trị: trang `/quan-tri/danh-gia` – lọc trạng thái / số sao / tour, phân trang; "Ẩn" bắt buộc lý do 5–255 ký tự, "Hiện lại". Mục "Đánh giá" trên thanh bên chỉ hiện với Quản trị.

**File đã tạo/sửa**
- CSDL: `database/schema.sql` (`danh_gia` thêm `ly_do_an`, `an_luc`, `nguoi_an_id`, chỉ mục `(trang_thai, ngay_tao)`, khóa ngoại `nguoi_an_id`).
- Tạo: `src/models/review.model.js`, `src/services/review.service.js`, `src/services/admin/review.service.js`, `src/controllers/admin/review.controller.js`, `src/routes/admin/reviews.routes.js`, `public/quan-tri/danh-gia.html`, `public/js/quan-tri/danh-gia.js`, `tests/review.service.test.js`, `scripts/test-review-db.js`.
- Sửa: `src/services/tour.service.js` (thẻ + chi tiết có `diem_tb`, `so_danh_gia`), `src/controllers/tour.controller.js`, `src/routes/tours.routes.js` (`GET /api/tours/:slug/reviews`), `src/services/account.service.js` (`/trips` kèm `danh_gia`), `src/controllers/account.controller.js`, `src/routes/account.routes.js` (`POST /api/account/orders/:maDon/review`), `src/models/order.model.js` (`listCompletedByUser` lấy thêm `d.id`), `src/routes/admin/index.routes.js`.
- Giao diện: `public/lich-su-tour.html` + `js/lich-su-tour.js`, `public/don-hang-chi-tiet.html` + `.js`, `public/tour-chi-tiet.html` + `js/tour-chi-tiet.js` + `css/tour-chi-tiet.css`, `public/js/tours.js` + `css/tours.css`, `public/js/home.js`, `public/js/api.js` (hàm `tourRating()` dùng chung cho thẻ tour), `public/css/account.css`, `public/css/admin.css`, `public/js/quan-tri/layout.js` (mục menu + nhãn trạng thái đánh giá).
- Tài liệu: `docs/DATABASE.md` (2.15 + câu ALTER), `docs/BUSINESS_RULES.md` (BR-11 mới), `docs/ARCHITECTURE.md`, file này.

**Quyết định quan trọng (nhóm chốt 2026-12-27)**
- Không cho sửa/xóa đánh giá; chỉ ẩn/hiện. Thêm 3 cột lưu lần ẩn gần nhất (giống khóa tài khoản F24), hiện lại vẫn giữ để tra cứu.
- Quyền F38: Quản trị + Marketing (Marketing làm ở Phần 3; hiện tại API chỉ cho `quan_tri`, Điều hành → 403).
- Tên người đánh giá rút gọn "An N."; không lộ email/SĐT. Không tạo đánh giá giả trong seed.
- Đơn được khóa (`FOR UPDATE`) khi tạo đánh giá + UNIQUE `don_dat_id` → bấm 2 lần cùng lúc không tạo 2 đánh giá.

**Kiểm thử đã chạy**
- `npm test`: 80/80 đạt (thêm 6 test hàm thuần đánh giá).
- `node scripts/test-review-db.js`: 34/34 đạt (đơn chưa hoàn thành → 409, đơn người khác → 404, lần 2 → 409, điểm 4,5 → ẩn → 5,0 → hiện lại 4,5; HTTP: chưa đăng nhập 401, khách/điều hành vào `/api/admin/reviews` 403, quản trị 200).
- Các script cũ `test-booking-db`, `test-account-db`, `test-admin-db`, `test-change-request-db` vẫn đạt.
- Chụp Chrome headless ở 375/768/1280: `/tour-chi-tiet`, `/tours`, `/`, `/lich-su-tour` (+ modal), `/quan-tri/danh-gia` – không cuộn ngang. Đã sửa màu sao ở bảng quản trị bị CSS bảng đè thành đen.
- Ô chọn sao: sao xếp đúng thứ tự 1 → 5 trong HTML, màu do JS gắn class `.is-on` (trước đây xếp ngược nên phím ←/→ đi ngược chiều nhìn thấy). Đã thử bằng Chrome headless: chọn 1 sao, → → ra 3 sao, ← về 2 sao.

**Lỗi còn tồn:** L33 (ALTER `danh_gia` trên máy cũ), L34 (Marketing chưa có quyền).

**Việc tiếp theo:** Phần 3 – vai trò Marketing + F34 bài viết + F35 banner (đề xuất bảng trước).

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

### 2026-12-27 – Sửa L31: hủy cả đợt tự từ chối yêu cầu dời TỚI đợt đó

**Tính năng đã xong**
- "Hủy cả đợt": trong cùng transaction, các yêu cầu dời `cho_xu_ly` của đơn ở đợt khác muốn chuyển tới đợt bị hủy tự chuyển **Từ chối** (lý do "Đợt khởi hành mới đã bị hủy"); đơn `yeu_cau_huy_doi → da_xac_nhan` qua `changeOrderStatus` (người thực hiện = quản trị hủy đợt), vẫn ở đợt cũ; sau commit gửi email kết quả cho khách.
- Thông báo ở `/quan-tri/lich-khoi-hanh` có thêm "tự từ chối N yêu cầu dời tới đợt này"; API trả thêm `so_yeu_cau_doi_tu_choi`.

**File đã tạo/sửa**
- Sửa: `src/models/changeRequest.model.js` (`findPendingMovesTo`), `src/services/admin/departure.service.js`, `public/js/quan-tri/lich-khoi-hanh.js`, `scripts/test-change-request-db.js`.
- Tài liệu: `docs/BUSINESS_RULES.md` (BR-02 thêm 1 dòng, BR-10), `docs/DATABASE.md` (2.11), file này.

**Quyết định quan trọng**
- Thứ tự khóa giữ nguyên quy ước: đợt → yêu cầu → đơn.

**Kiểm thử**
- `node scripts/test-change-request-db.js`: 41/41 đạt (thêm 4 kiểm tra L31); `scripts/test-admin-db.js` đạt; `npm test` 74/74.

**Lỗi còn tồn**
- Không phát sinh lỗi mới.

**Việc tiếp theo**
- PHẦN 2: F15 + F38 – đánh giá tour.

### 2026-12-27 – F14 + F32: yêu cầu hủy/dời đơn đã thanh toán và nhân viên duyệt (đóng L24)

**Tính năng đã xong**
- Khách (`/don-hang-chi-tiet`): đơn `da_xac_nhan` trước ngày đi có 2 nút **Yêu cầu dời ngày** / **Yêu cầu hủy** (server quyết định qua `co_the_yeu_cau`).
  - Hộp thoại hiện **số tiền đã thanh toán** + câu chính sách (không có % hoàn). Dời: chọn đợt khác cùng tour còn đủ chỗ (kèm số chỗ còn), lý do 10–500 ký tự.
  - Gửi xong đơn → **Yêu cầu hủy/dời**, chỗ vẫn giữ; khối "Yêu cầu hủy/dời" hiện trạng thái, lý do, phản hồi của nhân viên; đơn đã hoàn tiền hiện dòng "Đã hoàn … ngày …".
  - API: `GET /api/account/orders/:maDon/change-options`, `POST /api/account/orders/:maDon/change-request` (201). Đơn người khác → 404; gửi trùng / đã tới ngày đi → 409; dữ liệu sai → 400.
- Quản trị + Điều hành (`/quan-tri/yeu-cau`, mục mới trên thanh bên; ô "Yêu cầu hủy/dời" ở Tổng quan có số chờ): danh sách lọc theo trạng thái/loại, chờ xử lý lên đầu; hộp thoại xem chi tiết (dời: hiện số chỗ còn của đợt mới ngay lúc này) và nút **Đồng ý / Từ chối**.
  - Duyệt hủy → `can_hoan_tien` (chỗ mở lại ngay). Duyệt dời → khóa cả 2 đợt (id tăng dần), kiểm tra lại chỗ, gắn đơn sang đợt mới → `da_xac_nhan`. Đợt mới không đủ chỗ → 409, không đổi gì. Từ chối bắt buộc lý do 5–200 ký tự → `da_xac_nhan`.
  - Mọi lần đổi trạng thái qua `changeOrderStatus` (ghi `nhat_ky_don` kèm người thực hiện). Email kết quả gửi sau commit (chưa cấu hình Gmail → in ra terminal).
- Ghi nhận hoàn tiền (`/quan-tri/don-hang-chi-tiet`): hộp thoại 3 ô – số tiền (điền sẵn tổng tiền, 1..tổng tiền), ngày hoàn (từ ngày đặt tới hôm nay), ghi chú 3–200 ký tự → lưu `so_tien_hoan`, `ngay_hoan_tien`, nhật ký "Đã hoàn …đ ngày …", email báo khách. Dùng cho cả đơn `can_hoan_tien` do "Hủy cả đợt".
- Hủy cả đợt: yêu cầu đang chờ của các đơn trong đợt được đóng tự động trong cùng transaction.
- Trang chi tiết đơn quản trị hiện khối "Yêu cầu hủy/dời của khách" + số tiền đã hoàn.

**File đã tạo/sửa**
- Tạo: `src/models/changeRequest.model.js`, `src/services/changeRequest.service.js`, `src/services/admin/changeRequest.service.js`, `src/controllers/admin/changeRequest.controller.js`, `src/routes/admin/requests.routes.js`, `public/quan-tri/yeu-cau.html`, `public/js/quan-tri/yeu-cau.js`, `tests/change-request.service.test.js`, `scripts/test-change-request-db.js`.
- Sửa: `database/schema.sql` (2 cột `don_dat`, 2 chỉ mục `yeu_cau_huy_doi`), `scripts/seed.js` (thêm đơn `da_xac_nhan` khach2 – Bidoup 2 người), `src/models/order.model.js` (`moveToDeparture`, `setRefund`, thêm cột khi đọc đơn), `src/services/booking.service.js` (`changeRequestBlocker`, chi tiết đơn có `yeu_cau`, `co_the_yeu_cau`, `so_tien_hoan`), `src/services/admin/order.service.js` (`validateRefund`, email hoàn tiền, chi tiết đơn có `yeu_cau`), `src/services/admin/departure.service.js`, `src/services/admin/report.service.js` (số yêu cầu chờ), `src/controllers/account.controller.js`, `src/routes/account.routes.js`, `src/routes/admin/index.routes.js`, `public/don-hang-chi-tiet.html`, `public/js/don-hang-chi-tiet.js`, `public/css/account.css`, `public/quan-tri/don-hang-chi-tiet.html`, `public/js/quan-tri/don-hang-chi-tiet.js`, `public/js/quan-tri/layout.js`, `public/quan-tri/index.html`, `public/js/quan-tri/tong-quan.js`, `public/css/admin.css`, `public/chinh-sach.html`, `scripts/test-admin-db.js` (hoàn tiền phải có số tiền + ngày).
- Tài liệu: `docs/DATABASE.md` (2.7, 2.11, câu ALTER, đơn mẫu), `docs/BUSINESS_RULES.md` (BR-10 chi tiết chốt 2026-12-27), `docs/ARCHITECTURE.md`, file này.

**Quyết định quan trọng** (nhóm chốt 2026-12-27)
- Không đặt % hoàn/phí: trang chỉ hiện số đã trả, mức hoàn nhân viên trao đổi (đúng mục "Ngoài phạm vi: hoàn tiền tự động theo %").
- Dời sang đợt khác giá: giữ nguyên số tiền đã trả.
- Lưu hoàn tiền bằng 2 cột mới ở `don_dat` (không thêm bảng); ghi chú nằm trong `nhat_ky_don`.
- Hạn gửi: muộn nhất hôm trước ngày đi; khách không tự rút yêu cầu (BR-02 không có bước đó).
- Thứ tự khóa thống nhất: đợt khởi hành → yêu cầu/đơn (giống tạo đơn và hủy cả đợt) để tránh deadlock.
- Lý do từ chối/ghi chú duyệt khách **thấy được** (hiện ở chi tiết đơn + email); tên nhân viên không hiện cho khách.

**Kiểm thử**
- `npm test`: 74/74 đạt (7 test mới trong `tests/change-request.service.test.js`).
- `node scripts/test-change-request-db.js`: 37/37 đạt – gửi/duyệt hủy, chỗ trả lại đúng; hoàn tiền sai số tiền → 400, đúng → lưu cột + nhật ký; dời cùng tour/khác tour/đúng đợt cũ; đợt mới chỉ còn 1 chỗ → 409 không đổi gì; từ chối thiếu lý do → 400; đợt đi hôm nay → 409; hủy cả đợt đóng yêu cầu chờ. HTTP thật: không JSON → 400, Origin lạ → 403, chưa đăng nhập → 401, đơn người khác → 404, khách vào `/api/admin/requests` → 403, dieu_hanh duyệt → 200.
- `scripts/test-admin-db.js`, `test-booking-db.js`, `test-account-db.js` chạy lại đều đạt.
- Chụp Chrome headless (dữ liệu thật qua API): `/don-hang-chi-tiet` (nút, hộp thoại dời 375px, hộp thoại hủy 1280px, sau khi gửi, chờ hoàn tiền), `/quan-tri/yeu-cau` (+ hộp thoại 375px), `/quan-tri/don-hang-chi-tiet` (+ hộp thoại hoàn tiền 375px), `/quan-tri/` ở 375/768/1280: **không trang nào cuộn ngang**. Đã sửa nút "Xử lý" bị xuống 2 dòng ở 1280px. Chạy xong đã `npm run db:reset` lại dữ liệu mẫu.

**Lỗi còn tồn**
- L30 (ALTER cho máy cũ), L31 (yêu cầu dời tới đợt bị hủy không tự đóng), L32 (email chưa gửi thật). Bước 7 (VNPay, F41) chưa làm, nút VNPay vẫn tắt.

**Việc tiếp theo**
- PHẦN 2: F15 + F38 – đánh giá sau chuyến đi và ẩn/hiện đánh giá.

### 2026-12-26 – Rà soát tiến độ so với REQUIREMENTS.md (chỉ đọc, không sửa code)

**Tính năng đã xong**
- Không có tính năng mới. Đã đối chiếu từng mã F với code; code F17 đã commit (`0e1bbf7`), cây làm việc sạch, không có code làm dở.
- Bắt buộc: 19 xong (F01–F03, F05–F10, F13, F17, F20, F22, F23, F26, F27, F31, F39, F40), 1 một phần (F21), 4 chưa làm (F12, F41, F14, F32).
- Nên có: 4 xong (F11, F24, F25, F42), 1 một phần (F04: trang tĩnh xong, thiếu đánh giá; bài viết chưa lấy từ CSDL – L19), chưa làm F15, F34, F35, F38 và vai trò Marketing.
- Nâng cao (F16, F18, F19, F28, F29, F30, F33, F36, F37): không làm, đúng phạm vi.

**Việc đang làm dở**
- Bước 8: còn F14 (yêu cầu hủy/dời) – chờ Bước 7.
- Bước 9: còn F32 (duyệt hủy/dời) – làm cùng F14; F21 làm một phần, chờ nhóm chốt.
- Bước 10: còn đánh giá (F15, F38), Marketing (F34, F35), rà soát bảo mật và kiểm thử cuối.

**File đã tạo/sửa**
- Sửa: `docs/PROGRESS.md` (bảng tổng quan Bước 9, 10; mục "Việc tiếp theo"; mục nhật ký này).

**Quyết định quan trọng**
- Ưu tiên Bước 7 (VNPay + email) trước mọi việc khác vì F14, F32, F15 cần đơn đã thanh toán thật.
- F21: ghi nhận là "một phần" thay vì "xong" cho tới khi nhóm xác nhận cách làm hiện tại đạt tiêu chí nghiệm thu.

**Lỗi còn tồn**
- Không phát sinh lỗi mới; danh sách lỗi mở xem mục 2 (đáng chú ý trước Bước 7: L23, L26).

**Việc tiếp theo**
- Lập kế hoạch Bước 7 (F12, F41) và chờ nhóm duyệt. Thứ tự các bước sau xem mục 3.

### 2026-12-26 – F17: tạo tài khoản nhân viên với mật khẩu tạm; F24: khóa tài khoản có lý do (đóng L25)

**Tính năng đã xong**
- Quản trị tạo tài khoản nhân viên ở `/quan-tri/nguoi-dung` (nút "+ Tạo tài khoản nhân viên"): họ tên, email, SĐT, vai trò `dieu_hanh` hoặc `quan_tri`. API `POST /api/admin/users` (chỉ `quan_tri`; dieu_hanh → 403). Dữ liệu sai → 400 kèm lỗi từng ô; email/SĐT trùng → 409; vai trò `khach` → 400.
- Hệ thống sinh **mật khẩu tạm** 12 ký tự bằng `crypto.randomInt` (có chữ + số, bỏ ký tự dễ nhầm 0/O/o/1/l/I), lưu dạng bcrypt, trả về **1 lần** trong câu trả lời (`Cache-Control: no-store`); không ghi log, không gửi email. Trang hiện hộp thoại mật khẩu tạm + nút "Sao chép" + cảnh báo "chỉ hiện một lần"; đóng hộp thoại là xóa khỏi trang.
- Cột `nguoi_dung.phai_doi_mat_khau = 1` cho tài khoản mới. Phiên (`req.session.user`, `/api/auth/me`, kết quả đăng nhập) có thêm `phai_doi_mat_khau`.
  - Middleware mới `requirePasswordChange` (sau `refreshSessionUser`): còn mật khẩu tạm thì `/api/admin/...`, `/api/account/...`, `/api/bookings/...`, `/api/payment/:maDon` → 403 "Bạn cần đổi mật khẩu tạm trước khi tiếp tục"; vẫn cho `PUT /api/account/password`, `/api/auth/me`, đăng xuất và API công khai.
  - Trang mới `/doi-mat-khau?next=` (dùng `auth.css`, không `.reveal`): nhập mật khẩu tạm + mật khẩu mới. Đăng nhập xong, trang khách (`layout.js`), trang quản trị (`quan-tri/layout.js`) và trang đăng nhập đều tự chuyển sang đây khi còn cờ; đổi xong quay về `next` (mặc định `/quan-tri/` với nhân viên).
  - `userModel.updatePassword` luôn đặt `phai_doi_mat_khau = 0` → cả đổi mật khẩu lẫn "Quên mật khẩu" đều xóa cờ.
- Khóa tài khoản bắt buộc lý do 5–255 ký tự (hộp thoại `Admin.prompt`; API thiếu lý do → 400). Lưu `ly_do_khoa`, `khoa_luc`, `nguoi_khoa_id` của lần khóa gần nhất; mở khóa giữ nguyên để xem lại. Bảng người dùng hiện "Khóa <giờ ngày> bởi <tên>: <lý do>" (đỏ) hoặc "Lần khóa gần nhất (…)" (xám) dưới nhãn trạng thái, và nhãn "Chưa đổi mật khẩu tạm" dưới họ tên.

**File đã tạo/sửa**
- Tạo: `src/middlewares/requirePasswordChange.js`, `public/doi-mat-khau.html`, `public/js/doi-mat-khau.js`.
- Sửa: `database/schema.sql`, `src/models/user.model.js` (`createStaff`, `lockAccount`, `unlockAccount` thay `setStatus`; danh sách có lý do khóa + tên người khóa), `src/services/admin/user.service.js` (`createStaffUser`, `generateTempPassword`, `validateStaff`, `parseLockReason`), `src/controllers/admin/user.controller.js`, `src/routes/admin/users.routes.js`, `src/services/auth.service.js` (`toSessionUser` có `phai_doi_mat_khau`), `src/middlewares/refreshSessionUser.js`, `src/controllers/account.controller.js`, `src/routes/index.routes.js`, `public/js/api.js` (`redirectIfMustChangePassword`), `public/js/layout.js`, `public/js/auth-common.js`, `public/js/dang-nhap.js`, `public/js/quan-tri/layout.js`, `public/quan-tri/nguoi-dung.html`, `public/js/quan-tri/nguoi-dung.js`, `public/css/admin.css`, `public/css/auth.css`, `tests/admin-user.service.test.js`, `scripts/test-admin-db.js`.
- Tài liệu: `docs/DATABASE.md` (mục 2.1 + câu ALTER), `docs/BUSINESS_RULES.md` (BR-09 thêm 1 dòng), `docs/ARCHITECTURE.md` (middleware, trang, route mới), file này.

**Quyết định quan trọng**
- Mật khẩu tạm do hệ thống tự sinh và chỉ hiện 1 lần (nhóm chọn 2026-12-26) – quản trị không tự đặt, tránh mật khẩu yếu/dùng lại.
- Chỉ giữ lần khóa gần nhất (nhóm chọn) – thêm cột vào `nguoi_dung`, không thêm bảng lịch sử.
- Làm mất mật khẩu tạm → nhân viên dùng "Quên mật khẩu" (nhóm chọn), không làm nút cấp lại.
- Chặn ở server bằng middleware (không chỉ chuyển trang ở trình duyệt): người biết mật khẩu tạm nhưng chưa đổi không gọi được API quản trị.
- Form tạo tài khoản chỉ có vai trò nhân viên; khách vẫn tự đăng ký ở `/dang-ky`. Đổi vai trò ở bảng vẫn giữ như cũ.

**Kiểm thử**
- `npm test`: 67/67 (thêm 4 test: mật khẩu tạm đủ mạnh + không trùng trong 200 lần, kiểm tra form tạo nhân viên, lý do khóa, `requirePasswordChange` cho/chặn đúng đường dẫn).
- `node scripts/test-admin-db.js`: 69/69 qua HTTP + CSDL thật (tạo nhân viên → đăng nhập mật khẩu tạm → API quản trị 403 → đổi mật khẩu → 200; mật khẩu tạm cũ hết dùng được; dieu_hanh tạo → 403; trùng email → 409; khóa không lý do → 400; mở khóa giữ lý do). Script tự xóa tài khoản thử `nv-thu-nghiem-...`.
- Chụp Chrome headless `/quan-tri/nguoi-dung` và `/doi-mat-khau` ở 375/768/1280: không cuộn ngang; hộp thoại tạo tài khoản, mật khẩu tạm, lý do khóa hiển thị đủ ở 375px.

**Lỗi còn tồn**
- L27 (mỗi máy chạy ALTER `nguoi_dung`), L28 (mật khẩu tạm không có hạn, chưa có nút cấp lại), L29 (chỉ lưu lần khóa gần nhất).

**Việc tiếp theo**
- Bước 7 – VNPay + email (xem L23).

### 2026-12-26 – Trang quản trị lần 2/2: đơn hàng, hủy cả đợt, tư vấn, người dùng, thống kê (F23, F27, F31, F17, F24, F25)

**Tính năng đã xong**
- Phiên đăng nhập: middleware `refreshSessionUser` đọc lại `trang_thai` + `vai_tro` ở mỗi request `/api` có đăng nhập. Tài khoản bị khóa → bỏ phiên ngay, API trả 401 "Tài khoản của bạn đã bị khóa…" (khóa = đăng xuất ngay mọi phiên, không cần viết SQL vào bảng `sessions`); đổi vai trò có hiệu lực ngay.
- API `/api/admin/...` mới (đều qua `requireLogin` + `requireRole('quan_tri','dieu_hanh')`):
  - Đơn (cả hai vai trò): `GET /orders?trang_thai=&tour_id=&lich_khoi_hanh_id=&tu_ngay=&den_ngay=&q=&page=` (q = mã đơn hoặc email, ngày = ngày đặt), `GET /orders/:maDon` (người đặt, người đi, trang bị, giá, thanh toán, nhật ký kèm tên người thực hiện, `hanh_dong` – các nút được bấm), `PATCH /orders/:maDon/status {trang_thai, ly_do}`.
  - Đợt: `POST /departures/:id/cancel {ly_do}` (chỉ `quan_tri`), `GET /departures/:id/travelers.csv` (F27, cả hai vai trò).
  - Tư vấn (cả hai vai trò): `GET /consultations?trang_thai=&tu_ngay=&den_ngay=&q=&page=` (ngày = ngày dự kiến đi, mới nhất trước, kèm `so_moi`), `PATCH /consultations/:id {trang_thai, ghi_chu_noi_bo}`.
  - Người dùng (chỉ `quan_tri`): `GET /users?q=&vai_tro=&trang_thai=&page=`, `PATCH /users/:id/status`, `PATCH /users/:id/role`.
  - Thống kê: `GET /reports/summary?nam=` (chỉ `quan_tri`), `GET /dashboard` (số tư vấn mới, cả hai vai trò).
- Đổi trạng thái đơn CHỈ qua `bookingService.changeOrderStatus` (ghi `nhat_ky_don`: người thực hiện + lý do bắt buộc 3–255 ký tự). Nhân viên chỉ làm được: `da_xac_nhan → hoan_thanh` (khi ngày về đã qua) và `can_hoan_tien → da_hoan_tien`.
- Hủy cả đợt: lý do bắt buộc 5–200 ký tự; 1 transaction khóa đợt → đơn `cho_thanh_toan` → `da_huy`, `da_xac_nhan`/`yeu_cau_huy_doi` → `can_hoan_tien` (qua `changeOrderStatus`), đợt → `huy`; sau commit mới gửi email từng khách (chưa cấu hình Gmail thì in ra terminal). Đợt đã hủy / đã khởi hành → 409.
- CSV người đi: chỉ đơn `da_xac_nhan`, có BOM (Excel đọc được tiếng Việt), chặn chèn công thức (ô bắt đầu `= + - @`).
- Thống kê: doanh thu + số đơn + số khách 12 tháng (chỉ `da_xac_nhan`, `hoan_thanh`), số đơn theo 8 trạng thái, top 5 tour theo doanh thu, tỉ lệ lấp đầy các đợt sắp tới (chung + 10 đợt gần nhất), số tư vấn mới. Vẽ bằng bảng + thanh ngang CSS.
- Giao diện `public/quan-tri/`: thay các mục "Đang xây dựng" bằng trang thật: Đơn hàng (lọc, phân trang), Chi tiết đơn (nút đổi trạng thái kèm ô lý do), Tư vấn (hộp thoại đổi trạng thái + ghi chú nội bộ), Người dùng (chọn vai trò, Khóa/Mở khóa; dòng của chính mình bị tắt), Thống kê. Trang Đợt khởi hành: nút "Sửa" + menu "Thêm ▾" (xem đơn của đợt, tải CSV, đổi trạng thái, Hủy cả đợt…). Điều hành không thấy mục Người dùng/Thống kê và nút Hủy đợt. Hỏi xác nhận trước khi hủy đợt, khóa/mở khóa, đổi vai trò, đánh dấu hoàn thành/đã hoàn tiền.
- Kiểm thử:
  - `npm test` 63/63 qua (thêm `tests/admin-order.service.test.js`, `tests/admin-user.service.test.js`, `tests/admin-report.service.test.js`).
  - `node scripts/test-admin-db.js` trên CSDL thật, 48/48 đạt (tự dọn dữ liệu): qua HTTP dieu_hanh đổi vai trò / xem người dùng / thống kê / hủy đợt → 403; khóa khach2 → phiên đang mở nhận 401 ngay, đăng nhập lại → 403, mở khóa → đăng nhập được; admin tự khóa / tự hạ quyền → 403; hạ dieu_hanh xuống khach → phiên đang mở mất quyền ngay. Hủy đợt có 3 đơn → `da_huy` / `can_hoan_tien` / `het_han` giữ nguyên, nhật ký đúng người + lý do, 2 email in ra terminal; doanh thu 12 tháng khớp câu SQL đếm tay.
  - Chụp màn hình bằng Chrome headless ở 375/768/1280px (admin + dieu_hanh): không còn cuộn ngang; thử bấm menu "Thêm" → "Hủy cả đợt…" → hộp thoại báo lỗi khi chưa nhập lý do.

**File đã tạo/sửa**
- Tạo: `src/middlewares/refreshSessionUser.js`; `src/routes/admin/orders.routes.js`, `consultations.routes.js`, `users.routes.js`, `reports.routes.js`; `src/controllers/admin/order.controller.js`, `consultation.controller.js`, `user.controller.js`, `report.controller.js`, `wrap.js`; `src/services/admin/order.service.js`, `consultation.service.js`, `user.service.js`, `report.service.js`, `helpers.js`; `src/models/payment.model.js`, `src/models/report.model.js`; `src/utils/csv.js`, `src/utils/money.js`; `public/quan-tri/don-hang.html`, `don-hang-chi-tiet.html`, `tu-van.html`, `nguoi-dung.html`, `thong-ke.html` + JS cùng tên trong `public/js/quan-tri/`; `tests/admin-order.service.test.js`, `tests/admin-user.service.test.js`, `tests/admin-report.service.test.js`; `scripts/test-admin-db.js`.
- Sửa: `src/routes/index.routes.js`, `src/routes/admin/index.routes.js`, `src/routes/admin/departures.routes.js`, `src/controllers/admin/departure.controller.js`, `src/services/admin/departure.service.js`, `src/services/auth.service.js` (`getSessionUser`), `src/middlewares/requireLogin.js`, `src/middlewares/requireRole.js` (câu báo "đã bị khóa"), `src/models/order.model.js`, `user.model.js`, `consultation.model.js`, `traveler.model.js`, `orderLog.model.js`, `departure.model.js` (xuất `BOOKED_SQL`); `database/schema.sql` (bảng `tu_van`); `public/js/quan-tri/layout.js` (thanh bên theo vai trò, `Admin.prompt`, hàm dùng chung lọc/phân trang), `public/js/quan-tri/lich-khoi-hanh.js`, `public/js/quan-tri/tong-quan.js`, `public/quan-tri/index.html`, `public/css/admin.css`; `docs/DATABASE.md` (2.13), `docs/BUSINESS_RULES.md` (BR-02 thêm 1 dòng), `docs/ARCHITECTURE.md` (mục 3, 7, 9.2), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- (Nhóm chốt 2026-12-26) Khóa tài khoản → đăng xuất ngay bằng cách kiểm tra lại tài khoản ở mỗi request (thêm 1 câu SELECT theo khóa chính/request), không xóa dòng trong bảng `sessions`.
- (Nhóm chốt) `tu_van`: 3 trạng thái `moi` / `dang_xu_ly` / `da_xu_ly` ("Đã xong") + cột `ghi_chu_noi_bo VARCHAR(1000)`; `nguoi_xu_ly_id` = nhân viên cập nhật gần nhất.
- (Nhóm chốt) Thống kê dùng bảng + thanh ngang CSS, không dùng Chart.js.
- (Nhóm chốt) Phân quyền đúng REQUIREMENTS: Điều hành xem đơn, đánh dấu hoàn thành / đã hoàn tiền, tải CSV, tư vấn. Người dùng, Thống kê, Hủy cả đợt: chỉ Quản trị.
- BR-02 thêm bước `cho_thanh_toan → da_huy` do Quản trị khi hủy cả đợt (trước chỉ ghi "Khách"); bảng `ALLOWED_TRANSITIONS` trong code đã có sẵn bước này nên không đổi code BR-02.
- Không có nút xác nhận tay (`cho_thanh_toan → da_xac_nhan` là việc của IPN) và không hủy lẻ đơn đã thanh toán (BR-02 không có).
- Không ai tự khóa / tự đổi vai trò của mình (403) → luôn còn ít nhất 1 Quản trị.
- Router con trong `routes/admin/` gắn chung đường dẫn nên `requireRole('quan_tri')` đặt ở TỪNG route, không dùng `router.use` (sẽ chặn nhầm API của Điều hành).
- CSV là ngoại lệ thứ ba của định dạng JSON (ghi vào ARCHITECTURE 9.2); trang tải bằng `fetch` để báo lỗi trên trang.
- Đã chạy câu `ALTER TABLE tu_van …` trên CSDL của máy chạy thử (không xóa dữ liệu).

**Lỗi còn tồn**
- L22 (mỗi máy đổi bảng `tu_van`), L23 (đơn bị hủy cùng đợt nhưng khách vẫn trả qua VNPay – xử lý ở Bước 7), L24 (F32 chờ F14), L25 (chưa có form tạo tài khoản nội bộ, khóa không lưu lý do), L26 (doanh thu theo ngày đặt).
- Mật khẩu demo trên máy chạy thử lần này đã khớp CSDL nên kiểm tra HTTP được (L13 vẫn để mở cho máy khác).

**Việc tiếp theo**
- Bước 7 – VNPay + email xác nhận (lưu ý L23).
- F14 + F32: khách gửi yêu cầu hủy/dời, nhân viên duyệt ở trang chi tiết đơn quản trị.

### 2026-12-26 – Trang quản trị lần 1/2: khung quản trị, quản lý tour và đợt khởi hành (F20, F22, F26)

**Tính năng đã xong**
- API `/api/admin/...` (mọi route qua `requireLogin` + `requireRole('quan_tri','dieu_hanh')`; chưa đăng nhập → 401, khách → 403):
  - Tour: `GET /admin/tours?q=&trang_thai=&mien=&cap_do=&page=` (cả tour ẩn, 15 tour/trang, kèm số đợt sắp tới và số đơn), `GET /admin/tours/options`, `GET /admin/tours/:id`; chỉ `quan_tri`: `POST /admin/tours`, `PUT /admin/tours/:id` (gửi kèm `lich_trinh` từng ngày), `PATCH /admin/tours/:id/status` (`hien`/`an`), `DELETE /admin/tours/:id`, `POST /admin/tours/:id/images?loai=dai_dien|thu_vien` (multipart, ô `anh`), `DELETE /admin/tours/:id/images/:imageId`.
  - Đợt: `GET /admin/departures?tour_id=&khoang=sap_toi|da_qua|tat_ca&trang_thai=&page=` (kèm `so_da_dat`, `so_cho_trong`), `GET /admin/departures/:id`, `POST /admin/departures` (chỉ `quan_tri`), `PUT /admin/departures/:id`, `PATCH /admin/departures/:id/status` (`mo_ban`/`dong`/`hoan`).
- Quy tắc ở server: cấp độ tự tính theo BR-05 (bỏ qua `cap_do` trình duyệt gửi); slug tự sinh không dấu, trùng thì thêm `-2`, không đổi khi sửa tên; lịch trình phải đủ đúng số ngày của thời lượng; tour đã có đơn hoặc có yêu cầu tư vấn → không xóa (409), chỉ ẩn; tour đã có đợt → không đổi số ngày; đợt: ngày đi sau hôm nay (tối đa 2 năm), ngày về server tự tính, số chỗ 1–100, không giảm dưới số đã đặt (409, khóa dòng `FOR UPDATE`), đợt có đơn còn hiệu lực không đổi ngày (409), không trùng ngày với đợt khác của cùng tour, đợt đã hủy/đã khởi hành không sửa.
- Ảnh: multer chỉ nhận jpg/png/webp ≤ 2 MB, 1 file, tên ngẫu nhiên 32 ký tự hex, lưu `public/uploads/tours/`; đọc byte đầu file để chắc là ảnh thật (đổi đuôi `.txt` → `.jpg` bị từ chối); xóa ảnh/xóa tour thì xóa luôn file trong `/uploads/` (ảnh mẫu `/images/` giữ nguyên).
- Giao diện `public/quan-tri/`: thanh trên (tên, vai trò, Xem website, Đăng xuất), thanh bên (Tổng quan, Tour, Đợt khởi hành; Đơn hàng/Tư vấn/Người dùng/Thống kê hiện "Đang xây dựng"), trên điện thoại thanh bên thành menu trượt (offcanvas). Trang danh sách tour (tìm, lọc, phân trang, ẩn/hiện, xóa), form thêm/sửa tour (cấp độ gợi ý, lịch trình theo thời lượng, ảnh đại diện + thư viện), trang đợt khởi hành (lọc theo tour, thanh số chỗ đã đặt, hộp thoại thêm/sửa, nút Mở bán/Tạm đóng/Hoãn). Hỏi xác nhận trước khi ẩn/xóa tour, đóng/hoãn đợt, xóa ảnh. Chưa đăng nhập → `/dang-nhap?next=`; khách → "Bạn không có quyền truy cập".
- Kiểm thử: `npm test` 43/43 qua (thêm `tests/admin-tour.service.test.js`, `tests/admin-departure.service.test.js`). Kiểm tra trên CSDL thật bằng script gọi service (tự dọn dữ liệu): tạo tour km 25 + gửi `cap_do: de` → lưu `kho`, hiện ở `/tours`; ẩn → biến mất; giảm số chỗ dưới số đã đặt → 409; đổi ngày đợt có đơn → 409; điều hành đổi giá → 403; đóng bán đợt → đặt tour báo 409 "Đợt khởi hành này không còn nhận đặt"; xóa tour có đơn → 409. Qua HTTP: chưa đăng nhập gọi `/api/admin/tours` và upload ảnh → 401 (không lưu file); Origin lạ → 403.

**File đã tạo/sửa**
- Tạo: `src/routes/admin/index.routes.js`, `src/routes/admin/tours.routes.js`, `src/routes/admin/departures.routes.js`, `src/controllers/admin/tour.controller.js`, `src/controllers/admin/departure.controller.js`, `src/services/admin/tour.service.js`, `src/services/admin/departure.service.js`, `src/middlewares/upload.js`, `src/utils/level.js`, `src/utils/slug.js`, `src/utils/uploads.js`, `public/quan-tri/tour.html`, `public/quan-tri/tour-sua.html`, `public/quan-tri/lich-khoi-hanh.html`, `public/css/admin.css`, `public/js/quan-tri/layout.js`, `public/js/quan-tri/tong-quan.js`, `public/js/quan-tri/tour.js`, `public/js/quan-tri/tour-sua.js`, `public/js/quan-tri/lich-khoi-hanh.js`, `tests/admin-tour.service.test.js`, `tests/admin-departure.service.test.js`
- Sửa: `src/routes/index.routes.js` (gắn `/admin`), `src/models/tour.model.js`, `src/models/departure.model.js` (tách `BOOKED_SQL`, `SEATS_LEFT_SQL` giữ nguyên ý nghĩa), `src/models/itinerary.model.js`, `src/models/tourImage.model.js`, `scripts/seed.js` (dùng `levelOf` từ `src/utils/level.js`), `public/quan-tri/index.html` (thay trang tạm), `docs/ARCHITECTURE.md` (mục 3), `docs/PROGRESS.md`
- Xóa: `.gitkeep` trong `src/routes/admin/`, `src/controllers/admin/`, `src/services/admin/` (thư mục đã có file)

**Quyết định quan trọng**
- Phân quyền (nhóm chốt 2026-12-26): Điều hành chỉ **xem** tour; với đợt chỉ sửa số chỗ, số khách tối thiểu và đổi trạng thái (F26). Tạo đợt, đổi ngày, giá, mọi thao tác ghi tour: chỉ Quản trị (F20, F22). Vai trò lấy từ session ở server; nút ở trình duyệt chỉ ẩn/hiện cho tiện.
- Trạng thái đợt lần này: Mở bán ↔ Tạm đóng ↔ Hoãn. **Hủy cả đợt** (đơn `da_xac_nhan` → `can_hoan_tien` qua `changeOrderStatus`) để lần 2 cùng quản lý đơn hàng.
- Xóa cứng tour chỉ khi chưa có đơn nào và chưa có yêu cầu tư vấn trỏ tới (khóa ngoại `tu_van.tour_id` không CASCADE).
- Lịch trình gửi **chung** với form tour (POST/PUT `/admin/tours`), không làm API `PUT /admin/tours/:id/itinerary` riêng như kế hoạch ban đầu: lưu cùng 1 transaction nên số ngày lịch trình luôn khớp thời lượng.
- "Không đổi ngày khi đợt đã có đơn": tính đơn còn hiệu lực (mọi trạng thái trừ `het_han`, `da_huy`).
- Trang quản trị **không** dùng `style.css` của trang khách (class `.btn` của trang khách đè lên Bootstrap); `admin.css` dùng lại màu xanh/cam và font Be Vietnam Pro. Không có `.reveal`.
- Không đổi CSDL → không sửa `docs/DATABASE.md`.

**Lỗi còn tồn**
- L20: Chưa chụp được ảnh màn hình trang quản trị ở 375/768/1280px (môi trường của Claude không có trình duyệt) – cần thành viên tự chụp và kiểm tra. Trang quản trị không có design gốc trong `Frontend-draft/`.
- L21: Chưa kiểm tra qua HTTP các trường hợp cần đăng nhập (khach1 → 403, dieu_hanh → 403 khi tạo tour, tải ảnh thật) vì mật khẩu demo trên máy chạy thử khác README (L13). Đã kiểm tra cùng quy tắc bằng script gọi service.
- Ảnh thư viện chưa sắp xếp lại thứ tự được (thêm vào cuối); slug không sửa được sau khi tạo.

**Việc tiếp theo**
- Bước 9 lần 2: Đơn hàng (F23, F27 danh sách khách theo chuyến, F32 hủy/dời), Tư vấn (F31 – đóng L17), Người dùng (F17, F24), Thống kê (F25), Hủy cả đợt.

### 2026-12-26 – Sửa lỗi: chữ loại hình trên ảnh thẻ tour bị cắt

**Tính năng đã xong**
- Chữ "TREKKING" / "CAMPING" trên ảnh giữ chỗ của thẻ tour (trang chủ, danh sách tour) không còn bị mất chữ cái đầu. Đã kiểm tra bằng ảnh chụp ở 375/768/1280px (trang chủ, `/tours`, chi tiết tour).

**File đã tạo/sửa**
- Sửa: `public/images/tours/trekking.svg`, `hiking.svg`, `camping.svg` (chữ chuyển ra giữa: `x="600" text-anchor="middle"`)

**Quyết định quan trọng**
- Nguyên nhân: khung ảnh thẻ hẹp hơn tỉ lệ 16:9 của SVG, CSS `object-fit: cover` cắt hai bên ảnh nên chữ đặt sát mép trái (`x="60"`) bị mất. Sửa trong SVG (đặt chữ giữa ảnh – phần luôn còn lại khi cắt) thay vì đổi CSS sang `contain` (sẽ để lại viền trống trong thẻ).

**Lỗi còn tồn**
- Không có. Trình duyệt đã lưu ảnh cũ có thể cần tải lại mạnh (Ctrl+F5).

**Việc tiếp theo**
- Không đổi (Bước 7 – VNPay).

### 2026-12-26 – Trang tư vấn và các trang thông tin tĩnh (F07, F04)

**Tính năng đã xong**
- API tư vấn (không bắt buộc đăng nhập):
  - `GET /api/consultations/tours` – slug + tên các tour đang hiện, cho ô "Tour quan tâm".
  - `POST /api/consultations` `{ho_ten, so_dien_thoai, email?, tour_slug?, ngay_du_kien?, so_nguoi_du_kien, noi_dung, website}` – kiểm tra ở server (họ tên 2–100 ký tự, SĐT 10 số bắt đầu bằng 0, email nếu có, ngày có thật và từ hôm nay, số người 1–200, nội dung 10–2.000 ký tự, tour phải đang hiện) → 400 kèm `errors` theo ô; hợp lệ → lưu `tu_van` trạng thái `moi`, trả 201 "Đã nhận yêu cầu, đội ngũ sẽ liên hệ trong 24 giờ".
- Chống spam không cài thư viện: ô bẫy `website` (honeypot – có chữ thì trả 201 nhưng không lưu) + tối đa **3 lần gửi thành công / 10 phút** đếm theo cả session và IP → 429.
- Trang `/tu-van`: form có lỗi từng ô, đã đăng nhập thì điền sẵn họ tên/email/SĐT (`GET /api/account/profile`), `?tour=<slug>` chọn sẵn tour; gửi xong ẩn form, hiện lời cảm ơn. Trang chi tiết tour có nút **"Cần tư vấn"** → `/tu-van?tour=<slug>`.
- Trang tĩnh, nội dung nhóm tự viết: `/gioi-thieu` (bố cục từ `Frontend-draft/ve-trekaholic.html`: giá trị, bảng cấp độ BR-05, cam kết an toàn, đội ngũ 6 thành viên dạng chữ cái đầu), `/chinh-sach` (giữ chỗ 15 phút, giá và thanh toán, hủy/dời, bảo mật dữ liệu – số liệu đúng BR-01/02/03/04/08/10), `/tin-tuc` (4 bài: chuẩn bị balo, chọn tour theo sức, đi rừng an toàn, không để lại dấu vết), `/cau-hoi-thuong-gap` (11 câu, accordion Bootstrap), `/quan-tri/` (trang tạm "đang xây dựng").
- Menu thêm "Giới thiệu", "Tin tức"; footer thêm "Về Trekaholic", "Tin tức và kinh nghiệm", "Chính sách bảo mật"; link chính sách hủy/dời trỏ thẳng `#huy-doi`.
- Rà toàn bộ link trong `public/*.html` và `public/js/*.js`: mọi trang trên menu, footer, nút đều trả 200 (đã thử 21 đường dẫn). Link còn trỏ tới tính năng chưa làm: nút "Thanh toán qua VNPay" ở `/xac-nhan-don` (tắt, Bước 7), `/quan-tri/` (trang tạm, Bước 9), yêu cầu hủy/dời ở `/don-hang-chi-tiet` (F14), `tel:`/`mailto:` ở footer và trang tư vấn là số/địa chỉ mẫu.

**File đã tạo/sửa**
- Tạo: `src/models/consultation.model.js`, `src/services/consultation.service.js`, `src/controllers/consultation.controller.js`, `src/routes/consultation.routes.js`, `src/middlewares/limitConsultation.js`, `public/tu-van.html`, `public/js/tu-van.js`, `public/gioi-thieu.html`, `public/chinh-sach.html`, `public/tin-tuc.html`, `public/cau-hoi-thuong-gap.html`, `public/quan-tri/index.html`, `public/css/pages.css`
- Sửa: `src/models/tour.model.js` (thêm `findVisibleOptions`), `src/routes/index.routes.js`, `database/schema.sql` (cột `tu_van.ngay_du_kien`), `public/js/layout.js` (menu, footer), `public/tour-chi-tiet.html` + `public/js/tour-chi-tiet.js` (nút "Cần tư vấn"), `docs/DATABASE.md` (mục 2.13), `docs/ARCHITECTURE.md` (mục 3, mã 429 ở mục 9.2)

**Quyết định quan trọng**
- Thêm cột `tu_van.ngay_du_kien DATE NULL` (nhóm đồng ý 2026-12-26) thay vì ghép vào nội dung, để trang quản trị F31 lọc/sắp xếp được.
- Dùng `consultation.routes.js` / `consultation.controller.js` thay cho `pages.routes.js` / `page.controller.js` ghi trong ARCHITECTURE (tên rõ nghĩa hơn; đã ghi chú trong ARCHITECTURE mục 3).
- Kiểm tra dữ liệu đặt trong service (giống `account.service.validateProfile`) để thống nhất với code hiện có.
- Chỉ lần gửi **thành công** mới bị tính vào giới hạn 3 lần/10 phút; gửi sai dữ liệu không bị tính. Dùng mã 429 (đã thêm vào ARCHITECTURE 9.2).
- Trang giới thiệu bỏ số liệu không có thật của draft (1.420 khách, 4.9/5 từ 128 đánh giá) và ảnh người thật; thay bằng số liệu của hệ thống và chữ cái đầu tên thành viên. Không thêm ảnh mới (dùng ảnh đã có trong `public/images/CREDITS.md`).
- Chính sách không ghi % hoàn tiền hay hạn hủy trước bao nhiêu ngày vì BUSINESS_RULES.md không quy định.
- Form tư vấn và trang quản trị tạm không dùng `.reveal` (CLAUDE.md); các section còn lại của trang khách đều có.
- `tu-van.html` nạp thêm `auth-common.js` để dùng lại `clearFormErrors` / `showFieldErrors` / `setBusy`.

**Lỗi còn tồn**
- L16 (giới hạn theo IP nằm trong bộ nhớ, chưa bật `trust proxy`), L17 (chưa có F31), L18 (mỗi máy cần thêm cột mới), L19 (số liệu trang giới thiệu là nội dung tĩnh).
- Kiểm tra giao diện bằng Chrome headless + DevTools Protocol ở 375/768/1280px: không trang nào bị cuộn ngang; header 6 mục vẫn vừa ở 1000px. Bảng cấp độ ở điện thoại cuộn ngang bên trong khung bảng (cố ý).

**Việc tiếp theo**
- Bước 7 – VNPay Sandbox + email xác nhận (F12, F41).
- Bước 9 – F31: danh sách yêu cầu tư vấn cho nhân viên, thay trang `/quan-tri/` tạm.

### 2026-12-26 – Trang tài khoản khách hàng (F08, F13; khách tự hủy đơn chờ thanh toán)

**Tính năng đã xong**
- API (đều `requireLogin`, chỉ đọc/ghi dữ liệu của chính người đang đăng nhập; PUT/POST qua `checkOrigin`):
  - `GET /api/account/profile`, `PUT /api/account/profile` – sửa họ tên, số điện thoại, liên hệ khẩn cấp; **không đổi email** (gửi lên bị bỏ qua). SĐT sai → 400; SĐT của tài khoản khác → 409. Lưu xong cập nhật tên trong session (menu đổi tên ngay).
  - `PUT /api/account/password` `{mat_khau_cu, mat_khau_moi}` – sai mật khẩu hiện tại → 400 (lỗi ở ô); mật khẩu mới phải mạnh và khác mật khẩu cũ; đổi xong thì link quên mật khẩu còn hạn hết hiệu lực.
  - `GET /api/account/orders?trang_thai=&page=` – 10 đơn/trang, mới nhất trước, `con_han` do CSDL tính; trạng thái/trang lạ → dùng mặc định.
  - `GET /api/account/orders/:maDon` – thêm `lich_su` (từ `nhat_ky_don`, người thực hiện chỉ hiện "Hệ thống" / "Bạn" / "Nhân viên Trekaholic", không lộ id) và `co_the_huy`.
  - `GET /api/account/trips` – lịch sử tour BR-06 (đơn `hoan_thanh` + `tong_so_chuyen`).
  - `POST /api/bookings/:maDon/cancel` – khách tự hủy đơn `cho_thanh_toan` còn hạn: khóa đơn → `changeOrderStatus(…, 'da_huy', userId)` → chỗ mở lại ngay (BR-01 không tính đơn `da_huy`). Đơn người khác / mã bịa → 404; đơn đã hết hạn, đã thanh toán, đã hủy → 409.
- Giao diện (theo `Frontend-draft/account.html`; không dùng `.reveal` vì là trang riêng tư có form):
  - `/tai-khoan` – thẻ Hồ sơ (email chỉ đọc) + thẻ Đổi mật khẩu (nhập lại, nút Hiện/Ẩn).
  - `/don-hang` – chip lọc 8 trạng thái, thẻ đơn có nhãn màu, nút "Tiếp tục thanh toán" (→ `/xac-nhan-don`) khi còn hạn, phân trang; lọc được ghi lên URL.
  - `/don-hang-chi-tiet?ma_don=` – tour, đợt, người đi, chi tiết giá, dòng thời gian trạng thái; đơn còn hạn có "Tiếp tục thanh toán" và "Hủy đơn" (hỏi lại bằng modal).
  - `/lich-su-tour` – tổng số chuyến, tổng km, thẻ chuyến (cấp độ, km, độ cao).
  - Thanh tab con "Hồ sơ cá nhân · Đơn hàng của tôi · Lịch sử tour"; chưa đăng nhập → `/dang-nhap?next=…` rồi quay lại.
- Kiểm thử: `npm test` 27/27 đạt (có 4 test mới trong `tests/account.service.test.js`); `node scripts/test-account-db.js` 22/22 đạt; curl qua server: khach2 xem/hủy đơn của khach1 → **404**, thiếu Origin → 403, SĐT `123` → 400, SĐT của khach2 → 409, sai mật khẩu cũ → 400. Screenshot Chrome headless ở 375/768/1280px: không có thanh cuộn ngang ở cả 4 trang; bấm "Hủy đơn" → nhãn chuyển "Đã hủy".

**File đã tạo/sửa**
- Tạo: `src/services/account.service.js`, `public/tai-khoan.html`, `public/don-hang.html`, `public/don-hang-chi-tiet.html`, `public/lich-su-tour.html`, `public/js/tai-khoan.js`, `public/js/don-hang.js`, `public/js/don-hang-chi-tiet.js`, `public/js/lich-su-tour.js`, `public/css/account.css`, `tests/account.service.test.js`, `scripts/test-account-db.js`.
- Sửa: `src/models/user.model.js`, `src/models/order.model.js`, `src/models/orderLog.model.js`, `src/services/booking.service.js`, `src/controllers/account.controller.js`, `src/routes/account.routes.js`, `src/controllers/booking.controller.js`, `src/routes/booking.routes.js`, `public/js/api.js` (`LABELS.trang_thai_don`, `LABELS.hang_ve`, `formatDateTime`), `public/js/xac-nhan-don.js` (dùng nhãn chung), `public/js/layout.js` (menu "Hồ sơ cá nhân"), `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`.
- `docs/DATABASE.md`: không đổi (không thêm bảng/cột).

**Quyết định quan trọng**
- Tên theo yêu cầu của nhóm: `don-hang-chi-tiet.html` (thay `chi-tiet-don.html`), `/api/account/trips` (thay `/history`); đã ghi chú vào ARCHITECTURE.md. Tham số đơn vẫn là `:maDon` (trùng route đã có).
- Hồ sơ có thêm **liên hệ khẩn cấp** vì F08 yêu cầu và cột `nguoi_dung.lien_he_khan_cap` đã có; không lưu thông tin sức khỏe.
- Đơn của người khác trả **404** (không phải 403) để không cho biết mã đơn đó có tồn tại.
- Hủy đơn khóa dòng đơn rồi mới kiểm tra còn hạn, tránh hủy đúng lúc IPN VNPay xác nhận (Bước 7). Đơn đã quá hạn nhưng chưa được dọn cũng trả 409.
- Nhãn `can_hoan_tien` hiện cho khách là "Chờ hoàn tiền" (trước đây "Cần hoàn tiền") – dễ hiểu hơn với khách.
- Kiểm thử HTTP/screenshot: vì L13 (mật khẩu demo trong `.env` máy này khác README), script tạm đặt mật khẩu thử cho khach1/khach2 rồi **trả lại chuỗi băm, bộ đếm sai và hồ sơ cũ** khi xong; đơn thử đều bị xóa.

**Lỗi còn tồn**
- L14: đổi mật khẩu chưa giới hạn số lần nhập sai mật khẩu hiện tại; không đăng xuất các phiên khác.
- L15: đổi SĐT không xác minh OTP (ngoài phạm vi).
- Nút "Tiếp tục thanh toán" đưa về `/xac-nhan-don`, nơi nút VNPay vẫn tắt (L12 – Bước 7).

**Việc tiếp theo**
- Bước 7 – VNPay Sandbox + email xác nhận (F12, F41).
- Sau Bước 7: F14 – yêu cầu hủy/dời đơn đã thanh toán (BR-10) ở `/don-hang-chi-tiet`.


### 2026-12-26 – Cookie phiên sống 7 ngày (maxAge)

**Tính năng đã xong**
- Cookie `trekaholic.sid` có `maxAge` 7 ngày → **đóng trình duyệt không mất đăng nhập và giỏ hàng**.
- Đã thử bằng curl: `Set-Cookie` có `Expires` = lúc ghi phiên + 7 ngày; cột `sessions.expires` trong CSDL trùng hạn của cookie (lệch 1 giây do thời điểm ghi); giỏ hàng đọc lại được bằng cookie đã lưu; đăng xuất vẫn xóa cookie (`Expires=1970`) và dòng trong bảng.

**File đã tạo/sửa**
- Sửa: `src/config/session.js` (`SESSION_MAX_AGE_MS`, `cookie.maxAge`, `expiration` của store 1 ngày → 7 ngày), `docs/ARCHITECTURE.md` (mục 6), `docs/DATABASE.md` (mục 2.16), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- 7 ngày tính từ **lần phiên được ghi gần nhất** (đăng nhập, sửa giỏ, đặt tour…), không phải từ lần gọi API gần nhất: **không bật `rolling`** để mỗi lần gọi API không phải gửi lại cookie và ghi CSDL.
- Thư viện `express-mysql-session` dùng hạn của cookie cho cột `expires`, nên cookie và CSDL luôn khớp; `expiration` của store đặt 7 ngày chỉ để dự phòng.
- Đăng nhập vẫn tạo phiên mới (`regenerate`) và giữ giỏ hàng như trước.

**Lỗi còn tồn**
- Đăng nhập trên máy dùng chung mà quên đăng xuất thì người sau dùng được tài khoản tới 7 ngày (chưa có ô "Ghi nhớ đăng nhập" – đề xuất sau nếu nhóm cần).
- Tài khoản bị quản trị khóa giữa chừng vẫn dùng được tới khi phiên hết hạn – nay có thể tới 7 ngày (xử lý ở F24: kiểm tra `trang_thai` khi gọi API).

**Việc tiếp theo**
- Bước 7 – VNPay Sandbox + email xác nhận (F12, F41).


### 2026-12-26 – Giỏ hàng, đặt tour, giữ chỗ 15 phút (F09, F10, F39, F40; F11 bắt buộc)

**Tính năng đã xong**
- API (mọi API ghi dữ liệu vẫn qua `checkOrigin`):
  - `GET /api/gear` – trang bị đang cho thuê.
  - `GET /api/cart` – giỏ + tiền do server tính (`tien_ve`, `tien_thue`, `giam_gia`, `tong_tien`), `canh_bao` khi đợt đóng/hết chỗ; giỏ trống → `data: null`. `GET /api/cart/count` → `{so_luong}` (chỉ đọc session).
  - `PUT /api/cart` `{lich_khoi_hanh_id, hang_ve, so_nguoi, trang_bi:[{trang_bi_id, so_luong}]}` – thay cả giỏ (BR-08, 1 tour), báo `da_thay_tour`. Sai dữ liệu → 400; đợt không nhận đặt / không đủ chỗ → 409. `DELETE /api/cart`.
  - `POST /api/bookings` (`requireLogin`) `{nguoi_di, dong_y_mien_tru}` – đợt, số người, trang bị lấy từ **giỏ trong session**; body gửi kèm giá/đợt khác bị bỏ qua (đã thử). Trả 201 `{ma_don}`.
  - `GET /api/account/orders/:maDon` (`requireLogin`) – chỉ chủ đơn xem được (đơn người khác / mã bịa → 404); kèm `giay_con_lai` do CSDL tính.
- Tạo đơn (BR-01): transaction → `SELECT … FOR UPDATE` dòng `lich_khoi_hanh` → đếm lại chỗ trống bằng `SEATS_LEFT_SQL` sau khi có khóa → tính tiền lại từ CSDL (giá theo đợt, BR-03; khách có đơn `hoan_thanh` giảm 5% tiền vé làm tròn xuống nghìn, BR-04) → mã `TRK-XXXXXXXX` kiểm tra trùng (BR-07) → lưu `don_dat` (`het_han_luc = NOW() + HOLD_MINUTES`), `nguoi_di` (chỉ 4 cột), `don_trang_bi`, `nhat_ky_don` → commit → xóa giỏ.
- `booking.service.changeOrderStatus()` – hàm duy nhất đổi trạng thái: bảng bước chuyển chép đúng BR-02, khóa đơn, ghi `nhat_ky_don`; bước chuyển sai → 409.
- Middleware `expireOrders` (đóng L06): chuyển đơn `cho_thanh_toan` quá hạn sang `het_han` qua `changeOrderStatus`; gắn ở `/api/tours`, `/api/tours/:slug`, `/api/cart` (GET/PUT), `/api/bookings`, `/api/account/orders/:maDon`. Không dùng cronjob.
- Giao diện:
  - Trang chi tiết (đóng L07): chọn trang bị thuê (− / +, tối đa bằng số khách), tạm tính có tiền thuê, nút "Đặt tour" → `PUT /api/cart` → `/gio-hang`; giỏ đang có đợt khác thì hỏi trước khi thay.
  - Header: số trên icon giỏ lấy từ `/api/cart/count`, có `window.setCartCount(n)`.
  - `/gio-hang`: thẻ tour, đổi hạng vé / số người / trang bị (lưu ngay lên server), Xóa, tóm tắt giá từ API (dòng ưu đãi khách cũ khi có), nhắc đăng nhập khi chưa đăng nhập.
  - `/dat-tour`: bắt buộc đăng nhập (chưa đăng nhập → `/dang-nhap?next=/dat-tour` → quay lại đúng trang, giỏ còn nguyên); mỗi người đi 1 khối (họ tên, năm sinh, SĐT, liên hệ khẩn cấp; người 1 điền sẵn tên tài khoản); điều khoản miễn trừ + tick đủ sức khỏe theo cấp độ (chưa tick thì nút tắt); lỗi từng ô từ server.
  - `/xac-nhan-don?ma_don=...`: mã đơn, trạng thái, tour, người đi, chi tiết giá, đồng hồ đếm ngược; hết giờ → hỏi lại server, hiện "Đơn đã hết hạn" + nút đặt lại; nút "Thanh toán qua VNPay" tạm tắt.
- Kiểm thử:
  - `npm test`: 23/23 pass (thêm `tests/booking.service.test.js` – 9 test: tính tiền, làm tròn ưu đãi, kiểm tra giỏ, người đi, bảng trạng thái, đợt đặt được).
  - `node scripts/test-booking-db.js` (cần MySQL + seed, tự xóa đơn thử): 20/20 đạt, chạy 4 lần đều đạt – khach1 và khach2 cùng lúc tranh chỗ cuối đợt Bà Đen 09/01 → đúng 1 đơn thành công, đơn kia 409; đơn quá hạn → `het_han` + 1 dòng nhật ký, chỗ trả lại; khach1 giảm 141.000đ (5% của 2.838.000đ), khach2 và khách chưa đăng nhập 0đ; khách khác không xem được đơn.
  - curl: chưa đăng nhập `POST /api/bookings` → 401; không Origin → 403; giỏ sai (hạng vé lạ, số người chữ, trang bị trùng, quá chỗ) → 400/409.
  - Chrome headless bấm thật: chi tiết → Đặt tour → giỏ (badge 1) → Tiếp tục → đăng nhập → quay lại `/dat-tour`; thêm tour khác → hộp thoại hỏi thay giỏ.
  - Screenshot 375/768/1280px: trang chi tiết, giỏ hàng, đặt tour (cả trạng thái lỗi), xác nhận đơn (đang giữ chỗ và đã hết hạn) – không có thanh cuộn ngang.
  - Tài khoản thử và các đơn thử đã xóa sau khi test; bộ đếm đăng nhập sai của khach1 đã đặt lại 0.

**File đã tạo/sửa**
- Tạo: `src/models/gear.model.js`, `src/models/order.model.js`, `src/models/traveler.model.js`, `src/models/orderGear.model.js`, `src/models/orderLog.model.js`, `src/services/booking.service.js`, `src/services/cart.service.js`, `src/controllers/cart.controller.js`, `src/controllers/booking.controller.js`, `src/controllers/account.controller.js`, `src/routes/cart.routes.js`, `src/routes/booking.routes.js`, `src/routes/account.routes.js`, `src/middlewares/expireOrders.js`, `public/gio-hang.html`, `public/dat-tour.html`, `public/xac-nhan-don.html`, `public/css/booking.css`, `public/js/gio-hang.js`, `public/js/dat-tour.js`, `public/js/xac-nhan-don.js`, `tests/booking.service.test.js`, `scripts/test-booking-db.js`.
- Sửa: `src/models/departure.model.js` (`lockById`, `findByIdWithTour`), `src/services/tour.service.js` (xuất `todayVN`), `src/routes/index.routes.js`, `src/routes/tours.routes.js` (gắn `expireOrders`), `public/tour-chi-tiet.html`, `public/css/tour-chi-tiet.css`, `public/js/tour-chi-tiet.js`, `public/js/layout.js`, `docs/ARCHITECTURE.md` (cây thư mục, mục 7), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Trang xác nhận tên `xac-nhan-don.html` (theo yêu cầu) thay cho `thanh-toan.html` trong ARCHITECTURE; Bước 7 gắn nút VNPay vào chính trang này.
- 3 trang đặt tour dùng chung `booking.css` (giống `auth.css`) thay vì mỗi trang 1 file CSS – giao diện giống nhau. Không gắn `.reveal` (là form/luồng thanh toán).
- Chỗ trống đếm **sau** khi khóa dòng đợt: đơn thứ hai phải chờ khóa, nên lần đọc đầu tiên trong transaction của nó đã thấy đơn vừa commit (đã kiểm chứng bằng script tranh chỗ). Không dùng `SKIP LOCKED`/`NOWAIT` (MariaDB 10.4).
- `het_han_luc`, `dong_y_mien_tru_luc` và `giay_con_lai` dùng `NOW()` của CSDL để khớp câu BR-01, không lệch giờ giữa Node, MySQL và máy khách.
- F11 bắt buộc: không tick đồng ý → 400 (cột `dong_y_mien_tru_luc` NOT NULL). Điều khoản miễn trừ tự viết, hiện ngay trên `/dat-tour` vì trang `/chinh-sach` chưa có.
- Số lượng mỗi trang bị: 1 … số người đi; số người tối đa 50 rồi so với chỗ trống.
- Đổi số người/trang bị ở giỏ được lưu ngay lên server (không có nút "Cập nhật"); giỏ chưa giữ chỗ (BR-08).
- Nhật ký tạo đơn ghi `nguoi_thuc_hien_id` = khách đặt; hết hạn ghi NULL (hệ thống).
- `changeOrderStatus` hiện chỉ kiểm tra bước chuyển có trong BR-02; kiểm tra *ai* được làm bước nào (khách / nhân viên / quản trị) để ở controller/service của Bước 7–9 khi có API tương ứng.

**Lỗi còn tồn**
- L12, L13 (xem mục 2).
- `expireOrders` chạy ở mỗi lần gọi các API trên (1 câu SELECT theo index); dữ liệu lớn hơn có thể cần giới hạn tần suất.
- Giỏ lưu trong session nên chỉ còn khi cookie phiên còn (đóng trình duyệt là mất giỏ – cookie chưa đặt `maxAge`). _(Đã xử lý 2026-12-26: cookie sống 7 ngày.)_
- Đồng hồ đếm ngược dừng khi máy tính ngủ; mở lại trang sẽ lấy lại giây còn lại từ server.

**Việc tiếp theo**
- Bước 7 – VNPay Sandbox + email xác nhận (F12, F41).
- F08 – hồ sơ cá nhân; Bước 8 – danh sách đơn, tự hủy đơn chờ thanh toán (`POST /api/bookings/:maDon/cancel`), lịch sử, hủy/dời.

### 2026-12-24 – Lưu phiên đăng nhập vào MySQL (express-mysql-session)

**Tính năng đã xong**
- Phiên đăng nhập lưu trong bảng `sessions` của MySQL thay cho bộ nhớ → **khởi động lại server không bị đăng xuất** (đã thử: đăng nhập, tắt và bật lại server, `/api/auth/me` vẫn 200; đăng xuất thì dòng trong bảng bị xóa; cookie giả → 401).
- Phiên không hoạt động quá 1 ngày thì hết hạn; thư viện tự xóa phiên hết hạn mỗi 15 phút. _(Cập nhật 2026-12-26: 7 ngày, xem mục "Cookie phiên sống 7 ngày".)_
- Session chỉ gắn cho `/api`: tải file tĩnh (css, js, ảnh) không đọc CSDL, không tạo cookie.
- `npm test`: 14/14 pass.

**File đã tạo/sửa**
- Tạo: `src/config/session.js`.
- Sửa: `src/app.js` (dùng `sessionMiddleware`, gắn cho `/api`), `package.json` + `package-lock.json` (thêm `express-mysql-session` ^3.0.3 và `overrides`), `database/schema.sql` (bảng `sessions`), `scripts/seed.js` (xóa bảng `sessions` khi seed), `scripts/db-schema.js` (chú thích 16 bảng), `CLAUDE.md` (danh sách thư viện), `README.md`, `docs/ARCHITECTURE.md` (cây thư mục, mục 6), `docs/DATABASE.md` (mục 2.16 + ghi chú mục 5), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Nhóm đồng ý cài `express-mysql-session` (2026-12-24).
- Thư viện bản 3.0.3 kèm mysql2 3.10.2 có lỗ hổng mức high (npm audit) → truyền `pool` của dự án vào store và thêm `"overrides": { "express-mysql-session": { "mysql2": "$mysql2" } }` để chỉ còn 1 bản mysql2 3.27.0. Sau đó audit hết cảnh báo high.
- Tên bảng/cột `sessions`, `session_id`, `expires`, `data` giữ theo mặc định của thư viện (ngoại lệ quy ước tiếng Việt – DATABASE.md mục 5 đã gọi bảng là `sessions`). Code nhóm không viết SQL vào bảng này.
- Bảng được tạo trong `database/schema.sql`, đồng thời bật `createDatabaseTable` để máy chưa chạy lại schema vẫn chạy được (thư viện tự tạo bảng, không xóa dữ liệu khác).
- `db:seed` xóa bảng `sessions` vì id người dùng được đánh lại, phiên cũ có thể trỏ nhầm người.
- Chưa đặt `maxAge` cho cookie: cookie vẫn mất khi đóng trình duyệt, chỉ khởi động lại server mới giữ phiên. _(Đã xử lý 2026-12-26: `maxAge` 7 ngày.)_

**Lỗi còn tồn**
- L10, L11 (xem mục 2).
- Lúc thử, Claude không chạy được `npm run db:reset` (lệnh xóa dữ liệu bị chặn), nên bảng `sessions` trên máy này do thư viện tự tạo. Cấu trúc đã kiểm tra bằng `SHOW CREATE TABLE`: cột giống `schema.sql`, chỉ khác collation mặc định của bảng (`utf8mb4_unicode_ci`; các cột vẫn `utf8mb4_bin`).
- Giới hạn cũ "Session lưu trong bộ nhớ" ở mục F05/F06 đã hết. Vẫn còn: tài khoản bị quản trị khóa giữa chừng dùng được tới khi phiên hết hạn (làm ở F24).

**Việc tiếp theo**
- F08 – hồ sơ cá nhân.

### 2026-12-24 – Đăng ký, đăng nhập, quên mật khẩu (F05, F06)

**Tính năng đã xong**
- API (mọi POST đi qua `checkOrigin`: Origin đúng + JSON):
  - `POST /api/auth/register` `{ho_ten, email, so_dien_thoai, mat_khau}` → 201, tự đăng nhập luôn. Sai dữ liệu → 400 kèm `errors` từng ô; trùng email/SĐT → 409.
  - `POST /api/auth/login` `{tai_khoan (email hoặc SĐT), mat_khau}`; sai → 401 "Email/số điện thoại hoặc mật khẩu không đúng" (email không tồn tại cũng **cùng câu**, cùng thời gian trả lời nhờ so bcrypt với chuỗi giả). BR-09: sai 5 lần liên tiếp → khóa 15 phút (403), kể cả nhập đúng; tài khoản `khoa` → 403.
  - `POST /api/auth/logout`, `GET /api/auth/me` (chưa đăng nhập → 401).
  - `POST /api/auth/forgot-password` `{email}` → luôn trả cùng một câu. Token 32 byte ngẫu nhiên, CSDL chỉ lưu SHA-256, hết hạn 30 phút, link cũ bị hủy khi xin link mới. **Chưa cấu hình `MAIL_USER`/`MAIL_PASS` → in email + link ra terminal.**
  - `POST /api/auth/reset-password` `{token, mat_khau}`: transaction + `FOR UPDATE` → link chỉ dùng 1 lần; đổi xong mở khóa đăng nhập.
- Middleware `requireLogin` (401) và `requireRole(...vai_tro)` (401/403) cho các bước sau; gõ sai tên vai trò (vd. `'admin'`) báo lỗi ngay khi khởi động.
- Trang `/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/dat-lai-mat-khau?token=...` theo `Frontend-draft/account.html` (thẻ trắng giữa trang, 2 tab Đăng nhập/Đăng ký là link giữa 2 trang). Lỗi chung hiện bằng alert Bootstrap, lỗi từng ô hiện dưới ô; nút Hiện/Ẩn mật khẩu; nút bị khóa khi đang gửi; đã đăng nhập mà mở trang đăng nhập/đăng ký thì chuyển đi.
- Header: chưa đăng nhập → Đăng nhập / Đăng ký (kèm `?next=` trang đang xem); đã đăng nhập → tên người dùng + Tài khoản, Đơn hàng của tôi, Lịch sử tour, (Trang quản trị cho nhân viên), Đăng xuất.
- Test `tests/auth.service.test.js` (8 test, không cần MySQL): validators, `next` an toàn, form đăng ký, băm token, requireLogin/requireRole. `npm test`: 14/14 pass.
- Đã thử với CSDL thật bằng curl: đăng nhập bằng email và SĐT, me/logout, không Origin → 403, form-urlencoded → 400, khóa sau 5 lần sai, đăng ký sai/trùng/đúng (mật khẩu `$2b$10$...`), quên mật khẩu email có/không → cùng câu, đặt lại đúng → đăng nhập được, dùng lại link / link hết hạn / token bịa → 400. Tài khoản thử đã xóa sau khi test.
- Screenshot Chrome headless 4 trang ở 375/768/1280px + trạng thái lỗi + header đã đăng nhập: không có thanh cuộn ngang.

**File đã tạo/sửa**
- Tạo: `src/utils/validators.js`, `src/models/user.model.js`, `src/models/passwordReset.model.js`, `src/services/auth.service.js`, `src/services/mail.service.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js`, `src/middlewares/requireLogin.js`, `src/middlewares/requireRole.js`, `public/dang-nhap.html`, `public/dang-ky.html`, `public/quen-mat-khau.html`, `public/dat-lai-mat-khau.html`, `public/css/auth.css`, `public/js/auth-common.js`, `public/js/dang-nhap.js`, `public/js/dang-ky.js`, `public/js/quen-mat-khau.js`, `public/js/dat-lai-mat-khau.js`, `tests/auth.service.test.js`.
- Sửa: `src/routes/index.routes.js` (gắn auth.routes), `src/config/env.js` (nhóm `mail`, `loginMaxFail`, `loginLockMinutes`, `resetMinutes`), `public/js/layout.js` (menu tài khoản, `?next=`), `.env.example` (chú thích MAIL), `docs/ARCHITECTURE.md` (thêm `auth.css`, `auth-common.js` vào cây thư mục), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Tên API theo ARCHITECTURE: `/api/auth/forgot-password`, `/api/auth/reset-password` (yêu cầu ghi `/forgot`, `/reset` – nhóm chọn giữ theo tài liệu).
- `/api/auth/me` chưa đăng nhập trả 401 như ARCHITECTURE 9.4 (nhóm chọn).
- Mật khẩu: ≥ 8 ký tự, có cả chữ và số, tối đa 72 byte (giới hạn của bcrypt).
- Vai trò dùng đúng giá trị CSDL `khach` / `dieu_hanh` / `quan_tri` ("admin" trong yêu cầu = `quan_tri`).
- Khóa 15 phút tính ngay ở lần sai thứ 5 (trả 403); bộ đếm về 0 khi đăng nhập đúng hoặc đặt lại mật khẩu.
- Đăng nhập dùng `req.session.regenerate` (chống chiếm phiên) nhưng **giữ lại `req.session.cart`** để khách thêm giỏ rồi mới đăng nhập không mất giỏ (BR-08).
- Session chỉ lưu `{id, ho_ten, vai_tro}`; `/me` và `requireRole` đọc từ session, không hỏi lại CSDL.
- Token trên link được xóa khỏi thanh địa chỉ ngay khi trang đặt lại mật khẩu mở.
- 4 trang tài khoản dùng chung `auth.css` + `auth-common.js` thay vì mỗi trang một CSS (giao diện giống nhau). `.auth-heading` dùng `<div>` vì thẻ `<header>` bị dính kiểu header sticky trong `style.css`.
- Không làm `.reveal` cho 4 trang này (là form). Ô đăng nhập nhận "Email hoặc số điện thoại" (BR-09) thay cho chỉ "Email" như draft; bỏ gợi ý email @st.ueh.edu.vn và câu "lưu trong trình duyệt" của draft.

**Lỗi còn tồn**
- L08, L09 (xem mục 2).
- Câu "đã nhập sai quá 5 lần" và lỗi trùng email khi đăng ký vẫn ngầm cho biết tài khoản có tồn tại (F05 bắt buộc báo trùng).
- Session lưu trong bộ nhớ: khởi động lại server là mất đăng nhập; tài khoản bị quản trị khóa giữa chừng vẫn dùng được tới khi phiên hết (xử lý khi làm F24).
- Chạy thử bằng curl trên Windows với chữ có dấu trong dòng lệnh sẽ bị lỗi font (do curl, không phải app) – gửi body từ file UTF-8 thì đúng.

**Việc tiếp theo**
- F08 – hồ sơ cá nhân: `/tai-khoan`, `GET/PUT /api/account/profile` (đóng 1 phần L08).
- Bước 6 – giỏ hàng, đặt tour, giữ chỗ (dùng `requireLogin`).

### 2026-12-24 – Danh sách tour, chi tiết tour, tour nổi bật (F01, F02, F03)

**Tính năng đã xong**
- `GET /api/tours`: chỉ tour `trang_thai = 'hien'`; lọc kết hợp theo từ khóa `q`, `loai_hinh`, `mien`, `tinh`, `cap_do`, `so_ngay`, `gia_min`/`gia_max` ("giá từ"), `tu_ngay`/`den_ngay` (có đợt mở bán trong khoảng), `noi_bat`; sắp xếp `noi_bat` / `gia_tang` / `gia_giam` / `ngay_gan`; phân trang `trang`, `moi_trang` (≤ 24). Mỗi tour có `gia_tu` (giá thấp nhất của các đợt mở bán sắp tới) và `dot_gan_nhat` (đợt gần nhất còn chỗ, tính theo BR-01). Giá trị lọc sai → 400 "Bộ lọc không hợp lệ".
- `GET /api/tours/:slug`: thông tin tour, lịch trình, ảnh, các đợt sắp tới kèm `so_cho_trong` (câu SQL BR-01) và `dat_duoc` (mở bán + ngày đi sau hôm nay + còn chỗ). Tour ẩn / không có → 404.
- `GET /api/filters`: lựa chọn cho bộ lọc (loại hình, miền, cấp độ, tỉnh, thời lượng) kèm số tour.
- Trang `/tours` theo bố cục `Frontend-draft/tours.html`: panel lọc (ngăn kéo trên điện thoại), ô tìm + sắp xếp, chip bộ lọc đang chọn, phân trang, "Không có tour phù hợp, thử bỏ bớt bộ lọc". Bộ lọc lưu trên URL (gửi link / bấm Quay lại vẫn giữ); ô tìm ở header (`/tours?q=...`) và link cấp độ ở trang chủ (`/tours?cap_do=de`) dùng được luôn.
- Trang `/tour-chi-tiet?slug=...` theo bố cục `Frontend-draft/tour.html`: hero, thanh tab dính, 4 ô số liệu, giới thiệu + điểm nổi bật, lịch trình mở/đóng từng ngày, bao gồm / không bao gồm / hành lý, bảng lịch khởi hành ("Còn N chỗ" / "Hết chỗ" / "Tạm đóng" / "Hoãn"), chính sách hủy/dời (BR-10), khung đặt tour (chọn đợt đặt được, hạng vé, số khách tối đa = chỗ trống, tạm tính).
- Trang chủ: mục "Tour nổi bật" 6 thẻ từ `/api/tours?noi_bat=1&moi_trang=6`, đặt trước mục cấp độ; sửa câu "Website đang được xây dựng" ở hero, nút chính trỏ tới `/tours`.
- Test tự động `tests/tour.service.test.js` (node:test, không cần MySQL): 6 test pass.
- Đã thử với CSDL thật: 30 tour / 4 trang; `cap_do=de&mien=nam` → 5 tour đều Dễ/Nam; lọc giá 2–4 triệu sắp tăng dần đúng; Bà Đen đợt 09/01 còn 1/12 chỗ; đợt `hoan` (Bạch Mộc Lương Tử) và `dong` (Nhìu Cồ San) → `dat_duoc: false`; ẩn tạm Nhìu Cồ San → mất khỏi danh sách, chi tiết 404 (đã trả lại `hien`).
- Screenshot Chrome headless ở 375 / 768 / 1280px cho trang chủ, danh sách (có/không lọc, không có kết quả), chi tiết, tour không tồn tại: `scrollWidth` = độ rộng màn hình ở cả 12 ảnh (không cuộn ngang).

**File đã tạo/sửa**
- Tạo: `src/routes/tours.routes.js`, `src/controllers/tour.controller.js`, `src/services/tour.service.js`, `src/models/tour.model.js`, `src/models/departure.model.js`, `src/models/itinerary.model.js`, `src/models/tourImage.model.js`, `public/tours.html`, `public/css/tours.css`, `public/js/tours.js`, `public/tour-chi-tiet.html`, `public/css/tour-chi-tiet.css`, `public/js/tour-chi-tiet.js`, `tests/tour.service.test.js`.
- Sửa: `src/routes/index.routes.js` (gắn tours.routes), `public/js/api.js` (thêm `LABELS`, `formatDate`, `formatNumber`, `el`, `showAlert`), `public/index.html`, `public/js/home.js`, `public/css/home.css`, `package.json` (`npm test` = `node --test tests/*.test.js`), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- "Tour đang mở bán" = tour `trang_thai = 'hien'`; tour chưa có đợt còn chỗ vẫn hiện, thẻ ghi "Chưa có đợt còn chỗ".
- "Giá từ" lấy theo đợt (BR-03): giá thấp nhất (trọn gói/tự túc) của các đợt `mo_ban` có ngày đi sau hôm nay; chưa có đợt thì lấy giá gốc ở bảng `tour`.
- Đợt khởi hành **hôm nay** không đặt được nữa (`ngay_di > hôm nay`), hiện "Ngừng nhận khách".
- Ngày trả về dạng chuỗi `YYYY-MM-DD` (`DATE_FORMAT` trong SQL) để không lệch múi giờ khi chuyển JSON.
- Câu có LIMIT/OFFSET dùng `pool.query` (vẫn dùng dấu `?`) vì mysql2 hay lỗi LIMIT trong prepared statement; cột sắp xếp chọn từ bảng tra cố định.
- Nhiều giá trị cùng nhóm gửi dạng `cap_do=de,kho` (cùng nhóm = HOẶC, khác nhóm = VÀ). Gửi `?cap_do=a&cap_do=b` → 400.
- CSS của `tour.html` (draft) được giới hạn trong `.tour-detail` và đổi tên `.hero` → `.tour-hero`, `.row` → `.sum-row`, `.card` → `.t-card` để không đè Bootstrap và trang chủ.
- Bỏ khỏi bản nháp: biểu đồ độ cao, bản đồ (không có tọa độ), form nhận lịch trình qua email, hướng dẫn viên, đánh giá/sao/số khách đã đi (tránh đánh giá giả – F15 làm sau), giá gạch/% giảm, đặt cọc 30%, yêu thích, so sánh tour; sắp xếp "Đánh giá cao nhất" → "Khởi hành sớm nhất".
- `.reveal` gắn cho section tĩnh (thẻ dựng sau khi fetch nằm trong section đó nên không cần sửa `reveal.js`); không gắn cho panel lọc và khung đặt tour (là form).

**Lỗi còn tồn**
- L03, L05, L06, L07 (xem mục 2).
- Tìm kiếm dùng LIKE với collation `utf8mb4_unicode_ci`: gõ không dấu vẫn ra kết quả với đa số chữ (vd. "lao than"), nhưng chữ "đ" phải gõ đúng "đ".
- Ảnh SVG giữ chỗ có in sẵn chữ loại hình (TREKKING…) nên thẻ tour hiện nhãn loại hình 2 lần; hết khi thay ảnh thật (L05).
- Trên điện thoại, khung đặt tour nằm cuối trang (giống bản nháp); có nút "Chọn đợt khởi hành" và nút "Chọn" ở bảng lịch để nhảy xuống.

**Việc tiếp theo**
- Bước 5 – F05/F06/F08: đăng ký, đăng nhập, `GET /api/auth/me` (đóng L03), quên mật khẩu, hồ sơ.
- Bước 6 – giỏ hàng, đặt tour, giữ chỗ (đóng L06, L07).

### 2026-12-24 – Giai đoạn 1: CSDL `trekaholic` + dữ liệu mẫu

**Tính năng đã xong**
- `database/schema.sql`: tạo database `trekaholic` (utf8mb4_unicode_ci) và 15 bảng InnoDB đúng `docs/DATABASE.md` (PK, FK, ENUM, UNIQUE, index). Tương thích MariaDB 10.4.8 (XAMPP). Chạy lại được: chỉ xóa/tạo lại bảng của `trekaholic`, không `DROP DATABASE`, không đụng database khác.
- `scripts/seed.js`: xóa dữ liệu cũ rồi chèn trong 1 transaction: 30 tour (10 Bắc, 8 Trung/Tây Nguyên, 12 Nam; 3 loại hình; 3 cấp độ), 65 ngày lịch trình, 106 đợt khởi hành (3–4 đợt/tour trong ~3 tháng tới, 12–20 chỗ, +1 đợt đã qua), 6 trang bị, 4 tài khoản demo (bcrypt cost 10), 4 đơn mẫu, 3 yêu cầu tư vấn. Script tự kiểm tra cấp độ từng tour theo BR-05 trước khi chèn.
- Đơn mẫu: khach1 có 1 đơn `hoan_thanh` (đợt đã qua) + 1 đơn `da_xac_nhan` có thuê trang bị và được giảm 5% (BR-04); khach2 có 1 đơn `da_xac_nhan` 11 người ở đợt 12 chỗ của Bà Đen (→ còn 1 chỗ, thử F40) + 1 đơn `het_han`. Tiền tính đúng BR-03.
- Lệnh npm: `db:schema`, `db:seed`, `db:reset`.
- `GET /api/health/db` (có sẵn từ Giai đoạn 0) đã thử với CSDL thật → `{"success":true,"data":{"database":"Kết nối MySQL thành công"}}`.
- Đã kiểm tra bằng SQL: 0 tour sai BR-05; câu BR-01 cho đợt Bà Đen ra 1 chỗ trống; mật khẩu dạng `$2b$10$...`, `bcrypt.compare` đúng/sai đều chuẩn; `du_lieu` hợp lệ JSON; chạy `db:reset` 2 lần không lỗi; thiếu `DEMO_PASSWORD` thì seed dừng, báo lỗi rõ.

**File đã tạo/sửa**
- Tạo: `database/schema.sql`, `scripts/db-schema.js`, `scripts/seed.js`, `scripts/seed-data/tours.js`, `scripts/seed-data/others.js`, `src/utils/bookingCode.js`, `public/images/tours/{trekking,hiking,camping}.svg`.
- Sửa: `package.json` (3 lệnh db), `.env.example` (`DEMO_PASSWORD`), `src/config/env.js` (`demoPassword`, `holdMinutes`, `loyaltyDiscountPercent`), `docs/DATABASE.md` (2 cột giá ở `lich_khoi_hanh`, tên file, ghi chú MariaDB), `docs/BUSINESS_RULES.md` (BR-03 lấy giá theo đợt), `docs/ARCHITECTURE.md` (mục 3 cây thư mục, mục 8 bước 2), `README.md` (cách chạy, bảng tài khoản demo), `public/images/CREDITS.md`, `docs/PROGRESS.md`.

**Quyết định quan trọng**
- **Giá theo đợt:** thêm `gia_tron_goi`, `gia_tu_tuc` (NOT NULL) vào `lich_khoi_hanh`; giá ở `tour` là giá gốc mặc định. Dữ liệu mẫu: đợt thứ 2 của mỗi tour +10% (cuối tuần cao điểm).
- Tên file theo yêu cầu nhóm: `database/schema.sql` + `scripts/seed.js` (thay cho `trekaholic.sql`/`seed.sql` cũ); seed bằng Node để mã hóa mật khẩu bằng bcrypt.
- Mật khẩu demo lấy từ `DEMO_PASSWORD` trong `.env` (ghi ở README), không ghi trong code.
- `scripts/` là công cụ chạy tay nên được viết SQL trực tiếp (ngoại lệ quy tắc "SQL chỉ trong models"). Chỉ `db-schema.js` bật `multipleStatements`; ứng dụng chính không bật.
- Ngày khởi hành tính theo ngày chạy seed (luôn ở tương lai). Có 1 đợt `hoan` (Bạch Mộc Lương Tử), 1 đợt `dong` (Nhìu Cồ San) để thử F26.
- Không tạo đánh giá mẫu (tránh đánh giá giả).
- `src/utils/bookingCode.js` (BR-07) viết sẵn để booking.service dùng lại.

**Lỗi còn tồn**
- L04, L05 (xem mục 2).
- Phân bố cấp độ chưa đều theo loại hình: mọi tour camping đều Dễ, không có trekking Dễ (đúng thực tế, chấp nhận được).

**Việc tiếp theo**
- Bước 4: `src/models/tour.model.js`, `departure.model.js`, `services/tour.service.js`, API `GET /api/tours`, `GET /api/tours/:slug`, `GET /api/filters`; trang `tours.html`, `tour-chi-tiet.html`.

### 2026-12-24 – Gắn ảnh demo cho hero và slider trang chủ

**Tính năng đã xong**
- Hero và 3 slide trang chủ dùng lại ảnh của `Frontend-draft/` như design gốc.
- Ảnh được nén từ PNG ~2 MB/ảnh sang JPEG 1344×756 (~190–240 KB/ảnh); tổng ảnh trang chủ giảm từ ~6,4 MB xuống ~630 KB.
- Đã chụp lại 375px và 1280px: không có thanh cuộn ngang, chữ trên ảnh đọc rõ.

**File đã tạo/sửa**
- Tạo: `public/images/lao-than.jpg`, `public/images/fansipan-dinh.jpg`, `public/images/ta-nang-phan-dung.jpg`, `public/images/CREDITS.md`.
- Sửa: `public/css/style.css` (ảnh nền `.hero`), `public/css/home.css` (ảnh nền `.promo-*`), `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Nhóm quyết định dùng 3 ảnh phong cảnh chưa rõ nguồn trong `Frontend-draft/images/` **chỉ cho demo đồ án**; ghi lại trong `public/images/CREDITS.md`, thay ảnh nếu đưa website ra dùng thật.
- Nén ảnh bằng canvas của Chrome headless (script tạm), không cài thêm thư viện vào dự án.
- L02 đã xử lý (logo do nhóm nén). L03 để làm cùng F06.

**Lỗi còn tồn**
- L03 (xem mục 2) – làm cùng F06.
- Ảnh hero/slider chỉ dùng cho demo, chưa rõ nguồn; phải thay nếu đưa website ra dùng thật.
- Logo chỉ 60×60 px: hiển thị 40px nên trên màn hình độ phân giải cao có thể hơi mờ (nếu cần thì xuất lại 120×120 px).

**Việc tiếp theo**
- Bước 2 – CSDL: chốt "giá theo đợt khởi hành", cập nhật `docs/DATABASE.md` + BR-03, rồi viết `database/trekaholic.sql` và `database/seed.sql`.
- Bước 4 – API danh sách/chi tiết tour và chuyển 2 trang tour từ `Frontend-draft/` (xem mục 3).

### 2026-12-24 – Kiểm tra giao diện trang chủ bằng screenshot (L01)

**Tính năng đã xong**
- Chụp trang chủ mới và `Frontend-draft/index.html` ở 375 / 768 / 1280px bằng Chrome headless + giả lập thiết bị qua DevTools Protocol (script tạm, không đưa vào repo). Cả 3 độ rộng: `scrollWidth` = độ rộng màn hình → không có thanh cuộn ngang; ≤ 991px hiện nút ☰.
- Sửa 3 điểm khác design:
  1. Khối ưu điểm: tiêu đề dính liền mô tả (mất kiểu `.fg b` / `.fg span` khi đổi sang lưới Bootstrap) → thêm `.feat .col>b`, `.feat .col>span`.
  2. Footer: cột lệch (4/2/3/3) → 4 cột bằng nhau `col-lg-3` cho gần tỉ lệ 1.2:1:1:1 của draft.
  3. Trang 404: số "404" bị màu xám do `.error-page p` đè → tăng độ ưu tiên `.error-page .error-code`.

**File đã tạo/sửa**
- Sửa: `public/css/style.css`, `public/js/layout.js`, `docs/PROGRESS.md`.

**Quyết định quan trọng**
- Ảnh nhóm gửi qua chat quá nhỏ (8×95 px, 161×381 px) nên không dùng để so; Claude tự chụp lại.
- Chrome headless trên Windows luôn mở cửa sổ tối thiểu 500px → phải giả lập thiết bị (DevTools) mới chụp đúng 375px.
- Các điểm khác draft **giữ cố ý**: hero và slider dùng nền gradient (chưa có ảnh rõ nguồn); không có wishlist, cờ ngôn ngữ, dropdown tên tour; menu là Trang chủ / Tour / Tư vấn / Chính sách thay cho Cung đường / Về Trekaholic; bỏ dòng đánh giá/số khách ở hero; 6 thẻ tour có giá thay bằng 3 thẻ cấp độ (sẽ có thẻ tour khi làm API `/api/tours`); nội dung slider và footer tự viết.

**Lỗi còn tồn**
- L02, L03 (xem mục 2).

**Việc tiếp theo**
- Khi có ảnh rõ nguồn (tự chụp hoặc giấy phép CC), thêm vào `public/images/` + ghi nguồn, rồi gắn cho hero/slider.
- Bước 2 – CSDL.

### 2026-12-24 – Đổi kiến trúc: HTML tĩnh + API JSON (bỏ EJS)

**Tính năng đã xong**
- Bỏ EJS. Giao diện là HTML/CSS/JS thuần trong `public/`, Express phục vụ bằng `express.static` (bật `extensions: ['html']` để `/dang-nhap` mở `dang-nhap.html`).
- Express chỉ trả JSON dưới `/api`: `GET /api/health` → `{"success":true}`; `GET /api/health/db` kiểm tra MySQL (chỉ development).
- 404/500: `/api/...` trả JSON; trang web trả `public/404.html` / `public/500.html`.
- Chống CSRF cách A: middleware `checkOrigin.js` cho mọi API POST/PUT/PATCH/DELETE (Origin/Referer phải trùng `APP_URL`, dữ liệu phải là JSON), cookie `sameSite=lax`.
- Trang chủ tạm theo bố cục `Frontend-draft/index.html`: hero chữ TREKAHOLIC 3D, slider 3 slide (nội dung tự viết), thẻ cấp độ tour (BR-05), khối ưu điểm; header/footer chèn bằng `layout.js`; hiệu ứng `.reveal`.
- Sửa tài liệu cho khớp kiến trúc mới.

**File đã tạo/sửa**
- Tài liệu (chỉ sửa từng đoạn): `CLAUDE.md` (mục Công nghệ, quy tắc chia lớp), `AGENTS.md` (dòng Công nghệ), `README.md` (bảng công nghệ, cách chạy), `REQUIREMENTS.md` (mục 6 dòng Công nghệ), `docs/ARCHITECTURE.md` (mục 1–8 viết lại, thêm mục 9 "Quy ước frontend – API"), `docs/DATABASE.md` (ghi chú cột `tour.slug` dùng URL mới), `.claude/commands/tinh-nang.md`, `.claude/commands/ra-soat.md` (bỏ quy tắc EJS/CSRF token, thêm quy tắc JSON/textContent), `.env.example` (`VNP_RETURN_URL`, ví dụ IPN chuyển sang `/api/payment/...`).
- Tạo: `src/utils/response.js`, `src/middlewares/checkOrigin.js`, `src/routes/health.routes.js`, `src/controllers/health.controller.js`, `public/index.html`, `public/404.html`, `public/500.html`, `public/css/header.css` (chép từ draft `ecommerce-header.css`), `public/css/home.css` (chép từ draft `home-commerce.css`), `public/js/api.js`, `public/js/layout.js`, `public/js/slider.js` (chép từ draft `home-commerce.js`), `public/js/home.js` (chữ 3D, chép từ draft `index.html`).
- Sửa: `src/app.js`, `src/routes/index.routes.js`, `src/middlewares/errorHandler.js`, `public/css/style.css` (lấy khối `<style>` của draft `index.html` + `.reveal`), `package.json` (gỡ `ejs`).
- Xóa: `src/views/` (toàn bộ), `src/controllers/home.controller.js`, `src/routes/home.routes.js`, `src/middlewares/locals.js`. Chuyển `public/img/logo.jpg` → `public/images/logo.jpg`.

**Quyết định quan trọng**
- **Lý do đổi kiến trúc:** giữ nguyên giao diện HTML đã thiết kế trong `Frontend-draft/`, không phải viết lại sang EJS; frontend và backend tách rõ. Các tầng backend, BR-01..BR-10 và CSDL không đổi.
- CSRF: chọn cách A (sameSite=lax + chỉ nhận JSON + kiểm tra Origin), không dùng CSRF token – lý do ghi ở ARCHITECTURE.md mục 6.
- Tên trang HTML tiếng Việt không dấu, trừ `index.html`, `tours.html`, `404.html`, `500.html`; đường dẫn API tiếng Anh (`/api/tours`, `/api/auth/login`).
- VNPay return: `GET /api/payment/vnpay-return` kiểm tra chữ ký rồi chuyển sang `/ket-qua-thanh-toan`; IPN giữ như cũ. **Mỗi thành viên phải sửa `VNP_RETURN_URL` trong `.env` của mình.**
- Không chép từ draft: dropdown tên tour viết cứng (Nature Walking/Mountain Hiking…), wishlist, nút đổi ngôn ngữ, dữ liệu `localStorage`, thẻ tour/giá/đánh giá/số khách/khuyến mãi, ảnh chưa rõ nguồn (hero và slider dùng nền gradient). `ecommerce-header.js` không chép nguyên, chỉ viết lại phần hành vi menu trong `layout.js`.
- Thông báo lỗi 4xx của người dùng chỉ in một dòng ở console; lỗi 500 mới in stack.

**Lỗi còn tồn**
- L01, L02, L03 (xem mục 2). Link trên menu (`/tours`, `/tu-van`, `/gio-hang`, `/dang-nhap`…) ra trang 404 vì chưa làm.

**Việc tiếp theo**
- Bước 2 – CSDL (xem mục 3).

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
