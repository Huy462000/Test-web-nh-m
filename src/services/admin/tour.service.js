// Nghiệp vụ quản lý tour ở trang quản trị (F20): danh sách, xem, thêm, sửa, ẩn/hiện, xóa, lịch trình, ảnh.
// - Cấp độ tour do server tự tính theo BR-05 (không nhận cấp độ từ trình duyệt).
// - Tour đã có đơn thì không xóa được, chỉ ẩn.
// Không đọc req/res; SQL nằm trong src/models/.
const { pool } = require('../../config/db');
const tourModel = require('../../models/tour.model');
const departureModel = require('../../models/departure.model');
const itineraryModel = require('../../models/itinerary.model');
const tourImageModel = require('../../models/tourImage.model');
const { levelOf } = require('../../utils/level');
const { toSlug } = require('../../utils/slug');
const { removeUploadedFile } = require('../../utils/uploads');

// Giá trị hợp lệ (khớp ENUM trong docs/DATABASE.md)
const MIEN = ['bac', 'trung', 'nam'];
const LOAI_HINH = ['trekking', 'hiking', 'camping'];
const CAP_DO = ['de', 'trung_binh', 'kho'];
const TRANG_THAI = ['hien', 'an'];
// Thời lượng được chọn → số ngày (dùng để kiểm tra số ngày lịch trình)
const THOI_LUONG = { '1N': 1, '2N1Đ': 2, '2N2Đ': 2, '3N2Đ': 3 };

const MIN_PRICE = 1000;
const MAX_PRICE = 100000000; // 100 triệu – chặn gõ nhầm thừa số 0
const PER_PAGE = 15;
const MAX_GALLERY = 20;      // tối đa 20 ảnh thư viện mỗi tour

// Tạo lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form)
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Số nguyên trong khoảng [min, max]; nhận số hoặc chuỗi chữ số; sai → null
function toIntInRange(value, min, max) {
  const n = typeof value === 'number' ? value : (typeof value === 'string' && /^\d{1,10}$/.test(value.trim()) ? Number(value) : NaN);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// Số thập phân tối đa 1 chữ số sau dấu phẩy (km), trong khoảng [min, max]; sai → null
function toKm(value) {
  const s = typeof value === 'number' ? String(value) : clean(value).replace(',', '.');
  if (!/^\d{1,3}(\.\d)?$/.test(s)) return null;
  const n = Number(s);
  return n >= 0.1 && n <= 999.9 ? n : null;
}

// Ô "mỗi dòng 1 ý": bỏ dòng trống, gộp lại bằng \n. Trả null nếu trống.
function normalizeLines(value) {
  const lines = clean(value).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  return lines.length ? lines.join('\n') : null;
}

// Mã id trên URL → số nguyên dương; sai → lỗi 404 (coi như không có tour)
function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy tour');
  return id;
}

/* ================= Kiểm tra dữ liệu (hàm thuần – có test) ================= */

/**
 * Kiểm tra lịch trình theo ngày. `soNgay` là số ngày của tour.
 * @returns {{days: {tieu_de:string, noi_dung:string}[], error: string|null}}
 */
function validateItinerary(list, soNgay) {
  if (!Array.isArray(list)) return { days: [], error: 'Vui lòng nhập lịch trình từng ngày' };
  if (soNgay && list.length !== soNgay) {
    return { days: [], error: `Tour ${soNgay} ngày thì lịch trình phải có đúng ${soNgay} ngày` };
  }
  const days = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i] || {};
    const tieuDe = clean(item.tieu_de);
    const noiDung = clean(item.noi_dung);
    if (tieuDe.length < 3 || tieuDe.length > 150) {
      return { days: [], error: `Ngày ${i + 1}: tiêu đề cần từ 3 đến 150 ký tự` };
    }
    if (noiDung.length < 10 || noiDung.length > 3000) {
      return { days: [], error: `Ngày ${i + 1}: nội dung cần từ 10 đến 3.000 ký tự` };
    }
    days.push({ tieu_de: tieuDe, noi_dung: noiDung });
  }
  return { days, error: null };
}

/**
 * Kiểm tra dữ liệu form tour. Sai → lỗi 400 kèm `errors` theo từng ô.
 * Cấp độ tính lại theo BR-05, bỏ qua `cap_do` trình duyệt gửi lên.
 * @returns {{tour: object, lichTrinh: object[]}}
 */
function validateTourInput(body = {}) {
  const errors = {};
  const t = {};

  t.ten_tour = clean(body.ten_tour);
  if (t.ten_tour.length < 3 || t.ten_tour.length > 150) errors.ten_tour = 'Tên tour cần từ 3 đến 150 ký tự';

  t.tinh = clean(body.tinh);
  if (t.tinh.length < 2 || t.tinh.length > 60) errors.tinh = 'Tỉnh/thành cần từ 2 đến 60 ký tự';

  t.mien = body.mien;
  if (!MIEN.includes(t.mien)) errors.mien = 'Vui lòng chọn miền';

  t.loai_hinh = body.loai_hinh;
  if (!LOAI_HINH.includes(t.loai_hinh)) errors.loai_hinh = 'Vui lòng chọn loại hình';

  t.thoi_luong = body.thoi_luong;
  if (!Object.prototype.hasOwnProperty.call(THOI_LUONG, t.thoi_luong)) errors.thoi_luong = 'Vui lòng chọn thời lượng';
  t.so_ngay = THOI_LUONG[t.thoi_luong] || null;

  t.quang_duong_km = toKm(body.quang_duong_km);
  if (t.quang_duong_km === null) errors.quang_duong_km = 'Quãng đường từ 0,1 đến 999,9 km (tối đa 1 chữ số thập phân)';

  t.do_cao_tich_luy_m = toIntInRange(body.do_cao_tich_luy_m, 0, 20000);
  if (t.do_cao_tich_luy_m === null) errors.do_cao_tich_luy_m = 'Độ cao tích lũy là số nguyên từ 0 đến 20.000 m';

  t.dinh_cao_nhat_m = toIntInRange(body.dinh_cao_nhat_m, 0, 9000);
  if (t.dinh_cao_nhat_m === null) errors.dinh_cao_nhat_m = 'Đỉnh cao nhất là số nguyên từ 0 đến 9.000 m';

  t.gia_tron_goi = toIntInRange(body.gia_tron_goi, MIN_PRICE, MAX_PRICE);
  if (t.gia_tron_goi === null) errors.gia_tron_goi = 'Giá trọn gói từ 1.000đ đến 100.000.000đ';

  t.gia_tu_tuc = toIntInRange(body.gia_tu_tuc, MIN_PRICE, MAX_PRICE);
  if (t.gia_tu_tuc === null) errors.gia_tu_tuc = 'Giá tự túc từ 1.000đ đến 100.000.000đ';

  t.mo_ta_ngan = clean(body.mo_ta_ngan);
  if (t.mo_ta_ngan.length < 10 || t.mo_ta_ngan.length > 255) errors.mo_ta_ngan = 'Mô tả ngắn cần từ 10 đến 255 ký tự';

  t.mo_ta = clean(body.mo_ta);
  if (t.mo_ta.length < 20 || t.mo_ta.length > 5000) errors.mo_ta = 'Mô tả cần từ 20 đến 5.000 ký tự';

  // Các ô "mỗi dòng 1 ý" – không bắt buộc, tối đa 3.000 ký tự
  for (const field of ['diem_noi_bat', 'bao_gom', 'khong_bao_gom', 'chuan_bi']) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== 'string') {
      errors[field] = 'Dữ liệu không hợp lệ';
      continue;
    }
    t[field] = normalizeLines(body[field]);
    if (t[field] && t[field].length > 3000) errors[field] = 'Tối đa 3.000 ký tự';
  }

  t.noi_bat = body.noi_bat === true || body.noi_bat === 1 || body.noi_bat === '1' ? 1 : 0;

  // BR-05: cấp độ tự tính, không cho nhập tay
  if (t.quang_duong_km !== null && t.do_cao_tich_luy_m !== null) {
    t.cap_do = levelOf(t.quang_duong_km, t.do_cao_tich_luy_m);
  }

  // Lịch trình gửi kèm cùng form: số ngày phải khớp thời lượng
  const it = validateItinerary(body.lich_trinh, t.so_ngay);
  if (it.error) errors.lich_trinh = it.error;

  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại các ô được đánh dấu', errors);
  return { tour: t, lichTrinh: it.days };
}

/** Kiểm tra bộ lọc danh sách quản trị. Sai → 400. */
function parseAdminListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const pick = (value, allowed) => {
    if (value === undefined || value === '') return null;
    if (!allowed.includes(value)) throw bad();
    return value;
  };
  if (query.q !== undefined && typeof query.q !== 'string') throw bad();
  const q = clean(query.q).slice(0, 100);
  let page = 1;
  if (query.page !== undefined && query.page !== '') {
    page = toIntInRange(query.page, 1, 10000);
    if (!page) throw bad();
  }
  return {
    q,
    trangThai: pick(query.trang_thai, TRANG_THAI),
    mien: pick(query.mien, MIEN),
    capDo: pick(query.cap_do, CAP_DO),
    page,
    limit: PER_PAGE,
    offset: (page - 1) * PER_PAGE,
  };
}

/* ================= Đọc ================= */

async function listTours(query) {
  const f = parseAdminListQuery(query);
  const [items, total] = await Promise.all([tourModel.findAdminList(f), tourModel.countAdminList(f)]);
  return { items, page: f.page, total_pages: Math.max(1, Math.ceil(total / f.limit)), total };
}

/** Chi tiết 1 tour (mọi trạng thái) để điền form sửa. */
async function getTour(idParam) {
  const id = parseId(idParam);
  const tour = await tourModel.findById(id);
  if (!tour) throw appError(404, 'Không tìm thấy tour');
  const [lichTrinh, anh, soDon] = await Promise.all([
    itineraryModel.findByTourId(id),
    tourImageModel.findByTourIdWithId(id),
    tourModel.countOrders(id),
  ]);
  return {
    ...tour,
    quang_duong_km: Number(tour.quang_duong_km),
    lich_trinh: lichTrinh,
    anh,
    so_don: soDon,
  };
}

/** Danh sách ngắn mọi tour cho ô chọn ở trang đợt khởi hành. */
async function listTourOptions() {
  return tourModel.findAllOptions();
}

/* ================= Ghi ================= */

// Chạy fn(conn) trong 1 transaction
async function inTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

// Slug chưa có trong CSDL: "lao-than", trùng thì "lao-than-2", "lao-than-3"…
async function uniqueSlug(name, conn) {
  const base = toSlug(name) || 'tour';
  for (let i = 1; i <= 50; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await tourModel.slugExists(slug, conn))) return slug;
  }
  throw appError(409, 'Tên tour bị trùng quá nhiều, vui lòng đặt tên khác');
}

/** Thêm tour mới + lịch trình. body.trang_thai: 'hien' (mặc định) hoặc 'an'. */
async function createTour(body = {}) {
  const { tour, lichTrinh } = validateTourInput(body);
  const trangThai = body.trang_thai === 'an' ? 'an' : 'hien';
  const id = await inTransaction(async (conn) => {
    const slug = await uniqueSlug(tour.ten_tour, conn);
    const newId = await tourModel.insert({ ...tour, slug, trang_thai: trangThai }, conn);
    await itineraryModel.replaceForTour(newId, lichTrinh, conn);
    return newId;
  });
  return getTour(id);
}

/** Sửa tour + lịch trình. Slug giữ nguyên để link cũ không bị hỏng. */
async function updateTour(idParam, body = {}) {
  const id = parseId(idParam);
  const { tour, lichTrinh } = validateTourInput(body);
  await inTransaction(async (conn) => {
    if (!(await tourModel.lockById(id, conn))) throw appError(404, 'Không tìm thấy tour');
    const current = await tourModel.findById(id, conn);
    // Đổi thời lượng khi đã có đợt khởi hành thì ngày về của các đợt sẽ sai → không cho đổi
    if (Number(current.so_ngay) !== tour.so_ngay) {
      if ((await departureModel.countByTour(id, conn)) > 0) {
        throw appError(409, 'Tour đã có đợt khởi hành nên không đổi được số ngày', {
          thoi_luong: 'Tour đã có đợt khởi hành nên không đổi được số ngày',
        });
      }
    }
    await tourModel.update(id, tour, conn);
    await itineraryModel.replaceForTour(id, lichTrinh, conn);
  });
  return getTour(id);
}

/** Ẩn / hiện tour. Tour ẩn không xuất hiện ở trang khách và không đặt được. */
async function setTourStatus(idParam, body = {}) {
  const id = parseId(idParam);
  if (!TRANG_THAI.includes(body.trang_thai)) throw appError(400, 'Trạng thái không hợp lệ');
  const tour = await tourModel.findById(id);
  if (!tour) throw appError(404, 'Không tìm thấy tour');
  await tourModel.setStatus(id, body.trang_thai);
  return { id, trang_thai: body.trang_thai };
}

/** Xóa cứng tour chưa có đơn nào và chưa có yêu cầu tư vấn trỏ tới (F20). */
async function deleteTour(idParam) {
  const id = parseId(idParam);
  const files = await inTransaction(async (conn) => {
    if (!(await tourModel.lockById(id, conn))) throw appError(404, 'Không tìm thấy tour');
    if ((await tourModel.countOrders(id, conn)) > 0) {
      throw appError(409, 'Tour đã có đơn đặt nên không xóa được, chỉ có thể ẩn');
    }
    if ((await tourModel.countConsultations(id, conn)) > 0) {
      throw appError(409, 'Tour có yêu cầu tư vấn của khách nên không xóa được, chỉ có thể ẩn');
    }
    const tour = await tourModel.findById(id, conn);
    const images = await tourImageModel.findByTourIdWithId(id, conn);
    await tourModel.remove(id, conn);
    return [tour.anh_dai_dien, ...images.map((i) => i.duong_dan)];
  });
  // Xóa file ảnh sau khi CSDL đã xóa xong (chỉ xóa ảnh trong /uploads/)
  files.forEach(removeUploadedFile);
  return { id };
}

/**
 * Lưu ảnh vừa tải lên (middleware upload đã kiểm tra loại + dung lượng).
 * loai = 'dai_dien': thay ảnh đại diện (xóa file ảnh đại diện cũ nếu là ảnh tải lên);
 * loai = 'thu_vien': thêm vào thư viện ảnh.
 */
async function addImage(idParam, loai, publicPath) {
  try {
    const id = parseId(idParam);
    if (!['dai_dien', 'thu_vien'].includes(loai)) throw appError(400, 'Loại ảnh không hợp lệ');
    const tour = await tourModel.findById(id);
    if (!tour) throw appError(404, 'Không tìm thấy tour');

    if (loai === 'dai_dien') {
      await tourModel.setCover(id, publicPath);
      // Ảnh đại diện cũ chỉ bị xóa khi không còn nằm trong thư viện
      const gallery = await tourImageModel.findByTourIdWithId(id);
      if (!gallery.some((g) => g.duong_dan === tour.anh_dai_dien)) removeUploadedFile(tour.anh_dai_dien);
      return { loai, duong_dan: publicPath };
    }

    if ((await tourImageModel.countByTourId(id)) >= MAX_GALLERY) {
      throw appError(409, `Mỗi tour tối đa ${MAX_GALLERY} ảnh thư viện`);
    }
    const imageId = await tourImageModel.add(id, publicPath);
    return { loai, id: imageId, duong_dan: publicPath };
  } catch (err) {
    removeUploadedFile(publicPath); // lỗi thì không để file mồ côi
    throw err;
  }
}

/** Xóa 1 ảnh thư viện của tour. */
async function removeImage(idParam, imageIdParam) {
  const id = parseId(idParam);
  const imageId = toIntInRange(imageIdParam, 1, 4294967295);
  const image = imageId ? await tourImageModel.findById(imageId) : null;
  if (!image || Number(image.tour_id) !== id) throw appError(404, 'Không tìm thấy ảnh');
  await tourImageModel.remove(imageId);
  // File đang làm ảnh đại diện thì giữ lại
  const tour = await tourModel.findById(id);
  if (tour.anh_dai_dien !== image.duong_dan) removeUploadedFile(image.duong_dan);
  return { id: imageId };
}

module.exports = {
  // hàm thuần (test)
  validateTourInput, validateItinerary, parseAdminListQuery, THOI_LUONG,
  // nghiệp vụ
  listTours, getTour, listTourOptions, createTour, updateTour, setTourStatus, deleteTour, addImage, removeImage,
};
