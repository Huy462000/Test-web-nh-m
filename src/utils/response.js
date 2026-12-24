// Hai hàm trả JSON theo định dạng thống nhất (docs/ARCHITECTURE.md mục 9.2).
// Mọi controller dùng hai hàm này, không tự viết res.json khác định dạng.

// Thành công: { "success": true, "data": ... }
function sendOk(res, data, status = 200) {
  const body = { success: true };
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

// Lỗi: { "success": false, "message": "..." } kèm mã HTTP (400, 401, 403, 404, 409, 500)
// errors (tùy chọn): lỗi theo từng ô của form, ví dụ { email: 'Email đã tồn tại' }
function sendError(res, status, message, errors) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
}

module.exports = { sendOk, sendError };
