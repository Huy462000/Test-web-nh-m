// Chỉ cho các vai trò được liệt kê đi tiếp. Vai trò lấy đúng giá trị CSDL: 'khach', 'dieu_hanh', 'quan_tri'.
// Dùng: router.post('/admin/tours', requireRole('quan_tri'), ...)
//       router.get('/admin/orders', requireRole('quan_tri', 'dieu_hanh'), ...)
// Chưa đăng nhập → 401; đăng nhập nhưng sai vai trò → 403.
const { sendError } = require('../utils/response');

const VALID_ROLES = ['khach', 'dieu_hanh', 'quan_tri'];

function requireRole(...roles) {
  // Gõ sai tên vai trò khi khai báo route thì báo ngay lúc khởi động, không để lọt quyền
  roles.forEach((role) => {
    if (!VALID_ROLES.includes(role)) throw new Error(`requireRole: vai trò không hợp lệ "${role}"`);
  });

  return function checkRole(req, res, next) {
    const user = req.session && req.session.user;
    if (!user) return sendError(res, 401, 'Vui lòng đăng nhập');
    if (!roles.includes(user.vai_tro)) return sendError(res, 403, 'Bạn không có quyền thực hiện');
    next();
  };
}

module.exports = requireRole;
