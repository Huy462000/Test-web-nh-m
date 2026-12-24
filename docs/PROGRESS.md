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
| 1. Khung dự án (`package.json`, `src/app.js`, `config/`, `.env.example`, `GET /api/health`) | – | Xong |
| 2. CSDL (`database/schema.sql`, `scripts/seed.js` – trước đây ghi `database/trekaholic.sql`, `database/seed.sql`) | – | Xong |
| 3. Giao diện chung (`public/js/layout.js`, `api.js`, `css/style.css`, `404.html`, `500.html`) | – | Xong |
| 4. Trang khách: trang chủ, danh sách + lọc, chi tiết | F01, F02, F03 | Xong (còn `expireOrders` – làm ở Bước 6) |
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
| L01 | So sánh trang chủ với `Frontend-draft/index.html` bằng screenshot 375/768/1280px – đã sửa lỗi khối ưu điểm, cột footer, màu số 404; các điểm khác còn lại là cố ý (xem nhật ký 2026-12-24 – Kiểm tra giao diện) | Giao diện chung | Đã xử lý |
| L02 | `public/images/logo.jpg` nặng ~870 KB, nên nén lại (< 50 KB) – nhóm đã nén còn 3,6 KB (60×60 px) | Giao diện chung | Đã xử lý |
| L03 | Header gọi `/api/auth/me` nhưng API này chưa có (F06) → trình duyệt báo 404 trong Console; menu vẫn hiện bản khách. Nhóm đồng ý xử lý khi làm F06 | Giao diện chung, F06 | Mở (làm ở F06) |
| L04 | Mỗi thành viên phải tự thêm dòng `DEMO_PASSWORD=...` vào `.env` của mình (đã có trong `.env.example`); thiếu thì `npm run db:seed` dừng và báo lỗi | CSDL | Mở (mỗi người tự làm) |
| L06 | Chưa có middleware `expireOrders` (BR-01): đơn `cho_thanh_toan` quá hạn chưa được chuyển sang `het_han`. Số chỗ trống vẫn đúng vì câu BR-01 đã bỏ qua đơn hết hạn. Làm cùng `changeOrderStatus` ở Bước 6 | F02, F40 | Mở (làm ở Bước 6) |
| L07 | Nút "Đặt tour" ở trang chi tiết đang tắt (chưa có giỏ hàng); tổng tiền ở khung đặt tour chỉ là tạm tính | F09, F39 | Mở (làm ở Bước 6) |
| L05 | Ảnh tour mới là 3 ảnh giữ chỗ SVG theo loại hình (`public/images/tours/`), 30 tour dùng chung | CSDL, F01, F02 | Mở (thay khi có ảnh thật) |

## 3. Việc tiếp theo

- ~~Bước 2 – CSDL~~: đã xong 2026-12-24 (giá theo đợt đã ghi vào `docs/DATABASE.md` + BR-03).
- ~~Bước 4~~: đã xong 2026-12-24 (API tour, `tours.html`, `tour-chi-tiet.html`, tour nổi bật trang chủ).
- Bước 6 – giỏ hàng/đặt tour: nối nút "Đặt tour" ở trang chi tiết vào giỏ (đóng L07); làm `changeOrderStatus` + `expireOrders` (đóng L06); dùng lại `departure.model.findUpcomingWithSeats` / `SEATS_LEFT_SQL` khi tính chỗ trống trong transaction.
- Bước 5 – F06 đăng nhập: làm `GET /api/auth/me` để đóng L03.
- Khi chép từng trang từ `Frontend-draft/`, đổi tên theo quy ước tiếng Việt không dấu (ARCHITECTURE.md mục 4); ảnh mới thêm vào `public/images/` thì nén trước và ghi vào `public/images/CREDITS.md`.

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
