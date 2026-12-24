/* Visor DXF · Otero — Dibujo en el canvas: vista, zoom, entidades, selección, GPS */
/* ---------- dibujo ---------- */
function resize(){dpr=window.devicePixelRatio||1;cv.width=Math.round(cv.clientWidth*dpr);cv.height=Math.round(cv.clientHeight*dpr);req()}
function req(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}}
const W=()=>cv.clientWidth,H=()=>cv.clientHeight;
const sx=x=>(x-view.ox)*view.k+W()/2,sy=y=>H()/2-(y-view.oy)*view.k;
const wx=x=>(x-W()/2)/view.k+view.ox,wy=y=>view.oy-(y-H()/2)/view.k;
function fit(){if(!D)return;const b=D.bb;if(!isFinite(b[0]))return;const dx=Math.max(b[2]-b[0],1e-6),dy=Math.max(b[3]-b[1],1e-6);
  view.k=Math.min(W()/dx,H()/dy)*.9;view.ox=(b[0]+b[2])/2;view.oy=(b[1]+b[3])/2;req()}
const enModelo=()=>!D||!D.paper;
/* Pinta un conjunto de entidades (modelo o layout) con una vista dada; fz = capas congeladas en la ventana */
function pintar(S,ox,oy,k,w,h,fg,fz,cull){
  const hw=w/2,hh=h/2;let vx0=ox-hw/k,vx1=ox+hw/k,vy0=oy-hh/k,vy1=oy+hh/k;if(cull)[vx0,vy0,vx1,vy1]=cull;
  pintarFotos(S,ox,oy,k,w,h,fg,fz,[vx0,vy0,vx1,vy1]);
  ctx.lineWidth=fondo&&!S.paper?1.6:1;ctx.lineJoin='round';let cur=null,open=false;
  for(const q of S.prims){const b=q.b;if(!q.lo.on||(fz&&fz.has(q.lo.name))||b[2]<vx0||b[0]>vx1||b[3]<vy0||b[1]>vy1)continue;
    const c=q.c==='FG'?fg:q.c;if(c!==cur){if(open)ctx.stroke();ctx.strokeStyle=ctx.fillStyle=cur=c;ctx.beginPath();open=true}
    const p=q.p;
    if(q.pt){const x=(p[0]-ox)*k+hw,y=hh-(p[1]-oy)*k;ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);continue}
    const x0=(p[0]-ox)*k+hw,y0=hh-(p[1]-oy)*k;
    if((b[2]-b[0])*k<1&&(b[3]-b[1])*k<1){ctx.moveTo(x0,y0);ctx.lineTo(x0+.5,y0);continue}
    ctx.moveTo(x0,y0);for(let i=2;i<p.length;i+=2)ctx.lineTo((p[i]-ox)*k+hw,hh-(p[i+1]-oy)*k);
    if(q.z)ctx.lineTo(x0,y0)}
  if(open)ctx.stroke();
  for(const t of S.texts){if(!t.lo.on||(fz&&fz.has(t.lo.name)))continue;const hp=t.h*k;if(hp<3)continue;
    const r=t.h*(t.s.length+2);if(t.x+r<vx0||t.x-r>vx1||t.y+r<vy0||t.y-r>vy1)continue;
    const ln=t.s.split('\n'),lh=hp*1.6;ctx.save();ctx.translate((t.x-ox)*k+hw,hh-(t.y-oy)*k);ctx.rotate(-t.r);
    ctx.fillStyle=t.c==='FG'?fg:t.c;ctx.font=`${hp*1.38}px system-ui,Arial,sans-serif`;
    ctx.textAlign=['left','center','right'][t.ha]||'left';
    let y0=0;if(t.va===3){ctx.textBaseline='top'}else if(t.va===2){ctx.textBaseline='middle';y0=-(ln.length-1)*lh/2}else if(t.va===1){ctx.textBaseline='bottom';y0=-(ln.length-1)*lh}else{ctx.textBaseline='alphabetic';y0=-(ln.length-1)*lh}
    if(t.va===0&&ln.length===1)y0=0;
    ln.forEach((s,i)=>ctx.fillText(s,0,y0+i*lh));ctx.restore()}
}
/* Layout: hoja, ventanas gráficas mostrando el modelo y lo dibujado en el papel */
function pintarLayout(w,h,fg){const {ox,oy,k}=view;
  if(D.lim){const [a,b,c,d]=D.lim;ctx.fillStyle=dark?'#1c1d21':'#f3f3f1';ctx.fillRect(sx(a),sy(d),(c-a)*k,(d-b)*k);
    ctx.strokeStyle=dark?'#55575d':'#b9b9b4';ctx.lineWidth=1;ctx.strokeRect(sx(a),sy(d),(c-a)*k,(d-b)*k)}
  for(const v of D.vps){const x=sx(v.cx-v.w/2),y=sy(v.cy+v.h/2),vw=v.w*k,vh=v.h*k;if(x>w||y>h||x+vw<0||y+vh<0)continue;
    ctx.save();ctx.beginPath();ctx.rect(x,y,vw,vh);ctx.clip();const s=v.h/v.vh,c=Math.cos(v.tw),sn=Math.sin(v.tw);
    /* papel = centro + giro(twist)·escala·(modelo − objetivo) − escala·centro de vista (como AutoCAD/ezdxf, vista en planta) */
    const aMod=(px,py)=>{const dx=(px-v.cx)/s+v.vcx,dy=(py-v.cy)/s+v.vcy;return [v.tx+c*dx+sn*dy,v.ty-sn*dx+c*dy]};
    let cb=[1/0,1/0,-1/0,-1/0];for(const [px,py] of [[v.cx-v.w/2,v.cy-v.h/2],[v.cx+v.w/2,v.cy-v.h/2],[v.cx-v.w/2,v.cy+v.h/2],[v.cx+v.w/2,v.cy+v.h/2]]){const m=aMod(px,py);cb=[Math.min(cb[0],m[0]),Math.min(cb[1],m[1]),Math.max(cb[2],m[0]),Math.max(cb[3],m[1])]}
    ctx.translate(sx(v.cx-s*v.vcx),sy(v.cy-s*v.vcy));ctx.rotate(-v.tw);ctx.translate(-w/2,-h/2);
    pintar(D.model,v.tx,v.ty,k*s,w,h,fg,v.fz,cb);ctx.restore();
    ctx.strokeStyle=dark?'#55575d':'#b9b9b4';ctx.lineWidth=1;ctx.strokeRect(x,y,vw,vh)}
  pintar(D,ox,oy,k,w,h,fg)}
function draw(){
  const w=W(),h=H();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=dark?'#101113':'#ffffff';ctx.fillRect(0,0,w,h);
  if(enModelo())dibujarFondo();else $('attr').hidden=true;if(!D)return;
  const fg=dark?'#ffffff':'#000000';
  if(D.paper)pintarLayout(w,h,fg);else pintar(D,view.ox,view.oy,view.k,w,h,fg);
  // medición y marcas
  ctx.strokeStyle='#ffe600';ctx.fillStyle='#ffe600';ctx.lineWidth=2;
  if(mpts.length){ctx.beginPath();mpts.forEach((p,i)=>i?ctx.lineTo(sx(p[0]),sy(p[1])):ctx.moveTo(sx(p[0]),sy(p[1])));if(mpts.length>2){ctx.setLineDash([6,5]);ctx.lineTo(sx(mpts[0][0]),sy(mpts[0][1]))}ctx.stroke();ctx.setLineDash([]);
    for(const p of mpts){ctx.beginPath();ctx.arc(sx(p[0]),sy(p[1]),5,0,7);ctx.fill()}}
  if(enModelo()&&arba&&arba.xy){ctx.strokeStyle='#ff8a00';ctx.fillStyle='rgba(255,138,0,.15)';ctx.lineWidth=2.5;ctx.beginPath();
    for(const r of arba.xy){r.forEach((p,i)=>i?ctx.lineTo(sx(p[0]),sy(p[1])):ctx.moveTo(sx(p[0]),sy(p[1])));ctx.closePath()}ctx.fill();ctx.stroke()
    tags(arba.xy[0].slice(0,-1).map((p,i)=>[p[0],p[1],'V'+(i+1)]),'#ff8a00')}
  if(sel){ctx.strokeStyle='#ff3df5';ctx.fillStyle='#ff3df5';ctx.lineWidth=3;
    if(sel.p&&!sel.pt){const p=sel.p;ctx.beginPath();ctx.moveTo(sx(p[0]),sy(p[1]));for(let i=2;i<p.length;i+=2)ctx.lineTo(sx(p[i]),sy(p[i+1]));if(sel.z)ctx.closePath();ctx.stroke()}
    for(const r of selRows)ctx.fillRect(sx(r[1])-4,sy(r[2])-4,8,8);
    tags(selRows.map(r=>[r[1],r[2],r[0]]),'#ff3df5');
    if(selV){ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx(selV[0]),sy(selV[1]),10,0,7);ctx.stroke()}}
  if(enModelo())dibujarPuntos();
  if(pos&&enModelo()){const x=sx(pos.E),y=sy(pos.N),col=colorPos();
    if(pos.acc)ctx.fillStyle=col+'33',ctx.beginPath(),ctx.arc(x,y,Math.max(pos.acc*view.k,0),0,7),ctx.fill();
    if(selV){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(sx(selV[0]),sy(selV[1]));ctx.stroke();ctx.setLineDash([])}
    ctx.fillStyle=col;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fill();ctx.stroke()}
  if(selV&&!sel){ctx.strokeStyle='#ff3df5';ctx.lineWidth=2;const x=sx(selV[0]),y=sy(selV[1]);ctx.beginPath();ctx.arc(x,y,10,0,7);ctx.moveTo(x-16,y);ctx.lineTo(x+16,y);ctx.moveTo(x,y-16);ctx.lineTo(x,y+16);ctx.stroke();tags([[selV[0],selV[1],selV[2]]],'#ff3df5')}
  ctx.strokeStyle='#ffe600';ctx.lineWidth=2;
  if(mark){const x=sx(mark[0]),y=sy(mark[1]);ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x+10,y);ctx.moveTo(x,y-10);ctx.lineTo(x,y+10);ctx.stroke();ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.stroke()}
}

/* Etiquetas de vértices (P1, P2… / V1, V2…) hacia afuera de la figura, con fondo para que se lean */
function tags(pts,col){if(!pts.length||pts.length>300)return;let cx=0,cy=0;for(const p of pts){cx+=sx(p[0]);cy+=sy(p[1])}cx/=pts.length;cy/=pts.length;
  ctx.save();ctx.font='bold 14px system-ui,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';const w=W(),h=H(),used=[];
  for(const p of pts){const x=sx(p[0]),y=sy(p[1]);if(x<-20||y<-20||x>w+20||y>h+20)continue;
    let dx=x-cx,dy=y-cy,l=Math.hypot(dx,dy);if(l<1){dx=1;dy=-1;l=Math.SQRT2}
    const tx=x+dx/l*20,ty=y+dy/l*20;if(used.some(u=>Math.abs(u[0]-tx)<26&&Math.abs(u[1]-ty)<16))continue;used.push([tx,ty]);
    const tw=ctx.measureText(p[2]).width+10;ctx.fillStyle=col;ctx.beginPath();ctx.roundRect?ctx.roundRect(tx-tw/2,ty-10,tw,20,5):ctx.rect(tx-tw/2,ty-10,tw,20);ctx.fill();
    ctx.fillStyle='#000';ctx.fillText(p[2],tx,ty+1)}
  ctx.restore()}
