// Hiệu ứng xuất hiện khi cuộn tới: thêm class "reveal" vào phần tử nào cần hiệu ứng.
// Dùng IntersectionObserver (có sẵn trong trình duyệt), mỗi phần tử chỉ chạy hiệu ứng 1 lần.
(function () {
  var items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Giảm chuyển động hoặc trình duyệt cũ không hỗ trợ → hiện tất cả ngay
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target); // đã hiện rồi thì thôi theo dõi (chạy 1 lần)
      }
    });
  }, { threshold: 0.15 });

  items.forEach(function (el) { observer.observe(el); });
})();
