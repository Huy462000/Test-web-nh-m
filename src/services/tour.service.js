// Nghiệp vụ xem tour: tìm kiếm, lọc, phân trang, chi tiết tour + số chỗ trống (F01, F02, F03),
// kèm điểm đánh giá trung bình + số đánh giá đang hiện (F15, BR-11).
// Không đọc req/res; SQL nằm trong src/models/.
const tourModel = require('../models/tour.model');
const departureModel = require('../models/departure.model');
const itineraryModel = require('../models/itinerary.model');
const tourImageModel = require('../models/tourImage.model');
const reviewService = require('./review.service');

// Giá trị hợp lệ (khớp ENUM trong docs/DATABASE.md) kèm nhãn tiếng Việt cho bộ lọc
const LOAI_HINH = { trekking: 'Trekking', hiking: 'Hiking', camping: 'Cắm trại' };
const MIEN = { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam' };
const CAP_DO = { de: 'Dễ', trung_binh: 'Trung bình', kho: 'Khó' };
const SAP_XEP = ['noi_bat', 'gia_tang', 'gia_giam', 'ngay_gan'];

const DEFAULT_PER_PAGE = 9;
const MAX_PER_PAGE = 24;
const MAX_PRICE = 1000000000; // 1 tỷ – chặn số quá lớn

// Lỗi do người dùng gửi bộ lọc sai → controller trả 400
function filterError() {
  const err = new Error('Bộ lọc không hợp lệ');
  err.status = 400;
  return err;
}

// "a,b,,c" → ['a','b','c'] (bỏ trùng, bỏ rỗng)
function splitList(value) {
  if (value === undefined || value === null || value === '') return [];
  if (typeof value !== 'string') throw filterError(); // ?cap_do=a&cap_do=b hoặc kiểu lạ
  return [...new Set(value.split(',').map((s) => s.trim()).filter(Boolean))];
}

// Danh sách chỉ được chứa giá trị nằm trong `allowed`
function parseEnumList(value, allowed) {
  const list = splitList(value);
  if (list.some((v) => !Object.prototype.hasOwnProperty.call(allowed, v))) throw filterError();
  return list;
}

// Số nguyên không âm trong khoảng [min, max]; không có → null
function parseIntInRange(value, min, max) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw filterError();
  const n = Number(value);
  if (n < min || n > max) throw filterError();
  return n;
}

// Ngày dạng YYYY-MM-DD và là ngày có thật; không có → null
function parseDate(value) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw filterError();
  const d = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw filterError();
  return value;
}

// Số trang: sai hoặc nhỏ hơn 1 thì về 1 (không báo lỗi cho tiện)
function parsePage(value) {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 10000) : 1;
}

/**
 * Kiểm tra và chuẩn hóa tham số lọc của GET /api/tours.
 * Giá trị sai → ném lỗi status 400. Trả về object dùng cho tour.model.
 */
function parseListFilters(query = {}) {
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  if (query.q !== undefined && typeof query.q !== 'string') throw filterError();
  if (q.length > 100) throw filterError();

  const tinh = typeof query.tinh === 'string' ? query.tinh.trim() : '';
  if (query.tinh !== undefined && typeof query.tinh !== 'string') throw filterError();
  if (tinh.length > 60) throw filterError();

  const soNgay = splitList(query.so_ngay).map((v) => {
    if (!/^\d{1,2}$/.test(v) || Number(v) < 1) throw filterError();
    return Number(v);
  });

  const giaMin = parseIntInRange(query.gia_min, 0, MAX_PRICE);
  const giaMax = parseIntInRange(query.gia_max, 0, MAX_PRICE);
  if (giaMin !== null && giaMax !== null && giaMin > giaMax) throw filterError();

  const tuNgay = parseDate(query.tu_ngay);
  const denNgay = parseDate(query.den_ngay);
  if (tuNgay && denNgay && tuNgay > denNgay) throw filterError();

  const sapXep = query.sap_xep === undefined || query.sap_xep === '' ? 'noi_bat' : query.sap_xep;
  if (!SAP_XEP.includes(sapXep)) throw filterError();

  let noiBat = false;
  if (query.noi_bat !== undefined && query.noi_bat !== '') {
    if (query.noi_bat !== '1' && query.noi_bat !== '0') throw filterError();
    noiBat = query.noi_bat === '1';
  }

  const page = parsePage(query.trang);
  let perPage = Number.parseInt(query.moi_trang, 10);
  if (!Number.isInteger(perPage) || perPage < 1) perPage = DEFAULT_PER_PAGE;
  perPage = Math.min(perPage, MAX_PER_PAGE);

  return {
    q,
    loaiHinh: parseEnumList(query.loai_hinh, LOAI_HINH),
    mien: parseEnumList(query.mien, MIEN),
    capDo: parseEnumList(query.cap_do, CAP_DO),
    soNgay,
    tinh,
    giaMin,
    giaMax,
    tuNgay,
    denNgay,
    noiBat,
    sapXep,
    page,
    limit: perPage,
    offset: (page - 1) * perPage,
  };
}

// Ngày hôm nay theo giờ Việt Nam, dạng 'YYYY-MM-DD'
function todayVN() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

/**
 * Đợt có đặt được không (BR-01): phải đang mở bán, ngày đi sau hôm nay và còn chỗ.
 * Đợt đóng / hoãn / hủy (F26) hoặc hết chỗ (F02) → không đặt được.
 */
function isBookable(departure, today = todayVN()) {
  return departure.trang_thai === 'mo_ban'
    && departure.ngay_di > today
    && Number(departure.so_cho_trong) > 0;
}

// Cột TEXT "mỗi dòng 1 ý" → mảng các dòng (bỏ dòng trống)
function splitLines(text) {
  if (!text) return [];
  return String(text).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

// Ép các cột số (DECIMAL/SUM mysql2 trả về chuỗi) sang số
function toCard(row, nearest, rating) {
  return {
    slug: row.slug,
    ten_tour: row.ten_tour,
    tinh: row.tinh,
    mien: row.mien,
    loai_hinh: row.loai_hinh,
    cap_do: row.cap_do,
    thoi_luong: row.thoi_luong,
    so_ngay: Number(row.so_ngay),
    quang_duong_km: Number(row.quang_duong_km),
    do_cao_tich_luy_m: Number(row.do_cao_tich_luy_m),
    mo_ta_ngan: row.mo_ta_ngan,
    anh_dai_dien: row.anh_dai_dien,
    noi_bat: Number(row.noi_bat),
    gia_tu: Number(row.gia_tu),
    dot_gan_nhat: nearest ? { ngay_di: nearest.ngay_di, so_cho_trong: nearest.so_cho_trong } : null,
    // Chưa có đánh giá → diem_tb null, so_danh_gia 0 (trang không hiện số giả)
    diem_tb: rating ? rating.diem_tb : null,
    so_danh_gia: rating ? rating.so_danh_gia : 0,
  };
}

/** GET /api/tours – danh sách tour đang hiện theo bộ lọc. */
async function listTours(query) {
  const filters = parseListFilters(query);
  const [rows, tong] = await Promise.all([
    tourModel.findVisible(filters),
    tourModel.countVisible(filters),
  ]);

  // Lấy các đợt sắp tới của những tour trong trang này (1 câu SQL) để tìm đợt gần nhất còn chỗ
  const ids = rows.map((r) => r.id);
  const [departures, ratings] = await Promise.all([
    departureModel.findUpcomingWithSeats(ids),
    reviewService.ratingsForTours(ids),
  ]);
  const today = todayVN();
  const nearestByTour = new Map();
  for (const dep of departures) {
    if (!nearestByTour.has(dep.tour_id) && isBookable(dep, today)) nearestByTour.set(dep.tour_id, dep);
  }

  return {
    tours: rows.map((r) => toCard(r, nearestByTour.get(r.id), ratings.get(r.id))),
    tong,
    trang: filters.page,
    moi_trang: filters.limit,
    so_trang: Math.ceil(tong / filters.limit),
  };
}

/** GET /api/tours/:slug – chi tiết tour; không có hoặc đang ẩn → null. */
async function getTourDetail(slug) {
  // Slug chỉ gồm chữ thường không dấu, số, gạch ngang
  if (typeof slug !== 'string' || slug.length > 160 || !/^[a-z0-9-]+$/.test(slug)) return null;

  const tour = await tourModel.findBySlug(slug);
  if (!tour) return null;

  const [lichTrinh, anh, departures, ratings] = await Promise.all([
    itineraryModel.findByTourId(tour.id),
    tourImageModel.findByTourId(tour.id),
    departureModel.findUpcomingWithSeats([tour.id]),
    reviewService.ratingsForTours([tour.id]),
  ]);
  const rating = ratings.get(tour.id);
  const today = todayVN();

  return {
    slug: tour.slug,
    ten_tour: tour.ten_tour,
    tinh: tour.tinh,
    mien: tour.mien,
    loai_hinh: tour.loai_hinh,
    cap_do: tour.cap_do,
    thoi_luong: tour.thoi_luong,
    so_ngay: Number(tour.so_ngay),
    quang_duong_km: Number(tour.quang_duong_km),
    do_cao_tich_luy_m: Number(tour.do_cao_tich_luy_m),
    dinh_cao_nhat_m: Number(tour.dinh_cao_nhat_m),
    gia_tron_goi: Number(tour.gia_tron_goi),
    gia_tu_tuc: Number(tour.gia_tu_tuc),
    mo_ta_ngan: tour.mo_ta_ngan,
    mo_ta: tour.mo_ta,
    diem_noi_bat: splitLines(tour.diem_noi_bat),
    bao_gom: splitLines(tour.bao_gom),
    khong_bao_gom: splitLines(tour.khong_bao_gom),
    chuan_bi: splitLines(tour.chuan_bi),
    anh_dai_dien: tour.anh_dai_dien,
    diem_tb: rating ? rating.diem_tb : null,
    so_danh_gia: rating ? rating.so_danh_gia : 0,
    lich_trinh: lichTrinh,
    anh,
    lich_khoi_hanh: departures.map((d) => ({
      id: d.id,
      ngay_di: d.ngay_di,
      ngay_ve: d.ngay_ve,
      so_cho: Number(d.so_cho),
      so_cho_trong: d.so_cho_trong,
      gia_tron_goi: Number(d.gia_tron_goi),
      gia_tu_tuc: Number(d.gia_tu_tuc),
      trang_thai: d.trang_thai,
      dat_duoc: isBookable(d, today),
    })),
  };
}

// Đếm số tour theo một cột, trả về [{ gia_tri, nhan, so_tour }] theo thứ tự của `labels`
function countBy(rows, column, labels) {
  return Object.keys(labels).map((key) => ({
    gia_tri: key,
    nhan: labels[key],
    so_tour: rows.filter((r) => r[column] === key).length,
  }));
}

/** GET /api/filters – các lựa chọn cho bộ lọc, chỉ tính tour đang hiện. */
async function getFilterOptions() {
  const rows = await tourModel.findFilterFields();

  // Tỉnh: mỗi tỉnh 1 dòng, sắp theo miền rồi theo tên
  const mienOrder = Object.keys(MIEN);
  const tinhMap = new Map();
  for (const r of rows) {
    const item = tinhMap.get(r.tinh) || { gia_tri: r.tinh, nhan: r.tinh, mien: r.mien, so_tour: 0 };
    item.so_tour += 1;
    tinhMap.set(r.tinh, item);
  }
  const tinh = [...tinhMap.values()].sort((a, b) =>
    mienOrder.indexOf(a.mien) - mienOrder.indexOf(b.mien) || a.nhan.localeCompare(b.nhan, 'vi'));

  // Thời lượng: theo số ngày, nhãn lấy từ cột thoi_luong (1N, 2N1Đ…)
  const ngayMap = new Map();
  for (const r of rows) {
    const key = Number(r.so_ngay);
    const item = ngayMap.get(key) || { gia_tri: key, nhan: r.thoi_luong, so_tour: 0 };
    item.so_tour += 1;
    ngayMap.set(key, item);
  }
  const soNgay = [...ngayMap.values()].sort((a, b) => a.gia_tri - b.gia_tri);

  return {
    loai_hinh: countBy(rows, 'loai_hinh', LOAI_HINH),
    mien: countBy(rows, 'mien', MIEN),
    cap_do: countBy(rows, 'cap_do', CAP_DO),
    tinh,
    so_ngay: soNgay,
  };
}

module.exports = {
  listTours,
  getTourDetail,
  getFilterOptions,
  // xuất thêm để viết test (tests/tour.service.test.js)
  parseListFilters,
  isBookable,
  splitLines,
  todayVN,
};
