/* Herramientas de agrimensura · Otero — Brújula y GPS: coordenadas, rumbo del celular y rumbo entre dos puntos.
   La brújula sale de los sensores del celular (norte magnético); con la posición se corrige al norte verdadero o al de la cuadrícula. */
let brM=null,brFijo=null,brAct=false,brMia=false,brRef=cfg.get('brRef','v'),brFmt=cfg.get('brFmt','gms'),brD=null,brA=null,brB=null,brPed=false;
const g360=a=>((a%360)+360)%360,CARD=['N','NE','E','SE','S','SO','O','NO'];
/* rumbo por cuadrante: N 35° E */
function rumboTx(az,f){az=g360(az);const c=az<=90?['N','E',az]:az<=180?['S','E',180-az]:az<=270?['S','O',az-180]:['N','O',360-az];return `${c[0]} ${f(c[2])} ${c[1]}`}
/* declinación magnética e intensidad esperada del campo, donde está el celular */
function brDecl(){const p=pos&&pos.q!==0?pos:cfg.get('brUlt',null);if(!p)return null;if(brD&&Math.abs(brD.la-p.la)<.05&&Math.abs(brD.lo-p.lo)<.05)return brD;try{const j=JSON.parse(Android.declinacion(p.la,p.lo,p.hc||p.h||0));brD={la:p.la,lo:p.lo,d:j.d,f:j.f};cfg.set('brUlt',{la:p.la,lo:p.lo})}catch{}return brD}
/* cuánto gira la cuadrícula respecto del norte verdadero en ese lugar */
function brConv(p){const S=sysNow(),a=S.f(p.la,p.lo),b=S.f(p.la+1e-4,p.lo);return Math.atan2(b[0]-a[0],b[1]-a[1])/DEG}
const REF={v:'norte verdadero',m:'norte magnético',c:'norte de cuadrícula'};
/* rumbo según el norte elegido; si falta la posición, queda el magnético y lo dice */
function brRumbo(m){if(!m)return null;const d=brDecl();if(brRef==='m'||!d)return {a:g360(m.a),r:'m'};const v=m.a+d.d;return brRef==='c'?{a:g360(v+brConv(d)),r:'c'}:{a:g360(v),r:'v'}}
/* a: rumbo magnético; p, r: inclinación; e: error estimado en grados (-1 si no lo informa); c: calibración 0 a 3; b: campo en µT */
window.__bruj=(a,p,r,e,c,b)=>{const k=.3;if(brM){const d=((a-brM.a+540)%360)-180;a=brM.a+d*k;p=brM.p+(p-brM.p)*k;r=brM.r+(r-brM.r)*k}brM={a:g360(a),p,r,e,c,b,t:Date.now()};if(!brPed){brPed=true;requestAnimationFrame(()=>{brPed=false;if(pantalla==='br')brDib()})}};
window.__brujNo=()=>{$('brAv').textContent='Este celular no tiene brújula. Las coordenadas y el rumbo entre dos puntos funcionan igual.'};
const brWeb=e=>{if(e.alpha!=null&&(e.absolute||e.type==='deviceorientationabsolute'))__bruj(360-e.alpha,-(e.beta||0),e.gamma||0,-1,3,0)};
function brPrender(on){if(on===brAct)return;brAct=on;try{if(window.Android&&Android.brujula){Android.brujula(on);return}}catch{}if(on)addEventListener('deviceorientationabsolute',brWeb);else removeEventListener('deviceorientationabsolute',brWeb)}
function brPantalla(){$('brAv').textContent='';if(!posOn){brMia=true;posActivar(true)}brPrender(true);brOps();brDib();brCoord();brPar()}
/* al salir, apaga lo que prendió */
function brSalir(){brPrender(false);brM=null;brFijo=null;if(brMia){brMia=false;if(posOn)posActivar(false)}}
function brOps(){for(const b of $('brRe').children)b.setAttribute('aria-pressed',b.dataset.r===brRef);for(const b of $('brFo').children)b.setAttribute('aria-pressed',b.dataset.f===brFmt);$('brFi').setAttribute('aria-pressed',!!brFijo);$('brFi').textContent=brFijo?'Soltar la lectura':'Fijar la lectura'}
function brDib(){const c=$('brC'),w=c.clientWidth,h=c.clientHeight,r=window.devicePixelRatio||1;if(!w)return;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,w,h);
  const m=brFijo||brM,R=brRumbo(m),cx=w/2,cy=h/2+5,ra=Math.min(w,h-12)/2-4,az=R?R.a:0;
  x.save();x.translate(cx,cy);x.rotate(-az*DEG);x.textAlign='center';x.textBaseline='middle';
  for(let a=0;a<360;a+=5){const g=a%90===0?18:a%10===0?12:7;x.save();x.rotate(a*DEG);x.strokeStyle=a%90===0?COL.tq:a%10===0?COL.tq2:COL.tq3;x.lineWidth=a%90===0?3:1.5;x.beginPath();x.moveTo(0,-ra);x.lineTo(0,-ra+g);x.stroke();
    if(a%30===0){x.translate(0,-ra+32);x.rotate((az-a)*DEG);const n={0:'N',90:'E',180:'S',270:'O'}[a];x.fillStyle=a===0?COL.coral:n?COL.tq:COL.cel;x.font=n?'700 21px "Roboto Mono",monospace':'500 12px "Roboto Mono",monospace';x.fillText(n||String(a),0,0)}x.restore()}
  x.restore();
  /* índice fijo arriba: hacia dónde apunta el celular */
  x.fillStyle=COL.act;x.beginPath();x.moveTo(cx,cy-ra+3);x.lineTo(cx-8,cy-ra-10);x.lineTo(cx+8,cy-ra-10);x.closePath();x.fill();
  /* nivel de burbuja en el centro */
  const rb=ra*.4;x.strokeStyle=COL.tq3;x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,rb,0,7);x.stroke();x.beginPath();x.arc(cx,cy,14,0,7);x.stroke();
  if(m){const pl=Math.abs(m.p)<50&&Math.abs(m.r)<50,i=Math.hypot(m.p,m.r),ok=i<3;if(pl){const k=Math.min(rb-11,i/20*(rb-11))/(i||1);x.fillStyle=ok?COL.tq:COL.cel;x.beginPath();x.arc(cx+m.r*-k,cy+m.p*k,10,0,7);x.fill()}}
  $('brGr').innerHTML=R?s7Html(String(Math.round(R.a)%360).padStart(3,'0'))+'<b>°</b>':'---';$('brCa').textContent=R?CARD[Math.round(R.a/45)%8]+' · '+rumboTx(R.a,v=>Math.round(v)+'°'):'Esperando la brújula…';
  const d=brD;$('brNo').textContent=!R?'':(R.r!==brRef?'Es el norte magnético: falta la posición para corregirlo.':'Respecto del '+REF[R.r]+(d&&R.r!=='m'?` · declinación ${fmtN(Math.abs(d.d),1)}° ${d.d<0?'O':'E'}`:''))+(brFijo?' · FIJADA':'');
  let av='';if(m&&m.b>0&&d&&d.f>0&&Math.abs(m.b-d.f)>12)av='Hay metal o imanes cerca: la lectura no es confiable.';else if(m&&m.c<2)av='Falta calibrar: mové el celular en el aire haciendo un ocho.';if(m||av)$('brAv').textContent=av}
/* ---------- coordenadas ---------- */
const brDec=v=>v.toFixed(7).replace('.',',');
function brLL(p){return brFmt==='gms'?[gms(p.la,'N','S'),gms(p.lo,'E','O')]:[brDec(p.la)+'°',brDec(p.lo)+'°']}
const brOk=()=>pos&&pos.q!==0;
function brCoord(){const ok=brOk();for(const i of ['brCo','brSh','brGp','brMp'])$(i).disabled=!ok;$('brCel').hidden=fuente==='cel';if(!ok){$('brLa').textContent=$('brLo').textContent='---';$('brXY').textContent='';$('brQ').textContent=rec.m||(fuente==='cel'?'Buscando señal del GPS…':'Esperando al receptor…');brPar();return}
  const [a,b]=brLL(pos),[E,N]=sysNow().f(pos.la,pos.lo);$('brLa').textContent=a;$('brLo').textContent=b;$('brXY').innerHTML=`X ${fmt(E)} · Y ${fmt(N)}<br>${esc(sysNow().n)}`;const h=pos.h!=null?pos.h:pos.hc;
  $('brQ').textContent=[calidad(pos.q)[0],pos.acc!=null?'±'+fmtN(pos.acc,pos.acc<1?3:0)+' m':'',pos.sat!=null?pos.sat+' sat':'',h!=null?(pos.h!=null?'Z ':'altura aprox. ')+fmtN(h,pos.h!=null?3:0)+' m':''].filter(Boolean).join(' · ');brPar()}
const brTxt=()=>{const p=pos,[E,N]=sysNow().f(p.la,p.lo);return `Lat ${gms(p.la,'N','S')}\nLong ${gms(p.lo,'E','O')}\n${p.la.toFixed(7)}, ${p.lo.toFixed(7)}\nX ${fmt(E)} · Y ${fmt(N)} (${sysNow().n})${p.acc!=null?`\nPrecisión ±${fmtN(p.acc,p.acc<1?3:0)} m (${calidad(p.q)[0]})`:''}`};
$('brCo').onclick=e=>copiar(brTxt(),e.target);
$('brSh').onclick=()=>{const t=brTxt()+`\nhttps://maps.google.com/?q=${pos.la.toFixed(7)},${pos.lo.toFixed(7)}`;try{if(window.Android&&Android.compartirTexto){Android.compartirTexto(t);return}}catch{}if(navigator.share)navigator.share({text:t}).catch(()=>{});else copiar(t)};
$('brGp').onclick=()=>{if(!brOk())return;registrar([pos]);const p=ptos[ptos.length-1];if(p.q===4||p.q===-1)toast(`Guardado ${p.n} en Puntos medidos`)};
$('brMp').onclick=()=>{const q=`${pos.la.toFixed(7)},${pos.lo.toFixed(7)}`;try{if(window.Android&&Android.openUrl){Android.openUrl(`geo:${q}?q=${q}`);return}}catch{}window.open('https://maps.google.com/?q='+q)};
$('brCel').onclick=()=>{posActivar(false);fuente='cel';cfg.set('fuente',fuente);posActivar(true);brCoord()};

/* ---------- rumbo entre dos puntos ---------- */
/* distancia y azimut sobre el elipsoide WGS84 (Vincenty) */
function geod(la1,lo1,la2,lo2){const a=6378137,f=1/298.257223563,b=a*(1-f),L=(lo2-lo1)*DEG,U1=Math.atan((1-f)*Math.tan(la1*DEG)),U2=Math.atan((1-f)*Math.tan(la2*DEG)),s1=Math.sin(U1),c1=Math.cos(U1),s2=Math.sin(U2),c2=Math.cos(U2);let l=L,q;for(let i=0;i<100;i++){const sl=Math.sin(l),cl=Math.cos(l),ss=Math.hypot(c2*sl,c1*s2-s1*c2*cl);if(!ss)return {d:0,az:0};const cs=s1*s2+c1*c2*cl,sg=Math.atan2(ss,cs),sa=c1*c2*sl/ss,ca=1-sa*sa,cm=ca?cs-2*s1*s2/ca:0,C=f/16*ca*(4+f*(4-3*ca)),l0=l;l=L+(1-C)*f*sa*(sg+C*ss*(cm+C*cs*(-1+2*cm*cm)));q={sl,cl,ss,cs,sg,ca,cm};if(Math.abs(l-l0)<1e-13)break}
  const u=q.ca*(a*a-b*b)/(b*b),A=1+u/16384*(4096+u*(-768+u*(320-175*u))),B=u/1024*(256+u*(-128+u*(74-47*u))),ds=B*q.ss*(q.cm+B/4*(q.cs*(-1+2*q.cm*q.cm)-B/6*q.cm*(-3+4*q.ss*q.ss)*(-3+4*q.cm*q.cm)));return {d:b*A*(q.sg-ds),az:g360(Math.atan2(c2*q.sl,c1*s2-s1*c2*q.cl)/DEG)}}
function brOpc(id,v){const e=$(id);e.innerHTML=`<option value="">Elegir…</option>${v&&v.ac?`<option value="ac" selected>Marcado ${esc(v.n)}</option>`:''}${ptos.map((p,i)=>`<option value="${i}"${v&&!v.ac&&v.n===p.n?' selected':''}>${esc(p.n)}${p.c?' · '+esc(p.c):''}</option>`).join('')}`}
let brUltP='';function brPar(){const k=ptos.length+'|'+(brA&&brA.t)+'|'+(brB&&brB.t);if(k!==brUltP){brUltP=k;brOpc('brSA',brA);brOpc('brSB',brB)}$('brMA').disabled=$('brMB').disabled=!brOk();const o=$('brRz');if(!brA||!brB){o.textContent='Marcá dos lugares con el GPS, o elegí dos puntos medidos.';return}
  const g=geod(brA.la,brA.lo,brB.la,brB.lo);if(g.d<.001){o.textContent='Los dos puntos son el mismo.';return}const S=sysNow(),a=S.f(brA.la,brA.lo),b=S.f(brB.la,brB.lo),ac=g360(Math.atan2(b[0]-a[0],b[1]-a[1])/DEG),dc=Math.hypot(b[0]-a[0],b[1]-a[1]),er=brA.acc!=null&&brB.acc!=null?Math.hypot(brA.acc,brB.acc):null,ea=er!=null?Math.atan2(er,g.d)/DEG:null;
  o.innerHTML=`<b>${fmtN(g.d,3)} m</b>Azimut verdadero ${dms(g.az)}<br>Rumbo ${rumboTx(g.az,v=>dms(v))}<br>Azimut de cuadrícula ${dms(ac)}<br>Distancia de cuadrícula ${fmtN(dc,3)} m${ea!=null?`<small>Por la precisión de los puntos: ±${fmtN(er,er<1?3:1)} m y ±${ea>=1?fmtN(ea,0)+'°':ea*60>=1?fmtN(ea*60,0)+"'":fmtN(ea*3600,0)+'"'}</small>`:''}`}
const brTom=q=>{if(!brOk())return null;return {la:pos.la,lo:pos.lo,acc:pos.acc,n:q,ac:true,t:Date.now()}};
$('brMA').onclick=()=>{brA=brTom('A');brPar()};$('brMB').onclick=()=>{brB=brTom('B');brPar()};
const brEl=v=>{if(v===''||v==='ac')return null;const p=ptos[+v];return p?{la:p.la,lo:p.lo,acc:p.acc,n:p.n,t:p.t+p.n}:null};
$('brSA').onchange=e=>{if(e.target.value!=='ac'){brA=brEl(e.target.value);brPar()}};$('brSB').onchange=e=>{if(e.target.value!=='ac'){brB=brEl(e.target.value);brPar()}};
$('brRe').onclick=e=>{const b=e.target.closest('button');if(!b)return;brRef=b.dataset.r;cfg.set('brRef',brRef);brOps();brDib()};
$('brFo').onclick=e=>{const b=e.target.closest('button');if(!b)return;brFmt=b.dataset.f;cfg.set('brFmt',brFmt);brOps();brCoord()};
$('brFi').onclick=()=>{brFijo=brFijo?null:brM?{...brM}:null;brOps();brDib()};
$('brAt').onclick=()=>window.__atras();new ResizeObserver(()=>{if(pantalla==='br')brDib()}).observe($('brC'));
