/* Visor DXF · Capas, abrir archivos y botones */
/* ---------- capas ---------- */
function layList(){if(!D)return;const ls=[...D.layers.values()].filter(l=>l.n).sort((a,b)=>a.name.localeCompare(b.name));
  $('ll').innerHTML=ls.map((l,i)=>`<label><input type="checkbox" data-i="${i}" ${l.on?'checked':''}><i style="background:${l.color==='FG'?(dark?'#fff':'#000'):esc(l.color)}"></i><span>${esc(l.name)}</span><small>${l.n}</small></label>`).join('');
  $('ll').onchange=e=>{const l=ls[+e.target.dataset.i];if(l){l.on=e.target.checked;req()}};
  $('lAll').onclick=()=>{ls.forEach(l=>l.on=true);layList();req()};$('lNone').onclick=()=>{ls.forEach(l=>l.on=false);layList();req()}}

/* ---------- abrir archivo ---------- */
const msg=(t)=>{const m=$('msg');m.textContent=t||'';m.style.display=t?'block':'none'};
function load(txt,name){try{D=parse(txt);mpts=[];mark=null;sel=null;selV=null;selRows=[];$('fn').textContent=name;
  if(!D.prims.length&&!D.texts.length){msg('El archivo no tiene entidades visibles en el espacio modelo.')}else msg('');
  layList();fit();out.textContent=`${D.prims.length+D.texts.length} entidades · ${[...D.layers.values()].filter(l=>l.n).length} capas${D.unit?' · unidades: '+D.unit:''}`}
  catch(err){msg('No se pudo leer el archivo: '+err.message)}}
$('bOpen').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';msg('Leyendo '+f.name+'…');openBuf(await f.arrayBuffer(),f.name)};
function openBuf(buf,name){const f={name};const h=new TextDecoder('latin1').decode(new Uint8Array(buf,0,Math.min(32,buf.byteLength)));
  if(/^AC10\d\d/.test(h)){msg('Este archivo es DWG ('+h.slice(0,6)+'). El visor abre DXF: guardalo como DXF desde tu programa CAD (Guardar como → DXF) o convertilo gratis con ODA File Converter en la PC.');return}
  if(h.startsWith('AutoCAD Binary DXF')){msg('Es un DXF binario. Volvé a exportarlo como DXF de texto (ASCII).');return}
  let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{txt=new TextDecoder('windows-1252').decode(buf)}
  setTimeout(()=>load(txt,f.name),30)}
/* archivo recibido desde la app Android ("Abrir con") */
window.__check=()=>{try{const A=window.Android;if(!A||!A.hasPending())return;const n=A.pendingName();msg('Leyendo '+n+'…');
  const b=atob(A.pendingData()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);openBuf(u.buffer,n)}catch(err){msg('No se pudo abrir: '+err.message)}};

/* ---------- botones ---------- */
$('bFit').onclick=fit;
$('bLay').onclick=()=>{$('gp').classList.remove('open');$('ap').classList.remove('open');$('lay').classList.toggle('open')};$('lClose').onclick=()=>$('lay').classList.remove('open');
$('bMeas').onclick=()=>{measure=!measure;$('bMeas').setAttribute('aria-pressed',measure);mark=null;sel=null;selV=null;selRows=[];updGL();if(measure)showMeas();else{mpts=[];out.textContent='Tocá una línea, punto o texto para ver sus coordenadas.'}req()};
$('bClr').onclick=()=>{mpts=[];mark=null;if(measure)showMeas();req()};
$('bBg').onclick=()=>{dark=!dark;$('bBg').textContent=dark?'Fondo claro':'Fondo oscuro';layList();req()};
new ResizeObserver(()=>{const f=!cv.width;resize();if(f)fit()}).observe(cv);
