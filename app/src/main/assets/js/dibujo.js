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
function pintar(S,ox,oy,k,w,h,fg,fz,cull,klt,fdo){
  const hw=w/2,hh=h/2;let vx0=ox-hw/k,vx1=ox+hw/k,vy0=oy-hh/k,vy1=oy+hh/k;if(cull)[vx0,vy0,vx1,vy1]=cull;klt=klt||k;fdo=fdo||fondoCol();
  pintarFotos(S,ox,oy,k,w,h,fg,fz,[vx0,vy0,vx1,vy1]);
  const base=fondo&&!S.paper?1.6:1,ver=q=>q.lo.on&&!(q.pa&&!q.pa.on)&&!(fz&&(fz.has(q.lo.name)||(q.pa&&fz.has(q.pa.name)))),X=x=>(x-ox)*k+hw,Y=y=>hh-(y-oy)*k;
  /* grosor en píxeles: ancho de polilínea (medida real) o grosor de línea si el plano lo muestra */
  const gros=q=>Math.max(base,q.w*k||0,S.lwd&&q.lw>0?q.lw/100*(S.paper?k*S.mm:3.2):0);
  const camino=q=>{const p=q.p;if(q.sg){for(let i=0;i<p.length;i+=4){ctx.moveTo(X(p[i]),Y(p[i+1]));ctx.lineTo(X(p[i+2]),Y(p[i+3]))}return}
    ctx.moveTo(X(p[0]),Y(p[1]));for(let i=2;i<p.length;i+=2)ctx.lineTo(X(p[i]),Y(p[i+1]));if(q.z)ctx.closePath()};
  ctx.lineJoin='round';ctx.lineCap='butt';
  for(const s of S.pis){const f=s.f;
    if(f&&ver(f)&&!(f.b[2]<vx0||f.b[0]>vx1||f.b[3]<vy0||f.b[1]>vy1)){ctx.fillStyle=f.tapa?fdo:f.c==='FG'?fg:f.c;ctx.beginPath();for(const P of f.f){ctx.moveTo(X(P[0]),Y(P[1]));for(let i=2;i<P.length;i+=2)ctx.lineTo(X(P[i]),Y(P[i+1]));ctx.closePath()}ctx.fill('evenodd');
      if(!f.tapa&&Math.min(f.b[2]-f.b[0],f.b[3]-f.b[1])*k<2){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.7;ctx.stroke()}}
    let cur=null,open=false;ctx.lineWidth=base;const esp=[];
    for(const q of s.l){const b=q.b;if(!ver(q)||b[2]<vx0||b[0]>vx1||b[3]<vy0||b[1]>vy1)continue;
      const c=q.c==='FG'?fg:q.c;if(q.lt&&q.lt.T*q.le*klt>4||gros(q)>base){esp.push([q,c]);continue}
      if(c!==cur){if(open)ctx.stroke();ctx.strokeStyle=ctx.fillStyle=cur=c;ctx.beginPath();open=true}
      if(q.pt){punto(q,X(q.p[0]),Y(q.p[1]),k,h);continue}
      if((b[2]-b[0])*k<1&&(b[3]-b[1])*k<1){const x0=X(q.p[0]),y0=Y(q.p[1]);ctx.moveTo(x0,y0);ctx.lineTo(x0+.7,y0);continue}
      camino(q)}
    if(open)ctx.stroke();
    for(const [q,c] of esp){ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=gros(q);if(q.lt)discontinua(q,X,Y,klt*q.le,w,h);else{if(q.w)ctx.lineJoin='miter';ctx.beginPath();camino(q);ctx.stroke();ctx.lineJoin='round'}}
    for(const t of s.t){if(!ver(t))continue;const hp=t.h*k;if(hp<1.4)continue;const r=t.h*(t.s.length*1.3+3)*Math.max(1,t.wf||1)+(t.an||0)*t.h;if(t.x+r<vx0||t.x-r>vx1||t.y+r<vy0||t.y-r>vy1)continue;
      const M=t.M;pintarTexto(t,X(t.x),Y(t.y),[M[0]*k,-M[1]*k,M[2]*k,-M[3]*k],t.c==='FG'?fg:t.c,fdo)}}
}
const fondoCol=()=>dark?'#101113':'#ffffff';
/* puntos como en AutoCAD (PDMODE / PDSIZE) */
function punto(q,x,y,k,h){const m=q.pm,r=(q.ps>0?q.ps*k:h*(q.ps<0?-q.ps/100:.05))/2,f=m&7;if(m===1)return;
  if(!m||r<1){ctx.moveTo(x-1,y);ctx.lineTo(x+1,y);return}
  if(f===0&&!(m&96)){ctx.moveTo(x-1,y);ctx.lineTo(x+1,y)}else if(f===0){ctx.moveTo(x-.8,y);ctx.lineTo(x+.8,y)}
  if(f===2){ctx.moveTo(x-r*2,y);ctx.lineTo(x+r*2,y);ctx.moveTo(x,y-r*2);ctx.lineTo(x,y+r*2)}else if(f===3){ctx.moveTo(x-r*1.4,y-r*1.4);ctx.lineTo(x+r*1.4,y+r*1.4);ctx.moveTo(x+r*1.4,y-r*1.4);ctx.lineTo(x-r*1.4,y+r*1.4)}else if(f===4){ctx.moveTo(x,y);ctx.lineTo(x,y-r)}
  if(m&32){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,7)}if(m&64)ctx.rect(x-r,y-r,2*r,2*r)}
/* línea con tipo (trazos, puntos, letras). e = píxeles por unidad del tipo de línea */
function discontinua(q,X,Y,e,w,h){const {E,T}=q.lt,P=[];for(let i=0;i<q.p.length;i+=2)P.push([X(q.p[i]),Y(q.p[i+1])]);if(q.z)P.push(P[0]);
  const TT=T*e,curva=P.length>12;let L=0;const ac=[0];for(let i=1;i<P.length;i++)ac.push(L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const tr=curva?[P]:P.slice(1).map((p,i)=>[P[i],p]),letras=E.filter(x=>x.tx).length;ctx.beginPath();const tx=[];
  for(const g of tr){let l=0;for(let i=1;i<g.length;i++)l+=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]);
    const d0=Math.abs(E[0].l)*e;if(l<TT||l/TT>20000){ctx.moveTo(...g[0]);for(const p of g.slice(1))ctx.lineTo(...p);continue}
    /* como AutoCAD: el primer y el último trazo se estiran parejo para que la línea empiece y termine con trazo */
    const n=Math.floor((l-d0)/TT+1e-6),ini=(l-n*TT+d0)/2-d0;let s=0,i=1,si=0,sl=Math.hypot(g[1][0]-g[0][0],g[1][1]-g[0][1]);
    const en=t=>{t=Math.max(0,Math.min(l,t));while(t>si+sl+1e-9&&i<g.length-1){si+=sl;i++;sl=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1])}const u=sl?(t-si)/sl:0;return [g[i-1][0]+(g[i][0]-g[i-1][0])*u,g[i-1][1]+(g[i][1]-g[i-1][1])*u,i]};
    const dentro=(a,b)=>!(Math.max(a[0],b[0])<-20||Math.min(a[0],b[0])>w+20||Math.max(a[1],b[1])<-20||Math.min(a[1],b[1])>h+20);
    const raya=(a,b)=>{const p=en(a);const r=[[p[0],p[1]]];let j=p[2];const q2=en(b);for(;j<q2[2];j++)r.push(g[j]);r.push([q2[0],q2[1]]);if(!dentro(r[0],r[r.length-1])&&r.length<3)return;ctx.moveTo(...r[0]);for(const z of r.slice(1))ctx.lineTo(...z)};
    s=ini;for(let c=0;c<=n;c++)for(let j=0;j<E.length;j++){const x=E[j],a=Math.abs(x.l)*e;if(c===n&&j>0)break;
        if(x.l>0){let u=s,v=s+a;if(c===0&&j===0)u=0;if(c===n&&j===0)v=l;raya(u,v)}else if(x.l===0)raya(s-.6,s+.6);
        if(x.tx&&x.h*e>1.5&&tx.length<3000){const o=en(s);if(dentro(o,o)){const a0=g[o[2]-1],b0=g[o[2]],an=Math.atan2(b0[1]-a0[1],b0[0]-a0[0]);tx.push([x,o[0],o[1],an])}}
        s+=a}}
  ctx.stroke();const F={fam:'shx',g:1};
  for(const [x,a,b,an] of tx){ctx.save();ctx.translate(a,b);ctx.rotate(an);ctx.translate((x.dx||0)*e,-(x.dy||0)*e);ctx.rotate(-(x.r||0)*DEG-(x.f&1?an:0));const H=x.h*e;ctx.scale(H,-H);tramo(x.tx,{h:1,w:1,f:F},0,0,ctx.strokeStyle,H);ctx.restore()}}
/* Layout: hoja, ventanas gráficas mostrando el modelo y lo dibujado en el papel */
/* como en AutoCAD: hoja blanca sobre gris, el color 7 sale negro */
function pintarLayout(w,h,fg){const {ox,oy,k}=view;ctx.fillStyle='#8d9094';ctx.fillRect(0,0,w,h);if(!D.lim){ctx.fillStyle='#fff';ctx.fillRect(sx(D.bb[0]),sy(D.bb[3]),(D.bb[2]-D.bb[0])*k,(D.bb[3]-D.bb[1])*k)}
  if(D.lim){const [a,b,c,d]=D.lim;ctx.fillStyle='#ffffff';ctx.fillRect(sx(a),sy(d),(c-a)*k,(d-b)*k);
    ctx.strokeStyle='#4a4c50';ctx.lineWidth=1;ctx.strokeRect(sx(a),sy(d),(c-a)*k,(d-b)*k)}
  for(const v of D.vps){const x=sx(v.cx-v.w/2),y=sy(v.cy+v.h/2),vw=v.w*k,vh=v.h*k;if(x>w||y>h||x+vw<0||y+vh<0)continue;
    ctx.save();ctx.beginPath();if(v.cl){for(let i=0;i<v.cl.length;i+=2)ctx.lineTo(sx(v.cl[i]),sy(v.cl[i+1]));ctx.closePath()}else ctx.rect(x,y,vw,vh);ctx.clip();const s=v.h/v.vh,c=Math.cos(v.tw),sn=Math.sin(v.tw);
    /* papel = centro + giro(twist)·escala·(modelo − objetivo) − escala·centro de vista (como AutoCAD/ezdxf, vista en planta) */
    const aMod=(px,py)=>{const dx=(px-v.cx)/s+v.vcx,dy=(py-v.cy)/s+v.vcy;return [v.tx+c*dx+sn*dy,v.ty-sn*dx+c*dy]};
    let cb=[1/0,1/0,-1/0,-1/0];for(const [px,py] of [[v.cx-v.w/2,v.cy-v.h/2],[v.cx+v.w/2,v.cy-v.h/2],[v.cx-v.w/2,v.cy+v.h/2],[v.cx+v.w/2,v.cy+v.h/2]]){const m=aMod(px,py);cb=[Math.min(cb[0],m[0]),Math.min(cb[1],m[1]),Math.max(cb[2],m[0]),Math.max(cb[3],m[1])]}
    ctx.translate(sx(v.cx-s*v.vcx),sy(v.cy-s*v.vcy));ctx.rotate(-v.tw);ctx.translate(-w/2,-h/2);
    pintar(D.model,v.tx,v.ty,k*s,w,h,fg,v.fz,cb,D.psl?k:k*s,'#ffffff');ctx.restore();
    if(v.lo.on&&!v.cl){ctx.strokeStyle=v.lo.color==='FG'?fg:v.lo.color;ctx.lineWidth=1;ctx.strokeRect(x,y,vw,vh)}}
  pintar(D,ox,oy,k,w,h,fg,null,null,k,'#ffffff')}
function draw(){
  const w=W(),h=H();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=dark?'#101113':'#ffffff';ctx.fillRect(0,0,w,h);
  if(enModelo())dibujarFondo();else $('attr').hidden=true;if(!D)return;
  const fg=D.paper||!dark?'#000000':'#ffffff';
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
