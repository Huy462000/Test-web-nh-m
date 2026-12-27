// Nhận 1 ảnh tải lên bằng multer (ARCHITECTURE.md mục 6 – Upload):
//  - chỉ jpg / png / webp, tối đa 2 MB, mỗi lần 1 file (ô tên "anh");
//  - đổi tên file ngẫu nhiên (không dùng tên khách gửi), lưu vào public/uploads/<thư mục>/;
//  - sau khi lưu, đọc vài byte đầu của file để chắc đó thật sự là ảnh (chống đổi đuôi .txt → .jpg).
// Lỗi → 400 JSON tiếng Việt.
// Dùng: router.post('/...', requireRole(...), uploadTourImage, controller.uploadImage)
//   uploadTourImage   → public/uploads/tours/   (F20)
//   uploadPostImage   → public/uploads/posts/   (F34, thêm 2026-12-27)
//   uploadBannerImage → public/uploads/banners/ (F35, thêm 2026-12-27)
// Luôn gắn kiểm tra quyền TRƯỚC middleware này để người không có quyền không lưu được file.
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { sendError } = require('../utils/response');
const { uploadDir, publicPrefix } = require('../utils/uploads');

const MAX_SIZE = 2 * 1024 * 1024;        // 2 MB

// Loại ảnh được nhận → đuôi file khi lưu
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Kiểm tra "chữ ký" đầu file: JPG bắt đầu FF D8 FF, PNG 89 50 4E 47, WEBP "RIFF....WEBP"
function looksLikeImage(buf, mimetype) {
  if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mimetype === 'image/png') return buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (mimetype === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

/** Tạo middleware nhận 1 ảnh, lưu vào public/uploads/<folder>/. */
function makeImageUpload(folder) {
  const dir = uploadDir(folder);
  fs.mkdirSync(dir, { recursive: true });

  const multerSingle = multer({
    storage: multer.diskStorage({
      destination: dir,
      filename(req, file, cb) {
        cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED[file.mimetype]);
      },
    }),
    limits: { fileSize: MAX_SIZE, files: 1, fields: 5 },
    fileFilter(req, file, cb) {
      if (!ALLOWED[file.mimetype]) {
        const err = new Error('Chỉ nhận ảnh JPG, PNG hoặc WEBP');
        err.code = 'WRONG_TYPE';
        return cb(err);
      }
      cb(null, true);
    },
  }).single('anh');

  return function uploadImage(req, res, next) {
    multerSingle(req, res, async (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') return sendError(res, 400, 'Ảnh quá lớn, tối đa 2 MB');
        if (err.code === 'WRONG_TYPE') return sendError(res, 400, err.message);
        if (err instanceof multer.MulterError) return sendError(res, 400, 'Chỉ gửi 1 ảnh ở ô "anh"');
        return next(err);
      }
      if (!req.file) return sendError(res, 400, 'Vui lòng chọn ảnh');

      try {
        const fd = await fs.promises.open(req.file.path, 'r');
        const { buffer } = await fd.read(Buffer.alloc(12), 0, 12, 0);
        await fd.close();
        if (!looksLikeImage(buffer, req.file.mimetype)) {
          await fs.promises.unlink(req.file.path).catch(() => {});
          return sendError(res, 400, 'File không phải ảnh hợp lệ');
        }
      } catch (e) {
        return next(e);
      }
      // Đường dẫn công khai để service lưu vào CSDL
      req.file.publicPath = publicPrefix(folder) + req.file.filename;
      next();
    });
  };
}

const uploadTourImage = makeImageUpload('tours');
const uploadPostImage = makeImageUpload('posts');
const uploadBannerImage = makeImageUpload('banners');

module.exports = { uploadTourImage, uploadPostImage, uploadBannerImage, looksLikeImage };
