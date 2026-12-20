/* Visor DXF · Otero — Dibujo en el canvas: vista, zoom, entidades, selección, GPS */
/* ---------- dibujo ---------- */
function resize(){dpr=window.devicePixelRatio||1;cv.width=Math.round(cv.clientWidth*dpr);cv.height=Math.round(cv.clientHeight*dpr);req()}
function req(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}}
const W=()=>cv.clientWidth,H=()=>cv.clientHeight;
const sx=x=>(x-view.ox)*view.k+W()/2,sy=y=>H()/2-(y-view.oy)*view.k;
const wx=x=>(x-W()/2)/view.k+view.ox,wy=y=>view.oy-(y-H()/2)/view.k;
function fit(){if(!D)return;const b=D.bb;if(!isFinite(b[0]))return;const dx=Math.max(b[2]-b[0],1e-6),dy=Math.max(b[3]-b[1],1e-6);
  view.k=Math.min(W()/dx,H()/dy)*.9;view.ox=(b[0]+b[2])/2;view.oy=(b[1]+b[3])/2;req()}
function draw(){
  const w=W(),h=H();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=dark?'#101113':'#ffffff';ctx.fillRect(0,0,w,h);dibujarFondo();if(!D)return;
  const {ox,oy,k}=view,fg=dark?'#ffffff':'#000000',vx0=wx(0),vx1=wx(w),vy0=wy(h),vy1=wy(0),hw=w/2,hh=h/2;
  ctx.lineWidth=fondo?1.6:1;ctx.lineJoin='round';let cur=null,open=false;
  for(const q of D.prims){const b=q.b;if(!q.lo.on||b[2]<vx0||b[0]>vx1||b[3]<vy0||b[1]>vy1)continue;
    const c=q.c==='FG'?fg:q.c;if(c!==cur){if(open)ctx.stroke();ctx.strokeStyle=ctx.fillStyle=cur=c;ctx.beginPath();open=true}
    const p=q.p;
    if(q.pt){const x=(p[0]-ox)*k+hw,y=hh-(p[1]-oy)*k;ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);continue}
    const x0=(p[0]-ox)*k+hw,y0=hh-(p[1]-oy)*k;
    if((b[2]-b[0])*k<1&&(b[3]-b[1])*k<1){ctx.moveTo(x0,y0);ctx.lineTo(x0+.5,y0);continue}
    ctx.moveTo(x0,y0);for(let i=2;i<p.length;i+=2)ctx.lineTo((p[i]-ox)*k+hw,hh-(p[i+1]-oy)*k);
    if(q.z)ctx.lineTo(x0,y0)}
  if(open)ctx.stroke();
  for(const t of D.texts){if(!t.lo.on)continue;const hp=t.h*k;if(hp<3)continue;
    const r=t.h*(t.s.length+2);if(t.x+r<vx0||t.x-r>vx1||t.y+r<vy0||t.y-r>vy1)continue;
    const ln=t.s.split('\n'),lh=hp*1.6;ctx.save();ctx.translate((t.x-ox)*k+hw,hh-(t.y-oy)*k);ctx.rotate(-t.r);
    ctx.fillStyle=t.c==='FG'?fg:t.c;ctx.font=`${hp*1.38}px system-ui,Arial,sans-serif`;
    ctx.textAlign=['left','center','right'][t.ha]||'left';
    let y0=0;if(t.va===3){ctx.textBaseline='top'}else if(t.va===2){ctx.textBaseline='middle';y0=-(ln.length-1)*lh/2}else if(t.va===1){ctx.textBaseline='bottom';y0=-(ln.length-1)*lh}else{ctx.textBaseline='alphabetic';y0=-(ln.length-1)*lh}
    if(t.va===0&&ln.length===1)y0=0;
    ln.forEach((s,i)=>ctx.fillText(s,0,y0+i*lh));ctx.restore()}
  // medición y marcas
  ctx.strokeStyle='#ffe600';ctx.fillStyle='#ffe600';ctx.lineWidth=2;
  if(mpts.length){ctx.beginPath();mpts.forEach((p,i)=>i?ctx.lineTo(sx(p[0]),sy(p[1])):ctx.moveTo(sx(p[0]),sy(p[1])));if(mpts.length>2){ctx.setLineDash([6,5]);ctx.lineTo(sx(mpts[0][0]),sy(mpts[0][1]))}ctx.stroke();ctx.setLineDash([]);
    for(const p of mpts){ctx.beginPath();ctx.arc(sx(p[0]),sy(p[1]),5,0,7);ctx.fill()}}
  if(arba&&arba.xy){ctx.strokeStyle='#ff8a00';ctx.fillStyle='rgba(255,138,0,.15)';ctx.lineWidth=2.5;ctx.beginPath();
    for(const r of arba.xy){r.forEach((p,i)=>i?ctx.lineTo(sx(p[0]),sy(p[1])):ctx.moveTo(sx(p[0]),sy(p[1])));ctx.closePath()}ctx.fill();ctx.stroke()
    tags(arba.xy[0].slice(0,-1).map((p,i)=>[p[0],p[1],'V'+(i+1)]),'#ff8a00')}
  if(sel){ctx.strokeStyle='#ff3df5';ctx.fillStyle='#ff3df5';ctx.lineWidth=3;
    if(sel.p&&!sel.pt){const p=sel.p;ctx.beginPath();ctx.moveTo(sx(p[0]),sy(p[1]));for(let i=2;i<p.length;i+=2)ctx.lineTo(sx(p[i]),sy(p[i+1]));if(sel.z)ctx.closePath();ctx.stroke()}
    for(const r of selRows)ctx.fillRect(sx(r[1])-4,sy(r[2])-4,8,8);
    tags(selRows.map(r=>[r[1],r[2],r[0]]),'#ff3df5');
    if(selV){ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx(selV[0]),sy(selV[1]),10,0,7);ctx.stroke()}}
  dibujarPuntos();
  if(pos){const x=sx(pos.E),y=sy(pos.N),col=colorPos();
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
