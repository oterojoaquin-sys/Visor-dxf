/* Visor DXF · Otero — Fotos del plano (ortofotos insertadas en el DXF)
   El DXF guarda dónde va la foto (entidad IMAGE) y el nombre del archivo (IMAGEDEF); la foto es un archivo aparte.
   En la app la foto se pide en mosaicos de 512 px con niveles de detalle (Fotos.java); en un navegador se usa entera. */
const FT=512;
const fotos=new Map();      // clave → {id,n,w,h,max,mundo,img}
const fotoAlias=new Map();  // nombre que pide el plano → clave de la foto elegida a mano
let fotoOp=cfg.get('fotoOp',100),fotoEspera=null;
const nomArch=s=>String(s).trim().split(/[\\/]/).pop();
const claveF=s=>nomArch(s).toLowerCase().normalize('NFC');
const sinCopia=k=>k.replace(/ ?\(\d+\)(?=\.[^.]+$)/,'').replace(/\.jpeg$/,'.jpg');
function fotoDe(im){const k=claveF(im.n);let f=fotos.get(fotoAlias.get(k))||fotos.get(k);
  if(!f)for(const [q,v] of fotos)if(sinCopia(q)===sinCopia(k)){f=v;break}return f||null}
/* lista de fotos que tiene cargadas la app; las que siguen siendo las mismas no se tocan */
function leerFotos(){if(!(window.Android&&Android.fotos))return;let l=[];try{l=JSON.parse(Android.fotos())}catch{}
  const ids=new Set(l.map(f=>f.id));for(const [k,f] of fotos)if(f.id&&!ids.has(f.id))fotos.delete(k);
  for(const f of l){const k=claveF(f.n),v=fotos.get(k);if(!v||v.id!==f.id)fotos.set(k,f);else if(f.mundo)v.mundo=f.mundo}}

/* ---------- entidad IMAGE → posición en el plano ---------- */
/* A = [Ux,Uy,Vx,Vy,x0,y0]: píxel (columna desde la izquierda, fila desde abajo) → coordenadas del plano */
function imagenDe(r,m,defs,lo,I){const h=str(r,340).trim(),d=defs.get(h)||{n:'',w:0,h:0};
  const w=num(r,13)||d.w,hh=num(r,23)||d.h;if(!(w>0&&hh>0))return null;
  const A=mul(m,[num(r,11),num(r,21),num(r,12),num(r,22),num(r,10),num(r,20)]);
  let clip=null;if(num(r,280,0)===1){const X=all(r,14),Y=all(r,24);
    if(num(r,71,1)===1&&X.length>1){const a=Math.min(X[0],X[1])+.5,b=Math.max(X[0],X[1])+.5,c=Math.min(Y[0],Y[1])+.5,e=Math.max(Y[0],Y[1])+.5;if(a>.6||c>.6||b<w-.6||e<hh-.6)clip=[a,c,b,c,b,e,a,e]}
    else if(X.length>2){clip=[];X.forEach((x,i)=>clip.push(x+.5,Y[i]+.5))}}
  const im={A,w,h:hh,n:nomArch(d.n)||'imagen',clip,lo,I,ver:(num(r,70,1)&1)===1};im.b=cajaIm(im);return isFinite(im.b[0]+im.b[1]+im.b[2]+im.b[3])?im:null}
/* píxel (x desde la izquierda, y desde ARRIBA) → plano */
const pixIm=(im,x,y)=>{const a=im.A,q=im.h-y;return [a[0]*x+a[2]*q+a[4],a[1]*x+a[3]*q+a[5]]};
function cajaIm(im){const p=[[0,0],[im.w,0],[im.w,im.h],[0,im.h]].map(c=>pixIm(im,c[0],c[1]));
  return [Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]}

/* ---------- mosaicos ---------- */
const teselas=new Map(),MAXTES=130;
function tesela(f,L,x,y,crear){const k=f.id+'/'+L+'/'+x+'/'+y;let t=teselas.get(k);
  if(t){teselas.delete(k);if(!(t.err&&crear&&Date.now()-t.t>3000)){teselas.set(k,t);return t}t=null}
  if(!crear)return null;
  const img=new Image();t={img,ok:false,t:Date.now()};img.onload=()=>{t.ok=true;req()};img.onerror=()=>{t.err=true;t.t=Date.now()};
  img.src='https://foto.visordxf/'+k;teselas.set(k,t);
  while(teselas.size>MAXTES){const q=teselas.keys().next().value;teselas.get(q).img.src='';teselas.delete(q)}
  return t}

/* Dibuja las fotos de un espacio (modelo o layout), debajo de las líneas. cj = caja visible en coordenadas del plano */
function pintarFotos(S,ox,oy,k,w,h,fg,fz,cj){if(!S.fotos||!S.fotos.length)return;const hw=w/2,hh=h/2;
  for(const im of S.fotos){const b=im.b;if(!im.ver||!im.lo.on||(fz&&fz.has(im.lo.name))||b[2]<cj[0]||b[0]>cj[2]||b[3]<cj[1]||b[1]>cj[3])continue;
    const f=fotoDe(im),P=(x,y)=>{const q=pixIm(im,x,y);return [(q[0]-ox)*k+hw,hh-(q[1]-oy)*k]};
    if(!f){marcoFoto(im,P,fg);continue}
    ctx.save();ctx.globalAlpha=fotoOp/100;ctx.imageSmoothingQuality='high';
    if(im.clip){ctx.beginPath();for(let i=0;i<im.clip.length;i+=2){const p=P(im.clip[i],im.clip[i+1]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])}ctx.closePath();ctx.clip()}
    /* píxeles del archivo → pantalla (el archivo puede tener otra resolución que la anotada en el DXF) */
    const rx=im.w/f.w,ry=im.h/f.h,O=P(0,0),X=P(im.w,0),Y=P(0,im.h),a=(X[0]-O[0])/f.w,bb=(X[1]-O[1])/f.w,c=(Y[0]-O[0])/f.h,d=(Y[1]-O[1])/f.h,det=a*d-bb*c;
    if(Math.abs(det)<1e-18){ctx.restore();continue}
    const s=Math.sqrt(Math.abs(det))*dpr,ex=Math.min(.6/s,FT); // solape de medio píxel para que no se vean juntas
    const pon=(img,x,y,ww,hhh)=>{const p=P(x*rx,y*ry);ctx.save();ctx.transform(a,bb,c,d,p[0],p[1]);ctx.drawImage(img,0,0,ww+ex,hhh+ex);ctx.restore()};
    if(f.img){pon(f.img,0,0,f.w,f.h);ctx.restore();continue}
    /* parte visible, en píxeles del archivo */
    let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const [cx,cy] of [[cj[0],cj[1]],[cj[2],cj[1]],[cj[0],cj[3]],[cj[2],cj[3]]]){const dx=(cx-ox)*k+hw-O[0],dy=hh-(cy-oy)*k-O[1],u=(dx*d-dy*c)/det,v=(dy*a-dx*bb)/det;
      x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
    x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(f.w-1e-6,x1);y1=Math.min(f.h-1e-6,y1);if(x1<=x0||y1<=y0){ctx.restore();continue}
    let L=Math.max(0,Math.min(f.max,Math.round(Math.log2(1/s)))),z=FT*2**L;
    while(L<f.max&&(Math.floor(x1/z)-Math.floor(x0/z)+1)*(Math.floor(y1/z)-Math.floor(y0/z)+1)>70){L++;z*=2}
    const base=tesela(f,f.max,0,0,true),q=2**L;
    const faltan=[],listas=[];
    for(let y=Math.floor(y0/z);y<=Math.floor(y1/z);y++)for(let x=Math.floor(x0/z);x<=Math.floor(x1/z);x++){const t=tesela(f,L,x,y,true);(t.ok?listas:faltan).push([t,x,y])}
    /* mientras llega el detalle, se ve el nivel más general que ya esté */
    if(faltan.length&&base.ok){pon(base.img,0,0,f.w,f.h);const ya=new Set();
      for(let dz=Math.min(4,f.max-L);dz>=1;dz--)for(const [,x,y] of faltan){const X2=x>>dz,Y2=y>>dz,kk=dz+'/'+X2+'/'+Y2;if(ya.has(kk))continue;ya.add(kk);
        const t=tesela(f,L+dz,X2,Y2,false),zz=z*2**dz;if(t&&t.ok)pon(t.img,X2*zz,Y2*zz,Math.min(zz,f.w-X2*zz),Math.min(zz,f.h-Y2*zz))}}
    for(const [t,x,y] of listas)pon(t.img,x*z,y*z,Math.min(z,f.w-x*z),Math.min(z,f.h-y*z));
    ctx.restore()}}
/* La foto no está en el celular: se marca su contorno con el nombre */
function marcoFoto(im,P,fg){const c=[P(0,0),P(im.w,0),P(im.w,im.h),P(0,im.h)];ctx.save();ctx.strokeStyle=ctx.fillStyle=fg;ctx.globalAlpha=.55;ctx.lineWidth=1;ctx.setLineDash([8,6]);
  ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.stroke();
  if(Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])>120){ctx.font='13px system-ui,Arial,sans-serif';ctx.textBaseline='bottom';ctx.fillText('Falta la foto: '+im.n,c[0][0]+4,c[0][1]-4)}ctx.restore()}

/* ---------- foto con archivo de ubicación (.jgw) sin estar insertada en el DXF ---------- */
function deMundo(f,M){const v=String(f.mundo).trim().split(/\s+/).map(s=>parseFloat(s.replace(',','.')));if(v.length<6||v.slice(0,6).some(q=>!isFinite(q)))return null;
  const [a,d,b,e,c,g]=v,lo={name:'FOTO '+f.n,color:'FG',on:true,n:1};
  /* v da el centro del píxel de arriba a la izquierda; se pasa a la esquina de abajo a la izquierda */
  const x0=c-a/2-b/2+b*f.h,y0=g-d/2-e/2+e*f.h;
  const im={A:[a,d,-b,-e,x0,y0],w:f.w,h:f.h,n:f.n,clip:null,lo,ver:true,mundo:true,I:null};im.b=cajaIm(im);return im}
function sumarMundo(){let n=0;if(!D)return 0;let M=D.paper?D.model:D;
  for(const f of fotos.values()){if(!f.mundo||M.fotos.some(i=>claveF(i.n)===claveF(f.n)))continue;const im=deMundo(f,M);if(!im)continue;
    const b=M.bb,lejos=!isFinite(b[0])||im.b[0]>b[2]||im.b[2]<b[0]||im.b[1]>b[3]||im.b[3]<b[1];
    if(lejos){load('0\nEOF',f.n);M=D;msg('')}
    M.fotos.push(im);M.layers.set(im.lo.name,im.lo);const q=M.bb;for(const i of [0,1])q[i]=Math.min(q[i],im.b[i]);for(const i of [2,3])q[i]=Math.max(q[i],im.b[i]);n++;if(lejos)fit()}
  return n}

/* ---------- avisos y panel ---------- */
const fotosPlano=()=>{if(!D)return [];const M=D.paper?D.model:D;return [...M.fotos,...(M.layouts||[]).flatMap(l=>l.fotos||[])]};
const fotosFaltan=()=>[...new Map(fotosPlano().filter(i=>!fotoDe(i)).map(i=>[claveF(i.n),i])).values()];
function elegirFoto(n){fotoEspera=n||null;$('file').click()}
function avisoFotos(){const fl=fotosFaltan(),t=fotosPlano(),e=$('fotoSt');
  e.textContent=!t.length?'Este plano no tiene fotos insertadas.':fl.length?'Falta: '+fl.map(i=>i.n).join(', ')+'.':t.length===1?'Se ve '+t[0].n+'.':`Se ven las ${t.length} fotos del plano.`;
  const b=$('bFalta');b.hidden=!fl.length;if(fl.length)b.firstElementChild.textContent='Falta la foto '+fl[0].n}
/* llegaron n fotos nuevas; conPlano = venían junto con un plano */
window.__fotos=(n,conPlano)=>{irA('visor');leerFotos();msg('');const antes=fotosFaltan();let aviso='';
  if(!conPlano&&n===1&&antes.length&&![...fotosPlano()].some(i=>fotoDe(i)===ultimaFoto())){const u=ultimaFoto(),im=antes.find(i=>i.n===fotoEspera)||(antes.length===1?antes[0]:null);
    if(im&&u&&!u.mundo){const p=(u.w/u.h)/(im.w/im.h);if(Math.abs(p-1)<.02){fotoAlias.set(claveF(im.n),claveF(u.n))}
      else aviso=`La foto ${u.n} no tiene la misma proporción que ${im.n}: no es la del plano.`}}
  fotoEspera=null;const m=conPlano?0:sumarMundo();layList();avisoFotos();req();
  if(aviso)toast(aviso,5000);else if(!conPlano){if(m)toast('Foto ubicada con su archivo de coordenadas.');
    else if(!fotosPlano().some(i=>fotoDe(i)))toast('Esa foto no trae ubicación: abrila junto con el DXF que la tiene insertada o con su archivo .jgw.',6000)}};
const ultimaFoto=()=>[...fotos.values()].pop();
window.__recibirErr=t=>{if(pantalla==='pdf'){$('pdAv').textContent=t;return}irA('visor');msg('');toast(t,5000)};
/* navegador de escritorio: la foto se usa entera */
async function fotoNavegador(file){const img=new Image();img.src=URL.createObjectURL(file);await img.decode();fotos.set(claveF(file.name),{id:'',n:file.name,w:img.naturalWidth,h:img.naturalHeight,max:0,img})}
function iniciarFotos(){$('fotoOp').value=fotoOp;$('fotoOp').oninput=e=>{fotoOp=+e.target.value;cfg.set('fotoOp',fotoOp);req()};
  $('bFoto').onclick=()=>{const f=fotosFaltan()[0];elegirFoto(f&&f.n)};$('bFaltaE').onclick=()=>{const f=fotosFaltan()[0];elegirFoto(f&&f.n)};$('bFaltaX').onclick=()=>{$('bFalta').hidden=true}}
