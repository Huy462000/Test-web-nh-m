# Kiến trúc hệ thống Trekaholic

## 1. Tổng quan
Ứng dụng web chạy phía máy chủ (server-side rendering): Express nhận yêu cầu, lấy dữ liệu từ MySQL, đổ vào file EJS và trả về trang HTML hoàn chỉnh. JavaScript ở trình duyệt chỉ dùng cho tương tác nhỏ (tính tạm tổng tiền, đồng hồ đếm ngược, bật/tắt menu).

```text
Trình duyệt
   │  ví dụ: GET /tours?cap_do=de
   ▼
routes        URL nào → controller nào
   ▼
middlewares   kiểm tra đăng nhập, vai trò, CSRF, dọn đơn hết hạn
   ▼
controllers   đọc req (query, body, params, session), gọi service, chọn view
   ▼
services      nghiệp vụ: tính giá, giữ chỗ, đổi trạng thái đơn, VNPay, email
   ▼
models        câu lệnh SQL (đọc/ghi MySQL)
   ▼
MySQL
views (EJS)   controller truyền dữ liệu vào → HTML trả về trình duyệt
```

## 2. Nguyên tắc chia lớp
| Lớp | Được làm | Không được làm |
|---|---|---|
| `routes/` | Khai báo URL, gắn middleware, gọi hàm controller | Chứa logic, SQL |
| `middlewares/` | Kiểm tra điều kiện trước khi vào controller | Render trang (trừ chuyển hướng/lỗi) |
| `controllers/` | Đọc dữ liệu từ `req`, kiểm tra dữ liệu đầu vào, gọi service, `res.render` / `res.redirect` | Viết SQL, tính giá, xử lý trạng thái đơn |
| `services/` | Toàn bộ quy tắc nghiệp vụ trong `docs/BUSINESS_RULES.md`, mở transaction | Đọc `req`/`res`, render |
| `models/` | Câu lệnh SQL, luôn dùng `?` | Quy tắc nghiệp vụ |
| `views/` | Hiển thị dữ liệu, vòng lặp, điều kiện hiển thị | Gọi CSDL, tính toán nghiệp vụ |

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
│   ├── trekaholic.sql       tạo bảng
│   └── seed.sql             dữ liệu mẫu
├── src/
│   ├── app.js               khởi động Express, cấu hình EJS, session, static, routes, xử lý lỗi
│   ├── config/
│   │   ├── env.js           đọc .env bằng dotenv, xuất object cấu hình
│   │   └── db.js            pool mysql2/promise (utf8mb4, timezone '+07:00')
│   ├── routes/
│   │   ├── index.routes.js       gộp tất cả routes
│   │   ├── home.routes.js        /
│   │   ├── tours.routes.js       /tours, /tours/:slug
│   │   ├── auth.routes.js        /dang-nhap, /dang-ky, /dang-xuat, /quen-mat-khau, /dat-lai-mat-khau/:token
│   │   ├── cart.routes.js        /gio-hang
│   │   ├── booking.routes.js     /dat-tour
│   │   ├── payment.routes.js     /thanh-toan/:maDon, /thanh-toan/vnpay-return, /thanh-toan/vnpay-ipn
│   │   ├── account.routes.js     /tai-khoan, /tai-khoan/don-hang, /tai-khoan/lich-su
│   │   ├── pages.routes.js       /tu-van, /chinh-sach, /cau-hoi-thuong-gap
│   │   └── admin/                dashboard, tours, departures, orders, requests, consultations, users, gear
│   ├── middlewares/
│   │   ├── locals.js             đưa user, giỏ hàng, flash vào res.locals cho mọi view
│   │   ├── requireLogin.js
│   │   ├── requireRole.js        requireRole('quan_tri'), requireRole('quan_tri','dieu_hanh')
│   │   ├── csrf.js               tạo và kiểm tra CSRF token cho form POST
│   │   ├── expireOrders.js       chuyển đơn quá hạn sang 'het_han' (xem BR-01)
│   │   ├── upload.js             multer: jpg/png/webp, tối đa 2 MB
│   │   └── errorHandler.js       trang 404 và 500
│   ├── controllers/
│   │   ├── home.controller.js, tour.controller.js, auth.controller.js, cart.controller.js,
│   │   ├── booking.controller.js, payment.controller.js, account.controller.js, page.controller.js
│   │   └── admin/                một controller cho mỗi mục quản trị
│   ├── services/
│   │   ├── tour.service.js       tìm kiếm, lọc, phân trang, chi tiết tour + số chỗ trống
│   │   ├── auth.service.js       đăng ký, đăng nhập, khóa khi sai nhiều lần, đặt lại mật khẩu
│   │   ├── cart.service.js       giỏ hàng trong session (BR-08)
│   │   ├── booking.service.js    tính giá, tạo đơn, giữ chỗ, đổi trạng thái đơn (BR-01..BR-04)
│   │   ├── payment.service.js    tạo URL VNPay, kiểm tra chữ ký, xử lý IPN
│   │   ├── mail.service.js       gửi email bằng Nodemailer
│   │   └── admin/                nghiệp vụ trang quản trị
│   ├── models/
│   │   ├── user.model.js, tour.model.js, itinerary.model.js, tourImage.model.js,
│   │   ├── departure.model.js, gear.model.js, order.model.js, traveler.model.js,
│   │   ├── orderGear.model.js, payment.model.js, changeRequest.model.js,
│   │   └── orderLog.model.js, consultation.model.js, passwordReset.model.js, review.model.js
│   ├── utils/
│   │   ├── money.js              formatVND(3290000) → "3.290.000đ"
│   │   ├── bookingCode.js        sinh mã TRK-XXXXXXXX
│   │   ├── slug.js               tạo slug không dấu
│   │   └── validators.js         kiểm tra email, số điện thoại, mật khẩu
│   └── views/
│       ├── layouts/              (nếu dùng express-ejs-layouts) hoặc dùng include partials
│       ├── partials/             head.ejs, header.ejs, footer.ejs, tour-card.ejs, flash.ejs, pagination.ejs
│       ├── home/                 index.ejs
│       ├── tours/                list.ejs, detail.ejs
│       ├── auth/                 login.ejs, register.ejs, forgot.ejs, reset.ejs
│       ├── cart/                 index.ejs
│       ├── booking/              checkout.ejs
│       ├── payment/              pay.ejs, result.ejs
│       ├── account/              profile.ejs, orders.ejs, order-detail.ejs, history.ejs
│       ├── pages/                consult.ejs, policy.ejs, faq.ejs
│       ├── admin/                layout riêng và các trang quản trị
│       └── errors/               404.ejs, 500.ejs
├── public/
│   ├── css/style.css
│   ├── js/                       main.js (menu), booking.js (tạm tính tiền), countdown.js
│   ├── img/                      logo, ảnh tour, ảnh mặc định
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
| File JS | tên.loại.js | `tour.controller.js`, `booking.service.js` |
| File EJS, thư mục view | tiếng Anh, chữ thường, gạch ngang | `order-detail.ejs` |
| URL hiển thị cho khách | tiếng Việt không dấu, gạch ngang | `/dat-tour`, `/tai-khoan/don-hang` |
| Chú thích trong code | tiếng Việt | `// Khóa dòng đợt khởi hành để tránh bán quá chỗ` |

Model đọc từ CSDL trả về đúng tên cột (snake_case); service/controller có thể dùng trực tiếp, không cần đổi tên.

## 5. Xử lý lỗi và thông báo
- Lỗi do người dùng (thiếu dữ liệu, hết chỗ): hiển thị ngay trên form hoặc bằng flash message, không làm sập trang.
- Lỗi hệ thống: `errorHandler.js` ghi log ra console và hiển thị trang 500 thân thiện; không in chi tiết lỗi ra trình duyệt khi `NODE_ENV=production`.
- Hàm async trong controller bọc bằng try/catch hoặc helper `asyncHandler` để lỗi được chuyển tới `errorHandler`.

## 6. Bảo mật
- Mật khẩu: `bcrypt` (cost 10). Đăng nhập thành công thì tạo lại session (`req.session.regenerate`).
- Session: cookie `httpOnly`, `sameSite: 'lax'`; `SESSION_SECRET` lấy từ `.env`.
- Mọi form POST có CSRF token (`middlewares/csrf.js`).
- EJS: in dữ liệu bằng `<%= %>` (tự escape). Chỉ dùng `<%- %>` cho partial (`include`), không dùng cho dữ liệu người dùng nhập.
- SQL: chỉ dùng prepared statements; không ghép chuỗi trực tiếp từ dữ liệu người dùng.
- Phân quyền: kiểm tra ở middleware cho trang, và kiểm tra quyền sở hữu ở service (khách chỉ xem được đơn của mình).
- Giá luôn tính lại ở server; không tin giá gửi từ trình duyệt.
- Upload: chỉ jpg/png/webp, tối đa 2 MB, đổi tên file ngẫu nhiên.
- Bí mật (mật khẩu CSDL, khóa VNPay, mật khẩu Gmail) chỉ nằm trong `.env`.

## 7. Thanh toán VNPay (tóm tắt luồng)
```text
Khách bấm "Thanh toán" → payment.service tạo URL VNPay (vnp_TxnRef = ma_don, số tiền × 100, chữ ký HMAC SHA512)
→ chuyển khách sang VNPay Sandbox → khách thanh toán bằng thẻ test
→ VNPay gọi /thanh-toan/vnpay-ipn (server-to-server): kiểm tra chữ ký, số tiền, trạng thái → cập nhật đơn (BR-02) → trả JSON RspCode
→ VNPay đưa khách về /thanh-toan/vnpay-return: chỉ kiểm tra chữ ký và HIỂN THỊ kết quả, không cập nhật đơn
```
Khi chạy trên máy cá nhân, dùng ngrok để có địa chỉ công khai cho IPN. Khi `NODE_ENV=development` có thêm nút "Giả lập thanh toán thành công/thất bại" để demo khi không có mạng.

## 8. Thứ tự xây dựng
1. Khung dự án: `package.json`, `src/app.js`, `config/`, `.env.example`, trang kiểm tra kết nối CSDL.
2. CSDL: `database/trekaholic.sql`, `database/seed.sql` theo `docs/DATABASE.md`.
3. Giao diện chung: partials header/footer, `public/css/style.css`.
4. Trang khách: trang chủ, danh sách + lọc, chi tiết tour.
5. Đăng ký, đăng nhập, quên mật khẩu, hồ sơ.
6. Giỏ hàng, đặt tour, giữ chỗ.
7. VNPay, email xác nhận.
8. Trang tài khoản: đơn hàng, lịch sử, yêu cầu hủy/dời.
9. Trang quản trị.
10. Trang phụ, chức năng "Nên có", kiểm thử, rà soát bảo mật.
