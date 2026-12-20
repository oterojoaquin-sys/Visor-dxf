/* Visor DXF · Otero — Proyecciones: Gauss-Krüger (POSGAR, Campo Inchauspe, meridiano propio) y UTM, directa e inversa */
function marc(p,a,e2){const e4=e2*e2,e6=e4*e2;return a*((1-e2/4-3*e4/64-5*e6/256)*p-(3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)+(15*e4/256+45*e6/1024)*Math.sin(4*p)-(35*e6/3072)*Math.sin(6*p))}
/* lat/long (grados) → E,N */
function tm(lat,lon,a,f,lon0,lat0,k0,FE,FN){const e2=f*(2-f),ep=e2/(1-e2),p=lat*DEG,sp=Math.sin(p),cp=Math.cos(p),tp=Math.tan(p);
  const N=a/Math.sqrt(1-e2*sp*sp),T=tp*tp,C=ep*cp*cp,A=(lon-lon0)*DEG*cp,M=marc(p,a,e2),M0=marc(lat0*DEG,a,e2);
  const x=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120);
  const y=k0*(M-M0+N*tp*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720));
  return [FE+x,FN+y]}
/* E,N → lat/long (grados) */
function itm(E,Nn,a,f,lon0,lat0,k0,FE,FN){const e2=f*(2-f),ep=e2/(1-e2),e4=e2*e2,e6=e4*e2;
  const M=marc(lat0*DEG,a,e2)+(Nn-FN)/k0,mu=M/(a*(1-e2/4-3*e4/64-5*e6/256)),r=Math.sqrt(1-e2),e1=(1-r)/(1+r);
  const p1=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+(151*e1**3/96)*Math.sin(6*mu)+(1097*e1**4/512)*Math.sin(8*mu);
  const s=Math.sin(p1),c=Math.cos(p1),t=Math.tan(p1),C1=ep*c*c,T1=t*t,N1=a/Math.sqrt(1-e2*s*s),R1=a*(1-e2)/Math.pow(1-e2*s*s,1.5),Dd=(E-FE)/(N1*k0);
  const lat=p1-(N1*t/R1)*(Dd*Dd/2-(5+3*T1+10*C1-4*C1*C1-9*ep)*Dd**4/24+(61+90*T1+298*C1+45*T1*T1-252*ep-3*C1*C1)*Dd**6/720);
  const lon=lon0*DEG+(Dd-(1+2*T1+C1)*Dd**3/6+(5-2*C1+28*T1-3*C1*C1+8*ep+24*T1*T1)*Dd**5/120)/c;
  return [lat/DEG,lon/DEG]}
function geo2xyz(la,lo,a,f){const e2=f*(2-f),p=la*DEG,l=lo*DEG,N=a/Math.sqrt(1-e2*Math.sin(p)**2);return [N*Math.cos(p)*Math.cos(l),N*Math.cos(p)*Math.sin(l),N*(1-e2)*Math.sin(p)]}
function xyz2geo(X,Y,Z,a,f){const e2=f*(2-f),r=Math.hypot(X,Y);let q=Math.atan2(Z,r*(1-e2));
  for(let i=0;i<6;i++){const n=a/Math.sqrt(1-e2*Math.sin(q)**2);q=Math.atan2(Z+e2*n*Math.sin(q),r)}return [q/DEG,Math.atan2(Y,X)/DEG]}
const WGS=[6378137,1/298.257223563],GRS=[6378137,1/298.257222101],INTL=[6378388,1/297];
/* Campo Inchauspe ↔ WGS84 (traslación de 3 parámetros) */
function wgs2ci(la,lo){const [X,Y,Z]=geo2xyz(la,lo,...WGS);return xyz2geo(X+148,Y-136,Z-90,...INTL)}
function ci2wgs(la,lo){const [X,Y,Z]=geo2xyz(la,lo,...INTL);return xyz2geo(X-148,Y+136,Z+90,...WGS)}

function mkTM(id,n,el,lon0,lat0,k0,FE,FN,ci){return {id,n,
  f:(la,lo)=>{if(ci)[la,lo]=wgs2ci(la,lo);return tm(la,lo,...el,lon0,lat0,k0,FE,FN)},
  inv:(E,N)=>{const g=itm(E,N,...el,lon0,lat0,k0,FE,FN);return ci?ci2wgs(g[0],g[1]):g}}}

/* "58 47 12,35", "58°47'12.35\" O", "-58,786764" → grados decimales. Sin signo se asume Oeste (Argentina). */
function leerAng(s){s=String(s).trim();if(!s)return NaN;const p=(s.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>parseFloat(x.replace(',','.')));
  if(!p.length)return NaN;const v=p[0]+(p[1]||0)/60+(p[2]||0)/3600;if(!(v<=180))return NaN;
  return /[Ee]\s*$/.test(s)&&!s.startsWith('-')?v:-v}

let SYS=[],sysId=cfg.get('sistema','pg5');
function perfiles(){return cfg.get('perfiles',[])}
function armarSistemas(){SYS=[];
  for(const p of perfiles())SYS.push(Object.assign(mkTM('u'+p.id,`${p.n} · GK meridiano ${gms(p.mc,'E','O')}`,GRS,p.mc,-90,p.k,p.fe,p.fn),{propio:p}));
  for(let z=1;z<=7;z++)SYS.push(mkTM('pg'+z,`Gauss-Krüger POSGAR – faja ${z} (meridiano ${-75+3*z}°)`,GRS,-75+3*z,-90,1,z*1e6+5e5,0));
  for(let z=1;z<=7;z++)SYS.push(mkTM('ci'+z,`Gauss-Krüger Campo Inchauspe – faja ${z}`,INTL,-75+3*z,-90,1,z*1e6+5e5,0,true));
  for(let z=18;z<=21;z++)SYS.push(mkTM('utm'+z,`UTM zona ${z} Sur (WGS84)`,WGS,-183+6*z,0,.9996,5e5,1e7));}
function sysNow(){return SYS.find(z=>z.id===sysId)||SYS.find(z=>z.id==='pg5')}
armarSistemas();
