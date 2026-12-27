// API quản lý bài viết (F34) – /api/admin/posts/... (Quản trị + Marketing).
// Người tạo bài lấy từ phiên đăng nhập, không lấy từ trình duyệt.
const postService = require('../../services/admin/post.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/posts?trang_thai=&q=&page=
const list = wrap(async (req, res) => sendOk(res, await postService.listPosts(req.query)));
// GET /api/admin/posts/:id
const get = wrap(async (req, res) => sendOk(res, await postService.getPost(req.params.id)));
// POST /api/admin/posts { tieu_de, chuyen_muc, tom_tat, noi_dung, slug? } → 201 (bài ở trạng thái ẩn)
const create = wrap(async (req, res) => sendOk(res, await postService.createPost(req.body, req.session.user.id), 201));
// PUT /api/admin/posts/:id
const update = wrap(async (req, res) => sendOk(res, await postService.updatePost(req.params.id, req.body)));
// PATCH /api/admin/posts/:id/status { trang_thai: 'hien'|'an' }
const setStatus = wrap(async (req, res) => sendOk(res, await postService.setStatus(req.params.id, req.body)));
// POST /api/admin/posts/:id/image (multipart, ô "anh")
const uploadImage = wrap(async (req, res) => sendOk(res, await postService.setImage(req.params.id, req.file.publicPath)));

module.exports = { list, get, create, update, setStatus, uploadImage };
