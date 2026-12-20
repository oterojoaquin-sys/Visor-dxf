/* Visor DXF · Toque, selección de entidades, medición y gestos */
/* ---------- interacción ---------- */
const fmt=v=>v.toLocaleString('es-AR',{minimumFractionDigits:3,maximumFractionDigits:3});
const u=()=>D&&D.unit?' '+D.unit:'';
function dms(a){a=((a%360)+360)%360;let d=Math.floor(a),m=Math.floor((a-d)*60),s=((a-d)*60-m)*60;if(s>=59.995){s=0;m++}if(m>=60){m=0;d++}return `${d}°${String(m).padStart(2,'0')}'${s.toFixed(2).padStart(5,'0')}"`}
function pick(x,y){let X=wx(x),Y=wy(y),best=(18/view.k)**2,s=false;const S=D.snaps;
  for(let i=0;i<S.length;i+=2){const dx=S[i]-X,dy=S[i+1]-Y,d=dx*dx+dy*dy;if(d<best){best=d;X=S[i];Y=S[i+1];s=true}}
  if(s){const S2=[X,Y];return [S2[0],S2[1],true]}return [wx(x),wy(y),false]}
const out=$('out');
function tap(x,y){if(!D)return;
  if(measure){const [X,Y]=pick(x,y);mark=null;mpts.push([X,Y]);showMeas();req();return}
  const q=hit(x,y);if(!q){sel=null;selV=null;const [X,Y,s]=pick(x,y);mark=[X,Y];
    out.innerHTML=`<b>X</b> ${fmt(X)} &nbsp; <b>Y</b> ${fmt(Y)}${s?' · vértice':' · (no hay entidad acá)'}`;updGL();req();return}
  mark=null;sel=q;showSel(wx(x),wy(y));updGL();req()}

/* ---------- selección de entidades ---------- */
let sel=null,selV=null,selRows=[];
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));const ex=ax+t*dx-px,ey=ay+t*dy-py;return ex*ex+ey*ey}
function hit(x,y){const X=wx(x),Y=wy(y),tol=16/view.k;let best=tol*tol,bq=null;
  for(const q of D.prims){const b=q.b;if(!q.I||!q.lo.on||X<b[0]-tol||X>b[2]+tol||Y<b[1]-tol||Y>b[3]+tol)continue;const p=q.p;let d;
    if(q.pt)d=((p[0]-X)**2+(p[1]-Y)**2)*.25;
    else{d=1/0;const n=p.length;for(let i=2;i<n;i+=2){const v=segD(X,Y,p[i-2],p[i-1],p[i],p[i+1]);if(v<d)d=v}
      if(q.z&&n>2){const v=segD(X,Y,p[n-2],p[n-1],p[0],p[1]);if(v<d)d=v}}
    if(d<best){best=d;bq=q}}
  if(bq)return bq;
  for(const t of D.texts){if(!t.I||!t.lo.on||t.h*view.k<3)continue;
    const ln=t.s.split('\n'),c=Math.cos(t.r),sn=Math.sin(t.r),dx=X-t.x,dy=Y-t.y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c;
    const w=t.h*.9*Math.max(...ln.map(z=>z.length)),hh=t.h*1.6*ln.length;
    const x0=t.ha===1?-w/2:t.ha===2?-w:0,y0=t.va===3?-hh:t.va===2?-hh/2:t.va===1?0:-hh+t.h;
    if(lx>=x0-tol&&lx<=x0+w+tol&&ly>=y0-tol&&ly<=y0+hh+tol)return t}
  return null}
const fc=v=>v.toFixed(3).replace('.',',');
function showSel(X,Y){const I=sel.I,rows=[];
  if(I.c)rows.push(['Centro',I.c[0],I.c[1]]);
  (I.v||[]).forEach((p,i)=>rows.push([I.t==='Punto'?'Punto':I.t==='Texto'?'Inserción':'P'+(i+1),p[0],p[1]]));
  selRows=rows;selV=null;let bd=1/0;for(const r of rows){const d=(r[1]-X)**2+(r[2]-Y)**2;if(d<bd){bd=d;selV=[r[1],r[2],r[0]]}}
  let ex='';const v=I.v||[];
  if(I.t==='Línea'){const dx=v[1][0]-v[0][0],dy=v[1][1]-v[0][1];ex=`Long. <b>${fmt(Math.hypot(dx,dy))}${u()}</b> · Az ${dms(Math.atan2(dx,dy)/DEG)}`}
  else if(I.t==='Polilínea'){let L=0,A=0;const n=v.length;for(let i=1;i<n;i++)L+=Math.hypot(v[i][0]-v[i-1][0],v[i][1]-v[i-1][1]);
    if(I.z&&n>2){L+=Math.hypot(v[0][0]-v[n-1][0],v[0][1]-v[n-1][1]);for(let i=0;i<n;i++){const a=v[i],b=v[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}}
    ex=`${n} vértices · ${I.z?'cerrada':'abierta'} · Long. ${fmt(L)}${u()}${I.z?` · Sup. <b>${fmt(Math.abs(A)/2)}${u()?u()+'²':''}</b>`:''}`+(v.length?'<br><small>Long. y superficie por tramos rectos</small>':'')}
  else if(I.r)ex=`Radio <b>${fmt(I.r)}${u()}</b>`;
  else if(I.t==='Texto')ex=`“${esc(I.s)}”`;
  out.innerHTML=`<b>${esc(I.t)}</b> · capa ${esc(I.L)}${I.B?' · bloque '+esc(I.B):''}${ex?'<br>'+ex:''}`+
    (rows.length?`<table>${rows.slice(0,400).map((r,k)=>`<tr data-k="${k}"><td>${esc(r[0])}</td><td><b>X</b> ${fmt(r[1])}</td><td><b>Y</b> ${fmt(r[2])}</td></tr>`).join('')}</table>${rows.length>400?'<small>Se muestran 400 vértices de '+rows.length+'</small><br>':''}<button id="bCopy">Copiar coordenadas</button>`:'');
  const tb=out.querySelector('table');if(tb)tb.onclick=e=>{const tr=e.target.closest('tr');if(!tr)return;const r=rows[+tr.dataset.k];if(!r)return;
    selV=[r[1],r[2],r[0]];view.ox=r[1];view.oy=r[2];updGL();req()};
  const b=$('bCopy');if(b)b.onclick=()=>copy(rows.map(r=>`${r[0]}\t${fc(r[1])}\t${fc(r[2])}`).join('\n'),b)}
function copy(t,b){let ok=false;try{if(window.Android&&Android.copy){Android.copy(t);ok=true}}catch{}
  const done=()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar coordenadas',1500)};
  if(ok)return done();try{navigator.clipboard.writeText(t).then(done,()=>b.textContent='No se pudo copiar')}catch{b.textContent='No se pudo copiar'}}


/* ---------- medir y gestos táctiles ---------- */
function showMeas(){const n=mpts.length;if(!n){out.textContent='Medir: tocá puntos del plano (se enganchan a vértices).';return}
  if(n===1){out.innerHTML=`Punto 1: <b>X</b> ${fmt(mpts[0][0])} <b>Y</b> ${fmt(mpts[0][1])}. Tocá el siguiente.`;return}
  let L=0,A=0;for(let i=1;i<n;i++)L+=Math.hypot(mpts[i][0]-mpts[i-1][0],mpts[i][1]-mpts[i-1][1]);
  const a=mpts[n-2],b=mpts[n-1],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),az=Math.atan2(dx,dy)/DEG;
  let s=`<span>Tramo <b>${fmt(d)}${u()}</b> · Az ${dms(az)} · ΔX ${fmt(dx)} ΔY ${fmt(dy)}`;
  if(n>2){for(let i=0;i<n;i++){const p=mpts[i],q=mpts[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1]}
    const P=L+Math.hypot(mpts[0][0]-b[0],mpts[0][1]-b[1]);s+=`<br>Perímetro ${fmt(P)}${u()} · Superficie <b>${fmt(Math.abs(A)/2)}${u()?u()+'²':''}</b>`}
  else s+=`<br>Total ${fmt(L)}${u()}`;
  out.innerHTML=s+'</span>'}

const ptr=new Map();let tp=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.offsetX,e.offsetY]);tp=ptr.size===1?{x:e.offsetX,y:e.offsetY,t:Date.now()}:null});
cv.addEventListener('pointermove',e=>{const old=ptr.get(e.pointerId);if(!old)return;const nw=[e.offsetX,e.offsetY];
  if(ptr.size===1){view.ox-=(nw[0]-old[0])/view.k;view.oy+=(nw[1]-old[1])/view.k;if(tp&&Math.hypot(nw[0]-tp.x,nw[1]-tp.y)>8)tp=null}
  else if(ptr.size===2){const o=[...ptr.entries()].find(p=>p[0]!==e.pointerId)[1];
    const c0=[(old[0]+o[0])/2,(old[1]+o[1])/2],c1=[(nw[0]+o[0])/2,(nw[1]+o[1])/2],d0=Math.hypot(old[0]-o[0],old[1]-o[1]),d1=Math.hypot(nw[0]-o[0],nw[1]-o[1]);
    const X=wx(c0[0]),Y=wy(c0[1]);if(d0>2)view.k*=d1/d0;view.ox=X-(c1[0]-W()/2)/view.k;view.oy=Y+(c1[1]-H()/2)/view.k}
  ptr.set(e.pointerId,nw);req()});
const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(tp&&e.type==='pointerup'&&Date.now()-tp.t<500)tap(tp.x,tp.y);tp=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const X=wx(e.offsetX),Y=wy(e.offsetY);view.k*=Math.exp(-e.deltaY*.0015);view.ox=X-(e.offsetX-W()/2)/view.k;view.oy=Y+(e.offsetY-H()/2)/view.k;req()},{passive:false});
