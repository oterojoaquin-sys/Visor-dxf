/* Visor DXF · Otero — Trabajos: lectura de la base de Notion "Gestión de trámites"
   y carga de devoluciones para mandarlas a Claude (proyecto de previsado). */
const BASE_DEF='1eb2278bc74481c3ad92ee736a995ed4';
let trab=cfg.get('trabajos',[]),trabT=cfg.get('trabajosT',0),trabSel=null,adjuntos=[];
const notionId=s=>{const m=String(s).replace(/-/g,'').match(/[0-9a-f]{32}/i);return m?m[0]:''};

function httpPost(url,headers,body){return new Promise((res,rej)=>{
  const err=(c,t)=>{let m='';try{m=JSON.parse(t).message}catch{}return new Error(c?`Notion respondió ${c}${m?': '+m:''}`:'sin conexión a internet')};
  if(window.Android&&Android.httpPost){const id='p'+(++httpN);httpCb[id]=(c,t)=>c>=200&&c<300?res(t):rej(err(c,t));Android.httpPost(url,JSON.stringify(headers),body,id)}
  else fetch(url,{method:'POST',headers,body}).then(async r=>{const t=await r.text();r.ok?res(t):rej(err(r.status,t))},()=>rej(err(0)))})}
function propTxt(p){if(!p)return '';switch(p.type){
  case 'title':case 'rich_text':return (p[p.type]||[]).map(x=>x.plain_text).join('');
  case 'select':case 'status':return p[p.type]?p[p.type].name:'';
  case 'multi_select':return (p.multi_select||[]).map(x=>x.name).join(', ');
  case 'date':return p.date?p.date.start:'';case 'number':return p.number==null?'':String(p.number);
  case 'phone_number':case 'url':case 'email':return p[p.type]||'';case 'checkbox':return p.checkbox?'Sí':'No';
  default:return ''}}
async function trabActualizar(){const tok=cfg.get('notionTok',''),base=cfg.get('notionBase',BASE_DEF);if(!tok){pintarTrab();return}
  $('tInfo').textContent='Leyendo la base de Notion…';const L=[];let cur=null,v=0;
  try{do{const body={page_size:100,sorts:[{timestamp:'last_edited_time',direction:'descending'}]};if(cur)body.start_cursor=cur;
      const j=JSON.parse(await httpPost(`https://api.notion.com/v1/databases/${base}/query`,{'Authorization':'Bearer '+tok,'Notion-Version':'2022-06-28','Content-Type':'application/json'},JSON.stringify(body)));
      for(const r of j.results||[]){const P={};for(const [k,p] of Object.entries(r.properties||{}))P[k]=propTxt(p);L.push({id:r.id,url:r.url,P})}
      cur=j.has_more?j.next_cursor:null}while(cur&&++v<20);
    trab=L;trabT=Date.now();cfg.set('trabajos',trab);cfg.set('trabajosT',trabT);pintarTrab()}
  catch(e){$('tInfo').textContent='No se pudo leer Notion: '+e.message+(trab.length?' · se muestra la última copia guardada.':'')}}

const campo=(t,...ks)=>{for(const k of ks){const f=Object.keys(t.P).find(x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')===k);if(f&&t.P[f])return t.P[f]}return ''};
const T={cli:t=>campo(t,'cliente')||'(sin nombre)',pda:t=>campo(t,'partidopartida'),est:t=>campo(t,'estado'),tipo:t=>campo(t,'tipodetramite'),
  sic:t=>campo(t,'claude'),tel:t=>campo(t,'telefono'),obs:t=>campo(t,'observaciones'),esp:t=>campo(t,'esperando'),
  nro:t=>campo(t,'ndetramiteprincipal','nrodetramiteprincipal'),vis:t=>campo(t,'ndetramitevisadomunicipal')};
const COL_EST={'DEVUELTO':'#e5484d','CORREGIR':'#e5484d','FINALIZADO':'#30a46c','EN TRÁMITE':'#2b7fff','EN CURSO':'#7a7a76'};
const chip=(t,pre='')=>t?`<span class="chip" style="color:${COL_EST[t]||'inherit'}">${pre}${esc(t)}</span>`:'';

function pintarTrab(){const conf=!!cfg.get('notionTok','');$('tConfig').hidden=conf;$('tVista').hidden=false;$('tBuscar').hidden=$('tEstado').hidden=!trab.length;$('tAct').hidden=!conf;
  if(!conf){$('tBase').value=cfg.get('notionBase',BASE_DEF)}
  const ests=[...new Set(trab.map(T.est).filter(Boolean))].sort(),fe=$('tEstado'),cur=fe.value;
  fe.innerHTML='<option value="">Todos los estados</option>'+ests.map(e=>`<option${e===cur?' selected':''}>${esc(e)}</option>`).join('');
  const q=$('tBuscar').value.trim().toLowerCase(),fil=trab.filter(t=>(!fe.value||T.est(t)===fe.value)&&(!q||Object.values(t.P).join(' ').toLowerCase().includes(q)));
  $('tInfo').textContent=trab.length?`${fil.length} de ${trab.length} trabajos${trabT?' · actualizado '+new Date(trabT).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''}`:'';
  $('tLista').innerHTML=fil.slice(0,200).map(t=>`<button data-id="${t.id}"><b>${esc(T.cli(t))}</b>${esc(T.tipo(t))}${T.pda(t)?' · '+esc(T.pda(t)):''}<div class="chips">${chip(T.est(t))}${chip(T.sic(t),'SIC: ')}</div></button>`).join('')+
    `<div class="bts"><button id="tDevLibre">Cargar devolución sin trabajo asociado</button></div>`;
  $('tLista').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='tDevLibre'){formDevolucion(null);return}trabSel=trab.find(t=>t.id===b.dataset.id);detalleTrab()}}
function detalleTrab(){const t=trabSel,d=$('tDet');if(!t){d.innerHTML='';return}
  const fila=(k,v)=>v?`<div><small>${k}</small><br>${esc(v)}</div>`:'';
  d.innerHTML=`<div class="tarjeta"><b style="font-size:17px">${esc(T.cli(t))}</b><div class="chips" style="margin:4px 0">${chip(T.est(t))}${chip(T.sic(t),'SIC: ')}${chip(T.tipo(t))}</div>
    <div class="lista">${fila('Partido-partida',T.pda(t))}${fila('Nº de trámite',T.nro(t))}${fila('Visado municipal',T.vis(t))}${fila('Esperando',T.esp(t))}${fila('Observaciones',T.obs(t))}${fila('Teléfono',T.tel(t))}</div>
    <div class="bts">${T.pda(t)?'<button id="dArba">Ver parcela en ARBA</button>':''}${T.tel(t)?'<button id="dTel">Llamar</button>':''}${numWa(T.tel(t))?'<button id="dWa">WhatsApp</button>':''}<button id="dNotion">Abrir en Notion</button></div>
    <div class="bts"><button id="dDev" class="prim">Cargar devolución</button></div><div class="bts"><button id="dCerrar" class="chico">Volver a la lista</button></div></div>`;
  const ab=u=>{try{if(window.Android&&Android.openUrl){Android.openUrl(u);return}}catch{}window.open(u)};
  if($('dArba'))$('dArba').onclick=()=>arbaPda(T.pda(t));
  if($('dTel'))$('dTel').onclick=()=>ab('tel:'+T.tel(t).replace(/[^0-9+]/g,''));
  if($('dWa'))$('dWa').onclick=()=>abrirWa(numWa(T.tel(t)));
  $('dNotion').onclick=()=>ab(t.url);$('dDev').onclick=()=>formDevolucion(t);$('dCerrar').onclick=()=>{trabSel=null;d.innerHTML=''};
  d.scrollIntoView({block:'start'})}

/* ---------- devolución → Claude ---------- */
function formDevolucion(t){const d=$('tDet');adjuntos=[];
  d.innerHTML=`<div class="tarjeta"><b style="font-size:17px">Cargar devolución</b>${t?`<div class="nota">${esc(T.cli(t))} · ${esc(T.tipo(t))}${T.pda(t)?' · '+esc(T.pda(t)):''}</div>`:''}
    ${t?'':'<label for="dvCli">Trabajo / cliente</label><input id="dvCli"><label for="dvPda">Partido-partida</label><input id="dvPda" inputmode="numeric">'}
    <label for="dvOrg">Quién la devolvió</label><select id="dvOrg"><option>ARBA – Geodesia</option><option>Municipio – visado</option><option>Colegio / CPA</option><option>Registro de la Propiedad</option><option>Otro</option></select>
    <label for="dvObs">Observaciones del visador</label><textarea id="dvObs" rows="6" style="width:100%;font:inherit;font-size:16px;padding:8px 10px;background:var(--pan2);color:var(--ink);border:1px solid var(--line);border-radius:10px" placeholder="Copiá o resumí lo que observaron, punto por punto."></textarea>
    <div class="bts"><button id="dvAdj">Adjuntar fotos o PDF</button></div><p class="nota" id="dvAdjTx">Sin adjuntos.</p>
    <div class="bts"><button id="dvEnviar" class="prim">Enviar a Claude</button></div>
    <p class="nota">Se abre la app de Claude con el texto y los adjuntos listos para sumarlos al proyecto de previsado. El texto también queda copiado.</p>
    <div class="bts"><button id="dvCancelar" class="chico">Cancelar</button></div></div>`;
  $('dvAdj').onclick=()=>{if(!enApp()){toast('Los adjuntos funcionan en la app del celular.');return}Android.pickAttachments()};
  $('dvCancelar').onclick=()=>{trabSel?detalleTrab():d.innerHTML=''};
  $('dvEnviar').onclick=()=>{const obs=$('dvObs').value.trim();if(!obs&&!adjuntos.length){toast('Escribí las observaciones o adjuntá la devolución.');return}
    const hoy=new Date().toLocaleDateString('es-AR'),L=['DEVOLUCIÓN DE TRÁMITE — para el proyecto de previsado (aprender de los visadores)',''];
    if(t){L.push('Cliente: '+T.cli(t));if(T.tipo(t))L.push('Tipo de trámite: '+T.tipo(t));if(T.pda(t))L.push('Partido-partida: '+T.pda(t));if(T.nro(t))L.push('Nº de trámite: '+T.nro(t));
      if(T.vis(t))L.push('Visado municipal: '+T.vis(t));L.push('Estado en Notion: '+(T.est(t)||'-')+(T.sic(t)?' · SIC: '+T.sic(t):''));L.push('Ficha en Notion: '+t.url)}
    else{const c=$('dvCli').value.trim(),p=$('dvPda').value.trim();if(c)L.push('Trabajo / cliente: '+c);if(p)L.push('Partido-partida: '+p)}
    L.push('Devuelto por: '+$('dvOrg').value,'Fecha de la devolución: '+hoy,'','Observaciones del visador:',obs||'(ver adjuntos)','',
      adjuntos.length?`Adjunto ${adjuntos.length} archivo(s) de la devolución.`:'',
      'Pedido: sumá esta devolución al registro de observaciones de los visadores, clasificá cada observación y actualizá el checklist de previsado. Si corresponde, marcá el trámite como DEVUELTO en Notion.','','— Enviado desde Herramientas de agrimensura · '+AUTOR);
    const txt=L.filter((x,i)=>x!==''||L[i-1]!=='').join('\n');copiar(txt);
    try{if(window.Android&&Android.sendToClaude){Android.sendToClaude(txt);return}}catch{}toast('Texto copiado: pegalo en Claude.')}}
window.__adjuntos=json=>{try{adjuntos=JSON.parse(json)}catch{adjuntos=[]}const e=$('dvAdjTx');if(e)e.textContent=adjuntos.length?'Adjuntos: '+adjuntos.join(', '):'Sin adjuntos.'};

function iniciarTrabajos(){$('tBuscar').oninput=pintarTrab;$('tEstado').onchange=pintarTrab;$('tAct').onclick=trabActualizar;
  $('tConectar').onclick=()=>{const tok=$('tToken').value.trim(),b=notionId($('tBase').value)||BASE_DEF;if(!/^(ntn_|secret_)/.test(tok)){toast('La clave de Notion empieza con ntn_ o secret_.');return}
    cfg.set('notionTok',tok);cfg.set('notionBase',b);$('tToken').value='';pintarTrab();trabActualizar()};
  $('tDesc').onclick=e=>{const b=e.target;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tocá de nuevo para desconectar';return}
    cfg.set('notionTok','');cfg.set('trabajos',[]);trab=[];trabSel=null;$('tDet').innerHTML='';b.dataset.ok='';b.textContent='Desconectar Notion';pintarTrab()};
  pintarTrab()}
