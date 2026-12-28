/* Herramientas de agrimensura · Otero — Pantalla de inicio y botón Atrás */
const PANT=['inicio','cq','fg','pc','pdf','es','br'];let pantalla='inicio';
function irA(p){if(pantalla==='br'&&p!=='br')brSalir();pantalla=p;for(const x of PANT)$(x).hidden=x!==p;if(p!=='pc')pcPide=null;if(p==='cq')abrirCroquis();else if(p==='inicio'){reloj();pcEstado()}else if(p==='pc')pcPantalla();else if(p==='pdf')pdPantalla();else if(p==='es')esPantalla();else if(p==='br')brPantalla();else if(p==='fg'){if(fgA&&!$('fgE2').hidden)fgFicha();else fgLista()}else{resize();setTimeout(planoInicial,30)}}
function reloj(){const d=new Date(),z=n=>String(n).padStart(2,'0');$('iHo').innerHTML=s7Html(z(d.getHours())+':'+z(d.getMinutes()));const f=d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});$('iFe').textContent=f[0].toUpperCase()+f.slice(1)}
setInterval(()=>{if(pantalla==='inicio')reloj()},15000);
$('inicio').onclick=e=>{const b=e.target.closest('button');if(!b||!b.dataset.ir)return;const a=b.dataset.ir;
  if(a==='trab'){irA('visor');cerrarHojas();abrirHoja('h-trab')}
  else if(a==='wa')abrirWa('');
  else if(a==='fac'){const u='https://facturador.afip.gob.ar';try{if(window.Android&&Android.openUrl){Android.openUrl(u);return}}catch{}window.open(u)}
  else if(a==='color')abrirColores();
  else if(a==='pend'){$('iAv').textContent=b.dataset.n+': todavía en preparación';setTimeout(()=>$('iAv').textContent='Herramientas de agrimensura',2600)}
  else irA(a)};
document.querySelectorAll('[data-inicio]').forEach(b=>b.onclick=()=>irA('inicio'));$('fgAt').onclick=()=>window.__atras();$('bIni').onclick=()=>{cerrarHojas();irA('inicio')};
/* botón Atrás de Android: devuelve true si había algo para cerrar */
window.__atras=()=>{if(!$('gd').hidden){$('gd').hidden=true;return true}if(!$('coM').hidden){$('coM').hidden=true;return true}if(!$('waM').hidden){$('waM').hidden=true;return true}
  if(pantalla==='cq'){if(!$('cqPed').hidden)cqPedFin(false);else if(!$('cqFo').hidden)$('cqFo').hidden=true;else if(!$('cqFm').hidden)$('cqFm').hidden=true;else if(!$('cqM').hidden)cqMenu(false);else if(cqAct){cqConfirmar();cqAct=null;cqPintarTodo()}else irA('inicio');return true}
  if(pantalla==='pc'){if(!$('pcMe').hidden)$('pcMe').hidden=true;else pcAtras();return true}
  if(pantalla==='pdf'){const v=pdVuelve;pdVuelve='inicio';irA(v);return true}
  if(pantalla==='es'){esAtras();return true}
  if(pantalla==='br'){irA('inicio');return true}
  if(pantalla==='fg'){if(!$('fgVer').hidden)$('fgVer').hidden=true;else if(fgA)fgLista();else irA('inicio');return true}
  if(pantalla==='visor'){if(document.querySelector('.hoja.open'))cerrarHojas();else irA('inicio');return true}
  return false};

/* ---------- WhatsApp laboral ---------- */
/* número argentino como lo pide WhatsApp: 54 9 + área + número, sin 0 ni 15 */
function numWa(t){let d=String(t||'').split(/[\/;,]| y /)[0].replace(/\D/g,'').replace(/^00/,'');if(d.startsWith('54')&&d.length>10)d=d.slice(2).replace(/^9(?=\d{10})/,'');d=d.replace(/^0/,'');
  if(d.length===12)for(const n of [2,3,4])if(d.slice(n,n+2)==='15'){d=d.slice(0,n)+d.slice(n+2);break}
  if(d.length===10&&d.startsWith('15'))d='11'+d.slice(2);if(d.length===8)d='11'+d;return d.length===10?'549'+d:''}
function abrirWa(n){try{if(window.Android&&Android.whatsapp){Android.whatsapp(n);return}}catch{}window.open(n?'https://wa.me/'+n:'https://web.whatsapp.com')}
window.__sinWhatsapp=()=>{irA('inicio');$('waM').hidden=false};
$('waI').onclick=()=>{$('waM').hidden=true;try{Android.openUrl('https://play.google.com/store/apps/details?id=com.whatsapp.w4b')}catch{window.open('https://play.google.com/store/apps/details?id=com.whatsapp.w4b')}};$('waX').onclick=()=>$('waM').hidden=true;
function iniciarInicio(){iniciarColores();reloj();fgLista()}
