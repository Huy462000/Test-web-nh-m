/* =========================================================
   api.js – gọi API của Trekaholic bằng fetch (dùng chung cho mọi trang)
   Xem quy ước ở docs/ARCHITECTURE.md mục 9.
   ========================================================= */

/**
 * Gọi một API và trả về phần "data" khi thành công.
 * Ví dụ:
 *   const tours = await api('/api/tours?cap_do=de');
 *   await api('/api/auth/login', { method: 'POST', body: { email, mat_khau } });
 * Khi API trả {"success": false, "message": "..."} thì hàm ném lỗi:
 *   error.status  – mã HTTP (400, 401, 403, 404, 409, 500)
 *   error.message – câu báo lỗi tiếng Việt để hiện cho người dùng
 */
async function api(path, options = {}) {
  const fetchOptions = {
    method: options.method || 'GET',
    credentials: 'same-origin',          // gửi kèm cookie phiên đăng nhập
    headers: { Accept: 'application/json' },
  };
  if (options.body !== undefined) {
    // API ghi dữ liệu chỉ nhận JSON (chống CSRF – ARCHITECTURE.md mục 6)
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(path, fetchOptions);
  } catch {
    throw makeApiError(0, 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.');
  }

  let json = null;
  try {
    json = await response.json();
  } catch {
    // Máy chủ không trả JSON (hiếm gặp)
  }

  if (!response.ok || !json || json.success !== true) {
    const message = (json && json.message) || 'Có lỗi xảy ra, vui lòng thử lại.';
    throw makeApiError(response.status, message, json && json.errors);
  }
  return json.data;
}

function makeApiError(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  error.errors = errors || null;
  return error;
}

/**
 * Lấy người dùng đang đăng nhập; chưa đăng nhập thì chuyển sang trang đăng nhập
 * và quay lại trang hiện tại sau khi đăng nhập xong.
 * Lưu ý: chỉ dùng để HIỂN THỊ. Quyền thật luôn do API kiểm tra.
 */
async function requireLogin() {
  try {
    return await api('/api/auth/me');
  } catch (error) {
    if (error.status === 401) {
      const next = location.pathname + location.search;
      location.href = '/dang-nhap?next=' + encodeURIComponent(next);
      return new Promise(() => {}); // dừng lại, chờ trình duyệt chuyển trang
    }
    throw error;
  }
}

/**
 * Tài khoản đang dùng mật khẩu tạm do quản trị cấp (F17) → chuyển sang /doi-mat-khau,
 * kèm ?next= là trang đang đứng để đổi xong quay lại. Trả true nếu đã chuyển trang.
 * Chỉ để tiện người dùng; server vẫn tự chặn API (middleware requirePasswordChange).
 */
function redirectIfMustChangePassword(user, next) {
  if (!user || !user.phai_doi_mat_khau) return false;
  if (/^\/doi-mat-khau(\.html)?$/.test(location.pathname)) return false;
  const target = next || location.pathname + location.search;
  location.replace('/doi-mat-khau?next=' + encodeURIComponent(target));
  return true;
}

/** Định dạng tiền: 3290000 → "3.290.000đ" (chỉ để hiển thị). */
function formatVND(amount) {
  return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
}

/* ---------- Hàm hiển thị dùng chung (chỉ để HIỂN THỊ) ---------- */

/** Nhãn tiếng Việt cho các giá trị ENUM trả về từ API. */
const LABELS = {
  loai_hinh: { trekking: 'Trekking', hiking: 'Hiking', camping: 'Cắm trại' },
  mien: { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam' },
  cap_do: { de: 'Dễ', trung_binh: 'Trung bình', kho: 'Khó' },
  trang_thai_dot: { mo_ban: 'Mở bán', dong: 'Tạm đóng', hoan: 'Hoãn', huy: 'Đã hủy' },
  // Trạng thái đơn (BR-02) – CSS màu: .acc-status.is-<giá trị> (account.css), .bk-status.is-<giá trị> (booking.css)
  trang_thai_don: {
    cho_thanh_toan: 'Chờ thanh toán',
    da_xac_nhan: 'Đã xác nhận',
    het_han: 'Hết hạn giữ chỗ',
    da_huy: 'Đã hủy',
    yeu_cau_huy_doi: 'Yêu cầu hủy/dời',
    can_hoan_tien: 'Chờ hoàn tiền',
    da_hoan_tien: 'Đã hoàn tiền',
    hoan_thanh: 'Hoàn thành',
  },
  hang_ve: { tron_goi: 'Trọn gói (có xe đưa đón)', tu_tuc: 'Tự túc di chuyển' },
};

/** '2026-12-26 10:54:23' → '10:54 26/12/2026' (giờ trả từ API, đã là giờ Việt Nam). */
function formatDateTime(s) {
  return s ? `${String(s).slice(11, 16)} ${formatDate(String(s).slice(0, 10))}` : '';
}

/** Ngày từ API '2027-01-09' → '09/01/2027' (hoặc '09/01' khi short = true). */
function formatDate(isoDate, short = false) {
  if (!isoDate) return '';
  const [y, m, d] = String(isoDate).slice(0, 10).split('-');
  return short ? `${d}/${m}` : `${d}/${m}/${y}`;
}

/** Số có dấu chấm ngăn cách: 1300 → "1.300". */
function formatNumber(n) {
  return Number(n || 0).toLocaleString('vi-VN');
}

/**
 * Tạo phần tử HTML an toàn: chữ luôn gán bằng textContent (không dùng innerHTML với dữ liệu API).
 * Ví dụ: el('span', 'tag', tour.tinh)
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

/** Hiện thông báo lỗi (alert Bootstrap) vào khung `container`, thay nội dung cũ. */
/**
 * Dòng điểm đánh giá trên thẻ tour (F15): "★ 4,8 (12 đánh giá)" theo .tour-rating của bản nháp.
 * Tour chưa có đánh giá → trả về null (không hiện dòng nào). Điểm do server tính.
 */
function tourRating(tour, className = 'tour-rating') {
  if (!tour || !(tour.so_danh_gia > 0)) return null;
  const box = el('div', className);
  const score = Number(tour.diem_tb).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  box.append(el('span', null, '★'), document.createTextNode(score + ' '), el('small', null, '(' + tour.so_danh_gia + ' đánh giá)'));
  box.setAttribute('aria-label', 'Điểm đánh giá ' + score + ' trên 5, ' + tour.so_danh_gia + ' đánh giá');
  return box;
}

function showAlert(container, message, type = 'danger') {
  if (!container) return;
  container.textContent = '';
  const box = el('div', `alert alert-${type}`, message);
  box.setAttribute('role', 'alert');
  container.appendChild(box);
}
