/* slider.js – chép từ Frontend-draft/js/home-commerce.js. Bật reduced-motion thì không tự chuyển slide. */
/* Carousel khuyến mãi: tự chuyển slide, đồng thời hỗ trợ nút, chấm và vuốt. */
(function(){
const carousel=document.getElementById('promo-carousel');
if(!carousel)return;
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
})();
