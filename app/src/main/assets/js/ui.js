/* Visor DXF · Otero — Interfaz: barra inferior, paneles, capas, abrir archivos, fondo, tema */
/* ---------- paneles (hojas) ---------- */
function cerrarHojas(){document.querySelectorAll('.hoja.open').forEach(h=>h.classList.remove('open'));document.querySelectorAll('#tabs button[data-h]').forEach(b=>b.classList.remove('on'))}
function abrirHoja(id){const h=$(id),ya=h.classList.contains('open');cerrarHojas();if(ya&&id!=='h-arba')return;h.classList.add('open');
  const b=document.querySelector(`#tabs button[data-h="${id}"]`);if(b)b.classList.add('on');
  if(id==='h-ptos')listarPtos();if(id==='h-trab'&&cfg.get('notionTok','')&&Date.now()-trabT>10*60*1000)trabActualizar()}
document.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=cerrarHojas);
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b||!b.dataset.h)return;abrirHoja(b.dataset.h)};

/* ---------- capas ---------- */
function layList(){if(!D)return;const ls=[...D.layers.values()].filter(l=>l.n).sort((a,b)=>a.name.localeCompare(b.name));
  $('ll').innerHTML=ls.map((l,i)=>`<label><input type="checkbox" data-i="${i}" ${l.on?'checked':''}><i style="background:${l.color==='FG'?(dark?'#fff':'#000'):esc(l.color)}"></i><span>${esc(l.name)}</span><small>${l.n}</small></label>`).join('');
  $('ll').onchange=e=>{const l=ls[+e.target.dataset.i];if(l){l.on=e.target.checked;req()}};
  $('lAll').onclick=()=>{ls.forEach(l=>l.on=true);layList();req()};$('lNone').onclick=()=>{ls.forEach(l=>l.on=false);layList();req()}}

/* ---------- abrir archivo ---------- */
const msg=(t)=>{const m=$('msg');m.textContent=t||'';m.style.display=t?'block':'none'};
function load(txt,name){try{D=parse(txt);mpts=[];mark=null;sel=null;selV=null;selRows=[];$('fn').textContent=name;
  if(!D.prims.length&&!D.texts.length){msg('El archivo no tiene entidades visibles en el espacio modelo.')}else msg('');
  layList();fit();actualizarNav();out.textContent=`${D.prims.length+D.texts.length} entidades · ${[...D.layers.values()].filter(l=>l.n).length} capas${D.unit?' · unidades: '+D.unit:''}`}
  catch(err){msg('No se pudo leer el archivo: '+err.message)}}
$('bOpen').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';msg('Leyendo '+f.name+'…');openBuf(await f.arrayBuffer(),f.name)};
function openBuf(buf,name){const h=new TextDecoder('latin1').decode(new Uint8Array(buf,0,Math.min(32,buf.byteLength)));
  if(/^AC10\d\d/.test(h)){msg('Este archivo es DWG ('+h.slice(0,6)+'). El visor abre DXF: guardalo como DXF desde tu programa CAD (Guardar como → DXF) o convertilo gratis con ODA File Converter en la PC.');return}
  if(h.startsWith('AutoCAD Binary DXF')){msg('Es un DXF binario. Volvé a exportarlo como DXF de texto (ASCII).');return}
  let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{txt=new TextDecoder('windows-1252').decode(buf)}
  setTimeout(()=>load(txt,name),30)}
/* archivo recibido desde la app Android ("Abrir con") */
window.__check=()=>{try{const A=window.Android;if(!A||!A.hasPending())return;const n=A.pendingName();msg('Leyendo '+n+'…');
  const b=atob(A.pendingData()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);openBuf(u.buffer,n)}catch(err){msg('No se pudo abrir: '+err.message)}};

/* ---------- medir ---------- */
$('bMeas').onclick=()=>{measure=!measure;$('bMeas').setAttribute('aria-pressed',measure);cerrarHojas();mark=null;sel=null;selRows=[];
  if(measure)showMeas();else{mpts=[];out.textContent='Tocá una línea, punto o texto para ver sus coordenadas.'}req()};

/* ---------- Más: fondo, Google Earth, ir a coordenadas, tema ---------- */
function iniciarMas(){const fs=$('fondoSel'),pint=()=>{for(const b of fs.children)b.setAttribute('aria-pressed',b.dataset.b===fondo)};pint();
  fs.onclick=e=>{const b=e.target.closest('button');if(!b)return;fondo=b.dataset.b;cfg.set('fondo',fondo);pint();req();
    if(fondo&&D&&isFinite(D.bb[0])){const g=sysNow().inv((D.bb[0]+D.bb[2])/2,(D.bb[1]+D.bb[3])/2);if(!(g[0]<-20&&g[0]>-56&&g[1]<-52&&g[1]>-75))toast('El plano no cae en Argentina con el sistema elegido: revisá Posición → Sistema.',4500)}};
  $('fondoOp').value=fondoOp;$('fondoOp').oninput=e=>{fondoOp=+e.target.value;cfg.set('fondoOp',fondoOp);req()};
  $('kAbrir').onclick=()=>exportarPlano('abrir');$('kComp').onclick=()=>exportarPlano('compartir');
  $('cIr').onclick=()=>{const X=numAR($('cX').value),Y=numAR($('cY').value);if(!isFinite(X)||!isFinite(Y)){toast('Escribí X e Y.');return}
    sel=null;selRows=[];selV=[X,Y,'Coordenada'];view.ox=X;view.oy=Y;cerrarHojas();actualizarNav();req();out.innerHTML=`Destino: X ${fmt(X)} · Y ${fmt(Y)}`};
  $('bArba').onclick=()=>abrirHoja('h-arba');
  const tema=()=>{$('bTema').textContent=dark?'Fondo claro':'Fondo oscuro';document.documentElement.dataset.theme=dark?'dark':'light'};
  dark=cfg.get('oscuro',true);tema();$('bTema').onclick=()=>{dark=!dark;cfg.set('oscuro',dark);tema();layList();req()};
  $('version').textContent=`Visor DXF ${VERSION} · desarrollado por Joaquín M. Otero, Ingeniero Agrimensor. Sin publicidad.`}

$('fAjustar').onclick=fit;
new ResizeObserver(()=>{const f=!cv.width;resize();if(f)fit()}).observe(cv);
