/* Visor DXF · Otero — Posición: GPS del celular o receptor RTK (South G3/G1) por Bluetooth o WiFi (NMEA),
   estado FIX/FLOAT, replanteo hacia el punto destino y sistemas de coordenadas con meridiano propio. */
let pos=null,posOn=false,fuente=cfg.get('fuente','cel'),rec={st:'',m:''},fix0=true,wid=null,gst=null,rmc=null,llego=false,ultimoGGA=0;
const CAL={'-1':['GPS celular','#2b7fff'],0:['Sin posición','#7a7a76'],1:['Autónomo','#e5484d'],2:['DGPS','#f5a524'],3:['PPS','#f5a524'],4:['RTK FIX','#30a46c'],5:['RTK FLOAT','#f5a524'],6:['Estimada','#e5484d'],7:['Manual','#7a7a76'],8:['Simulada','#7a7a76'],9:['SBAS','#f5a524']};
const calidad=q=>CAL[q]||['Calidad '+q,'#7a7a76'];
function colorPos(){return pos?calidad(pos.q)[1]:'#7a7a76'}

/* ---------- posición nueva (de cualquier fuente) ---------- */
function nuevaPos(la,lo,o){const [E,N]=sysNow().f(la,lo);const ant=numAR(cfg.get('antena','0'))||0;
  pos=Object.assign({la,lo,E,N,t:Date.now()},o);if(pos.h!=null)pos.h-=ant;
  if(fix0||cfg.get('seguir',false)){if(fix0&&D&&isFinite(D.bb[0])){const b=D.bb,lejos=Math.max(b[0]-E,E-b[2],b[1]-N,N-b[3])>50000;if(lejos)toast('Tu posición cae lejos del plano: revisá el sistema de coordenadas.',4500)}
    fix0=false;view.ox=E;view.oy=N}
  actualizarEstado();actualizarNav();if(window.promedioTick)promedioTick();req()}
function reproyectar(){if(pos){const [E,N]=sysNow().f(pos.la,pos.lo);pos.E=E;pos.N=N}if(window.arbaReproj)arbaReproj();actualizarEstado();actualizarNav();req()}

/* GPS del celular */
window.__gps=(la,lo,acc,hc)=>{if(!posOn||fuente!=='cel')return;nuevaPos(la,lo,{acc,hc,q:-1,src:'cel'})};
window.__gpsErr=m=>{rec={st:'error',m};actualizarEstado();pintarFuente()};
function celStart(){try{if(window.Android&&Android.startGps)Android.startGps();
  else if(navigator.geolocation)wid=navigator.geolocation.watchPosition(p=>__gps(p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.coords.altitude),e=>__gpsErr('GPS no disponible: '+e.message),{enableHighAccuracy:true});
  else __gpsErr('Este dispositivo no tiene GPS disponible.')}catch(e){__gpsErr('GPS no disponible: '+e.message)}}
function celStop(){try{if(window.Android&&Android.stopGps)Android.stopGps();if(wid!==null)navigator.geolocation.clearWatch(wid)}catch{}wid=null}

/* ---------- receptor RTK: NMEA ---------- */
function nmeaOk(l){const i=l.indexOf('*');if(i<0)return true;let c=0;for(let k=1;k<i;k++)c^=l.charCodeAt(k);return parseInt(l.slice(i+1,i+3),16)===c}
function ddm(v,h){if(!v)return NaN;const x=parseFloat(v),d=Math.floor(x/100);let r=d+(x-d*100)/60;return h==='S'||h==='W'?-r:r}
const nf=v=>v===''||v==null?null:parseFloat(v);
window.__nmea=txt=>{for(const s of String(txt).split('\n')){const l=s.trim();if(l[0]!=='$'||!nmeaOk(l))continue;
  const f=l.split('*')[0].split(','),t=f[0].slice(-3);
  if(t==='GST'){gst={t:Date.now(),la:nf(f[6]),lo:nf(f[7]),h:nf(f[8])}}
  else if(t==='RMC'){const v=nf(f[7]),c=nf(f[8]);rmc={t:Date.now(),v:v==null?0:v*.514444,c}}
  else if(t==='GGA'){if(!posOn||fuente==='cel')continue;ultimoGGA=Date.now();const q=parseInt(f[6]||'0',10);
    if(!q){pos=pos?Object.assign(pos,{q:0}):null;rec={st:'conectado',m:'Receptor conectado, todavía sin posición.'};actualizarEstado();continue}
    const la=ddm(f[2],f[3]),lo=ddm(f[4],f[5]);if(!isFinite(la+lo))continue;
    const g=gst&&Date.now()-gst.t<5000&&gst.la!=null&&gst.lo!=null?gst:null;
    nuevaPos(la,lo,{q,sat:nf(f[7]),hdop:nf(f[8]),h:nf(f[9]),sep:nf(f[11]),age:nf(f[13]),acc:g?Math.hypot(g.la,g.lo):null,accV:g?g.h:null,src:fuente})}}};
window.__recep=(st,m)=>{rec={st,m};if(st!=='conectado'&&pos&&pos.src!=='cel')pos.q=0;actualizarEstado();pintarFuente();req()};
function recConectar(){if(!enApp()){__recep('error','La conexión con el receptor funciona solo en la app del celular.');return}
  if(fuente==='bt'){const a=cfg.get('btAddr','');if(!a){__recep('error','Elegí primero el receptor en la lista.');return}Android.rxConnect('bt',a,0)}
  else{const h=$('wHost').value.trim(),p=parseInt($('wPort').value,10);if(!h||!(p>0)){__recep('error','Completá la IP y el puerto del receptor.');return}
    cfg.set('wHost',h);cfg.set('wPort',p);Android.rxConnect('tcp',h,p)}}
function recCerrar(){try{if(enApp())Android.rxClose()}catch{}}
/* aviso si deja de llegar NMEA */
setInterval(()=>{if(posOn&&fuente!=='cel'&&rec.st==='conectado'&&ultimoGGA&&Date.now()-ultimoGGA>6000){rec.m='No llegan datos del receptor. ¿Está activada la salida NMEA (GGA)?';actualizarEstado()}},3000);

function posActivar(on){posOn=on;fix0=true;pos=null;llego=false;rec={st:'',m:''};ultimoGGA=0;
  celStop();recCerrar();
  if(on){if(fuente==='cel')celStart();else recConectar();
    try{if(window.Android&&Android.keepOn)Android.keepOn(cfg.get('pantalla',true))}catch{}}
  else try{if(window.Android&&Android.keepOn)Android.keepOn(false)}catch{}
  $('tbPos').setAttribute('aria-pressed',on);$('fCentro').hidden=!on;
  pintarFuente();actualizarEstado();actualizarNav();req()}

/* ---------- franja de estado y replanteo ---------- */
function actualizarEstado(){if(pantalla==='br')brCoord();const e=$('est');if(!posOn){e.hidden=true;return}e.hidden=false;
  const q=$('estQ'),t=$('estTx');
  if(!pos||pos.q===0){q.textContent=fuente==='cel'?'GPS':'RTK';q.style.background='#7a7a76';
    t.textContent=rec.m||(fuente==='cel'?'Buscando señal del GPS…':rec.st==='conectando'?'Conectando con el receptor…':'Esperando posición del receptor…');return}
  const [n,c]=calidad(pos.q);q.textContent=n;q.style.background=c;
  const pr=pos.acc!=null?`±${pos.acc<1?fmtN(pos.acc,3):fmtN(pos.acc,1)} m`:'';
  t.innerHTML=[pos.sat!=null?pos.sat+' sat':'',pr,pos.age!=null&&pos.src!=='cel'?`corr. ${fmtN(pos.age,0)} s`:'',
    `X ${fmt(pos.E)} · Y ${fmt(pos.N)}${pos.h!=null?' · Z '+fmt(pos.h):''}`].filter(Boolean).join(' · ')+(rec.m&&rec.st!=='conectado'?' · '+esc(rec.m):'')}
function actualizarNav(){const nv=$('nav');if(!posOn||!pos||!selV||pos.q===0){nv.hidden=true;nv.classList.remove('llego');return}
  nv.hidden=false;const dx=selV[0]-pos.E,dy=selV[1]-pos.N,d=Math.hypot(dx,dy),az=Math.atan2(dx,dy)/DEG;
  const tol=numAR(cfg.get('tol','0,05'))||.05,dd=d<10?fmtN(d,3):d<1000?fmtN(d,2):fmtN(d/1000,3)+' k';
  let rel='';if(rmc&&Date.now()-rmc.t<3000&&rmc.v>.4&&rmc.c!=null){const a=(az-rmc.c)*DEG,ad=d*Math.cos(a),de=d*Math.sin(a);
    rel=`<br>${fmtN(Math.abs(ad),2)} m ${ad>=0?'adelante':'atrás'} · ${fmtN(Math.abs(de),2)} m a la ${de>=0?'derecha':'izquierda'}`}
  $('navTx').innerHTML=`<div class="s">Hasta <b>${esc(selV[2]||'destino')}</b></div><div class="d">${dd} m</div>
    <div class="s">Az ${dms(az)} · ${fmtN(Math.abs(dy),3)} m al ${dy>=0?'Norte':'Sur'} · ${fmtN(Math.abs(dx),3)} m al ${dx>=0?'Este':'Oeste'}${rel}</div>`;
  $('navFl').querySelector('svg').style.transform=`rotate(${az}deg)`;
  const ok=d<=tol;nv.classList.toggle('llego',ok);
  if(ok&&!llego){llego=true;toast('Llegaste al punto');try{if(window.Android&&Android.vibrate)Android.vibrate(400);else if(navigator.vibrate)navigator.vibrate(400)}catch{}}
  else if(d>tol*1.5)llego=false}

/* ---------- panel Posición ---------- */
function pintarFuente(){for(const b of $('fuente').children)b.setAttribute('aria-pressed',b.dataset.f===fuente);
  $('fCel').hidden=fuente!=='cel';$('fBt').hidden=fuente!=='bt';$('fWifi').hidden=fuente!=='wifi';
  $('posOn').textContent=posOn?'Detener posición':fuente==='cel'?'Activar GPS del celular':'Conectar receptor';
  const st=$('recSt');let t='';
  if(fuente==='bt'){const n=cfg.get('btName','');t=n?`Receptor elegido: <b>${esc(n)}</b>`:'Todavía no elegiste un receptor.'}
  if(posOn&&rec.m)t+=(t?'<br>':'')+esc(rec.m);
  st.innerHTML=t}
function listarBt(){const L=$('btLista');if(!enApp()){L.innerHTML='<p class="nota">Disponible solo en la app del celular.</p>';return}
  const r=Android.btList();
  if(r==='PERMISO'){L.innerHTML='<p class="nota">Aceptá el permiso de "Dispositivos cercanos" y volvé a tocar el botón.</p>';return}
  if(r==='SIN_BT'){L.innerHTML='<p class="nota">Este celular no tiene Bluetooth.</p>';return}
  if(r==='APAGADO'){L.innerHTML='<p class="nota">El Bluetooth está apagado: activalo y volvé a intentar.</p>';return}
  let ds=[];try{ds=JSON.parse(r)}catch{}
  if(!ds.length){L.innerHTML='<p class="nota">No hay equipos vinculados. Vinculá el receptor en Ajustes → Bluetooth.</p>';return}
  ds.sort((a,b)=>(/south|g[1-9]|galaxy|^[0-9]{6,}/i.test(b.name)?1:0)-(/south|g[1-9]|galaxy|^[0-9]{6,}/i.test(a.name)?1:0));
  L.innerHTML=ds.map((d,i)=>`<div><div><b>${esc(d.name||'Sin nombre')}</b><br><small>${esc(d.addr)}</small></div><button class="chico" data-i="${i}">${d.addr===cfg.get('btAddr','')?'Elegido':'Elegir'}</button></div>`).join('');
  L.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=ds[+b.dataset.i];cfg.set('btAddr',d.addr);cfg.set('btName',d.name||d.addr);listarBt();pintarFuente();
    if(posOn){posActivar(false);posActivar(true)}}}
window.__btPerm=()=>listarBt();

function pintarSistemas(){armarSistemas();const s=$('gSys');
  s.innerHTML=SYS.map(z=>`<option value="${z.id}"${z.id===sysNow().id?' selected':''}>${esc(z.n)}</option>`).join('');
  const P=perfiles();$('misSis').innerHTML=P.length?P.map(p=>`<div><div><b>${esc(p.n)}</b><br><small>Meridiano ${gms(p.mc,'E','O')} · FE ${fmtN(p.fe,0)} · FN ${fmtN(p.fn,0)} · k ${p.k}</small></div><button class="chico" data-b="${p.id}">Borrar</button></div>`).join(''):'';
  $('misSis').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Seguro?';return}
    cfg.set('perfiles',perfiles().filter(p=>String(p.id)!==b.dataset.b));if(sysId==='u'+b.dataset.b){sysId='pg5';cfg.set('sistema',sysId)}pintarSistemas();reproyectar()}}
function guardarSistema(){const n=$('sNom').value.trim()||'Mi sistema',mc=leerAng($('sMc').value),fe=numAR($('sFe').value),fn=numAR($('sFn').value),k=numAR($('sK').value);
  if(!isFinite(mc)||Math.abs(mc)<50||Math.abs(mc)>75){toast('Revisá el meridiano central (ej. 58 47 12,35).');return}
  if(!isFinite(fe)||!isFinite(fn)||!(k>0)){toast('Revisá falso Este, falso Norte y escala.');return}
  const id=Date.now()%1e9;cfg.set('perfiles',[...perfiles(),{id,n,mc,fe,fn,k}]);sysId='u'+id;cfg.set('sistema',sysId);
  $('sNom').value='';$('sMc').value='';$('nuevoSis').open=false;pintarSistemas();reproyectar();toast('Sistema guardado y elegido')}

function iniciarPosicion(){
  $('fuente').onclick=e=>{const b=e.target.closest('button');if(!b)return;const on=posOn;if(on)posActivar(false);fuente=b.dataset.f;cfg.set('fuente',fuente);pintarFuente();if(fuente==='bt'&&!cfg.get('btAddr',''))listarBt()};
  $('btBuscar').onclick=listarBt;
  $('wHost').value=cfg.get('wHost','');$('wPort').value=cfg.get('wPort','')||'';
  $('wWeb').onclick=()=>{const h=$('wHost').value.trim();if(!h){toast('Escribí la IP del receptor.');return}cfg.set('wHost',h);
    const u='http://'+h.replace(/^https?:\/\//,'');try{if(window.Android&&Android.openUrl){Android.openUrl(u);return}}catch{}window.open(u)};
  $('posOn').onclick=()=>{posActivar(!posOn);if(posOn&&fuente==='cel')cerrarHojas()};
  $('gSys').onchange=e=>{sysId=e.target.value;cfg.set('sistema',sysId);reproyectar()};
  $('sGuardar').onclick=guardarSistema;
  $('sAqui').onclick=()=>{if(!pos){toast('Activá la posición primero (parado sobre la base).');return}$('sMc').value=gms(pos.lo,'E','O');if(!$('sNom').value)$('sNom').value='Base '+new Date().toLocaleDateString('es-AR')};
  const ck=(id,k,d,f)=>{const e=$(id);e.checked=cfg.get(k,d);e.onchange=()=>{cfg.set(k,e.checked);if(f)f()}};
  ck('oSeguir','seguir',false);ck('oPantalla','pantalla',true,()=>{if(posOn)try{Android.keepOn(cfg.get('pantalla',true))}catch{}});
  const tx=(id,k,d)=>{const e=$(id);e.value=cfg.get(k,d);e.onchange=()=>{cfg.set(k,e.value);actualizarNav()}};
  tx('oAnt','antena','0');tx('oTol','tol','0,05');
  $('fCentro').onclick=()=>{if(pos){view.ox=pos.E;view.oy=pos.N;req()}};
  pintarSistemas();pintarFuente()}
