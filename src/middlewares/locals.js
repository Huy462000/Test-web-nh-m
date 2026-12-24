// Đưa các biến dùng chung vào res.locals để mọi file EJS đều dùng được.
module.exports = function locals(req, res, next) {
  res.locals.appName = 'Trekaholic';
  res.locals.currentUser = (req.session && req.session.user) || null; // chưa có đăng nhập thì là null
  res.locals.currentPath = req.path;                                   // để tô màu menu đang mở
  res.locals.cartCount = req.session && req.session.cart ? 1 : 0;      // giỏ hàng chỉ có 1 tour (BR-08)
  res.locals.title = 'Trekaholic';                                     // tiêu đề mặc định
  next();
};
