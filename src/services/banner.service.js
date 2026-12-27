// Banner trang chủ – phía khách (F35, BR-12): banner đang bật, có ảnh, trong thời gian hiển thị.
// Không đọc req/res; SQL nằm trong src/models/.
const bannerModel = require('../models/banner.model');

const MAX_ACTIVE = 5; // trang chủ hiện tối đa 5 slide

/**
 * Liên kết banner chỉ nhận đường dẫn NỘI BỘ (quyết định 2026-12-27, giống ?next= của BR-09):
 * bắt đầu bằng "/", không bắt đầu bằng "//" hay "/\", không có khoảng trắng / ký tự điều khiển / "\".
 */
function isInternalLink(value) {
  return typeof value === 'string' && value.length >= 1 && value.length <= 255
    && value.startsWith('/') && !value.startsWith('//')
    && !/[\s\\\u0000-\u001f\u007f]/.test(value);
}

/** GET /api/banners – lọc lại liên kết lần nữa cho chắc trước khi đưa lên trang. */
async function listActiveBanners() {
  const rows = await bannerModel.findActive(MAX_ACTIVE);
  return rows.filter((b) => isInternalLink(b.lien_ket)).map((b) => ({
    id: b.id, tieu_de: b.tieu_de, phu_de: b.phu_de, mo_ta: b.mo_ta,
    anh: b.anh, lien_ket: b.lien_ket, chu_nut: b.chu_nut,
  }));
}

module.exports = { isInternalLink, listActiveBanners, MAX_ACTIVE };
