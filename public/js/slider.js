/* slider.js – chép từ Frontend-draft/js/home-commerce.js. Bật reduced-motion thì không tự chuyển slide.
   Carousel khuyến mãi: tự chuyển slide, đồng thời hỗ trợ nút, chấm và vuốt.
   F35 (thêm 2026-12-27): trước khi chạy, lấy banner do Marketing cập nhật qua GET /api/banners
   rồi dựng lại các slide bằng createElement/textContent. Không có banner nào đang hiện
   (hoặc API lỗi) thì giữ 3 slide viết sẵn trong index.html. */
(function(){
const carousel=document.getElementById('promo-carousel');
if(!carousel)return;

// Chỉ nhận ảnh nội bộ đơn giản và liên kết nội bộ ("/...", không "//") – server cũng đã kiểm tra
const safeImage=(p)=>typeof p==='string'&&/^\/[\w\-./]+$/.test(p);
const safeLink=(l)=>typeof l==='string'&&l.startsWith('/')&&!l.startsWith('//')&&!/[\s\\]/.test(l);
const pad=(n)=>String(n).padStart(2,'0');

function buildSlides(banners){
  carousel.querySelectorAll('.promo-slide').forEach((s)=>s.remove());
  const dotsBox=carousel.querySelector('.promo-dots');
  dotsBox.textContent='';
  const first=carousel.firstChild;
  banners.forEach((b,i)=>{
    const slide=el('div','promo-slide'+(i===0?' is-active':''));
    slide.setAttribute('aria-hidden',String(i!==0));
    slide.style.backgroundImage=`linear-gradient(90deg,#10251deb 0%,#10251db3 42%,#10251d16 100%),url("${b.anh}")`;
    const copy=el('div','promo-copy');
    if(b.phu_de)copy.appendChild(el('span','promo-kicker',b.phu_de));
    copy.appendChild(el('h2',null,b.tieu_de));
    if(b.mo_ta)copy.appendChild(el('p',null,b.mo_ta));
    const cta=el('a','promo-cta',b.chu_nut+' ');
    cta.href=b.lien_ket;
    const arrow=el('span',null,'→');arrow.setAttribute('aria-hidden','true');
    cta.appendChild(arrow);
    copy.appendChild(cta);
    slide.appendChild(copy);
    const index=el('span','promo-index',pad(i+1)+' ');
    index.appendChild(el('i',null,'/ '+pad(banners.length)));
    slide.appendChild(index);
    carousel.insertBefore(slide,first);
    const dot=el('button',i===0?'is-active':'');
    dot.type='button';
    dot.setAttribute('aria-label','Slide '+(i+1));
    dot.setAttribute('aria-current',String(i===0));
    dotsBox.appendChild(dot);
  });
  // 1 banner thì ẩn nút chuyển và chấm
  const single=banners.length<2;
  carousel.querySelectorAll('.promo-arrow,.promo-dots').forEach((n)=>{n.hidden=single;});
}

function initCarousel(){
const slides=[...carousel.querySelectorAll('.promo-slide')];
const dots=[...carousel.querySelectorAll('.promo-dots button')];
let active=0,timer=null,startX=0;
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(index){active=(index+slides.length)%slides.length;slides.forEach((slide,i)=>{const current=i===active;slide.classList.toggle('is-active',current);slide.setAttribute('aria-hidden',String(!current))});dots.forEach((dot,i)=>{const current=i===active;dot.classList.toggle('is-active',current);dot.setAttribute('aria-current',String(current))})}
function stop(){if(timer){clearInterval(timer);timer=null}}
function start(){stop();if(!reduceMotion)timer=setInterval(()=>show(active+1),5500)}
carousel.querySelector('.promo-prev').addEventListener('click',()=>{show(active-1);start()});
carousel.querySelector('.promo-next').addEventListener('click',()=>{show(active+1);start()});
dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);start()}));
carousel.addEventListener('mouseenter',stop);carousel.addEventListener('mouseleave',start);
carousel.addEventListener('focusin',stop);carousel.addEventListener('focusout',event=>{if(!carousel.contains(event.relatedTarget))start()});
carousel.addEventListener('touchstart',event=>{startX=event.changedTouches[0].clientX},{passive:true});
carousel.addEventListener('touchend',event=>{const delta=event.changedTouches[0].clientX-startX;if(Math.abs(delta)>45){show(active+(delta<0?1:-1));start()}},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
start();
}

(async function(){
  try{
    const banners=(await api('/api/banners')).filter((b)=>safeImage(b.anh)&&safeLink(b.lien_ket));
    if(banners.length)buildSlides(banners);
  }catch(e){/* lỗi thì giữ slide viết sẵn */}
  initCarousel();
})();
})();
