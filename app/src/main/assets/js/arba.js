/* Visor DXF · Búsqueda de parcelas en ARBA por partido-partida
   Fuente: geoservicio WFS público de ARBA (capa idera:Parcela, atributo pda = partido 3 dígitos + partida 6 dígitos). */
const ARBA_WFS='https://geo.arba.gov.ar/geoserver/idera/wfs';
let arba=null; // {pda,cca,tpa,ara,n,rings:[[[lon,lat]..]],c:[lat,lon],xy}

/* pedidos HTTP: en la app los hace Android (sin problemas de CORS); en el navegador, fetch */
const httpCb={};let httpN=0;
window.__http=(id,code,b64)=>{const f=httpCb[id];delete httpCb[id];if(!f)return;let t='';
  try{const b=atob(b64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);t=new TextDecoder().decode(a)}catch{}f(code,t)};
function httpGet(url){return new Promise((res,rej)=>{
  const err=c=>new Error(c?'el servidor respondió '+c:'sin conexión a internet');
  if(window.Android&&Android.http){const id='h'+(++httpN);httpCb[id]=(c,t)=>c>=200&&c<300?res(t):rej(err(c));Android.http(url,id)}
  else fetch(url).then(r=>r.ok?r.text():Promise.reject(err(r.status))).then(res,e=>rej(e.message?e:err(0)))})}

function parsePda(s){s=s.trim();const p=s.split(/[^0-9]+/).filter(Boolean);
  if(p.length===2&&p[0].length<=3&&p[1].length<=6)return p[0].padStart(3,'0')+p[1].padStart(6,'0');
  if(p.length===1&&p[0].length===9)return p[0];
  return null}
const pdaTxt=p=>p.slice(0,3)+'-'+p.slice(3);
function gms(v,pos,neg){const h=v<0?neg:pos;v=Math.abs(v);let d=Math.floor(v),m=Math.floor((v-d)*60),s=((v-d)*60-m)*60;
  if(s>=59.95){s=0;m++}if(m>=60){m=0;d++}return `${d}°${String(m).padStart(2,'0')}'${s.toFixed(1).padStart(4,'0')}" ${h}`}
function centroid(rings){let A=0,X=0,Y=0;for(const r of rings)for(let i=0;i<r.length-1;i++){const [x0,y0]=r[i],[x1,y1]=r[i+1],c=x0*y1-x1*y0;A+=c;X+=(x0+x1)*c;Y+=(y0+y1)*c}
  if(Math.abs(A)<1e-18){const p=rings[0];let sx=0,sy=0;for(const q of p){sx+=q[0];sy+=q[1]}return [sx/p.length,sy/p.length]}return [X/(3*A),Y/(3*A)]}
function sysNow(){return SYS.find(z=>z.id===sysId)||SYS[4]}
window.arbaReproj=()=>{if(!arba)return;const S=sysNow();arba.xy=arba.rings.map(r=>r.map(p=>S.f(p[1],p[0])));arbaShow();req()};

async function arbaBuscar(){const res=$('aRes'),pda=parsePda($('aIn').value);
  if(!pda){res.innerHTML='<p>Escribí el partido y la partida, por ejemplo <b>074-080368</b> (partido de 3 cifras, partida de 6).</p>';return}
  res.innerHTML=`<p>Buscando ${pdaTxt(pda)} en ARBA…</p>`;
  const url=`${ARBA_WFS}?service=WFS&version=1.1.0&request=GetFeature&typeName=idera:Parcela&outputFormat=application/json&srsName=EPSG:4326&maxFeatures=20&CQL_FILTER=${encodeURIComponent(`pda='${pda}'`)}`;
  try{const j=JSON.parse(await httpGet(url)),fs=(j.features||[]).filter(f=>f.geometry);
    if(!fs.length){res.innerHTML=`<p>ARBA no tiene una parcela dibujada con la partida <b>${pdaTxt(pda)}</b>. Revisá el número (en PH la partida puede no tener parcela propia en el catastro gráfico).</p>`;return}
    const f=fs[0],g=f.geometry,polys=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
    let rings=polys.map(p=>p[0]);
    if(rings[0][0][0]>rings[0][0][1])rings=rings.map(r=>r.map(p=>[p[1],p[0]])); // por si viene lat,long
    const c=centroid(rings),P=f.properties||{};
    arba={pda,cca:P.cca||'',tpa:P.tpa||'',ara:+P.ara1,n:fs.length,rings,c:[c[1],c[0]]};arbaReproj();
  }catch(e){res.innerHTML=`<p>No se pudo consultar ARBA: ${esc(e.message||e)}.</p>`}}

function arbaShow(){const a=arba,res=$('aRes'),[la,lo]=a.c,S=sysNow(),xy=a.xy[0].slice(0,-1);
  const dec=`${la.toFixed(6)}, ${lo.toFixed(6)}`,dm=`${gms(la,'N','S')} ${gms(lo,'E','O')}`;
  res.innerHTML=`<div class="kv"><b>Partida ${pdaTxt(a.pda)}</b>${a.tpa?' · '+esc(a.tpa):''}${isFinite(a.ara)?` · Sup. ${fmt(a.ara).replace(/0$/,'')} m²`:''}
    ${a.cca?`<br><small>Nomenclatura ${esc(a.cca)}</small>`:''}${a.n>1?`<br><small>ARBA devolvió ${a.n} polígonos: se muestra el primero.</small>`:''}</div>
    <div class="kv">Centro de la parcela (WGS84)<br><b>${dec}</b><br>${dm}</div>
    <div class="bt"><button id="aCp1">Copiar lat, long</button><button id="aCp2">Copiar en grados, min, seg</button></div>
    <div class="bt"><button id="aVer">Ver en el plano</button><button id="aIr">Ir con GPS</button><button id="aMap">Abrir en Maps</button></div>
    <p>Vértices en ${esc(S.n)} (se cambia en GPS):</p>
    <table>${xy.map((p,i)=>`<tr><td>V${i+1}</td><td>X ${fmt(p[0])}</td><td>Y ${fmt(p[1])}</td></tr>`).join('')}</table>
    <div class="bt"><button id="aCp3">Copiar vértices</button></div>
    <p>Es la cartografía catastral de ARBA: sirve como referencia, no reemplaza los datos de la mensura.</p>`;
  const cp=(id,t)=>{const b=$(id);b.onclick=()=>{let ok=false;try{if(window.Android&&Android.copy){Android.copy(t);ok=true}}catch{}
    const done=()=>{const o=b.textContent;b.textContent='Copiado';setTimeout(()=>b.textContent=o,1500)};
    if(ok)done();else{try{navigator.clipboard.writeText(t).then(done,()=>b.textContent='No se pudo copiar')}catch{b.textContent='No se pudo copiar'}}}};
  cp('aCp1',dec);cp('aCp2',dm);cp('aCp3',xy.map((p,i)=>`V${i+1}\t${fc(p[0])}\t${fc(p[1])}`).join('\n'));
  $('aVer').onclick=()=>{let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const r of a.xy)for(const p of r){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
    view.ox=(x0+x1)/2;view.oy=(y0+y1)/2;view.k=Math.min(W()/Math.max(x1-x0,1),H()/Math.max(y1-y0,1))*.5;$('ap').classList.remove('open');req()};
  $('aIr').onclick=()=>{const S=sysNow(),p=S.f(la,lo);sel=null;selRows=[];selV=[p[0],p[1],'centro parcela '+pdaTxt(a.pda)];
    out.innerHTML=`Destino: centro de la parcela ${pdaTxt(a.pda)}<br><b>X</b> ${fmt(p[0])} &nbsp; <b>Y</b> ${fmt(p[1])}`;
    if(!gpsOn)gpsSet(true);$('ap').classList.remove('open');updGL();req()};
  $('aMap').onclick=()=>{const u=`geo:${la.toFixed(6)},${lo.toFixed(6)}?q=${la.toFixed(6)},${lo.toFixed(6)}(Partida ${pdaTxt(a.pda)})`;
    try{if(window.Android&&Android.openUrl){Android.openUrl(u);return}}catch{}location.href=`https://maps.google.com/?q=${la.toFixed(6)},${lo.toFixed(6)}`}}

$('bArba').onclick=()=>{$('lay').classList.remove('open');$('gp').classList.remove('open');$('ap').classList.toggle('open')};
$('aClose').onclick=()=>$('ap').classList.remove('open');
$('aGo').onclick=arbaBuscar;
$('aIn').onkeydown=e=>{if(e.key==='Enter')arbaBuscar()};
