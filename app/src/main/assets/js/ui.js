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
function load(txt,name){try{D=parse(txt);mpts=[];mark=null;sel=null;selV=null;selRows=[];$('fn').textContent=name;msg('');
  leerFotos();if(!D.prims.length&&!D.texts.length&&!D.fotos.length){if(D.layouts.length){D=D.layouts[0];toast('El espacio modelo está vacío: se muestra el layout '+D.name,4000)}else msg('El archivo no tiene entidades visibles.')}
  espTabs();avisoFotos();
  layList();fit();actualizarNav();out.textContent=`${D.prims.length+D.texts.length} entidades · ${[...D.layers.values()].filter(l=>l.n).length} capas${D.unit?' · unidades: '+D.unit:''}`}
  catch(err){msg('No se pudo leer el archivo: '+err.message)}}
$('bOpen').onclick=()=>$('file').click();
/* en la app los archivos los lee Android (recibir, en MainActivity); esto es para usar el visor en un navegador */
$('file').onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;e.target.value='';if(fs.every(f=>/\.pdf$/i.test(f.name))){irA('pdf');$('pdAv').textContent='El visor de PDF anda en la app instalada.';return}msg('Leyendo…');
  const im=fs.filter(f=>/\.(jpe?g|png|webp)$/i.test(f.name)),pl=fs.find(f=>!im.includes(f));let n=0;
  for(const f of im)try{await fotoNavegador(f);n++}catch{window.__recibirErr('No se pudo leer la foto '+f.name)}
  if(pl){const b=await pl.arrayBuffer();if(!/\.croquis$/i.test(pl.name))bd.put('ultimo',{n:pl.name,b}).catch(()=>{});openBuf(b,pl.name)}else if(n)window.__fotos(n,false)};
/* al entrar al visor: el último plano abierto; si no hay, el que venga con la app; si no, el de ejemplo */
let visorListo=false;
async function planoInicial(){if(visorListo)return;visorListo=true;try{
    if(window.Android){if(Android.ultimoNombre){const n=Android.ultimoNombre();if(n){msg('Leyendo '+n+'…');openBuf(bytesDe(Android.ultimoDatos()).buffer,n);return}}
      const b=Android.asset?Android.asset('plano/inicio.dxf'):'';if(b)openBuf(bytesDe(b).buffer,'Plano de mensura.dxf');return}
    const u=await bd.get('ultimo').catch(()=>null);if(u){openBuf(u.b,u.n);return}
    const r=await fetch('plano/inicio.dxf').catch(()=>null);if(r&&r.ok)openBuf(await r.arrayBuffer(),'Plano de mensura.dxf')}catch{msg('')}}
function openBuf(buf,name){visorListo=true;const h=new TextDecoder('latin1').decode(new Uint8Array(buf,0,Math.min(32,buf.byteLength)));
  if(h.startsWith('{"tipo":"croquis-otero"')){msg('');cqImportar(new TextDecoder().decode(buf));return}
  if(/^AC1\d\d\d/.test(h)){abrirDwg(buf,name,h.slice(0,6));return}
  if(h.startsWith('AutoCAD Binary DXF')){msg('Es un DXF binario. Volvé a exportarlo como DXF de texto (ASCII).');return}
  let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{txt=new TextDecoder('windows-1252').decode(buf)}
  setTimeout(()=>load(txt,name),30)}
/* archivo recibido desde la app Android ("Abrir con") */
window.__check=()=>{try{const A=window.Android;if(!A||!A.hasPending())return;visorListo=true;irA('visor');const n=A.pendingName();msg('Leyendo '+n+'…');
  const b=atob(A.pendingData()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);openBuf(u.buffer,n)}catch(err){msg('No se pudo abrir: '+err.message)}};

/* ---------- medir ---------- */
$('bMeas').onclick=()=>{measure=!measure;$('bMeas').setAttribute('aria-pressed',measure);cerrarHojas();mark=null;sel=null;selRows=[];
  if(measure)showMeas();else{mpts=[];out.textContent='Tocá una línea, punto o texto para ver sus coordenadas.'}req()};

/* ---------- Más: fondo, Google Earth, ir a coordenadas, tema ---------- */
function iniciarMas(){const fs=$('fondoSel'),pint=()=>{for(const b of fs.children)b.setAttribute('aria-pressed',b.dataset.b===fondo)};pint();
  fs.onclick=e=>{const b=e.target.closest('button');if(!b)return;fondo=b.dataset.b;cfg.set('fondo',fondo);pint();req();
    if(fondo&&D&&isFinite(D.bb[0])){const g=sysNow().inv((D.bb[0]+D.bb[2])/2,(D.bb[1]+D.bb[3])/2);if(!(g[0]<-20&&g[0]>-56&&g[1]<-52&&g[1]>-75))toast('El plano no cae en Argentina con el sistema elegido: revisá Posición → Sistema.',4500)}};
  $('fondoOp').value=fondoOp;$('fondoOp').oninput=e=>{fondoOp=+e.target.value;cfg.set('fondoOp',fondoOp);req()};
  $('kAbrir').onclick=()=>exportarPlano('abrir');$('kComp').onclick=()=>exportarPlano('compartir');$('kGu').onclick=()=>exportarPlano('guardar');
  $('cIr').onclick=()=>{const X=numAR($('cX').value),Y=numAR($('cY').value);if(!isFinite(X)||!isFinite(Y)){toast('Escribí X e Y.');return}
    sel=null;selRows=[];selV=[X,Y,'Coordenada'];view.ox=X;view.oy=Y;cerrarHojas();actualizarNav();req();out.innerHTML=`Destino: X ${fmt(X)} · Y ${fmt(Y)}`};
  $('bArba').onclick=()=>abrirHoja('h-arba');
  const tema=()=>{$('bTema').textContent=dark?'Fondo claro':'Fondo oscuro';document.documentElement.dataset.theme=dark?'dark':'light'};
  dark=cfg.get('oscuro',true);tema();$('bTema').onclick=()=>{dark=!dark;cfg.set('oscuro',dark);tema();layList();req()};
  $('version').textContent=`Herramientas de agrimensura ${VERSION} · desarrollado por Joaquín M. Otero, Ingeniero Agrimensor. Sin publicidad.`}

$('fAjustar').onclick=fit;
new ResizeObserver(()=>{const f=!cv.width;resize();if(f)fit()}).observe(cv);

/* ---------- espacio modelo y layouts ---------- */
function espTabs(){const e=$('esp');if(!D){e.hidden=true;return}const M=D.paper?D.model:D;
  if(!M.layouts||!M.layouts.length){e.hidden=true;return}e.hidden=false;
  e.innerHTML=[M,...M.layouts].map((S,i)=>`<button data-i="${i-1}" aria-pressed="${S===D}">${esc(i?S.name:'Modelo')}</button>`).join('');
  e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const i=+b.dataset.i,S=i<0?M:M.layouts[i];if(S&&S!==D)verEspacio(S)}}
function verEspacio(S){D=S;mpts=[];mark=null;sel=null;selV=null;selRows=[];espTabs();fit();
  out.textContent=S.paper?`Layout ${S.name} · ${S.vps.length} ventana${S.vps.length===1?'':'s'} al modelo. Las coordenadas que se leen acá son del papel.`:`Espacio modelo · ${S.prims.length+S.texts.length} entidades`;
  if(measure)showMeas();req()}
