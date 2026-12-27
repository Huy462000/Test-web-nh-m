// Bài viết kinh nghiệm – phía khách (F34, F04, BR-12): chỉ bài đang hiện.
// Không đọc req/res; SQL nằm trong src/models/.
const postModel = require('../models/post.model');
const { appError, parsePage, pageResult } = require('./admin/helpers');

const PER_PAGE = 6;
const RELATED = 3;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** GET /api/posts?page= */
async function listPosts(query = {}) {
  const f = parsePage(query.page, PER_PAGE);
  const [items, total] = await Promise.all([postModel.findVisible(f), postModel.countVisible()]);
  return pageResult(items, total, f);
}

/** GET /api/posts/:slug – không có hoặc đang ẩn → 404. Kèm vài bài khác để đọc tiếp. */
async function getPost(slug) {
  if (typeof slug !== 'string' || slug.length > 160 || !SLUG_RE.test(slug)) throw appError(404, 'Không tìm thấy bài viết');
  const post = await postModel.findVisibleBySlug(slug);
  if (!post) throw appError(404, 'Không tìm thấy bài viết');
  const khac = await postModel.findOtherVisible(post.id, RELATED);
  return { ...post, bai_khac: khac };
}

module.exports = { listPosts, getPost, SLUG_RE };
