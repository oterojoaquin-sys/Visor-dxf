/* Herramientas de agrimensura · Otero — Anotador: croquis de campo con el dedo, cotas y semicubiertos.
   El reconocimiento de los trazos está en trazos.js. Se dibuja a ojo, se tipean las cotas y al confirmar la figura toma su forma real. */
/* ---------- números de siete segmentos ---------- */
const S7={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg','-':'g'};
const S7L={a:[.06,0,.5,0],b:[.56,.05,.56,.45],c:[.56,.55,.56,.95],d:[.06,1,.5,1],e:[0,.55,0,.95],f:[0,.05,0,.45],g:[.06,.5,.5,.5]};
const s7An=s=>[...s].reduce((a,c)=>a+(/[,.:]/.test(c)?.26:c===' '?.4:.84),0)-.28;
/* recorre los segmentos prendidos (on) y apagados de un texto; alto = 1 */
function s7Seg(s,f){let x=0;for(const c of s){if(c===','||c==='.'){f(true,x-.02,.98,x-.1,1.16);x+=.26;continue}if(c===':'){f(true,x,.3,x,.42);f(true,x,.62,x,.74);x+=.26;continue}if(c===' '){x+=.4;continue}
  const on=S7[c]||'';for(const k in S7L){const l=S7L[k];f(on.includes(k),x+l[0],l[1],x+l[2],l[3])}x+=.84}}
function s7Html(s){const p=['',''];s7Seg(s,(on,a,b,c,d)=>p[on?0:1]+=`M${a.toFixed(2)} ${b}L${c.toFixed(2)} ${d}`);
  return `<svg class="s7" viewBox="-.12 -.08 ${(s7An(s)+.26).toFixed(2)} 1.26" role="img" aria-label="${esc(s)}" style="height:1.2em"><g transform="skewX(-6)" stroke="currentColor" stroke-width=".125" fill="none"><path class="g" d="${p[1]}"/><path d="${p[0]}"/></g></svg>`}

/* ---------- datos ---------- */
let cqs=cfg.get('croquis',[]),cqI=cfg.get('croquisI',0),cqVista={ox:0,oy:0,k:1},cqModo='dibujar',cqSel=null,cqAct=null,cqPila=[],cqTrazo=null,cqMover=false,cqMsgT=null;
let cqMuro=null,cqMurEsp=cfg.get('croquisMuro',[.15,.15]);
let cqForma='trazo',cqPrev=null,cqLp=null,cqTm=null,cqFmt=cfg.get('croquisFmt','croquis');
let cqAuto=cfg.get('croquisAuto',true),cqSol=cfg.get('croquisSol',false);
const cqN=()=>cqs[cqI],cqE=()=>cqN().els;
const SINN='Sin nombre';
/* al dejar un croquis vacío y sin nombre no queda guardado */
function cqPodar(){const c=cqN();if(c&&!c.g&&!c.els.length){cqs.splice(cqI,1);return true}return false}
function cqNuevo(){if(cqs.length)cqPodar();cqs.unshift({n:SINN,t:new Date().toISOString(),els:[]});cqI=0;cqCambiar()}
const cqLibre=(n,yo)=>{n=n.replace(/ \(\d+\)$/,'')||n;let m=n,i=2;while(cqs.some(c=>c!==yo&&c.g&&c.n.toLowerCase()===m.toLowerCase()))m=n+' ('+i+++')';return m};
/* Guardar: la primera vez pide el nombre; después todo se guarda solo con ese nombre */
function cqGuardarN(luego){const c=cqN();if(c.g){cqGuardar();cqMsg('GUARDADO');if(luego)luego();return}
  cqPedir('Guardar el croquis con el nombre','',s=>{if(!s)return;c.n=cqLibre(s,c);c.g=true;setTimeout(()=>{cqMsg('GUARDADO');if(luego)luego()},0)})}
function cqGuardarComo(){const c=cqN();cqPedir('Guardar una copia con el nombre',c.g?c.n+' copia':'',s=>{if(!s)return;const k=JSON.parse(JSON.stringify(c));k.n=cqLibre(s);k.g=true;k.t=new Date().toISOString();cqs.unshift(k);cqI=0;cqPila=[];cqSel=null;setTimeout(()=>cqMsg('GUARDADO COMO COPIA'),0)})}
/* archivo .croquis: el formato propio, lleva las fotos adentro */
async function cqPropio(){const c=cqN(),fotos={};for(const e of c.els)if(e.t==='foto')fotos[e.id]=await bd.get('foto-'+e.id).catch(()=>null);return new TextEncoder().encode(JSON.stringify({tipo:'croquis-otero',v:1,croquis:c,fotos}))}
async function cqImportar(t){irA('cq');try{const j=JSON.parse(t),c=j.croquis;if(!c||!Array.isArray(c.els))throw 0;for(const [k,v] of Object.entries(j.fotos||{}))if(v&&/^data:image\//.test(v))await bd.put('foto-'+k,v);
    cqPodar();c.n=cqLibre(String(c.n||SINN));c.g=c.n!==SINN;cqs.unshift(c);cqI=0;cqCambiar();cqMsg('CROQUIS ABIERTO')}catch{cqMsg('NO SE PUDO ABRIR EL CROQUIS')}}
const cqNomArch=c=>c.n.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Croquis';
/* ---------- fotos ---------- */
const cqFotos=new Map();
function cqFoto(id){let f=cqFotos.get(id);if(f)return f;f={img:new Image(),ok:false};cqFotos.set(id,f);f.listo=bd.get('foto-'+id).then(u=>new Promise(r=>{if(!u){f.falta=true;r();return}f.img.onload=()=>{f.ok=true;cqReq();r()};f.img.onerror=()=>{f.falta=true;r()};f.img.src=u})).catch(()=>{f.falta=true});return f}
async function cqPonerFoto(file){if(!file)return;$('cqFo').hidden=true;cqMsg('CARGANDO LA FOTO…');const u=URL.createObjectURL(file);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await bd.put('foto-'+id,c.toDataURL('image/jpeg',.82));
    const w=cW()*.72/cqVista.k,h=w*c.height/c.width,z=Math.min(1,cH()*.6/cqVista.k/h);cqMarca();const e={t:'foto',id,w:w*z,h:h*z,x:cqVista.ox-w*z/2,y:cqVista.oy-h*z/2};cqE().unshift(e);cqAct=null;cqSel=e;cqMover=true;cqModo='dibujar';cqGuardar();cqPintarTodo();cqMsg('ARRASTRALA, O UNA ESQUINA PARA AGRANDAR')}
  catch{cqMsg('NO SE PUDO CARGAR LA FOTO')}finally{URL.revokeObjectURL(u)}}
const cqEnFoto=(e,q)=>q[0]>=e.x&&q[0]<=e.x+e.w&&q[1]>=e.y&&q[1]<=e.y+e.h,cqEsq=e=>[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]];
function cqGuardar(){cfg.set('croquis',cqs);cfg.set('croquisI',cqI)}
function cqCambiar(){cqPila=[];cqSel=null;cqAct=null;cqMover=false;cqGuardar();cqEncuadrar();cqPintarTodo()}
function cqMarca(){cqPila.push(JSON.stringify(cqE()));if(cqPila.length>80)cqPila.shift()}
function cqDeshacer(){if(!cqPila.length){cqMsg('NO HAY NADA PARA DESHACER');return}cqN().els=JSON.parse(cqPila.pop());cqSel=null;cqAct=null;cqMover=false;cqGuardar();cqPintarTodo()}
const cqVal=c=>numAR(c);
const cqFmt2=c=>{const v=cqVal(c);if(!isFinite(v))return c;const m=/,(\d+)$/.exec(c);return fmtN(v,Math.max(2,Math.min(3,m?m[1].length:0))).replace(/\./g,'')};

/* ---------- pantalla ---------- */
const cqC=$('cqC'),cqX=cqC.getContext('2d');let cqQ=false;
const cW=()=>cqC.clientWidth,cH=()=>cqC.clientHeight;
const aP=(p,V=cqVista,w=cW(),h=cH())=>[(p[0]-V.ox)*V.k+w/2,(p[1]-V.oy)*V.k+h/2],aC=(x,y)=>[(x-cW()/2)/cqVista.k+cqVista.ox,(y-cH()/2)/cqVista.k+cqVista.oy];
/* al aparecer el teclado cambia el alto: el dibujo se queda quieto donde estaba */
function cqTam(){const w=cW(),h=cH();if(!w||!h)return;if(cqTm&&(cqTm[0]!==w||cqTm[1]!==h)){cqVista.ox+=(w-cqTm[0])/2/cqVista.k;cqVista.oy+=(h-cqTm[1])/2/cqVista.k}cqTm=[w,h]}
function cqReq(){if(!cqQ){cqQ=true;requestAnimationFrame(()=>{cqQ=false;cqDibujar()})}}
function cqCaja(){const P=[];for(const e of cqE())e.t==='foto'?P.push(...cqEsq(e)):e.t==='txt'?P.push([e.x-20,e.y-14],[e.x+e.s.length*9+20,e.y+14]):P.push(...e.p);return P.length?Trazos.caja(P):null}
function cqEncuadrar(){cqTam();const b=cqCaja(),w=cW()||360,h=cH()||480;if(!b){cqVista={ox:0,oy:0,k:1};cqReq();return}
  const k=Math.min((w-84)/Math.max(b[2]-b[0],40),(h-84)/Math.max(b[3]-b[1],40),2.5);cqVista={ox:(b[0]+b[2])/2,oy:(b[1]+b[3])/2,k};cqReq()}
const TEMA={noche:{fondo:'#020b0c',pto:'#0c3032',l:'#19e6d6',cota:'#e9fffc',gh:'#1b5c5d',suave:'#0fa9a6',som:'#19e6d62e',act:'#ffd84a',sel:'#ff7a59',muro:'#ff9f8a'},
  sol:{fondo:'#bccbad',pto:'#a5b596',l:'#141c12',cota:'#141c12',gh:'#9dad8e',suave:'#3c4736',som:'#141c1226',act:'#b3261e',sel:'#b3261e',muro:'#141c12'},
  papel:{fondo:'#ffffff',pto:null,l:'#0a0a0a',cota:'#0a0a0a',gh:null,suave:'#555',som:null,act:'#000',sel:'#000',muro:'#b3261e'}};
/* dónde va la cota de un lado: afuera de la figura, paralela y derecha para leer */
function cqLugar(e,i,V,w,h,s,E,eM){const [a,b]=Trazos.lados(e)[i],A=aP(a,V,w,h),B=aP(b,V,w,h),L=Trazos.dist(A,B)||1;let nx=(B[1]-A[1])/L,ny=-(B[0]-A[0])/L;
  if(e.z?Trazos.areaS(e.p)<0:(ny>0||(Math.abs(ny)<.01&&nx>0))){nx=-nx;ny=-ny}
  /* si afuera hay otra figura pegada, la cota va del lado de adentro */
  if(e.z){const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,Q=[-1,-.5,0,.5,1].map(i=>i*Math.min(26,L*.42/s)).map(m=>[(a[0]+b[0])/2+nx*15*s/V.k+tx*m*s,(a[1]+b[1])/2+ny*15*s/V.k+ty*m*s]);if((E||cqE()).some(o=>o!==e&&o.t==='poli'&&o.z&&Q.some(q=>Trazos.dentro(q,o.p))&&!e.p.every(v=>Trazos.dentro(v,o.p)))){nx=-nx;ny=-ny}}
  /* con muro en ese lado, la cota va por fuera del muro */
  let ex=0;if(e.w&&e.w.length){eM=eM||cqEscM(E||cqE(),V,s);const o=Trazos.afuera(e,a,b),ad=o[0]*nx+o[1]*ny<0;for(const m of e.w)if(m.i===i&&m.a<.7&&m.b>.3)ex=Math.max(ex,eM(ad?m.d:m.f)*V.k)}
  let r=Math.atan2(B[1]-A[1],B[0]-A[0]);if(r>Math.PI/2-.001)r-=Math.PI;if(r<=-Math.PI/2-.001)r+=Math.PI;
  return {x:(A[0]+B[0])/2+nx*(15*s+ex),y:(A[1]+B[1])/2+ny*(15*s+ex),r,L}}
function cqS7(x,s,cx,cy,r,h,c1,c2){x.save();x.translate(cx,cy);x.rotate(r);x.scale(h,h);x.transform(1,0,-.1,1,0,0);x.translate(-s7An(s)/2,-.5);x.lineWidth=.13;x.lineCap='butt';
  for(const on of [false,true]){const c=on?c1:c2;if(!c)continue;x.beginPath();s7Seg(s,(o,a,b,d,e)=>{if(o===on){x.moveTo(a,b);x.lineTo(d,e)}});x.strokeStyle=c;x.stroke()}x.restore()}
/* espesor del muro en unidades de dibujo; en pantalla nunca queda tan fino que no se vea */
const cqEscM=(E,V,s)=>{const u=CroquisDXF.unidad({els:E,u:cqN()&&cqN().els===E?cqN().u:cqN()&&cqN().u},cqVal);return m=>m>0?Math.max(m*u,4.5*s/V.k):0};
/* pinta el croquis en cualquier lienzo (pantalla o imagen exportada). s = tamaño relativo de letras y líneas */
function cqPinta(x,E,V,w,h,T,s,vivo){
  const cam=(p,z)=>{x.beginPath();p.forEach((q,i)=>{const [a,b]=aP(q,V,w,h);i?x.lineTo(a,b):x.moveTo(a,b)});if(z)x.closePath()};
  const linea=(p,z,g,col)=>{x.lineJoin='miter';x.lineCap='butt';if(T.som){x.setLineDash([]);x.save();x.translate(1.8*s,2.2*s);x.strokeStyle=T.som;x.lineWidth=g*s;cam(p,z);x.stroke();x.restore()}
    x.setLineDash([7*s,1.3*s]);x.strokeStyle=col;x.lineWidth=g*s;cam(p,z);x.stroke();x.setLineDash([])};
  for(const e of E)if(e.t==='foto'){const f=cqFoto(e.id),[a,b]=aP([e.x,e.y],V,w,h),W=e.w*V.k,H=e.h*V.k;if(f.ok)x.drawImage(f.img,a,b,W,H);else{x.strokeStyle=T.suave;x.lineWidth=s;x.strokeRect(a,b,W,H)}
    if(vivo&&e===cqSel){x.strokeStyle=T.sel;x.lineWidth=2.5;x.strokeRect(a,b,W,H)}}
  const eM=E.some(e=>e.w&&e.w.length)?cqEscM(E,V,s):null;
  if(eM)for(const e of E)if(e.w)for(const m of Trazos.muros(e,eM)){const S=vivo&&cqMuro&&cqMuro.w===m.w,col=S?T.sel:T.muro;x.setLineDash([]);x.strokeStyle=col;x.lineWidth=1*s;x.beginPath();for(const [a,b] of Trazos.rayado(m.P,5*s/V.k)){x.moveTo(...aP(a,V,w,h));x.lineTo(...aP(b,V,w,h))}x.stroke();x.lineWidth=(S?2.4:1.6)*s;x.lineJoin='miter';cam(m.P,true);x.stroke()}
  for(const e of E){const S=vivo&&e===cqSel;if(e.t==='foto')continue;
    if(e.t==='libre'){x.lineJoin=x.lineCap='round';x.strokeStyle=S?T.sel:T.l;x.lineWidth=2*s;cam(e.p);x.stroke();continue}
    if(e.t==='txt'){const [a,b]=aP([e.x,e.y],V,w,h);x.font=`700 ${15*s}px ui-monospace,"Roboto Mono",monospace`;x.textAlign='left';x.textBaseline='middle';x.fillStyle=S?T.sel:T.cota;x.fillText(e.s,a,b);continue}
    if(e.semi)for(const t of Trazos.cruz(e.p))linea(t,false,1.5,S?T.sel:T.suave);
    linea(e.p,e.z,e.diag?1.5:3,S?T.sel:T.l)}
  for(const e of E){if(e.t!=='poli')continue;
    Trazos.lados(e).forEach((_,i)=>{const v=e.c[i],o=cqLugar(e,i,V,w,h,s,E,eM),act=vivo&&cqAct&&!cqAct.w&&cqAct.e===e&&cqAct.i===i;
      if(act){const l=Trazos.lados(e)[i];x.strokeStyle=T.act;x.lineWidth=5*s;x.lineCap='butt';cam(l);x.stroke()}
      const t=act&&cqAct.b?cqAct.b.replace(/\+/g,' '):v?cqFmt2(v):'';if(!t){if(T.gh&&!e.diag&&o.L>54)cqS7(x,'8,88',o.x,o.y,o.r,11*s,T.gh,null);return}
      const H=Math.max(9*s,Math.min(15*s,(o.L*.95)/s7An(t)));cqS7(x,t,o.x,o.y,o.r,H,act?T.act:T.cota,null)});
    if(eM&&e.w)for(const m of Trazos.muros(e,eM)){const A=aP(m.a,V,w,h),B=aP(m.b,V,w,h),L=Trazos.dist(A,B);if(L<46*s)continue;const act=vivo&&cqAct&&cqAct.w===m.w,q=Math.min(L*.5,15*s)/L,c=[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q];let r=Math.atan2(m.o[1],m.o[0]);if(r>Math.PI/2-.001)r-=Math.PI;if(r<=-Math.PI/2-.001)r+=Math.PI;
      for(const [k,sg] of [['f',1],['d',-1]]){const v=m.w[k],on=act&&cqAct.k===k,t=on&&cqAct.b?cqAct.b.replace(/\+/g,' '):v>0?fmtN(v,2):'';if(!t)continue;const d=eM(v)*V.k+(s7An(t)*9/2+4)*s;cqS7(x,t,c[0]+m.o[0]*sg*d,c[1]+m.o[1]*sg*d,r,9*s,on?T.act:T.muro,null)}}
    if(e.n){const c=cqCentro(e.p),[a,b]=aP(c,V,w,h);x.font=`700 ${14*s}px ui-monospace,"Roboto Mono",monospace`;x.textAlign='center';x.textBaseline='middle';const m=x.measureText(e.n).width+10*s;x.fillStyle=T.fondo;x.fillRect(a-m/2,b-10*s,m,20*s);x.fillStyle=T.cota;x.fillText(e.n,a,b+s)}}}
/* un punto interior cómodo para el nombre */
function cqCentro(P){let m=null,M=-1;const B=Trazos.caja(P);for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[B[0]+(B[2]-B[0])*i/12,B[1]+(B[3]-B[1])*j/12];if(!Trazos.dentro(q,P))continue;
  let d=1/0;P.forEach((a,k)=>d=Math.min(d,Trazos.aSeg(q,a,P[(k+1)%P.length]).d));d-=Trazos.dist(q,[(B[0]+B[2])/2,(B[1]+B[3])/2])*.01;if(d>M){M=d;m=q}}return m||P[0]}
function cqDibujar(){cqTam();const w=cW(),h=cH(),r=window.devicePixelRatio||1;if(!w||!cqN())return;if(cqC.width!==Math.round(w*r)||cqC.height!==Math.round(h*r)){cqC.width=Math.round(w*r);cqC.height=Math.round(h*r)}
  const x=cqX,T=cqSol?TEMA.sol:TEMA.noche;x.setTransform(r,0,0,r,0,0);x.fillStyle=T.fondo;x.fillRect(0,0,w,h);
  let p=24*cqVista.k;while(p<16)p*=2;while(p>48)p/=2;const [ox,oy]=aP([0,0]);x.fillStyle=T.pto;for(let a=((ox%p)+p)%p;a<w;a+=p)for(let b=((oy%p)+p)%p;b<h;b+=p)x.fillRect(a-1,b-1,2,2);
  /* con la herramienta Muro los ejes se ven anchos: es la zona donde alcanza con pasar el dedo */
  if(cqModo==='dibujar'&&cqForma==='muro'&&!cqAct&&!cqSel){x.strokeStyle=T.muro;x.globalAlpha=.17;x.lineWidth=30;x.lineCap='round';for(const e of cqE())if(e.t==='poli'&&!e.diag)for(const [a,b] of Trazos.lados(e)){x.beginPath();x.moveTo(...aP(a));x.lineTo(...aP(b));x.stroke()}x.globalAlpha=1;x.lineCap='butt'}
  cqPinta(x,cqE(),cqVista,w,h,T,1,true);
  if(cqSel&&cqMover&&(cqSel.t==='poli'||cqSel.t==='foto'))for(const q of cqSel.t==='foto'?cqEsq(cqSel):cqSel.p){const [a,b]=aP(q);x.fillStyle=T.fondo;x.strokeStyle=T.sel;x.lineWidth=2.5;x.beginPath();x.rect(a-7,b-7,14,14);x.fill();x.stroke()}
  if(cqTrazo&&cqG&&cqG.mov&&cqModo==='dibujar'){cqCalcPrevia();const v=cqPrev;if(v&&v.m){x.strokeStyle=T.act;x.globalAlpha=.8;x.lineWidth=16;x.lineCap='butt';for(const m of v.m){const [a,b]=Trazos.lados(m.e)[m.i],q=t=>aP([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);x.beginPath();x.moveTo(...q(m.a));x.lineTo(...q(m.b));x.stroke()}x.globalAlpha=1}
    if(v&&v.e){const P=v.e.p.map(q=>aP(q)),tr=()=>{x.beginPath();P.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));if(v.e.z)x.closePath()};
      if(v.e.z){x.globalAlpha=.13;x.fillStyle=T.act;tr();x.fill();x.globalAlpha=1}x.strokeStyle=T.act;x.lineWidth=3;x.lineJoin='miter';x.lineCap='butt';x.setLineDash([7,1.3]);tr();x.stroke();x.setLineDash([]);
      if(v.e.semi){x.lineWidth=1.5;for(const [a,b] of Trazos.cruz(v.e.p)){x.beginPath();x.moveTo(...aP(a));x.lineTo(...aP(b));x.stroke()}}
      for(const q of P){x.fillStyle=T.act;x.fillRect(q[0]-3.5,q[1]-3.5,7,7)}}
    if(cqForma==='trazo'){const [a,b]=aP(cqTrazo.p[0]);x.lineWidth=2.5;x.strokeStyle=T.act;x.beginPath();x.arc(a,b,13,0,7);if(v&&v.z){x.fillStyle=T.act;x.fill()}x.stroke()}}
  if(cqTrazo&&cqTrazo.p.length>1&&(cqModo!=='dibujar'||cqForma==='trazo')){x.globalAlpha=cqModo==='dibujar'&&cqPrev?.4:1;x.strokeStyle=cqModo==='dibujar'&&cqPrev?T.suave:T.act;x.lineWidth=3;x.lineJoin=x.lineCap='round';x.beginPath();cqTrazo.p.forEach((q,i)=>{const [a,b]=aP(q);i?x.lineTo(a,b):x.moveTo(a,b)});x.stroke();x.globalAlpha=1}}
/* mientras se dibuja, muestra cómo va a quedar: se calcula sobre una copia */
function cqArmar(E,tr){const k=1/cqVista.k,a=tr[0],b=tr[tr.length-1];if(cqForma==='rect'||cqForma==='semi'){const e=Trazos.rect(a,b,E,k,cqForma==='semi');if(!e)return {que:'nada'};E.push(e);return {que:'poli',e,lado:0}}
  return Trazos.interpretar(cqForma==='linea'||cqForma==='muro'?[a,b]:tr,E,k)}
function cqCalcPrevia(){if(cqPrev&&cqPrev.n===cqTrazo.p.length&&cqForma==='trazo')return;
  if(cqForma==='muro'){const m=Trazos.sobreEjes(cqTrazo.p,cqE(),1/cqVista.k);if(m.length){cqPrev={m};return}}
  const E=JSON.parse(JSON.stringify(cqE().filter(e=>e.t==='poli')));let r=null;try{r=cqArmar(E,cqTrazo.p)}catch{}
  const z=!!(r&&r.que==='poli'),antes=cqPrev&&cqPrev.z;cqPrev=r&&r.que!=='nada'?{e:r.e,z,n:cqTrazo.p.length}:null;
  if(z&&!antes&&cqForma==='trazo')try{if(window.Android&&Android.vibrate)Android.vibrate(20)}catch{}}

/* ---------- visor de arriba, teclas y acciones ---------- */
function cqMsg(t){$('cqSt').textContent=t;clearTimeout(cqMsgT);cqMsgT=setTimeout(cqEstado,2600)}
function cqEstado(){clearTimeout(cqMsgT);const c=cqN();$('cqNm').textContent=c.n;let t='';if(!c.g&&c.els.length&&!cqSel){t='SIN GUARDAR · ';}
  if(cqSel&&cqSel.t==='poli'&&cqSel.esc&&cqSel.z){const r=cqSel.r;t=(r.k>.02?`NO CIERRA ${fmtN(r.k,2)} · `:'A ESCALA · ')+`SUP ${r.f?'':'≈ '}${fmtN(r.s,2)} m²`;}
  else if(cqSel&&cqSel.t==='poli'&&cqSel.esc)t='A ESCALA';
  else if(cqSel&&cqSel.t==='poli'){const k=Trazos.cuentas(cqSel,cqVal);
    if(k&&k.mal)t='REVISAR COTAS: NO CIERRA';else if(k&&k.sup!=null)t=(k.err>.02?`NO CIERRA ${fmtN(k.err,2)} · `:'')+`SUP ${fmtN(k.sup,2)} m² · PER ${fmtN(k.per,2)}`;
    else if(k&&k.per!=null)t=`PER ${fmtN(k.per,2)} m`;else t=cqSel.z?'FALTAN COTAS PARA LA SUPERFICIE':'LÍNEA ABIERTA'}
  else{let n=0,m=0;for(const e of c.els)if(e.t==='poli'&&!e.diag)for(const v of e.c){n++;if(v)m++}t+=n?`COTAS ${m} DE ${n}`:c.els.length?'CROQUIS':'LISTO PARA DIBUJAR'}
  $('cqSt').textContent=t}
function cqPintarTodo(){$('cqAy').hidden=!!cqE().length;$('cq').classList.toggle('sol',cqSol);
  for(const b of $('cqT').children)if(b.dataset.m)b.setAttribute('aria-pressed',b.dataset.m===cqModo);
  if(cqSel||(cqMuro&&!(cqE().includes(cqMuro.e)&&(cqMuro.e.w||[]).includes(cqMuro.w))))cqMuro=null;
  const e=cqSel,S=$('cqSel');S.hidden=!(e||cqMuro)||!!cqAct;$('cqF').hidden=!!e||!!cqAct||cqModo!=='dibujar'||!!cqMuro;
  if(cqMuro&&!e){const n=cqMurNom(cqMuro.w),z=cqMuro.e.z;S.innerHTML=[['eje','Sobre el eje'],['ad',z?'Adentro':'De un lado'],['af',z?'Afuera':'Del otro']].map(([k,t])=>`<button data-m="${k}" aria-pressed="${n===k}">${t}</button>`).join('')+'<button data-m="esp">Medida</button><button data-m="del" class="peligro">Borrar</button><button data-m="fin" class="ok">✓ Listo</button>'}
 for(const b of $('cqF').children)b.setAttribute('aria-pressed',b.dataset.f===cqForma);
  if(e){const B=[];if(e.t==='poli'){if(e.z)B.push(['semi',e.semi?'Quitar cruz':'Semicubierto']);if(e.z)B.push(['nombre','Nombre']);if(e.p.length>2)B.push(['cerrar',e.z?'Abrir':'Cerrar'])}else if(e.t==='txt')B.push(['nombre','Editar']);
    B.push(['mover','Mover'],['borrar','Borrar']);if(e.t==='poli'&&!e.esc&&!e.diag&&e.c.some(c=>c))B.unshift(['escala','✓ Confirmar medidas']);S.innerHTML=B.map(([a,t])=>`<button data-a="${a}"${a==='borrar'?' class="peligro"':a==='escala'?' class="ok"':''}${a==='mover'?` aria-pressed="${cqMover}"`:''}>${t}</button>`).join('')}
  $('cqK').hidden=!cqAct;$('cqT').hidden=!!cqAct;
  if(cqAct&&cqAct.w){const v=cqAct.w[cqAct.k];$('cqKv').innerHTML=s7Mas(cqAct.b||fmtN(v,2));$('cqKl').textContent='MURO, '+(cqAct.e.z?(cqAct.k==='d'?'ADENTRO DEL EJE':'AFUERA DEL EJE'):(cqAct.k==='d'?'DE UN LADO DEL EJE':'DEL OTRO LADO'))}
  else if(cqAct){const v=cqAct.e.c[cqAct.i],s=cqAct.b||(v?cqFmt2(v):'');$('cqKv').innerHTML=s7Mas(s)||s7Html('-,--');$('cqKl').textContent=`LADO ${cqAct.i+1} DE ${cqAct.e.c.length}`}
  cqEstado();cqReq()}
/* las sumas (3,20+1,15) se muestran con el signo + entre los números */
const s7Mas=s=>s?s.split('+').map(p=>p?s7Html(p):'').join('<b style="font-size:22px;margin:0 4px">+</b>'):'';

function cqTocarLado(e,i){cqAct={e,i,b:''};cqSel=null;cqMover=false;cqPintarTodo();
  /* si el lado queda tapado o fuera de la pantalla, corre el dibujo */
  requestAnimationFrame(()=>{cqTam();const w=cW(),h=cH();if(!cqAct||!h)return;const o=cqLugar(e,i,cqVista,w,h,1),m=36,dx=o.x<m?o.x-m:o.x>w-m?o.x-w+m:0,dy=o.y<m?o.y-m:o.y>h-m?o.y-h+m:0;
    if(dx||dy){cqVista.ox+=dx/cqVista.k;cqVista.oy+=dy/cqVista.k;cqReq()}})}
/* guarda lo tipeado; acepta sumas */
function cqConfirmar(){if(!cqAct)return true;const b=cqAct.b;if(!b)return true;const P=b.split('+').filter(x=>x!==''),v=P.map(cqVal);
  if(!v.length||v.some(x=>!isFinite(x))||!(v.reduce((a,c)=>a+c,0)>0||cqAct.w)){cqMsg('COTA NO VÁLIDA');cqAct.b='';return false}
  if(cqAct.w){const t=+v.reduce((a,c)=>a+c,0).toFixed(3);if(t>3){cqMsg('ESPESOR EN METROS');cqAct.b='';return false}if(t!==cqAct.w[cqAct.k]){cqMarca();cqAct.w[cqAct.k]=t;cqGuardar()}cqAct.b='';return true}
  const d=Math.max(...P.map(x=>(x.split(',')[1]||'').length)),t=P.length>1?v.reduce((a,c)=>a+c,0).toFixed(Math.min(3,Math.max(2,d))).replace('.',','):P[0].replace(/^,/,'0,').replace(/,$/,'');
  if(cqAct.e.c[cqAct.i]!==t){cqMarca();cqAct.e.c[cqAct.i]=t;delete cqAct.e.diag;cqGuardar();cqReajustar(cqAct.e)}cqAct.b='';return true}
/* marca en la pila sin perder los objetos que están en uso */
/* ---------- confirmar: la figura toma la forma real según sus medidas ---------- */
function cqEscalar(e,marca=true){if(marca)cqMarca();const r=Trazos.escalar(e,cqN(),cqVal);
  if(!r||r.mal){if(marca)cqPila.pop();cqAct=null;cqSel=e;cqPintarTodo();cqMsg(r?'ESAS MEDIDAS NO CIERRAN: REVISALAS':'CARGÁ AL MENOS UNA MEDIDA');return false}
  cqGuardar();cqAct=null;cqSel=e;cqPintarTodo();
  try{if(marca&&window.Android&&Android.vibrate)Android.vibrate(40)}catch{}
  requestAnimationFrame(()=>{const b=cqCaja(),[x0,y0]=aP([b[0],b[1]]),[x1,y1]=aP([b[2],b[3]]);if(x0<24||y0<24||x1>cW()-24||y1>cH()-24||(x1-x0<cW()*.3&&y1-y0<cH()*.3))cqEncuadrar()});return true}
/* al medir una diagonal se vuelve a ajustar la figura que la contiene */
const cqDuenio=e=>e.z||e.p.length!==2?null:cqE().find(P=>P!==e&&P.t==='poli'&&P.z&&P.esc&&e.p.every(q=>P.p.some(v=>Trazos.dist(v,q)<1.5)));
/* cambió una medida de algo ya confirmado: se reacomoda solo */
function cqReajustar(e){const P=e.esc?e:cqDuenio(e);if(!P)return;const r=Trazos.escalar(P,cqN(),cqVal);if(!r||r.mal){P.esc=false;delete P.r;cqMsg('ESAS MEDIDAS NO CIERRAN: REVISALAS')}cqGuardar()}
function cqSiguiente(){const {e,i}=cqAct,n=e.c.length;for(let k=1;k<n;k++){const j=(i+k)%n;if(!e.c[j]&&!e.esc){cqTocarLado(e,j);return}}cqAct=null;cqSel=e;cqPintarTodo()}
$('cqK').onclick=ev=>{const b=ev.target.closest('button');if(!b||!cqAct)return;const k=b.dataset.k;
  if(cqAct.w&&(k==='ok'||k==='sig'||k==='listo')){if(!cqConfirmar()){cqPintarTodo();return}const {e,w}=cqAct;if(k!=='listo'&&(cqAct.k==='d'||k==='sig'))cqAct={...cqAct,k:cqAct.k==='d'?'f':'d',b:''};else{cqAct=null;if(!w.f&&!w.d)e.w.splice(e.w.indexOf(w),1);else{cqMurEsp=[w.f,w.d];cfg.set('croquisMuro',cqMurEsp)}cqGuardar();cqMuro={e,w}}cqPintarTodo();return}
  if(k==='ok'){if(cqConfirmar())cqSiguiente();else cqPintarTodo();return}
  if(k==='listo'){if(!cqConfirmar()){cqPintarTodo();return}const e=cqAct.e;if(e.esc||cqDuenio(e)){cqAct=null;cqSel=e.esc?e:null;cqPintarTodo()}else cqEscalar(e);return}
  if(k==='sig'){cqConfirmar();const {e,i}=cqAct;cqTocarLado(e,(i+1)%e.c.length);return}
  if(k==='bk'){if(cqAct.b)cqAct.b=cqAct.b.slice(0,-1);else if(!cqAct.w&&cqAct.e.c[cqAct.i]){cqMarca();cqAct.e.c[cqAct.i]='';cqGuardar()}}
  else{const u=cqAct.b.split('+').pop();if(k===','&&u.includes(','))return;if(k==='+'&&!u)return;if(k!=='+'&&(u.length>7||/,\d{3}$/.test(u)))return;cqAct.b+=k===','&&!u?'0,':k}
  cqPintarTodo()};
$('cqT').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.m){cqMuro=null;cqModo=b.dataset.m;cqSel=null;cqMover=false;cqPintarTodo();cqMsg({dibujar:'DIBUJÁ CON EL DEDO',libre:'TRAZO LIBRE, SIN CORREGIR',texto:'TOCÁ DÓNDE VA EL TEXTO',borrar:'TOCÁ O TACHÁ LO QUE QUIERAS BORRAR'}[cqModo])}
  else if(b.dataset.a==='des')cqDeshacer();else if(b.dataset.a==='foto'){cqSel=null;cqMover=false;cqPintarTodo();$('cqFo').hidden=false}};
$('cqF').onclick=e=>{const b=e.target.closest('button');if(!b)return;cqForma=b.dataset.f;cqMuro=null;cqPintarTodo();cqMsg({trazo:'DIBUJÁ LA FIGURA DE UN TRAZO',rect:'ARRASTRÁ DE ESQUINA A ESQUINA',semi:'ARRASTRÁ DE ESQUINA A ESQUINA',linea:'ARRASTRÁ DE PUNTA A PUNTA',muro:'PASÁ EL DEDO SOBRE EL EJE, O TOCALO'}[cqForma])};
$('cqV').onclick=()=>cqEncuadrar();$('cqFoC').onclick=()=>$('cqFi1').click();$('cqFoG').onclick=()=>$('cqFi2').click();$('cqFoX').onclick=()=>$('cqFo').hidden=true;
for(const i of ['cqFi1','cqFi2'])$(i).onchange=e=>{const f=e.target.files[0];cqPonerFoto(f).then(()=>{e.target.value=''})};
function cqMurTecla(k){const {e,w}=cqMuro,t=+(w.f+w.d).toFixed(3)||.3;
  if(k==='fin'){cqMuro=null;cqPintarTodo();return}
  if(k==='esp'){cqAct={e,i:w.i,w,k:'d',b:''};cqPintarTodo();return}
  cqMarca();if(k==='del')e.w.splice(e.w.indexOf(w),1);else{[w.f,w.d]=k==='eje'?[t/2,t/2]:k==='ad'?[0,t]:[t,0];cqMurEsp=[w.f,w.d];cfg.set('croquisMuro',cqMurEsp)}cqGuardar();cqPintarTodo()}
$('cqSel').onclick=ev=>{const b=ev.target.closest('button'),e=cqSel;if(b&&b.dataset.m){if(cqMuro)cqMurTecla(b.dataset.m);return}if(!b||!e)return;const a=b.dataset.a;
  if(a==='mover'){cqMover=!cqMover;cqPintarTodo();if(cqMover)cqMsg(e.t==='foto'?'ARRASTRALA, O UNA ESQUINA PARA AGRANDAR':'ARRASTRÁ LA FIGURA O UNA ESQUINA');return}
  if(a==='nombre'){if(e.t==='txt')cqPedir('Texto',e.s,s=>{cqMarca();if(s)e.s=s;else cqE().splice(cqE().indexOf(e),1),cqSel=null});else cqPedir('Nombre (casa, galpón, galería…)',e.n,s=>{cqMarca();e.n=s});return}
  if(a==='escala'){cqEscalar(e);return}
  cqMarca();if(a==='semi')e.semi=!e.semi;
  else if(a==='cerrar'){e.esc=false;delete e.r;delete e.d;if(e.z){e.z=false;e.semi=false;e.n='';e.c.pop();if(e.w)e.w=e.w.filter(w=>w.i<e.c.length)}else{e.z=true;e.c.push('')}}
  else if(a==='borrar'){cqE().splice(cqE().indexOf(e),1);cqSel=null}
  cqGuardar();cqPintarTodo()};
let cqPedCb=null,cqPedQ=null;
/* ---------- escritura a mano ----------
   En la app lee la letra (imprenta o cursiva) Google ML Kit, dentro del celular. Cada pausa agrega lo escrito al texto. */
const cqPz=$('cqPz'),pzX=cqPz.getContext('2d');let pzT=[],pzC=null,pzTm=null,pzId=0,pzPre='',pzUlt=false;
const pzApp=()=>!!(window.Android&&Android.leerLetra);
function pzDib(){const r=window.devicePixelRatio||1,w=cqPz.clientWidth,h=cqPz.clientHeight;if(!w)return;cqPz.width=w*r;cqPz.height=h*r;pzX.setTransform(r,0,0,r,0,0);pzX.fillStyle='#020c0d';pzX.fillRect(0,0,w,h);pzX.strokeStyle='#0b4a4c';pzX.setLineDash([6,5]);pzX.beginPath();pzX.moveTo(10,h*.7);pzX.lineTo(w-10,h*.7);pzX.stroke();pzX.setLineDash([]);
  pzX.strokeStyle=pzUlt?'#0fa9a6':'#19e6d6';pzX.lineWidth=3.5;pzX.lineCap=pzX.lineJoin='round';for(const t of pzT){pzX.beginPath();t.forEach((p,i)=>i?pzX.lineTo(p[0],p[1]):pzX.moveTo(p[0],p[1]));if(t.length===1)pzX.lineTo(t[0][0]+.1,t[0][1]);pzX.stroke()}
  if(!pzT.length&&!pzC){pzX.fillStyle='#4c7a78';pzX.font='14px ui-monospace,"Roboto Mono",monospace';pzX.textAlign='center';pzX.fillText('Escribí acá con el dedo',w/2,h*.45)}}
function pzLimpiar(){pzT=[];pzUlt=false;clearTimeout(pzTm);pzDib()}
function pzOpc(l){$('cqPc').innerHTML=l.map(s=>`<button data-s="${esc(s)}">${esc(s)}</button>`).join('');}
$('cqPc').onclick=e=>{const b=e.target.closest('button');if(b)$('cqPi').value=pzPre+b.dataset.s};
cqPz.addEventListener('pointerdown',e=>{e.preventDefault();$('cqPi').blur();try{cqPz.setPointerCapture(e.pointerId)}catch{}clearTimeout(pzTm);if(pzUlt)pzLimpiar();pzC=[[e.offsetX,e.offsetY,Date.now()]];pzT.push(pzC);pzDib()});
cqPz.addEventListener('pointermove',e=>{if(!pzC)return;for(const c of (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]))pzC.push([c.offsetX,c.offsetY,Date.now()]);pzDib()});
const pzFin=()=>{if(!pzC)return;pzC=null;if(pzApp())pzTm=setTimeout(pzLeer,650);else $('cqPs').textContent='La lectura de la letra anda en la app instalada. Acá usá el teclado o dejalo a mano.'};
cqPz.addEventListener('pointerup',pzFin);cqPz.addEventListener('pointercancel',pzFin);cqPz.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
function pzLeer(){const v=$('cqPi').value.replace(/\s+$/,'');pzPre=v?v+' ':'';Android.leerLetra(JSON.stringify({w:cqPz.clientWidth,h:cqPz.clientHeight,t:pzT.map(t=>t.map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10,p[2]]))}),pzPre.slice(-20),++pzId)}
window.__letra=(id,est,l)=>{if($('cqPed').hidden)return;const S=$('cqPs');if(est==='bajando'){S.textContent='Bajando el lector de letra, una sola vez. Necesita internet…';return}if(est==='lista'){S.textContent='';if(pzT.length&&!pzUlt&&!pzC)pzLeer();return}if(est==='error'){S.textContent=l||'No se pudo leer la letra.';return}
  if(id!==pzId||pzC)return;const c=(l||[]).filter(Boolean);if(!c.length){S.textContent='No se entendió: probá de nuevo.';return}S.textContent='';$('cqPi').value=pzPre+c[0];pzUlt=true;pzDib();pzOpc(c.slice(0,4))};
$('cqPb').onclick=()=>{const i=$('cqPi');i.value=i.value.replace(/\s*\S+\s*$/,'');pzLimpiar();pzOpc([])};
$('cqPm').onclick=()=>{const q=cqPedQ;if(!q||!pzT.length){$('cqPs').textContent=pzT.length?'Acá va solo texto.':'Primero escribí en el recuadro.';return}const T=pzT,b=Trazos.caja(T.flat()),k=.6/cqVista.k;cqPedFin(false);cqMarca();for(const t of T)if(t.length>1)cqE().push({t:'libre',p:Trazos.simp(t.map(p=>[q[0]+(p[0]-b[0])*k,q[1]+(p[1]-(b[1]+b[3])/2)*k]),.4/cqVista.k)});cqGuardar();cqPintarTodo()};
function cqPedir(t,v,cb,q){$('cqPt').textContent=t;$('cqPi').value=v||'';cqPedCb=cb;cqPedQ=q||null;$('cqPed').hidden=false;$('cqPs').textContent='';$('cqPm').hidden=!q;pzOpc([]);pzLimpiar();if(pzApp())Android.prepararLetra()}
function cqPedFin(ok){const cb=cqPedCb;cqPedCb=null;$('cqPed').hidden=true;$('cqPi').blur();if(ok&&cb){cb($('cqPi').value.trim());cqGuardar();cqPintarTodo()}}
$('cqPok').onclick=()=>cqPedFin(true);$('cqPno').onclick=()=>cqPedFin(false);$('cqPi').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cqPedFin(true)}};

/* ---------- toques y gestos ---------- */
function cqBusca(x,y,tol=22,solo){const E=cqE();let m=tol,r=null;
  for(const e of E){if(e.t==='foto')continue;if(e.t==='txt'){const [a,b]=aP([e.x,e.y]);if(x>a-10&&x<a+e.s.length*9.5+10&&Math.abs(y-b)<18)return {e}}
    else if(e.t==='poli')Trazos.lados(e).forEach(([a,b],i)=>{const d=Trazos.aSeg([x,y],aP(a),aP(b)).d,o=cqLugar(e,i,cqVista,cW(),cH(),1),c=Math.hypot(o.x-x,o.y-y)*.9,v=solo?d:Math.min(d,c);if(v<m){m=v;r={e,i}}})
    else for(let i=1;i<e.p.length;i++){const d=Trazos.aSeg([x,y],aP(e.p[i-1]),aP(e.p[i])).d;if(d<m){m=d;r={e}}}}
  return r}
/* ---------- muros ---------- */
function cqElegirMuro(m){cqGuardar();cqSel=null;cqAct=null;cqMover=false;cqMuro=m;cqPintarTodo();cqMsg('MURO: ELEGÍ DÓNDE CAE')}
const cqMurNom=w=>Math.abs(w.f-w.d)<.001?'eje':!w.f?'ad':!w.d?'af':'';
function cqToque(x,y){
  if(cqAct&&!cqConfirmar()){cqPintarTodo();return}
  if(cqModo==='dibujar'&&cqForma==='muro'){cqAct=null;const h=cqBusca(x,y,42,true);if(h&&h.i!==undefined&&!h.e.diag){const [a,b]=Trazos.lados(h.e)[h.i],t=Trazos.aSeg(aC(x,y),a,b).t,w=(h.e.w||[]).find(w=>w.i===h.i&&t>=w.a-.02&&t<=w.b+.02);if(!w)cqMarca();cqElegirMuro({e:h.e,w:w||Trazos.ponerMuro(h.e,h.i,0,1,...cqMurEsp)});return}
    if(cqMuro){cqMuro=null;cqPintarTodo();return}}
  const h=cqBusca(x,y,cqModo==='borrar'?26:22);
  if(cqModo==='borrar'){if(h){cqMarca();cqE().splice(cqE().indexOf(h.e),1);cqGuardar()}cqPintarTodo();return}
  if(cqModo==='texto'&&!(h&&h.e.t==='txt')){cqAct=null;const q=aC(x,y);cqPedir('Texto',"",s=>{if(!s)return;cqMarca();cqE().push({t:'txt',x:q[0],y:q[1],s})},q);cqPintarTodo();return}
  if(h&&h.i!==undefined){cqTocarLado(h.e,h.i);return}
  cqAct=null;const e=h?h.e:Trazos.contiene(aC(x,y),cqE())||cqE().filter(f=>f.t==='foto'&&cqEnFoto(f,aC(x,y))).pop()||null;cqSel=e===cqSel?null:e;cqMover=false;cqPintarTodo()}
function cqSoltar(tr){
  if(cqModo==='libre'){cqMarca();cqE().push({t:'libre',p:Trazos.simp(tr,1.2/cqVista.k).map(q=>q.map(v=>Math.round(v*10)/10))});cqGuardar();cqPintarTodo();return}
  cqMuro=null;
  if(cqForma==='muro'){const M=Trazos.sobreEjes(tr,cqE(),1/cqVista.k);if(M.length){cqMarca();let u=null;for(const m of M)u={e:m.e,w:Trazos.ponerMuro(m.e,m.i,m.a,m.b,...cqMurEsp)};cqElegirMuro(u);return}}
  cqMarca();const r=cqArmar(cqE(),tr);cqPrev=null;
  if(cqForma==='muro'&&r.e&&r.que!=='diagonal'&&r.que!=='semi')cqMuro={e:r.e,w:Trazos.ponerMuro(r.e,r.lado,0,1,...cqMurEsp)};if(r.que==='nada'){cqPila.pop();cqPintarTodo();return}
  cqGuardar();cqSel=null;
  try{if(window.Android&&Android.vibrate&&(r.que==='poli'||r.que==='semi'))Android.vibrate(30)}catch{}
  if(r.que==='semi'){cqPintarTodo();cqMsg('SEMICUBIERTO');return}
  if(r.que==='diagonal'){cqPintarTodo();cqMsg('CRUZALA, O TOCALA Y MEDILA');return}
  if(cqAuto)cqTocarLado(r.e,r.lado);else cqPintarTodo()}
const cqD=new Map();let cqG=null;
/* lo que va adentro de una figura se mueve con ella */
const cqAdentro=S=>S.t==='poli'&&S.z?cqE().filter(o=>o!==S&&o.t!=='foto'&&(o.t==='txt'?[[o.x,o.y]]:o.p).every(q=>Trazos.dentro(q,S.p)||Trazos.lados(S).some(([a,b])=>Trazos.aSeg(q,a,b).d<1.5))):[];
/* dedo apretado medio segundo: agarra la esquina, la pared o la figura entera, sin pasar por ningún menú */
function cqAgarrar(x,y){const q=aC(x,y);let S=null,i,l;
  for(const e of cqE())if(e.t==='poli'&&!e.diag&&!e.esc){const n=e.p.length,j=e.p.findIndex((v,i)=>{const [a,b]=aP(v),d=o=>o?Trazos.dist(v,o)*cqVista.k:1/0,c=Math.min(d(e.z||i?e.p[(i-1+n)%n]:null),d(e.z||i<n-1?e.p[(i+1)%n]:null));return Math.hypot(a-x,b-y)<Math.min(24,c*.3)});if(j>=0){S=e;i=j}}
  if(!S){const D=Trazos.contiene(q,cqE());let t=22;if(D){const b=Trazos.caja(D.p);t=Math.min(20,Math.min(b[2]-b[0],b[3]-b[1])*cqVista.k*.27)}const h=cqBusca(x,y,t,true);if(h){S=h.e;if(h.i!==undefined&&S.z&&!S.esc)l=h.i}else S=Trazos.contiene(q,cqE())||cqE().filter(f=>f.t==='foto'&&cqEnFoto(f,q)).pop()}
  if(!S)return;cqTrazo=null;cqPrev=null;if(cqAct&&!cqConfirmar())cqAct.b='';cqAct=null;cqSel=S;cqMover=false;cqG={t:'arr',i,l,u:q,x,y,lp:true};try{if(window.Android&&Android.vibrate)Android.vibrate(35)}catch{}
  cqPintarTodo();cqMsg(i!==undefined?'ESQUINA: ARRASTRALA':l!==undefined?'PARED: CORRELA':'ARRASTRÁ PARA MOVER')}
cqC.addEventListener('pointerdown',e=>{e.preventDefault();try{cqC.setPointerCapture(e.pointerId)}catch{}const x=e.offsetX,y=e.offsetY;cqD.set(e.pointerId,[x,y]);clearTimeout(cqLp);
  if(cqD.size>1){if(cqG&&cqG.t==='arr'&&cqG.mov)cqGuardar();cqG={t:'zoom'};cqTrazo=null;cqPrev=null;cqReq();return}
  if(cqSel&&!cqAct&&cqMover){const q=aC(x,y);
    if(cqSel.t==='poli'){const i=cqSel.p.findIndex(v=>{const [a,b]=aP(v);return Math.hypot(a-x,b-y)<22});if(i>=0){cqG={t:'arr',i,u:q,x,y};return}}
    if(cqSel.t==='foto'){const i=cqEsq(cqSel).findIndex(v=>{const [a,b]=aP(v);return Math.hypot(a-x,b-y)<26});if(i>=0||cqEnFoto(cqSel,q)){cqG={t:'arr',i:i>=0?i:undefined,u:q,x,y};return}}
    {const S=cqSel,h=cqBusca(x,y,30);if((h&&h.e===S)||(S.t==='poli'&&S.z&&Trazos.dentro(q,S.p))){cqG={t:'arr',u:q,x,y};return}}}
  cqG={t:'tr',x,y,h:Date.now()};if(cqModo==='borrar')cqG.t='bor';else{cqTrazo={p:[aC(x,y)]};cqPrev=null;const g=cqG;cqLp=setTimeout(()=>{if(cqG===g&&!g.mov&&cqD.size===1&&!(g.dx>6))cqAgarrar(x,y)},480)}});
cqC.addEventListener('pointermove',e=>{const o=cqD.get(e.pointerId);if(!o||!cqG)return;const n=[e.offsetX,e.offsetY];
  if(cqG.t==='zoom'&&cqD.size===2){const b=[...cqD].find(p=>p[0]!==e.pointerId)[1],c0=[(o[0]+b[0])/2,(o[1]+b[1])/2],c1=[(n[0]+b[0])/2,(n[1]+b[1])/2],d0=Math.hypot(o[0]-b[0],o[1]-b[1]),d1=Math.hypot(n[0]-b[0],n[1]-b[1]),q=aC(...c0);
    if(d0>2)cqVista.k=Math.max(.05,Math.min(12,cqVista.k*d1/d0));cqVista.ox=q[0]-(c1[0]-cW()/2)/cqVista.k;cqVista.oy=q[1]-(c1[1]-cH()/2)/cqVista.k;cqReq()}
  else if(cqG.t==='tr'&&cqTrazo){for(const c of (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e])){const q=aC(c.offsetX,c.offsetY),u=cqTrazo.p[cqTrazo.p.length-1];if(Trazos.dist(q,u)*cqVista.k>2)cqTrazo.p.push(q)}
    cqG.dx=Math.max(cqG.dx||0,Math.hypot(n[0]-cqG.x,n[1]-cqG.y));if(!cqG.mov&&cqG.dx>12){cqG.mov=true;clearTimeout(cqLp);$('cqAy').hidden=true}cqReq()}
  else if(cqG.t==='bor'){if(Math.hypot(n[0]-cqG.x,n[1]-cqG.y)>10){const h=cqBusca(n[0],n[1],10);if(!cqG.mov){cqG.mov=true;cqG.a=JSON.stringify(cqE())}if(h){if(cqG.a){cqPila.push(cqG.a);cqG.a=null}cqE().splice(cqE().indexOf(h.e),1);cqPintarTodo()}}}
  else if(cqG.t==='arr'){if(!cqG.mov){if(Math.hypot(n[0]-cqG.x,n[1]-cqG.y)<6){cqD.set(e.pointerId,n);return}cqMarca();cqG.mov=true;cqG.con=cqG.i===undefined&&cqG.l===undefined?cqAdentro(cqSel):[]}
    const q=aC(...n),dx=q[0]-cqG.u[0],dy=q[1]-cqG.u[1],S=cqSel;cqG.u=q;if(S.t==='foto'&&cqG.i!==undefined){const o=cqEsq(S)[(cqG.i+2)%4],w=Math.max(30/cqVista.k,Math.abs(q[0]-o[0])),h=w*S.h/S.w;S.x=cqG.i===0||cqG.i===3?o[0]-w:o[0];S.y=cqG.i<2?o[1]-h:o[1];S.w=w;S.h=h}else if(S.t==='txt'||S.t==='foto'){S.x+=dx;S.y+=dy}else if(cqG.l!==undefined){const [a,b]=Trazos.lados(S)[cqG.l],L=Trazos.dist(a,b)||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L,h=dx*nx+dy*ny,j=(cqG.l+1)%S.p.length;S.p[cqG.l]=[a[0]+nx*h,a[1]+ny*h];S.p[j]=[b[0]+nx*h,b[1]+ny*h]}else if(cqG.i!==undefined){S.esc=false;delete S.r;delete S.d;S.p[cqG.i]=[S.p[cqG.i][0]+dx,S.p[cqG.i][1]+dy]}else{for(const o of [S,...(cqG.con||[])])if(o.t==='txt'){o.x+=dx;o.y+=dy}else o.p=o.p.map(v=>[v[0]+dx,v[1]+dy])}cqReq()}
  cqD.set(e.pointerId,n)});
const cqFin=e=>{if(!cqD.has(e.pointerId))return;clearTimeout(cqLp);cqD.delete(e.pointerId);const g=cqG,t=cqTrazo;if(g&&g.t==='zoom'){if(!cqD.size)cqG=null;return}
  cqG=null;cqTrazo=null;cqPrev=null;if(!g||e.type==='pointercancel'){if(g&&g.mov&&g.t!=='tr')cqGuardar();cqReq();return}
  if(g.t==='arr'||(g.t==='bor'&&g.mov)){if(g.mov){const S=cqSel;if(g.t==='arr'&&S&&S.t==='poli'&&g.i===undefined&&g.l===undefined){const [dx,dy]=Trazos.iman({e:S,con:g.con},cqE(),1/cqVista.k);if(dx||dy)for(const o of [S,...(g.con||[])])if(o.t==='txt'){o.x+=dx;o.y+=dy}else o.p=o.p.map(v=>[v[0]+dx,v[1]+dy])}cqGuardar()}else if(g.t==='arr'&&!g.lp)cqToque(g.x,g.y);cqPintarTodo();return}
  if(g.t==='bor'||!g.mov||cqModo==='texto'){if(!g.mov)cqToque(g.x,g.y);cqReq();return}
  if(cqAct){if(!cqConfirmar())cqAct.b='';cqAct=null}
  cqSoltar(t.p)};
cqC.addEventListener('pointerup',cqFin);cqC.addEventListener('pointercancel',cqFin);
/* sin esto, Android manda además un clic a la tecla que aparece debajo del dedo */
cqC.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
cqC.addEventListener('wheel',e=>{e.preventDefault();const q=aC(e.offsetX,e.offsetY);cqVista.k=Math.max(.05,Math.min(12,cqVista.k*Math.exp(-e.deltaY*.0015)));cqVista.ox=q[0]-(e.offsetX-cW()/2)/cqVista.k;cqVista.oy=q[1]-(e.offsetY-cH()/2)/cqVista.k;cqReq()},{passive:false});

/* ---------- menú: croquis guardados y exportar ---------- */
function cqMenu(ver=true){const M=$('cqM');M.hidden=!ver;if(!ver)return;
  $('cqL').innerHTML=cqs.map((c,i)=>`<div class="li"><button data-i="${i}" aria-pressed="${i===cqI}">${esc(c.n)}<small>${new Date(c.t).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})} · ${c.els.filter(e=>e.t==='poli'&&!e.diag).length} figuras</small></button><button data-d="${i}" class="peligro" aria-label="Borrar ${esc(c.n)}">✕</button></div>`).join('');
  $('cqAutoB').setAttribute('aria-pressed',cqAuto);$('cqSolB').setAttribute('aria-pressed',cqSol)}
$('cqL').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.i){let i=+b.dataset.i;if(i!==cqI&&cqPodar()&&i>cqI)i--;cqI=i;cqMenu(false);cqCambiar();return}
  if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Borrar?';return}
  const i=+b.dataset.d;cqs.splice(i,1);if(i<cqI)cqI--;cqI=Math.max(0,Math.min(cqI,cqs.length-1));if(!cqs.length)cqNuevo();else cqCambiar();cqMenu()};
$('cqB').onclick=()=>{if(cqAct){cqConfirmar();cqAct=null;cqPintarTodo()}cqMenu()};
$('cqMx').onclick=()=>cqMenu(false);$('cqM').onclick=e=>{if(e.target===$('cqM'))cqMenu(false)};
$('cqNue').onclick=()=>{cqMenu(false);cqNuevo()};$('cqGn').onclick=()=>{cqMenu(false);cqGuardarN()};$('cqGc').onclick=()=>{cqMenu(false);cqGuardarComo()};
$('cqAb').onclick=()=>{$('cqL').scrollIntoView({block:'start',behavior:'smooth'})};$('cqAr').onclick=()=>{cqMenu(false);$('file').click()};
$('cqAutoB').onclick=()=>{cqAuto=!cqAuto;cfg.set('croquisAuto',cqAuto);cqMenu()};
$('cqSolB').onclick=()=>{cqSol=!cqSol;cfg.set('croquisSol',cqSol);cqMenu();cqPintarTodo()};
$('cqLcd').onclick=()=>{const c=cqN();if(!c.g){cqGuardarN();return}cqPedir('Nombre del croquis',c.n,s=>{if(s)c.n=cqLibre(s,c)})};
/* ---------- guardar o compartir en un formato ---------- */
const FMT={croquis:['De esta app (.croquis)','Se vuelve a abrir y se sigue editando. Lleva las fotos.'],dxf:['DXF para AutoCAD','En metros, con las cotas como objetos de cota.'],png:['Imagen PNG','Con tu logo, para mandar o imprimir.']};
function cqFormato(){$('cqFm').hidden=false;$('cqGp').hidden=!pcCfg;$('cqFl').innerHTML=Object.entries(FMT).map(([k,[a,b]])=>`<button data-k="${k}" aria-pressed="${k===cqFmt}">${a}<small>${b}</small></button>`).join('')}
$('cqFl').onclick=e=>{const b=e.target.closest('button');if(!b)return;cqFmt=b.dataset.k;cfg.set('croquisFmt',cqFmt);cqFormato()};$('cqFx').onclick=()=>$('cqFm').hidden=true;
$('cqEx').onclick=()=>{cqMenu(false);cqFormato()};$('cqCom').onclick=()=>cqExportar('compartir');$('cqGp').onclick=()=>cqExportar('pc');$('cqGua').onclick=()=>cqExportar('guardar');

/* imagen blanca con la marca, para mandar o imprimir */
function cqImagen(){const c=cqN(),b=cqCaja();if(!b)return null;const W=1600,cab=190,pie=70,m=150,bw=Math.max(b[2]-b[0],40),bh=Math.max(b[3]-b[1],40);
  const H=Math.round(Math.max(800,Math.min(2100,(W-2*m)*bh/bw+2*m))),k=Math.min((W-2*m)/bw,(H-2*m)/bh),V={ox:(b[0]+b[2])/2,oy:(b[1]+b[3])/2,k};
  const cv2=document.createElement('canvas');cv2.width=W;cv2.height=cab+H+pie;const x=cv2.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,cv2.height);
  x.save();x.translate(0,cab);x.beginPath();x.rect(0,0,W,H);x.clip();cqPinta(x,c.els,V,W,H,TEMA.papel,2.3,false);x.restore();
  x.fillStyle='#000';x.fillRect(0,0,W,cab);x.save();x.translate(44,32);x.scale(126/MARCA_H,126/MARCA_H);x.fillStyle='#fff';x.fill(new Path2D(MARCA_D),'evenodd');x.restore();
  x.textAlign='right';x.textBaseline='alphabetic';x.fillStyle='#fff';let f=46;do{x.font=`700 ${f}px system-ui,Roboto,sans-serif`;f-=2}while(x.measureText(c.n).width>1050&&f>20);x.fillText(c.n,W-44,92);
  x.fillStyle='#19e6d6';x.font='500 30px system-ui,Roboto,sans-serif';x.fillText('Croquis de campo · '+new Date(c.t).toLocaleDateString('es-AR'),W-44,140);
  x.fillStyle='#444';x.font='500 27px system-ui,Roboto,sans-serif';x.textAlign='left';const fs=c.els.filter(e=>e.t==='poli'&&!e.diag&&e.z);x.fillText(fs.length&&fs.every(e=>e.esc)?(fs.every(e=>e.r.f)?'Dibujado según las medidas cargadas, en metros.':'Dibujado según las medidas cargadas, en metros. Hay ángulos sin medir.'):'Croquis sin escala. Medidas en metros.',44,cab+H+42);x.textAlign='right';x.fillText(AUTOR,W-44,cab+H+42);
  return cv2.toDataURL('image/png')}
async function cqExportar(modo){$('cqFm').hidden=true;const c=cqN();if(!c.els.length){cqMsg('EL CROQUIS ESTÁ VACÍO');return}
  if(!c.g){cqGuardarN(()=>cqExportar(modo));return}
  let b=null,mime='application/octet-stream',av='';try{if(cqFmt==='png'){await Promise.all(c.els.filter(e=>e.t==='foto').map(e=>cqFoto(e.id).listo));b=bytesDe(cqImagen().split(',')[1]);mime='image/png'}
    else if(cqFmt==='dxf'){const t=CroquisDXF.armar(c,cqVal,cqFmt2);if(!t){cqMsg('NO HAY NADA DIBUJADO PARA EL DXF');return}b=CroquisDXF.bytes(t);mime='application/dxf';const f=c.els.filter(e=>e.t==='poli'&&!e.diag);av=c.els.some(e=>e.t==='foto')?'EL DXF VA SIN LAS FOTOS':f.some(e=>!e.esc)?'HAY FIGURAS SIN CONFIRMAR: VAN A OJO':''}
    else b=await cqPropio()}catch{cqMsg('NO SE PUDO ARMAR EL ARCHIVO');return}
  const n=cqNomArch(c)+'.'+cqFmt;if(av)cqMsg(av);
  if(modo==='pc'){let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));pcElegir({t:'Guardar '+n,tipo:'carpeta',ok:'Guardar acá',r:cfg.get('pcRuta',''),vuelve:'cq'},async r=>{cqMsg('GUARDANDO EN LA PC…');try{await pcGuardar(r,n,btoa(s));cqMsg('GUARDADO EN LA PC')}catch(e){cqMsg(e.cod===409?'YA HAY UNO CON ESE NOMBRE EN ESA CARPETA':'NO SE PUDO GUARDAR EN LA PC')}});return}
  try{if(window.Android&&Android.shareB64){let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));const b64=btoa(s);modo==='guardar'?Android.saveB64(n,mime,b64):Android.shareB64(n,mime,b64);return}}catch{cqMsg('NO SE PUDO EXPORTAR');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:mime}));a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}

function iniciarCroquis(){if(!Array.isArray(cqs)||!cqs.length){cqs=[];cqNuevo()}cqI=Math.max(0,Math.min(cqI,cqs.length-1));
  /* fotos que ya no usa ningún croquis */
  bd.claves().then(k=>{const u=new Set(cqs.flatMap(c=>c.els.filter(e=>e.t==='foto').map(e=>'foto-'+e.id)));for(const x of k)if(String(x).startsWith('foto-')&&!u.has(x))bd.del(x)}).catch(()=>{});
  new ResizeObserver(()=>{cqTam();cqReq()}).observe(cqC)}
function abrirCroquis(){cqPintarTodo();requestAnimationFrame(()=>cqEncuadrar())}
