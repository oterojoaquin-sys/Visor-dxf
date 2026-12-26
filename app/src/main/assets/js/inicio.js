/* Herramientas de agrimensura · Otero — Pantalla de inicio y Fotogrametría (pedidos que la IA ejecuta en la PC) */
const PANT=['inicio','cq','fg'];let pantalla='inicio';
function irA(p){pantalla=p;for(const x of PANT)$(x).hidden=x!==p;if(p==='cq')abrirCroquis();else if(p==='inicio')reloj();else if(p==='fg')fgPintar();else{resize();setTimeout(planoInicial,30)}}
function reloj(){const d=new Date(),z=n=>String(n).padStart(2,'0');$('iHo').innerHTML=s7Html(z(d.getHours())+':'+z(d.getMinutes()));const f=d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});$('iFe').textContent=f[0].toUpperCase()+f.slice(1)}
setInterval(()=>{if(pantalla==='inicio')reloj()},15000);
$('inicio').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.ir;
  if(a==='trab'){irA('visor');cerrarHojas();abrirHoja('h-trab')}
  else if(a==='pend'){$('iAv').textContent=b.dataset.n+': todavía en preparación';setTimeout(()=>$('iAv').textContent='Herramientas de agrimensura',2600)}
  else irA(a)};
document.querySelectorAll('[data-inicio]').forEach(b=>b.onclick=()=>irA('inicio'));$('bIni').onclick=()=>{cerrarHojas();irA('inicio')};
/* botón Atrás de Android: devuelve true si había algo para cerrar */
window.__atras=()=>{if(pantalla==='cq'){if(!$('cqPed').hidden)cqPedFin(false);else if(!$('cqFo').hidden)$('cqFo').hidden=true;else if(!$('cqFm').hidden)$('cqFm').hidden=true;else if(!$('cqM').hidden)cqMenu(false);else if(cqAct){cqConfirmar();cqAct=null;cqPintarTodo()}else irA('inicio');return true}
  if(pantalla==='fg'){irA('inicio');return true}
  if(pantalla==='visor'){if(document.querySelector('.hoja.open'))cerrarHojas();else irA('inicio');return true}
  return false};

/* ---------- fotogrametría ---------- */
const FG=[['ver','Revisar la carpeta y decirme qué hay'],['ppk','PPK de los centros de proyección'],['ini','Pix4D: procesamiento inicial'],['fij','Pix4D: cargar los fijos, reprocesar y rematchear'],['nub','Pix4D: nube de puntos y filtrado de ruido'],['dsm','Pix4D: DSM y ortofoto'],['ctl','Controlar la ortofoto contra los fijos medidos'],['est','Decirme cómo viene lo que se está procesando']];
let fgS=new Set(cfg.get('fgS',['ver']));
function fgPintar(){$('fgT').innerHTML=FG.map(([k,t])=>`<button data-k="${k}" aria-pressed="${fgS.has(k)}">${t}</button>`).join('');
  const d=cfg.get('fgDisco','la PC');for(const b of $('fgD').children)b.setAttribute('aria-pressed',b.dataset.d===d);if(!$('fgC').value)$('fgC').value=cfg.get('fgCarpeta','')}
$('fgD').onclick=e=>{const b=e.target.closest('button');if(b){cfg.set('fgDisco',b.dataset.d);fgPintar()}};
$('fgT').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;fgS.has(k)?fgS.delete(k):fgS.add(k);cfg.set('fgS',[...fgS]);fgPintar()};
function fgTexto(){const d=cfg.get('fgDisco','la PC'),c=$('fgC').value.trim(),o=$('fgO').value.trim(),L=FG.filter(([k])=>fgS.has(k)).map(([,t],i)=>`${i+1}. ${t}`);
  return `Pedido de fotogrametría desde el celular, para ejecutar en mi PC.\n\nUbicación: ${d==='G'?'disco G':'disco local de la PC'}\nCarpeta del vuelo: ${c}\n\nPasos:\n${L.join('\n')}${o?'\n\nIndicaciones: '+o:''}\n\nTrabajá sobre los archivos de esa carpeta en la PC. Antes de ejecutar, decime qué encontraste y qué vas a hacer. No borres ni reemplaces archivos originales.`}
$('fgE').onclick=()=>{const c=$('fgC').value.trim(),av=t=>{$('fgA').textContent=t};if(!c){av('Falta escribir la carpeta del vuelo.');$('fgC').focus();return}if(!fgS.size){av('Marcá al menos un paso.');return}
  cfg.set('fgCarpeta',c);const t=fgTexto();try{if(window.Android&&Android.askClaude){Android.askClaude(t);av('Pedido enviado a la app de Claude: mandalo desde ahí.');return}}catch{av('No se pudo abrir la app de Claude.');return}
  copiar(t,$('fgE'));av('Pedido copiado.')};
function iniciarInicio(){reloj();fgPintar()}
