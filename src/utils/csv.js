// Tạo nội dung file CSV (dùng cho "Xuất danh sách người đi" – F27).
// - Ô có dấu phẩy, ngoặc kép, xuống dòng → bọc trong "..." và nhân đôi dấu ".
// - Ô bắt đầu bằng = + - @ (hoặc Tab / CR) → thêm ' phía trước để Excel không chạy như công thức
//   (chống "CSV injection": khách tự đặt tên "=HYPERLINK(...)").
// - Thêm BOM ở đầu để Excel đọc đúng tiếng Việt UTF-8.

const BOM = '\uFEFF';

function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  if (/[",\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
  return text;
}

/**
 * @param {string[]} headers tiêu đề cột
 * @param {Array<Array<any>>} rows các dòng dữ liệu
 * @returns {string} nội dung CSV (có BOM, xuống dòng CRLF)
 */
function toCsv(headers, rows) {
  const lines = [headers, ...rows].map((r) => r.map(csvCell).join(','));
  return BOM + lines.join('\r\n') + '\r\n';
}

module.exports = { toCsv, csvCell };
