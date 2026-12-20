/* Visor DXF · Otero — Fondo satelital / calles debajo del plano.
   Cada mosaico (Web Mercator) se ubica pasando sus esquinas lat/long al sistema del plano. */
const FONDOS={
  sat:{url:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,max:19,attr:'Imagen: Esri, Maxar, Earthstar Geographics'},
  osm:{url:(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`,max:19,attr:'© OpenStreetMap'}};
let fondo=cfg.get('fondo',''),fondoOp=cfg.get('fondoOp',80);
const teja=new Map(); // clave → {img,ok,t}
function tejaGet(b,z,x,y,crear){const k=b+z+'/'+x+'/'+y;let t=teja.get(k);
  if(!t&&crear){const img=new Image();t={img,ok:false,t:Date.now()};img.onload=()=>{t.ok=true;req()};img.onerror=()=>{t.err=true};img.src=FONDOS[b].url(z,x,y);teja.set(k,t);
    if(teja.size>600){let n=0;for(const kk of teja.keys()){teja.delete(kk);if(++n>150)break}}}
  if(t)t.t=Date.now();return t}
const lon2x=(lo,n)=>(lo+180)/360*n,lat2y=(la,n)=>(1-Math.log(Math.tan(la*DEG)+1/Math.cos(la*DEG))/Math.PI)/2*n;
const x2lon=(x,n)=>x/n*360-180,y2lat=(y,n)=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/DEG;

function dibujarFondo(){const b=fondo&&FONDOS[fondo];$('attr').hidden=!b;if(!b)return;$('attr').textContent=b.attr;
  const S=sysNow(),w=W(),h=H();let la0=90,la1=-90,lo0=180,lo1=-180;
  for(const [px,py] of [[0,0],[w,0],[0,h],[w,h],[w/2,0],[w/2,h],[0,h/2],[w,h/2]]){const g=S.inv(wx(px),wy(py));if(!isFinite(g[0]+g[1]))return;
    la0=Math.min(la0,g[0]);la1=Math.max(la1,g[0]);lo0=Math.min(lo0,g[1]);lo1=Math.max(lo1,g[1])}
  if(la0<-85||la1>85||lo1-lo0>40)return;
  const lat=(la0+la1)/2,res=1/view.k; // metros por píxel de pantalla
  let z=Math.round(Math.log2(156543.034*Math.cos(lat*DEG)/res*Math.min(dpr,2)/1.0)-.3);z=Math.max(2,Math.min(b.max,z));
  let n=2**z,x0=Math.floor(lon2x(lo0,n)),x1=Math.floor(lon2x(lo1,n)),y0=Math.floor(lat2y(la1,n)),y1=Math.floor(lat2y(la0,n));
  while((x1-x0+1)*(y1-y0+1)>90&&z>2){z--;n=2**z;x0=Math.floor(lon2x(lo0,n));x1=Math.floor(lon2x(lo1,n));y0=Math.floor(lat2y(la1,n));y1=Math.floor(lat2y(la0,n))}
  ctx.save();ctx.globalAlpha=fondoOp/100;ctx.imageSmoothingQuality='high';
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
    const p=(xx,yy)=>{const e=S.f(y2lat(yy,n),x2lon(xx,n));return [sx(e[0]),sy(e[1])]};
    const A=p(x,y),B=p(x+1,y),C=p(x,y+1);
    let t=tejaGet(fondo,z,x,y,true),img=null,s=[0,0,256];
    if(t&&t.ok)img=t.img;else for(let dz=1;dz<=5&&z-dz>=0;dz++){const f=2**dz,pt=tejaGet(fondo,z-dz,x>>dz,y>>dz,false);
      if(pt&&pt.ok){img=pt.img;s=[(x%f)*256/f,(y%f)*256/f,256/f];break}}
    if(!img)continue;
    ctx.setTransform(dpr*(B[0]-A[0])/256,dpr*(B[1]-A[1])/256,dpr*(C[0]-A[0])/256,dpr*(C[1]-A[1])/256,dpr*A[0],dpr*A[1]);
    ctx.drawImage(img,s[0],s[1],s[2],s[2],-.3,-.3,256.6,256.6)}
  ctx.restore();ctx.setTransform(dpr,0,0,dpr,0,0)}
