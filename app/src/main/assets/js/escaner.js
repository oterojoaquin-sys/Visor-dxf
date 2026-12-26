/* Herramientas de agrimensura · Otero — Escáner: hojas A4 (con el escáner de Google) o un plano reconstruido con varias fotos.
   La reconstrucción está en lib/planofotos.js y corre en un hilo aparte. */
let esM='',esH=[],esF=[],esW=null,esU=null,esE=null,esIm=null,esR=null,esAg=null,esFil=cfg.get('escFiltro','limpio'),esIdN=0;
const ESP={ini:['Escáner','¿Qué vas a escanear?'],a4:['Hoja A4','Una o varias hojas en un PDF'],pl:['Plano','Varias fotos, un solo plano'],esq:['Plano','Marcá la hoja y su medida'],fin:['Listo','']};
function esVer(p){for(const k of Object.keys(ESP))$('es_'+k).hidden=k!==p;esM=p;$('esTi').textContent=ESP[p][0];$('esSu').textContent=ESP[p][1];$('esAv').textContent='';$('es').scrollTop=0}
function esPantalla(){if(!esM||esM==='ini')esVer('ini')}
const esHoy=()=>new Date().toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');
$('esA4').onclick=()=>{esH=[];esA4()};$('esPl').onclick=()=>{esLimpiar();esVer('pl');esMini()};

/* ---------- hojas A4 ---------- */
function esA4(){if(window.Android&&Android.escanearHojas){esVer(esH.length?'fin':'a4');$('esAv').textContent='Abriendo el escáner…';Android.escanearHojas()}else esSinEscaner()}
/* sin el escáner de Google: una foto y marcar las esquinas */
function esSinEscaner(){esLimpiar();esVer('pl');esMini();esMed=[21,29.7];$('esAv').textContent='El escáner de hojas anda en la app instalada, con los servicios de Google. Igual podés sacar una foto de la hoja acá y marcar las esquinas.'}
const esDim=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok([i.naturalWidth,i.naturalHeight]);i.onerror=no;i.src=u});
window.__hojas=async n=>{$('esAv').textContent='';if(n<0){esSinEscaner();return}if(!n){if(!esH.length)esVer('ini');return}
  try{for(let i=0;i<n;i++){const b=Android.hoja(i),u='data:image/jpeg;base64,'+b,[w,h]=await esDim(u),ap=w>h,mm=ap?[297,210]:[210,297],q=(w/h)/(mm[0]/mm[1]);let caja=null;if(Math.abs(q-1)>.07){const k=Math.min(mm[0]/w,mm[1]/h),a=w*k,c=h*k;caja=[(mm[0]-a)/2,(mm[1]-c)/2,a,c]}esH.push({jpg:bytesDe(b),w,h,mm,caja,u})}
    esR={n:'Escaneo '+esHoy(),que:'a4'};esFin()}catch{esVer('ini');$('esAv').textContent='No se pudieron leer las hojas.'}};

/* ---------- plano: fotos ---------- */
function esLimpiar(){esF=[];esU=esE=esIm=null;esMed=null;if(esW){esW.terminate();esW=null}}
const esMini=()=>{$('esFo').innerHTML=esF.map((f,i)=>`<figure><img src="${f.m}" alt="Foto ${i+1}"><figcaption>${i+1}</figcaption><button data-q="${i}" aria-label="Quitar la foto ${i+1}">✕</button></figure>`).join('');$('esUn').disabled=!esF.length;$('esUn').hidden=!esF.length;$('esUn').textContent=esF.length>1?`Unir las ${esF.length} fotos`:'Seguir con esta foto';$('esCo').hidden=!!esF.length};
async function esSumar(L){for(const f of L){if(esF.length>=40){$('esAv').textContent='Hasta 40 fotos por plano.';break}try{const b=await createImageBitmap(f),k=200/Math.max(b.width,b.height),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
      /* se copia ya: el archivo de la cámara se pisa con la foto siguiente */
      esF.push({id:++esIdN,blob:new Blob([await f.arrayBuffer()],{type:f.type||'image/jpeg'}),m:c.toDataURL('image/jpeg',.7)})}catch{$('esAv').textContent='No se pudo leer '+(f.name||'una foto')+'.'}}esMini()}
$('esCa').onclick=()=>$('esI1').click();$('esGa').onclick=()=>$('esI2').click();for(const i of ['esI1','esI2'])$(i).onchange=e=>{const L=[...e.target.files];$('esAv').textContent=L.length?'Leyendo…':'';esSumar(L).then(()=>{e.target.value='';if($('esAv').textContent==='Leyendo…')$('esAv').textContent=''})};
$('esFo').onclick=e=>{const b=e.target.closest('button');if(b){esF.splice(+b.dataset.q,1);esMini()}};

/* ---------- el hilo que une ---------- */
const esEsp=(t,p)=>{$('esCar').hidden=!t;if(t){$('esCt').textContent=t;$('esCb').style.width=Math.round((p||0)*100)+'%'}};
async function esHilo(){if(esW)return;let u=null;if(window.Android&&Android.asset){const a=Android.asset('lib/opencv.js'),b=Android.asset('lib/planofotos.js');if(!a||!b)throw new Error('falta una parte de la app');esW=new Worker(URL.createObjectURL(new Blob([bytesDe(a),'\n',bytesDe(b)],{type:'text/javascript'})))}
  else{esW=new Worker('lib/planofotos.js');u=new URL('lib/opencv.js',location.href).href}
  await new Promise((ok,no)=>{esW.onerror=e=>no(new Error(e.message||'no arrancó'));esW.onmessage=e=>e.data.t==='listo'?ok():e.data.t==='mal'&&no(new Error(e.data.m));esW.postMessage({t:'init',src:u})})}
async function esPedir(m){await esHilo();return new Promise((ok,no)=>{esW.onmessage=e=>{const d=e.data;if(d.t==='av')esEsp(d.m,d.p);else if(d.t==='mal')no(new Error(d.m));else ok(d)};esW.onerror=e=>no(new Error(e.message||'se cortó'));esW.postMessage(m)})}
const esMal=(e,q)=>{esEsp('');if(esW){esW.terminate();esW=null}$('esAv').textContent=/memor|alloc|abort|oom/i.test(e.message)?'Al celular no le alcanzó la memoria. Cerrá otras apps, o probá con menos fotos.':q};
$('esUn').onclick=async()=>{if(!esF.length)return;esEsp('Preparando…',0);$('esAv').textContent='';try{const r=await esPedir({t:'unir',fotos:esF.map(({id,blob})=>({id,blob}))});esU=r;esE=r.esq.map(p=>p.slice());esIm=new Image();await new Promise((ok,no)=>{esIm.onload=ok;esIm.onerror=no;esIm.src=URL.createObjectURL(r.b)});esEsp('');esVer('esq');
    const s=r.sin.map(i=>i+1);$('esAv').textContent=s.length?(s.length===1?`La foto ${s[0]} no se pudo unir y quedó afuera.`:`Las fotos ${s.join(', ')} no se pudieron unir y quedaron afuera.`)+' Volvé y sacá otra que pise más a las vecinas.':r.hoja?'':'No encontré los bordes de la hoja: marcá las cuatro esquinas.';esMedida(true);requestAnimationFrame(esDib)}
  catch(e){esMal(e,'No se pudieron unir las fotos.')}};

/* ---------- esquinas y medida ---------- */
const esC=$('esC');let esSel=-1,esMed=null;const esK=()=>esIm?Math.min(esC.clientWidth/esIm.naturalWidth,esC.clientHeight/esIm.naturalHeight):1,esO=()=>[(esC.clientWidth-esIm.naturalWidth*esK())/2,(esC.clientHeight-esIm.naturalHeight*esK())/2];
function esDib(){if(!esIm||esM!=='esq')return;const r=window.devicePixelRatio||1,w=esC.clientWidth,h=esC.clientHeight,x=esC.getContext('2d');esC.width=w*r;esC.height=h*r;x.setTransform(r,0,0,r,0,0);x.fillStyle='#020c0d';x.fillRect(0,0,w,h);const k=esK(),[ox,oy]=esO(),P=esE.map(p=>[p[0]*k+ox,p[1]*k+oy]);x.imageSmoothingQuality='high';x.drawImage(esIm,ox,oy,esIm.naturalWidth*k,esIm.naturalHeight*k);
  x.save();x.beginPath();x.rect(0,0,w,h);P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle='rgba(0,0,0,.45)';x.fill('evenodd');x.restore();x.strokeStyle='#19e6d6';x.lineWidth=2.5;x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.stroke();
  P.forEach((p,i)=>{x.beginPath();x.arc(...p,i===esSel?6:13,0,7);x.fillStyle=i===esSel?'#ffd84a':'rgba(25,230,214,.35)';x.fill();x.stroke()});
  /* lupa, del lado contrario al dedo */
  if(esSel>=0){const R=62,p=P[esSel],cx=p[0]<w/2?w-R-8:R+8,cy=R+8,z=Math.max(1.5,3*k)/k,q=esE[esSel];x.save();x.beginPath();x.arc(cx,cy,R,0,7);x.clip();x.fillStyle='#020c0d';x.fillRect(cx-R,cy-R,2*R,2*R);const K=k*z;x.drawImage(esIm,cx-q[0]*K,cy-q[1]*K,esIm.naturalWidth*K,esIm.naturalHeight*K);x.strokeStyle='#19e6d6';x.lineWidth=1.5;x.beginPath();esE.forEach((e,i)=>{const a=[cx+(e[0]-q[0])*K,cy+(e[1]-q[1])*K];i?x.lineTo(...a):x.moveTo(...a)});x.closePath();x.stroke();x.restore();x.strokeStyle='#ffd84a';x.lineWidth=2.5;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke()}}
let esAr=null;esC.addEventListener('pointerdown',e=>{if(!esE)return;const k=esK(),[ox,oy]=esO();let m=48;esSel=-1;esE.forEach((p,i)=>{const d=Math.hypot(p[0]*k+ox-e.offsetX,p[1]*k+oy-e.offsetY);if(d<m){m=d;esSel=i}});if(esSel<0)return;e.preventDefault();try{esC.setPointerCapture(e.pointerId)}catch{}esAr=[esE[esSel][0]-(e.offsetX-ox)/k,esE[esSel][1]-(e.offsetY-oy)/k];esDib()});
esC.addEventListener('pointermove',e=>{if(esSel<0)return;const k=esK(),[ox,oy]=esO();esE[esSel]=[Math.max(-20,Math.min(esIm.naturalWidth+20,(e.offsetX-ox)/k+esAr[0])),Math.max(-20,Math.min(esIm.naturalHeight+20,(e.offsetY-oy)/k+esAr[1]))];esDib()});
const esSolt=()=>{if(esSel<0)return;esSel=-1;esDib();esMedida(false)};esC.addEventListener('pointerup',esSolt);esC.addEventListener('pointercancel',esSolt);new ResizeObserver(()=>esDib()).observe(esC);
/* formatos: los normales y los de los planos de mensura de la Provincia (módulos de 16 × 18 más el margen), en cm: alto × ancho */
const ESFOR=[['A4',21,29.7],['A3',29.7,42],['A2',42,59.4],['A1',59.4,84.1],['A0',84.1,118.9],...[[32,40],[32,58],[32,76],[32,94],[32,112],[48,58],[48,76],[48,94],[48,112],[64,76],[64,94],[64,112],[80,94],[80,112],[96,112]].map(([a,b])=>[a+' × '+b,a,b])];
/* proporción de la hoja marcada: la vista previa ya está de frente, así que se puede medir */
const esProp=()=>{const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),E=esE;return (d(E[0],E[1])+d(E[2],E[3]))/(d(E[1],E[2])+d(E[3],E[0]))};
function esMedida(ini){const q=esProp(),hz=q>=1,p=hz?q:1/q,L=ESFOR.map(f=>[f,Math.abs(f[2]/f[1]/p-1)]).filter(x=>x[1]<.05).sort((a,b)=>a[1]-b[1]);
  if(ini){const m=esMed&&Math.abs(esMed[1]/esMed[0]/p-1)<.08?[0,...esMed]:L.length&&(L.length===1||L[0][0][0][0]!=='A')&&L[0][1]<.02?L[0][0]:null;if(m){$('esAn').value=fmtN(hz?m[2]:m[1],1);$('esAl').value=fmtN(hz?m[1]:m[2],1)}else $('esAn').value=$('esAl').value=''}
  const an=numAR($('esAn').value),al=numAR($('esAl').value);$('esFor').innerHTML=L.slice(0,7).map(([f])=>{const a=hz?f[2]:f[1],b=hz?f[1]:f[2];return `<button data-a="${a}" data-b="${b}" aria-pressed="${Math.abs(a-an)<.06&&Math.abs(b-al)<.06}">${f[0]}</button>`}).join('');
  const D=esU&&esU.n>2,t=an>0&&al>0?Math.abs(an/al/q-1):0;$('esFn').textContent=t>.025&&D?`Ojo: por la forma, la hoja no parece de ${fmtN(an,1)} × ${fmtN(al,1)} cm. Con ese ancho, el alto daría ${fmtN(an/q,1)} cm.`:!(an>0&&al>0)?'Poné la medida real de la hoja: el PDF sale a escala.':'El PDF sale en tamaño real, a escala.';
  for(const b of $('esFi').children)b.setAttribute('aria-pressed',b.dataset.f===esFil)}
for(const i of ['esAn','esAl'])$(i).oninput=()=>esMedida(false);
$('esFor').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('esAn').value=fmtN(+b.dataset.a,1);$('esAl').value=fmtN(+b.dataset.b,1);esMedida(false)};
$('esFi').onclick=e=>{const b=e.target.closest('button');if(b){esFil=b.dataset.f;cfg.set('escFiltro',esFil);esMedida(false)}};
$('esGi').onclick=()=>{esE=[...esE.slice(3),...esE.slice(0,3)];const a=$('esAn').value;$('esAn').value=$('esAl').value;$('esAl').value=a;esG=(esG+1)%4;esMedida(false);esDib();$('esGi').textContent='Girar 90°'+(esG?` · ${esG*90}°`:'')};let esG=0;
$('esMk').onclick=async()=>{const an=numAR($('esAn').value),al=numAR($('esAl').value);if(!(an>=5&&al>=5&&an<=300&&al<=300)){$('esFn').textContent='Falta la medida de la hoja, en centímetros.';$('esAn').focus();return}
  esEsp('Dibujando el plano…',0);try{const r=await esPedir({t:'armar',esq:esE,mm:[an*10,al*10],fil:esFil,tope:3e7}),j=new Uint8Array(await r.b.arrayBuffer());esEsp('');const u=URL.createObjectURL(r.b);esH=[{jpg:j,w:r.w,h:r.h,mm:r.mm,u}];esMed=[Math.min(an,al),Math.max(an,al)];esR={n:'Plano '+esHoy(),que:'pl',tx:`${fmtN(an,1)} × ${fmtN(al,1)} cm · ${r.dpi} ppp`+(r.err!=null?` · unión con ${fmtN(Math.max(.01,r.err),2)} mm de error medio`:'')};esFin()}catch(e){esMal(e,'No se pudo dibujar el plano.')}};

/* ---------- resultado ---------- */
function esFin(){esVer('fin');$('esSu').textContent=esR.que==='a4'?`${esH.length} hoja${esH.length===1?'':'s'} A4`:'Plano reconstruido';$('esNo').value=esR.n;$('esTx').textContent=esR.tx||'';$('esMa').hidden=esR.que!=='a4';$('esVo').hidden=esR.que==='a4';$('esPC').hidden=!pcCfg;
  $('esHo').className=esR.que==='a4'?'hojas':'hojas una';$('esHo').innerHTML=esH.map((h,i)=>`<figure><img src="${h.u}" alt="Hoja ${i+1}">${esR.que==='a4'?`<figcaption>${i+1}</figcaption><button data-q="${i}" aria-label="Quitar la hoja ${i+1}">✕</button>`:''}</figure>`).join('')}
$('esHo').onclick=e=>{const b=e.target.closest('button');if(!b)return;esH.splice(+b.dataset.q,1);if(esH.length)esFin();else esVer('ini')};$('esMa').onclick=()=>esA4();$('esVo').onclick=()=>{esVer('esq');esMedida(false);requestAnimationFrame(esDib)};
const esNom=()=>(($('esNo').value.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||esR.n).replace(/\.pdf$/i,''))+'.pdf',esPdf=()=>PDF.armar(esH,esNom().replace(/\.pdf$/,''));
function esSacar(m){const n=esNom(),b=esPdf();$('esAv').textContent='';if(m==='pc'){const t=b64De(b);pcElegir({t:'Guardar '+n,tipo:'carpeta',ok:'Guardar acá',r:cfg.get('pcRuta',''),vuelve:'es'},async r=>{$('esAv').textContent='Guardando en la PC…';try{await pcGuardar(r,n,t);$('esAv').textContent='Guardado en la PC.'}catch(e){$('esAv').textContent=e.cod===400?'Para guardar PDF hace falta el Puente PC 1.1.':e.message}});return}
  if(window.Android&&Android.shareB64){const t=b64De(b);if(m==='ver'){Android.pdfPoner(n,t);pdAbrirActual('es')}else if(m==='guardar')Android.saveB64(n,'application/pdf',t);else Android.shareB64(n,'application/pdf',t);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:'application/pdf'}));if(m==='ver'){a.target='_blank'}else a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
$('esVe').onclick=()=>esSacar('ver');$('esCm').onclick=()=>esSacar('compartir');$('esGu').onclick=()=>esSacar('guardar');$('esPC').onclick=()=>esSacar('pc');
$('esAt').onclick=()=>window.__atras();
/* Atrás: un paso por vez. Al salir de un trabajo sin guardar pide un segundo toque */
let esSa=0;function esAtras(){if(!$('esCar').hidden){if(Date.now()-esSa<2500){esEsp('');if(esW){esW.terminate();esW=null}return}esSa=Date.now();$('esCt').textContent='Tocá atrás otra vez para cancelar';return}
  if(esM==='esq'){esVer('pl');esMini();return}if(esM==='fin'&&esR&&esR.que==='pl'){$('esVo').onclick();return}
  if((esM==='pl'&&esF.length)||(esM==='fin'&&esH.length)){if(Date.now()-esSa>2500){esSa=Date.now();$('esAv').textContent='Tocá atrás otra vez para descartar el escaneo.';return}}
  if(esM&&esM!=='ini'){esLimpiar();esH=[];esVer('ini');return}irA('inicio')}
