// Nghiệp vụ yêu cầu tư vấn (F07): kiểm tra dữ liệu form, đổi slug tour → tour_id, lưu vào bảng tu_van.
// Không đọc req/res; SQL nằm trong src/models/.
const consultationModel = require('../models/consultation.model');
const tourModel = require('../models/tour.model');
const { isEmail, isPhone } = require('../utils/validators');

const MAX_PEOPLE = 200;       // số người dự kiến tối đa (đoàn doanh nghiệp vẫn đủ)
const MIN_CONTENT = 10;       // nội dung tối thiểu 10 ký tự
const MAX_CONTENT = 2000;     // nội dung tối đa 2.000 ký tự

// Tạo lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form)
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/** Ngày hôm nay theo giờ máy chủ, dạng YYYY-MM-DD (máy chủ chạy giờ Việt Nam). */
function todayString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Chuỗi YYYY-MM-DD có phải ngày có thật không (ví dụ 2026-02-30 là sai). */
function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/**
 * Kiểm tra dữ liệu form tư vấn.
 * @returns {{data:object, errors:object}}
 */
function validateConsultation(body = {}) {
  const data = {
    ho_ten: clean(body.ho_ten).replace(/\s+/g, ' '),
    so_dien_thoai: clean(body.so_dien_thoai).replace(/[\s.]/g, ''),
    email: clean(body.email).toLowerCase() || null,
    tour_slug: clean(body.tour_slug) || null,
    ngay_du_kien: clean(body.ngay_du_kien) || null,
    so_nguoi_du_kien: Number(body.so_nguoi_du_kien),
    noi_dung: clean(body.noi_dung),
  };
  const errors = {};
  if (data.ho_ten.length < 2 || data.ho_ten.length > 100) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
  if (!isPhone(data.so_dien_thoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
  if (data.email && !isEmail(data.email)) errors.email = 'Email không hợp lệ';
  if (data.ngay_du_kien) {
    if (!isRealDate(data.ngay_du_kien)) errors.ngay_du_kien = 'Ngày dự kiến không hợp lệ';
    else if (data.ngay_du_kien < todayString()) errors.ngay_du_kien = 'Ngày dự kiến phải từ hôm nay trở đi';
  }
  if (!Number.isInteger(data.so_nguoi_du_kien) || data.so_nguoi_du_kien < 1 || data.so_nguoi_du_kien > MAX_PEOPLE) {
    errors.so_nguoi_du_kien = `Số người cần từ 1 đến ${MAX_PEOPLE}`;
  }
  if (data.noi_dung.length < MIN_CONTENT || data.noi_dung.length > MAX_CONTENT) {
    errors.noi_dung = `Nội dung cần từ ${MIN_CONTENT} đến ${MAX_CONTENT.toLocaleString('vi-VN')} ký tự`;
  }
  return { data, errors };
}

/** Danh sách tour đang hiện để khách chọn "Tour quan tâm" (chỉ slug và tên). */
async function listTourOptions() {
  const rows = await tourModel.findVisibleOptions();
  return rows.map((t) => ({ slug: t.slug, ten_tour: t.ten_tour }));
}

/** Lưu yêu cầu tư vấn. Trả về id vừa tạo. */
async function createConsultation(body) {
  const { data, errors } = validateConsultation(body);

  // Tour quan tâm (tùy chọn): phải là tour đang hiện
  let tourId = null;
  if (data.tour_slug && !errors.tour_slug) {
    const tour = await tourModel.findBySlug(data.tour_slug);
    if (!tour) errors.tour_slug = 'Tour không hợp lệ, vui lòng chọn lại';
    else tourId = tour.id;
  }
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  return consultationModel.create({
    ho_ten: data.ho_ten,
    so_dien_thoai: data.so_dien_thoai,
    email: data.email,
    tour_id: tourId,
    so_nguoi_du_kien: data.so_nguoi_du_kien,
    ngay_du_kien: data.ngay_du_kien,
    noi_dung: data.noi_dung,
  });
}

module.exports = { listTourOptions, createConsultation, validateConsultation };
