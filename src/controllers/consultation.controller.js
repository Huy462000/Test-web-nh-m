// API tư vấn (F07) – ai cũng gửi được, không bắt buộc đăng nhập:
//   GET  /api/consultations/tours – danh sách tour cho ô "Tour quan tâm"
//   POST /api/consultations       – gửi yêu cầu tư vấn
const consultationService = require('../services/consultation.service');
const { recordConsultation } = require('../middlewares/limitConsultation');
const { sendOk, sendError } = require('../utils/response');

const MSG_SUCCESS = 'Đã nhận yêu cầu, đội ngũ sẽ liên hệ trong 24 giờ';

// GET /api/consultations/tours
async function listTourOptions(req, res) {
  return sendOk(res, await consultationService.listTourOptions());
}

// POST /api/consultations { ho_ten, so_dien_thoai, email, tour_slug, ngay_du_kien, so_nguoi_du_kien, noi_dung, website }
async function createConsultation(req, res) {
  const body = req.body || {};

  // Ô ẩn (honeypot) "website": người thật không thấy nên để trống; bot tự điền.
  // Có chữ → trả thành công giống thật nhưng KHÔNG lưu, để bot không biết bị chặn.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return sendOk(res, { message: MSG_SUCCESS }, 201);
  }

  try {
    await consultationService.createConsultation(body);
  } catch (err) {
    if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
    throw err; // lỗi CSDL… → errorHandler trả 500
  }
  recordConsultation(req); // chỉ tính lần gửi thành công vào giới hạn chống spam
  return sendOk(res, { message: MSG_SUCCESS }, 201);
}

module.exports = { listTourOptions, createConsultation };
