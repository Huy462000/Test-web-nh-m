# Trekaholic – Website đặt tour trekking và cắm trại trực tuyến

## 1. Giới thiệu
Trekaholic là website tìm kiếm và đặt tour leo núi (trekking/hiking) và cắm trại (camping) tại Việt Nam. Khách hàng có thể xem thông tin cung đường đã chuẩn hóa (quãng đường, độ cao, độ khó), xem số chỗ trống theo từng đợt khởi hành, chọn gói dịch vụ (Trọn gói xe đưa đón hoặc Tự túc di chuyển), thuê thêm trang bị và thanh toán trực tuyến.

Vấn đề kinh doanh cần giải quyết:
- Thông tin cung đường (km, độ cao, độ khó) ở nhiều nơi còn phân tán và thiếu chuẩn hóa, người mới khó chọn tour phù hợp.
- Thiếu linh hoạt trong việc tách lẻ gói dịch vụ và khó so sánh giữa các tour.
- Bất tiện khi đặt tour theo nhóm đông người.
- Đặt chỗ thủ công qua Zalo/Fanpage, không biết số chỗ trống, chưa có thanh toán trực tuyến và không lưu lại lịch sử chuyến đi.

## 2. Khách hàng mục tiêu
- Nhân viên văn phòng và giới trẻ (18–40 tuổi) tại các đô thị lớn, muốn trải nghiệm thiên nhiên cuối tuần.
- Người mới bắt đầu, nhóm bạn bè và gia đình cần lịch trình nhẹ nhàng, có hướng dẫn viên.
- Người chạy trail, dân leo núi bán chuyên chỉ cần đặt lẻ dịch vụ.
- Doanh nghiệp, tổ chức có nhu cầu đặt tour teambuilding.

## 3. Chức năng chính
- Xem, tìm kiếm và lọc tour theo địa điểm, cấp độ (Dễ / Trung bình / Khó), thời lượng, giá, ngày khởi hành.
- Xem chi tiết tour: lịch trình, thông số cung đường, dịch vụ bao gồm, chính sách, lịch khởi hành kèm số chỗ trống.
- Đăng ký, đăng nhập, quản lý hồ sơ cá nhân.
- Đặt tour: chọn ngày khởi hành, số người, hạng vé, thuê thêm trang bị; giữ chỗ 15 phút trong lúc thanh toán.
- Thanh toán trực tuyến qua cổng thử nghiệm (Sandbox) và nhận email xác nhận.
- Theo dõi trạng thái đơn, xem lịch sử tour đã đi, gửi yêu cầu hủy/dời tour.
- Gửi yêu cầu tư vấn (dùng cho cả khách doanh nghiệp đặt tour riêng).
- Trang quản trị: quản lý tour, danh mục, lịch khởi hành, số chỗ, đơn đặt và yêu cầu tư vấn.

**Trạng thái (cập nhật 2026-12-27):**

| Nhóm chức năng | Mã | Trạng thái |
|---|---|---|
| Xem, tìm kiếm, lọc tour; chi tiết tour kèm số chỗ trống | F01–F03 | Xong |
| Trang giới thiệu, chính sách, FAQ, tin tức, đánh giá | F04 | Xong |
| Đăng ký, đăng nhập, quên mật khẩu, hồ sơ cá nhân | F05, F06, F08 | Xong |
| Gửi yêu cầu tư vấn | F07 | Xong |
| Giỏ hàng, đặt tour, tick miễn trừ, giữ chỗ 15 phút, ưu đãi khách cũ 5% | F09–F11, F39, F40, F42 | Xong |
| **Thanh toán VNPay Sandbox, email xác nhận đơn** | F12, F41 | **Chưa làm** (Bước 7 – nút "Thanh toán qua VNPay" đang tắt) |
| Theo dõi đơn, lịch sử tour, yêu cầu hủy/dời, đánh giá sau chuyến | F13–F15 | Xong (dùng đơn "Đã xác nhận" của dữ liệu mẫu) |
| Quản trị: tài khoản nhân viên, tour, đợt khởi hành, đơn hàng, khóa tài khoản, thống kê | F17, F20, F22–F25 | Xong |
| Quản lý danh mục | F21 | Một phần (cấp độ cố định theo BR-05; tỉnh/miền nhập trong form tour) |
| Điều hành: mở/đóng/hoãn đợt, danh sách khách (CSV), tư vấn, duyệt hủy/dời | F26, F27, F31, F32 | Xong |
| Marketing: bài viết, banner trang chủ, ẩn/hiện đánh giá | F34, F35, F38 | Xong |

Chi tiết xem tại [REQUIREMENTS.md](REQUIREMENTS.md); tiến độ từng tính năng ở [docs/PROGRESS.md](docs/PROGRESS.md); quyền từng vai trò ở [docs/user-roles.md](docs/user-roles.md).

## 4. Thành viên
| Thành viên | Vai trò |
|---|---|
| Thành Huy | Trưởng nhóm / BA |
| Doanh Doanh | UI/UX |
| Tường Vy | Frontend |
| Ngọc Hà | Backend |
| Long Huy | Database + Thanh toán |
| Hoàng Yến | QA / Integration |

## 5. Công nghệ
_(Cập nhật 2026-12-27: trước đây ghi "Công nghệ dự kiến"; nhóm đã dùng đúng các công nghệ dưới đây.)_

| Thành phần | Công nghệ | Lý do chọn |
|---|---|---|
| Frontend | HTML, CSS, JavaScript, Bootstrap 5 | Dễ học; Bootstrap giúp làm giao diện responsive nhanh |
| Hiển thị trang | Trang HTML tĩnh trong `public/`, JavaScript gọi API bằng `fetch()` | Giữ nguyên giao diện HTML đã thiết kế; frontend và backend tách rõ |
| Backend | Node.js (bản LTS) + Express, chỉ làm API trả JSON (đường dẫn `/api/...`) | Dùng chung ngôn ngữ JavaScript với frontend; nhiều tài liệu và thư viện |
| Cơ sở dữ liệu | MySQL (quản lý bằng MySQL Workbench hoặc phpMyAdmin) | Hỗ trợ transaction để giữ chỗ, chống bán quá số chỗ |
| Kết nối CSDL | Thư viện mysql2, câu lệnh chuẩn bị sẵn (prepared statements) | Chống SQL Injection; hỗ trợ transaction |
| Đăng nhập | express-session, express-mysql-session, bcrypt | Lưu phiên đăng nhập (trong bảng `sessions` của MySQL, khởi động lại server không bị đăng xuất); mã hóa mật khẩu |
| Thanh toán | VNPay Sandbox | Môi trường thử nghiệm miễn phí, có tài liệu tiếng Việt |
| Gửi email | Nodemailer + Gmail SMTP | Gửi email xác nhận đơn và đặt lại mật khẩu |
| Cấu hình | dotenv (file `.env`) | Không để mật khẩu, khóa thanh toán trong mã nguồn |
| Môi trường chạy | Node.js + npm; MySQL (cài riêng hoặc dùng MySQL trong XAMPP); nodemon khi phát triển | Chạy được trên máy mỗi thành viên bằng lệnh `npm run dev` |
| Thử kết quả thanh toán | ngrok | Cho VNPay gọi về máy cá nhân khi kiểm thử |
| Quản lý mã nguồn | Git, GitHub, VS Code | Làm việc nhóm, quản lý Issue và Pull Request |

### Cách chạy dự án trên máy
_(Cập nhật 2026-12-27: viết lại đủ các bước cài từ đầu.)_

**Cần cài:** Node.js bản LTS (≥ 20), XAMPP (dùng MySQL/MariaDB đi kèm), Git, VS Code.

1. Lấy mã nguồn: `git clone` repo rồi mở thư mục bằng VS Code.
2. Bật **MySQL** trong XAMPP Control Panel (bấm Start ở dòng MySQL).
3. Tạo file `.env` từ mẫu (PowerShell: `Copy-Item .env.example .env`) rồi điền:

   | Biến | Điền gì |
   |---|---|
   | `NODE_ENV` | `development` khi làm trên máy. **Đừng bỏ trống khi chạy thật**: thiếu biến này app chạy chế độ phát triển và lỗi 500 trả kèm chi tiết lỗi |
   | `PORT`, `APP_URL` | Giữ `3000` và `http://localhost:3000`. API ghi dữ liệu chỉ nhận yêu cầu có Origin trùng `APP_URL` |
   | `SESSION_SECRET` | Một chuỗi ngẫu nhiên dài (bắt buộc khi `NODE_ENV=production`) |
   | `TRUST_PROXY` | Để trống khi chạy `http://localhost`; đặt `1` khi chạy qua ngrok (xem bên dưới) |
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | XAMPP mặc định: `localhost`, `3306`, `root`, để trống, `trekaholic` |
   | `MAIL_USER`, `MAIL_PASS` | Để trống thì email (ví dụ link đặt lại mật khẩu) được **in ra terminal** thay vì gửi |
   | `DEMO_PASSWORD` | Mật khẩu chung của tài khoản demo, mẫu `Trekaholic@2026` |
   | `VNP_*` | Chưa dùng (Bước 7 – VNPay) |

   Đã có `.env` từ trước thì chép thêm các dòng mới trong `.env.example` (`DEMO_PASSWORD`, `TRUST_PROXY`).
4. Mở terminal trong thư mục dự án, chạy `npm install`.
5. Chạy `npm run db:reset` để tạo database `trekaholic` (18 bảng: 17 bảng nghiệp vụ + `sessions` – `database/schema.sql`) và dữ liệu mẫu (`scripts/seed.js`): 30 tour, 6 trang bị, 5 tài khoản, vài đơn mẫu, 4 bài viết, 3 banner. Có thể chạy riêng `npm run db:schema` (chỉ tạo bảng) hoặc `npm run db:seed` (chỉ nạp lại dữ liệu mẫu). **Chú ý:** hai lệnh này xóa dữ liệu cũ trong `trekaholic` (không đụng database khác).
6. Chạy `npm run dev`, mở trình duyệt tại `http://localhost:3000`.
7. Kiểm tra API: mở `http://localhost:3000/api/health`, thấy `{"success":true}` là server chạy đúng; `http://localhost:3000/api/health/db` kiểm tra kết nối MySQL (chỉ có khi `NODE_ENV=development`).

**Lỗi thường gặp**
- Báo lỗi 500 ở trang tour, đơn hàng, đăng nhập, tin tức sau khi `git pull`: CSDL trên máy còn bản cũ, thiếu cột/bảng mới → chạy lại `npm run db:reset` (hoặc câu `ALTER TABLE` ghi trong `docs/DATABASE.md`).
- `npm run db:seed` dừng và báo thiếu `DEMO_PASSWORD`: thêm dòng `DEMO_PASSWORD=...` vào `.env`.
- Không đăng nhập được tài khoản demo: mật khẩu là giá trị `DEMO_PASSWORD` trong `.env` **lúc chạy seed**; đổi biến thì chạy lại `npm run db:seed`.
- Gửi form báo "Yêu cầu không hợp lệ" (403): đang mở web bằng địa chỉ khác `APP_URL` (ví dụ `127.0.0.1` thay vì `localhost`).
- Bị báo "gửi quá nhiều yêu cầu" / "đăng nhập sai quá nhiều lần" (429) khi thử nhiều lần: chờ 15 phút hoặc khởi động lại server (bộ đếm nằm trong bộ nhớ).

### Tài khoản demo (chỉ dùng trên máy cá nhân)
Tạo bởi `npm run db:seed`. Mật khẩu chung của cả 5 tài khoản: **`Trekaholic@2026`** (lấy từ biến `DEMO_PASSWORD` trong `.env`; đổi biến này rồi seed lại thì mật khẩu đổi theo).

| Email | Vai trò | Dùng để thử |
|---|---|---|
| `admin@trekaholic.local` | Quản trị hệ thống (`quan_tri`) | Mọi mục ở `/quan-tri/`: tour, đợt, hủy cả đợt, người dùng, thống kê, nội dung |
| `dieuhanh@trekaholic.local` | Nhân viên điều hành / tư vấn (`dieu_hanh`) | Đợt khởi hành, đơn hàng, yêu cầu hủy/dời, tư vấn |
| `marketing@trekaholic.local` | Marketing (`marketing`) | Bài viết, banner trang chủ, ẩn/hiện đánh giá |
| `khach1@trekaholic.local` | Khách hàng – có 1 đơn Hoàn thành (khách cũ, được giảm 5%, đánh giá được) và 1 đơn Đã xác nhận (Tà Năng) | Lịch sử tour, đánh giá, ưu đãi khách cũ |
| `khach2@trekaholic.local` | Khách hàng – 2 đơn Đã xác nhận (Bà Đen 11 người, Bidoup 2 người) và 1 đơn Hết hạn | Yêu cầu hủy/dời (Bidoup có nhiều đợt để dời) |

Quyền chi tiết từng vai trò: [docs/user-roles.md](docs/user-roles.md). Kịch bản demo 10 phút: [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

### Chạy kiểm thử
- `npm test`: kiểm thử nghiệp vụ không cần MySQL (tính tiền, giữ chỗ, trạng thái đơn, kiểm tra dữ liệu, phân quyền…).
- Kiểm thử với MySQL thật (chạy tay, cần `npm run db:reset` trước, mỗi script tự dọn dữ liệu thử):
  `node scripts/test-booking-db.js`, `test-account-db.js`, `test-admin-db.js`, `test-change-request-db.js`, `test-review-db.js`, `test-content-db.js`, `test-e2e-http.js` (gọi API qua HTTP như trình duyệt: tạo tour, tải ảnh, đặt tour đầu–cuối, chống CSRF, giới hạn số lần gửi). In "TẤT CẢ ĐẠT" là xong.
- Đừng cắt ngang script giữa chừng; nếu lỡ, chạy lại `npm run db:reset`.

### Chạy qua ngrok (HTTPS – khi cần cho người khác mở thử)
1. Chạy `ngrok http 3000`, lấy địa chỉ dạng `https://xxxx.ngrok-free.app`.
2. Trong `.env`: `APP_URL=https://xxxx.ngrok-free.app` và `TRUST_PROXY=1`, rồi khởi động lại `npm run dev`.
3. Mở web bằng **đúng địa chỉ ngrok** (mở `localhost` lúc này sẽ bị 403 khi gửi form). Xong thì trả `APP_URL` về `http://localhost:3000`, `TRUST_PROXY=` để trống.

## 6. Kế hoạch thực hiện
| Giai đoạn | Nội dung | Thời gian |
|---|---|---|
| 1 | Khảo sát và xác định yêu cầu | Tuần 1–2 |
| 2 | Thiết kế giao diện, cơ sở dữ liệu và API | Tuần 3 |
| 3 | Xây dựng các chức năng frontend | Tuần 4–7 |
| 4 | Phát triển backend và cơ sở dữ liệu | Tuần 4–8 |
| 5 | Tích hợp và kiểm thử | Tuần 9–10 |
| 6 | Triển khai, hoàn thiện, chức năng bổ sung | Tuần 11–12 |

Chi tiết xem tại [PROJECT_PLAN.md](PROJECT_PLAN.md).

## 7. Liên kết
- Bảng yêu cầu: [REQUIREMENTS.md](REQUIREMENTS.md)
- Kế hoạch: [PROJECT_PLAN.md](PROJECT_PLAN.md)
- Phân tích website: [docs/competitor-analysis.md](docs/competitor-analysis.md)
- Vai trò người dùng: [docs/user-roles.md](docs/user-roles.md)
- Quy trình nghiệp vụ: [docs/business-workflow.md](docs/business-workflow.md)
- Nguyên tắc dùng AI: [AGENTS.md](AGENTS.md)
- Nhật ký dùng AI: [AI_USAGE_LOG.md](AI_USAGE_LOG.md)
- Kiến trúc, cấu trúc thư mục, quy ước API: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Thiết kế cơ sở dữ liệu: [docs/DATABASE.md](docs/DATABASE.md)
- Quy tắc nghiệp vụ BR-01..BR-12: [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md)
- Tiến độ và lỗi còn tồn: [docs/PROGRESS.md](docs/PROGRESS.md)
- Kịch bản demo: [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)

## 8. Cấu trúc thư mục (rút gọn)
_(Thêm 2026-12-27. Đầy đủ ở [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) mục 3.)_
```text
database/schema.sql      tạo 18 bảng
scripts/                 seed.js (dữ liệu mẫu), seed-data/, test-*.js (kiểm thử chạy tay)
src/
  server.js, app.js      khởi động server, cấu hình Express
  config/                đọc .env, kết nối MySQL, phiên đăng nhập
  routes/                đường dẫn /api/... (routes/admin/ cho trang quản trị)
  middlewares/           kiểm tra Origin + JSON, đăng nhập, vai trò, giới hạn số lần, upload ảnh, header bảo mật
  controllers/           đọc request, gọi service, trả JSON
  services/              quy tắc nghiệp vụ (BR-01..BR-12)
  models/                câu lệnh SQL (luôn dùng dấu ?)
  utils/                 hàm dùng chung: tiền, mã đơn, slug, kiểm tra dữ liệu
public/                  giao diện: *.html, css/, js/, images/, quan-tri/ (trang quản trị), uploads/ (ảnh tải lên)
tests/                   npm test
docs/                    tài liệu
```

## 9. Giới hạn hiện tại
_(Thêm 2026-12-27. Danh sách đầy đủ ở [docs/PROGRESS.md](docs/PROGRESS.md) mục 2.)_
- **Chưa có thanh toán VNPay và email xác nhận đơn** (F12, F41 – Bước 7). Đơn mới dừng ở "Chờ thanh toán" và hết hạn sau 15 phút; các chức năng sau thanh toán (hủy/dời, đánh giá, thống kê) được thử bằng đơn "Đã xác nhận"/"Hoàn thành" có sẵn trong dữ liệu mẫu.
- Email chỉ in ra terminal nếu chưa cấu hình Gmail (kể cả khi `NODE_ENV=production` – L37).
- Bộ đếm chống spam (tư vấn, quên mật khẩu, đăng nhập sai) nằm trong bộ nhớ server: khởi động lại là mất đếm.
- Nội dung mẫu cần thay khi dùng thật: ảnh tour/bài viết đang là ảnh giữ chỗ SVG, 3 ảnh phong cảnh chưa rõ nguồn (`public/images/CREDITS.md`), SĐT/email/địa chỉ ở chân trang và trang tư vấn, số liệu trang Giới thiệu, nội dung chính sách/FAQ (nhóm cần đọc duyệt).
- Chưa có trang quản lý danh mục riêng (F21 một phần); không làm các chức năng "Nâng cao" và "Ngoài phạm vi" trong REQUIREMENTS.md.
- Giao diện đã kiểm tra bằng Chrome headless ở 375/768/1280px; nên thử thêm trên điện thoại thật.
