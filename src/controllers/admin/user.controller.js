// API quản lý người dùng (F17, F24) – /api/admin/users/... (chỉ quan_tri – route đã chặn)
const userService = require('../../services/admin/user.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/users?q=&vai_tro=&trang_thai=&page=
const list = wrap(async (req, res) => sendOk(res, await userService.listUsers(req.query, req.session.user.id)));

// PATCH /api/admin/users/:id/status  { trang_thai: 'hoat_dong' | 'khoa' }
const setStatus = wrap(async (req, res) => sendOk(
  res, await userService.setUserStatus(req.params.id, req.body, req.session.user.id)
));

// PATCH /api/admin/users/:id/role  { vai_tro: 'khach' | 'dieu_hanh' | 'quan_tri' }
const setRole = wrap(async (req, res) => sendOk(
  res, await userService.setUserRole(req.params.id, req.body, req.session.user.id)
));

module.exports = { list, setStatus, setRole };
