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

Chi tiết xem tại [REQUIREMENTS.md](REQUIREMENTS.md).

## 4. Thành viên
| Thành viên | Vai trò |
|---|---|
| Thành Huy | Trưởng nhóm / BA |
| Doanh Doanh | UI/UX |
| Tường Vy | Frontend |
| Ngọc Hà | Backend |
| Long Huy | Database + Thanh toán |
| Hoàng Yến | QA / Integration |

## 5. Công nghệ dự kiến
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
1. Cài **Node.js** (bản LTS) và **MySQL**.
2. Sao chép `.env.example` thành `.env` (PowerShell: `Copy-Item .env.example .env`) và điền thông tin kết nối CSDL, VNPay, Gmail. Nếu đã có `.env` từ trước, chép thêm dòng `DEMO_PASSWORD=...` từ `.env.example`.
3. Mở terminal trong thư mục dự án, chạy `npm install`.
4. Bật MySQL trong XAMPP, chạy `npm run db:reset` để tạo database `trekaholic` (16 bảng: 15 bảng nghiệp vụ + `sessions` – `database/schema.sql`) và dữ liệu mẫu (`scripts/seed.js`). Có thể chạy riêng `npm run db:schema` (chỉ tạo bảng) hoặc `npm run db:seed` (chỉ nạp lại dữ liệu mẫu). **Chú ý:** hai lệnh này xóa dữ liệu cũ trong `trekaholic` (không đụng database khác). Sau đó chạy `npm run dev`.
5. Mở trình duyệt tại `http://localhost:3000` để xem trang web (file HTML trong `public/`).
6. Kiểm tra API: mở `http://localhost:3000/api/health`, thấy `{"success":true}` là server chạy đúng; `http://localhost:3000/api/health/db` kiểm tra kết nối MySQL (chỉ có khi `NODE_ENV=development`).

### Tài khoản demo (chỉ dùng trên máy cá nhân)
Tạo bởi `npm run db:seed`. Mật khẩu chung của cả 4 tài khoản: **`Trekaholic@2026`** (lấy từ biến `DEMO_PASSWORD` trong `.env`; đổi biến này rồi seed lại thì mật khẩu đổi theo).

| Email | Vai trò |
|---|---|
| `admin@trekaholic.local` | Quản trị hệ thống (`quan_tri`) |
| `dieuhanh@trekaholic.local` | Nhân viên điều hành / tư vấn (`dieu_hanh`) |
| `khach1@trekaholic.local` | Khách hàng – có 1 đơn Hoàn thành (khách cũ) và 1 đơn Đã xác nhận |
| `khach2@trekaholic.local` | Khách hàng – có 1 đơn Đã xác nhận 11 người và 1 đơn Hết hạn |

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
