// Nghiệp vụ tài khoản: đăng ký, đăng nhập (khóa khi sai nhiều lần), quên / đặt lại mật khẩu.
// Quy tắc: BR-09 trong docs/BUSINESS_RULES.md.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const env = require('../config/env');
const { pool } = require('../config/db');
const userModel = require('../models/user.model');
const passwordResetModel = require('../models/passwordReset.model');
const mailService = require('./mail.service');
const { isEmail, isPhone, isStrongPassword } = require('../utils/validators');

const BCRYPT_COST = 10;

// Câu báo lỗi dùng chung – KHÔNG cho biết email/SĐT có tồn tại hay không
const MSG_WRONG_LOGIN = 'Email/số điện thoại hoặc mật khẩu không đúng';
const MSG_FORGOT_SENT = 'Nếu email có trong hệ thống, chúng tôi đã gửi link đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (link có hiệu lực 30 phút).';
const MSG_BAD_TOKEN = 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn';
const MSG_PASSWORD_RULE = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';

// Chuỗi bcrypt "giả": khi không tìm thấy tài khoản vẫn so sánh với chuỗi này
// để thời gian trả lời giống như khi có tài khoản (không đoán được email nào tồn tại).
const DUMMY_HASH = bcrypt.hashSync('khong-phai-mat-khau-that', BCRYPT_COST);

// Tạo lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form)
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

// Chuẩn hóa chuỗi: bỏ khoảng trắng đầu/cuối; không phải chuỗi thì thành ''
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/** SHA-256 của token (dạng hex 64 ký tự) – chỉ lưu giá trị này vào CSDL. */
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// Thông tin người dùng lưu trong session và trả cho /api/auth/me.
// phai_doi_mat_khau = true: đang dùng mật khẩu tạm do quản trị cấp (F17) → trang chuyển sang /doi-mat-khau.
const toSessionUser = (u) => ({
  id: u.id,
  ho_ten: u.ho_ten,
  vai_tro: u.vai_tro,
  phai_doi_mat_khau: Number(u.phai_doi_mat_khau) === 1,
});

/* ---------------- Đăng ký (F05) ---------------- */

/** Kiểm tra dữ liệu form đăng ký. Trả { data, errors } (errors rỗng nếu hợp lệ). */
function validateRegister(body = {}) {
  const data = {
    hoTen: clean(body.ho_ten).replace(/\s+/g, ' '),
    email: clean(body.email).toLowerCase(),
    soDienThoai: clean(body.so_dien_thoai).replace(/[\s.]/g, ''),
    matKhau: typeof body.mat_khau === 'string' ? body.mat_khau : '',
  };
  const errors = {};
  if (data.hoTen.length < 2 || data.hoTen.length > 100) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
  if (!isEmail(data.email)) errors.email = 'Email không hợp lệ';
  if (!isPhone(data.soDienThoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
  if (!isStrongPassword(data.matKhau)) errors.mat_khau = MSG_PASSWORD_RULE;
  return { data, errors };
}

/** Đăng ký tài khoản khách. Trả thông tin để lưu vào session (tự đăng nhập). */
async function register(body) {
  const { data, errors } = validateRegister(body);
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  const exists = await userModel.existsEmailOrPhone(data.email, data.soDienThoai);
  if (exists.email || exists.phone) {
    const fieldErrors = {};
    if (exists.email) fieldErrors.email = 'Email đã được sử dụng';
    if (exists.phone) fieldErrors.so_dien_thoai = 'Số điện thoại đã được sử dụng';
    throw appError(409, 'Email hoặc số điện thoại đã được sử dụng', fieldErrors);
  }

  const matKhauHash = await bcrypt.hash(data.matKhau, BCRYPT_COST);
  let id;
  try {
    id = await userModel.create({ ...data, matKhauHash });
  } catch (err) {
    // Hai người đăng ký cùng email/SĐT đúng cùng lúc → CSDL chặn bằng UNIQUE
    if (err.code === 'ER_DUP_ENTRY') throw appError(409, 'Email hoặc số điện thoại đã được sử dụng');
    throw err;
  }
  return { id, ho_ten: data.hoTen, vai_tro: 'khach', phai_doi_mat_khau: false };
}

/* ---------------- Đăng nhập (F06, BR-09) ---------------- */

/** Đăng nhập bằng email hoặc số điện thoại. Trả thông tin để lưu vào session. */
async function login(body = {}) {
  const taiKhoan = clean(body.tai_khoan).toLowerCase();
  const matKhau = typeof body.mat_khau === 'string' ? body.mat_khau : '';
  if (!taiKhoan || !matKhau) {
    throw appError(400, 'Vui lòng nhập email/số điện thoại và mật khẩu');
  }

  const user = await userModel.findByEmailOrPhone(taiKhoan);
  // Luôn chạy bcrypt.compare (với chuỗi giả khi không có tài khoản) để thời gian trả lời như nhau
  const passwordOk = await bcrypt.compare(matKhau, user ? user.mat_khau : DUMMY_HASH);
  if (!user) throw appError(401, MSG_WRONG_LOGIN);

  // Tài khoản bị quản trị khóa
  if (user.trang_thai === 'khoa') {
    throw appError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ Trekaholic để được hỗ trợ.');
  }
  // Đang trong 15 phút khóa do sai nhiều lần (kể cả nhập đúng cũng chưa cho vào)
  if (Number(user.dang_bi_khoa) === 1) {
    throw appError(403, `Bạn đã nhập sai quá ${env.loginMaxFail} lần. Vui lòng thử lại sau ${env.loginLockMinutes} phút hoặc dùng "Quên mật khẩu".`);
  }

  if (!passwordOk) {
    const failCount = await userModel.increaseFailedLogin(user.id);
    if (failCount >= env.loginMaxFail) {
      await userModel.lockUntil(user.id, env.loginLockMinutes);
      throw appError(403, `Bạn đã nhập sai quá ${env.loginMaxFail} lần. Vui lòng thử lại sau ${env.loginLockMinutes} phút hoặc dùng "Quên mật khẩu".`);
    }
    throw appError(401, MSG_WRONG_LOGIN);
  }

  // Đúng mật khẩu: xóa bộ đếm sai
  if (user.so_lan_sai > 0 || user.khoa_den) await userModel.resetFailedLogin(user.id);
  return toSessionUser(user);
}

/* ---------------- Quên / đặt lại mật khẩu (F06, BR-09) ---------------- */

/** Tài khoản còn được nhận thêm link đặt lại mật khẩu không (giới hạn theo email – L09). */
function canSendResetLink(recentCount, max = env.resetMaxPerUser) {
  return recentCount < max;
}

/**
 * Gửi link đặt lại mật khẩu. Luôn trả CÙNG một câu thông báo dù email có tồn tại hay không.
 * Chống dò email (cập nhật 2026-12-27):
 *  - Mỗi tài khoản tối đa 3 link / 60 phút; quá thì KHÔNG gửi thêm nhưng vẫn trả câu thông báo chung.
 *  - Email được gửi chạy nền (không chờ), để email có thật không trả lời chậm hơn email không tồn tại.
 * Giới hạn theo IP/phiên (5 lần / 15 phút → 429) nằm ở route (rateLimit.js).
 */
async function requestPasswordReset(body = {}) {
  const email = clean(body.email).toLowerCase();
  if (!isEmail(email)) throw appError(400, 'Email không hợp lệ', { email: 'Email không hợp lệ' });

  const user = await userModel.findByEmail(email);
  if (!user || user.trang_thai !== 'hoat_dong') return MSG_FORGOT_SENT;

  const recentCount = await passwordResetModel.countRecentOfUser(user.id, env.resetWindowMinutes);
  if (!canSendResetLink(recentCount)) return MSG_FORGOT_SENT; // đã gửi đủ số link, không gửi thêm

  // Token ngẫu nhiên 32 byte; CSDL chỉ lưu SHA-256 của token
  const token = crypto.randomBytes(32).toString('hex');
  await passwordResetModel.invalidateAllOfUser(user.id); // link cũ (nếu có) hết hiệu lực
  await passwordResetModel.create(user.id, hashToken(token), env.resetMinutes);

  const link = `${env.appUrl}/dat-lai-mat-khau?token=${token}`;
  // Không dùng await: sendMail tự bắt lỗi gửi (trả false), .catch() chỉ để chắc không có lỗi bị bỏ sót
  mailService.sendMail({
    to: user.email,
    subject: 'Trekaholic – Đặt lại mật khẩu',
    text: `Chào ${user.ho_ten},\n\nBạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản Trekaholic.\n`
      + `Mở link sau để đặt mật khẩu mới (hiệu lực ${env.resetMinutes} phút, chỉ dùng được 1 lần):\n${link}\n\n`
      + 'Nếu bạn không yêu cầu, hãy bỏ qua email này.',
    html: `<p>Chào ${escapeHtml(user.ho_ten)},</p>`
      + '<p>Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản Trekaholic.</p>'
      + `<p><a href="${link}">Bấm vào đây để đặt mật khẩu mới</a> (hiệu lực ${env.resetMinutes} phút, chỉ dùng được 1 lần).</p>`
      + '<p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>',
  }).catch((err) => console.error('[Lỗi gửi email đặt lại mật khẩu]', err.message));

  return MSG_FORGOT_SENT;
}

/** Đặt mật khẩu mới bằng token trong link. Token chỉ dùng được 1 lần. */
async function resetPassword(body = {}) {
  const token = clean(body.token);
  const matKhau = typeof body.mat_khau === 'string' ? body.mat_khau : '';
  if (!/^[a-f0-9]{64}$/.test(token)) throw appError(400, MSG_BAD_TOKEN);
  if (!isStrongPassword(matKhau)) throw appError(400, MSG_PASSWORD_RULE, { mat_khau: MSG_PASSWORD_RULE });

  // Băm mật khẩu trước khi mở transaction để giữ khóa dòng thật ngắn
  const matKhauHash = await bcrypt.hash(matKhau, BCRYPT_COST);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const row = await passwordResetModel.findValidByHash(hashToken(token), conn);
    if (!row) {
      await conn.rollback();
      throw appError(400, MSG_BAD_TOKEN);
    }
    await userModel.updatePassword(row.nguoi_dung_id, matKhauHash, conn);
    await userModel.resetFailedLogin(row.nguoi_dung_id, conn);       // mở khóa đăng nhập do sai nhiều lần
    await passwordResetModel.invalidateAllOfUser(row.nguoi_dung_id, conn); // token này + các token khác
    await conn.commit();
  } catch (err) {
    if (!err.status) await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

/* ---------------- Kiểm tra phiên ở mỗi request (F24) ---------------- */

/**
 * Đọc lại tài khoản đang lưu trong phiên từ CSDL.
 * Trả null khi tài khoản không còn hoặc đã bị khóa (middleware sẽ hủy phiên → đăng xuất ngay).
 * Trả thông tin phiên MỚI (họ tên, vai trò có thể vừa được quản trị đổi).
 */
async function getSessionUser(userId) {
  const user = await userModel.findById(userId);
  if (!user || user.trang_thai === 'khoa') return null;
  return toSessionUser(user);
}

// Thoát ký tự HTML khi chèn tên người dùng vào nội dung email
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = {
  register, login, requestPasswordReset, resetPassword, getSessionUser,
  // xuất thêm để test
  validateRegister, hashToken, escapeHtml, toSessionUser, canSendResetLink,
};
