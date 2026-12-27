// Nghiệp vụ quản lý đợt khởi hành ở trang quản trị (F22 – Quản trị, F26 – Điều hành).
// Phân quyền (nhóm chốt 2026-12-26):
//   - quan_tri: tạo đợt, sửa ngày, giá, số chỗ, số khách tối thiểu, đổi trạng thái.
//   - dieu_hanh: chỉ sửa số chỗ, số khách tối thiểu và đổi trạng thái (mở bán / tạm đóng / hoãn).
// Quy tắc:
//   - Không giảm số chỗ thấp hơn số chỗ đã đặt (đã bán + đang giữ chỗ, BR-01).
//   - Đợt đã có đơn còn hiệu lực thì không đổi ngày khởi hành.
//   - Đợt đã khởi hành hoặc đã hủy thì không sửa.
//   - Hủy cả đợt (chỉ quan_tri, lần 2 – 2026-12-26): đơn chờ thanh toán → da_huy, đơn đã thanh toán → can_hoan_tien,
//     tất cả qua bookingService.changeOrderStatus trong CÙNG 1 transaction; xong mới gửi email cho khách.
//     Yêu cầu dời của đơn khác đang chờ muốn chuyển TỚI đợt này → tự từ chối, đơn về da_xac_nhan, email báo khách (L31, 2026-12-27).
// Không đọc req/res; SQL nằm trong src/models/.
const { pool } = require('../../config/db');
const departureModel = require('../../models/departure.model');
const tourModel = require('../../models/tour.model');
const orderModel = require('../../models/order.model');
const changeRequestModel = require('../../models/changeRequest.model');
const travelerModel = require('../../models/traveler.model');
const bookingService = require('../booking.service');
const mailService = require('../mail.service');
const changeRequestService = require('./changeRequest.service');
const { todayVN } = require('../tour.service');
const { toCsv } = require('../../utils/csv');
const { formatVND } = require('../../utils/money');

const TRANG_THAI_DOI_DUOC = ['mo_ban', 'dong', 'hoan']; // 'huy' chỉ qua cancelDeparture
const TRANG_THAI_LOC = ['mo_ban', 'dong', 'hoan', 'huy'];
const KHOANG = ['sap_toi', 'da_qua', 'tat_ca'];
const MAX_SEATS = 100;
const MIN_PRICE = 1000;
const MAX_PRICE = 100000000;
const PER_PAGE = 20;
const MAX_DAYS_AHEAD = 730; // chỉ mở đợt trong vòng 2 năm tới

function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

function toIntInRange(value, min, max) {
  const n = typeof value === 'number' ? value : (typeof value === 'string' && /^\d{1,10}$/.test(value.trim()) ? Number(value) : NaN);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// 'YYYY-MM-DD' là ngày có thật? (loại 2027-02-30)
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Cộng ngày cho chuỗi 'YYYY-MM-DD' (tính theo UTC nên không lệch múi giờ). */
function addDays(isoDate, days) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Ngày về = ngày đi + số ngày − 1 (tour 1 ngày thì về trong ngày). */
function computeReturnDate(ngayDi, soNgay) {
  return addDays(ngayDi, Math.max(1, Number(soNgay)) - 1);
}

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy đợt khởi hành');
  return id;
}

/* ================= Kiểm tra dữ liệu (hàm thuần – có test) ================= */

/** Kiểm tra ngày đi: đúng định dạng, sau hôm nay, không quá 2 năm. Trả về câu lỗi hoặc null. */
function checkNgayDi(ngayDi, today = todayVN()) {
  if (!isValidDate(ngayDi)) return 'Ngày khởi hành không hợp lệ';
  if (ngayDi <= today) return 'Ngày khởi hành phải sau hôm nay';
  if (ngayDi > addDays(today, MAX_DAYS_AHEAD)) return 'Chỉ mở đợt trong vòng 2 năm tới';
  return null;
}

/**
 * Kiểm tra số chỗ: từ 1–100 và không thấp hơn số đã đặt; số khách tối thiểu từ 1 tới số chỗ.
 * @returns {object} errors theo từng ô (rỗng = hợp lệ)
 */
function checkSeats(soCho, soKhachToiThieu, soDaDat = 0) {
  const errors = {};
  if (soCho === null) errors.so_cho = `Số chỗ là số nguyên từ 1 đến ${MAX_SEATS}`;
  else if (soCho < soDaDat) errors.so_cho = `Đợt đã có ${soDaDat} chỗ được đặt, không thể giảm số chỗ xuống ${soCho}`;
  if (soKhachToiThieu === null) errors.so_khach_toi_thieu = 'Số khách tối thiểu là số nguyên từ 1';
  else if (soCho !== null && soKhachToiThieu > soCho) errors.so_khach_toi_thieu = 'Số khách tối thiểu không được lớn hơn số chỗ';
  return errors;
}

/** Kiểm tra dữ liệu tạo đợt mới. Sai → lỗi 400 kèm errors. */
function validateCreateInput(body = {}, today = todayVN()) {
  const errors = {};
  const d = {};

  d.tour_id = toIntInRange(body.tour_id, 1, 4294967295);
  if (!d.tour_id) errors.tour_id = 'Vui lòng chọn tour';

  d.ngay_di = typeof body.ngay_di === 'string' ? body.ngay_di.trim() : '';
  const dateError = checkNgayDi(d.ngay_di, today);
  if (dateError) errors.ngay_di = dateError;

  d.so_cho = toIntInRange(body.so_cho, 1, MAX_SEATS);
  d.so_khach_toi_thieu = toIntInRange(body.so_khach_toi_thieu, 1, MAX_SEATS);
  Object.assign(errors, checkSeats(d.so_cho, d.so_khach_toi_thieu, 0));

  d.gia_tron_goi = toIntInRange(body.gia_tron_goi, MIN_PRICE, MAX_PRICE);
  if (d.gia_tron_goi === null) errors.gia_tron_goi = 'Giá trọn gói từ 1.000đ đến 100.000.000đ';
  d.gia_tu_tuc = toIntInRange(body.gia_tu_tuc, MIN_PRICE, MAX_PRICE);
  if (d.gia_tu_tuc === null) errors.gia_tu_tuc = 'Giá tự túc từ 1.000đ đến 100.000.000đ';

  d.trang_thai = body.trang_thai === undefined || body.trang_thai === '' ? 'mo_ban' : body.trang_thai;
  if (!['mo_ban', 'dong'].includes(d.trang_thai)) errors.trang_thai = 'Đợt mới chỉ được Mở bán hoặc Tạm đóng';

  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại các ô được đánh dấu', errors);
  return d;
}

/**
 * Lọc dữ liệu sửa đợt theo vai trò. Ô không gửi thì giữ giá trị cũ.
 * dieu_hanh gửi ngày/giá KHÁC giá trị hiện tại → 403 (chỉ Quản trị được đổi).
 * @param {object} body  dữ liệu gửi lên
 * @param {object} dep   đợt hiện tại (findAdminById)
 * @param {string} role  'quan_tri' | 'dieu_hanh'
 * @returns {{fields: object, changedDate: boolean}}
 */
function buildUpdate(body = {}, dep, role, today = todayVN()) {
  const has = (k) => body[k] !== undefined && body[k] !== null && body[k] !== '';
  const errors = {};
  const fields = {};

  // Ngày và giá: chỉ Quản trị
  const ngayDi = has('ngay_di') ? String(body.ngay_di).trim() : dep.ngay_di;
  const giaTronGoi = has('gia_tron_goi') ? toIntInRange(body.gia_tron_goi, MIN_PRICE, MAX_PRICE) : dep.gia_tron_goi;
  const giaTuTuc = has('gia_tu_tuc') ? toIntInRange(body.gia_tu_tuc, MIN_PRICE, MAX_PRICE) : dep.gia_tu_tuc;
  const changedDate = ngayDi !== dep.ngay_di;
  const changedPrice = giaTronGoi !== dep.gia_tron_goi || giaTuTuc !== dep.gia_tu_tuc;

  if (role !== 'quan_tri' && (changedDate || changedPrice)) {
    throw appError(403, 'Chỉ Quản trị hệ thống được đổi ngày khởi hành và giá');
  }
  if (changedDate) {
    const dateError = checkNgayDi(ngayDi, today);
    if (dateError) errors.ngay_di = dateError;
    else {
      fields.ngay_di = ngayDi;
      fields.ngay_ve = computeReturnDate(ngayDi, dep.so_ngay);
    }
  }
  if (giaTronGoi === null) errors.gia_tron_goi = 'Giá trọn gói từ 1.000đ đến 100.000.000đ';
  else fields.gia_tron_goi = giaTronGoi;
  if (giaTuTuc === null) errors.gia_tu_tuc = 'Giá tự túc từ 1.000đ đến 100.000.000đ';
  else fields.gia_tu_tuc = giaTuTuc;

  // Số chỗ, số khách tối thiểu: cả hai vai trò (F26)
  const soCho = has('so_cho') ? toIntInRange(body.so_cho, 1, MAX_SEATS) : dep.so_cho;
  const soMin = has('so_khach_toi_thieu') ? toIntInRange(body.so_khach_toi_thieu, 1, MAX_SEATS) : dep.so_khach_toi_thieu;
  Object.assign(errors, checkSeats(soCho, soMin, dep.so_da_dat));
  fields.so_cho = soCho;
  fields.so_khach_toi_thieu = soMin;

  if (Object.keys(errors).length) {
    // Giảm số chỗ dưới số đã đặt là "xung đột" với dữ liệu hiện có → 409; lỗi nhập khác → 400
    const conflict = soCho !== null && soCho < dep.so_da_dat && Object.keys(errors).length === 1;
    throw appError(conflict ? 409 : 400, conflict ? errors.so_cho : 'Vui lòng kiểm tra lại các ô được đánh dấu', errors);
  }
  return { fields, changedDate };
}

/** Đợt đã hủy hoặc đã tới/qua ngày đi thì không sửa, không đổi trạng thái. */
function assertEditable(dep, today = todayVN()) {
  if (dep.trang_thai === 'huy') throw appError(409, 'Đợt đã hủy, không sửa được');
  if (dep.ngay_di <= today) throw appError(409, 'Đợt đã khởi hành (hoặc khởi hành hôm nay), không sửa được');
}

function parseListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const f = { tourId: null, trangThai: null, khoang: 'sap_toi', page: 1 };
  if (query.tour_id !== undefined && query.tour_id !== '') {
    f.tourId = toIntInRange(query.tour_id, 1, 4294967295);
    if (!f.tourId) throw bad();
  }
  if (query.trang_thai !== undefined && query.trang_thai !== '') {
    if (!TRANG_THAI_LOC.includes(query.trang_thai)) throw bad();
    f.trangThai = query.trang_thai;
  }
  if (query.khoang !== undefined && query.khoang !== '') {
    if (!KHOANG.includes(query.khoang)) throw bad();
    f.khoang = query.khoang;
  }
  if (query.page !== undefined && query.page !== '') {
    f.page = toIntInRange(query.page, 1, 10000);
    if (!f.page) throw bad();
  }
  f.limit = PER_PAGE;
  f.offset = (f.page - 1) * PER_PAGE;
  return f;
}

/* ================= Nghiệp vụ ================= */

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

async function listDepartures(query) {
  const f = parseListQuery(query);
  const [items, total] = await Promise.all([departureModel.findAdminList(f), departureModel.countAdminList(f)]);
  const today = todayVN();
  return {
    items: items.map((d) => ({ ...d, sua_duoc: d.trang_thai !== 'huy' && d.ngay_di > today })),
    page: f.page,
    total_pages: Math.max(1, Math.ceil(total / f.limit)),
    total,
  };
}

async function getDeparture(idParam) {
  const id = parseId(idParam);
  const dep = await departureModel.findAdminById(id);
  if (!dep) throw appError(404, 'Không tìm thấy đợt khởi hành');
  const soDon = await departureModel.countActiveOrders(id);
  return { ...dep, so_don_hieu_luc: soDon, sua_duoc: dep.trang_thai !== 'huy' && dep.ngay_di > todayVN() };
}

/** Tạo đợt mới (chỉ Quản trị – route đã chặn). Ngày về do server tính theo số ngày của tour. */
async function createDeparture(body) {
  const d = validateCreateInput(body);
  const id = await inTransaction(async (conn) => {
    if (!(await tourModel.lockById(d.tour_id, conn))) {
      throw appError(400, 'Tour không tồn tại', { tour_id: 'Tour không tồn tại' });
    }
    const tour = await tourModel.findById(d.tour_id, conn);
    if (await departureModel.existsSameDay(d.tour_id, d.ngay_di, 0, conn)) {
      throw appError(409, 'Tour này đã có đợt khởi hành ngày đó', { ngay_di: 'Tour này đã có đợt khởi hành ngày đó' });
    }
    d.ngay_ve = computeReturnDate(d.ngay_di, tour.so_ngay);
    return departureModel.insert(d, conn);
  });
  return getDeparture(id);
}

/** Sửa đợt. Khóa dòng đợt để số chỗ đã đặt không đổi trong lúc kiểm tra (BR-01). */
async function updateDeparture(idParam, body, role) {
  const id = parseId(idParam);
  await inTransaction(async (conn) => {
    if (!(await departureModel.lockById(id, conn))) throw appError(404, 'Không tìm thấy đợt khởi hành');
    const dep = await departureModel.findAdminById(id, conn);
    assertEditable(dep);
    const { fields, changedDate } = buildUpdate(body, dep, role);
    if (changedDate) {
      if ((await departureModel.countActiveOrders(id, conn)) > 0) {
        throw appError(409, 'Đợt đã có đơn đặt nên không đổi được ngày khởi hành', {
          ngay_di: 'Đợt đã có đơn đặt nên không đổi được ngày khởi hành',
        });
      }
      if (await departureModel.existsSameDay(dep.tour_id, fields.ngay_di, id, conn)) {
        throw appError(409, 'Tour này đã có đợt khởi hành ngày đó', { ngay_di: 'Tour này đã có đợt khởi hành ngày đó' });
      }
    }
    await departureModel.update(id, fields, conn);
  });
  return getDeparture(id);
}

/** Đổi trạng thái đợt: mo_ban ↔ dong ↔ hoan (F26). Đợt khác mo_ban thì khách không đặt được. */
async function setDepartureStatus(idParam, body = {}) {
  const id = parseId(idParam);
  if (!TRANG_THAI_DOI_DUOC.includes(body.trang_thai)) throw appError(400, 'Trạng thái không hợp lệ');
  await inTransaction(async (conn) => {
    if (!(await departureModel.lockById(id, conn))) throw appError(404, 'Không tìm thấy đợt khởi hành');
    const dep = await departureModel.findAdminById(id, conn);
    assertEditable(dep);
    await departureModel.setStatus(id, body.trang_thai, conn);
  });
  return getDeparture(id);
}

/* ================= Hủy cả đợt (BR-02: Quản trị) ================= */

const CANCEL_REASON_MIN = 5;
const CANCEL_REASON_MAX = 200; // ghi chú nhật ký tối đa 255 ký tự, trừ phần "Hủy cả đợt: "
const MOVE_TARGET_CANCELLED = 'Đợt khởi hành mới đã bị hủy'; // lý do tự từ chối yêu cầu dời tới đợt bị hủy (L31)

// Trạng thái mới của từng loại đơn khi hủy cả đợt
const CANCEL_TARGET = {
  cho_thanh_toan: 'da_huy',       // chưa trả tiền → hủy luôn, mở lại chỗ
  da_xac_nhan: 'can_hoan_tien',   // đã trả tiền → chờ hoàn tiền thủ công
  yeu_cau_huy_doi: 'can_hoan_tien',
};

/** Kiểm tra lý do hủy đợt. Trả lý do đã chuẩn hóa hoặc ném lỗi 400. */
function validateCancelReason(body = {}) {
  const reason = typeof (body && body.ly_do) === 'string' ? body.ly_do.trim().replace(/\s+/g, ' ') : '';
  if (reason.length < CANCEL_REASON_MIN || reason.length > CANCEL_REASON_MAX) {
    const msg = `Vui lòng nhập lý do hủy đợt (${CANCEL_REASON_MIN}–${CANCEL_REASON_MAX} ký tự)`;
    throw appError(400, msg, { ly_do: msg });
  }
  return reason;
}

/** Đợt đã hủy hoặc đã/đang khởi hành thì không hủy được. */
function assertCancellable(dep, today = todayVN()) {
  if (dep.trang_thai === 'huy') throw appError(409, 'Đợt này đã được hủy trước đó');
  if (dep.ngay_di <= today) throw appError(409, 'Đợt đã khởi hành (hoặc khởi hành hôm nay), không hủy được');
}

const fmtDate = (iso) => iso.split('-').reverse().join('/');

/** Nội dung email báo hủy đợt cho 1 khách (chữ thường, không HTML). */
function buildCancelEmail(order, dep, reason, newStatus) {
  const lines = [
    `Chào ${order.ho_ten},`,
    '',
    `Trekaholic rất tiếc phải thông báo: đợt khởi hành tour "${dep.ten_tour}" ngày ${fmtDate(dep.ngay_di)} đã bị hủy.`,
    `Lý do: ${reason}`,
    '',
    `Mã đặt chỗ: ${order.ma_don}`,
  ];
  if (newStatus === 'can_hoan_tien') {
    lines.push(
      `Số tiền đã thanh toán: ${formatVND(order.tong_tien)}`,
      'Đơn của bạn đã chuyển sang "Chờ hoàn tiền". Nhân viên Trekaholic sẽ liên hệ để hoàn tiền, hoặc tư vấn chuyển sang đợt khác nếu bạn muốn.'
    );
  } else {
    lines.push('Đơn của bạn chưa thanh toán nên đã được hủy, bạn không bị trừ tiền.');
  }
  lines.push('', 'Thành thật xin lỗi vì sự bất tiện này.', 'Trekaholic');
  return { subject: `[Trekaholic] Hủy đợt khởi hành – đơn ${order.ma_don}`, text: lines.join('\n') };
}

/**
 * Hủy cả đợt khởi hành (chỉ Quản trị – route đã chặn).
 * 1 transaction: khóa đợt → đổi trạng thái từng đơn qua changeOrderStatus → đợt sang 'huy'.
 * Sau khi commit mới gửi email (lỗi gửi mail không làm hỏng việc hủy).
 * @returns {{dot: object, so_don_huy: number, so_don_can_hoan_tien: number, so_yeu_cau_doi_tu_choi: number, so_email_da_gui: number, so_email_loi: number}}
 */
async function cancelDeparture(idParam, body, actorId) {
  const id = parseId(idParam);
  const reason = validateCancelReason(body);

  const { dep, changed, rejected } = await inTransaction(async (conn) => {
    if (!(await departureModel.lockById(id, conn))) throw appError(404, 'Không tìm thấy đợt khởi hành');
    const current = await departureModel.findAdminById(id, conn);
    assertCancellable(current);

    const orders = await orderModel.findActiveByDeparture(id, conn);
    const done = [];
    for (const o of orders) {
      const to = CANCEL_TARGET[o.trang_thai];
      await bookingService.changeOrderStatus(o.id, to, actorId, { conn, note: 'Hủy cả đợt: ' + reason });
      done.push({ ...o, sang_trang_thai: to });
    }
    // Yêu cầu hủy/dời đang chờ của các đơn này không cần xử lý nữa (F32): hủy → đồng ý, dời → từ chối
    await changeRequestModel.closePendingByDeparture(id, { ghiChu: 'Đợt khởi hành bị hủy: ' + reason, nguoiXuLyId: actorId }, conn);

    // L31: yêu cầu dời của đơn ở đợt KHÁC muốn chuyển tới đợt này → tự từ chối, đơn về da_xac_nhan (vẫn ở đợt cũ).
    // Thứ tự khóa giống duyệt yêu cầu: đợt (đã khóa ở trên) → yêu cầu → đơn.
    const rejected = [];
    for (const r of await changeRequestModel.findPendingMovesTo(id, conn)) {
      const locked = await changeRequestModel.lockById(r.id, conn);
      if (!locked || locked.trang_thai !== 'cho_xu_ly') continue;
      const order = await orderModel.lockById(locked.don_dat_id, conn);
      if (order.trang_thai === 'yeu_cau_huy_doi') {
        await bookingService.changeOrderStatus(order.id, 'da_xac_nhan', actorId, {
          conn, note: 'Từ chối yêu cầu dời: ' + MOVE_TARGET_CANCELLED,
        });
      }
      await changeRequestModel.markProcessed(r.id, { trangThai: 'tu_choi', ghiChu: MOVE_TARGET_CANCELLED, nguoiXuLyId: actorId }, conn);
      rejected.push(r);
    }

    await departureModel.setStatus(id, 'huy', conn);
    return { dep: current, changed: done, rejected };
  });

  // Gửi email sau khi đã lưu xong (chưa cấu hình Gmail thì mail.service in ra terminal)
  let sent = 0;
  for (const o of changed) {
    const mail = buildCancelEmail(o, dep, reason, o.sang_trang_thai);
    if (await mailService.sendMail({ to: o.email, ...mail })) sent += 1;
  }
  for (const r of rejected) {
    const mail = changeRequestService.buildResultEmail(r, 'tu_choi', MOVE_TARGET_CANCELLED);
    if (await mailService.sendMail({ to: r.email, ...mail })) sent += 1;
  }

  return {
    dot: await getDeparture(id),
    so_don_huy: changed.filter((o) => o.sang_trang_thai === 'da_huy').length,
    so_don_can_hoan_tien: changed.filter((o) => o.sang_trang_thai === 'can_hoan_tien').length,
    so_yeu_cau_doi_tu_choi: rejected.length,
    so_email_da_gui: sent,
    so_email_loi: changed.length + rejected.length - sent,
  };
}

/* ================= Xuất danh sách người đi (F27) ================= */

const HANG_VE_TEXT = { tron_goi: 'Trọn gói', tu_tuc: 'Tự túc' };

/**
 * File CSV người đi của 1 đợt – CHỈ đơn 'da_xac_nhan' (F27).
 * @returns {{filename: string, content: string, so_nguoi: number}}
 */
async function exportTravelersCsv(idParam) {
  const id = parseId(idParam);
  const dep = await departureModel.findAdminById(id);
  if (!dep) throw appError(404, 'Không tìm thấy đợt khởi hành');
  const rows = await travelerModel.findConfirmedByDeparture(id);
  const content = toCsv(
    ['STT', 'Mã đơn', 'Họ tên', 'Năm sinh', 'SĐT', 'Liên hệ khẩn cấp', 'Hạng vé', 'Người đặt', 'SĐT người đặt'],
    rows.map((r, i) => [
      i + 1, r.ma_don, r.ho_ten, r.nam_sinh, r.so_dien_thoai, r.lien_he_khan_cap,
      HANG_VE_TEXT[r.hang_ve] || r.hang_ve, r.nguoi_dat, r.sdt_nguoi_dat,
    ])
  );
  // Tên file chỉ có chữ không dấu, số, gạch ngang (an toàn cho header Content-Disposition)
  return { filename: `nguoi-di-dot-${id}-${dep.ngay_di}.csv`, content, so_nguoi: rows.length };
}

module.exports = {
  // hàm thuần (test)
  computeReturnDate, checkNgayDi, checkSeats, validateCreateInput, buildUpdate, assertEditable, parseListQuery,
  validateCancelReason, assertCancellable, buildCancelEmail, CANCEL_TARGET,
  // nghiệp vụ
  listDepartures, getDeparture, createDeparture, updateDeparture, setDepartureStatus,
  cancelDeparture, exportTravelersCsv,
};
