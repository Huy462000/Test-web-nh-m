---
description: Rà soát code trước khi commit / tạo Pull Request
argument-hint: (tùy chọn) phạm vi cần rà soát, vd. "nhánh hiện tại" hoặc "src/services/booking.service.js"
---

Rà soát code: $ARGUMENTS
Nếu không ghi phạm vi, rà soát các thay đổi của nhánh hiện tại so với nhánh develop (`git diff develop...HEAD`).

Kiểm tra và liệt kê vấn đề theo mức độ (Nghiêm trọng / Nên sửa / Góp ý), mỗi vấn đề ghi file, dòng, lý do và cách sửa:
1. Đúng yêu cầu: khớp REQUIREMENTS.md và docs/BUSINESS_RULES.md (giữ chỗ BR-01, trạng thái đơn BR-02, tính tiền BR-03).
2. Đúng kiến trúc: SQL chỉ trong models, nghiệp vụ chỉ trong services, public/ chỉ hiển thị; API trả JSON đúng định dạng và mã HTTP; tên bảng/cột khớp docs/DATABASE.md.
3. Bảo mật: SQL injection (có ghép chuỗi SQL không), XSS (JS trình duyệt có dùng `innerHTML` với dữ liệu từ API/người dùng nhập không), API ghi dữ liệu có bỏ qua middleware kiểm tra JSON + Origin không, thiếu kiểm tra đăng nhập/vai trò, khách xem được đơn người khác, giá lấy từ trình duyệt, upload file không kiểm tra, khóa bí mật bị ghi vào code.
4. Thanh toán (nếu có): kiểm tra chữ ký VNPay, đối chiếu số tiền, IPN xử lý trùng không trừ chỗ 2 lần, trang return không tự cập nhật đơn.
5. File không được đưa lên: .env, node_modules/, public/uploads/, file log.
6. Có xóa hoặc sửa nhầm file tài liệu (README, REQUIREMENTS, PROJECT_PLAN, AGENTS, AI_USAGE_LOG, CLAUDE.md, docs/) không.
7. Code thừa, trùng lặp, console.log còn sót, chỗ khó đọc.

Chỉ báo cáo, CHƯA sửa. Cuối cùng hỏi tôi muốn sửa những mục nào.
