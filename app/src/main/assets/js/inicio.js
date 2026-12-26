/* Herramientas de agrimensura · Otero — Pantalla de inicio y botón Atrás */
const PANT=['inicio','cq','fg'];let pantalla='inicio';
function irA(p){pantalla=p;for(const x of PANT)$(x).hidden=x!==p;if(p==='cq')abrirCroquis();else if(p==='inicio')reloj();else if(p==='fg')fgLista();else{resize();setTimeout(planoInicial,30)}}
function reloj(){const d=new Date(),z=n=>String(n).padStart(2,'0');$('iHo').innerHTML=s7Html(z(d.getHours())+':'+z(d.getMinutes()));const f=d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});$('iFe').textContent=f[0].toUpperCase()+f.slice(1)}
setInterval(()=>{if(pantalla==='inicio')reloj()},15000);
$('inicio').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.ir;
  if(a==='trab'){irA('visor');cerrarHojas();abrirHoja('h-trab')}
  else if(a==='pend'){$('iAv').textContent=b.dataset.n+': todavía en preparación';setTimeout(()=>$('iAv').textContent='Herramientas de agrimensura',2600)}
  else irA(a)};
document.querySelectorAll('[data-inicio]').forEach(b=>b.onclick=()=>irA('inicio'));$('fgAt').onclick=()=>window.__atras();$('bIni').onclick=()=>{cerrarHojas();irA('inicio')};
/* botón Atrás de Android: devuelve true si había algo para cerrar */
window.__atras=()=>{if(pantalla==='cq'){if(!$('cqPed').hidden)cqPedFin(false);else if(!$('cqFo').hidden)$('cqFo').hidden=true;else if(!$('cqFm').hidden)$('cqFm').hidden=true;else if(!$('cqM').hidden)cqMenu(false);else if(cqAct){cqConfirmar();cqAct=null;cqPintarTodo()}else irA('inicio');return true}
  if(pantalla==='fg'){if(!$('fgVer').hidden)$('fgVer').hidden=true;else if(fgA)fgLista();else irA('inicio');return true}
  if(pantalla==='visor'){if(document.querySelector('.hoja.open'))cerrarHojas();else irA('inicio');return true}
  return false};

function iniciarInicio(){reloj();fgLista()}
