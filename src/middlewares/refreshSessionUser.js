// Đọc lại tài khoản trong phiên ở MỖI request /api có đăng nhập (F24, quyết định 2026-12-26).
// - Tài khoản bị quản trị khóa (hoặc không còn) → bỏ phiên ngay → các API cần đăng nhập trả 401.
//   Nhờ vậy khóa tài khoản là "đăng xuất ngay mọi phiên" mà không phải viết SQL vào bảng sessions.
// - Vai trò / họ tên / cờ mật khẩu tạm (F17) vừa đổi → cập nhật vào phiên, có hiệu lực ngay ở request này.
// Tốn thêm 1 câu SELECT theo khóa chính cho mỗi request của người đã đăng nhập.
const authService = require('../services/auth.service');

async function refreshSessionUser(req, res, next) {
  const current = req.session && req.session.user;
  if (!current) return next();

  const fresh = await authService.getSessionUser(current.id);
  if (!fresh) {
    // Tạo phiên mới rỗng: phiên cũ bị xóa khỏi bảng sessions, giỏ hàng cũng mất theo
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.accountLocked = true; // requireLogin dùng để báo đúng lý do
    return next();
  }

  // Vai trò, họ tên hoặc cờ "mật khẩu tạm" (F17 – vừa đổi mật khẩu xong) thay đổi → cập nhật phiên
  if (fresh.vai_tro !== current.vai_tro || fresh.ho_ten !== current.ho_ten
      || fresh.phai_doi_mat_khau !== Boolean(current.phai_doi_mat_khau)) {
    req.session.user = fresh;
  }
  next();
}

module.exports = refreshSessionUser;
