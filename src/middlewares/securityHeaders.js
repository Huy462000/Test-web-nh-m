// Thêm vài header bảo mật cho MỌI phản hồi (trang, file tĩnh, API) – không dùng thư viện ngoài.
// Thêm 2026-12-27 sau rà soát Phần 4. Gắn ở đầu src/app.js.
//  - X-Content-Type-Options: nosniff → trình duyệt không "đoán" kiểu file
//    (ví dụ file trong /uploads không bị chạy như script).
//  - X-Frame-Options + CSP frame-ancestors → trang web khác không nhúng Trekaholic vào iframe
//    để lừa người dùng bấm nút (clickjacking), nhất là trang quản trị.
//  - Referrer-Policy → khi sang trang khác chỉ gửi tên miền, không gửi đường dẫn đầy đủ
//    (đường dẫn có thể chứa ?token= của link đặt lại mật khẩu).
// Không đặt Content-Security-Policy đầy đủ vì trang dùng Bootstrap/Google Fonts từ CDN và vài style nội tuyến.
function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "frame-ancestors 'none'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
}

module.exports = securityHeaders;
