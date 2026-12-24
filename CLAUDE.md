# Trekaholic – hướng dẫn cho Claude Code

Website đặt tour trekking, hiking và cắm trại tại Việt Nam. Đồ án môn Phát triển ứng dụng Web/TMĐT (UEH, Nhóm 2).
Người dùng chính của Claude là sinh viên mới học lập trình: giải thích dễ hiểu, viết code đơn giản, có chú thích tiếng Việt.

## Đọc trước khi làm
@AGENTS.md
@REQUIREMENTS.md
@docs/ARCHITECTURE.md
@docs/DATABASE.md
@docs/BUSINESS_RULES.md

Khi `docs/business-workflow.md` và `docs/BUSINESS_RULES.md` nói khác nhau, làm theo `docs/BUSINESS_RULES.md`.

## Công nghệ (không tự đổi)
- Giao diện: HTML/CSS/JavaScript thuần + Bootstrap 5 (CDN), đặt trong `public/`, Express phục vụ bằng `express.static`. JS ở trình duyệt gọi API bằng `fetch()`.
- Backend: Node.js LTS + Express, chỉ làm API trả JSON; mọi đường dẫn API bắt đầu bằng `/api`. Không dùng EJS hay template engine khác.
- MySQL qua thư viện `mysql2/promise` (pool), luôn dùng prepared statements (dấu `?`).
- `express-session` + `express-mysql-session` (lưu phiên đăng nhập vào bảng `sessions` trong MySQL), `bcrypt`, `nodemailer`, `dotenv`, `multer` (upload ảnh), `nodemon` (khi phát triển).
- Thanh toán: VNPay Sandbox, làm theo tài liệu chính thức của VNPay.
- Không dùng TypeScript, React, Vue, ORM (Sequelize/Prisma) khi chưa được đồng ý.

## Lệnh
- `npm install` – cài thư viện
- `npm run dev` – chạy thử tại http://localhost:3000
- `npm test` – chạy test (khi đã có)

## Quy tắc bắt buộc
- Đặt code đúng lớp theo `docs/ARCHITECTURE.md`: SQL chỉ trong `src/models/`, nghiệp vụ chỉ trong `src/services/`, `public/` chỉ hiển thị (không tính giá, không quyết định quyền). API trả JSON đúng định dạng ở `docs/ARCHITECTURE.md` mục 9; dữ liệu từ API đưa lên trang bằng `textContent`, không dùng `innerHTML`.
- Tên bảng/cột theo đúng `docs/DATABASE.md`. Cần thêm bảng hoặc cột thì đề xuất trước và cập nhật luôn `docs/DATABASE.md`.
- Mỗi lần chỉ làm 1 chức năng. Lập kế hoạch trước (liệt kê file sẽ tạo/sửa), chờ tôi đồng ý rồi mới viết code.
- Không xóa hoặc ghi đè các file tài liệu: README.md, REQUIREMENTS.md, PROJECT_PLAN.md, AGENTS.md, AI_USAGE_LOG.md, CLAUDE.md, docs/.
- Không đọc hoặc sửa `.env`. Không ghi mật khẩu, khóa VNPay, mật khẩu Gmail vào code; thêm biến mới vào `.env.example` với giá trị mẫu.
- Không tự cài thêm thư viện ngoài danh sách trên; cần thì hỏi trước và nói rõ lý do.
- Nội dung, tên tour, giá do Claude tự viết; không sao chép website khác; không dùng đánh giá giả hay logo các hãng.
- Tên thương hiệu: Trekaholic. Giao diện tiếng Việt; tiền hiển thị dạng 3.290.000đ.
- Đọc `docs/PROGRESS.md` trước khi bắt đầu một tính năng. Sau mỗi tính năng làm xong, cập nhật `docs/PROGRESS.md` (thêm mục mới lên đầu phần "Nhật ký tính năng" và chỉnh bảng tổng quan) gồm: tính năng đã xong, file đã tạo/sửa, quyết định quan trọng, lỗi còn tồn, việc tiếp theo. Chỉ thêm/sửa nội dung, không xóa các mục cũ.

## Quy tắc giao diện bắt buộc
1. Kiểm tra bằng hình ảnh: sau mỗi thay đổi lớn về giao diện, chụp screenshot trang vừa sửa và so sánh với design gốc trong frontend-draft/ (bố cục, màu, font, khoảng cách). Nếu không tự chụp được, dừng lại và nhắc tôi chụp màn hình gửi vào chat. Liệt kê các điểm còn khác so với design.
2. Mobile-friendly: mọi trang dùng lưới Bootstrap 5, không có thanh cuộn ngang. Kiểm tra ở 3 độ rộng: 375px (điện thoại), 768px (máy tính bảng), 1280px (máy tính). Nút và link đủ lớn để bấm bằng ngón tay, menu thu gọn trên điện thoại.
3. Animation khi scroll: mọi section ở các trang dành cho khách (trang chủ, danh sách tour, chi tiết tour, giới thiệu, tin tức) có hiệu ứng xuất hiện khi cuộn tới.
   - Chỉ dùng CSS + JavaScript thuần (IntersectionObserver), viết một lần trong public/js/ và public/css/, dùng lại bằng class (ví dụ .reveal). Không cài thêm thư viện.
   - Hiệu ứng nhẹ (mờ dần, trượt lên ngắn, dưới 0.6 giây), chỉ chạy một lần.
   - Tắt hiệu ứng khi người dùng bật prefers-reduced-motion.
   - Không áp dụng cho form (đăng nhập, đặt tour, thanh toán) và trang quản trị.

## Khi trả lời
1. Danh sách file đã tạo/sửa.
2. Hướng dẫn chạy thử từng bước, gồm trường hợp đúng và trường hợp sai.
3. Commit message tiếng Việt đề xuất.
4. Những phần chưa làm hoặc còn giới hạn.
Trả lời bằng tiếng Việt.
