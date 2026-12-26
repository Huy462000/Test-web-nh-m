// Nghiệp vụ giỏ hàng (BR-08): giỏ nằm trong req.session.cart, chỉ chứa 1 tour.
// Giỏ CHƯA giữ chỗ; chỉ giữ chỗ khi bấm "Xác nhận đặt tour" (booking.service.createOrder).
// Service không đọc req/res: controller truyền giỏ hiện tại vào và lưu giỏ mới vào session.
const env = require('../config/env');
const departureModel = require('../models/departure.model');
const gearModel = require('../models/gear.model');
const bookingService = require('./booking.service');

/** Danh sách trang bị đang cho thuê (GET /api/gear). */
function listGear() {
  return gearModel.findVisible();
}

/**
 * Thêm / sửa giỏ (PUT /api/cart): kiểm tra dữ liệu, đợt còn nhận đặt, đủ chỗ, trang bị còn cho thuê.
 * @param {object|undefined} currentCart giỏ đang có trong session
 * @param {object} body lựa chọn khách gửi lên
 * @returns {Promise<{cart:object, da_thay_tour:boolean}>} cart = giỏ mới để lưu vào session
 */
async function setCart(currentCart, body) {
  const sel = bookingService.validateSelection(body);

  const dep = await departureModel.findByIdWithTour(sel.lich_khoi_hanh_id);
  bookingService.assertDepartureBookable(dep, sel.so_nguoi);

  const gearRows = await gearModel.findVisibleByIds(sel.trang_bi.map((g) => g.trang_bi_id));
  if (bookingService.matchGear(sel.trang_bi, gearRows).missing.length) {
    const err = new Error('Trang bị đã chọn không còn cho thuê');
    err.status = 400;
    throw err;
  }

  // Giỏ chỉ có 1 tour: chọn đợt khác thì giỏ cũ bị thay (trang báo cho khách biết)
  const daThayTour = Boolean(currentCart && currentCart.lich_khoi_hanh_id !== sel.lich_khoi_hanh_id);
  return { cart: sel, da_thay_tour: daThayTour };
}

/**
 * Nội dung giỏ để hiển thị (GET /api/cart). Mọi số tiền do server tính (BR-03, BR-04).
 * @param {object|undefined} cart giỏ trong session
 * @param {number|null} userId người đang đăng nhập (null = khách) – chỉ khách cũ đã đăng nhập mới thấy giảm giá
 * @returns {Promise<object|null>} null khi giỏ trống hoặc đợt không còn tồn tại
 */
async function getCartView(cart, userId) {
  if (!cart) return null;
  let sel;
  try {
    sel = bookingService.validateSelection(cart);
  } catch {
    return null; // dữ liệu giỏ hỏng → coi như giỏ trống
  }

  const dep = await departureModel.findByIdWithTour(sel.lich_khoi_hanh_id);
  if (!dep) return null;

  const [allGear, loyal] = await Promise.all([gearModel.findVisible(), bookingService.isLoyalCustomer(userId)]);
  const { items, missing } = bookingService.matchGear(sel.trang_bi, allGear);

  const price = bookingService.calcPrice({
    donGiaVe: sel.hang_ve === 'tu_tuc' ? dep.gia_tu_tuc : dep.gia_tron_goi,
    soNguoi: sel.so_nguoi,
    gear: items,
    loyal,
  });

  // Cảnh báo: đợt không còn nhận đặt / không đủ chỗ / trang bị ngừng cho thuê
  let canhBao = null;
  let datDuoc = true;
  try {
    bookingService.assertDepartureBookable(dep, sel.so_nguoi);
  } catch (err) {
    datDuoc = false;
    canhBao = err.message + '. Vui lòng chọn lại đợt hoặc số người.';
  }
  if (datDuoc && missing.length) {
    datDuoc = false;
    canhBao = 'Một số trang bị không còn cho thuê. Vui lòng bấm "Cập nhật" để bỏ khỏi giỏ.';
  }

  return {
    lich_khoi_hanh_id: sel.lich_khoi_hanh_id,
    hang_ve: sel.hang_ve,
    so_nguoi: sel.so_nguoi,
    tour: {
      slug: dep.slug, ten_tour: dep.ten_tour, tinh: dep.tinh, cap_do: dep.cap_do,
      thoi_luong: dep.thoi_luong, anh_dai_dien: dep.anh_dai_dien,
    },
    dot: {
      id: dep.id, ngay_di: dep.ngay_di, ngay_ve: dep.ngay_ve, trang_thai: dep.trang_thai,
      so_cho_trong: dep.so_cho_trong, gia_tron_goi: dep.gia_tron_goi, gia_tu_tuc: dep.gia_tu_tuc,
    },
    trang_bi: items.map((g) => ({ ...g, thanh_tien: g.gia_thue * g.so_luong })),
    ...price,
    phan_tram_uu_dai: price.giam_gia > 0 ? env.loyaltyDiscountPercent : 0,
    dat_duoc: datDuoc,
    canh_bao: canhBao,
    trang_bi_co_the_thue: allGear,
  };
}

module.exports = { listGear, setCart, getCartView };
