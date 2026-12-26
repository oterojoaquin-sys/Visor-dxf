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
let cqAuto=cfg.get('croquisAuto',true),cqSol=cfg.get('croquisSol',false);
const cqN=()=>cqs[cqI],cqE=()=>cqN().els;
function cqNuevo(){const d=new Date(),z=n=>String(n).padStart(2,'0');let base=`Croquis ${z(d.getDate())}-${z(d.getMonth()+1)}`,n=base,i=2;while(cqs.some(c=>c.n===n))n=base+' ('+i+++')';
  cqs.unshift({n,t:d.toISOString(),els:[]});cqI=0;cqCambiar()}
function cqGuardar(){cfg.set('croquis',cqs);cfg.set('croquisI',cqI)}
function cqCambiar(){cqPila=[];cqSel=null;cqAct=null;cqMover=false;cqGuardar();cqEncuadrar();cqPintarTodo()}
function cqMarca(){cqPila.push(JSON.stringify(cqE()));if(cqPila.length>80)cqPila.shift()}
function cqDeshacer(){if(!cqPila.length){cqMsg('NO HAY NADA PARA DESHACER');return}cqN().els=JSON.parse(cqPila.pop());cqSel=null;cqAct=null;cqMover=false;cqGuardar();cqPintarTodo()}
const cqVal=c=>numAR(c);
const cqFmt=c=>{const v=cqVal(c);if(!isFinite(v))return c;const m=/,(\d+)$/.exec(c);return fmtN(v,Math.max(2,Math.min(3,m?m[1].length:0))).replace(/\./g,'')};

/* ---------- pantalla ---------- */
const cqC=$('cqC'),cqX=cqC.getContext('2d');let cqQ=false;
const cW=()=>cqC.clientWidth,cH=()=>cqC.clientHeight;
const aP=(p,V=cqVista,w=cW(),h=cH())=>[(p[0]-V.ox)*V.k+w/2,(p[1]-V.oy)*V.k+h/2],aC=(x,y)=>[(x-cW()/2)/cqVista.k+cqVista.ox,(y-cH()/2)/cqVista.k+cqVista.oy];
function cqReq(){if(!cqQ){cqQ=true;requestAnimationFrame(()=>{cqQ=false;cqDibujar()})}}
function cqCaja(){const P=[];for(const e of cqE())e.t==='txt'?P.push([e.x-20,e.y-14],[e.x+e.s.length*9+20,e.y+14]):P.push(...e.p);return P.length?Trazos.caja(P):null}
function cqEncuadrar(){const b=cqCaja(),w=cW()||360,h=cH()||480;if(!b){cqVista={ox:0,oy:0,k:1};cqReq();return}
  const k=Math.min((w-84)/Math.max(b[2]-b[0],40),(h-84)/Math.max(b[3]-b[1],40),2.5);cqVista={ox:(b[0]+b[2])/2,oy:(b[1]+b[3])/2,k};cqReq()}
const TEMA={noche:{fondo:'#020b0c',pto:'#0c3032',l:'#19e6d6',cota:'#e9fffc',gh:'#1b5c5d',suave:'#0fa9a6',som:'#19e6d62e',act:'#ffd84a',sel:'#ff7a59'},
  sol:{fondo:'#bccbad',pto:'#a5b596',l:'#141c12',cota:'#141c12',gh:'#9dad8e',suave:'#3c4736',som:'#141c1226',act:'#b3261e',sel:'#b3261e'},
  papel:{fondo:'#ffffff',pto:null,l:'#0a0a0a',cota:'#0a0a0a',gh:null,suave:'#555',som:null,act:'#000',sel:'#000'}};
/* dónde va la cota de un lado: afuera de la figura, paralela y derecha para leer */
function cqLugar(e,i,V,w,h,s,E){const [a,b]=Trazos.lados(e)[i],A=aP(a,V,w,h),B=aP(b,V,w,h),L=Trazos.dist(A,B)||1;let nx=(B[1]-A[1])/L,ny=-(B[0]-A[0])/L;
  if(e.z?Trazos.areaS(e.p)<0:(ny>0||(Math.abs(ny)<.01&&nx>0))){nx=-nx;ny=-ny}
  /* si afuera hay otra figura pegada, la cota va del lado de adentro */
  if(e.z){const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,Q=[-26,-13,0,13,26].map(m=>[(a[0]+b[0])/2+nx*15*s/V.k+tx*m*s,(a[1]+b[1])/2+ny*15*s/V.k+ty*m*s]);if((E||cqE()).some(o=>o!==e&&o.t==='poli'&&o.z&&Q.some(q=>Trazos.dentro(q,o.p))&&!e.p.every(v=>Trazos.dentro(v,o.p)))){nx=-nx;ny=-ny}}
  let r=Math.atan2(B[1]-A[1],B[0]-A[0]);if(r>Math.PI/2-.001)r-=Math.PI;if(r<=-Math.PI/2-.001)r+=Math.PI;
  return {x:(A[0]+B[0])/2+nx*15*s,y:(A[1]+B[1])/2+ny*15*s,r,L}}
function cqS7(x,s,cx,cy,r,h,c1,c2){x.save();x.translate(cx,cy);x.rotate(r);x.scale(h,h);x.transform(1,0,-.1,1,0,0);x.translate(-s7An(s)/2,-.5);x.lineWidth=.13;x.lineCap='butt';
  for(const on of [false,true]){const c=on?c1:c2;if(!c)continue;x.beginPath();s7Seg(s,(o,a,b,d,e)=>{if(o===on){x.moveTo(a,b);x.lineTo(d,e)}});x.strokeStyle=c;x.stroke()}x.restore()}
/* pinta el croquis en cualquier lienzo (pantalla o imagen exportada). s = tamaño relativo de letras y líneas */
function cqPinta(x,E,V,w,h,T,s,vivo){
  const cam=(p,z)=>{x.beginPath();p.forEach((q,i)=>{const [a,b]=aP(q,V,w,h);i?x.lineTo(a,b):x.moveTo(a,b)});if(z)x.closePath()};
  const linea=(p,z,g,col)=>{x.lineJoin='miter';x.lineCap='butt';if(T.som){x.setLineDash([]);x.save();x.translate(1.8*s,2.2*s);x.strokeStyle=T.som;x.lineWidth=g*s;cam(p,z);x.stroke();x.restore()}
    x.setLineDash([7*s,1.3*s]);x.strokeStyle=col;x.lineWidth=g*s;cam(p,z);x.stroke();x.setLineDash([])};
  for(const e of E){const S=vivo&&e===cqSel;
    if(e.t==='libre'){x.lineJoin=x.lineCap='round';x.strokeStyle=S?T.sel:T.l;x.lineWidth=2*s;cam(e.p);x.stroke();continue}
    if(e.t==='txt'){const [a,b]=aP([e.x,e.y],V,w,h);x.font=`700 ${15*s}px ui-monospace,"Roboto Mono",monospace`;x.textAlign='left';x.textBaseline='middle';x.fillStyle=S?T.sel:T.cota;x.fillText(e.s,a,b);continue}
    if(e.semi)for(const t of Trazos.cruz(e.p))linea(t,false,1.5,S?T.sel:T.suave);
    linea(e.p,e.z,e.diag?1.5:3,S?T.sel:T.l)}
  for(const e of E){if(e.t!=='poli')continue;
    Trazos.lados(e).forEach((_,i)=>{const v=e.c[i],o=cqLugar(e,i,V,w,h,s,E),act=vivo&&cqAct&&cqAct.e===e&&cqAct.i===i;
      if(act){const l=Trazos.lados(e)[i];x.strokeStyle=T.act;x.lineWidth=5*s;x.lineCap='butt';cam(l);x.stroke()}
      const t=act&&cqAct.b?cqAct.b.replace(/\+/g,' '):v?cqFmt(v):'';if(!t){if(T.gh&&!e.diag&&o.L>54)cqS7(x,'8,88',o.x,o.y,o.r,11*s,T.gh,null);return}
      const H=Math.max(9*s,Math.min(15*s,(o.L*.95)/s7An(t)));cqS7(x,t,o.x,o.y,o.r,H,act?T.act:T.cota,null)});
    if(e.n){const c=cqCentro(e.p),[a,b]=aP(c,V,w,h);x.font=`700 ${14*s}px ui-monospace,"Roboto Mono",monospace`;x.textAlign='center';x.textBaseline='middle';const m=x.measureText(e.n).width+10*s;x.fillStyle=T.fondo;x.fillRect(a-m/2,b-10*s,m,20*s);x.fillStyle=T.cota;x.fillText(e.n,a,b+s)}}}
/* un punto interior cómodo para el nombre */
function cqCentro(P){let m=null,M=-1;const B=Trazos.caja(P);for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[B[0]+(B[2]-B[0])*i/12,B[1]+(B[3]-B[1])*j/12];if(!Trazos.dentro(q,P))continue;
  let d=1/0;P.forEach((a,k)=>d=Math.min(d,Trazos.aSeg(q,a,P[(k+1)%P.length]).d));d-=Trazos.dist(q,[(B[0]+B[2])/2,(B[1]+B[3])/2])*.01;if(d>M){M=d;m=q}}return m||P[0]}
function cqDibujar(){const w=cW(),h=cH(),r=window.devicePixelRatio||1;if(!w||!cqN())return;if(cqC.width!==Math.round(w*r)||cqC.height!==Math.round(h*r)){cqC.width=Math.round(w*r);cqC.height=Math.round(h*r)}
  const x=cqX,T=cqSol?TEMA.sol:TEMA.noche;x.setTransform(r,0,0,r,0,0);x.fillStyle=T.fondo;x.fillRect(0,0,w,h);
  let p=24*cqVista.k;while(p<16)p*=2;while(p>48)p/=2;const [ox,oy]=aP([0,0]);x.fillStyle=T.pto;for(let a=((ox%p)+p)%p;a<w;a+=p)for(let b=((oy%p)+p)%p;b<h;b+=p)x.fillRect(a-1,b-1,2,2);
  cqPinta(x,cqE(),cqVista,w,h,T,1,true);
  if(cqSel&&cqSel.t==='poli'&&cqMover)for(const q of cqSel.p){const [a,b]=aP(q);x.fillStyle=T.fondo;x.strokeStyle=T.sel;x.lineWidth=2.5;x.beginPath();x.rect(a-7,b-7,14,14);x.fill();x.stroke()}
  if(cqTrazo&&cqTrazo.p.length>1){x.strokeStyle=T.act;x.lineWidth=3;x.lineJoin=x.lineCap='round';x.beginPath();cqTrazo.p.forEach((q,i)=>{const [a,b]=aP(q);i?x.lineTo(a,b):x.moveTo(a,b)});x.stroke()}}

/* ---------- visor de arriba, teclas y acciones ---------- */
function cqMsg(t){$('cqSt').textContent=t;clearTimeout(cqMsgT);cqMsgT=setTimeout(cqEstado,2600)}
function cqEstado(){clearTimeout(cqMsgT);const c=cqN();$('cqNm').textContent=c.n;let t='';
  if(cqSel&&cqSel.t==='poli'&&cqSel.esc&&cqSel.z){const r=cqSel.r;t=(r.k>.02?`NO CIERRA ${fmtN(r.k,2)} · `:'A ESCALA · ')+`SUP ${r.f?'':'≈ '}${fmtN(r.s,2)} m²`;}
  else if(cqSel&&cqSel.t==='poli'&&cqSel.esc)t='A ESCALA';
  else if(cqSel&&cqSel.t==='poli'){const k=Trazos.cuentas(cqSel,cqVal);
    if(k&&k.mal)t='REVISAR COTAS: NO CIERRA';else if(k&&k.sup!=null)t=(k.err>.02?`NO CIERRA ${fmtN(k.err,2)} · `:'')+`SUP ${fmtN(k.sup,2)} m² · PER ${fmtN(k.per,2)}`;
    else if(k&&k.per!=null)t=`PER ${fmtN(k.per,2)} m`;else t=cqSel.z?'FALTAN COTAS PARA LA SUPERFICIE':'LÍNEA ABIERTA'}
  else{let n=0,m=0;for(const e of c.els)if(e.t==='poli'&&!e.diag)for(const v of e.c){n++;if(v)m++}t=n?`COTAS ${m} DE ${n}`:'LISTO PARA DIBUJAR'}
  $('cqSt').textContent=t}
function cqPintarTodo(){$('cqAy').hidden=!!cqE().length;$('cq').classList.toggle('sol',cqSol);
  for(const b of $('cqT').children)if(b.dataset.m)b.setAttribute('aria-pressed',b.dataset.m===cqModo);
  const e=cqSel,S=$('cqSel');S.hidden=!e||!!cqAct;
  if(e){const B=[];if(e.t==='poli'){if(e.z)B.push(['semi',e.semi?'Quitar cruz':'Semicubierto']);if(e.z)B.push(['nombre','Nombre']);if(e.p.length>2)B.push(['cerrar',e.z?'Abrir':'Cerrar'])}else if(e.t==='txt')B.push(['nombre','Editar']);
    B.push(['mover','Mover'],['borrar','Borrar']);if(e.t==='poli'&&!e.esc&&!e.diag&&e.c.some(c=>c))B.unshift(['escala','✓ Confirmar medidas']);S.innerHTML=B.map(([a,t])=>`<button data-a="${a}"${a==='borrar'?' class="peligro"':a==='escala'?' class="ok"':''}${a==='mover'?` aria-pressed="${cqMover}"`:''}>${t}</button>`).join('')}
  $('cqK').hidden=!cqAct;$('cqT').hidden=!!cqAct;
  if(cqAct){const v=cqAct.e.c[cqAct.i],s=cqAct.b||(v?cqFmt(v):'');$('cqKv').innerHTML=s7Mas(s)||s7Html('-,--');$('cqKl').textContent=`LADO ${cqAct.i+1} DE ${cqAct.e.c.length}`}
  cqEstado();cqReq()}
/* las sumas (3,20+1,15) se muestran con el signo + entre los números */
const s7Mas=s=>s?s.split('+').map(p=>p?s7Html(p):'').join('<b style="font-size:22px;margin:0 4px">+</b>'):'';

function cqTocarLado(e,i){cqAct={e,i,b:''};cqSel=null;cqMover=false;cqPintarTodo();
  /* si el lado queda tapado o fuera de la pantalla, corre el dibujo */
  requestAnimationFrame(()=>{const w=cW(),h=cH();if(!cqAct||!h)return;const o=cqLugar(e,i,cqVista,w,h,1),m=36,dx=o.x<m?o.x-m:o.x>w-m?o.x-w+m:0,dy=o.y<m?o.y-m:o.y>h-m?o.y-h+m:0;
    if(dx||dy){cqVista.ox+=dx/cqVista.k;cqVista.oy+=dy/cqVista.k;cqReq()}})}
/* guarda lo tipeado; acepta sumas */
function cqConfirmar(){if(!cqAct)return true;const b=cqAct.b;if(!b)return true;const P=b.split('+').filter(x=>x!==''),v=P.map(cqVal);
  if(!v.length||v.some(x=>!isFinite(x))||!(v.reduce((a,c)=>a+c,0)>0)){cqMsg('COTA NO VÁLIDA');cqAct.b='';return false}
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
  if(k==='ok'){if(cqConfirmar())cqSiguiente();else cqPintarTodo();return}
  if(k==='listo'){if(!cqConfirmar()){cqPintarTodo();return}const e=cqAct.e;if(e.esc||cqDuenio(e)){cqAct=null;cqSel=e.esc?e:null;cqPintarTodo()}else cqEscalar(e);return}
  if(k==='sig'){cqConfirmar();const {e,i}=cqAct;cqTocarLado(e,(i+1)%e.c.length);return}
  if(k==='bk'){if(cqAct.b)cqAct.b=cqAct.b.slice(0,-1);else if(cqAct.e.c[cqAct.i]){cqMarca();cqAct.e.c[cqAct.i]='';cqGuardar()}}
  else{const u=cqAct.b.split('+').pop();if(k===','&&u.includes(','))return;if(k==='+'&&!u)return;if(k!=='+'&&(u.length>7||/,\d{3}$/.test(u)))return;cqAct.b+=k===','&&!u?'0,':k}
  cqPintarTodo()};
$('cqT').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.m){cqModo=b.dataset.m;cqSel=null;cqMover=false;cqPintarTodo();cqMsg({dibujar:'DIBUJÁ CON EL DEDO',libre:'TRAZO LIBRE, SIN CORREGIR',texto:'TOCÁ DÓNDE VA EL TEXTO',borrar:'TOCÁ O TACHÁ LO QUE QUIERAS BORRAR'}[cqModo])}
  else if(b.dataset.a==='des')cqDeshacer();else cqEncuadrar()};
$('cqSel').onclick=ev=>{const b=ev.target.closest('button'),e=cqSel;if(!b||!e)return;const a=b.dataset.a;
  if(a==='mover'){cqMover=!cqMover;cqPintarTodo();if(cqMover)cqMsg('ARRASTRÁ LA FIGURA O UNA ESQUINA');return}
  if(a==='nombre'){if(e.t==='txt')cqPedir('Texto',e.s,s=>{cqMarca();if(s)e.s=s;else cqE().splice(cqE().indexOf(e),1),cqSel=null});else cqPedir('Nombre (casa, galpón, galería…)',e.n,s=>{cqMarca();e.n=s});return}
  if(a==='escala'){cqEscalar(e);return}
  cqMarca();if(a==='semi')e.semi=!e.semi;
  else if(a==='cerrar'){e.esc=false;delete e.r;delete e.d;if(e.z){e.z=false;e.semi=false;e.n='';e.c.pop()}else{e.z=true;e.c.push('')}}
  else if(a==='borrar'){cqE().splice(cqE().indexOf(e),1);cqSel=null}
  cqGuardar();cqPintarTodo()};
let cqPedCb=null;
function cqPedir(t,v,cb){$('cqPt').textContent=t;$('cqPi').value=v||'';cqPedCb=cb;$('cqPed').hidden=false;$('cqPi').focus()}
function cqPedFin(ok){const cb=cqPedCb;cqPedCb=null;$('cqPed').hidden=true;$('cqPi').blur();if(ok&&cb){cb($('cqPi').value.trim());cqGuardar();cqPintarTodo()}}
$('cqPok').onclick=()=>cqPedFin(true);$('cqPno').onclick=()=>cqPedFin(false);$('cqPi').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cqPedFin(true)}};

/* ---------- toques y gestos ---------- */
function cqBusca(x,y,tol=22){const E=cqE();let m=tol,r=null;
  for(const e of E){if(e.t==='txt'){const [a,b]=aP([e.x,e.y]);if(x>a-10&&x<a+e.s.length*9.5+10&&Math.abs(y-b)<18)return {e}}
    else if(e.t==='poli')Trazos.lados(e).forEach(([a,b],i)=>{const d=Trazos.aSeg([x,y],aP(a),aP(b)).d,o=cqLugar(e,i,cqVista,cW(),cH(),1),c=Math.hypot(o.x-x,o.y-y)*.9,v=Math.min(d,c);if(v<m){m=v;r={e,i}}})
    else for(let i=1;i<e.p.length;i++){const d=Trazos.aSeg([x,y],aP(e.p[i-1]),aP(e.p[i])).d;if(d<m){m=d;r={e}}}}
  return r}
function cqToque(x,y){
  if(cqAct&&!cqConfirmar()){cqPintarTodo();return}
  const h=cqBusca(x,y,cqModo==='borrar'?26:22);
  if(cqModo==='borrar'){if(h){cqMarca();cqE().splice(cqE().indexOf(h.e),1);cqGuardar()}cqPintarTodo();return}
  if(cqModo==='texto'&&!(h&&h.e.t==='txt')){cqAct=null;const q=aC(x,y);cqPedir('Texto',"",s=>{if(!s)return;cqMarca();cqE().push({t:'txt',x:q[0],y:q[1],s})});cqPintarTodo();return}
  if(h&&h.i!==undefined){cqTocarLado(h.e,h.i);return}
  cqAct=null;const e=h?h.e:Trazos.contiene(aC(x,y),cqE());cqSel=e===cqSel?null:e;cqMover=false;cqPintarTodo()}
function cqSoltar(tr){
  if(cqModo==='libre'){cqMarca();cqE().push({t:'libre',p:Trazos.simp(tr,1.2/cqVista.k).map(q=>q.map(v=>Math.round(v*10)/10))});cqGuardar();cqPintarTodo();return}
  cqMarca();const r=Trazos.interpretar(tr,cqE(),1/cqVista.k);if(r.que==='nada'){cqPila.pop();cqPintarTodo();return}
  cqGuardar();cqSel=null;
  try{if(window.Android&&Android.vibrate&&(r.que==='poli'||r.que==='semi'))Android.vibrate(30)}catch{}
  if(r.que==='semi'){cqPintarTodo();cqMsg('SEMICUBIERTO');return}
  if(r.que==='diagonal'){cqPintarTodo();cqMsg('CRUZALA, O TOCALA Y MEDILA');return}
  if(cqAuto)cqTocarLado(r.e,r.lado);else cqPintarTodo()}
const cqD=new Map();let cqG=null;
cqC.addEventListener('pointerdown',e=>{e.preventDefault();try{cqC.setPointerCapture(e.pointerId)}catch{}const x=e.offsetX,y=e.offsetY;cqD.set(e.pointerId,[x,y]);
  if(cqD.size>1){if(cqG&&cqG.t==='arr'&&cqG.mov)cqGuardar();cqG={t:'zoom'};cqTrazo=null;cqReq();return}
  if(cqSel&&!cqAct&&cqMover){const q=aC(x,y);
    if(cqSel.t==='poli'){const i=cqSel.p.findIndex(v=>{const [a,b]=aP(v);return Math.hypot(a-x,b-y)<22});if(i>=0){cqG={t:'arr',i,u:q,x,y};return}}
    {const S=cqSel,h=cqBusca(x,y,30);if((h&&h.e===S)||(S.t==='poli'&&S.z&&Trazos.dentro(q,S.p))){cqG={t:'arr',u:q,x,y};return}}}
  cqG={t:'tr',x,y,h:Date.now()};if(cqModo==='borrar')cqG.t='bor';else cqTrazo={p:[aC(x,y)]}});
cqC.addEventListener('pointermove',e=>{const o=cqD.get(e.pointerId);if(!o||!cqG)return;const n=[e.offsetX,e.offsetY];
  if(cqG.t==='zoom'&&cqD.size===2){const b=[...cqD].find(p=>p[0]!==e.pointerId)[1],c0=[(o[0]+b[0])/2,(o[1]+b[1])/2],c1=[(n[0]+b[0])/2,(n[1]+b[1])/2],d0=Math.hypot(o[0]-b[0],o[1]-b[1]),d1=Math.hypot(n[0]-b[0],n[1]-b[1]),q=aC(...c0);
    if(d0>2)cqVista.k=Math.max(.05,Math.min(12,cqVista.k*d1/d0));cqVista.ox=q[0]-(c1[0]-cW()/2)/cqVista.k;cqVista.oy=q[1]-(c1[1]-cH()/2)/cqVista.k;cqReq()}
  else if(cqG.t==='tr'&&cqTrazo){for(const c of (e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e])){const q=aC(c.offsetX,c.offsetY),u=cqTrazo.p[cqTrazo.p.length-1];if(Trazos.dist(q,u)*cqVista.k>2)cqTrazo.p.push(q)}
    if(!cqG.mov&&Math.hypot(n[0]-cqG.x,n[1]-cqG.y)>12)cqG.mov=true;cqReq()}
  else if(cqG.t==='bor'){if(Math.hypot(n[0]-cqG.x,n[1]-cqG.y)>10){const h=cqBusca(n[0],n[1],10);if(!cqG.mov){cqG.mov=true;cqG.a=JSON.stringify(cqE())}if(h){if(cqG.a){cqPila.push(cqG.a);cqG.a=null}cqE().splice(cqE().indexOf(h.e),1);cqPintarTodo()}}}
  else if(cqG.t==='arr'){if(!cqG.mov){if(Math.hypot(n[0]-cqG.x,n[1]-cqG.y)<6){cqD.set(e.pointerId,n);return}cqMarca();cqG.mov=true}
    const q=aC(...n),dx=q[0]-cqG.u[0],dy=q[1]-cqG.u[1],S=cqSel;cqG.u=q;if(S.t==='txt'){S.x+=dx;S.y+=dy}else if(cqG.i!==undefined){S.esc=false;delete S.r;delete S.d;S.p[cqG.i]=[S.p[cqG.i][0]+dx,S.p[cqG.i][1]+dy]}else S.p=S.p.map(v=>[v[0]+dx,v[1]+dy]);cqReq()}
  cqD.set(e.pointerId,n)});
const cqFin=e=>{if(!cqD.has(e.pointerId))return;cqD.delete(e.pointerId);const g=cqG,t=cqTrazo;if(g&&g.t==='zoom'){if(!cqD.size)cqG=null;return}
  cqG=null;cqTrazo=null;if(!g||e.type==='pointercancel'){if(g&&g.mov&&g.t!=='tr')cqGuardar();cqReq();return}
  if(g.t==='arr'||(g.t==='bor'&&g.mov)){if(g.mov)cqGuardar();else if(g.t==='arr')cqToque(g.x,g.y);cqPintarTodo();return}
  if(g.t==='bor'||!g.mov||cqModo==='texto'){if(!g.mov)cqToque(g.x,g.y);cqReq();return}
  if(cqAct){if(!cqConfirmar())cqAct.b='';cqAct=null}
  cqSoltar(t.p)};
cqC.addEventListener('pointerup',cqFin);cqC.addEventListener('pointercancel',cqFin);
/* sin esto, Android manda además un clic a la tecla que aparece debajo del dedo */
cqC.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
cqC.addEventListener('wheel',e=>{e.preventDefault();const q=aC(e.offsetX,e.offsetY);cqVista.k=Math.max(.05,Math.min(12,cqVista.k*Math.exp(-e.deltaY*.0015)));cqVista.ox=q[0]-(e.offsetX-cW()/2)/cqVista.k;cqVista.oy=q[1]-(e.offsetY-cH()/2)/cqVista.k;cqReq()},{passive:false});

/* ---------- menú: croquis guardados y exportar ---------- */
function cqMenu(ver=true){const M=$('cqM');M.hidden=!ver;if(!ver)return;
  $('cqL').innerHTML=cqs.map((c,i)=>`<div class="li"><button data-i="${i}" aria-pressed="${i===cqI}">${esc(c.n)}<small>${new Date(c.t).toLocaleDateString('es-AR')} · ${c.els.filter(e=>e.t==='poli'&&!e.diag).length} figuras</small></button><button data-d="${i}" class="peligro" aria-label="Borrar ${esc(c.n)}">✕</button></div>`).join('');
  $('cqAutoB').setAttribute('aria-pressed',cqAuto);$('cqSolB').setAttribute('aria-pressed',cqSol)}
$('cqL').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.i){cqI=+b.dataset.i;cqMenu(false);cqCambiar();return}
  if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Borrar?';return}
  const i=+b.dataset.d;cqs.splice(i,1);if(i<cqI)cqI--;cqI=Math.max(0,Math.min(cqI,cqs.length-1));if(!cqs.length)cqNuevo();else cqCambiar();cqMenu()};
$('cqB').onclick=()=>{if(cqAct){cqConfirmar();cqAct=null;cqPintarTodo()}cqMenu()};
$('cqMx').onclick=()=>cqMenu(false);$('cqM').onclick=e=>{if(e.target===$('cqM'))cqMenu(false)};
$('cqNue').onclick=()=>{cqMenu(false);cqNuevo()};
$('cqAutoB').onclick=()=>{cqAuto=!cqAuto;cfg.set('croquisAuto',cqAuto);cqMenu()};
$('cqSolB').onclick=()=>{cqSol=!cqSol;cfg.set('croquisSol',cqSol);cqMenu();cqPintarTodo()};
$('cqLcd').onclick=()=>cqPedir('Nombre del croquis',cqN().n,s=>{if(s)cqN().n=s});
$('cqCom').onclick=()=>cqExportar('compartir');$('cqGua').onclick=()=>cqExportar('guardar');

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
function cqExportar(modo){const u=cqImagen();cqMenu(false);if(!u){cqMsg('EL CROQUIS ESTÁ VACÍO');return}
  const n=cqN().n.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Croquis',b64=u.split(',')[1];
  try{if(window.Android&&Android.shareB64){modo==='guardar'?Android.saveB64(n+'.png','image/png',b64):Android.shareB64(n+'.png','image/png',b64);return}}catch{cqMsg('NO SE PUDO EXPORTAR');return}
  const a=document.createElement('a');a.href=u;a.download=n+'.png';document.body.appendChild(a);a.click();a.remove()}

function iniciarCroquis(){if(!Array.isArray(cqs)||!cqs.length){cqs=[];cqNuevo()}cqI=Math.max(0,Math.min(cqI,cqs.length-1));
  new ResizeObserver(()=>cqReq()).observe(cqC)}
function abrirCroquis(){cqPintarTodo();requestAnimationFrame(()=>cqEncuadrar())}
