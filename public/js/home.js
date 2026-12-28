/* home.js – trang chủ (index.html)
   Hiệu ứng chữ TREKAHOLIC 3D xoay: chép từ khối <script> trong Frontend-draft/index.html.
   Bật reduced-motion thì chữ không tự xoay (vẫn kéo bằng chuột/ngón tay được). */
/* ===== CHỮ 3D: xếp nhiều lớp chữ theo trục Z để có độ dày thật, xoay quanh trục Y ===== */
(function(){
 if(!document.getElementById('stage'))return; // trang không có chữ 3D thì bỏ qua
 const stage=document.getElementById('stage'),front=document.getElementById('front'),
       persp=document.getElementById('persp'),floor=document.getElementById('floor');
 const TEXT=front.textContent, DEPTH=26, LAYERS=22;      // DEPTH: độ dày (px) · LAYERS: số lớp
 // lớp phía sau: xanh đậm dần để tạo cảm giác khối
 for(let i=LAYERS;i>=1;i--){
  const s=document.createElement('span');s.className='ly';s.setAttribute('aria-hidden','true');s.textContent=TEXT;
  const t=i/LAYERS, z=-(DEPTH*t);
  s.style.transform='translateZ('+z+'px)';
  s.style.color='hsl(155,'+(70-t*20)+'%,'+(30-t*18)+'%)';
  stage.insertBefore(s,front);
 }
 front.style.transform='translateZ(0)';front.style.color='#fff';
 front.style.textShadow='0 0 1px rgba(255,255,255,.6)';
 // đặt tâm xoay ở giữa chữ + dịch để độ dày cân hai bên
 stage.style.transformOrigin='50% 50% '+(-DEPTH/2)+'px';

 let ang=-18, vel=.45, dragging=false, hover=false, lastX=0, inertia=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function render(){
  stage.style.transform='rotateX(-4deg) rotateY('+ang+'deg)';
  floor.style.transform='scaleX('+(.55+.45*Math.abs(Math.cos(ang*Math.PI/180)))+')';
 }
 function tick(){
  if(!dragging){
   if(Math.abs(inertia)>.02){ang+=inertia;inertia*=.95}
   else if(!hover&&!reduce){ang+=vel}
  }
  render();requestAnimationFrame(tick);
 }
 persp.addEventListener('pointerenter',()=>hover=true);
 persp.addEventListener('pointerleave',()=>{hover=false});
 persp.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;inertia=0;persp.classList.add('drag');persp.setPointerCapture(e.pointerId)});
 persp.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX;lastX=e.clientX;ang+=dx*.6;inertia=dx*.6});
 const end=()=>{dragging=false;persp.classList.remove('drag')};
 persp.addEventListener('pointerup',end);persp.addEventListener('pointercancel',end);
 persp.addEventListener('dblclick',()=>{inertia=14});  // bấm đúp: quay mạnh một vòng
 tick();
})();

/* ===== TOUR NỔI BẬT: lấy 6 tour từ GET /api/tours?noi_bat=1 =====
   Thẻ theo bố cục .tour-card của Frontend-draft/index.html (CSS trong home.css).
   Dữ liệu từ API gán bằng el()/textContent, không dùng innerHTML. */
(function () {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;
  const status = document.getElementById('featured-status');

  function createTourCard(tour) {
    const href = '/tour-chi-tiet?slug=' + encodeURIComponent(tour.slug);
    const col = el('article', 'col');
    const card = el('div', 'tour-card');

    const photo = el('a', 'tour-photo');
    photo.href = href;
    photo.setAttribute('aria-label', 'Xem tour ' + tour.ten_tour);
    const img = el('img');
    img.src = tour.anh_dai_dien || '/images/tours/trekking.svg';
    img.alt = tour.ten_tour;
    img.loading = 'lazy';
    photo.append(
      img,
      el('span', 'tour-category' + (tour.loai_hinh === 'trekking' ? '' : ' hiking'), LABELS.loai_hinh[tour.loai_hinh] || tour.loai_hinh),
      el('span', 'tour-level lv-' + tour.cap_do, LABELS.cap_do[tour.cap_do] || tour.cap_do)
    );

    const body = el('div', 'tour-card-body');
    const h3 = el('h3');
    const link = el('a', null, tour.ten_tour);
    link.href = href;
    h3.appendChild(link);

    const facts = el('div', 'tour-facts');
    facts.append(
      el('span', null, formatNumber(tour.quang_duong_km) + ' km'),
      el('span', null, '↑ ' + formatNumber(tour.do_cao_tich_luy_m) + ' m'),
      el('span', null, tour.thoi_luong)
    );

    const next = tour.dot_gan_nhat
      ? `Còn ${tour.dot_gan_nhat.so_cho_trong} chỗ · khởi hành ${formatDate(tour.dot_gan_nhat.ngay_di, true)}`
      : 'Chưa có đợt còn chỗ';

    const price = el('div', 'tour-price');
    price.append(el('small', null, 'Giá từ'), el('strong', null, formatVND(tour.gia_tu)));

    const detail = el('a', 'tour-detail-link', 'Xem chi tiết');
    detail.href = href;

    body.append(h3, el('p', 'tour-location', tour.tinh), facts);
    const rating = tourRating(tour); // chỉ hiện khi tour đã có đánh giá (F15)
    if (rating) body.appendChild(rating);
    body.append(el('div', 'tour-next', next), price, detail);
    card.append(photo, body);
    col.appendChild(card);
    return col;
  }

  api('/api/tours?noi_bat=1&moi_trang=6')
    .then((data) => {
      grid.textContent = '';
      data.tours.forEach((tour) => grid.appendChild(createTourCard(tour)));
      status.hidden = data.tours.length > 0;
      if (!data.tours.length) status.textContent = 'Chưa có tour nổi bật.';
    })
    .catch((error) => {
      status.hidden = false;
      showAlert(status, error.message);
    });
})();

/* ===== KHỐI "CAM KẾT": số tour đang mở lấy từ API; lỗi mạng thì ẩn ô này, không ghi số giả ===== */
(function () {
  const count = document.getElementById('trust-tour-count');
  if (!count) return;
  api('/api/tours?moi_trang=1')
    .then((data) => {
      count.textContent = formatNumber(data.tong);
      document.getElementById('trust-tour-metric').hidden = false;
    })
    .catch(() => {});

  // Hoạt ảnh nằm trong SVG nên CSS không tắt được → dừng bằng JavaScript khi người dùng giảm chuyển động
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.trust-icon svg').forEach((svg) => svg.pauseAnimations());
  }
})();
