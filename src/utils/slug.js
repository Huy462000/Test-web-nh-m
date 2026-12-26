// Tạo slug không dấu cho URL: "Lảo Thẩn – Y Tý 2N1Đ" → "lao-than-y-ty-2n1d"
function toSlug(text) {
  return String(text || '')
    .normalize('NFD')                 // tách chữ và dấu: "ẩ" → "a" + dấu
    .replace(/[\u0300-\u036f]/g, '')  // bỏ dấu
    .replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')      // ký tự khác chữ/số → gạch ngang
    .replace(/^-+|-+$/g, '')          // bỏ gạch ở đầu/cuối
    .slice(0, 150);
}

module.exports = { toSlug };
