// API quản lý người dùng (F17, F24) – /api/admin/users/... (chỉ quan_tri – route đã chặn)
const userService = require('../../services/admin/user.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/users?q=&vai_tro=&trang_thai=&page=
const list = wrap(async (req, res) => sendOk(res, await userService.listUsers(req.query, req.session.user.id)));

// POST /api/admin/users  { ho_ten, email, so_dien_thoai, vai_tro: 'dieu_hanh' | 'quan_tri' | 'marketing' } (F17)
// Kết quả có mat_khau_tam (chỉ hiện 1 lần) → cấm trình duyệt/proxy lưu đệm câu trả lời này.
const create = wrap(async (req, res) => {
  const user = await userService.createStaffUser(req.body);
  res.set('Cache-Control', 'no-store');
  return sendOk(res, user, 201);
});

// PATCH /api/admin/users/:id/status  { trang_thai: 'hoat_dong' | 'khoa', ly_do (bắt buộc khi khóa) }
const setStatus = wrap(async (req, res) => sendOk(
  res, await userService.setUserStatus(req.params.id, req.body, req.session.user.id)
));

// PATCH /api/admin/users/:id/role  { vai_tro: 'khach' | 'dieu_hanh' | 'quan_tri' | 'marketing' }
const setRole = wrap(async (req, res) => sendOk(
  res, await userService.setUserRole(req.params.id, req.body, req.session.user.id)
));

module.exports = { list, create, setStatus, setRole };
