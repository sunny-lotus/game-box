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

  // ---- 見た目の約束 v01 (2026-12-05): one cream sheet, a header (title plate + two info pills), one play window, an optional footer ----
  B.C={paper:'#f4eddd',shade:'#c5b9a7',ink:'#302c36',ink2:'#6a6070',brass:'#b59555',ribbon:'#ad5040',
    night:'#25243d',night2:'#4d4969',water:'#214f57',water2:'#376870',dusk:'#ba8f96',dusk2:'#e5c7aa',
    red:'#b2483e',gold:'#c9a24a',teal:'#3d7d7c',blue:'#3f5f9a',green:'#5c8a50',purple:'#7a5a92'};
  B.GOTH='"Yu Gothic UI","Yu Gothic","Hiragino Sans","Meiryo",sans-serif';
  B.MIN='"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho",serif';
  // layout in CSS px. o.foot: reserve a footer row; o.top: window top
  B.sheet=(W,H,o={})=>{const col=Math.min(W,520),ox=Math.round((W-col)/2),pw=Math.min(150,(col-100)/2),footH=o.foot?64:10,top=o.top??116;
    return{W,H,ox,col,title:{x:ox+48,y:8,w:col-56,h:48,r:10},
      main:o.pills===1?{x:ox+col/2-pw*.7,y:66,w:pw*1.4,h:38,r:19}:{x:ox+col/2-6-pw,y:66,w:pw,h:38,r:19},sub:o.pills===1?null:{x:ox+col/2+6,y:66,w:pw,h:38,r:19},
      win:{x:ox+8,y:top,w:col-16,h:H-top-footH,r:14},foot:o.foot?{y:H-footH+10,h:footH-18}:null}};
  const plateShadow=(g,r)=>{g.save();g.shadowColor='rgba(70,50,30,.28)';g.shadowBlur=5;g.shadowOffsetY=2;B.rr(g,r.x,r.y,r.w,r.h,r.r);g.fillStyle='#f6efdf';g.fill();g.restore()};
  B.plate=(g,r,o={})=>{plateShadow(g,r);
    g.save();B.rr(g,r.x,r.y,r.w,r.h,r.r);g.clip();g.globalAlpha=.55;g.globalCompositeOperation='multiply';g.fillStyle=B.paperPattern(g);g.fillRect(r.x,r.y,r.w,r.h);g.restore();
    const hi=g.createLinearGradient(0,r.y,0,r.y+r.h);hi.addColorStop(0,'rgba(255,255,255,.45)');hi.addColorStop(.5,'rgba(255,255,255,0)');hi.addColorStop(1,'rgba(120,90,50,.10)');
    B.rr(g,r.x,r.y,r.w,r.h,r.r);g.fillStyle=hi;g.fill();
    g.lineWidth=1;g.strokeStyle='rgba(150,120,80,.55)';B.rr(g,r.x+.5,r.y+.5,r.w-1,r.h-1,r.r);g.stroke();
    if(o.line!==false){g.strokeStyle='rgba(181,149,85,.55)';B.rr(g,r.x+4,r.y+4,r.w-8,r.h-8,Math.max(2,r.r-4));g.stroke()}};
  // the cream sheet behind everything
  B.sheetPaper=(g,L)=>{B.paper(g,0,0,L.W,L.H,'rgba(252,248,238,.42)');
    const v=g.createRadialGradient(L.W/2,L.H*.45,Math.min(L.W,L.H)*.35,L.W/2,L.H/2,Math.max(L.W,L.H)*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(120,95,60,.16)');
    g.fillStyle=v;g.fillRect(0,0,L.W,L.H)};
  // fills for the four window kinds
  B.winFill=(g,w,kind,t=0)=>{const x=w.x,y=w.y,W=w.w,H=w.h;
    if(kind==='night'){const bg=g.createLinearGradient(0,y,0,y+H);bg.addColorStop(0,'#1f1e36');bg.addColorStop(.6,B.C.night);bg.addColorStop(1,'#33304f');g.fillStyle=bg;g.fillRect(x,y,W,H)}
    else if(kind==='water'){const bg=g.createLinearGradient(0,y,0,y+H);bg.addColorStop(0,'#26585f');bg.addColorStop(1,'#1a434b');g.fillStyle=bg;g.fillRect(x,y,W,H)}
    else if(kind==='dusk'){const bg=g.createLinearGradient(0,y,0,y+H);bg.addColorStop(0,B.C.dusk);bg.addColorStop(1,B.C.dusk2);g.fillStyle=bg;g.fillRect(x,y,W,H)}
    else{g.fillStyle='#f1e9d8';g.fillRect(x,y,W,H)}
    g.save();g.globalCompositeOperation=kind==='paper'?'multiply':'overlay';g.globalAlpha=kind==='paper'?.5:.35;g.fillStyle=B.paperPattern(g);g.fillRect(x,y,W,H);g.restore();
    if(kind==='night'){// sparse small stars, fixed places, slow twinkle
      let s=11;const r=()=>((s=(s*16807)%2147483647)/2147483647);
      for(let i=0;i<Math.round(W*H/5200);i++){const sx=x+r()*W,sy=y+r()*H,a=.25+.35*(.5+.5*Math.sin(t*1.3+i*2.1)),rad=r()<.12?1.4:.8;g.fillStyle=`rgba(255,246,220,${a})`;g.beginPath();g.arc(sx,sy,rad,0,6.28);g.fill()}}
  };
  // night hills at the bottom of a window (cut paper, two layers)
  B.nightHills=(g,w,off=0)=>{[['#3b3760',.16,1.0],['#2c2948',.10,1.7]].forEach(([c,hk,f])=>{const base=w.y+w.h,hh=w.h*hk;g.beginPath();g.moveTo(w.x,base);
      for(let i=0;i<=24;i++){const xx=w.x+w.w*i/24,ph=(i*.9+off*f*.01);g.lineTo(xx,base-hh*(.55+.25*Math.sin(ph*1.3)+.2*Math.sin(ph*2.7+1)))}
      g.lineTo(w.x+w.w,base);g.closePath();g.fillStyle=c;g.fill()})};
  // a soft cut-paper cloud (opaque, mid tone)
  B.cloud=(g,x,y,s,col='#46426b',edge='rgba(160,150,200,.45)')=>{const p=()=>{g.beginPath();g.moveTo(x-s*1.25,y+s*.32);
      g.bezierCurveTo(x-s*1.45,y+s*.05,x-s*1.05,y-s*.3,x-s*.7,y-s*.12);g.bezierCurveTo(x-s*.6,y-s*.62,x-s*.02,y-s*.72,x+s*.18,y-s*.32);
      g.bezierCurveTo(x+s*.45,y-s*.6,x+s*1.05,y-s*.42,x+s*.95,y-s*.02);g.bezierCurveTo(x+s*1.35,y+s*.02,x+s*1.4,y+s*.34,x+s*1.1,y+s*.34);g.closePath()};
    g.save();g.translate(1.5,2.5);p();g.fillStyle='rgba(10,8,25,.35)';g.fill();g.restore();
    p();g.fillStyle=col;g.fill();g.save();p();g.clip();g.globalAlpha=.4;g.globalCompositeOperation='overlay';g.fillStyle=B.paperPattern(g);g.fill();g.restore();
    g.save();p();g.clip();g.lineWidth=2;g.strokeStyle=edge;g.translate(0,1.5);p();g.stroke();g.restore()};
  // begin: sheet, header plates, stacked page edges, window lip; then clip to the window and fill it
  B.sheetBegin=(g,L,kind='paper',t=0,o={})=>{B.sheetPaper(g,L);
    if(o.hud!==false){B.plate(g,L.title);if(o.main!==false)B.plate(g,L.main);if(o.sub!==false&&L.sub)B.plate(g,L.sub)}
    const w=L.win;
    // two thin page edges peeking above the window: "a sheet in a book"
    [[10,8],[5,4]].forEach(([d,ins])=>{const r={x:w.x+ins,y:w.y-d,w:w.w-ins*2,h:w.h,r:w.r};g.save();g.shadowColor='rgba(70,50,30,.18)';g.shadowBlur=3;g.shadowOffsetY=1;B.rr(g,r.x,r.y,r.w,r.h,r.r);g.fillStyle='#f3ebda';g.fill();g.restore();
      g.lineWidth=1;g.strokeStyle='rgba(160,130,90,.4)';B.rr(g,r.x+.5,r.y+.5,r.w-1,r.h-1,r.r);g.stroke()});
    // the window's paper lip (raised ~3px)
    g.save();g.shadowColor='rgba(60,40,20,.32)';g.shadowBlur=6;g.shadowOffsetY=2;B.rr(g,w.x-1,w.y-1,w.w+2,w.h+2,w.r+1);g.fillStyle='#f5eedf';g.fill();g.restore();
    g.save();B.rr(g,w.x+7,w.y+7,w.w-14,w.h-14,Math.max(4,w.r-6));g.clip();
    B.winFill(g,{x:w.x+7,y:w.y+7,w:w.w-14,h:w.h-14},kind,t)};
  B.sheetEnd=(g,L,kind='paper')=>{const w=L.win,ix=w.x+7,iy=w.y+7,iw=w.w-14,ih=w.h-14,ir=Math.max(4,w.r-6);
    // inner shadow of the cut, light from top-left
    g.lineWidth=8;g.strokeStyle=kind==='paper'?'rgba(90,70,40,.16)':'rgba(0,0,0,.35)';g.shadowColor=kind==='paper'?'rgba(90,70,40,.3)':'rgba(0,0,0,.6)';g.shadowBlur=8;g.shadowOffsetX=2;g.shadowOffsetY=3;
    B.rr(g,ix-4,iy-4,iw+8,ih+8,ir+4);g.stroke();g.restore();
    g.save();g.lineWidth=1.25;g.strokeStyle='#b59555';B.rr(g,ix-.5,iy-.5,iw+1,ih+1,ir+.5);g.stroke();
    g.lineWidth=1;g.strokeStyle='rgba(160,130,90,.5)';B.rr(g,w.x-.5,w.y-.5,w.w+1,w.h+1,w.r+.5);g.stroke();g.restore()};
  // for older pages: a window rect whose top R px (the page's own old header room) sit above the visible window
  B.gameWin=(L,R=0)=>{const I=B.inner(L);return{x:I.x,y:I.y-R,w:I.w,h:I.h+R,r:I.r}};
  B.inner=L=>({x:L.win.x+7,y:L.win.y+7,w:L.win.w-14,h:L.win.h-14,r:Math.max(4,L.win.r-6)});
  // text on the plates. h:{title, main:[label,value,unit], sub:[label,value,unit], prog:0..1}
  const pillText=(g,r,it)=>{if(!it||!r)return;const[lab,val,unit]=it;g.save();g.textBaseline='alphabetic';
    const fl=`600 13px ${B.GOTH}`,fv=`700 22px ${B.GOTH}`;g.font=fl;const wl=lab?g.measureText(lab).width+6:0,wu=unit?g.measureText(unit).width+3:0;g.font=fv;const wv=g.measureText(String(val)).width;
    let x=r.x+r.w/2-(wl+wv+wu)/2;const by=r.y+r.h/2+7.5;
    if(lab){g.font=fl;g.fillStyle=B.C.ink2;g.textAlign='left';g.fillText(lab,x,by-1);x+=wl}
    g.font=fv;g.fillStyle=B.C.ink;g.fillText(String(val),x,by);x+=wv+3;
    if(unit){g.font=fl;g.fillStyle=B.C.ink2;g.fillText(unit,x,by-1)}g.restore()};
  B.hud=(g,L,h)=>{const r=L.title;g.save();g.textAlign='center';g.textBaseline='middle';g.fillStyle=B.C.ink;g.font=`800 21px ${B.MIN}`;
    g.fillText(h.title||'',r.x+r.w/2,r.y+(h.prog!=null?r.h/2-5:r.h/2+1));
    if(h.prog!=null){const bw=Math.min(200,r.w-80),bx=r.x+r.w/2-bw/2,by=r.y+r.h-14;B.rr(g,bx,by,bw,5,2.5);g.fillStyle='rgba(120,100,70,.22)';g.fill();
      const k=Math.max(0,Math.min(1,h.prog));if(k>0){B.rr(g,bx,by,Math.max(5,bw*k),5,2.5);g.fillStyle=B.C.brass;g.fill()}}
    g.restore();pillText(g,L.main,h.main);pillText(g,L.sub,h.sub)};

  // ---- 美術室の素材 v01 (2026-12-05): painted parts replace the code-drawn sheet when loaded; code art stays as the fallback ----
  B.IMG={};
  B.img=src=>{let i=B.IMG[src];if(!i){i=new Image();i.decoding='async';i.src=src;B.IMG[src]=i}return i.complete&&i.naturalWidth?i:null};
  B.ci=n=>B.img('../common/img/'+n+'.webp');
  B.pi=n=>B.img('img/'+n+'.webp');
  B.preload=list=>list.forEach(B.pi);
  // horizontal 3-slice: caps keep their shape, the middle stretches
  B.slice3=(g,im,x,y,w,h)=>{const sh=im.height,sw=im.width,c=Math.min(sw/2-1,sh*.62),dc=Math.min(w/2,c*h/sh);
    g.drawImage(im,0,0,c,sh,x,y,dc,h);g.drawImage(im,c,0,sw-2*c,sh,x+dc,y,w-2*dc,h);g.drawImage(im,sw-c,0,c,sh,x+w-dc,y,dc,h)};
  // 9-slice: s = source corner px, d = drawn corner px
  B.slice9=(g,im,x,y,w,h,s,d)=>{const W=im.width,H=im.height,sx=[0,s,W-s,W],sy=[0,s,H-s,H],dx=[x,x+d,x+w-d,x+w],dy=[y,y+d,y+h-d,y+h];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){if(i===1&&j===1)continue;g.drawImage(im,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j])}};
  const drop=(g,f,a=.28,b=5,oy=2)=>{g.save();g.shadowColor=`rgba(70,50,30,${a})`;g.shadowBlur=b;g.shadowOffsetY=oy;f();g.restore()};
  const codePlate=B.plate,codePaper=B.sheetPaper,codeFill=B.winFill,codeHills=B.nightHills,codeBegin=B.sheetBegin,codeEnd=B.sheetEnd;
  B.plate=(g,r,o={})=>{const pill=r.h<44,im=B.ci(pill?'common_pill':'common_title_plate');if(!im)return codePlate(g,r,o);
    drop(g,()=>g.drawImage(im,r.x,r.y,r.w,r.h))};
  B.sheetPaper=(g,L)=>{const im=B.ci('common_paper');if(!im)return codePaper(g,L);
    const p=g.createPattern(im,'repeat');p.setTransform(new DOMMatrix().scale(.5));g.fillStyle=p;g.fillRect(0,0,L.W,L.H);
    const v=g.createRadialGradient(L.W/2,L.H*.45,Math.min(L.W,L.H)*.35,L.W/2,L.H/2,Math.max(L.W,L.H)*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(120,95,60,.14)');
    g.fillStyle=v;g.fillRect(0,0,L.W,L.H)};
  const BG={night:'bg_night',water:'bg_water',dusk:'bg_dusk',paper:'bg_desk'};
  const nightStars=(g,w,t)=>{let s=11;const r=()=>((s=(s*16807)%2147483647)/2147483647);
    for(let i=0;i<Math.round(w.w*w.h/9000);i++){const sx=w.x+r()*w.w,sy=w.y+r()*w.h,a=.2+.3*(.5+.5*Math.sin(t*1.3+i*2.1)),rad=r()<.12?1.3:.7;g.fillStyle=`rgba(255,246,220,${a})`;g.fillRect(sx-rad,sy-rad,rad*2,rad*2)}};
  const bgFill=(g,w,im)=>{const k=Math.max(w.w/im.width,w.h/im.height),dw=im.width*k,dh=im.height*k;g.drawImage(im,w.x+(w.w-dw)/2,w.y+(w.h-dh)/2,dw,dh)};
  B.winFill=(g,w,kind,t=0)=>{const im=B.ci(BG[kind]||'bg_desk');if(!im)return codeFill(g,w,kind,t);bgFill(g,w,im);if(kind==='night')nightStars(g,w,t)};
  B.nightHills=(g,w,off=0)=>{const im=B.ci('bg_hills_night');if(!im)return codeHills(g,w,off);
    const h=Math.min(w.h*.2,150),tw=im.width*h/im.height;let x0=w.x-((off*.6)%tw+tw)%tw;
    for(let x=x0;x<w.x+w.w;x+=tw)g.drawImage(im,x,w.y+w.h-h,tw+.5,h)};
  // ---- speed: the sheet does not move, so it is painted once into two cached layers (under the play, over the play) ----
  B.DPR=()=>Math.min(2,devicePixelRatio||1);
  const layer=(W,H,d,f)=>{const c=document.createElement('canvas');c.width=Math.ceil(W*d);c.height=Math.ceil(H*d);const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);f(x);return c};
  const blit=(g,c)=>{g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0);g.restore()};
  let UNDER=null,OVER=null;
  B.sheetBegin=(g,L,kind='paper',t=0,o={})=>{const fr=B.ci('common_window_frame'),ed=B.ci('common_page_edges'),bg=B.ci(BG[kind]||'bg_desk');
    if(!fr||!ed||!bg||!B.ci('common_paper')||!B.ci('common_title_plate')||!B.ci('common_pill'))return codeBegin(g,L,kind,t,o);
    const w=L.win,d=B.DPR(),key=[L.W,L.H,d,kind,o.hud,o.main,o.sub,JSON.stringify(L.title),JSON.stringify(L.main),JSON.stringify(L.sub),JSON.stringify(w)].join('|');
    if(!UNDER||UNDER.key!==key){UNDER={key,c:layer(L.W,L.H,d,x=>{B.sheetPaper(x,L);
      if(o.hud!==false){B.plate(x,L.title);if(o.main!==false)B.plate(x,L.main);if(o.sub!==false&&L.sub)B.plate(x,L.sub)}
      drop(x,()=>x.drawImage(ed,w.x+6,w.y-12,w.w-12,16),.16,3,1);
      drop(x,()=>{B.rr(x,w.x,w.y,w.w,w.h,w.r);x.fillStyle='#efe6d3';x.fill()},.32,7,3);
      x.save();B.rr(x,w.x+7,w.y+7,w.w-14,w.h-14,Math.max(4,w.r-6));x.clip();bgFill(x,{x:w.x+7,y:w.y+7,w:w.w-14,h:w.h-14},bg);x.restore()})}}
    blit(g,UNDER.c);
    g.save();B.rr(g,w.x+7,w.y+7,w.w-14,w.h-14,Math.max(4,w.r-6));g.clip();
    if(kind==='night')nightStars(g,{x:w.x+7,y:w.y+7,w:w.w-14,h:w.h-14},t)};
  B.sheetEnd=(g,L,kind='paper')=>{const fr=B.ci('common_window_frame');if(!fr||!UNDER)return codeEnd(g,L,kind);
    g.restore();
    const w=L.win,d=B.DPR(),key=[L.W,L.H,d,kind,JSON.stringify(w)].join('|');
    if(!OVER||OVER.key!==key){OVER={key,c:layer(L.W,L.H,d,x=>{const ix=w.x+7,iy=w.y+7,iw=w.w-14,ih=w.h-14,ir=Math.max(4,w.r-6);
      x.save();B.rr(x,ix,iy,iw,ih,ir);x.clip();
      x.lineWidth=8;x.strokeStyle=kind==='paper'?'rgba(90,70,40,.14)':'rgba(0,0,0,.32)';x.shadowColor=kind==='paper'?'rgba(90,70,40,.28)':'rgba(0,0,0,.55)';x.shadowBlur=8;x.shadowOffsetX=2;x.shadowOffsetY=3;
      B.rr(x,ix-4,iy-4,iw+8,ih+8,ir+4);x.stroke();x.restore();
      B.slice9(x,fr,w.x-3,w.y-3,w.w+6,w.h+6,36,20)})}}
    blit(g,OVER.c)};
  // a painted part with its drop shadow baked in once (canvas shadows are slow when drawn every frame)
  const SPR=new Map();
  B.drawSh=(g,im,x,y,w,h,sh={})=>{if(!im)return;const d=B.DPR(),q=v=>Math.max(1,Math.round(v*d/2)*2),pw=q(w),ph=q(h),b=sh.b??4,ox=sh.x??1.5,oy=sh.y??2.5,a=sh.a??.32,col=sh.c||'60,42,26';
    const k=im.src+'|'+pw+'|'+ph+'|'+b+'|'+ox+'|'+oy+'|'+a+'|'+col;let e=SPR.get(k);
    if(!e){const pad=Math.ceil((b*2+Math.max(Math.abs(ox),Math.abs(oy)))*d)+2,c=document.createElement('canvas');c.width=pw+pad*2;c.height=ph+pad*2;const x2=c.getContext('2d');
      x2.shadowColor=`rgba(${col},${a})`;x2.shadowBlur=b*d;x2.shadowOffsetX=ox*d;x2.shadowOffsetY=oy*d;x2.drawImage(im,pad,pad,pw,ph);e={c,pad};if(SPR.size>600)SPR.clear();SPR.set(k,e)}
    const s=w/pw;g.drawImage(e.c,x-e.pad*s,y-e.pad*s,e.c.width*s,e.c.height*s)};
  ['common_paper','common_title_plate','common_pill','common_window_frame','common_page_edges'].forEach(B.ci);

  // ---- chapters (used for the title page printed on the turning leaf) ----
  B.chapters={
    toc:{no:'シュテルネンリングの本棚から',title:'頁あそび',sub:'ひらいた頁のなかで遊ぶ、ちいさな遊びの本',art:'book'},
    hoshi:{no:'第一頁',title:'星つなぎ',sub:'頁の窓にひろがる星空',art:'stars'},
    kumo:{no:'第二頁',title:'雲わたり',sub:'飛び出す絵本の夕空',art:'clouds'},
    hotaru:{no:'第三頁',title:'ほたる舟',sub:'頁の池にうかぶ紙の舟',art:'boats'},
    kami:{no:'第四頁',title:'紙の行進',sub:'墨のけものから頁をまもる',art:'march'},
    hon:{no:'第五頁',title:'本つみ',sub:'書庫の灯りの下で、本をつむ',art:'books'},
    bin:{no:'第六頁',title:'灯りの瓶',sub:'ふれあう灯りは、ひとつに育つ',art:'jar'},
    pen:{no:'第七頁',title:'羽ペンの的',sub:'回る星図に、羽ペンを投げる',art:'wheel'},
    ink:{no:'第八頁',title:'インク分け',sub:'まざったインクを、色ごとの瓶へ',art:'inks'},
    kat:{no:'第九頁',title:'活字はめ',sub:'組み版に活字をはめて、刷る',art:'type'},
    kiri:{no:'第十頁',title:'切り紙くずし',sub:'灯りの玉で、切り紙をはがす',art:'paperwall'},
    himo:{no:'第十一頁',title:'しおりひも',sub:'原稿用紙の上で、字をあつめる',art:'ribbon'},
    kairo:{no:'第十二頁',title:'ひかりの回路',sub:'札を回して、星に光をとどける',art:'circuit'},
    suzu:{no:'第十三頁',title:'鈴のきおく',sub:'夜の庭で鳴る鈴を、おぼえる',art:'bells'},
    kiru:{no:'第十四頁',title:'紙きり',sub:'まいあがる切り紙を、指で切る',art:'cuts'},
    golf:{no:'第十五頁',title:'紙玉ころがし',sub:'まるめた紙玉を、インク壺へ',art:'golf'},
    shimi:{no:'第十六頁',title:'紙魚たたき',sub:'本を食べる虫から、頁をまもる',art:'shimi'},
    efuda:{no:'第十七頁',title:'絵札あわせ',sub:'伏せた絵札を、めくってそろえる',art:'cards'},
    kaeru:{no:'第十八頁',title:'折りがえる',sub:'机の上を、前へ前へとぴょん',art:'frog'},
    sumi:{no:'第十九頁',title:'墨だまりさがし',sub:'数をたよりに、かくれた墨をさがす',art:'mines'},
    kasane:{no:'第二十頁',title:'頁かさね',sub:'紙の束をかさねて、一冊の本に',art:'stack2'},
    oshi:{no:'第二十一頁',title:'本おし',sub:'ちらばった本を、光る場所へ',art:'push'},
    nobori:{no:'第二十二頁',title:'頁のぼり',sub:'宙にうかぶ本をはねて、塔をのぼる',art:'climb'},
    kenban:{no:'第二十三頁',title:'墨の鍵盤',sub:'流れてくる墨の鍵で、曲をひく',art:'keys'},
    garasu:{no:'第二十四頁',title:'色ガラスくぐり',sub:'おなじ色だけが、通りぬけられる',art:'glass'},
    fusen:{no:'第二十五頁',title:'紙風船うち',sub:'おなじ色の紙風船を、ぽんとそろえる',art:'balloons'},
    furou:{no:'第二十六頁',title:'封蝋そろえ',sub:'手紙の封蝋を、三つならべる',art:'seals'},
    tsuru:{no:'第二十七頁',title:'折り鶴とび',sub:'本の山のあいだを、はばたいてぬける',art:'crane'},
    sumie:{no:'第二十八頁',title:'墨絵とき',sub:'数をたよりに、かくれた墨絵をうかべる',art:'nonogram'},
    mamori:{no:'第二十九頁',title:'灯りまもり',sub:'墨の蛾から、ランプの灯をまもる',art:'moths'},
    hitofude:{no:'第三十頁',title:'ひと筆がき',sub:'すべてのマスを、ひと筆で',art:'stroke'},
    ehagaki:{no:'第三十一頁',title:'絵はがきならべ',sub:'ばらばらの絵はがきを、もとの絵に',art:'slide'},
    futatsu:{no:'第三十二頁',title:'ふたつの頁',sub:'にているふたつの頁の、ちがいをさがす',art:'twin'},
    mado:{no:'第三十三頁',title:'窓あかり',sub:'夜の紙の町に、灯りをともす',art:'windows'},
    kuzu:{no:'第三十四頁',title:'星くず落とし',sub:'鋲にはねる星くずで、箱をねらう',art:'pegs'},
    masume:{no:'第三十五頁',title:'升目うめ',sub:'たてにも、よこにも、同じ数はひとつ',art:'sudoku'},
    hondana:{no:'第三十六頁',title:'本だなうつし',sub:'大きな本を、小さな本の上にのせないで',art:'hanoi'},
    jou:{no:'第三十七頁',title:'本の錠あけ',sub:'回る針を、金の点でぴたりと',art:'lock'},
    honnuki:{no:'第三十八頁',title:'本ぬき',sub:'本をすべらせて、赤い本を外へ',art:'unblock'},
    pensaki:{no:'第三十九頁',title:'ペン先よけ',sub:'左か右か、ペン先のない方へ',art:'quills'},
    ura:{no:'第四十頁',title:'うらがえし札',sub:'はさんで、うらがえす',art:'reversi'},
    tsuri:{no:'第四十一頁',title:'吊り灯り',sub:'ひもを切って、ランタンへ',art:'hanging'},
    sanmai:{no:'第四十二頁',title:'三枚そろえ',sub:'おなじ絵を、トレーに三まい',art:'triple'},
    ango:{no:'第四十三頁',title:'色の暗号',sub:'金の点と銀の輪をたよりに',art:'code'},
    hashi:{no:'第四十四頁',title:'橋かけ島',sub:'島の数だけ、紙の橋を',art:'bridges'},
    hajiki:{no:'第四十五頁',title:'封蝋はじき',sub:'文鎮で、封蝋のコマをはじけ',art:'hockey'},
    bunchin:{no:'第四十六頁',title:'文鎮すべり',sub:'引いて、はなして、的のまん中へ',art:'curling'},
    kakomi:{no:'第四十七頁',title:'ます囲み',sub:'4つめの線で、ますをもらう',art:'boxes'},
    nijimi:{no:'第四十八頁',title:'にじみ染め',sub:'筆のすみから、紙いちめんを1色に',art:'flood'},
    kirinuki:{no:'第四十九頁',title:'切り抜き帖',sub:'おおいを切って、下の絵を出す',art:'xonix'},
    yottsu:{no:'第五十頁',title:'よっつ灯し',sub:'墨より先に、灯りを4つ',art:'connect4'},
    tourou:{no:'第五十一頁',title:'灯籠のぼり',sub:'手鏡で、灯籠をまもる',art:'riseup'},
    enpitsu:{no:'第五十二頁',title:'えんぴつ橋',sub:'のばして、たおして、わたる',art:'stick'},
    hitotsu:{no:'第五十三頁',title:'ひとつ残し',sub:'とびこえて、1つだけ残す',art:'pegs'},
    shizuku:{no:'第五十四頁',title:'しずく受け',sub:'墨の線で、光をみちびく',art:'glass'},
    otoshi:{no:'第五十五頁',title:'灯りおとし',sub:'塔を回して、すきまから下へ',art:'helix'},
    kakure:{no:'第五十六頁',title:'かくれ舟',sub:'小石を落として、舟をさがす',art:'battleship'},
    tanemaki:{no:'第五十七頁',title:'星の種まき',sub:'まいて、袋にためる',art:'mancala'},
    suikomi:{no:'第五十八頁',title:'星窓すいこみ',sub:'小さいものから、のみこんで育つ',art:'hole'},
    fusebon:{no:'第五十九頁',title:'伏せ本さがし',sub:'灯りの本を、目でおいかける',art:'shells'},
    shiori:{no:'第六十頁',title:'しおりぶらんこ',sub:'かけて、はなして、とんでいく',art:'swing'}
  };
  function drawArt(g,kind,cx0,cy0,r){
    let sd=11;const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
    g.save();g.beginPath();g.arc(cx0,cy0,r,0,6.28);g.clip();
    if(kind==='stars'){const bg=g.createRadialGradient(cx0,cy0,0,cx0,cy0,r);bg.addColorStop(0,'#2a2160');bg.addColorStop(1,'#0b0820');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      for(let i=0;i<70;i++){g.fillStyle=`rgba(255,250,230,${rnd()*.8})`;g.fillRect(cx0-r+rnd()*2*r,cy0-r+rnd()*2*r,1.5,1.5)}
      const pts=[[-.5,.3],[-.2,-.2],[.15,.05],[.45,-.4]].map(([x,y])=>[cx0+x*r,cy0+y*r]);g.strokeStyle='rgba(190,230,255,.9)';g.lineWidth=r*.03;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
      g.fillStyle='#8fd0ff';pts.forEach(([x,y])=>{g.beginPath();g.arc(x,y,r*.07,0,6.28);g.fill()});}
    else if(kind==='clouds'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#6c5b9e');bg.addColorStop(.6,'#e59aa6');bg.addColorStop(1,'#fbcf9b');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#fff0c8';g.beginPath();g.arc(cx0+r*.35,cy0+r*.35,r*.3,0,6.28);g.fill();
      g.fillStyle='#8f5f86';g.beginPath();g.moveTo(cx0-r,cy0+r);g.quadraticCurveTo(cx0-r*.3,cy0+r*.35,cx0+r*.2,cy0+r*.75);g.quadraticCurveTo(cx0+r*.6,cy0+r*.5,cx0+r,cy0+r*.7);g.lineTo(cx0+r,cy0+r);g.fill();
      g.fillStyle='#fff8f2';[[-.55,-.05,.6],[.05,-.42,.5]].forEach(([x,y,w])=>{B.rr(g,cx0+x*r,cy0+y*r,w*r,r*.16,r*.08);g.fill()});
      g.fillStyle='#ffd27a';g.beginPath();g.arc(cx0-r*.25,cy0-r*.17,r*.09,0,6.28);g.fill();}
    else if(kind==='boats'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1b4a58');bg.addColorStop(1,'#0a2730');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const boat=(x,y,l,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x,y-r*.09);g.lineTo(x+l-r*.12,y-r*.09);g.lineTo(x+l,y);g.lineTo(x+l-r*.12,y+r*.09);g.lineTo(x,y+r*.09);g.fill()};
      boat(cx0-r*.6,cy0-r*.32,r*.7,'#e8574f');boat(cx0-r*.25,cy0+r*.03,r*.85,'#f2d43f');boat(cx0-r*.7,cy0+r*.4,r*.6,'#58c46a');
      for(let i=0;i<12;i++){g.fillStyle=`rgba(255,235,140,${.4+rnd()*.5})`;g.beginPath();g.arc(cx0-r+rnd()*2*r,cy0-r+rnd()*2*r,r*.025,0,6.28);g.fill()}}
    else if(kind==='lock'){g.fillStyle='#6b2a2a';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.strokeStyle='#c9a24a';g.lineWidth=1.5;g.strokeRect(cx0-r*.85,cy0-r*.85,r*1.7,r*1.7);
      g.fillStyle='#b08a3a';g.beginPath();g.arc(cx0,cy0,r*.55,0,6.28);g.fill();g.fillStyle='#3a2418';g.beginPath();g.arc(cx0,cy0,r*.47,0,6.28);g.fill();
      g.fillStyle='#ffe58a';g.beginPath();g.arc(cx0+Math.cos(.8)*r*.38,cy0+Math.sin(.8)*r*.38,r*.05,0,6.28);g.fill();g.strokeStyle='#e8d8b0';g.lineWidth=r*.04;g.beginPath();g.moveTo(cx0+Math.cos(-.4)*r*.28,cy0+Math.sin(-.4)*r*.28);g.lineTo(cx0+Math.cos(-.4)*r*.45,cy0+Math.sin(-.4)*r*.45);g.stroke()}
    else if(kind==='unblock'){g.fillStyle='#4a2e1c';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.26,x0=cx0-3*s,y0=cy0-3*s;g.fillStyle='#e6d3ac';g.fillRect(x0,y0,6*s,6*s);
      g.fillStyle='rgba(255,230,140,.8)';g.fillRect(x0+6*s,y0+2*s+2,r,s-4);
      [[0,2,2,1,'#8e2f2a'],[2,0,1,3,'#2f5d9a'],[3,3,1,2,'#4c6b4a'],[4,0,2,1,'#b0843a'],[0,4,3,1,'#6b3f7a'],[5,1,1,2,'#2f6b6b']].forEach(([x,y,w,h,c])=>{g.fillStyle=c;g.fillRect(x0+x*s+1.5,y0+y*s+1.5,w*s-3,h*s-3);g.fillStyle='#d9b45a';if(w>h)g.fillRect(x0+x*s+s*.3,y0+y*s+2,1.5,s-4);else g.fillRect(x0+x*s+2,y0+y*s+s*.3,s-4,1.5)})}
    else if(kind==='quills'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1d1530');bg.addColorStop(1,'#4a3020');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const C=['#8e2f2a','#2f5d9a','#4c6b4a','#b0843a','#6b3f7a','#2f6b6b'],bw=r*.6,bh=r*.2;
      C.forEach((c,i)=>{const y=cy0+r*.55-i*bh;g.fillStyle=c;g.fillRect(cx0-bw/2,y-bh/2+1,bw,bh-2);g.fillStyle='#d9b45a';g.fillRect(cx0-bw/2+3,y-bh/2+3,1.5,bh-6);
        const d=i===1?1:i===3?-1:0;if(d){g.fillStyle='#f3ead8';g.beginPath();g.moveTo(cx0+d*bw/2,y);g.quadraticCurveTo(cx0+d*(bw/2+r*.25),y-bh*.9,cx0+d*(bw/2+r*.45),y-bh*.3);g.quadraticCurveTo(cx0+d*(bw/2+r*.25),y+bh*.1,cx0+d*bw/2,y+3);g.fill();g.fillStyle='#2a2a33';g.fillRect(cx0+d*(bw/2+r*.43)-1.5,y-bh*.3,3,bh*.5)}});
      g.fillStyle='#efe2c4';g.beginPath();g.arc(cx0-bw/2-r*.18,cy0+r*.38,r*.08,0,6.28);g.fill();g.beginPath();g.moveTo(cx0-bw/2-r*.3,cy0+r*.66);g.lineTo(cx0-bw/2-r*.06,cy0+r*.66);g.lineTo(cx0-bw/2-r*.12,cy0+r*.46);g.lineTo(cx0-bw/2-r*.24,cy0+r*.46);g.fill()}
    else if(kind==='reversi'){g.fillStyle='#2f4a3a';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.36,x0=cx0-2*s,y0=cy0-2*s;g.strokeStyle='rgba(201,162,74,.6)';g.lineWidth=1;
      for(let k=0;k<=4;k++){g.beginPath();g.moveTo(x0+k*s,y0);g.lineTo(x0+k*s,y0+4*s);g.moveTo(x0,y0+k*s);g.lineTo(x0+4*s,y0+k*s);g.stroke()}
      const m=[[0,0,2,0],[0,1,2,0],[1,1,1,2],[0,0,1,0]];m.forEach((row,y)=>row.forEach((v,x)=>{if(!v)return;g.fillStyle=v===1?'#f3e7cc':'#26222c';g.beginPath();g.arc(x0+x*s+s/2,y0+y*s+s/2,s*.38,0,6.28);g.fill();g.strokeStyle=v===1?'#c9a24a':'rgba(160,150,190,.7)';g.stroke()}))}
    else if(kind==='hanging'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1b1640');bg.addColorStop(1,'#3d2f5b');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#6a4128';g.fillRect(cx0-r,cy0-r*.75,2*r,r*.12);const bx=cx0+r*.05,by=cy0-r*.12;g.strokeStyle='#e8d8b0';g.lineWidth=r*.025;
      for(const ax of[-.45,.5]){g.beginPath();g.moveTo(cx0+ax*r,cy0-r*.63);g.lineTo(bx,by);g.stroke();g.fillStyle='#c9a24a';g.beginPath();g.arc(cx0+ax*r,cy0-r*.63,r*.05,0,6.28);g.fill()}
      const gl=g.createRadialGradient(bx,by,0,bx,by,r*.25);gl.addColorStop(0,'rgba(255,230,150,.7)');gl.addColorStop(1,'rgba(255,230,150,0)');g.fillStyle=gl;g.beginPath();g.arc(bx,by,r*.25,0,6.28);g.fill();g.fillStyle='#fff3c0';g.beginPath();g.arc(bx,by,r*.09,0,6.28);g.fill();
      g.fillStyle='#e8d6ae';g.beginPath();g.moveTo(cx0-r*.2,cy0+r*.4);g.quadraticCurveTo(cx0-r*.3,cy0+r*.62,cx0-r*.14,cy0+r*.8);g.lineTo(cx0+r*.14,cy0+r*.8);g.quadraticCurveTo(cx0+r*.3,cy0+r*.62,cx0+r*.2,cy0+r*.4);g.fill();g.fillStyle='#5a3520';g.fillRect(cx0-r*.22,cy0+r*.37,r*.44,r*.05)}
    else if(kind==='triple'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.36;
      const tile=(x,y,c)=>{g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x+2,y+3,s,s);g.fillStyle='#f3e7cc';g.fillRect(x,y,s,s);g.fillStyle=c;g.beginPath();g.arc(x+s/2,y+s/2,s*.22,0,6.28);g.fill()};
      tile(cx0-s*1.3,cy0-s*1.4,'#2f5d9a');tile(cx0-s*.2,cy0-s*1.4,'#4c6b4a');tile(cx0-s*.75,cy0-s*.9,'#b0843a');tile(cx0+s*.3,cy0-s*.9,'#2f5d9a');
      g.fillStyle='#6a4128';g.fillRect(cx0-r*.85,cy0+r*.3,r*1.7,s*1.1);[0,1,2].forEach(i=>tile(cx0-r*.78+i*(s+3),cy0+r*.3+s*.05,'#8e2f2a'))}
    else if(kind==='code'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#efe2c4';g.fillRect(cx0-r*.62,cy0-r*.7,r*1.24,r*1.4);
      const C=['#c0392b','#2f5d9a','#4c8a4a','#d9a63a','#7a4a9a'],rows=[[0,1,2,3],[1,0,3,4],[1,3,0,2]];
      g.fillStyle='#8e2f2a';for(let i=0;i<4;i++){g.beginPath();g.arc(cx0-r*.45+i*r*.24,cy0-r*.5,r*.09,0,6.28);g.fill()}
      rows.forEach((row,j)=>{const y=cy0-r*.15+j*r*.28;row.forEach((c,i)=>{g.fillStyle=C[c];g.beginPath();g.arc(cx0-r*.45+i*r*.24,y,r*.09,0,6.28);g.fill()});
        [[1,1],[2,1],[3,1]][j].forEach((n,k)=>{for(let q=0;q<n;q++){g.fillStyle=k?'#8f8f9a':'#d9a63a';g.beginPath();g.arc(cx0+r*.5+k*r*.1,y,r*.035,0,6.28);g.fill()}})})}
    else if(kind==='bridges'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1f4a5a');bg.addColorStop(1,'#123040');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const P=[[-.5,-.45,'3'],[.45,-.45,'2'],[-.5,.4,'2'],[.45,.4,'1'],[0,0,'']];g.fillStyle='#e8d3a6';
      g.fillRect(cx0-r*.5,cy0-r*.49,r*.95,r*.04);g.fillRect(cx0-r*.5,cy0-r*.41,r*.95,r*.04);g.fillRect(cx0-r*.52,cy0-r*.45,r*.04,r*.85);g.fillRect(cx0+r*.43,cy0-r*.45,r*.04,r*.85);
      P.slice(0,4).forEach(([x,y,n])=>{g.fillStyle=n==='1'?'#d9b45a':'#7a9a5a';g.beginPath();g.arc(cx0+x*r,cy0+y*r,r*.17,0,6.28);g.fill();g.fillStyle='#fff8e0';g.font=`800 ${Math.round(r*.2)}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,cx0+x*r,cy0+y*r+1)})}
    else if(kind==='hockey'){g.fillStyle='#6a4128';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#efe2c4';g.fillRect(cx0-r*.55,cy0-r*.8,r*1.1,r*1.6);
      g.fillStyle='#1a1210';g.fillRect(cx0-r*.22,cy0-r*.84,r*.44,r*.06);g.fillRect(cx0-r*.22,cy0+r*.78,r*.44,r*.06);g.strokeStyle='rgba(142,47,42,.4)';g.lineWidth=1.5;g.beginPath();g.arc(cx0,cy0,r*.18,0,6.28);g.stroke();
      g.fillStyle='#26222c';g.beginPath();g.arc(cx0+r*.1,cy0-r*.5,r*.14,0,6.28);g.fill();g.fillStyle='#c9a24a';g.beginPath();g.arc(cx0-r*.12,cy0+r*.5,r*.14,0,6.28);g.fill();g.fillStyle='#a3282a';g.beginPath();g.arc(cx0+r*.05,cy0+r*.12,r*.09,0,6.28);g.fill()}
    else if(kind==='curling'){g.fillStyle='#6a4128';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#efe2c4';g.fillRect(cx0-r*.5,cy0-r,r,2*r);
      [[.42,'rgba(47,93,154,.6)'],[.28,'#efe2c4'],[.17,'rgba(142,47,42,.6)'],[.06,'#efe2c4']].forEach(([k,c])=>{g.fillStyle=c;g.beginPath();g.arc(cx0,cy0-r*.35,r*k,0,6.28);g.fill()});
      [[.1,-.3,'#c9a24a'],[-.18,-.5,'#26222c'],[0,.55,'#c9a24a']].forEach(([x,y,c])=>{g.fillStyle=c;g.beginPath();g.arc(cx0+x*r,cy0+y*r,r*.09,0,6.28);g.fill()})}
    else if(kind==='boxes'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#efe2c4';g.fillRect(cx0-r*.62,cy0-r*.62,r*1.24,r*1.24);const s=r*.36,x0=cx0-s*1.5,y0=cx0-s*1.5-cx0+cy0;
      g.fillStyle='rgba(217,180,90,.5)';g.fillRect(x0+2,y0+2,s-4,s-4);g.fillStyle='rgba(38,34,44,.4)';g.fillRect(x0+s*2+2,y0+s+2,s-4,s-4);g.lineWidth=2.5;g.lineCap='round';
      [[0,0,1,0,'#b8862a'],[0,0,0,1,'#b8862a'],[1,0,1,1,'#b8862a'],[0,1,1,1,'#b8862a'],[2,1,3,1,'#26222c'],[3,1,3,2,'#26222c'],[2,2,3,2,'#26222c'],[2,1,2,2,'#26222c'],[1,2,1,3,'#b8862a'],[1,3,2,3,'#26222c']].forEach(([a,b,c,d,col])=>{g.strokeStyle=col;g.beginPath();g.moveTo(x0+a*s,y0+b*s);g.lineTo(x0+c*s,y0+d*s);g.stroke()});
      g.fillStyle='#5a3a22';for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.beginPath();g.arc(x0+x*s,y0+y*s,r*.03,0,6.28);g.fill()}}
    else if(kind==='flood'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const n=6,s=r*1.3/n,x0=cx0-r*.65,y0=cy0-r*.65,C=['#b8382c','#2f5d9a','#4c8a4a','#d9a63a'];
      const m=[1,1,1,0,3,3, 1,1,2,2,3,0, 1,1,1,2,0,0, 3,1,2,2,1,0, 3,3,0,1,1,2, 2,3,0,0,1,2];for(let i=0;i<36;i++){g.fillStyle=C[m[i]];g.fillRect(x0+(i%n)*s,y0+Math.floor(i/n)*s,s+.5,s+.5)}
      g.fillStyle='rgba(255,245,220,.18)';g.fillRect(x0,y0,s*3,s*2);g.fillRect(x0,y0+s*2,s*3,s);g.strokeStyle='#fff3d0';g.lineWidth=2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+s*3,y0);g.lineTo(x0+s*3,y0+s*3);g.lineTo(x0,y0+s*3);g.closePath();g.stroke();
      g.lineCap='round';g.strokeStyle='#7a4a2a';g.lineWidth=r*.07;g.beginPath();g.moveTo(x0-r*.2,y0+r*.12);g.lineTo(x0+r*.05,y0-r*.13);g.stroke();g.strokeStyle='#26222c';g.lineWidth=r*.1;g.beginPath();g.moveTo(x0+r*.08,y0-r*.03);g.lineTo(x0+r*.15,y0+r*.06);g.stroke()}
    else if(kind==='xonix'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const x0=cx0-r*.7,y0=cy0-r*.7,w=r*1.4;
      const sg=g.createLinearGradient(0,y0,0,y0+w);sg.addColorStop(0,'#f4c27a');sg.addColorStop(1,'#b4556a');g.fillStyle=sg;g.fillRect(x0,y0,w,w);g.fillStyle='#fff0c0';g.beginPath();g.arc(x0+w*.28,y0+w*.25,w*.1,0,6.28);g.fill();
      g.fillStyle='#5a4a6a';g.beginPath();g.moveTo(x0,y0+w);g.lineTo(x0,y0+w*.7);g.quadraticCurveTo(x0+w*.4,y0+w*.5,x0+w,y0+w*.72);g.lineTo(x0+w,y0+w);g.fill();
      g.fillStyle='#3b2636';g.beginPath();g.moveTo(x0+w*.5,y0);g.lineTo(x0+w,y0);g.lineTo(x0+w,y0+w);g.lineTo(x0+w*.2,y0+w);g.lineTo(x0+w*.2,y0+w*.6);g.lineTo(x0+w*.5,y0+w*.6);g.closePath();g.fill();
      g.strokeStyle='#f3d27a';g.lineWidth=r*.05;g.setLineDash([r*.08,r*.06]);g.beginPath();g.moveTo(x0+w*.5,y0);g.lineTo(x0+w*.5,y0+w*.6);g.lineTo(x0+w*.2,y0+w*.6);g.lineTo(x0+w*.2,y0+w);g.stroke();g.setLineDash([]);
      g.fillStyle='#c23a2e';g.beginPath();g.arc(x0+w*.75,y0+w*.4,r*.09,0,6.28);g.fill()}
    else if(kind==='connect4'){g.fillStyle='#2a3460';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*1.7/7,x0=cx0-s*3.5,y0=cy0-s*2.6;
      const on={'0,5':1,'1,5':2,'2,5':1,'2,4':1,'3,5':2,'3,4':1,'3,3':1,'4,5':2,'4,4':2,'4,3':2,'5,5':1,'3,2':1,'1,4':1,'2,3':1};
      g.fillStyle='#e9dcbc';g.beginPath();g.rect(x0-s*.2,y0-s*.2,s*7.4,s*6.4);for(let c=0;c<7;c++)for(let q=0;q<6;q++){const x=x0+(c+.5)*s,y=y0+(q+.5)*s;g.moveTo(x+s*.4,y);g.arc(x,y,s*.4,0,Math.PI*2)}g.fill('evenodd');
      for(const k in on){const[c,q]=k.split(',').map(Number);g.fillStyle=on[k]===1?'#f0c45a':'#2a2236';g.beginPath();g.arc(x0+(c+.5)*s,y0+(q+.5)*s,s*.36,0,6.28);g.fill()}
      g.strokeStyle='rgba(255,230,150,.9)';g.lineWidth=r*.04;g.beginPath();g.moveTo(x0+.5*s,y0+5.5*s);g.lineTo(x0+3.5*s,y0+2.5*s);g.stroke()}
    else if(kind==='riseup'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#22264a');bg.addColorStop(1,'#4a3a6a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const gl=g.createRadialGradient(cx0,cy0+r*.4,2,cx0,cy0+r*.4,r*.5);gl.addColorStop(0,'rgba(255,190,100,.5)');gl.addColorStop(1,'rgba(255,190,100,0)');g.fillStyle=gl;g.fillRect(cx0-r,cy0-r*.1,2*r,r);
      const L=r*.2,x=cx0,y=cy0+r*.42;g.fillStyle='#f2a45a';g.beginPath();g.moveTo(x-L*.8,y-L);g.lineTo(x+L*.8,y-L);g.quadraticCurveTo(x+L*1.15,y,x+L*.7,y+L);g.lineTo(x-L*.7,y+L);g.quadraticCurveTo(x-L*1.15,y,x-L*.8,y-L);g.fill();
      g.fillStyle='#e8c46a';g.strokeStyle='#6a4a18';g.lineWidth=r*.025;g.beginPath();g.arc(cx0+r*.08,cy0,r*.17,0,6.28);g.fill();g.stroke();
      [[-.45,-.5,.11,'#efe2c4'],[.4,-.45,.14,'#262034'],[-.15,-.7,.09,'#efe2c4'],[.65,-.1,.08,'#efe2c4'],[-.6,-.05,.1,'#efe2c4']].forEach(([a,b,q,c])=>{g.fillStyle=c;g.beginPath();g.arc(cx0+a*r,cy0+b*r,q*r,0,6.28);g.fill()})}
    else if(kind==='stick'){g.fillStyle='#3a2a30';g.fillRect(cx0-r,cy0-r,2*r,2*r);const gy=cy0+r*.2,C=['#8e2f2a','#2f5d9a','#4c7a4a','#b0843a','#6a4a8a'];
      [[-r*.9,r*.55],[r*.35,r*.45]].forEach(([x,w],j)=>{for(let k=0;k<3;k++){g.fillStyle=C[(k+j*2)%5];g.fillRect(cx0+x,gy+k*r*.27,w,r*.27)}});g.fillStyle='#e9c25a';g.fillRect(cx0+r*.35+r*.18,gy-r*.03,r*.1,r*.04);
      g.fillStyle='#e8b83a';g.fillRect(cx0-r*.35,gy-r*.08,r*.62,r*.08);g.fillStyle='#efd9b0';g.beginPath();g.moveTo(cx0+r*.27,gy-r*.08);g.lineTo(cx0+r*.38,gy-r*.04);g.lineTo(cx0+r*.27,gy);g.fill();
      g.fillStyle='#f4ead0';g.strokeStyle='#8a6a40';g.lineWidth=r*.02;g.beginPath();g.arc(cx0-r*.55,gy-r*.42,r*.1,0,6.28);g.fill();g.stroke();g.beginPath();g.moveTo(cx0-r*.66,gy);g.lineTo(cx0-r*.44,gy);g.lineTo(cx0-r*.47,gy-r*.3);g.lineTo(cx0-r*.63,gy-r*.3);g.closePath();g.fill();g.stroke()}
    else if(kind==='pegs'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.26,x0=cx0-s*3,y0=cy0-s*3;g.fillStyle='#efe2c4';g.fillRect(x0+s*1.5,y0-s*.5,s*3,s*7);g.fillRect(x0-s*.5,y0+s*1.5,s*7,s*3);
      const on={'3,1':1,'2,3':1,'3,3':1,'4,4':1,'3,5':1,'5,3':1};for(let y=0;y<7;y++)for(let x=0;x<7;x++){if(!((x>=2&&x<=4)||(y>=2&&y<=4)))continue;const k=on[x+','+y];g.fillStyle=k?'#9a2e28':'rgba(90,60,35,.45)';g.beginPath();g.arc(x0+x*s,y0+y*s,k?s*.38:s*.16,0,6.28);g.fill()}
      g.strokeStyle='#c9a24a';g.lineWidth=r*.02;g.beginPath();g.arc(x0+3*s,y0+3*s,s*.6,0,6.28);g.stroke()}
    else if(kind==='glass'){g.fillStyle='#ece0c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.save();g.translate(cx0-r*.55,cy0-r*.55);g.rotate(.9);g.fillStyle='#2f5d9a';g.fillRect(-r*.14,-r*.2,r*.28,r*.36);g.restore();
      g.strokeStyle='#22203a';g.lineWidth=r*.07;g.lineCap='round';g.beginPath();g.moveTo(cx0-r*.5,cy0-r*.25);g.lineTo(cx0,cy0+r*.05);g.lineTo(cx0+r*.3,cy0+r*.15);g.stroke();
      g.fillStyle='#ffd877';for(let i=0;i<6;i++){const u=i/5;g.beginPath();g.arc(cx0-r*.45+u*r*.85,cy0-r*.3+u*r*.42+(u>.8?r*.15:0),r*.05,0,6.28);g.fill()}
      g.fillStyle='rgba(200,230,240,.35)';g.fillRect(cx0+r*.25,cy0+r*.25,r*.5,r*.45);g.fillStyle='#ffd877';g.fillRect(cx0+r*.27,cy0+r*.5,r*.46,r*.18);g.strokeStyle='#5a7a8c';g.lineWidth=r*.05;g.beginPath();g.moveTo(cx0+r*.25,cy0+r*.25);g.lineTo(cx0+r*.25,cy0+r*.7);g.lineTo(cx0+r*.75,cy0+r*.7);g.lineTo(cx0+r*.75,cy0+r*.25);g.stroke()}
    else if(kind==='helix'){g.fillStyle='#2a1e30';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#a8743e';g.fillRect(cx0-r*.16,cy0-r,r*.32,2*r);
      [[-.5,'#efe2c4',[0,.9]],[0,'#efe2c4',[.3,1]],[.55,'#f0c45a',[0,1]]].forEach(([oy,c,[a,b]])=>{const y=cy0+oy*r;g.fillStyle=c;g.beginPath();g.ellipse(cx0,y,r*.75,r*.22,0,a*6.28,b*6.28);g.ellipse(cx0,y,r*.22,r*.07,0,b*6.28,a*6.28,true);g.closePath();g.fill()});
      g.fillStyle='#2a2236';g.beginPath();g.ellipse(cx0,cy0,r*.75,r*.22,0,.2,.9);g.ellipse(cx0,cy0,r*.22,r*.07,0,.9,.2,true);g.closePath();g.fill();
      g.fillStyle='#ffe08a';g.beginPath();g.arc(cx0,cy0-r*.25,r*.1,0,6.28);g.fill()}
    else if(kind==='battleship'){g.fillStyle='#5f9aa2';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r/2;g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(cx0+i*s,cy0-r);g.lineTo(cx0+i*s,cy0+r);g.moveTo(cx0-r,cy0+i*s);g.lineTo(cx0+r,cy0+i*s);g.stroke()}
      g.fillStyle='#efe2c4';g.beginPath();g.moveTo(cx0-r*.9,cy0-r*.45);g.lineTo(cx0+r*.05,cy0-r*.45);g.lineTo(cx0-r*.08,cy0-r*.15);g.lineTo(cx0-r*.78,cy0-r*.15);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.moveTo(cx0-r*.55,cy0-r*.45);g.lineTo(cx0-r*.42,cy0-r*.7);g.lineTo(cx0-r*.3,cy0-r*.45);g.fill();
      g.fillStyle='#c0392b';[[.25,.25],[.75,.25]].forEach(([a,b])=>{g.beginPath();g.arc(cx0+a*r,cy0+b*r,r*.16,0,6.28);g.fill()});g.strokeStyle='#fff';g.lineWidth=r*.04;g.beginPath();g.arc(cx0-r*.25,cy0+r*.75,r*.13,0,6.28);g.stroke()}
    else if(kind==='mancala'){g.fillStyle='#2c2440';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#6a4a30';g.beginPath();g.roundRect(cx0-r*.75,cy0-r*.85,r*1.5,r*1.7,r*.2);g.fill();
      g.fillStyle='#cfc4b4';g.beginPath();g.roundRect(cx0-r*.4,cy0-r*.78,r*.8,r*.22,r*.11);g.fill();g.fillStyle='#e9dcbc';g.beginPath();g.roundRect(cx0-r*.4,cy0+r*.56,r*.8,r*.22,r*.11);g.fill();
      for(let i=0;i<3;i++){const y=cy0-r*.32+i*r*.32;g.fillStyle='#cfc4b4';g.beginPath();g.arc(cx0-r*.42,y,r*.13,0,Math.PI*2);g.fill();g.fillStyle='#e9dcbc';g.beginPath();g.arc(cx0+r*.42,y,r*.13,0,Math.PI*2);g.fill()}
      g.fillStyle='#f3d27a';for(const[x,y]of[[cx0+r*.42,cy0-r*.32],[cx0+r*.38,cy0],[cx0,cy0+r*.67],[cx0-r*.1,cy0+r*.64]]){g.beginPath();for(let q=0;q<10;q++){const a=-Math.PI/2+q*Math.PI/5,s=q%2?r*.025:r*.06;g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s)}g.fill()}}
    else if(kind==='hole'){g.fillStyle='#ece0c2';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.strokeStyle='rgba(120,140,170,.25)';g.lineWidth=1;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(cx0-r,cy0+i*r*.28);g.lineTo(cx0+r,cy0+i*r*.28);g.stroke()}
      g.fillStyle='#1c1838';g.beginPath();g.arc(cx0,cy0+r*.1,r*.48,0,Math.PI*2);g.fill();g.strokeStyle='#efe3c4';g.lineWidth=3;g.stroke();g.fillStyle='#fff3c4';for(let i=0;i<9;i++){const a=i*2.4,d=r*.4*Math.sqrt((i+1)/10);g.beginPath();g.arc(cx0+Math.cos(a)*d,cy0+r*.1+Math.sin(a)*d,1.4,0,Math.PI*2);g.fill()}
      g.fillStyle='#b5523b';g.beginPath();g.arc(cx0-r*.62,cy0-r*.6,r*.12,0,Math.PI*2);g.fill();g.fillStyle='#3f6b8f';g.fillRect(cx0+r*.4,cy0-r*.75,r*.3,r*.38);g.fillStyle='#26222e';g.beginPath();g.arc(cx0+r*.6,cy0+r*.65,r*.15,0,Math.PI*2);g.fill();g.fillStyle='#c9a24a';g.beginPath();g.arc(cx0+r*.6,cy0+r*.65,r*.06,0,Math.PI*2);g.fill()}
    else if(kind==='shells'){g.fillStyle='#2e2236';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#6a4a30';g.fillRect(cx0-r,cy0+r*.3,2*r,r*.7);
      const gl=g.createRadialGradient(cx0,cy0+r*.3,0,cx0,cy0+r*.3,r*.35);gl.addColorStop(0,'rgba(255,236,160,.9)');gl.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gl;g.beginPath();g.arc(cx0,cy0+r*.3,r*.35,0,Math.PI*2);g.fill();g.fillStyle='#fff3c4';g.beginPath();g.arc(cx0,cy0+r*.3,r*.12,0,Math.PI*2);g.fill();
      for(const[dx,dy]of[[-.62,0],[.62,0],[0,-.38]]){const x=cx0+dx*r,y=cy0+r*.42+dy*r;g.fillStyle='#8a3a32';g.beginPath();g.moveTo(x-r*.3,y);g.lineTo(x,y-r*.62);g.lineTo(x+r*.3,y);g.closePath();g.fill();g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.moveTo(x,y-r*.62);g.lineTo(x+r*.3,y);g.lineTo(x,y);g.closePath();g.fill();g.strokeStyle='#e8c66a';g.lineWidth=1.2;g.beginPath();g.moveTo(x-r*.2,y-r*.05);g.lineTo(x-r*.03,y-r*.45);g.stroke()}}
    else if(kind==='swing'){g.fillStyle='#2a2238';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#382c50';g.beginPath();g.moveTo(cx0-r,cy0+r);g.lineTo(cx0-r,cy0+r*.6);for(let i=0;i<=8;i++)g.lineTo(cx0-r+i*r/4,cy0+r*.6+Math.sin(i*1.3)*r*.06);g.lineTo(cx0+r,cy0+r);g.fill();
      const st=(x,y,s)=>{g.fillStyle='#d9b04e';g.beginPath();for(let q=0;q<10;q++){const a=-Math.PI/2+q*Math.PI/5,k=q%2?s*.45:s;g.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}g.fill()};
      const px=cx0-r*.45,py=cy0-r*.55,dx=cx0+r*.05,dy=cy0+r*.05;g.strokeStyle='rgba(201,162,74,.5)';g.lineWidth=1;g.beginPath();g.moveTo(px,cy0-r);g.lineTo(px,py);g.moveTo(cx0+r*.55,cy0-r);g.lineTo(cx0+r*.55,cy0-r*.4);g.stroke();
      g.strokeStyle='#b5413a';g.lineWidth=2.5;g.beginPath();g.moveTo(px,py);g.lineTo(dx,dy-r*.12);g.stroke();st(px,py,r*.13);st(cx0+r*.55,cy0-r*.4,r*.13);
      g.fillStyle='#f4ecd8';g.beginPath();g.arc(dx,dy-r*.14,r*.09,0,Math.PI*2);g.fill();g.beginPath();g.moveTo(dx-r*.12,dy+r*.18);g.lineTo(dx+r*.12,dy+r*.18);g.lineTo(dx,dy-r*.06);g.closePath();g.fill()}
    else if(kind==='hanoi'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#7a4a2a';g.fillRect(cx0-r,cy0+r*.45,2*r,r*.1);const C=['#8e2f2a','#b0843a','#4c6b4a','#2f5d9a'],bh=r*.13;
      [[0,[4,3]],[1,[1]],[2,[2]]].forEach(([p,ks])=>ks.forEach((k,i)=>{const w=r*(.2+.12*k),x=cx0-r*.65+p*r*.65-w/2,y=cy0+r*.45-(i+1)*bh;g.fillStyle=C[k-1];g.fillRect(x,y,w,bh-1.5);g.fillStyle='#d9b45a';g.fillRect(x+2,y+1,1.5,bh-3.5)}))}
    else if(kind==='sudoku'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.38,x0=cx0-2*s,y0=cy0-2*s,K=['一','二','三','四'];const m=[[1,0,3,0],[0,4,0,2],[2,0,4,0],[0,3,0,1]];
      g.textAlign='center';g.textBaseline='middle';g.font=`800 ${Math.round(s*.55)}px serif`;m.forEach((row,y)=>row.forEach((v,x)=>{if(v){g.fillStyle=(x+y)%3?'#3a2a1c':'#8e2f2a';g.fillText(K[v-1],x0+x*s+s/2,y0+y*s+s/2)}}));
      g.strokeStyle='rgba(120,90,60,.4)';g.lineWidth=1;for(let k=0;k<=4;k++){g.lineWidth=k%2?1:2.5;g.strokeStyle=k%2?'rgba(120,90,60,.4)':'#5a3a22';g.beginPath();g.moveTo(x0+k*s,y0);g.lineTo(x0+k*s,y0+4*s);g.moveTo(x0,y0+k*s);g.lineTo(x0+4*s,y0+k*s);g.stroke()}}
    else if(kind==='pegs'){g.fillStyle='#22284a';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#c9a24a';for(let row=0;row<5;row++)for(let i=0;i<6;i++){g.beginPath();g.arc(cx0-r*.75+i*r*.3+(row%2?r*.15:0),cy0-r*.6+row*r*.25,r*.035,0,6.28);g.fill()}
      for(let i=1;i<5;i++)g.fillRect(cx0-r+i*r*.4-1,cy0+r*.65,2,r*.35);g.fillStyle='#fff6c8';g.beginPath();g.arc(cx0+r*.1,cy0-r*.25,r*.06,0,6.28);g.fill();g.fillStyle='#fff0c8';g.beginPath();g.arc(cx0-r*.4,cy0+r*.4,r*.09,.6,5.6);g.fill()}
    else if(kind==='windows'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#141a3a');bg.addColorStop(1,'#34305a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const s=r*.38,x0=cx0-s*1.5,y0=cy0-s*1.2;g.fillStyle='#6a3a3a';g.beginPath();g.moveTo(x0-s*.3,y0-s*.15);g.lineTo(cx0,y0-s*.9);g.lineTo(x0+3.3*s,y0-s*.15);g.fill();g.fillStyle='#8a6a50';g.fillRect(x0-s*.15,y0-s*.15,3.3*s,3.3*s);
      const on=[1,0,1,1,1,0,0,1,1];on.forEach((v,i)=>{const X=x0+(i%3)*s,Y=y0+Math.floor(i/3)*s;g.fillStyle=v?'#ffd884':'#2a2440';g.fillRect(X+s*.12,Y+s*.12,s*.76,s*.76);g.strokeStyle='#4a2e22';g.lineWidth=2;g.strokeRect(X+s*.12,Y+s*.12,s*.76,s*.76)})}
    else if(kind==='twin'){g.fillStyle='#4a2e22';g.fillRect(cx0-r,cy0-r,2*r,2*r);for(const[oy,diff]of[[-.85,false],[.08,true]]){const X=cx0-r*.75,Y=cy0+oy*r,w=r*1.5,h=r*.75;const bg=g.createLinearGradient(0,Y,0,Y+h);bg.addColorStop(0,'#2a2a5a');bg.addColorStop(1,'#6a5a9a');g.fillStyle=bg;g.fillRect(X,Y,w,h);
        g.fillStyle='#f2c84a';g.beginPath();g.arc(X+w*.25,Y+h*.4,h*.15,0,6.28);g.fill();g.fillStyle=diff?'#e05a6a':'#4ab0a0';g.beginPath();g.moveTo(X+w*.7,Y+h*.2);g.lineTo(X+w*.85,Y+h*.7);g.lineTo(X+w*.55,Y+h*.7);g.fill();
        if(!diff){g.fillStyle='#f3e7cc';g.beginPath();g.arc(X+w*.45,Y+h*.75,h*.1,0,6.28);g.fill()}g.strokeStyle='#c9a24a';g.lineWidth=1.5;g.strokeRect(X,Y,w,h)}
      g.strokeStyle='#ffd860';g.lineWidth=r*.03;g.beginPath();g.arc(cx0+r*.3,cy0+r*.43,r*.2,0,6.28);g.stroke()}
    else if(kind==='slide'){const s=r*.42,x0=cx0-s*1.5,y0=cy0-s*1.5;const sky=g.createLinearGradient(0,y0,0,y0+3*s);sky.addColorStop(0,'#1c2450');sky.addColorStop(1,'#5a5aa0');
      const order=[0,1,2,3,-1,5,6,4,7];order.forEach((v,p)=>{const X=x0+(p%3)*s,Y=y0+Math.floor(p/3)*s;if(v<0){g.fillStyle='rgba(40,25,15,.6)';g.fillRect(X,Y,s,s);return}
        g.save();g.beginPath();g.rect(X+1,Y+1,s-2,s-2);g.clip();g.translate(X-(v%3)*s,Y-Math.floor(v/3)*s);g.fillStyle=sky;g.fillRect(x0,y0,3*s,3*s);g.fillStyle='#fff0c8';g.beginPath();g.arc(x0+2.2*s,y0+.6*s,s*.28,0,6.28);g.fill();g.fillStyle='#1a2a48';g.fillRect(x0,y0+1.9*s,3*s,1.1*s);g.fillStyle='#8e2f2a';g.fillRect(x0+.5*s,y0+2*s,s,s*.25);g.restore();g.strokeStyle='#f3e7cc';g.lineWidth=1.5;g.strokeRect(X+1,Y+1,s-2,s-2)})}
    else if(kind==='stroke'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.36,x0=cx0-s*2,y0=cy0-s*2;const P=[0,1,2,3,7,6,5,4,8,9,10,11,15,14,13];const C=i=>[x0+(i%4)*s+s/2,y0+Math.floor(i/4)*s+s/2];
      g.fillStyle='#221c2c';const[bx,by]=C(12);g.beginPath();g.arc(bx,by,s*.35,0,6.28);g.fill();
      g.strokeStyle='#1f1a24';g.lineWidth=s*.3;g.lineCap='round';g.lineJoin='round';g.beginPath();P.forEach((i,k)=>{const[x,y]=C(i);k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
      const[sx,sy]=C(0);g.fillStyle='#c9a24a';g.beginPath();g.arc(sx,sy,s*.25,0,6.28);g.fill()}
    else if(kind==='moths'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#12142a');bg.addColorStop(1,'#2a2034');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const gl=g.createRadialGradient(cx0,cy0+r*.6,0,cx0,cy0+r*.6,r*.9);gl.addColorStop(0,'rgba(255,210,120,.5)');gl.addColorStop(1,'rgba(255,210,120,0)');g.fillStyle=gl;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      [[-.4,-.45],[.1,-.6],[.45,-.3],[-.15,-.15]].forEach(([x,y])=>{const mx=cx0+x*r,my=cy0+y*r,s=r*.12;g.fillStyle='#2a2236';g.beginPath();g.ellipse(mx-s*.6,my,s*.7,s*.45,-.4,0,6.28);g.ellipse(mx+s*.6,my,s*.7,s*.45,.4,0,6.28);g.fill()});
      g.fillStyle='#fff6c8';[[0,.25],[.03,.05],[-.02,-.1]].forEach(([x,y])=>{g.beginPath();g.arc(cx0+x*r,cy0+y*r,r*.025,0,6.28);g.fill()});
      g.fillStyle='#c9a24a';g.beginPath();g.ellipse(cx0,cy0+r*.68,r*.14,r*.05,0,0,6.28);g.fill();g.fillStyle='#ffd27a';g.beginPath();g.moveTo(cx0,cy0+r*.42);g.quadraticCurveTo(cx0+r*.05,cy0+r*.55,cx0,cy0+r*.62);g.quadraticCurveTo(cx0-r*.05,cy0+r*.55,cx0,cy0+r*.42);g.fill()}
    else if(kind==='nonogram'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);const m=['.#.#.','#####','#####','.###.','..#..'],s=r*.28,x0=cx0-s*2.2,y0=cy0-s*2.2;
      g.fillStyle='#3a2a1c';g.font=`800 ${Math.round(s*.5)}px serif`;g.textAlign='center';g.textBaseline='middle';['1 1','5','5','3','1'].forEach((v,i)=>g.fillText(v,x0-s*.7,y0+i*s+s/2));
      m.forEach((row,y)=>[...row].forEach((ch,x)=>{g.fillStyle=(x+y)%2?'#f6ecd6':'#f1e5cb';g.fillRect(x0+x*s,y0+y*s,s,s);if(ch==='#'){g.fillStyle='#1f1a24';g.beginPath();g.arc(x0+x*s+s/2,y0+y*s+s/2,s*.44,0,6.28);g.fill()}}));
      g.strokeStyle='rgba(90,60,30,.6)';g.lineWidth=1;g.strokeRect(x0,y0,s*5,s*5)}
    else if(kind==='crane'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#f6d8b8');bg.addColorStop(1,'#e8a890');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const C=['#8e2f2a','#2f5d9a','#4c6b4a','#b0843a'];for(let i=0;i<4;i++){g.fillStyle=C[i];g.fillRect(cx0+r*.25,cy0-r+i*r*.13,r*.35,r*.12);g.fillStyle=C[3-i];g.fillRect(cx0+r*.25,cy0+r*.35+i*r*.13,r*.35,r*.12)}
      const s=r*.18,x=cx0-r*.3,y=cy0-r*.05;g.fillStyle='#f2a0a8';g.beginPath();g.moveTo(x-s*1.1,y);g.lineTo(x+s*.9,y);g.lineTo(x+s*1.25,y-s*.55);g.lineTo(x+s*.3,y+s*.45);g.lineTo(x-s*.5,y+s*.45);g.fill();g.fillStyle='#e87a8a';g.beginPath();g.moveTo(x-s*.3,y);g.lineTo(x+s*.5,y);g.lineTo(x-s*.1,y-s*1.1);g.fill()}
    else if(kind==='seals'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);const C=['#b8323a','#2f5d9a','#3f7a4a','#c9a24a'];const m=[[0,1,2,1],[3,0,0,0],[2,1,3,2],[1,3,2,0]];const s=r*.4;
      m.forEach((row,y)=>row.forEach((k,x)=>{const X=cx0+(x-1.5)*s,Y=cy0+(y-1.5)*s;g.fillStyle=C[k];g.beginPath();g.arc(X,Y,s*.4,0,6.28);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.arc(X,Y,s*.28,0,6.28);g.stroke()}));
      g.strokeStyle='#ffe58a';g.lineWidth=r*.03;g.strokeRect(cx0-1*s-s*.5,cy0-.5*s-s*.5,s*3,s)}
    else if(kind==='balloons'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#2a2450');bg.addColorStop(1,'#6a4a5a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const P=['#e05a6a','#f2c84a','#4ab0a0','#6a8ee0'],q=r*.15;g.fillStyle='#6a3e22';g.fillRect(cx0-r,cy0-r*.82,2*r,r*.1);
      for(let row=0;row<3;row++)for(let c=0;c<(row%2?5:6);c++){g.fillStyle=P[(row*2+c)%4];g.beginPath();g.arc(cx0-r*.75+c*2*q+(row%2?q:0),cy0-r*.57+row*q*1.73,q*.95,0,6.28);g.fill()}
      g.fillStyle='#4ab0a0';g.beginPath();g.arc(cx0,cy0+r*.55,q,0,6.28);g.fill();g.strokeStyle='rgba(255,240,200,.7)';g.setLineDash([r*.03,r*.04]);g.beginPath();g.moveTo(cx0,cy0+r*.4);g.lineTo(cx0+r*.25,cy0-r*.05);g.stroke();g.setLineDash([])}
    else if(kind==='glass'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1a1530');bg.addColorStop(1,'#3a2a40');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const C=['#e05a6a','#f2c84a','#4ab0a0','#7a6ad8'];g.lineWidth=r*.13;for(let i=0;i<4;i++){g.strokeStyle=C[i];g.beginPath();g.arc(cx0,cy0-r*.15,r*.5,.4+i*Math.PI/2,.4+(i+1)*Math.PI/2-.05);g.stroke()}
      g.fillStyle='#4ab0a0';g.beginPath();g.arc(cx0,cy0+r*.6,r*.08,0,6.28);g.fill()}
    else if(kind==='keys'){g.fillStyle='#f3e7cc';g.fillRect(cx0-r,cy0-r,2*r,2*r);const lw=r*.45,x0=cx0-lw*2;g.strokeStyle='rgba(90,70,50,.3)';g.lineWidth=1;
      for(let l=1;l<4;l++){g.beginPath();g.moveTo(x0+l*lw,cy0-r);g.lineTo(x0+l*lw,cy0+r);g.stroke()}
      [[1,-.95],[3,-.45],[0,.05],[2,.55]].forEach(([l,y])=>{g.fillStyle='#221c2c';g.fillRect(x0+l*lw+3,cy0+y*r,lw-6,r*.42);g.fillStyle='#c9a24a';g.beginPath();g.ellipse(x0+l*lw+lw*.42,cy0+y*r+r*.27,lw*.12,lw*.085,-.4,0,6.28);g.fill()})}
    else if(kind==='climb'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#281e40');bg.addColorStop(1,'#5a3c32');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      [[-.4,.6,'#8e2f2a'],[.3,.25,'#2f5d9a'],[-.2,-.1,'#4c6b4a'],[.4,-.45,'#b0843a'],[-.35,-.75,'#6b3f7a']].forEach(([x,y,c])=>{const X=cx0+x*r-r*.22,Y=cy0+y*r;g.fillStyle=c;g.fillRect(X,Y,r*.44,r*.06);g.fillStyle='#f6ecd6';g.fillRect(X+r*.02,Y-r*.03,r*.4,r*.04)});
      g.fillStyle='#ffd27a';g.beginPath();g.arc(cx0+r*.25,cy0+r*.02,r*.08,0,6.28);g.fill();g.strokeStyle='rgba(255,230,150,.5)';g.setLineDash([r*.03,r*.04]);g.beginPath();g.moveTo(cx0+r*.3,cy0+r*.2);g.quadraticCurveTo(cx0+r*.35,cy0-r*.2,cx0+r*.25,cy0-r*.05);g.stroke();g.setLineDash([])}
    else if(kind==='push'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.36;const m=['#####','#.$ #','# @ #','#####'];
      m.forEach((row,y)=>[...row].forEach((ch,x)=>{const X=cx0+(x-2.5)*s,Y=cy0+(y-2)*s;if(ch==='#'){g.fillStyle='#5a3420';g.fillRect(X,Y,s,s);g.fillStyle='#8e2f2a';g.fillRect(X+s*.15,Y+s*.2,s*.2,s*.6);g.fillStyle='#2f5d9a';g.fillRect(X+s*.4,Y+s*.25,s*.2,s*.55);g.fillStyle='#4c6b4a';g.fillRect(X+s*.65,Y+s*.2,s*.2,s*.6)}
        else{g.fillStyle='#efe2c4';g.fillRect(X,Y,s,s)}if(ch==='.'){g.fillStyle='rgba(255,220,120,.6)';g.fillRect(X+s*.15,Y+s*.15,s*.7,s*.7)}if(ch==='$'){g.fillStyle='#6b3f7a';g.fillRect(X+s*.1,Y+s*.15,s*.8,s*.7);g.fillStyle='#d9b45a';g.fillRect(X+s*.2,Y+s*.15,s*.06,s*.7)}
        if(ch==='@'){g.fillStyle='#ffd27a';g.beginPath();g.arc(X+s/2,Y+s*.55,s*.28,0,6.28);g.fill()}}))}
    else if(kind==='stack2'){g.fillStyle='#7a5236';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.38,gp=r*.04;const v=[[2,4,'',''],['',8,16,''],[2,'',32,64],['',4,'',128]];const C={2:'#f6ecd6',4:'#f0dfb8',8:'#f2c48a',16:'#e8a070',32:'#e07a6a',64:'#c85a5a',128:'#e8c86a'};
      for(let y=0;y<4;y++)for(let x=0;x<4;x++){const X=cx0-2*s-1.5*gp+x*(s+gp),Y=cy0-2*s-1.5*gp+y*(s+gp),n=v[y][x];g.fillStyle=n?C[n]:'rgba(30,15,5,.3)';g.fillRect(X,Y,s,s);
        if(n){g.fillStyle='#3a2a1c';g.font=`800 ${Math.round(s*(n>99?.32:.45))}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,X+s/2,Y+s/2)}}}
    else if(kind==='mines'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.36;const map=['c1c','1b2','c2c'];
      for(let y=0;y<3;y++)for(let x=0;x<3;x++){const ch=map[y][x],X=cx0+(x-1.5)*s,Y=cy0+(y-1.5)*s;g.fillStyle=ch==='c'?'#c9a77a':'#f6ecd6';g.fillRect(X+1,Y+1,s-2,s-2);
        if(ch==='b'){g.fillStyle='#1f1a30';g.beginPath();g.arc(X+s/2,Y+s/2,s*.3,0,6.28);g.fill()}else if(ch!=='c'){g.fillStyle=ch==='1'?'#2f5d9a':'#4c7a48';g.font=`800 ${Math.round(s*.6)}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,X+s/2,Y+s/2)}}
      g.fillStyle='#a8322c';g.fillRect(cx0+.5*s+s*.38,cy0+.5*s+s*.12,s*.24,s*.7)}
    else if(kind==='frog'){const bands=[['#efe2c4',.75],['#6a4430',.45],['#1f2a48',.15],['#efe2c4',-.15],['#6a4430',-.45],['#1f2a48',-.75]];
      bands.forEach(([c,y])=>{g.fillStyle=c;g.fillRect(cx0-r,cy0+y*r-r*.15,2*r,r*.3)});
      g.fillStyle='#e8b84a';g.fillRect(cx0-r*.7,cy0+r*.38,r*.6,r*.14);g.fillStyle='#c9a24a';g.fillRect(cx0+r*.1,cy0+r*.08,r*.55,r*.14);g.fillStyle='#4a80b8';g.fillRect(cx0+r*.2,cy0-r*.52,r*.6,r*.14);
      const s=r*.17,fx=cx0-r*.1,fy=cy0-r*.15;g.fillStyle='#6ab06a';g.beginPath();g.moveTo(fx,fy-s);g.lineTo(fx+s,fy+s*.1);g.lineTo(fx+s*.6,fy+s*.7);g.lineTo(fx-s*.6,fy+s*.7);g.lineTo(fx-s,fy+s*.1);g.fill();
      g.fillStyle='#fff';g.beginPath();g.arc(fx-s*.35,fy-s*.45,s*.2,0,6.28);g.arc(fx+s*.35,fy-s*.45,s*.2,0,6.28);g.fill()}
    else if(kind==='cards'){g.fillStyle='#3a5a4a';g.fillRect(cx0-r,cy0-r,2*r,2*r);const w=r*.38,h=r*.52;
      [[-.45,-.32,0],[0,-.32,1],[.45,-.32,0],[-.45,.32,1],[0,.32,0],[.45,.32,0]].forEach(([x,y,up])=>{const X=cx0+x*r-w/2,Y=cy0+y*r-h/2;g.fillStyle=up?'#f3e7cc':'#2a3a6a';g.fillRect(X,Y,w,h);g.strokeStyle='#c9a24a';g.lineWidth=r*.015;g.strokeRect(X+2,Y+2,w-4,h-4);
        if(up){g.fillStyle='#d8a93a';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?w*.12:w*.28;g.lineTo(X+w/2+Math.cos(a)*q,Y+h*.45+Math.sin(a)*q)}g.fill()}})}
    else if(kind==='shimi'){g.fillStyle='#efe2c4';g.fillRect(cx0-r,cy0-r,2*r,2*r);
      [[-.45,-.35,0],[.45,-.35,1],[-.45,.4,0],[.45,.4,0],[0,.02,2]].forEach(([x,y,k])=>{const hx=cx0+x*r,hy=cy0+y*r,q=r*.2;g.fillStyle='#2a1a12';g.beginPath();g.ellipse(hx,hy,q,q*.55,0,0,6.28);g.fill();
        if(k===1){g.fillStyle='#a9b2c0';g.beginPath();g.moveTo(hx,hy-q*1.3);g.quadraticCurveTo(hx+q*.6,hy-q,hx+q*.5,hy);g.lineTo(hx-q*.5,hy);g.quadraticCurveTo(hx-q*.6,hy-q,hx,hy-q*1.3);g.fill();g.strokeStyle='#5a6070';g.lineWidth=1;g.beginPath();g.moveTo(hx-q*.1,hy-q*1.25);g.lineTo(hx-q*.6,hy-q*1.8);g.moveTo(hx+q*.1,hy-q*1.25);g.lineTo(hx+q*.6,hy-q*1.8);g.stroke()}
        if(k===2){g.fillStyle='#f2c84a';g.beginPath();g.moveTo(hx,hy-q*1.3);g.quadraticCurveTo(hx+q*.7,hy-q*.8,hx+q*.5,hy);g.lineTo(hx-q*.5,hy);g.quadraticCurveTo(hx-q*.7,hy-q*.8,hx,hy-q*1.3);g.fill()}})}
    else if(kind==='golf'){g.fillStyle='#5a3a24';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#5c7a5a';g.fillRect(cx0-r*.7,cy0-r*.85,r*1.4,r*1.7);
      g.fillStyle='#1f1a30';g.beginPath();g.arc(cx0+r*.25,cy0-r*.45,r*.12,0,6.28);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=r*.025;g.stroke();
      g.fillStyle='#8e2f2a';g.fillRect(cx0-r*.55,cy0-r*.05,r*.6,r*.14);g.fillStyle='#c49560';g.fillRect(cx0+r*.15,cy0+r*.25,r*.07,r*.4);
      g.setLineDash([r*.04,r*.06]);g.strokeStyle='rgba(255,240,200,.8)';g.beginPath();g.moveTo(cx0-r*.2,cy0+r*.6);g.quadraticCurveTo(cx0-r*.1,cy0+r*.1,cx0+r*.22,cy0-r*.38);g.stroke();g.setLineDash([]);
      g.fillStyle='#f6ecd6';g.beginPath();g.arc(cx0-r*.2,cy0+r*.62,r*.08,0,6.28);g.fill()}
    else if(kind==='cuts'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#3a3060');bg.addColorStop(.7,'#c27a7a');bg.addColorStop(1,'#e8b088');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#f3e7cc';g.beginPath();g.moveTo(cx0-r,cy0+r);g.lineTo(cx0-r,cy0+r*.7);g.quadraticCurveTo(cx0-r*.3,cy0+r*.55,cx0,cy0+r*.72);g.quadraticCurveTo(cx0+r*.3,cy0+r*.55,cx0+r,cy0+r*.7);g.lineTo(cx0+r,cy0+r);g.fill();
      const star=(x,y,q,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?q*.45:q;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()};
      star(cx0-r*.35,cy0-r*.25,r*.2,'#f2c84a');g.fillStyle='#e88aa0';g.beginPath();g.arc(cx0+r*.35,cy0-r*.05,r*.15,0,6.28);g.fill();
      g.strokeStyle='#fffaf0';g.lineWidth=r*.03;g.lineCap='round';g.beginPath();g.moveTo(cx0-r*.75,cy0+r*.15);g.lineTo(cx0+r*.7,cy0-r*.55);g.stroke()}
    else if(kind==='bells'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#141c3a');bg.addColorStop(1,'#243a3e');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#4a3424';g.fillRect(cx0-r,cy0-r*.55,2*r,r*.08);
      [['#e8b84a',-.5,-.05],['#e07a8a',.5,-.05],['#6aa0d8',-.25,.45],['#7ac08a',.25,.45]].forEach(([c,x,y])=>{const bx=cx0+x*r,byy=cy0+y*r,s=r*.17;g.strokeStyle='rgba(230,210,170,.7)';g.lineWidth=1;g.beginPath();g.moveTo(bx,cy0-r*.5);g.lineTo(bx,byy-s);g.stroke();
        g.fillStyle=c;g.beginPath();g.moveTo(bx,byy-s);g.quadraticCurveTo(bx-s*.75,byy-s*.8,bx-s*.7,byy);g.lineTo(bx-s,byy+s*.6);g.lineTo(bx+s,byy+s*.6);g.lineTo(bx+s*.7,byy);g.quadraticCurveTo(bx+s*.75,byy-s*.8,bx,byy-s);g.fill()});
      g.fillStyle='rgba(255,240,180,.35)';g.beginPath();g.arc(cx0-r*.5,cy0-r*.05,r*.3,0,6.28);g.fill()}
    else if(kind==='circuit'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#141a36');bg.addColorStop(1,'#2c2450');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const s=r*.42;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){g.fillStyle='#efe0bc';g.fillRect(cx0+i*s-s*.45,cy0+j*s-s*.45,s*.9,s*.9)}
      g.strokeStyle='#f4c24a';g.lineWidth=s*.2;g.lineCap='round';g.beginPath();g.moveTo(cx0-s,cy0-s);g.lineTo(cx0-s,cy0);g.lineTo(cx0+s,cy0);g.lineTo(cx0+s,cy0+s);g.moveTo(cx0,cy0);g.lineTo(cx0,cy0-s);g.lineTo(cx0+s,cy0-s);g.moveTo(cx0,cy0);g.lineTo(cx0,cy0+s);g.lineTo(cx0-s,cy0+s);g.stroke();
      g.fillStyle='#f6b53a';g.beginPath();g.arc(cx0,cy0,s*.22,0,6.28);g.fill();g.fillStyle='#fff3b0';[[-1,-1],[1,1],[1,-1],[-1,1]].forEach(([a,b])=>{g.beginPath();g.arc(cx0+a*s,cy0+b*s,s*.14,0,6.28);g.fill()})}
    else if(kind==='ribbon'){g.fillStyle='#f6ecd2';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.25;g.strokeStyle='rgba(190,80,70,.5)';g.lineWidth=1;
      for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)g.strokeRect(cx0+i*s+2,cy0+j*s+2,s-4,s-4);
      g.strokeStyle='#a8322c';g.lineWidth=s*.55;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(cx0-2.5*s,cy0+1.5*s);g.lineTo(cx0-.5*s,cy0+1.5*s);g.lineTo(cx0-.5*s,cy0-.5*s);g.lineTo(cx0+1.5*s,cy0-.5*s);g.stroke();
      g.fillStyle='#c9a24a';g.beginPath();g.arc(cx0+1.5*s,cy0-.5*s,s*.3,0,6.28);g.fill();g.fillStyle='#8a4a10';g.font=`800 ${Math.round(s*.7)}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('星',cx0+2.5*s,cy0-2.5*s+s*.05)}
    else if(kind==='paperwall'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#2a3050');bg.addColorStop(1,'#4a3a5a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const P=['#e8a0a8','#f0c070','#a8d08a','#8cc0e0','#b8a0e0'];const bw=r*.24,bh=r*.13;
      for(let rr=0;rr<4;rr++)for(let cc=0;cc<6;cc++){if(rr===3&&(cc===2||cc===3))continue;g.fillStyle=P[(rr+cc)%5];g.fillRect(cx0-r*.78+cc*(bw+r*.03),cy0-r*.6+rr*(bh+r*.03),bw,bh)}
      g.fillStyle='#c49560';g.fillRect(cx0-r*.25,cy0+r*.6,r*.5,r*.08);g.fillStyle='#fff3c0';g.beginPath();g.arc(cx0+r*.1,cy0+r*.25,r*.06,0,6.28);g.fill()}
    else if(kind==='type'){g.fillStyle='#3a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);const s=r*.24,ox=cx0-s*3,oy=cy0-s*3;g.fillStyle='#2a1810';g.fillRect(ox,oy,s*6,s*6);
      const ink=['#2f5d9a','#a8322c','#4c7a48','#6b3f7a','#d8a93a'];const on=[[5,0],[5,1],[5,2],[5,3],[5,4],[5,5],[4,0],[4,1],[4,4],[3,1],[3,4],[3,5],[2,4],[4,5]];
      on.forEach(([rr,cc],i)=>{g.fillStyle='#b8834a';g.fillRect(ox+cc*s+1,oy+rr*s+1,s-2,s-2);g.fillStyle=ink[i%5];g.fillRect(ox+cc*s+s*.18,oy+rr*s+s*.18,s*.64,s*.64)});
      g.fillStyle='rgba(255,240,190,.55)';g.fillRect(ox,oy+5*s,s*6,s)}
    else if(kind==='inks'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#3a2a3e');bg.addColorStop(1,'#6a4a3a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#6a3e22';g.fillRect(cx0-r,cy0+r*.5,2*r,r*.12);
      const sets=[['#2f5d9a','#a8322c','#2f5d9a','#d8a93a'],['#a8322c','#d8a93a','#4c7a48'],['#4c7a48','#4c7a48','#2f5d9a','#a8322c']];
      sets.forEach((s,i)=>{const bw=r*.32,bh=r*.85,x=cx0-r*.6+i*r*.43,y=cy0+r*.5-bh;s.forEach((c,k)=>{g.fillStyle=c;g.fillRect(x+2,y+bh-(k+1)*bh*.2-2,bw-4,bh*.2)});
        g.strokeStyle='rgba(230,240,255,.8)';g.lineWidth=r*.02;B.rr(g,x,y,bw,bh,bw*.25);g.stroke();g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x+bw*.15,y+bh*.2,bw*.1,bh*.5)})}
    else if(kind==='wheel'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#14263a');bg.addColorStop(1,'#2e4a52');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const wr=r*.42,wy=cy0-r*.12;
      for(const a of[.3,1.6,2.9,4.3,5.4]){const ex=cx0+Math.cos(a)*wr*1.75,ey=wy+Math.sin(a)*wr*1.75;g.strokeStyle='#5a3a22';g.lineWidth=r*.02;g.beginPath();g.moveTo(cx0+Math.cos(a)*wr,wy+Math.sin(a)*wr);g.lineTo(ex,ey);g.stroke();g.fillStyle='#f6ecd6';g.beginPath();g.ellipse(ex-Math.cos(a)*wr*.25,ey-Math.sin(a)*wr*.25,wr*.28,wr*.08,a,0,6.28);g.fill()}
      g.fillStyle='#22305e';g.beginPath();g.arc(cx0,wy,wr,0,6.28);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=r*.025;g.stroke();g.beginPath();g.arc(cx0,wy,wr*.55,0,6.28);g.lineWidth=r*.012;g.stroke();
      g.fillStyle='#c9a24a';g.beginPath();g.arc(cx0,wy,wr*.12,0,6.28);g.fill();
      g.strokeStyle='#5a3a22';g.lineWidth=r*.02;g.beginPath();g.moveTo(cx0,cy0+r*.45);g.lineTo(cx0,cy0+r*.85);g.stroke();g.fillStyle='#f6ecd6';g.beginPath();g.ellipse(cx0,cy0+r*.78,wr*.08,wr*.28,0,0,6.28);g.fill()}
    else if(kind==='jar'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#1d1838');bg.addColorStop(1,'#4a3560');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#6a3e22';g.fillRect(cx0-r,cy0+r*.62,2*r,r);
      const L=[[-.22,.44,.18,'#9a7ad8'],[.2,.47,.15,'#6a8ee0'],[0,.18,.15,'#f2d43f'],[-.27,.12,.1,'#f0a06a'],[.25,.2,.12,'#9ad27a'],[.05,-.06,.08,'#f2b8c6']];
      L.forEach(([x,y,q,c])=>{g.fillStyle=c;g.beginPath();g.arc(cx0+x*r,cy0+y*r,q*r,0,6.28);g.fill();g.fillStyle='rgba(255,255,240,.55)';g.beginPath();g.arc(cx0+x*r,cy0+y*r,q*r*.5,0,6.28);g.fill()});
      g.strokeStyle='rgba(220,240,255,.8)';g.lineWidth=r*.03;B.rr(g,cx0-r*.45,cy0-r*.3,r*.9,r*.92,r*.1);g.stroke();g.fillStyle='#b08a5a';g.fillRect(cx0-r*.5,cy0-r*.36,r,r*.08)}
    else if(kind==='books'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#2b1c2e');bg.addColorStop(1,'#7a5040');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      const lg=g.createRadialGradient(cx0,cy0-r,0,cx0,cy0-r,r*1.6);lg.addColorStop(0,'rgba(255,214,140,.45)');lg.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=lg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#6a3e22';g.fillRect(cx0-r,cy0+r*.62,2*r,r);
      const cols=['#8e2f2a','#2f5d9a','#4c6b4a','#b0843a','#6b3f7a','#b0643a'];const bh=r*.15;
      for(let i=0;i<6;i++){const w=r*(1-.08*i)*(1-.05*(i%2)),x=cx0-w/2+(i%2?1:-1)*r*.04,y=cy0+r*.62-(i+1)*bh;g.fillStyle=cols[i];g.fillRect(x,y,w,bh-1);g.fillStyle='#d9b45a';g.fillRect(x+r*.06,y+1,r*.03,bh-3);g.fillRect(x+w-r*.09,y+1,r*.03,bh-3);g.fillStyle='#f3e7cc';g.fillRect(cx0-r*.12,y+bh*.32,r*.24,bh*.36)}}
    else if(kind==='march'){const bg=g.createLinearGradient(0,cy0-r,0,cy0+r);bg.addColorStop(0,'#3a4f86');bg.addColorStop(1,'#16224a');g.fillStyle=bg;g.fillRect(cx0-r,cy0-r,2*r,2*r);
      g.fillStyle='#efe3c6';g.beginPath();g.moveTo(cx0-r*.12,cy0-r);g.lineTo(cx0+r*.12,cy0-r);g.lineTo(cx0+r*.75,cy0+r);g.lineTo(cx0-r*.75,cy0+r);g.fill();
      g.strokeStyle='rgba(90,130,200,.5)';g.lineWidth=1;for(let i=1;i<8;i++){const y=cy0-r+2*r*(i/8)**1.6,hw=r*.12+(r*.63)*((y-cy0+r)/(2*r));g.beginPath();g.moveTo(cx0-hw,y);g.lineTo(cx0+hw,y);g.stroke()}
      g.fillStyle='#1f1a30';g.beginPath();g.ellipse(cx0,cy0-r*.35,r*.16,r*.2,0,0,6.28);g.fill();g.fillStyle='#fff8ea';g.beginPath();g.arc(cx0-r*.06,cy0-r*.36,r*.04,0,6.28);g.arc(cx0+r*.06,cy0-r*.36,r*.04,0,6.28);g.fill();
      for(let i=0;i<11;i++){const a=i*2.4,q=r*.06*Math.sqrt(i+.5);const x=cx0+Math.cos(a)*q*1.6,y=cy0+r*.55+Math.sin(a)*q;g.fillStyle='#3d78c0';g.beginPath();g.moveTo(x,y-r*.07);g.lineTo(x+r*.045,y+r*.06);g.lineTo(x-r*.045,y+r*.06);g.fill();g.fillStyle='#2f5d9a';g.beginPath();g.arc(x,y-r*.07,r*.03,0,6.28);g.fill()}}
    else{g.fillStyle='#4a2418';g.fillRect(cx0-r,cy0-r,2*r,2*r);g.fillStyle='#f3e7cc';g.beginPath();g.moveTo(cx0,cy0-r*.15);g.quadraticCurveTo(cx0-r*.35,cy0-r*.33,cx0-r*.7,cy0-r*.2);g.lineTo(cx0-r*.7,cy0+r*.4);g.quadraticCurveTo(cx0-r*.35,cy0+r*.27,cx0,cy0+r*.45);
      g.quadraticCurveTo(cx0+r*.35,cy0+r*.27,cx0+r*.7,cy0+r*.4);g.lineTo(cx0+r*.7,cy0-r*.2);g.quadraticCurveTo(cx0+r*.35,cy0-r*.33,cx0,cy0-r*.15);g.fill();
      g.strokeStyle='#c9a24a';g.lineWidth=r*.02;g.beginPath();g.moveTo(cx0,cy0-r*.15);g.lineTo(cx0,cy0+r*.45);g.stroke();
      g.fillStyle='#ffe58a';for(let i=0;i<9;i++){g.beginPath();g.arc(cx0+(rnd()-.5)*r*1.3,cy0-r*.65+rnd()*r*.35,r*.03,0,6.28);g.fill()}}
    g.restore();
    g.lineWidth=Math.max(2,r*.03);g.strokeStyle='#c9a24a';g.beginPath();g.arc(cx0,cy0,r,0,6.28);g.stroke();
    g.lineWidth=1;g.beginPath();g.arc(cx0,cy0,r+6,0,6.28);g.stroke();
  }
  // the painted 目次 picture of a chapter (common/toc/toc_icon_NN.webp), used on its title page; null until loaded or if there is none
  const CROOT=((document.currentScript&&document.currentScript.src)||'').replace(/book\.js[^/]*$/,'');
  const icoSrc=key=>{const n=Object.keys(B.chapters).indexOf(key);return n>0?CROOT+'toc/toc_icon_'+String(n).padStart(2,'0')+'.webp':null};
  const icoWait=key=>{const src=icoSrc(key);if(!src)return Promise.resolve();B.img(src);const i=B.IMG[src];
    return i.complete?Promise.resolve():Promise.race([new Promise(r=>{i.addEventListener('load',r);i.addEventListener('error',r)}),new Promise(r=>setTimeout(r,500))])};
  // a full title page for a chapter, as an image
  B.titlePage=(key,W,H)=>{const ch=B.chapters[key]||B.chapters.toc;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    B.paper(g,0,0,W,H);const v=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(110,70,20,.25)');g.fillStyle=v;g.fillRect(0,0,W,H);
    g.strokeStyle='#c9a24a';g.lineWidth=1.5;B.rr(g,14,14,W-28,H-28,6);g.stroke();g.lineWidth=.8;B.rr(g,20,20,W-40,H-40,4);g.stroke();
    const s=Math.min(W,H*.62),r=s*.24,cy=H*.36,src=icoSrc(key),ico=src&&B.img(src);
    if(ico){g.save();g.beginPath();g.arc(W/2,cy,r,0,6.28);g.clip();g.drawImage(ico,W/2-r*1.08,cy-r*1.08,r*2.16,r*2.16);g.restore();
      g.lineWidth=Math.max(2,r*.03);g.strokeStyle='#c9a24a';g.beginPath();g.arc(W/2,cy,r,0,6.28);g.stroke();g.lineWidth=1;g.beginPath();g.arc(W/2,cy,r+6,0,6.28);g.stroke()}
    else drawArt(g,ch.art,W/2,cy,r);
    const M='"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho",serif';g.textAlign='center';
    const f1=Math.round(s*.035)+8,f2=Math.round(s*.1)+12,f3=Math.round(s*.03)+8;
    let y=cy+r+28+f1;g.fillStyle='#6b5238';g.font=`600 ${f1}px ${M}`;g.fillText(ch.no.split('').join(' '),W/2,y);
    y+=f2+10;g.fillStyle='#3a2a1c';g.font=`800 ${f2}px ${M}`;g.fillText(ch.title.split('').join(' '),W/2,y);
    y+=22;g.strokeStyle='#c9a24a';g.lineWidth=1;g.beginPath();g.moveTo(W/2-70,y);g.lineTo(W/2-12,y);g.moveTo(W/2+12,y);g.lineTo(W/2+70,y);g.stroke();
    g.fillStyle='#c9a24a';g.beginPath();g.moveTo(W/2,y-5);g.lineTo(W/2+5,y);g.lineTo(W/2,y+5);g.lineTo(W/2-5,y);g.fill();
    y+=f3+18;g.fillStyle='#6b5238';g.font=`600 ${f3}px ${M}`;g.fillText(ch.sub,W/2,y);
    return c.toDataURL('image/jpeg',.85)};

  // ---- the turning leaf: a page made of thin nested strips, so it can curl ----
  const N=14;
  function Leaf(anchor,face){
    const W=innerWidth,H=innerHeight,w=W/N;
    const wrap=document.createElement('div');wrap.className='bk-leafwrap';
    const shade=document.createElement('div');shade.className='bk-leafshade';wrap.appendChild(shade);
    let parent=wrap;const strips=[];
    for(let k=0;k<N;k++){const s=document.createElement('div');s.className='bk-strip';
      s.style.width=(w+.8)+'px';s.style.height=H+'px';s.style.transformOrigin=(anchor==='left'?'0':'100%')+' 50%';
      s.style[anchor]=k?w+'px':'0';const col=anchor==='left'?k:N-1-k;
      const f=document.createElement('div');f.className='bk-face';f.style.backgroundImage=`url(${face})`;f.style.backgroundSize=`${W}px ${H}px`;f.style.backgroundPosition=`${-col*w}px 0`;
      const b=document.createElement('div');b.className='bk-face bk-back';
      const sh=document.createElement('div');sh.className='bk-sh';f.appendChild(sh);const sh2=document.createElement('div');sh2.className='bk-sh';b.appendChild(sh2);
      s.appendChild(f);s.appendChild(b);parent.appendChild(s);parent=s;strips.push({s,f,sh,sh2})}
    function set(theta,curl){let acc=0;
      strips.forEach((o,k)=>{const a=(k?0:theta)+curl/N;acc+=a;o.s.style.transform=`rotateY(${a}deg)`;
        const l=.45+.55*Math.abs(Math.cos(acc*Math.PI/180));o.sh.style.opacity=o.sh2.style.opacity=((1-l)*.85).toFixed(3)});
      shade.style.opacity=(Math.max(0,Math.sin(Math.abs(theta)*Math.PI/180))*.45).toFixed(3)}
    return{wrap,set,setFace(url){strips.forEach(o=>o.f.style.backgroundImage=`url(${url})`)}}
  }
  function run(ms,fn,done){const t0=performance.now();(function step(now){const k=Math.min(1,(now-t0)/ms);fn(k);if(k<1)requestAnimationFrame(step);else done&&done()})(performance.now())}
  const ease=k=>k<.5?4*k*k*k:1-((-2*k+2)**3)/2;
  let busy=false;
  // leave this page: a title page sweeps in from the right, curling, and covers the screen
  B.turnTo=(url,key)=>{if(busy)return;busy=true;icoWait(key).then(()=>turn(url,key))};
  function turn(url,key){B.sfx&&B.sfx((key||'toc')==='toc'?'common_page_close':'common_page_open');
    const L=Leaf('right',B.titlePage(key,innerWidth,innerHeight));L.set(178,0);document.documentElement.appendChild(L.wrap);
    run(680,k=>{const e=ease(k);L.set(178*(1-e),-90*Math.sin(Math.PI*e))},()=>{try{sessionStorage.setItem('bk-turn',key||'toc')}catch(e){}location.href=url})}
  // arrive: the title page lies on top; after a moment it lifts from the right edge and turns away
  let arriving=null;try{arriving=sessionStorage.getItem('bk-turn');sessionStorage.removeItem('bk-turn')}catch(e){}
  if(arriving&&!/[?&]noturn=1/.test(location.search)){
    const L=Leaf('left',B.titlePage(arriving,innerWidth,innerHeight));L.set(0,0);document.documentElement.appendChild(L.wrap);
    const go=()=>icoWait(arriving).then(()=>{try{L.setFace(B.titlePage(arriving,innerWidth,innerHeight))}catch(e){}
      setTimeout(()=>run(900,k=>{const e=ease(k);L.set(-178*e,-100*Math.sin(Math.PI*e))},()=>L.wrap.remove()),450)});
    (document.fonts&&document.fonts.load?Promise.race([document.fonts.load('800 40px "Shippori Mincho"'),new Promise(r=>setTimeout(r,600))]):Promise.resolve()).then(go,go);
  }
  B.turnIn=()=>{};
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-turn]');if(!a)return;e.preventDefault();B.turnTo(a.getAttribute('href'),a.dataset.ch||'toc')});
  addEventListener('pageshow',e=>{if(e.persisted){busy=false;document.querySelectorAll('.bk-leafwrap').forEach(x=>x.remove())}});

  // small ornament svg (for cards)
  B.ornament='<svg class="orn" viewBox="0 0 120 10"><path d="M0 5H48M72 5H120" stroke="#c9a24a" stroke-width="1"/><path d="M60 0l4 5-4 5-4-5z" fill="#c9a24a"/><circle cx="52" cy="5" r="1.6" fill="#c9a24a"/><circle cx="68" cy="5" r="1.6" fill="#c9a24a"/></svg>';
  document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.orn-slot').forEach(el=>el.outerHTML=B.ornament));
  // ---- 音（音楽室の音 v01, CC0）: Book.sfx('name') plays common/snd/name.mp3 or the page's snd/name.mp3 ----
  B.MUTE=/[?&]mute=1/.test(location.search);
  const SROOT=((document.currentScript&&document.currentScript.src)||'').replace(/book\.js[^/]*$/,'')+'snd/';
  let AC=null;const SB={},SL={},LAST={};
  B.ac=()=>{if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC};
  const load=(n,url)=>{if(SL[n]||B.MUTE)return;const ac=B.ac();if(!ac)return;SL[n]=fetch(url).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((res,rej)=>ac.decodeAudioData(b,res,rej))).then(buf=>{SB[n]=buf}).catch(()=>{})};
  B.loadSnd=(names,common)=>names.forEach(n=>load(n,(common?SROOT:'snd/')+n+'.mp3'));
  // o: {vol, rate, gap(seconds between repeats of the same sound)}
  B.sfx=(n,o={})=>{if(B.MUTE)return;const ac=B.ac(),buf=SB[n];if(!ac||!buf)return;const now=ac.currentTime;if(LAST[n]!=null&&now-LAST[n]<(o.gap??.03))return;LAST[n]=now;
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    const src=ac.createBufferSource(),g=ac.createGain();src.buffer=buf;src.playbackRate.value=o.rate||1;g.gain.value=(o.vol??1)*.8;src.connect(g).connect(ac.destination);src.start(now+(o.delay||0))};
  B.loadSnd(['common_tap','common_start','common_clear','common_best','common_fail','common_tick','common_point','common_combo_1','common_combo_2','common_combo_3','common_combo_4','common_combo_5','common_page_open','common_page_close'],true);
  const wake=()=>{const ac=B.ac();if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})};addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.bk-btn,.bk-foot button'))B.sfx('common_tap',{vol:.7})},true);
  window.Book=B;
})();
