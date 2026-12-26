// Bọc hàm controller trang quản trị: lỗi nghiệp vụ (status 4xx) → JSON lỗi;
// lỗi khác (CSDL…) ném tiếp để errorHandler trả 500.
const { sendError } = require('../../utils/response');

const wrap = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (err) {
    if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
    throw err;
  }
};

module.exports = wrap;
