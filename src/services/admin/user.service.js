// Nghiệp vụ quản lý người dùng ở trang quản trị – CHỈ Quản trị
// (F17 tạo tài khoản nhân viên + đổi vai trò, F24 khóa tài khoản).
// Quy tắc:
//   - Tài khoản nhân viên mới (dieu_hanh / quan_tri / marketing) nhận MẬT KHẨU TẠM do hệ thống sinh, chỉ trả về 1 lần
//     (không lưu bản rõ, không ghi log, không gửi email). Lần đăng nhập đầu phải đổi mật khẩu
//     (middleware requirePasswordChange chặn các API khác cho tới khi đổi).
//   - Khóa tài khoản bắt buộc có lý do (5–255 ký tự); lưu lý do, thời điểm, người khóa của lần gần nhất.
//     Mở khóa giữ nguyên các thông tin đó để xem lại.
//   - Không ai tự khóa hoặc tự đổi vai trò của chính mình (tránh tự hạ quyền, mất tài khoản quản trị cuối cùng).
//   - Khóa tài khoản → middleware refreshSessionUser đăng xuất người đó ở request kế tiếp;
//     đăng nhập lại bị chặn (auth.service.login kiểm tra trang_thai = 'khoa').
//   - Đổi vai trò có hiệu lực ngay ở request kế tiếp của người đó (cũng nhờ refreshSessionUser).
// Không đọc req/res; SQL nằm trong src/models/.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const userModel = require('../../models/user.model');
const { isEmail, isPhone, isStrongPassword } = require('../../utils/validators');
const {
  appError, toIntInRange, clean, has, parsePage, parseSearch, pageResult, inTransaction,
} = require('./helpers');

const BCRYPT_COST = 10;
// Vai trò được tạo ở form "Tạo tài khoản nhân viên" (khách tự đăng ký ở trang /dang-ky)
const STAFF_ROLES = ['dieu_hanh', 'quan_tri', 'marketing'];
const LOCK_REASON_MIN = 5;
const LOCK_REASON_MAX = 255;

// Bảng ký tự cho mật khẩu tạm: bỏ các ký tự dễ nhầm khi đọc/chép (0 O o, 1 l I)
const TEMP_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
const TEMP_DIGITS = '23456789';
const TEMP_LENGTH = 12;

const PER_PAGE = 20;
const ROLES = ['khach', 'dieu_hanh', 'quan_tri', 'marketing'];
const STATUSES = ['hoat_dong', 'khoa'];

function parseListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const f = { vaiTro: null, trangThai: null };
  if (has(query.vai_tro)) {
    if (!ROLES.includes(query.vai_tro)) throw bad();
    f.vaiTro = query.vai_tro;
  }
  if (has(query.trang_thai)) {
    if (!STATUSES.includes(query.trang_thai)) throw bad();
    f.trangThai = query.trang_thai;
  }
  return Object.assign(f, { q: parseSearch(query.q) }, parsePage(query.page, PER_PAGE));
}

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy tài khoản');
  return id;
}

/** Chặn thao tác lên chính mình. action: 'status' | 'role' */
function assertNotSelf(targetId, actorId, action) {
  if (Number(targetId) === Number(actorId)) {
    throw appError(403, action === 'status'
      ? 'Bạn không thể tự khóa tài khoản của mình'
      : 'Bạn không thể tự đổi vai trò của mình');
  }
}

async function listUsers(query, actorId) {
  const f = parseListQuery(query);
  const [items, total] = await Promise.all([userModel.findAdminList(f), userModel.countAdminList(f)]);
  // la_toi: để trang tắt nút của chính mình (server vẫn tự chặn)
  return pageResult(items.map((u) => ({ ...u, la_toi: u.id === Number(actorId) })), total, f);
}

/**
 * Sinh mật khẩu tạm 12 ký tự bằng crypto (ngẫu nhiên an toàn), luôn có cả chữ và số
 * nên qua được isStrongPassword.
 */
function generateTempPassword() {
  const all = TEMP_LETTERS + TEMP_DIGITS;
  const pick = (chars) => chars[crypto.randomInt(chars.length)];
  // 1 chữ + 1 số bắt buộc, phần còn lại chọn từ cả hai bảng
  const chars = [pick(TEMP_LETTERS), pick(TEMP_DIGITS)];
  while (chars.length < TEMP_LENGTH) chars.push(pick(all));
  // Xáo trộn (Fisher–Yates) để chữ/số bắt buộc không luôn nằm ở đầu
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Kiểm tra form tạo tài khoản nhân viên. Trả { data, errors }. */
function validateStaff(body = {}) {
  const data = {
    hoTen: clean(body.ho_ten),
    email: clean(body.email).toLowerCase(),
    soDienThoai: clean(body.so_dien_thoai).replace(/[\s.]/g, ''),
    vaiTro: body.vai_tro,
  };
  const errors = {};
  if (data.hoTen.length < 2 || data.hoTen.length > 100) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
  if (!isEmail(data.email)) errors.email = 'Email không hợp lệ';
  if (!isPhone(data.soDienThoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
  if (!STAFF_ROLES.includes(data.vaiTro)) errors.vai_tro = 'Chỉ tạo được tài khoản Điều hành, Marketing hoặc Quản trị';
  return { data, errors };
}

/**
 * Tạo tài khoản nhân viên (F17). Trả thông tin tài khoản + mat_khau_tam (CHỈ trả 1 lần này).
 */
async function createStaffUser(body = {}) {
  const { data, errors } = validateStaff(body || {});
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  const exists = await userModel.existsEmailOrPhone(data.email, data.soDienThoai);
  if (exists.email || exists.phone) {
    const fieldErrors = {};
    if (exists.email) fieldErrors.email = 'Email đã được sử dụng';
    if (exists.phone) fieldErrors.so_dien_thoai = 'Số điện thoại đã được sử dụng';
    throw appError(409, 'Email hoặc số điện thoại đã được sử dụng', fieldErrors);
  }

  const matKhauTam = generateTempPassword();
  const matKhauHash = await bcrypt.hash(matKhauTam, BCRYPT_COST);
  let id;
  try {
    id = await userModel.createStaff({ ...data, matKhauHash });
  } catch (err) {
    // Hai người tạo trùng email/SĐT đúng cùng lúc → CSDL chặn bằng UNIQUE
    if (err.code === 'ER_DUP_ENTRY') throw appError(409, 'Email hoặc số điện thoại đã được sử dụng');
    throw err;
  }
  return {
    id,
    ho_ten: data.hoTen,
    email: data.email,
    so_dien_thoai: data.soDienThoai,
    vai_tro: data.vaiTro,
    mat_khau_tam: matKhauTam,
  };
}

/** Lý do khóa: bắt buộc, 5–255 ký tự. */
function parseLockReason(value) {
  const lyDo = clean(value);
  if (lyDo.length < LOCK_REASON_MIN || lyDo.length > LOCK_REASON_MAX) {
    throw appError(400, `Vui lòng nhập lý do khóa (${LOCK_REASON_MIN}–${LOCK_REASON_MAX} ký tự)`,
      { ly_do: `Lý do cần từ ${LOCK_REASON_MIN} đến ${LOCK_REASON_MAX} ký tự` });
  }
  return lyDo;
}

/** Khóa (bắt buộc ly_do) / mở khóa tài khoản. body: { trang_thai, ly_do } */
async function setUserStatus(idParam, body = {}, actorId) {
  const id = parseId(idParam);
  const trangThai = body && body.trang_thai;
  if (!STATUSES.includes(trangThai)) throw appError(400, 'Trạng thái không hợp lệ');
  assertNotSelf(id, actorId, 'status');
  const lyDo = trangThai === 'khoa' ? parseLockReason(body.ly_do) : null;
  return inTransaction(async (conn) => {
    const user = await userModel.lockById(id, conn);
    if (!user) throw appError(404, 'Không tìm thấy tài khoản');
    if (trangThai === 'khoa') {
      await userModel.lockAccount(id, { lyDo, nguoiKhoaId: actorId }, conn);
    } else {
      await userModel.unlockAccount(id, conn);
    }
    return { id, ho_ten: user.ho_ten, trang_thai: trangThai, ly_do_khoa: lyDo };
  });
}

/** Đổi vai trò (khach / dieu_hanh / quan_tri / marketing). */
async function setUserRole(idParam, body = {}, actorId) {
  const id = parseId(idParam);
  const vaiTro = body && body.vai_tro;
  if (!ROLES.includes(vaiTro)) throw appError(400, 'Vai trò không hợp lệ');
  assertNotSelf(id, actorId, 'role');
  return inTransaction(async (conn) => {
    const user = await userModel.lockById(id, conn);
    if (!user) throw appError(404, 'Không tìm thấy tài khoản');
    await userModel.setRole(id, vaiTro, conn);
    return { id, ho_ten: user.ho_ten, vai_tro: vaiTro };
  });
}

module.exports = {
  parseListQuery, assertNotSelf, listUsers, setUserStatus, setUserRole,
  createStaffUser, generateTempPassword, validateStaff, parseLockReason,
};
