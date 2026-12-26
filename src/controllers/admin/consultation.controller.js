// API tiếp nhận yêu cầu tư vấn (F31) – /api/admin/consultations/...
const consultationService = require('../../services/admin/consultation.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/consultations?trang_thai=&tu_ngay=&den_ngay=&q=&page=  (ngày = ngày dự kiến đi)
const list = wrap(async (req, res) => sendOk(res, await consultationService.listConsultations(req.query)));

// PATCH /api/admin/consultations/:id  { trang_thai: 'moi'|'dang_xu_ly'|'da_xu_ly', ghi_chu_noi_bo }
const update = wrap(async (req, res) => sendOk(
  res, await consultationService.updateConsultation(req.params.id, req.body, req.session.user.id)
));

module.exports = { list, update };
