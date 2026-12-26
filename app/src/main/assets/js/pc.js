/* Herramientas de agrimensura · Otero — PC vinculada: explorar los discos, abrir planos y guardar en la PC.
   Del otro lado está Puente PC (carpeta puente/), que se alcanza por la red privada de Tailscale mientras la PC esté prendida. */
let pcCfg=cfg.get('pc',null),pcOk=null,pcNom=cfg.get('pcNom','PC'),pcDiscos=cfg.get('pcDiscos',[]),pcR='',pcL=null,pcPide=null,pcBus='',pcN=0;
const pcHost=s=>String(s||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/:\d+$/,'').replace(/\.$/,'');
const PCERR={0:'La PC no responde. Fijate que esté prendida y con Tailscale conectado en los dos equipos.',401:'La clave no coincide con la del Puente PC.',409:'Ya hay un archivo con ese nombre.',429:'Demasiados intentos: esperá un minuto.',502:'La PC está prendida, pero el Puente PC está cerrado.'};
/* pedido a la PC: devuelve el JSON o tira un error con mensaje claro */
function pcPedir(pedido,met='GET',b64='',c=pcCfg){return new Promise((ok,no)=>{if(!c||!(window.Android&&Android.pc)){no(new Error(c?'La conexión con la PC anda en la app instalada.':'La PC no está vinculada.'));return}
  const id='c'+(++pcN),tm=setTimeout(()=>{delete httpCb[id];no(new Error(PCERR[0]))},met==='PUT'?90000:14000);
  httpCb[id]=(cod,t)=>{clearTimeout(tm);let j=null;try{j=JSON.parse(t)}catch{}if(cod>=200&&cod<300&&j)ok(j);else{const e=new Error(PCERR[cod]||(j&&j.error?'La PC avisa: '+j.error+'.':PCERR[0]));e.cod=cod;no(e)}};Android.pc(c.h,c.k,met,pedido,b64,id)})}
const pcQ=(p,r)=>`/${p}?ruta=${encodeURIComponent(r)}`;
async function pcEstado(){if(!pcCfg){pcOk=null;pcLuz();return false}try{const j=await pcPedir('/estado');pcOk=true;pcNom=j.nombre||'PC';pcDiscos=j.discos||[];cfg.set('pcNom',pcNom);cfg.set('pcDiscos',pcDiscos)}catch(e){pcOk=false;pcErr=e.message}pcLuz();return pcOk}
let pcErr='';
function pcLuz(){const t=!pcCfg?'Sin vincular':pcOk===null?'Buscando…':pcOk?'Conectada':'Sin conexión';const s=$('iPc');if(s){s.textContent=t;s.className=pcOk?'si':''}
  if(pantalla==='pc'){$('pcTi').textContent=pcPide?pcPide.t:pcCfg?pcNom:'PC';$('pcSu').textContent=pcPide&&pcOk?pcNom+' · '+t:t}}
setInterval(()=>{if(pcCfg&&!document.hidden&&(pantalla==='inicio'||pantalla==='pc'))pcEstado()},30000);

/* ---------- rutas de Windows ---------- */
const pcSep=()=>/^[a-z]:/i.test(pcR||pcDiscos[0]||'C:')?'\\':'/';
const pcUne=(a,b)=>a.endsWith(pcSep())?a+b:a+pcSep()+b;
const pcRaiz=r=>pcDiscos.find(d=>r.toLowerCase()===d.toLowerCase()||r.toLowerCase()===d.replace(/[\\/]$/,'').toLowerCase());
function pcArriba(r){if(!r||pcRaiz(r))return '';const s=pcSep(),i=r.replace(/[\\/]$/,'').lastIndexOf(s);let p=r.slice(0,i);if(/^[a-z]:$/i.test(p))p+='\\';return p||s}
const pcTam=t=>t>1048576?fmtN(t/1048576,1)+' MB':Math.max(1,Math.round(t/1024))+' KB';

/* ---------- pantalla ---------- */
function pcPantalla(){$('pcV').hidden=!!pcCfg;$('pcE').hidden=!pcCfg;$('pcPie').hidden=!!pcPide;pcLuz();if(pcCfg){pcEstado().then(()=>{if(pantalla==='pc')pcIr(pcPide&&pcPide.r!==undefined?pcPide.r:pcR)})}else{$('pcH').value='';$('pcK').value=''}}
let pcVez=0;
async function pcIr(r){const v=++pcVez;pcBus='';$('pcB').value='';$('pcAv').textContent='';if(!r){pcR='';pcL={carpetas:pcDiscos.slice(),archivos:[],raiz:true};if(pcOk===false)$('pcAv').textContent=pcErr;pcLista();return}
  $('pcLi').innerHTML='<p>Abriendo…</p>';try{const j=await pcPedir(pcQ('lista',r));if(v!==pcVez)return;pcR=j.ruta||r;pcL=j;cfg.set('pcRuta',pcR);pcLista()}
  catch(e){if(v!==pcVez)return;if(e.cod===404&&pcArriba(r)!==r){pcIr(pcArriba(r));return}$('pcLi').innerHTML='';$('pcAv').textContent=e.message;pcL=null;pcBotones()}}
const PCABRE=/\.(pdf|dxf|dwg|zip|jpe?g|png|webp|croquis)$/i;
function pcLista(){if(!pcL)return;const q=pcBus.toLowerCase(),va=n=>!q||n.toLowerCase().includes(q),P=pcPide,ext=P&&P.ext;
  /* camino: cada tramo se puede tocar */
  const T=[];for(let r=pcR;r;r=pcArriba(r))T.unshift(r);$('pcCa').innerHTML=`<button data-r="">Discos</button>`+T.map(r=>`<button data-r="${esc(r)}">${esc(pcRaiz(r)?r.replace(/[\\/]$/,'')||r:r.split(/[\\/]/).filter(Boolean).pop())}</button>`).join('');$('pcCa').scrollLeft=9999;
  const C=pcL.carpetas.filter(va),F=P&&P.tipo!=='archivo'?[]:pcL.archivos.filter(a=>va(a.n)&&(!ext||ext.test(a.n)));
  $('pcLi').innerHTML=C.slice(0,800).map(n=>`<button class="ca" data-r="${esc(pcL.raiz?n:pcUne(pcR,n))}">${IC.ca}<span>${esc(pcL.raiz?'Disco '+n.replace(/[:\\/]+$/,''):n)}</span></button>`).join('')+
    F.slice(0,800).map(a=>`<button class="ar${P||PCABRE.test(a.n)?'':' no'}" data-a="${esc(a.n)}">${IC.ar}<span>${esc(a.n)}<small>${pcTam(a.t)} · ${new Date(a.m).toLocaleDateString('es-AR')}</small></span></button>`).join('')||`<p>${q?'Nada con ese nombre acá.':'Carpeta vacía.'}</p>`;pcBotones()}
const IC={ca:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h6l2 3h10v10H3z"/></svg>',ar:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4"/></svg>'};
function pcBotones(){const P=pcPide;$('pcEl').hidden=!P;if(!P)return;$('pcOkB').hidden=P.tipo==='archivo';$('pcOkB').disabled=!pcR||!pcL;$('pcOkB').textContent=P.ok||'Elegir esta carpeta'}
$('pcCa').onclick=e=>{const b=e.target.closest('button');if(b)pcIr(b.dataset.r)};
$('pcB').oninput=e=>{pcBus=e.target.value.trim();pcLista()};
$('pcLi').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.r!==undefined){pcIr(b.dataset.r);return}const n=b.dataset.a,r=pcUne(pcR,n);
  if(pcPide){pcFin(r);return}if(!PCABRE.test(n)){$('pcAv').textContent='Ese tipo de archivo no se abre en la app.';return}
  /* con una foto georreferenciada viene su archivo de ubicación */
  const L=[[pcQ('archivo',r),n]],m=/^(.*)\.(jpe?g|png|webp)$/i.exec(n);if(m){const w=pcL.archivos.find(a=>new RegExp('\\.(jgw|pgw|wld)$','i').test(a.n)&&a.n.replace(/\.[^.]+$/,'').toLowerCase()===m[1].toLowerCase());if(w)L.unshift([pcQ('archivo',pcUne(pcR,w.n)),w.n])}
  $('pcAv').textContent='Trayendo '+n+'…';Android.pcTraer(pcCfg.h,pcCfg.k,JSON.stringify(L))};
/* pedir una carpeta o un archivo de la PC desde otra pantalla: P = {t:título, tipo:'carpeta'|'archivo', ext, r:ruta inicial, vuelve, ok} */
function pcElegir(P,cb){pcPide={...P,cb};irA('pc')}
function pcFin(r){const P=pcPide;pcPide=null;irA(P.vuelve);if(r!==null)P.cb(r)}
$('pcOkB').onclick=()=>{if(pcR)pcFin(pcR)};$('pcNo').onclick=()=>pcFin(null);
function pcAtras(){if(!$('pcV').hidden&&pcCfg){pcPantalla();return}if(pcCfg&&pcR&&pcL){pcIr(pcArriba(pcR));return}if(pcPide)pcFin(null);else irA('inicio')}

/* ---------- vincular ---------- */
$('pcVi').onclick=async()=>{const h=pcHost($('pcH').value),k=$('pcK').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1-'),av=t=>{$('pcVa').textContent=t};
  if(!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/.test(h)){av('La dirección termina en .ts.net: copiala del panel de Puente PC.');return}if(k.length!==14){av('La clave tiene 12 letras y números.');return}
  av('Probando…');try{const j=await pcPedir('/estado','GET','',{h,k});pcCfg={h,k};cfg.set('pc',pcCfg);pcNom=j.nombre;pcDiscos=j.discos||[];pcOk=true;av('');pcPantalla()}catch(e){av(e.message)}};
$('pcTs').onclick=()=>{try{Android.abrirTailscale()}catch{window.open('https://tailscale.com/download')}};
$('pcPa').onclick=()=>{try{Android.pcPantalla()}catch{window.open('https://remotedesktop.google.com/access')}};
$('pcDe').onclick=e=>{const b=e.target;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Desvincular?';setTimeout(()=>{b.dataset.ok='';b.textContent='Desvincular'},4000);return}b.dataset.ok='';b.textContent='Desvincular';pcCfg=null;pcOk=null;pcR='';cfg.set('pc',null);pcPantalla()};
$('pcAt').onclick=()=>window.__atras();
/* guardar un archivo nuevo en la PC */
async function pcGuardar(carpeta,nombre,b64){return pcPedir(pcQ('archivo',pcUne(carpeta,nombre)),'PUT',b64)}
