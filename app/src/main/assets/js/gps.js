/* Visor DXF · Proyecciones (Gauss-Krüger, UTM) y GPS */
/* ---------- GPS y proyecciones ---------- */
function marc(p,a,e2){const e4=e2*e2,e6=e4*e2;return a*((1-e2/4-3*e4/64-5*e6/256)*p-(3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)+(15*e4/256+45*e6/1024)*Math.sin(4*p)-(35*e6/3072)*Math.sin(6*p))}
function tm(lat,lon,a,f,lon0,lat0,k0,FE,FN){const e2=f*(2-f),ep=e2/(1-e2),p=lat*DEG,sp=Math.sin(p),cp=Math.cos(p),tp=Math.tan(p);
  const N=a/Math.sqrt(1-e2*sp*sp),T=tp*tp,C=ep*cp*cp,A=(lon-lon0)*DEG*cp,M=marc(p,a,e2),M0=marc(lat0*DEG,a,e2);
  const x=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120);
  const y=k0*(M-M0+N*tp*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720));
  return [FE+x,FN+y]}
function wgs2ci(lat,lon){let a=6378137,f=1/298.257223563,e2=f*(2-f);const p=lat*DEG,l=lon*DEG,N=a/Math.sqrt(1-e2*Math.sin(p)**2);
  let X=N*Math.cos(p)*Math.cos(l)+148,Y=N*Math.cos(p)*Math.sin(l)-136,Z=N*(1-e2)*Math.sin(p)-90;
  a=6378388;f=1/297;e2=f*(2-f);const r=Math.hypot(X,Y);let q=Math.atan2(Z,r*(1-e2));
  for(let i=0;i<6;i++){const n=a/Math.sqrt(1-e2*Math.sin(q)**2);q=Math.atan2(Z+e2*n*Math.sin(q),r)}
  return [q/DEG,Math.atan2(Y,X)/DEG]}
const GRS=[6378137,1/298.257222101],INTL=[6378388,1/297],SYS=[];
for(let z=1;z<=7;z++)SYS.push({id:'pg'+z,n:`Gauss-Krüger POSGAR – faja ${z} (meridiano ${-75+3*z}°)`,f:(la,lo)=>tm(la,lo,...GRS,-75+3*z,-90,1,z*1e6+5e5,0)});
for(let z=1;z<=7;z++)SYS.push({id:'ci'+z,n:`Gauss-Krüger Campo Inchauspe – faja ${z}`,f:(la,lo)=>{const g=wgs2ci(la,lo);return tm(g[0],g[1],...INTL,-75+3*z,-90,1,z*1e6+5e5,0)}});
for(let z=18;z<=21;z++)SYS.push({id:'utm'+z,n:`UTM zona ${z} Sur (WGS84)`,f:(la,lo)=>tm(la,lo,6378137,1/298.257223563,-183+6*z,0,.9996,5e5,1e7)});
let sysId='pg5',gpsOn=false,gps=null,fix0=true,wid=null;try{sysId=localStorage.getItem('vdxf-sys')||sysId}catch{}
const gl=$('gl');
function updGL(){if(!gpsOn){gl.hidden=true;return}gl.hidden=false;
  if(!gps){gl.textContent='GPS: buscando señal…';return}
  let t=`<b>Mi posición</b> X ${fmt(gps.E)} · Y ${fmt(gps.N)} · ±${Math.round(gps.acc)} m`;
  if(selV){const dx=selV[0]-gps.E,dy=selV[1]-gps.N;t+=`<br>Hasta ${esc(selV[2])}: <b>${fmt(Math.hypot(dx,dy))} m</b> · rumbo ${dms(Math.atan2(dx,dy)/DEG)}`}
  if(D&&isFinite(D.bb[0])){const b=D.bb,far=Math.max(b[0]-gps.E,gps.E-b[2],b[1]-gps.N,gps.N-b[3]);if(far>50000)t+='<br>Tu posición cae lejos del plano: revisá el sistema o la faja, o el plano no está georreferenciado.'}
  gl.innerHTML=t}
window.__gps=(la,lo,acc)=>{const S=SYS.find(z=>z.id===sysId)||SYS[4];const [E,N]=S.f(la,lo);gps={E,N,acc,la,lo};
  if(fix0||$('gFol').checked){fix0=false;view.ox=E;view.oy=N}updGL();req()};
window.__gpsErr=m=>{gl.hidden=false;gl.textContent=m};
function gpsSet(on){gpsOn=on;$('bGps').setAttribute('aria-pressed',on);$('gOn').textContent=on?'Detener GPS':'Activar GPS';
  if(on){fix0=true;gps=null;try{if(window.Android&&Android.startGps)Android.startGps();
    else if(navigator.geolocation)wid=navigator.geolocation.watchPosition(p=>__gps(p.coords.latitude,p.coords.longitude,p.coords.accuracy),e=>__gpsErr('GPS no disponible: '+e.message),{enableHighAccuracy:true});
    else __gpsErr('Este dispositivo no tiene GPS disponible.')}catch(e){__gpsErr('GPS no disponible: '+e.message)}}
  else{try{if(window.Android&&Android.stopGps)Android.stopGps();if(wid!==null)navigator.geolocation.clearWatch(wid)}catch{}wid=null;gps=null}
  updGL();req()}
$('gSys').innerHTML=SYS.map(z=>`<option value="${z.id}"${z.id===sysId?' selected':''}>${z.n}</option>`).join('');
$('gSys').onchange=e=>{sysId=e.target.value;try{localStorage.setItem('vdxf-sys',sysId)}catch{}if(gps)__gps(gps.la,gps.lo,gps.acc);if(window.arbaReproj)arbaReproj()};
$('bGps').onclick=()=>{$('lay').classList.remove('open');$('ap').classList.remove('open');$('gp').classList.toggle('open')};
$('gClose').onclick=()=>$('gp').classList.remove('open');
$('gOn').onclick=()=>{gpsSet(!gpsOn);if(gpsOn)$('gp').classList.remove('open')};
$('gCtr').onclick=()=>{if(gps){view.ox=gps.E;view.oy=gps.N;req()}$('gp').classList.remove('open')};
