// Nghiệp vụ quản lý người dùng ở trang quản trị – CHỈ Quản trị (F17 đổi vai trò, F24 khóa tài khoản).
// Quy tắc:
//   - Không ai tự khóa hoặc tự đổi vai trò của chính mình (tránh tự hạ quyền, mất tài khoản quản trị cuối cùng).
//   - Khóa tài khoản → middleware refreshSessionUser đăng xuất người đó ở request kế tiếp;
//     đăng nhập lại bị chặn (auth.service.login kiểm tra trang_thai = 'khoa').
//   - Đổi vai trò có hiệu lực ngay ở request kế tiếp của người đó (cũng nhờ refreshSessionUser).
// Không đọc req/res; SQL nằm trong src/models/.
const userModel = require('../../models/user.model');
const {
  appError, toIntInRange, has, parsePage, parseSearch, pageResult, inTransaction,
} = require('./helpers');

const PER_PAGE = 20;
const ROLES = ['khach', 'dieu_hanh', 'quan_tri'];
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

/** Khóa / mở khóa tài khoản. */
async function setUserStatus(idParam, body = {}, actorId) {
  const id = parseId(idParam);
  const trangThai = body && body.trang_thai;
  if (!STATUSES.includes(trangThai)) throw appError(400, 'Trạng thái không hợp lệ');
  assertNotSelf(id, actorId, 'status');
  return inTransaction(async (conn) => {
    const user = await userModel.lockById(id, conn);
    if (!user) throw appError(404, 'Không tìm thấy tài khoản');
    await userModel.setStatus(id, trangThai, conn);
    return { id, ho_ten: user.ho_ten, trang_thai: trangThai };
  });
}

/** Đổi vai trò (khach / dieu_hanh / quan_tri). */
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

module.exports = { parseListQuery, assertNotSelf, listUsers, setUserStatus, setUserRole };
