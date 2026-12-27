// Nghiệp vụ đặt tour: tính giá, kiểm tra lựa chọn, tạo đơn giữ chỗ, đổi trạng thái đơn.
// Quy tắc: BR-01 (chỗ trống, giữ chỗ), BR-02 (trạng thái), BR-03 (tính tiền), BR-04 (ưu đãi khách cũ),
// BR-07 (mã đơn) trong docs/BUSINESS_RULES.md. Không đọc req/res; SQL nằm trong src/models/.
const env = require('../config/env');
const { pool } = require('../config/db');
const departureModel = require('../models/departure.model');
const gearModel = require('../models/gear.model');
const orderModel = require('../models/order.model');
const travelerModel = require('../models/traveler.model');
const orderGearModel = require('../models/orderGear.model');
const orderLogModel = require('../models/orderLog.model');
const changeRequestModel = require('../models/changeRequest.model');
const { isBookable, todayVN } = require('./tour.service');
const { isPhone } = require('../utils/validators');
const { generateBookingCode } = require('../utils/bookingCode');

const HANG_VE = ['tron_goi', 'tu_tuc'];
const MAX_GUESTS = 50;       // chặn số quá lớn trước khi so với số chỗ trống
const MAX_GEAR_LINES = 20;
const MIN_BIRTH_YEAR = 1930;

// Tạo lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form)
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

// Số nguyên dương: nhận số (JSON) hoặc chuỗi chỉ gồm chữ số; sai → null
function toPositiveInt(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  if (typeof value === 'string' && /^\d{1,9}$/.test(value) && Number(value) > 0) return Number(value);
  return null;
}
// Số nguyên ≥ 0 (dùng cho số lượng trang bị: 0 = bỏ chọn)
function toNonNegativeInt(value) {
  if (value === 0 || value === '0') return 0;
  return toPositiveInt(value);
}
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/* ================= BR-03 + BR-04: tính tiền ================= */

/**
 * Tính tiền một đơn (hàm thuần, không đọc CSDL).
 * @param {{donGiaVe:number, soNguoi:number, gear:{gia_thue:number, so_luong:number}[], loyal:boolean, percent?:number}} p
 */
function calcPrice({ donGiaVe, soNguoi, gear = [], loyal = false, percent = env.loyaltyDiscountPercent }) {
  const tienVe = donGiaVe * soNguoi;
  const tienThue = gear.reduce((sum, g) => sum + g.gia_thue * g.so_luong, 0);
  // BR-04: giảm % của tiền vé, làm tròn XUỐNG tới nghìn đồng; chỉ 1 loại ưu đãi
  const giamGia = loyal ? Math.floor((tienVe * percent) / 100 / 1000) * 1000 : 0;
  return {
    don_gia_ve: donGiaVe,
    tien_ve: tienVe,
    tien_thue: tienThue,
    giam_gia: giamGia,
    tong_tien: tienVe + tienThue - giamGia,
  };
}

/** Khách có ít nhất 1 đơn 'hoan_thanh' → được ưu đãi khách cũ (BR-04). Chưa đăng nhập → false. */
async function isLoyalCustomer(userId, conn = pool) {
  if (!userId) return false;
  return (await orderModel.countCompletedByUser(userId, conn)) > 0;
}

/* ================= Kiểm tra lựa chọn trong giỏ (BR-08) ================= */

/**
 * Kiểm tra dạng dữ liệu của giỏ: đợt, hạng vé, số người, trang bị.
 * Chưa đọc CSDL (số chỗ trống, giá kiểm tra sau). Sai → lỗi 400.
 * @returns {{lich_khoi_hanh_id:number, hang_ve:string, so_nguoi:number, trang_bi:{trang_bi_id:number, so_luong:number}[]}}
 */
function validateSelection(input = {}) {
  if (!input || typeof input !== 'object') throw appError(400, 'Dữ liệu đặt tour không hợp lệ');

  const lichKhoiHanhId = toPositiveInt(input.lich_khoi_hanh_id);
  if (!lichKhoiHanhId) throw appError(400, 'Vui lòng chọn ngày khởi hành');

  if (!HANG_VE.includes(input.hang_ve)) throw appError(400, 'Hạng vé không hợp lệ');

  const soNguoi = toPositiveInt(input.so_nguoi);
  if (!soNguoi || soNguoi > MAX_GUESTS) throw appError(400, 'Số người không hợp lệ');

  const rawGear = input.trang_bi === undefined || input.trang_bi === null ? [] : input.trang_bi;
  if (!Array.isArray(rawGear) || rawGear.length > MAX_GEAR_LINES) throw appError(400, 'Danh sách trang bị không hợp lệ');

  const seen = new Set();
  const trangBi = [];
  for (const item of rawGear) {
    const id = item && toPositiveInt(item.trang_bi_id);
    const soLuong = item && toNonNegativeInt(item.so_luong);
    if (!id || soLuong === null) throw appError(400, 'Danh sách trang bị không hợp lệ');
    if (seen.has(id)) throw appError(400, 'Một trang bị bị chọn trùng');
    seen.add(id);
    if (soLuong === 0) continue; // 0 = không thuê
    if (soLuong > soNguoi) throw appError(400, 'Số lượng mỗi trang bị không được nhiều hơn số người đi');
    trangBi.push({ trang_bi_id: id, so_luong: soLuong });
  }

  return { lich_khoi_hanh_id: lichKhoiHanhId, hang_ve: input.hang_ve, so_nguoi: soNguoi, trang_bi: trangBi };
}

/**
 * Đợt có nhận đặt cho `soNguoi` người không (BR-01): tour đang hiện, đợt mở bán,
 * ngày đi sau hôm nay, còn đủ chỗ. Không đạt → lỗi 409 kèm lý do.
 */
function assertDepartureBookable(dep, soNguoi) {
  if (!dep || dep.tour_trang_thai !== 'hien') throw appError(409, 'Đợt khởi hành này không còn nhận đặt');
  if (dep.trang_thai !== 'mo_ban' || dep.ngay_di <= todayVN()) {
    throw appError(409, 'Đợt khởi hành này không còn nhận đặt');
  }
  if (!isBookable(dep) || dep.so_cho_trong < soNguoi) {
    const left = dep.so_cho_trong > 0 ? ` (chỉ còn ${dep.so_cho_trong} chỗ)` : '';
    throw appError(409, 'Đợt này không còn đủ chỗ' + left);
  }
}

/** Ghép trang bị trong giỏ với giá trong CSDL; trang bị không còn cho thuê → nằm trong `missing`. */
function matchGear(selected, rows) {
  const byId = new Map(rows.map((g) => [g.id, g]));
  const items = [];
  const missing = [];
  for (const s of selected) {
    const g = byId.get(s.trang_bi_id);
    if (!g) missing.push(s.trang_bi_id);
    else items.push({ trang_bi_id: g.id, ten: g.ten, gia_thue: g.gia_thue, so_luong: s.so_luong });
  }
  return { items, missing };
}

/* ================= Người đi ================= */

/**
 * Kiểm tra danh sách người đi. CHỈ lấy 4 cột của bảng nguoi_di (họ tên, năm sinh, SĐT, liên hệ khẩn cấp);
 * trường khác gửi lên (sức khỏe, CCCD…) bị bỏ qua.
 * @returns {{travelers:object[], errors:object}} errors theo khóa "nguoi_di.<thứ tự>.<cột>"
 */
function validateTravelers(list, soNguoi, currentYear = Number(todayVN().slice(0, 4))) {
  if (!Array.isArray(list) || list.length !== soNguoi) {
    throw appError(400, `Vui lòng nhập đủ thông tin ${soNguoi} người đi`);
  }
  const errors = {};
  const travelers = list.map((raw, i) => {
    const p = raw && typeof raw === 'object' ? raw : {};
    const key = (col) => `nguoi_di.${i}.${col}`;

    const hoTen = clean(p.ho_ten).replace(/\s+/g, ' ');
    if (hoTen.length < 2 || hoTen.length > 100) errors[key('ho_ten')] = 'Họ tên cần từ 2 đến 100 ký tự';

    const namSinh = toPositiveInt(p.nam_sinh);
    if (!namSinh || namSinh < MIN_BIRTH_YEAR || namSinh > currentYear) {
      errors[key('nam_sinh')] = `Năm sinh từ ${MIN_BIRTH_YEAR} đến ${currentYear}`;
    }

    const soDienThoai = clean(p.so_dien_thoai).replace(/[\s.]/g, '');
    if (soDienThoai && !isPhone(soDienThoai)) errors[key('so_dien_thoai')] = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';

    const lienHe = clean(p.lien_he_khan_cap).replace(/\s+/g, ' ');
    if (lienHe.length > 150) errors[key('lien_he_khan_cap')] = 'Liên hệ khẩn cấp tối đa 150 ký tự';

    return {
      ho_ten: hoTen,
      nam_sinh: namSinh,
      so_dien_thoai: soDienThoai || null,
      lien_he_khan_cap: lienHe || null,
    };
  });
  return { travelers, errors };
}

/* ================= BR-02: đổi trạng thái đơn ================= */

// Các bước chuyển được phép – chép đúng bảng BR-02 (từ → [sang])
const ALLOWED_TRANSITIONS = {
  cho_thanh_toan: ['da_xac_nhan', 'het_han', 'da_huy', 'can_hoan_tien'],
  het_han: ['da_xac_nhan', 'can_hoan_tien'],
  da_xac_nhan: ['yeu_cau_huy_doi', 'can_hoan_tien', 'hoan_thanh'],
  yeu_cau_huy_doi: ['da_xac_nhan', 'can_hoan_tien'],
  can_hoan_tien: ['da_hoan_tien'],
};

function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

/**
 * HÀM DUY NHẤT để đổi trạng thái đơn (BR-02): khóa đơn, kiểm tra bước chuyển, cập nhật, ghi nhat_ky_don.
 * @param {number} orderId
 * @param {string} toStatus
 * @param {number|null} actorId người thực hiện (null = hệ thống)
 * @param {{conn?:object, note?:string, onlyIfExpired?:boolean}} [opts]
 *   conn: dùng chung transaction của nơi gọi (không truyền thì hàm tự mở transaction)
 *   onlyIfExpired: chỉ đổi khi đơn vẫn 'cho_thanh_toan' và đã quá hạn (dùng cho expireOrders)
 * @returns {Promise<boolean>} true nếu đã đổi; false nếu bỏ qua (onlyIfExpired mà đơn không còn quá hạn)
 */
async function changeOrderStatus(orderId, toStatus, actorId, opts = {}) {
  const run = async (conn) => {
    const order = await orderModel.lockById(orderId, conn);
    if (!order) throw appError(404, 'Không tìm thấy đơn');
    if (opts.onlyIfExpired && (order.trang_thai !== 'cho_thanh_toan' || Number(order.da_qua_han) !== 1)) {
      return false; // đơn đã được xử lý ở nơi khác (đã thanh toán, đã hết hạn…)
    }
    if (!canTransition(order.trang_thai, toStatus)) {
      throw appError(409, 'Không thể chuyển đơn sang trạng thái này');
    }
    await orderModel.updateStatus(orderId, toStatus, conn);
    await orderLogModel.add({ orderId, from: order.trang_thai, to: toStatus, actorId: actorId || null, note: opts.note }, conn);
    return true;
  };

  if (opts.conn) return run(opts.conn);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const changed = await run(conn);
    await conn.commit();
    return changed;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Chuyển các đơn 'cho_thanh_toan' quá hạn sang 'het_han' (BR-01, gọi từ middleware expireOrders).
 * @returns {Promise<number>} số đơn đã chuyển
 */
async function expireOverdueOrders() {
  const ids = await orderModel.findOverdueIds();
  let count = 0;
  for (const id of ids) {
    try {
      const changed = await changeOrderStatus(id, 'het_han', null, { onlyIfExpired: true, note: 'Quá thời gian giữ chỗ' });
      if (changed) count += 1;
    } catch (err) {
      console.error(`[expireOrders] Không chuyển được đơn ${id}:`, err.message);
    }
  }
  return count;
}

/* ================= BR-01: tạo đơn, giữ chỗ ================= */

// Sinh mã TRK-XXXXXXXX chưa có trong CSDL (BR-07)
async function newBookingCode(conn) {
  for (let i = 0; i < 5; i++) {
    const code = generateBookingCode();
    if (!(await orderModel.existsMaDon(code, conn))) return code;
  }
  throw new Error('Không sinh được mã đơn không trùng');
}

/**
 * Tạo đơn 'cho_thanh_toan' và giữ chỗ HOLD_MINUTES phút.
 * Giỏ lấy từ session (không lấy đợt/giá từ trình duyệt); giá tính lại từ CSDL (BR-03).
 * @param {{userId:number, cart:object, body:object}} p body = { nguoi_di: [...], dong_y_mien_tru: true }
 * @returns {Promise<{ma_don:string}>}
 */
async function createOrder({ userId, cart, body = {} }) {
  if (!cart) throw appError(400, 'Giỏ hàng đang trống');
  const sel = validateSelection(cart);

  // 1. Kiểm tra dữ liệu trước khi mở transaction (giữ khóa thật ngắn)
  const { travelers, errors } = validateTravelers(body.nguoi_di, sel.so_nguoi);
  if (body.dong_y_mien_tru !== true) {
    errors.dong_y_mien_tru = 'Vui lòng đồng ý điều khoản miễn trừ trách nhiệm và xác nhận đủ sức khỏe';
  }
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  const gearRows = await gearModel.findVisibleByIds(sel.trang_bi.map((g) => g.trang_bi_id));
  const { items: gear, missing } = matchGear(sel.trang_bi, gearRows);
  if (missing.length) throw appError(409, 'Một số trang bị không còn cho thuê. Vui lòng cập nhật lại giỏ hàng.');
  const loyal = await isLoyalCustomer(userId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 2. Khóa dòng đợt khởi hành: đơn khác cùng đợt phải chờ tới khi đơn này xong
    if (!(await departureModel.lockById(sel.lich_khoi_hanh_id, conn))) {
      throw appError(409, 'Đợt khởi hành này không còn nhận đặt');
    }
    // 3. Đếm lại chỗ trống SAU khi đã khóa → thấy cả đơn vừa được người khác tạo
    const dep = await departureModel.findByIdWithTour(sel.lich_khoi_hanh_id, conn);
    assertDepartureBookable(dep, sel.so_nguoi);

    // 4. Tính tiền lại từ CSDL (giá theo đợt)
    const price = calcPrice({
      donGiaVe: sel.hang_ve === 'tu_tuc' ? dep.gia_tu_tuc : dep.gia_tron_goi,
      soNguoi: sel.so_nguoi,
      gear,
      loyal,
    });

    // 5–6. Mã đơn + lưu đơn, người đi, đồ thuê, nhật ký
    const maDon = await newBookingCode(conn);
    const orderId = await orderModel.create({
      maDon,
      nguoiDungId: userId,
      lichKhoiHanhId: dep.id,
      hangVe: sel.hang_ve,
      soNguoi: sel.so_nguoi,
      donGiaVe: price.don_gia_ve,
      tienVe: price.tien_ve,
      tienThue: price.tien_thue,
      giamGia: price.giam_gia,
      tongTien: price.tong_tien,
      holdMinutes: env.holdMinutes,
    }, conn);
    await travelerModel.createMany(orderId, travelers, conn);
    await orderGearModel.createMany(orderId, gear.map((g) => ({ ...g, don_gia: g.gia_thue })), conn);
    await orderLogModel.add({ orderId, from: null, to: 'cho_thanh_toan', actorId: userId, note: 'Tạo đơn, giữ chỗ' }, conn);

    // 7. Xong hết mới commit
    await conn.commit();
    return { ma_don: maDon };
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

/* ================= BR-10: điều kiện gửi yêu cầu hủy/dời ================= */

/**
 * Lý do đơn KHÔNG gửi được yêu cầu hủy/dời (BR-10); gửi được → null.
 * Hạn gửi: muộn nhất hôm trước ngày đi (hôm nay < ngày đi) – quyết định 2026-12-27.
 * @param {{trang_thai:string, ngay_di:string}} order
 * @param {boolean} hasPending đơn đang có yêu cầu 'cho_xu_ly'
 */
function changeRequestBlocker(order, hasPending = false, today = todayVN()) {
  if (hasPending || order.trang_thai === 'yeu_cau_huy_doi') return 'Đơn đang có một yêu cầu hủy/dời chờ xử lý';
  if (order.trang_thai !== 'da_xac_nhan') return 'Chỉ đơn đã xác nhận (đã thanh toán) mới gửi được yêu cầu hủy/dời';
  if (!(today < order.ngay_di)) return 'Đã tới ngày khởi hành nên không gửi được yêu cầu hủy/dời';
  return null;
}

/** Yêu cầu hủy/dời gần nhất hiện cho khách – không lộ tên/id nhân viên xử lý. */
function toCustomerRequest(r) {
  if (!r) return null;
  return {
    loai: r.loai,
    trang_thai: r.trang_thai,
    ly_do: r.ly_do,
    lich_moi: r.lich_moi_id ? { ngay_di: r.lich_moi_ngay_di, ngay_ve: r.lich_moi_ngay_ve } : null,
    ghi_chu_xu_ly: r.ghi_chu_xu_ly,
    ngay_tao: r.ngay_tao,
    ngay_xu_ly: r.ngay_xu_ly,
  };
}

/* ================= Xem đơn ================= */

/** Chi tiết 1 đơn của chính người dùng; mã sai hoặc đơn của người khác → null. */
async function getOrderForUser(maDon, userId) {
  if (typeof maDon !== 'string' || !/^TRK-[A-Z0-9]{8}$/.test(maDon)) return null;
  const o = await orderModel.findByMaDonForUser(maDon, userId);
  if (!o) return null;
  const [nguoiDi, trangBi, logs, request] = await Promise.all([
    travelerModel.findByOrderId(o.id),
    orderGearModel.findByOrderId(o.id),
    orderLogModel.findByOrderId(o.id),
    changeRequestModel.findLatestByOrderId(o.id),
  ]);
  const conHan = o.trang_thai === 'cho_thanh_toan' && Number(o.giay_con_lai) > 0;
  const num = (v) => Number(v);
  return {
    ma_don: o.ma_don,
    trang_thai: o.trang_thai,
    hang_ve: o.hang_ve,
    so_nguoi: num(o.so_nguoi),
    don_gia_ve: num(o.don_gia_ve),
    tien_ve: num(o.tien_ve),
    tien_thue: num(o.tien_thue),
    giam_gia: num(o.giam_gia),
    tong_tien: num(o.tong_tien),
    ngay_tao: o.ngay_tao,
    het_han_luc: o.het_han_luc,
    // Chỉ đơn đang chờ thanh toán mới đếm ngược
    giay_con_lai: o.trang_thai === 'cho_thanh_toan' ? Math.max(0, num(o.giay_con_lai)) : 0,
    tour: { slug: o.slug, ten_tour: o.ten_tour, tinh: o.tinh, cap_do: o.cap_do, thoi_luong: o.thoi_luong, anh_dai_dien: o.anh_dai_dien },
    dot: { id: o.lich_khoi_hanh_id, ngay_di: o.ngay_di, ngay_ve: o.ngay_ve },
    nguoi_di: nguoiDi.map((p) => ({ ...p, nam_sinh: num(p.nam_sinh) })),
    trang_bi: trangBi.map((g) => ({ ...g, thanh_tien: g.don_gia * g.so_luong })),
    // Khách chỉ tự hủy được đơn đang chờ thanh toán và còn hạn giữ chỗ (BR-02)
    co_the_huy: conHan,
    // Đơn đã thanh toán: gửi được yêu cầu hủy/dời không (BR-10) – server quyết định, trang chỉ hiện nút
    co_the_yeu_cau: changeRequestBlocker(
      { trang_thai: o.trang_thai, ngay_di: o.ngay_di },
      Boolean(request && request.trang_thai === 'cho_xu_ly')
    ) === null,
    yeu_cau: toCustomerRequest(request),
    // Hoàn tiền thủ công do nhân viên ghi nhận (F32)
    so_tien_hoan: o.so_tien_hoan === null ? null : num(o.so_tien_hoan),
    ngay_hoan_tien: o.ngay_hoan_tien,
    lich_su: logs.map((l) => ({
      tu_trang_thai: l.tu_trang_thai,
      sang_trang_thai: l.sang_trang_thai,
      nguoi_thuc_hien: actorLabel(l, userId),
      ghi_chu: l.ghi_chu,
      ngay_tao: l.ngay_tao,
    })),
  };
}

// Nhãn người đổi trạng thái hiện cho khách: không lộ id/tên nhân viên
function actorLabel(log, userId) {
  if (!log.nguoi_thuc_hien_id) return 'Hệ thống';
  if (log.nguoi_thuc_hien_id === userId) return 'Bạn';
  return log.vai_tro === 'khach' ? 'Khách hàng' : 'Nhân viên Trekaholic';
}

/**
 * Khách tự hủy đơn đang chờ thanh toán (BR-02: cho_thanh_toan → da_huy).
 * Đơn 'da_huy' không còn được tính trong câu chỗ trống BR-01 nên chỗ mở lại ngay.
 * Mã sai / đơn của người khác → 404; đơn không còn chờ thanh toán hoặc đã quá hạn → 409.
 */
async function cancelPendingOrder(maDon, userId) {
  if (typeof maDon !== 'string' || !/^TRK-[A-Z0-9]{8}$/.test(maDon)) throw appError(404, 'Không tìm thấy đơn');
  const orderId = await orderModel.findIdByMaDonForUser(maDon, userId);
  if (!orderId) throw appError(404, 'Không tìm thấy đơn');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Khóa đơn rồi mới kiểm tra: tránh hủy đúng lúc IPN thanh toán đang xác nhận đơn
    const order = await orderModel.lockById(orderId, conn);
    if (order.trang_thai !== 'cho_thanh_toan' || Number(order.da_qua_han) === 1) {
      throw appError(409, 'Đơn không còn ở trạng thái chờ thanh toán nên không hủy được');
    }
    await changeOrderStatus(orderId, 'da_huy', userId, { conn, note: 'Khách tự hủy trước khi thanh toán' });
    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  calcPrice,
  isLoyalCustomer,
  validateSelection,
  assertDepartureBookable,
  matchGear,
  validateTravelers,
  canTransition,
  changeRequestBlocker,
  changeOrderStatus,
  expireOverdueOrders,
  createOrder,
  getOrderForUser,
  cancelPendingOrder,
  ALLOWED_TRANSITIONS,
};
