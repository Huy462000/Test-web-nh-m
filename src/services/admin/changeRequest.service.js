// Nghiệp vụ nhân viên xử lý yêu cầu hủy/dời (F32, BR-10, BR-02) – cả Quản trị và Điều hành.
//   - Duyệt hủy: yeu_cau_huy_doi → can_hoan_tien (chỗ được trả lại ngay vì BR-01 không tính đơn này).
//   - Duyệt dời: khóa CẢ 2 đợt (id tăng dần) → kiểm tra đợt mới còn đủ chỗ → gắn đơn sang đợt mới
//     → yeu_cau_huy_doi → da_xac_nhan. Giá giữ nguyên (quyết định 2026-12-27).
//   - Từ chối: bắt buộc lý do → da_xac_nhan.
//   - Đổi trạng thái CHỈ qua bookingService.changeOrderStatus (ghi nhat_ky_don).
//   - Email kết quả gửi SAU khi commit; lỗi gửi mail không làm hỏng thao tác.
// Thứ tự khóa: đợt khởi hành → yêu cầu → đơn (giống hủy cả đợt: đợt → đơn → yêu cầu; đợt luôn khóa trước nên không chờ vòng).
// Không đọc req/res; SQL nằm trong src/models/.
const orderModel = require('../../models/order.model');
const departureModel = require('../../models/departure.model');
const changeRequestModel = require('../../models/changeRequest.model');
const bookingService = require('../booking.service');
const mailService = require('../mail.service');
const { formatVND } = require('../../utils/money');
const {
  appError, toIntInRange, clean, has, parsePage, pageResult, inTransaction,
} = require('./helpers');

const PER_PAGE = 20;
const TRANG_THAI = ['cho_xu_ly', 'dong_y', 'tu_choi'];
const LOAI = ['huy', 'doi'];
const NOTE_MAX = 200;       // ghi chú nhật ký tối đa 255 ký tự, chừa chỗ cho phần chữ đứng trước
const REJECT_MIN = 5;

const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

/* ================= Hàm thuần (có test) ================= */

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy yêu cầu');
  return id;
}

function parseListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const f = { trangThai: null, loai: null };
  if (has(query.trang_thai)) {
    if (!TRANG_THAI.includes(query.trang_thai)) throw bad();
    f.trangThai = query.trang_thai;
  }
  if (has(query.loai)) {
    if (!LOAI.includes(query.loai)) throw bad();
    f.loai = query.loai;
  }
  return Object.assign(f, parsePage(query.page, PER_PAGE));
}

/** Ghi chú khi duyệt: không bắt buộc, tối đa NOTE_MAX ký tự. */
function parseApproveNote(body = {}) {
  const note = clean(body && body.ghi_chu);
  if (note.length > NOTE_MAX) {
    const msg = `Ghi chú tối đa ${NOTE_MAX} ký tự`;
    throw appError(400, msg, { ghi_chu: msg });
  }
  return note;
}

/** Lý do từ chối: bắt buộc REJECT_MIN–NOTE_MAX ký tự. */
function parseRejectReason(body = {}) {
  const reason = clean(body && body.ly_do);
  if (reason.length < REJECT_MIN || reason.length > NOTE_MAX) {
    const msg = `Vui lòng nhập lý do từ chối (${REJECT_MIN}–${NOTE_MAX} ký tự)`;
    throw appError(400, msg, { ly_do: msg });
  }
  return reason;
}

/** Nội dung email kết quả gửi khách (chữ thường, không HTML). kind: 'huy' | 'doi' | 'tu_choi' */
function buildResultEmail(r, kind, note) {
  const lines = [`Chào ${r.khach},`, ''];
  const head = `Yêu cầu ${r.loai === 'huy' ? 'hủy' : 'dời ngày'} cho đơn ${r.ma_don} (tour "${r.ten_tour}", khởi hành ${fmtDate(r.ngay_di)})`;
  if (kind === 'huy') {
    lines.push(
      `${head} đã được đồng ý.`,
      `Số tiền bạn đã thanh toán: ${formatVND(r.tong_tien)}.`,
      'Đơn chuyển sang "Chờ hoàn tiền". Nhân viên Trekaholic sẽ liên hệ để trao đổi mức hoàn và chuyển khoản cho bạn.'
    );
  } else if (kind === 'doi') {
    lines.push(
      `${head} đã được đồng ý.`,
      `Ngày khởi hành mới: ${fmtDate(r.lich_moi_ngay_di)} – ${fmtDate(r.lich_moi_ngay_ve)}. Số tiền đã thanh toán giữ nguyên.`
    );
  } else {
    lines.push(`${head} chưa được chấp nhận.`, 'Đơn của bạn vẫn giữ nguyên như trước (Đã xác nhận).');
  }
  if (note) lines.push(kind === 'tu_choi' ? `Lý do: ${note}` : `Ghi chú: ${note}`);
  lines.push('', 'Bạn xem lại đơn trong mục "Đơn hàng của tôi" trên website.', 'Trekaholic');
  return { subject: `[Trekaholic] Kết quả yêu cầu ${r.loai === 'huy' ? 'hủy' : 'dời'} – đơn ${r.ma_don}`, text: lines.join('\n') };
}

// Bỏ các id nội bộ không cần cho trang
function toView(r) {
  const { don_dat_id: _d, nguoi_xu_ly_id: _n, ...rest } = r;
  return { ...rest, co_the_xu_ly: r.trang_thai === 'cho_xu_ly' };
}

/* ================= Nghiệp vụ ================= */

async function listRequests(query) {
  const f = parseListQuery(query);
  const [items, total, pending] = await Promise.all([
    changeRequestModel.findAdminList(f),
    changeRequestModel.countAdminList(f),
    changeRequestModel.countPending(),
  ]);
  return { ...pageResult(items.map(toView), total, f), so_cho_xu_ly: pending };
}

/** Chi tiết 1 yêu cầu; dời thì kèm tình trạng chỗ của đợt mới ngay lúc này. */
async function getRequest(idParam) {
  const r = await changeRequestModel.findAdminById(parseId(idParam));
  if (!r) throw appError(404, 'Không tìm thấy yêu cầu');
  const view = toView(r);
  if (r.loai === 'doi' && r.lich_moi_id) {
    const dep = await departureModel.findByIdWithTour(r.lich_moi_id);
    view.dot_moi = dep ? { trang_thai: dep.trang_thai, so_cho_trong: dep.so_cho_trong } : null;
  }
  return view;
}

/**
 * Mở transaction và khóa đúng thứ tự cho 1 yêu cầu đang chờ, rồi gọi fn(conn, req, order).
 * Lỗi 409 khi yêu cầu đã được người khác xử lý hoặc đơn vừa đổi đợt.
 */
async function withLockedRequest(id, fn) {
  const r = await changeRequestModel.findAdminById(id);
  if (!r) throw appError(404, 'Không tìm thấy yêu cầu');
  if (r.trang_thai !== 'cho_xu_ly') throw appError(409, 'Yêu cầu này đã được xử lý');

  const depIds = [r.lich_khoi_hanh_id];
  if (r.loai === 'doi' && r.lich_moi_id && r.lich_moi_id !== r.lich_khoi_hanh_id) depIds.push(r.lich_moi_id);
  depIds.sort((a, b) => a - b);

  await inTransaction(async (conn) => {
    for (const depId of depIds) await departureModel.lockById(depId, conn);
    const locked = await changeRequestModel.lockById(id, conn);
    if (!locked || locked.trang_thai !== 'cho_xu_ly') throw appError(409, 'Yêu cầu này đã được xử lý');
    const order = await orderModel.lockById(locked.don_dat_id, conn);
    if (order.lich_khoi_hanh_id !== r.lich_khoi_hanh_id || order.trang_thai !== 'yeu_cau_huy_doi') {
      throw appError(409, 'Đơn vừa được cập nhật, vui lòng tải lại trang');
    }
    await fn(conn, r, order);
  });
  return r;
}

/** Duyệt yêu cầu. POST /api/admin/requests/:id/approve { ghi_chu? } */
async function approve(idParam, body, actorId) {
  const id = parseId(idParam);
  const note = parseApproveNote(body);
  const withNote = (text) => (note ? `${text}. ${note}` : text);

  const r = await withLockedRequest(id, async (conn, req, order) => {
    if (req.loai === 'huy') {
      await bookingService.changeOrderStatus(order.id, 'can_hoan_tien', actorId, { conn, note: withNote('Duyệt yêu cầu hủy') });
    } else {
      // Đếm lại chỗ của đợt mới SAU khi đã khóa (đơn này đang nằm ở đợt cũ nên không bị tính vào đợt mới)
      const target = await departureModel.findByIdWithTour(req.lich_moi_id, conn);
      if (!target || target.tour_id !== req.tour_id) throw appError(409, 'Đợt muốn dời không còn hợp lệ. Hãy từ chối và báo khách chọn đợt khác.');
      try {
        bookingService.assertDepartureBookable(target, Number(order.so_nguoi));
      } catch (err) {
        throw appError(409, `${err.message}. Hãy từ chối yêu cầu và báo khách chọn đợt khác.`);
      }
      await orderModel.moveToDeparture(order.id, target.id, conn);
      await bookingService.changeOrderStatus(order.id, 'da_xac_nhan', actorId, {
        conn, note: withNote(`Duyệt dời từ đợt ${fmtDate(req.ngay_di)} sang ${fmtDate(target.ngay_di)}`),
      });
    }
    await changeRequestModel.markProcessed(id, { trangThai: 'dong_y', ghiChu: note, nguoiXuLyId: actorId }, conn);
  });

  await mailService.sendMail({ to: r.email, ...buildResultEmail(r, r.loai, note) });
  return getRequest(id);
}

/** Từ chối yêu cầu. POST /api/admin/requests/:id/reject { ly_do } */
async function reject(idParam, body, actorId) {
  const id = parseId(idParam);
  const reason = parseRejectReason(body);

  const r = await withLockedRequest(id, async (conn, req, order) => {
    await bookingService.changeOrderStatus(order.id, 'da_xac_nhan', actorId, {
      conn, note: `Từ chối yêu cầu ${req.loai === 'huy' ? 'hủy' : 'dời'}: ${reason}`,
    });
    await changeRequestModel.markProcessed(id, { trangThai: 'tu_choi', ghiChu: reason, nguoiXuLyId: actorId }, conn);
  });

  await mailService.sendMail({ to: r.email, ...buildResultEmail(r, 'tu_choi', reason) });
  return getRequest(id);
}

module.exports = {
  // hàm thuần (test)
  parseListQuery, parseApproveNote, parseRejectReason, buildResultEmail,
  // nghiệp vụ
  listRequests, getRequest, approve, reject,
};
