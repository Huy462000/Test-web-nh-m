// API công khai cho nội dung Marketing (F34, F35):
//   GET /api/posts?page=   – bài viết đang hiện
//   GET /api/posts/:slug   – đọc 1 bài
//   GET /api/banners       – banner trang chủ đang hiện
const postService = require('../services/post.service');
const bannerService = require('../services/banner.service');
const { sendOk, sendError } = require('../utils/response');

// Lỗi nghiệp vụ 4xx → JSON; lỗi khác để errorHandler trả 500
async function handle(res, fn) {
  try {
    return sendOk(res, await fn());
  } catch (err) {
    if (err.status && err.status < 500) return sendError(res, err.status, err.message);
    throw err;
  }
}

const listPosts = (req, res) => handle(res, () => postService.listPosts(req.query));
const getPost = (req, res) => handle(res, () => postService.getPost(req.params.slug));
const listBanners = (req, res) => handle(res, () => bannerService.listActiveBanners());

module.exports = { listPosts, getPost, listBanners };
