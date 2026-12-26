// Nghiệp vụ quản lý đơn đặt ở trang quản trị (F23) – cả Quản trị và Điều hành.
// Quy tắc:
//   - Đổi trạng thái CHỈ qua bookingService.changeOrderStatus (BR-02): hàm đó khóa đơn,
//     kiểm tra bước chuyển và ghi nhat_ky_don (người thực hiện + lý do).
//   - Nhân viên chỉ được làm 2 bước trong bảng BR-02 (cột "Nhân viên"):
//       da_xac_nhan   → hoan_thanh   (chỉ khi đợt ĐÃ KẾT THÚC: ngày về trước hôm nay)
//       can_hoan_tien → da_hoan_tien (ghi nhận đã hoàn tiền thủ công)
//     Xác nhận đơn là việc của IPN VNPay; hủy đơn đã thanh toán chỉ qua "Hủy cả đợt" hoặc yêu cầu hủy (F32 – làm sau F14).
//   - Bắt buộc nhập lý do (3–255 ký tự).
// Không đọc req/res; SQL nằm trong src/models/.
const orderModel = require('../../models/order.model');
const travelerModel = require('../../models/traveler.model');
const orderGearModel = require('../../models/orderGear.model');
const orderLogModel = require('../../models/orderLog.model');
const paymentModel = require('../../models/payment.model');
const bookingService = require('../booking.service');
const { todayVN } = require('../tour.service');
const {
  appError, toIntInRange, clean, has, parsePage, parseDateRange, parseSearch, pageResult,
} = require('./helpers');

const PER_PAGE = 20;
const ORDER_STATUSES = [
  'cho_thanh_toan', 'da_xac_nhan', 'het_han', 'da_huy',
  'yeu_cau_huy_doi', 'can_hoan_tien', 'da_hoan_tien', 'hoan_thanh',
];

// Các bước nhân viên được bấm ở trang quản trị (con của bảng BR-02)
const STAFF_ACTIONS = {
  hoan_thanh: { from: 'da_xac_nhan', nhan: 'Đánh dấu hoàn thành' },
  da_hoan_tien: { from: 'can_hoan_tien', nhan: 'Ghi nhận đã hoàn tiền' },
};
const REASON_MIN = 3;
const REASON_MAX = 255;

/* ================= Hàm thuần (có test) ================= */

/** Mã đơn trên URL: TRK-XXXXXXXX (BR-07). Sai → 404. */
function parseMaDon(value) {
  const ma = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^TRK-[A-Z0-9]{8}$/.test(ma)) throw appError(404, 'Không tìm thấy đơn');
  return ma;
}

/** Bộ lọc danh sách đơn. */
function parseListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const f = { trangThai: null, tourId: null, lichKhoiHanhId: null };
  if (has(query.trang_thai)) {
    if (!ORDER_STATUSES.includes(query.trang_thai)) throw bad();
    f.trangThai = query.trang_thai;
  }
  for (const [key, prop] of [['tour_id', 'tourId'], ['lich_khoi_hanh_id', 'lichKhoiHanhId']]) {
    if (has(query[key])) {
      f[prop] = toIntInRange(query[key], 1, 4294967295);
      if (!f[prop]) throw bad();
    }
  }
  Object.assign(f, parseDateRange(query), { q: parseSearch(query.q) }, parsePage(query.page, PER_PAGE));
  return f;
}

/**
 * Các bước nhân viên bấm được với đơn này lúc này.
 * @param {{trang_thai:string, ngay_ve:string}} order
 * @returns {{trang_thai:string, nhan:string}[]}
 */
function allowedActions(order, today = todayVN()) {
  return Object.entries(STAFF_ACTIONS)
    .filter(([to, a]) => a.from === order.trang_thai && bookingService.canTransition(order.trang_thai, to))
    .filter(([to]) => to !== 'hoan_thanh' || order.ngay_ve < today)
    .map(([to, a]) => ({ trang_thai: to, nhan: a.nhan }));
}

/**
 * Kiểm tra yêu cầu đổi trạng thái của nhân viên. Trả { to, note } hoặc ném lỗi:
 * 400 – trạng thái không phải bước nhân viên được làm / thiếu lý do; 409 – sai bước BR-02 hoặc tour chưa kết thúc.
 */
function validateStatusChange(body = {}, order, today = todayVN()) {
  const to = body && body.trang_thai;
  if (!STAFF_ACTIONS[to]) throw appError(400, 'Trạng thái không hợp lệ');

  const note = clean(body.ly_do);
  if (note.length < REASON_MIN || note.length > REASON_MAX) {
    const msg = `Vui lòng nhập lý do (${REASON_MIN}–${REASON_MAX} ký tự)`;
    throw appError(400, msg, { ly_do: msg });
  }
  if (STAFF_ACTIONS[to].from !== order.trang_thai || !bookingService.canTransition(order.trang_thai, to)) {
    throw appError(409, 'Không thể chuyển đơn sang trạng thái này');
  }
  if (to === 'hoan_thanh' && !(order.ngay_ve < today)) {
    const [y, m, d] = order.ngay_ve.split('-');
    throw appError(409, `Chỉ đánh dấu hoàn thành sau khi tour kết thúc (ngày về ${d}/${m}/${y})`);
  }
  return { to, note };
}

/** Nhãn người thực hiện trong nhật ký. */
function actorText(log) {
  if (!log.vai_tro) return 'Hệ thống';
  if (log.vai_tro === 'khach') return `Khách (${log.nguoi_thuc_hien})`;
  return `${log.nguoi_thuc_hien} (${log.vai_tro === 'quan_tri' ? 'Quản trị' : 'Điều hành'})`;
}

/* ================= Nghiệp vụ ================= */

async function listOrders(query) {
  const f = parseListQuery(query);
  const [items, total] = await Promise.all([orderModel.findAdminList(f), orderModel.countAdminList(f)]);
  return pageResult(items, total, f);
}

/** Chi tiết đơn: người đặt, người đi, trang bị, giá, thanh toán, nhật ký, các nút được bấm. */
async function getOrder(maDonParam) {
  const maDon = parseMaDon(maDonParam);
  const order = await orderModel.findAdminByMaDon(maDon);
  if (!order) throw appError(404, 'Không tìm thấy đơn');
  const [nguoiDi, trangBi, thanhToan, logs] = await Promise.all([
    travelerModel.findByOrderId(order.id),
    orderGearModel.findByOrderId(order.id),
    paymentModel.findByOrderId(order.id),
    orderLogModel.findByOrderIdForAdmin(order.id),
  ]);
  const { id, nguoi_dung_id: _uid, ...rest } = order; // không cần trả id nội bộ
  return {
    ...rest,
    nguoi_di: nguoiDi,
    trang_bi: trangBi,
    thanh_toan: thanhToan,
    nhat_ky: logs.map((l) => ({
      tu_trang_thai: l.tu_trang_thai, sang_trang_thai: l.sang_trang_thai,
      ghi_chu: l.ghi_chu, ngay_tao: l.ngay_tao, nguoi_thuc_hien: actorText(l),
    })),
    hanh_dong: allowedActions(order),
  };
}

/** Nhân viên đổi trạng thái đơn (hoàn thành / đã hoàn tiền) – qua changeOrderStatus. */
async function changeStatus(maDonParam, body, actorId) {
  const maDon = parseMaDon(maDonParam);
  const order = await orderModel.findAdminByMaDon(maDon);
  if (!order) throw appError(404, 'Không tìm thấy đơn');
  const { to, note } = validateStatusChange(body, order);
  // changeOrderStatus khóa đơn và kiểm tra lại bước chuyển (phòng 2 người bấm cùng lúc)
  await bookingService.changeOrderStatus(order.id, to, actorId, { note });
  return getOrder(maDon);
}

module.exports = {
  // hàm thuần (test)
  parseMaDon, parseListQuery, allowedActions, validateStatusChange, actorText, STAFF_ACTIONS,
  // nghiệp vụ
  listOrders, getOrder, changeStatus,
};
