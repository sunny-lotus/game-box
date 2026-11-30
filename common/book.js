// 頁あそび — shared "book world" helpers (paper texture, frames, page turns)
(function(){
  const B={};
  // ---- paper texture (made once, shared by CSS and canvas) ----
  const tex=document.createElement('canvas');tex.width=tex.height=256;
  (function(){const c=tex.getContext('2d');c.fillStyle='#f3e7cc';c.fillRect(0,0,256,256);
    const img=c.getImageData(0,0,256,256),d=img.data;let s=7;const r=()=>((s=(s*16807)%2147483647)/2147483647);
    for(let i=0;i<d.length;i+=4){const n=(r()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n*.8}
    c.putImageData(img,0,0);
    c.globalAlpha=.07;c.strokeStyle='#7a5a30';c.lineWidth=.6;
    for(let i=0;i<90;i++){const x=r()*256,y=r()*256,a=r()*6.28,l=6+r()*18;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
    c.globalAlpha=.05;c.fillStyle='#a07a40';for(let i=0;i<14;i++){c.beginPath();c.arc(r()*256,r()*256,8+r()*26,0,6.28);c.fill()}
  })();
  B.paperCanvas=tex;
  try{document.documentElement.style.setProperty('--paper-tex',`url(${tex.toDataURL()})`)}catch(e){}
  B.paperPattern=ctx=>ctx.createPattern(tex,'repeat');

  // fill a rect with paper, tinted
  B.paper=(ctx,x,y,w,h,tint)=>{ctx.save();ctx.fillStyle=B.paperPattern(ctx);ctx.fillRect(x,y,w,h);
    if(tint){ctx.fillStyle=tint;ctx.fillRect(x,y,w,h)}ctx.restore()};

  // rounded rect path
  B.rr=(ctx,x,y,w,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()};

  // a window cut into the page: draws the paper around it, the inner shadow of the cut lip and a thin gold frame.
  // call drawInside(ctx) to paint what is seen through the window (clipped).
  B.windowBegin=(ctx,W,H,win)=>{
    B.paper(ctx,0,0,W,H);
    const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(90,60,20,.22)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    ctx.save();B.rr(ctx,win.x,win.y,win.w,win.h,win.r||14);ctx.clip();
  };
  B.windowEnd=(ctx,win)=>{
    const r=win.r||14;
    ctx.lineWidth=18;ctx.strokeStyle='rgba(0,0,0,.35)';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=18;
    B.rr(ctx,win.x-9,win.y-9,win.w+18,win.h+18,r+9);ctx.stroke();ctx.restore();
    ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#fff6e0';B.rr(ctx,win.x-1.5,win.y-1.5,win.w+3,win.h+3,r+1.5);ctx.stroke();
    ctx.lineWidth=1.5;ctx.strokeStyle='#c9a24a';B.rr(ctx,win.x-6,win.y-6,win.w+12,win.h+12,r+6);ctx.stroke();ctx.restore();
  };
  B.windowPage=(ctx,W,H,win,drawInside)=>{B.windowBegin(ctx,W,H,win);drawInside(ctx);B.windowEnd(ctx,win)};

  // paper cut-out: fill a path with colour, then paper grain, a light edge and a cast shadow
  B.cutout=(ctx,pathFn,color,opt={})=>{
    const sh=opt.shadow??4;
    ctx.save();ctx.translate(sh*.6,sh);pathFn(ctx);ctx.fillStyle=opt.shadowColor||'rgba(40,20,10,.25)';ctx.fill();ctx.restore();
    pathFn(ctx);ctx.fillStyle=color;ctx.fill();
    ctx.save();pathFn(ctx);ctx.clip();ctx.globalAlpha=opt.grain??.35;ctx.globalCompositeOperation='multiply';ctx.fillStyle=B.paperPattern(ctx);ctx.fill();ctx.restore();
    if(opt.edge!==false){pathFn(ctx);ctx.lineWidth=opt.edgeW||1.2;ctx.strokeStyle=opt.edge||'rgba(255,255,255,.55)';ctx.stroke()}
  };

  // ---- page turns ----
  const wrap=document.createElement('div');wrap.className='bk-turnwrap';const leaf=document.createElement('div');leaf.className='bk-turn';wrap.appendChild(leaf);
  function anim(from,to,ms,done){const t0=performance.now();(function step(now){const k=Math.min(1,(now-t0)/ms),e=k<.5?2*k*k:1-((-2*k+2)**2)/2;
    leaf.style.transform=`rotateY(${from+(to-from)*e}deg)`;leaf.style.filter=`brightness(${1-Math.abs(from+(to-from)*e)/300})`;
    if(k<1)requestAnimationFrame(step);else done&&done()})(performance.now())}
  B.turnIn=()=>{document.body.appendChild(wrap);leaf.style.transform='rotateY(0deg)';setTimeout(()=>anim(0,-92,650,()=>wrap.remove()),60)};
  B.turnTo=url=>{document.body.appendChild(wrap);anim(92,0,480,()=>location.href=url)};
  // links marked data-turn use the page turn
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-turn]');if(!a)return;e.preventDefault();B.turnTo(a.getAttribute('href'))});
  if(!/[?&]noturn=1/.test(location.search))document.addEventListener('DOMContentLoaded',B.turnIn);
  addEventListener('pageshow',e=>{if(e.persisted)wrap.remove()});

  // small ornament svg (for cards)
  B.ornament='<svg class="orn" viewBox="0 0 120 10"><path d="M0 5H48M72 5H120" stroke="#c9a24a" stroke-width="1"/><path d="M60 0l4 5-4 5-4-5z" fill="#c9a24a"/><circle cx="52" cy="5" r="1.6" fill="#c9a24a"/><circle cx="68" cy="5" r="1.6" fill="#c9a24a"/></svg>';
  document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.orn-slot').forEach(el=>el.outerHTML=B.ornament));
  window.Book=B;
})();
