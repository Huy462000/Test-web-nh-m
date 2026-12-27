// Nghiệp vụ khách gửi yêu cầu hủy/dời đơn đã thanh toán (F14, BR-10, BR-02).
// Quyết định 2026-12-27:
//   - Hủy: chỉ hiện số tiền đã thanh toán; mức hoàn cụ thể nhân viên trao đổi (không có % hoàn tự động).
//   - Dời: chỉ sang đợt khác CÙNG tour, đang mở bán, còn đủ chỗ; giữ nguyên số tiền đã trả, không thu phí.
//   - Hạn gửi: muộn nhất hôm trước ngày đi. Khách không tự rút yêu cầu.
// Thứ tự khóa trong transaction (giống tạo đơn, hủy cả đợt, duyệt yêu cầu): đợt khởi hành → đơn → yêu cầu.
// Không đọc req/res; SQL nằm trong src/models/.
const orderModel = require('../models/order.model');
const departureModel = require('../models/departure.model');
const changeRequestModel = require('../models/changeRequest.model');
const bookingService = require('./booking.service');
const { todayVN } = require('./tour.service');
const { appError, clean, toIntInRange, inTransaction } = require('./admin/helpers');

const LOAI = ['huy', 'doi'];
const REASON_MIN = 10;
const REASON_MAX = 500;

const fmtDate = (iso) => iso.split('-').reverse().join('/');

/* ================= Hàm thuần (có test) ================= */

/**
 * Kiểm tra dữ liệu khách gửi lên: { loai, ly_do, lich_moi_id (khi dời) }.
 * Sai → lỗi 400 kèm lỗi từng ô.
 * @returns {{loai:string, lyDo:string, lichMoiId:number|null}}
 */
function validateRequestBody(body = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (!LOAI.includes(b.loai)) throw appError(400, 'Loại yêu cầu không hợp lệ');
  const errors = {};

  const lyDo = clean(b.ly_do);
  if (lyDo.length < REASON_MIN || lyDo.length > REASON_MAX) {
    errors.ly_do = `Vui lòng nhập lý do từ ${REASON_MIN} đến ${REASON_MAX} ký tự`;
  }

  let lichMoiId = null;
  if (b.loai === 'doi') {
    lichMoiId = toIntInRange(b.lich_moi_id, 1, 4294967295);
    if (!lichMoiId) errors.lich_moi_id = 'Vui lòng chọn đợt khởi hành mới';
  }
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);
  return { loai: b.loai, lyDo, lichMoiId };
}

/**
 * Đợt có dời sang được không (BR-10): cùng tour, khác đợt hiện tại, mở bán, ngày đi sau hôm nay,
 * còn đủ chỗ cho cả đơn.
 */
function isMoveTarget(dep, order, today = todayVN()) {
  return Number(dep.tour_id) === Number(order.tour_id)
    && Number(dep.id) !== Number(order.lich_khoi_hanh_id)
    && dep.trang_thai === 'mo_ban'
    && dep.ngay_di > today
    && Number(dep.so_cho_trong) >= Number(order.so_nguoi);
}

/* ================= Nghiệp vụ ================= */

// Đơn của chính khách (mã sai / đơn người khác → 404)
async function findOwnOrder(maDon, userId) {
  if (typeof maDon !== 'string' || !/^TRK-[A-Z0-9]{8}$/.test(maDon)) throw appError(404, 'Không tìm thấy đơn');
  const order = await orderModel.findByMaDonForUser(maDon, userId);
  if (!order) throw appError(404, 'Không tìm thấy đơn');
  return order;
}

/**
 * Thông tin cho hộp thoại hủy/dời: số tiền đã thanh toán, có gửi được không, các đợt dời được.
 * GET /api/account/orders/:maDon/change-options
 */
async function getChangeOptions(maDon, userId) {
  const order = await findOwnOrder(maDon, userId);
  const pending = await changeRequestModel.hasPending(order.id);
  const blocker = bookingService.changeRequestBlocker(order, pending);

  let dots = [];
  if (!blocker && order.tour_trang_thai === 'hien') {
    const today = todayVN();
    const upcoming = await departureModel.findUpcomingWithSeats([order.tour_id]);
    dots = upcoming
      .filter((d) => isMoveTarget(d, order, today))
      .map((d) => ({ id: d.id, ngay_di: d.ngay_di, ngay_ve: d.ngay_ve, so_cho_trong: d.so_cho_trong }));
  }

  return {
    ma_don: order.ma_don,
    co_the_yeu_cau: !blocker,
    ly_do_khong_duoc: blocker,
    da_thanh_toan: Number(order.tong_tien),
    so_nguoi: Number(order.so_nguoi),
    dot_hien_tai: { id: order.lich_khoi_hanh_id, ngay_di: order.ngay_di, ngay_ve: order.ngay_ve },
    dot_co_the_doi: dots,
  };
}

/**
 * Khách gửi yêu cầu hủy/dời (BR-10). 1 transaction:
 * khóa đợt (cả đợt mới nếu dời, theo id tăng dần) → khóa đơn → kiểm tra lại → lưu yêu cầu
 * → changeOrderStatus(da_xac_nhan → yeu_cau_huy_doi). Chỗ vẫn được giữ trong lúc chờ (BR-01).
 * POST /api/account/orders/:maDon/change-request
 */
async function submitRequest(maDon, userId, body) {
  const input = validateRequestBody(body);
  const order = await findOwnOrder(maDon, userId);

  const depIds = [order.lich_khoi_hanh_id];
  if (input.lichMoiId && input.lichMoiId !== order.lich_khoi_hanh_id) depIds.push(input.lichMoiId);
  depIds.sort((a, b) => a - b); // khóa theo thứ tự id tăng dần để 2 giao dịch không chờ nhau mãi (deadlock)

  await inTransaction(async (conn) => {
    for (const id of depIds) await departureModel.lockById(id, conn);
    const locked = await orderModel.lockById(order.id, conn);
    // Đơn vừa được dời ở nơi khác (khác đợt đã khóa) → báo tải lại
    if (locked.lich_khoi_hanh_id !== order.lich_khoi_hanh_id) {
      throw appError(409, 'Đơn vừa được cập nhật, vui lòng tải lại trang');
    }
    const current = await departureModel.findByIdWithTour(order.lich_khoi_hanh_id, conn);
    const blocker = bookingService.changeRequestBlocker(
      { trang_thai: locked.trang_thai, ngay_di: current.ngay_di },
      await changeRequestModel.hasPending(order.id, conn)
    );
    if (blocker) throw appError(409, blocker);

    let note = 'Khách gửi yêu cầu hủy đơn';
    if (input.loai === 'doi') {
      if (input.lichMoiId === order.lich_khoi_hanh_id) {
        throw appError(400, 'Vui lòng chọn đợt khác đợt hiện tại', { lich_moi_id: 'Vui lòng chọn đợt khác đợt hiện tại' });
      }
      const target = await departureModel.findByIdWithTour(input.lichMoiId, conn);
      if (!target || target.tour_id !== current.tour_id) {
        throw appError(400, 'Chỉ dời được sang đợt khác của cùng tour', { lich_moi_id: 'Chỉ dời được sang đợt khác của cùng tour' });
      }
      // Cùng kiểm tra như lúc đặt mới: tour đang hiện, đợt mở bán, ngày đi sau hôm nay, đủ chỗ cho cả đơn
      bookingService.assertDepartureBookable(target, Number(locked.so_nguoi));
      note = `Khách gửi yêu cầu dời sang đợt ${fmtDate(target.ngay_di)}`;
    }

    await changeRequestModel.create({
      donDatId: order.id, loai: input.loai, lyDo: input.lyDo, lichMoiId: input.lichMoiId,
    }, conn);
    await bookingService.changeOrderStatus(order.id, 'yeu_cau_huy_doi', userId, { conn, note });
  });

  return bookingService.getOrderForUser(order.ma_don, userId);
}

module.exports = {
  // hàm thuần (test)
  validateRequestBody, isMoveTarget, REASON_MIN, REASON_MAX,
  // nghiệp vụ
  getChangeOptions, submitRequest,
};
