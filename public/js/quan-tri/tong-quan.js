/* quan-tri/tong-quan.js – trang /quan-tri/ (lối tắt tới các mục quản trị) */
Admin.ready.then((user) => {
  document.getElementById('hello-name').textContent = user.ho_ten;
});
