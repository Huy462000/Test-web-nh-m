// Nghiệp vụ tiếp nhận yêu cầu tư vấn ở trang quản trị (F31) – Quản trị và Điều hành.
// Trạng thái: moi (Mới) → dang_xu_ly (Đang xử lý) → da_xu_ly (Đã xong); đổi qua lại tự do
// (ví dụ mở lại yêu cầu khi khách gọi thêm). Ghi chú nội bộ khách không thấy.
// Không đọc req/res; SQL nằm trong src/models/.
const consultationModel = require('../../models/consultation.model');
const {
  appError, toIntInRange, has, parsePage, parseDateRange, parseSearch, pageResult,
} = require('./helpers');

const PER_PAGE = 20;
const STATUSES = ['moi', 'dang_xu_ly', 'da_xu_ly'];
const NOTE_MAX = 1000;

/** Bộ lọc: trạng thái, khoảng ngày dự kiến đi (tu_ngay/den_ngay), từ khóa, trang. */
function parseListQuery(query = {}) {
  const f = { trangThai: null };
  if (has(query.trang_thai)) {
    if (!STATUSES.includes(query.trang_thai)) throw appError(400, 'Bộ lọc không hợp lệ');
    f.trangThai = query.trang_thai;
  }
  return Object.assign(f, parseDateRange(query), { q: parseSearch(query.q) }, parsePage(query.page, PER_PAGE));
}

/**
 * Kiểm tra dữ liệu cập nhật. Ghi chú không gửi → giữ ghi chú cũ; gửi chuỗi rỗng → xóa ghi chú.
 * @returns {{trangThai:string, ghiChuNoiBo:string|null}}
 */
function validateUpdate(body = {}, current) {
  const errors = {};
  if (!STATUSES.includes(body && body.trang_thai)) errors.trang_thai = 'Trạng thái không hợp lệ';

  let ghiChu = current ? current.ghi_chu_noi_bo : null;
  if (body && body.ghi_chu_noi_bo !== undefined && body.ghi_chu_noi_bo !== null) {
    if (typeof body.ghi_chu_noi_bo !== 'string') errors.ghi_chu_noi_bo = 'Ghi chú không hợp lệ';
    else {
      // Giữ xuống dòng trong ghi chú, chỉ bỏ khoảng trắng đầu/cuối
      const text = body.ghi_chu_noi_bo.replace(/\r\n/g, '\n').trim();
      if (text.length > NOTE_MAX) errors.ghi_chu_noi_bo = `Ghi chú tối đa ${NOTE_MAX} ký tự`;
      ghiChu = text || null;
    }
  }
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại các ô được đánh dấu', errors);
  return { trangThai: body.trang_thai, ghiChuNoiBo: ghiChu };
}

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy yêu cầu tư vấn');
  return id;
}

async function listConsultations(query) {
  const f = parseListQuery(query);
  const [items, total, soMoi] = await Promise.all([
    consultationModel.findAdminList(f), consultationModel.countAdminList(f), consultationModel.countNew(),
  ]);
  return { ...pageResult(items, total, f), so_moi: soMoi };
}

/** Đổi trạng thái + ghi chú nội bộ, ghi lại nhân viên cập nhật (nguoi_xu_ly_id). */
async function updateConsultation(idParam, body, actorId) {
  const id = parseId(idParam);
  const current = await consultationModel.findAdminById(id);
  if (!current) throw appError(404, 'Không tìm thấy yêu cầu tư vấn');
  const data = validateUpdate(body, current);
  await consultationModel.updateByStaff(id, { ...data, nguoiXuLyId: actorId });
  return consultationModel.findAdminById(id);
}

module.exports = { parseListQuery, validateUpdate, listConsultations, updateConsultation, STATUSES };
