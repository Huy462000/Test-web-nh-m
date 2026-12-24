---
description: Làm một chức năng mới theo đúng kiến trúc Trekaholic
argument-hint: tên chức năng hoặc mã F (vd. "F03 tìm kiếm và lọc tour")
---

Làm chức năng: $ARGUMENTS

1. Đọc REQUIREMENTS.md (tìm đúng mã chức năng, người sử dụng, mức ưu tiên, tiêu chí nghiệm thu), docs/ARCHITECTURE.md, docs/DATABASE.md và các quy tắc liên quan trong docs/BUSINESS_RULES.md.
2. Xem code hiện có để biết phần nào đã làm, tránh viết trùng.
3. Lập kế hoạch và DỪNG LẠI chờ tôi đồng ý. Kế hoạch gồm:
   - Chức năng này giải quyết tiêu chí nghiệm thu nào.
   - Danh sách file sẽ tạo/sửa theo từng lớp: routes, middlewares, controllers, services, models (backend); trang .html, public/css, public/js (frontend).
   - API mới (phương thức + đường dẫn `/api/...`, dữ liệu gửi lên, JSON trả về, mã HTTP khi lỗi) và ai được truy cập.
   - Có cần thêm/sửa bảng, cột không (nếu có thì đề xuất cập nhật docs/DATABASE.md).
   - Các trường hợp sai cần xử lý.
4. Sau khi tôi đồng ý: viết code đầy đủ, chú thích tiếng Việt ở chỗ quan trọng; SQL chỉ trong models, nghiệp vụ chỉ trong services; API trả JSON đúng định dạng `{success, data}` / `{success: false, message}` (ARCHITECTURE.md mục 9); API ghi dữ liệu chỉ nhận JSON và qua kiểm tra Origin; trình duyệt hiển thị dữ liệu bằng `textContent` hoặc `createElement`, không dùng `innerHTML` với dữ liệu từ API.
5. Viết xong:
   - Hướng dẫn tôi test bằng tay từng bước (trường hợp đúng và trường hợp sai), dữ liệu mẫu dùng để test.
   - Chạy `npm test` nếu dự án đã có test.
   - Đề xuất commit message tiếng Việt và tên nhánh (feature/...).
   - Ghi rõ phần nào chưa làm hoặc còn giới hạn.
