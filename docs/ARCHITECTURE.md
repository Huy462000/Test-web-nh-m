# Kiến trúc hệ thống Trekaholic

## 1. Tổng quan
> **Cập nhật 2026-12-24 – đổi kiến trúc.** Trước đây dự án định dùng EJS (server-side rendering). Nhóm đổi sang **trang HTML tĩnh + API JSON** để giữ nguyên giao diện HTML đã thiết kế trong `Frontend-draft/`, không phải viết lại sang EJS. Các tầng backend, quy tắc nghiệp vụ BR-01..BR-10 và `docs/DATABASE.md` **không đổi**.

Ứng dụng gồm hai phần chạy trên cùng một server Express (cùng địa chỉ `http://localhost:3000`):
- **Giao diện (frontend):** các file HTML/CSS/JS thuần + Bootstrap 5 nằm trong `public/`, Express phục vụ nguyên file bằng `express.static`. JavaScript ở trình duyệt gọi API bằng `fetch()` rồi hiển thị dữ liệu lên trang.
- **API (backend):** Express chỉ trả **JSON**, mọi đường dẫn bắt đầu bằng `/api`. Server không tạo HTML.

```text
Trình duyệt mở /tours  ──►  express.static trả public/tours.html (+ css, js)
        │
        │  tours.js gọi fetch('/api/tours?cap_do=de')
        ▼
routes        /api/... nào → controller nào
   ▼
middlewares   kiểm tra JSON + Origin, đăng nhập, vai trò, dọn đơn hết hạn
   ▼
controllers   đọc req (query, body, params, session), kiểm tra dữ liệu, gọi service, trả res.json
   ▼
services      nghiệp vụ: tính giá, giữ chỗ, đổi trạng thái đơn, VNPay, email
   ▼
models        câu lệnh SQL (đọc/ghi MySQL)
   ▼
MySQL
        ▲
        │  JSON {"success": true, "data": ...}
        │
tours.js nhận JSON → tạo phần tử bằng createElement/textContent → hiện lên trang
```

## 2. Nguyên tắc chia lớp
| Lớp | Được làm | Không được làm |
|---|---|---|
| `routes/` | Khai báo đường dẫn `/api/...`, gắn middleware, gọi hàm controller | Chứa logic, SQL |
| `middlewares/` | Kiểm tra điều kiện trước khi vào controller; lỗi thì trả JSON lỗi | Gọi SQL trực tiếp, tính giá |
| `controllers/` | Đọc dữ liệu từ `req`, kiểm tra dữ liệu đầu vào, gọi service, trả `sendOk` / `sendError` (JSON); riêng VNPay return được `res.redirect` sang trang `.html` | Viết SQL, tính giá, xử lý trạng thái đơn, trả HTML |
| `services/` | Toàn bộ quy tắc nghiệp vụ trong `docs/BUSINESS_RULES.md`, mở transaction | Đọc `req`/`res` |
| `models/` | Câu lệnh SQL, luôn dùng `?` | Quy tắc nghiệp vụ |
| `public/` (trình duyệt) | Trang HTML, CSS, JS gọi API và hiển thị dữ liệu; kiểm tra form sơ bộ cho tiện người dùng | Tính giá chính thức, quyết định quyền, chứa khóa bí mật, dùng `innerHTML` với dữ liệu từ API |

Hàm trong `models/` nhận thêm tham số `conn` (tùy chọn) để dùng chung một transaction do service mở; không truyền `conn` thì dùng pool.

## 3. Cấu trúc thư mục
```text
Ecommerce-Trekking-N2/
├── CLAUDE.md
├── .claude/
│   ├── settings.json
│   └── commands/            tinh-nang.md, sua-loi.md, ra-soat.md
├── docs/                    ARCHITECTURE.md, DATABASE.md, BUSINESS_RULES.md, business-workflow.md, ...
├── database/
│   └── schema.sql           tạo database + 18 bảng: 17 bảng nghiệp vụ + sessions (npm run db:schema) (cập nhật 2026-12-27: thêm bai_viet, banner)
├── scripts/                 công cụ chạy tay, không thuộc ứng dụng (được viết SQL trực tiếp)
│   ├── db-schema.js         chạy database/schema.sql
│   ├── seed.js              chèn dữ liệu mẫu, mã hóa mật khẩu demo bằng bcrypt (npm run db:seed)
│   ├── test-*-db.js         kiểm thử chạy tay với MySQL thật (booking, account, admin, change-request, review, content)
│   ├── test-e2e-http.js     kiểm thử qua HTTP như trình duyệt: tạo tour + tải ảnh, đặt tour đầu–cuối, Origin/JSON, header, giới hạn quên mật khẩu (thêm 2026-12-27)
│   └── seed-data/           nội dung tour, trang bị, tài khoản demo (dữ liệu giả); content.js – bài viết + banner mẫu (thêm 2026-12-27)
├── src/
│   ├── server.js            điểm khởi động: require app.js rồi app.listen(PORT)
│   ├── app.js               cấu hình Express: express.static(public), JSON, session, router /api, xử lý 404/lỗi
│   ├── config/
│   │   ├── env.js           đọc .env bằng dotenv, xuất object cấu hình
│   │   ├── db.js            pool mysql2/promise (utf8mb4, timezone '+07:00'), checkConnection()
│   │   └── session.js       express-session + express-mysql-session (phiên lưu trong bảng sessions, dùng chung pool) (thêm 2026-12-24)
│   ├── routes/                   (tất cả gắn dưới /api trong index.routes.js)
│   │   ├── index.routes.js       gộp routes, gắn checkOrigin, 404 JSON cho /api
│   │   ├── health.routes.js      GET /api/health, GET /api/health/db (chỉ development)
│   │   ├── tours.routes.js       GET /api/tours, GET /api/tours/:slug, GET /api/filters, GET /api/tours/:slug/reviews (?page= – F15, thêm 2026-12-27)
│   │   ├── auth.routes.js        POST /api/auth/register, /login, /logout, /forgot-password, /reset-password; GET /api/auth/me
│   │   ├── cart.routes.js        GET/PUT/DELETE /api/cart, GET /api/cart/count (số trên icon giỏ), GET /api/gear (trang bị cho thuê) (thêm 2026-12-26)
│   │   ├── booking.routes.js     POST /api/bookings (tạo đơn, giữ chỗ), POST /api/bookings/:maDon/cancel
│   │   ├── payment.routes.js     POST /api/payment/:maDon (tạo URL VNPay), GET /api/payment/vnpay-return, GET /api/payment/vnpay-ipn
│   │                             (chưa có file – Bước 7, ghi chú 2026-12-27)
│   │   ├── account.routes.js     GET/PUT /api/account/profile, PUT /api/account/password, GET /api/account/orders (?trang_thai=&page=), /orders/:maDon, /trips (thay cho /history – cập nhật 2026-12-26), GET /orders/:maDon/change-options + POST /orders/:maDon/change-request (F14 – đã làm 2026-12-27), POST /orders/:maDon/review (F15 – thêm 2026-12-27)
│   │   ├── pages.routes.js       POST /api/consultations (gửi tư vấn) – không có file, đã thay bằng consultation.routes.js (ghi chú 2026-12-27)
│   │   ├── content.routes.js     GET /api/posts (?page=), /api/posts/:slug, /api/banners – công khai (F34, F35, thêm 2026-12-27)
│   │   ├── consultation.routes.js GET /api/consultations/tours (tour cho ô chọn), POST /api/consultations (thay cho pages.routes.js – cập nhật 2026-12-26)
│   │   └── admin/                /api/admin/... : dashboard, tours, departures, orders, requests, consultations, users, gear
│   │                             (đã có 2026-12-26: index.routes.js – requireLogin + requireRole('quan_tri','dieu_hanh'); tours.routes.js; departures.routes.js)
│   │                             (lần 2 – 2026-12-26: orders.routes.js, consultations.routes.js, users.routes.js + reports.routes.js – chỉ quan_tri,
│   │                              gắn requireRole cho TỪNG route vì các router con gắn chung đường dẫn; departures thêm /:id/cancel, /:id/travelers.csv)
│   │                             (F17 – 2026-12-26: users.routes.js thêm POST /users – tạo tài khoản nhân viên, trả mật khẩu tạm 1 lần, Cache-Control: no-store)
│   │                             (F32 – 2026-12-27: requests.routes.js – GET /requests, /requests/:id, POST /requests/:id/approve, /requests/:id/reject;
│   │                              cả quan_tri và dieu_hanh. PATCH /orders/:maDon/status với da_hoan_tien nhận thêm so_tien_hoan, ngay_hoan_tien)
│   │                             (F38 – 2026-12-27: reviews.routes.js – GET /reviews, /reviews/tour-options, PATCH /reviews/:id; quan_tri + marketing)
│   │                             (F34, F35 – 2026-12-27: posts.routes.js – GET/POST /posts, GET/PUT /posts/:id, PATCH /posts/:id/status, POST /posts/:id/image;
│   │                              banners.routes.js – như posts + DELETE /banners/:id. Cả hai quan_tri + marketing.
│   │                              index.routes.js đổi thứ tự: requireLogin → router nội dung (mỗi route requireRole('quan_tri','marketing'))
│   │                              → requireRole('quan_tri','dieu_hanh') cho phần vận hành còn lại → Marketing gọi API vận hành bị 403)
│   ├── middlewares/
│   │   ├── checkOrigin.js        API ghi dữ liệu: chỉ nhận JSON + Origin đúng (thay CSRF token, xem mục 6)
│   │   ├── requireLogin.js       chưa đăng nhập → 401 JSON
│   │   ├── requireRole.js        requireRole('quan_tri'), requireRole('quan_tri','dieu_hanh'), requireRole('quan_tri','marketing'); sai vai trò → 403 JSON
│   │   ├── expireOrders.js       chuyển đơn quá hạn sang 'het_han' (xem BR-01)
│   │   ├── upload.js             multer: jpg/png/webp, tối đa 2 MB, tên ngẫu nhiên, kiểm tra byte đầu file, lưu public/uploads/tours/ (đã làm 2026-12-26);
│   │   │                         2026-12-27: makeImageUpload(thư mục) → uploadTourImage, uploadPostImage (uploads/posts/), uploadBannerImage (uploads/banners/)
│   │   ├── limitConsultation.js  chống spam form tư vấn: tối đa 3 lần/10 phút theo session và IP → 429 (thêm 2026-12-26; 2026-12-27: dùng rateLimit.js)
│   │   ├── rateLimit.js          makeRateLimiter({ name, max, windowMs }) → { check, record }: đếm theo session + IP trong bộ nhớ (thêm 2026-12-27);
│   │   │                         dùng cho tư vấn, "Quên mật khẩu" (5 lần/15 phút – L09), đăng nhập sai (20 lần/15 phút – L38)
│   │   ├── securityHeaders.js    mọi phản hồi: X-Content-Type-Options nosniff, X-Frame-Options DENY + CSP frame-ancestors 'none',
│   │   │                         Referrer-Policy; app.js tắt X-Powered-By (thêm 2026-12-27 sau rà soát)
│   │   ├── refreshSessionUser.js mỗi request /api có đăng nhập: đọc lại trang_thai + vai_tro; bị khóa → bỏ phiên (đăng xuất ngay) (thêm 2026-12-26)
│   │   ├── requirePasswordChange.js còn mật khẩu tạm (phai_doi_mat_khau) → chặn /api/admin, /api/account, /api/bookings, /api/payment (403), trừ PUT /api/account/password (F17, thêm 2026-12-26)
│   │   └── errorHandler.js       404/500: JSON cho /api, file 404.html/500.html cho trang
│   ├── controllers/
│   │   ├── health.controller.js, tour.controller.js, auth.controller.js, cart.controller.js,
│   │   ├── booking.controller.js, payment.controller.js, account.controller.js, page.controller.js
│   │   │                         (payment.controller.js chưa có – Bước 7; page.controller.js không có – thay bằng consultation.controller.js; ghi chú 2026-12-27)
│   │   ├── consultation.controller.js   tư vấn F07 + ô bẫy honeypot (thay cho page.controller.js – cập nhật 2026-12-26)
│   │   └── admin/                một controller cho mỗi mục quản trị (đã có: tour.controller.js, departure.controller.js;
│   │                              lần 2: order, consultation, user, report.controller.js + wrap.js bọc lỗi 4xx → JSON;
│   │                              F32 – 2026-12-27: changeRequest.controller.js; F38 – 2026-12-27: review.controller.js;
│   │                              F34, F35 – 2026-12-27: post.controller.js, banner.controller.js)
│   │   ├── content.controller.js  bài viết + banner công khai (F34, F35, thêm 2026-12-27)
│   ├── services/
│   │   ├── tour.service.js       tìm kiếm, lọc, phân trang, chi tiết tour + số chỗ trống
│   │   ├── auth.service.js       đăng ký, đăng nhập, khóa khi sai nhiều lần, đặt lại mật khẩu
│   │   ├── cart.service.js       giỏ hàng trong session (BR-08)
│   │   ├── booking.service.js    tính giá, tạo đơn, giữ chỗ, đổi trạng thái đơn (BR-01..BR-04), chi tiết đơn của khách, khách tự hủy đơn chờ thanh toán
│   │   ├── account.service.js    hồ sơ, đổi mật khẩu, danh sách đơn, lịch sử tour (F08, F13, BR-06) (thêm 2026-12-26)
│   │   ├── changeRequest.service.js khách gửi yêu cầu hủy/dời: đợt dời được, kiểm tra BR-10, khóa đợt → đơn (F14, thêm 2026-12-27)
│   │   ├── review.service.js     khách đánh giá đơn hoàn thành, điểm trung bình, danh sách công khai, tên rút gọn (F15, BR-11, thêm 2026-12-27)
│   │   ├── post.service.js       bài viết đang hiện: danh sách, đọc bài + bài khác (F34, BR-12, thêm 2026-12-27)
│   │   ├── banner.service.js     banner đang hiện ở trang chủ, kiểm tra liên kết nội bộ (F35, BR-12, thêm 2026-12-27)
│   │   ├── payment.service.js    tạo URL VNPay, kiểm tra chữ ký, xử lý IPN (chưa có file – Bước 7, ghi chú 2026-12-27)
│   │   ├── mail.service.js       gửi email bằng Nodemailer
│   │   └── admin/                nghiệp vụ trang quản trị (đã có: tour.service.js – F20, BR-05; departure.service.js – F22, F26 + hủy cả đợt, CSV F27;
│   │                              lần 2: order.service.js – F23, consultation.service.js – F31, user.service.js – F17/F24, report.service.js – F25,
│   │                              helpers.js – hàm dùng chung: appError, phân trang, lọc ngày, transaction;
│   │                              F32 – 2026-12-27: changeRequest.service.js – duyệt hủy/dời, từ chối, email kết quả;
│   │                              F38 – 2026-12-27: review.service.js – lọc, ẩn có lý do / hiện lại;
│   │                              F34, F35 – 2026-12-27: post.service.js – thêm/sửa/ẩn, slug; banner.service.js – thêm/sửa/bật/tắt/xóa, hẹn giờ)
│   ├── models/
│   │   ├── user.model.js, tour.model.js, itinerary.model.js, tourImage.model.js,
│   │   ├── departure.model.js, gear.model.js, order.model.js, traveler.model.js,
│   │   ├── orderGear.model.js, payment.model.js, changeRequest.model.js,
│   │   ├── orderLog.model.js, consultation.model.js, passwordReset.model.js, review.model.js
│   │   └── report.model.js       SQL thống kê F25 (chỉ đọc) (thêm 2026-12-26)
│   │                             (changeRequest.model.js đã tạo 2026-12-27: SQL bảng yeu_cau_huy_doi, đóng yêu cầu chờ khi hủy cả đợt)
│   │                             (review.model.js đã tạo 2026-12-27: SQL bảng danh_gia – tạo, điểm trung bình theo tour, danh sách công khai/quản trị, ẩn/hiện)
│   │                             (post.model.js, banner.model.js đã tạo 2026-12-27: SQL bảng bai_viet, banner)
│   └── utils/
│       ├── response.js           sendOk(res, data, status), sendError(res, status, message)
│       ├── money.js              formatVND(3290000) → "3.290.000đ" (dùng cho email) (đã làm 2026-12-26)
│       ├── csv.js                toCsv(): file CSV có BOM, chặn chèn công thức Excel (= + - @) (thêm 2026-12-26)
│       ├── bookingCode.js        sinh mã TRK-XXXXXXXX
│       ├── slug.js               tạo slug không dấu
│       ├── level.js              levelOf(km, độ cao) theo BR-05 (dùng chung seed + quản trị) (thêm 2026-12-26)
│       ├── uploads.js            thư mục ảnh tải lên + removeUploadedFile() (thêm 2026-12-26; 2026-12-27: dùng chung tours/posts/banners)
│       └── validators.js         kiểm tra email, số điện thoại, mật khẩu
├── public/                       giao diện – Express phục vụ nguyên file (extensions: ['html'])
│   ├── index.html, tours.html, 404.html, 500.html
│   ├── tour-chi-tiet.html, dang-nhap.html, dang-ky.html, quen-mat-khau.html, dat-lai-mat-khau.html,
│   ├── doi-mat-khau.html         đổi mật khẩu tạm ở lần đăng nhập đầu của nhân viên (F17, thêm 2026-12-26; dùng auth.css)
│   ├── gio-hang.html, dat-tour.html, xac-nhan-don.html (thay cho thanh-toan.html – cập nhật 2026-12-26), ket-qua-thanh-toan.html (chưa có – Bước 7),
│   ├── tai-khoan.html, don-hang.html, don-hang-chi-tiet.html (thay cho chi-tiet-don.html – cập nhật 2026-12-26), lich-su-tour.html,
│   ├── tu-van.html, chinh-sach.html, cau-hoi-thuong-gap.html, gioi-thieu.html, tin-tuc.html (thêm 2026-12-26: bài viết mẫu dạng tĩnh; 2026-12-27: lấy từ /api/posts),
│   ├── tin-tuc-chi-tiet.html     đọc 1 bài viết ?slug= (F34, thêm 2026-12-27)
│   ├── cung-duong.html           cung đường nổi bật: thẻ so sánh, bản đồ Google Maps nhúng, lịch khởi hành (thêm 2026-12-29; css/cung-duong.css,
│   │                             js/cung-duong.js – danh sách cung + tọa độ đặt đầu file, dữ liệu từ GET /api/tours/:slug; nút Đặt chỗ mở
│   │                             /tour-chi-tiet?slug=…&dot=<id đợt> để chọn sẵn đợt)
│   ├── quan-tri/                 các trang quản trị (index.html, tour.html, lich-khoi-hanh.html, don-dat.html…; thực tế tên là don-hang.html – ghi chú 2026-12-27)
│   │                             (đã có 2026-12-26: index.html, tour.html, tour-sua.html, lich-khoi-hanh.html; CSS riêng css/admin.css,
│   │                              JS trong js/quan-tri/: layout.js (khung + kiểm tra vai trò), tong-quan.js, tour.js, tour-sua.js, lich-khoi-hanh.js)
│   │                             (lần 2 – 2026-12-26: don-hang.html, don-hang-chi-tiet.html, tu-van.html, nguoi-dung.html, thong-ke.html + JS cùng tên)
│   │                             (F32 – 2026-12-27: yeu-cau.html + js/quan-tri/yeu-cau.js – yêu cầu hủy/dời)
│   │                             (F38 – 2026-12-27: danh-gia.html + js/quan-tri/danh-gia.js – ẩn/hiện đánh giá)
│   │                             (F34, F35 – 2026-12-27: bai-viet.html, bai-viet-sua.html, banner.html + JS cùng tên; layout.js: mỗi mục menu có
│   │                              danh sách vai trò, Marketing chỉ thấy nhóm Nội dung, vào /quan-tri/ thì chuyển sang Bài viết; Admin.upload())
│   ├── css/
│   │   ├── style.css             biến màu, font, nút, hero, footer, hiệu ứng .reveal
│   │   ├── header.css            header + menu điện thoại
│   │   ├── home.css              trang chủ: slider, thẻ tour, thẻ cấp độ (chép từ draft home-commerce.css)
│   │   ├── auth.css              dùng chung cho 4 trang đăng nhập/đăng ký/quên/đặt lại mật khẩu (thêm 2026-12-24)
│   │   ├── booking.css           dùng chung cho 3 trang đặt tour: gio-hang, dat-tour, xac-nhan-don (thêm 2026-12-26)
│   │   ├── account.css           dùng chung cho 4 trang tài khoản: tai-khoan, don-hang, don-hang-chi-tiet, lich-su-tour (thêm 2026-12-26)
│   │   ├── pages.css             dùng chung cho các trang thông tin + tư vấn: gioi-thieu, chinh-sach, tin-tuc, cau-hoi-thuong-gap, tu-van, quan-tri tạm (thêm 2026-12-26)
│   │   └── <trang>.css           CSS riêng của từng trang khác (nếu cần), ví dụ tours.css
│   ├── js/
│   │   ├── api.js                hàm api() bọc fetch, requireLogin(), formatVND()
│   │   ├── layout.js             chèn header/footer dùng chung, menu, ô tìm kiếm
│   │   ├── reveal.js             hiệu ứng xuất hiện khi cuộn (IntersectionObserver)
│   │   ├── post-content.js       dựng nội dung bài viết (đoạn, ## tiêu đề, - danh sách) bằng textContent (F34, thêm 2026-12-27)
│   │   ├── slider.js             slider trang chủ (2026-12-27: lấy banner từ /api/banners, không có thì giữ 3 slide mặc định)
│   │   ├── auth-common.js        hàm dùng chung cho 4 trang tài khoản (next an toàn, lỗi từng ô, hiện/ẩn mật khẩu) (thêm 2026-12-24)
│   │   └── <trang>.js            mỗi trang một file: home.js, tours.js, tour-chi-tiet.js, gio-hang.js…
│   ├── images/                   logo, ảnh giao diện, ảnh tour mẫu (rõ nguồn)
│   │                             (2026-12-28: trail-divider.svg – dải đường mòn trên footer, layout.js chèn; menu "Tour" xổ xuống
│   │                              lấy tên tour từ GET /api/tours?loai_hinh=…&moi_trang=6 ở lần mở đầu tiên)
│   │                             (2026-12-28: gia-tri/ – 3 biểu tượng SVG cho thẻ Giá trị ở trang Giới thiệu)
│   └── uploads/                  ảnh do quản trị viên tải lên (không đưa lên GitHub)
├── tests/                        test cho services quan trọng (booking, payment)
├── .env.example
├── .gitignore
└── package.json
```

## 4. Quy ước đặt tên
| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Bảng, cột CSDL | tiếng Việt không dấu, snake_case | `lich_khoi_hanh`, `so_cho_trong` |
| Biến, hàm JavaScript | tiếng Anh, camelCase | `getAvailableSeats`, `createOrder` |
| File JS backend | tên.loại.js | `tour.controller.js`, `booking.service.js` |
| Đường dẫn API | `/api/` + tiếng Anh, chữ thường, gạch ngang | `/api/tours`, `/api/auth/forgot-password` |
| Trang HTML (cũng là URL khách thấy) | tiếng Việt không dấu, chữ thường, gạch ngang; **ngoại lệ:** `index.html`, `tours.html`, `404.html`, `500.html` | `dang-nhap.html` → `/dang-nhap`, `tour-chi-tiet.html?slug=lao-than` |
| File CSS/JS của trang | trùng tên trang | `tour-chi-tiet.html` ↔ `js/tour-chi-tiet.js` |
| Trường JSON trong API | giữ đúng tên cột (snake_case) | `{ "ten_tour": "...", "so_cho_trong": 5 }` |
| Chú thích trong code | tiếng Việt | `// Khóa dòng đợt khởi hành để tránh bán quá chỗ` |

- Model đọc từ CSDL trả về đúng tên cột (snake_case); service/controller trả thẳng ra JSON, không cần đổi tên.
- Khi chép trang từ `Frontend-draft/` sang `public/`, **đổi tên file theo quy ước trên** (ví dụ `cart.html` → `gio-hang.html`, `account.html` → `tai-khoan.html`, `tour-detail.html` → `tour-chi-tiet.html`, `ve-trekaholic.html` → `gioi-thieu.html`) và sửa lại các link trỏ tới.

## 5. Xử lý lỗi và thông báo
- API luôn trả JSON đúng định dạng ở mục 9, kể cả khi lỗi.
- Lỗi do người dùng (thiếu dữ liệu, hết chỗ): API trả mã 4xx kèm `message` tiếng Việt dễ hiểu; JS trang hiển thị `message` ngay trên form hoặc bằng thông báo (alert Bootstrap), không làm hỏng trang.
- Lỗi hệ thống: `errorHandler.js` ghi log ra console; với `/api` trả `{"success": false, "message": "Hệ thống đang gặp sự cố"}` mã 500; với trang thường trả `public/500.html`. Không gửi chi tiết lỗi (stack) về trình duyệt khi `NODE_ENV=production`.
- Đường dẫn không tồn tại: `/api/...` → JSON 404; trang → `public/404.html` mã 404.
- Express 5 tự chuyển lỗi của hàm `async` trong controller tới `errorHandler`, không cần `try/catch` ở mọi nơi.

## 6. Bảo mật
- Mật khẩu: `bcrypt` (cost 10). Đăng nhập thành công thì tạo lại session (`req.session.regenerate`).
- Session: `express-session`, lưu trong bảng `sessions` của MySQL bằng `express-mysql-session` (cập nhật 2026-12-24 – khởi động lại server không bị đăng xuất; phiên hết hạn sau 7 ngày kể từ lần ghi gần nhất – cookie có `maxAge` 7 ngày nên đóng trình duyệt vẫn giữ đăng nhập và giỏ hàng (cập nhật 2026-12-26, trước đây 1 ngày và cookie mất khi đóng trình duyệt); chỉ gắn cho `/api`, file tĩnh không đọc phiên), cookie `httpOnly`, `sameSite: 'lax'`, `secure: 'auto'` (cập nhật 2026-12-27 – L36: có cờ Secure khi request là HTTPS, http localhost vẫn đăng nhập được; chạy sau ngrok/proxy HTTPS thì đặt `TRUST_PROXY=1` trong `.env` để `app.set('trust proxy', …)` nhận ra HTTPS và IP thật – mặc định tắt); `SESSION_SECRET` lấy từ `.env`. Trình duyệt gửi cookie tự động khi gọi `fetch` cùng địa chỉ (`credentials: 'same-origin'`).
- **Chống CSRF – cách A (không dùng CSRF token):**
  - *Lý do:* giao diện và API cùng một địa chỉ, chỉ đăng nhập bằng cookie session. Ba lớp dưới đây đủ chặn trang web lạ gửi yêu cầu thay người dùng, mà không cần sinh/gửi token ở mọi form → code đơn giản hơn cho nhóm.
    1. `sameSite: 'lax'`: trình duyệt **không gửi cookie** khi trang web khác gửi POST/PUT/DELETE hoặc gọi `fetch` sang Trekaholic.
    2. **Chỉ nhận JSON:** API ghi dữ liệu bắt buộc `Content-Type: application/json`. Form HTML của trang lạ không gửi được kiểu này; `fetch` từ trang lạ với JSON sẽ bị trình duyệt chặn (CORS preflight) vì server không bật CORS.
    3. **Kiểm tra Origin:** header `Origin` (hoặc `Referer` nếu thiếu Origin) phải trùng `APP_URL`. Phòng trường hợp trình duyệt cũ hoặc cấu hình sai.
  - *Cách làm:* middleware `checkOrigin.js` gắn cho mọi `/api` với phương thức POST, PUT, PATCH, DELETE:
    - Origin/Referer không khớp `APP_URL` hoặc không có cả hai → 403 `"Yêu cầu không hợp lệ"`.
    - Không phải JSON → 400 `"Dữ liệu phải gửi dạng JSON"`. Ngoại lệ duy nhất: API upload ảnh (multipart) vẫn kiểm tra Origin.
    - **Quy tắc đi kèm:** API `GET` không bao giờ thay đổi dữ liệu (trừ `vnpay-return`/`vnpay-ipn` của VNPay, đã được bảo vệ bằng chữ ký); server không bật CORS.
- **Hiển thị an toàn (chống XSS):** dữ liệu từ API đưa lên trang bằng `textContent`, `value`, `setAttribute` hoặc `document.createElement`. **Không dùng `innerHTML` với dữ liệu từ API hoặc người dùng nhập.** `innerHTML` chỉ được dùng với chuỗi HTML cố định do nhóm viết (ví dụ khung header trong `layout.js`).
- SQL: chỉ dùng prepared statements; không ghép chuỗi trực tiếp từ dữ liệu người dùng.
- Phân quyền: trình duyệt chỉ dùng `/api/auth/me` để quyết định *hiển thị*; **API tự kiểm tra** bằng `requireLogin` / `requireRole` và kiểm tra quyền sở hữu ở service (khách chỉ xem được đơn của mình). File HTML trong `public/` ai cũng tải được, nên dữ liệu nhạy cảm chỉ được trả qua API đã kiểm tra quyền.
- Giá luôn tính lại ở server (BR-03); không tin giá, tổng tiền, giảm giá gửi từ trình duyệt.
- Đường dẫn chuyển về sau đăng nhập (`?next=`) chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng `/` và không bắt đầu bằng `//` (BR-09).
- Upload: chỉ jpg/png/webp, tối đa 2 MB, đổi tên file ngẫu nhiên.
- Bí mật (mật khẩu CSDL, khóa VNPay, mật khẩu Gmail) chỉ nằm trong `.env`, không bao giờ xuất hiện trong `public/`.

- **Header bảo mật** _(thêm 2026-12-27)_: `securityHeaders.js` gắn cho mọi phản hồi – chống nhúng iframe (clickjacking), chống trình duyệt đoán kiểu file, chỉ gửi tên miền trong Referer; không bật CSP đầy đủ vì trang dùng CDN Bootstrap/Google Fonts.
- **Giới hạn số lần gửi** _(thêm 2026-12-27)_: form tư vấn (3 lần/10 phút), "Quên mật khẩu" (5 lần/15 phút theo IP/phiên + 3 link/60 phút theo tài khoản) và đăng nhập sai (20 lần/15 phút theo IP/phiên – L38) – xem BR-09.

## 7. Thanh toán VNPay (tóm tắt luồng)
```text
Trang xac-nhan-don.html (trước đây ghi thanh-toan.html): khách bấm "Thanh toán" → fetch POST /api/payment/:maDon
→ payment.service tạo URL VNPay (vnp_TxnRef = ma_don, số tiền × 100, chữ ký HMAC SHA512) → API trả { data: { url } }
→ JS chuyển khách sang URL VNPay Sandbox → khách thanh toán bằng thẻ test
→ VNPay gọi GET /api/payment/vnpay-ipn (server-to-server): kiểm tra chữ ký, số tiền, trạng thái → cập nhật đơn (BR-02) → trả JSON RspCode (định dạng của VNPay)
→ VNPay đưa trình duyệt khách về GET /api/payment/vnpay-return: server CHỈ kiểm tra chữ ký, KHÔNG cập nhật đơn,
  rồi res.redirect sang /ket-qua-thanh-toan?ma_don=...&ket_qua=thanh_cong | that_bai | sai_chu_ky
→ ket-qua-thanh-toan.js gọi GET /api/account/orders/:maDon để lấy trạng thái đơn thật và hiển thị
```
- `VNP_RETURN_URL` trong `.env` = `http://localhost:3000/api/payment/vnpay-return`.
- IPN và return là hai API duy nhất không theo định dạng `{success, ...}`: IPN trả JSON theo yêu cầu của VNPay, return trả chuyển hướng.
  _(Cập nhật 2026-12-26: thêm ngoại lệ thứ ba ngoài VNPay – `GET /api/admin/departures/:id/travelers.csv` thành công trả file CSV; lỗi vẫn trả JSON. Xem mục 9.2.)_
- Khi chạy trên máy cá nhân, dùng ngrok để có địa chỉ công khai cho IPN. Khi `NODE_ENV=development` có thêm API giả lập thanh toán thành công/thất bại để demo khi không có mạng.

## 8. Thứ tự xây dựng
1. Khung dự án: `package.json`, `src/app.js`, `config/`, `.env.example`, `GET /api/health`.
2. CSDL: `database/schema.sql` + `scripts/seed.js` theo `docs/DATABASE.md` (`npm run db:reset`).
3. Giao diện chung: `public/js/layout.js` (header/footer), `api.js`, `css/style.css`, `404.html`, `500.html`.
4. Trang khách: trang chủ, danh sách + lọc, chi tiết tour (API `/api/tours` + trang HTML).
5. Đăng ký, đăng nhập, quên mật khẩu, hồ sơ (`/api/auth`, `/api/account/profile`).
6. Giỏ hàng, đặt tour, giữ chỗ.
7. VNPay, email xác nhận.
8. Trang tài khoản: đơn hàng, lịch sử, yêu cầu hủy/dời.
9. Trang quản trị (`public/quan-tri/` + `/api/admin`).
10. Trang phụ, chức năng "Nên có", kiểm thử, rà soát bảo mật.

## 9. Quy ước frontend – API

### 9.1. Cấu trúc một trang HTML
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <!-- meta viewport, Google Fonts Be Vietnam Pro, Bootstrap 5 CDN, /css/style.css, /css/header.css -->
</head>
<body>
  <div id="site-header"></div>        <!-- layout.js chèn header vào đây -->
  <main> ... nội dung riêng của trang ... </main>
  <div id="site-footer"></div>        <!-- layout.js chèn footer vào đây -->
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/js/bootstrap.bundle.min.js"></script>
  <script src="/js/api.js"></script>
  <script src="/js/layout.js"></script>
  <script src="/js/reveal.js"></script>
  <script src="/js/<trang>.js"></script>
</body>
</html>
```
- Dùng đường dẫn tuyệt đối (`/css/...`, `/js/...`, `/images/...`) để trang trong `quan-tri/` cũng dùng được.
- Mỗi trang một file JS riêng; code dùng chung đặt trong `api.js`, `layout.js`. Riêng trang chủ `index.html` dùng `home.css` / `home.js`.

### 9.2. Định dạng JSON
| Trường hợp | Mã HTTP | Nội dung |
|---|---|---|
| Thành công | 200 (201 khi tạo mới) | `{"success": true, "data": ...}` (`data` có thể bỏ khi không có gì trả về) |
| Dữ liệu gửi lên sai/thiếu | 400 | `{"success": false, "message": "Số điện thoại không hợp lệ"}` |
| Chưa đăng nhập | 401 | `{"success": false, "message": "Vui lòng đăng nhập"}` |
| Không đủ quyền / Origin sai | 403 | `{"success": false, "message": "Bạn không có quyền thực hiện"}` |
| Không tìm thấy | 404 | `{"success": false, "message": "Không tìm thấy tour"}` |
| Xung đột (hết chỗ, email đã tồn tại, bước chuyển trạng thái sai) | 409 | `{"success": false, "message": "Đợt này không còn đủ chỗ"}` |
| Gửi quá nhiều lần (chống spam form tư vấn – thêm 2026-12-26) | 429 | `{"success": false, "message": "Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau ít phút"}` |
| Lỗi hệ thống | 500 | `{"success": false, "message": "Hệ thống đang gặp sự cố"}` |

Controller dùng `sendOk(res, data, status)` và `sendError(res, status, message)` trong `src/utils/response.js`, không tự viết `res.json` khác định dạng. Có thể thêm `errors` (object theo tên trường) khi cần báo lỗi từng ô của form.

Ngoại lệ (thêm 2026-12-26): `GET /api/admin/departures/:id/travelers.csv` (danh sách người đi – F27) trả file `text/csv` khi thành công; khi lỗi (401/403/404) vẫn trả JSON như bảng trên. Trang quản trị tải file bằng `fetch` để hiện được lỗi.

### 9.3. Gọi API từ trình duyệt (`public/js/api.js`)
- `api(path, { method, body })`: gọi `fetch` với `credentials: 'same-origin'`; có `body` thì gửi `JSON.stringify(body)` và header `Content-Type: application/json`. Nhận về JSON: `success: true` → trả `data`; `success: false` → ném lỗi có `status` và `message` để trang hiển thị.
- `requireLogin()`: gọi `GET /api/auth/me`; nhận 401 thì chuyển sang `/dang-nhap?next=<đường dẫn hiện tại>`; thành công thì trả thông tin người dùng (id, ho_ten, vai_tro).
- Trang quản trị gọi `requireLogin()` rồi kiểm tra `vai_tro` để **hiển thị**; quyền thật do API kiểm tra (mục 6).
- `formatVND(n)`: hiển thị tiền dạng `3.290.000đ`. Chỉ để hiển thị, không dùng kết quả để gửi lên server.

### 9.4. Đăng nhập
- `POST /api/auth/login` thành công → server lưu `req.session.user` → cookie session (httpOnly, sameSite=lax) tự gửi kèm các lần gọi sau.
- `GET /api/auth/me` → 200 kèm thông tin người dùng, hoặc 401 khi chưa đăng nhập. `layout.js` gọi API này để đổi menu Tài khoản (Đăng nhập/Đăng ký ↔ tên người dùng, Đăng xuất).
- `POST /api/auth/logout` → hủy session.
- JS trình duyệt không lưu mật khẩu, token hay thông tin đăng nhập vào `localStorage`.

### 9.5. Giá tiền
Server tính lại toàn bộ theo BR-03/BR-04 và trả về `tien_ve`, `tien_thue`, `giam_gia`, `tong_tien`. Trình duyệt chỉ hiển thị; trên trang đặt tour có thể tạm tính để xem trước nhưng số chính thức lấy từ API (ví dụ `GET /api/cart` trả tổng tiền).

### 9.6. Hiệu ứng và giao diện
- Mọi trang khách dùng lưới Bootstrap 5, kiểm tra ở 375px / 768px / 1280px (xem CLAUDE.md).
- Section ở trang khách thêm class `.reveal` (CSS trong `style.css`, JS trong `reveal.js`); không dùng cho form và trang quản trị.
