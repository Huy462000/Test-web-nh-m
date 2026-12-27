// API quản lý banner trang chủ (F35) – /api/admin/banners/... (Quản trị + Marketing).
const bannerService = require('../../services/admin/banner.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/banners
const list = wrap(async (req, res) => sendOk(res, await bannerService.listBanners()));
// GET /api/admin/banners/:id
const get = wrap(async (req, res) => sendOk(res, await bannerService.getBanner(req.params.id)));
// POST /api/admin/banners → 201 (banner ở trạng thái tắt, chưa có ảnh)
const create = wrap(async (req, res) => sendOk(res, await bannerService.createBanner(req.body), 201));
// PUT /api/admin/banners/:id
const update = wrap(async (req, res) => sendOk(res, await bannerService.updateBanner(req.params.id, req.body)));
// PATCH /api/admin/banners/:id/status { trang_thai: 'bat'|'tat' }
const setStatus = wrap(async (req, res) => sendOk(res, await bannerService.setStatus(req.params.id, req.body)));
// POST /api/admin/banners/:id/image (multipart, ô "anh")
const uploadImage = wrap(async (req, res) => sendOk(res, await bannerService.setImage(req.params.id, req.file.publicPath)));
// DELETE /api/admin/banners/:id
const remove = wrap(async (req, res) => sendOk(res, await bannerService.deleteBanner(req.params.id)));

module.exports = { list, get, create, update, setStatus, uploadImage, remove };
