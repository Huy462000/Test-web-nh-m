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
