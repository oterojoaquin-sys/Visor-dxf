/* Visor DXF · Otero — Toma de puntos en campo (instantánea o promediada) */
let ptos=cfg.get('puntos',[]),prom=null,pFmt=cfg.get('pFmt','csv');
const guardarPtos=()=>cfg.set('puntos',ptos);
function sigNombre(){let n=ptos.length+1;const used=new Set(ptos.map(p=>p.n));while(used.has('P'+n))n++;return 'P'+n}

function tomarPunto(){if(!posOn||!pos||pos.q===0){toast('Activá la posición primero (Posición → Activar).');return}
  const seg=+$('pProm').value;
  if(!seg){registrar([pos]);return}
  if(prom){toast('Ya hay un promedio en curso.');return}
  prom={fin:Date.now()+seg*1000,lista:[],q0:pos.q};$('pTomar').disabled=true;promedioTick()}
window.promedioTick=()=>{if(!prom)return;
  if(pos&&pos.q!==0&&(!prom.lista.length||prom.lista[prom.lista.length-1].t!==pos.t))prom.lista.push(Object.assign({},pos));
  const r=Math.max(0,Math.ceil((prom.fin-Date.now())/1000));$('pAviso').textContent=`Promediando… ${r} s · ${prom.lista.length} posiciones`;
  if(Date.now()>=prom.fin){const L=prom.lista;prom=null;$('pTomar').disabled=false;if(!L.length){$('pAviso').textContent='No llegaron posiciones: no se guardó el punto.';return}registrar(L)}
  else setTimeout(()=>window.promedioTick(),1000)};
function registrar(L){const m=k=>{const v=L.map(p=>p[k]).filter(v=>v!=null&&isFinite(v));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const la=m('la'),lo=m('lo'),[E,N]=sysNow().f(la,lo);let disp=null;
  if(L.length>1){const ex=L.map(p=>p.E),ny=L.map(p=>p.N);disp=Math.hypot(Math.max(...ex)-Math.min(...ex),Math.max(...ny)-Math.min(...ny))}
  const p0=L[L.length-1],nom=$('pNom').value.trim()||sigNombre();
  const p={n:nom,c:$('pCod').value.trim(),la,lo,E,N,h:m('h'),q:p0.q,acc:m('acc'),k:L.length,disp,sis:sysNow().n,t:new Date().toISOString()};
  if(ptos.some(x=>x.n===nom))p.n=nom+'-'+(ptos.length+1);
  ptos.push(p);guardarPtos();$('pNom').value='';$('pNom').placeholder=sigNombre();
  const cal=calidad(p.q)[0];$('pAviso').textContent=`Guardado ${p.n} · ${cal}${p.acc!=null?' · ±'+fmtN(p.acc,3)+' m':''}${p.k>1?` · ${p.k} posiciones, dispersión ${fmtN(p.disp,3)} m`:''}`;
  if(p.q!==4&&p.q!==-1)toast(`Atención: el punto se tomó en ${cal}, no en RTK FIX.`,4000);
  try{if(window.Android&&Android.vibrate)Android.vibrate(120)}catch{}
  listarPtos();req()}
/* los puntos guardan lat/long: se recalculan en el sistema actual */
const ptoXY=p=>sysNow().f(p.la,p.lo);
function listarPtos(){const L=$('pLista');$('pNom').placeholder=sigNombre();
  if(!ptos.length){L.innerHTML='<p class="nota">Todavía no hay puntos. Se guardan en el celular aunque cierres la app.</p>';return}
  L.innerHTML=ptos.map((p,i)=>{const [E,N]=ptoXY(p);return `<div><div><b>${esc(p.n)}</b>${p.c?' · '+esc(p.c):''} <span class="chip" style="color:${calidad(p.q)[1]}">${calidad(p.q)[0]}</span><br><small>X ${fmt(E)} · Y ${fmt(N)}${p.h!=null?' · Z '+fmt(p.h):''}</small></div>
    <button class="chico" data-a="ir" data-i="${i}">Ir</button><button class="chico" data-a="del" data-i="${i}">✕</button></div>`}).reverse().join('');
  L.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,p=ptos[i];
    if(b.dataset.a==='ir'){const [E,N]=ptoXY(p);sel=null;selRows=[];selV=[E,N,p.n];view.ox=E;view.oy=N;cerrarHojas();actualizarNav();req();out.innerHTML=`Destino: <b>${esc(p.n)}</b> · X ${fmt(E)} · Y ${fmt(N)}`}
    else{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Borrar?';return}ptos.splice(i,1);guardarPtos();listarPtos();req()}}}
function dibujarPuntos(){if(!ptos.length)return;ctx.strokeStyle='#22d36b';ctx.lineWidth=2;const w=W(),h=H(),et=[];
  for(const p of ptos){const [E,N]=ptoXY(p),x=sx(E),y=sy(N);if(x<-20||y<-20||x>w+20||y>h+20)continue;
    ctx.beginPath();ctx.moveTo(x-7,y-7);ctx.lineTo(x+7,y+7);ctx.moveTo(x+7,y-7);ctx.lineTo(x-7,y+7);ctx.stroke();et.push([E,N,p.n])}
  if(et.length<=150)tags(et,'#22d36b')}

function iniciarPuntos(){$('pTomar').onclick=tomarPunto;
  const seg=$('pFmt'),pint=()=>{for(const b of seg.children)b.setAttribute('aria-pressed',b.dataset.x===pFmt)};pint();
  seg.onclick=e=>{const b=e.target.closest('button');if(!b)return;pFmt=b.dataset.x;cfg.set('pFmt',pFmt);pint()};
  $('pCompartir').onclick=()=>exportarPuntos(false);$('pGuardar').onclick=()=>exportarPuntos(true);
  $('pBorrar').onclick=e=>{const b=e.target;if(!ptos.length)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tocá de nuevo para borrar todo';setTimeout(()=>{b.dataset.ok='';b.textContent='Borrar todos los puntos'},4000);return}
    ptos=[];guardarPtos();listarPtos();req();b.dataset.ok='';b.textContent='Borrar todos los puntos'};
  listarPtos()}
