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

/** Định dạng tiền: 3290000 → "3.290.000đ" (chỉ để hiển thị). */
function formatVND(amount) {
  return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
}
