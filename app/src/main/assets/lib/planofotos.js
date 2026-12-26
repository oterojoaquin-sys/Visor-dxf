/* Herramientas de agrimensura · Otero — Reconstruye un plano a partir de varias fotos. Corre en un hilo aparte (Worker) con OpenCV.
   Un plano es una hoja plana: cada foto se relaciona con la hoja por una homografía. Se buscan detalles en común entre fotos, se ajustan
   todas juntas por mínimos cuadrados (con la deformación de la lente como incógnita) y recién ahí se dibuja la hoja, una sola vez desde cada original. */
let cv=null,F=[],K1=0,RES=null;
/* tamaños (lado mayor en píxeles) a los que se buscan detalles y cuántos en cada uno: así una foto general engancha con las de cerca */
const ESC=[[2400,2600],[1200,1500],[600,700]];
const di=(t,o)=>postMessage({t,...o});
const inv3=m=>{const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return [A/D,(c*h-b*i)/D,(b*f-c*e)/D,B/D,(a*i-c*g)/D,(c*d-a*f)/D,C/D,(b*g-a*h)/D,(a*e-b*d)/D]};
const mul=(a,b)=>{const r=Array(9).fill(0);for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)r[i*3+j]+=a[i*3+k]*b[k*3+j];return r};
const nor=m=>m.map(v=>v/m[8]);
const ap=(m,x,y)=>{const w=m[6]*x+m[7]*y+m[8];return [(m[0]*x+m[1]*y+m[2])/w,(m[3]*x+m[4]*y+m[5])/w,w]};
/* coordenadas de cada foto: centradas y divididas por media diagonal, así todas las fotos hablan el mismo idioma */
const aN=(f,x,y)=>{const s=Math.hypot(f.w,f.h)/2;return [(x-f.w/2)/s,(y-f.h/2)/s]};
const matN=f=>{const s=Math.hypot(f.w,f.h)/2;return [1/s,0,-f.w/2/s,0,1/s,-f.h/2/s,0,0,1]};
/* lente: posición en la foto = posición ideal × (1 + k r²). Acá, el camino de vuelta */
const ideal=(p,k)=>{let x=p[0],y=p[1];if(k)for(let i=0;i<4;i++){const c=1+k*(x*x+y*y);x=p[0]/c;y=p[1]/c}return [x,y]};
const mat64=m=>cv.matFromArray(3,3,cv.CV_64F,m);

async function leer(blob,lado){const b=await createImageBitmap(blob),k=lado?Math.min(1,lado/Math.max(b.width,b.height)):1,w=Math.round(b.width*k),h=Math.round(b.height*k),c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});
  x.imageSmoothingQuality='high';x.drawImage(b,0,0,w,h);const W=b.width,H=b.height;b.close();return {d:x.getImageData(0,0,w,h),w:W,h:H,k:w/W}}
/* detalles de una foto, repartidos en una grilla para que no se amontonen en los textos */
async function detalles(f){const r=await leer(f.blob,ESC[0][0]);f.w=r.w;f.h=r.h;const im=cv.matFromImageData(r.d),g0=new cv.Mat();cv.cvtColor(im,g0,cv.COLOR_RGBA2GRAY);im.delete();const S=[],D=[],no=new cv.Mat();
  for(const [lado,cant] of ESC){const k=Math.min(1,lado/Math.max(g0.cols,g0.rows)),g=new cv.Mat();cv.resize(g0,g,new cv.Size(Math.round(g0.cols*k),Math.round(g0.rows*k)),0,0,cv.INTER_AREA);
    const orb=new cv.ORB(cant*3,1.2,3),kp=new cv.KeyPointVector(),ds=new cv.Mat();orb.detectAndCompute(g,no,kp,ds);const n=kp.size(),L=[];for(let i=0;i<n;i++){const p=kp.get(i);L.push([p.pt.x,p.pt.y,p.response,i])}
    L.sort((a,b)=>b[2]-a[2]);const G=new Map(),gx=12,gy=Math.max(4,Math.round(12*g.rows/g.cols)),tope=Math.ceil(cant*1.6/(gx*gy));let m=0;for(const p of L){if(m>=cant)break;const c=Math.floor(p[0]/g.cols*gx)+','+Math.floor(p[1]/g.rows*gy),q=G.get(c)||0;if(q>=tope)continue;G.set(c,q+1);m++;S.push(aN(f,(p[0]+.5)/k/r.k,(p[1]+.5)/k/r.k));D.push(ds.data.slice(p[3]*32,p[3]*32+32))}
    for(const m of [g,kp,ds,orb])m.delete()}
  f.p=S;f.d=new cv.Mat(S.length,32,cv.CV_8U);D.forEach((d,i)=>f.d.data.set(d,i*32));f.u=new Uint32Array(S.length*8);f.u.set(new Uint32Array(f.d.data.slice().buffer));f.t=tinta(g0);g0.delete();no.delete()}
/* la foto reducida a la tinta: solo trazos, sin papel ni sombras. Sirve para comprobar que un enlace es verdadero */
function tinta(g){const k=700/Math.max(g.cols,g.rows),a=new cv.Mat(),b=new cv.Mat(),e=cv.Mat.ones(9,9,cv.CV_8U);cv.resize(g,a,new cv.Size(Math.round(g.cols*k),Math.round(g.rows*k)),0,0,cv.INTER_AREA);cv.morphologyEx(a,b,cv.MORPH_CLOSE,e);cv.subtract(b,a,a);cv.GaussianBlur(a,a,new cv.Size(5,5),0);b.delete();e.delete();return a}
const matT=f=>{const s=Math.hypot(f.t.cols,f.t.rows)/2;return [1/s,0,-f.t.cols/2/s,0,1/s,-f.t.rows/2/s,0,0,1]};
/* parecido (de -1 a 1) de la tinta de dos fotos donde se pisan, con H que lleva de a → b */
function parecido(a,b,H){const M=mat64(mul(inv3(matT(b)),mul(H,matT(a)))),u=new cv.Mat(),v=new cv.Mat(),un=new cv.Mat(a.t.rows,a.t.cols,cv.CV_8U,new cv.Scalar(255)),z=new cv.Size(b.t.cols,b.t.rows),c=new cv.Scalar(0);cv.warpPerspective(a.t,u,M,z,cv.INTER_LINEAR,cv.BORDER_CONSTANT,c);cv.warpPerspective(un,v,M,z,cv.INTER_NEAREST,cv.BORDER_CONSTANT,c);
  let n=0,x=0,y=0,xx=0,yy=0,xy=0;const A=u.data,B=b.t.data,V=v.data;for(let i=0;i<V.length;i++)if(V[i]){const p=A[i],q=B[i];n++;x+=p;y+=q;xx+=p*p;yy+=q*q;xy+=p*q}for(const m of [M,u,v,un])m.delete();if(n<V.length*.02)return 0;const sx=xx/n-(x/n)**2,sy=yy/n-(y/n)**2;return sx<1||sy<1?0:(xy/n-x*y/n/n)/Math.sqrt(sx*sy)}
/* homografía entre dos fotos, si comparten hoja */
function cruzar(a,b){const m=new cv.DMatchVectorVector(),bf=new cv.BFMatcher(cv.NORM_HAMMING,false);bf.knnMatch(a.d,b.d,m,2);const M=[];for(let i=0;i<m.size();i++){const v=m.get(i);if(v.size()>1){const x=v.get(0),y=v.get(1);if(x.distance<70&&x.distance<.8*y.distance)M.push([x.queryIdx,x.trainIdx])}v.delete()}m.delete();bf.delete();
  if(M.length<14)return null;const r=ransac(M.map(([i,j])=>[a.p[i],b.p[j]]),.004,12);if(!r)return null;r.s=parecido(a,b,r.h);return r.s>.3?r:null}
function ransac(P,tol,min){const A=cv.matFromArray(P.length,1,cv.CV_32FC2,P.flatMap(q=>q[0])),B=cv.matFromArray(P.length,1,cv.CV_32FC2,P.flatMap(q=>q[1])),k=new cv.Mat();let H=null;try{H=cv.findHomography(A,B,cv.RANSAC,tol,k,4000,.999)}catch{}let R=null;
  if(H&&!H.empty()){const h=Array.from(H.data64F),I=P.filter((_,i)=>k.data[i]),x=I.map(q=>q[0][0]),y=I.map(q=>q[0][1]),ex=Math.max(...x)-Math.min(...x),ey=Math.max(...y)-Math.min(...y),det=h[0]*h[4]-h[1]*h[3];
    /* se descartan los casos de casualidad: pocos puntos, amontonados, espejados o con escalas imposibles */
    if(I.length>=min&&ex>.12&&ey>.12&&det>.01&&det<100)R={h:nor(h),p:I}}
  for(const m of [A,B,k])m.delete();if(H)H.delete();return R}

/* con las fotos ya ubicadas, vuelve a buscar coincidencias solo cerca de donde tienen que estar: aparecen muchas más, y en todos los pares que se pisan */
const pc=v=>{v-=v>>>1&0x55555555;v=(v&0x33333333)+(v>>>2&0x33333333);return (v+(v>>>4)&0xf0f0f0f)*0x1010101>>>24};
function guiado(a,b,Ha,Hb,rad,k){const M=mul(inv3(Hb),Ha),G=new Map(),c=rad,L=[];if(!b.g||b.gr!==rad){b.p.forEach((p,i)=>{const t=Math.floor(p[0]/c)*4096+Math.floor(p[1]/c);const v=G.get(t);v?v.push(i):G.set(t,[i])});b.g=G;b.gr=rad}
  const ay=b.h/Math.hypot(b.w,b.h),ax=b.w/Math.hypot(b.w,b.h);let en=0;for(let i=0;i<a.p.length;i++){const p=ideal(a.p[i],k),q=ap(M,p[0],p[1]);if(q[2]<=0)continue;const z=1+k*(q[0]*q[0]+q[1]*q[1]),x=q[0]*z,y=q[1]*z;if(Math.abs(x)>ax||Math.abs(y)>ay)continue;en++;
    const cx=Math.floor(x/c),cy=Math.floor(y/c);let m=99,m2=99,mj=-1;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const l=b.g.get((cx+u)*4096+cy+v);if(l)for(const j of l){const t=b.p[j];if((t[0]-x)**2+(t[1]-y)**2>rad*rad)continue;let d=0;for(let w=0;w<8;w++)d+=pc(a.u[i*8+w]^b.u[j*8+w]);if(d<m){if(mj>=0&&(b.p[mj][0]-t[0])**2+(b.p[mj][1]-t[1])**2>1e-5)m2=m;m=d;mj=j}else if(d<m2&&(b.p[mj][0]-t[0])**2+(b.p[mj][1]-t[1])**2>1e-5)m2=d}}
    if(mj>=0&&m<64&&m<.85*m2)L.push([a.p[i],b.p[mj]])}
  return en<40?null:L}

/* ---------- ver la hoja de frente ----------
   Una hoja plana vista por una cámara real tiene que dar ejes perpendiculares y de igual escala en todas las fotos a la vez.
   Con esa condición salen la perspectiva del plano común y la distancia focal, sin pedir ningún dato. */
function deFrente(ids,H){const V=ids.map(i=>inv3(H.get(i)));
  /* x = inclinación de la hoja respecto de la foto de referencia (dos ángulos) y logaritmo de la focal */
  const R=x=>{const a=Math.cos(x[0]),b=Math.sin(x[0]),c=Math.cos(x[1]),d=Math.sin(x[1]),f=Math.exp(x[2]);return [f*c,f*d*b,0,0,f*a,0,-d,c*b,1]};
  const F2=x=>{const r=R(x),f=Math.exp(x[2]),o=[];for(const v of V){const m=mul(v,r),a=[m[0]/f,m[3]/f,m[6]],b=[m[1]/f,m[4]/f,m[7]],A=a[0]*a[0]+a[1]*a[1]+a[2]*a[2],B=b[0]*b[0]+b[1]*b[1]+b[2]*b[2],s=Math.sqrt(A*B);o.push((a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/s,(A-B)/s/2)}
    o.push((x[2]-Math.log(1.2))*.05,x[0]*.01,x[1]*.01);return o},cos=r=>r.reduce((s,v)=>s+v*v,0),L=[];
  for(const f of [.9,1.2,1.6])for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){const x=[a*.12,b*.12,Math.log(f)];L.push([cos(F2(x)),x])}L.sort((a,b)=>a[0]-b[0]);
  let mj=null;for(let [c,x] of L.slice(0,6)){let r=F2(x),l=1e-3;for(let it=0;it<60;it++){const J=x.map((_,j)=>{const y=x.slice();y[j]+=1e-6;return F2(y).map((v,i)=>(v-r[i])/1e-6)}),A=new Float64Array(9),g=new Float64Array(3);for(let a=0;a<3;a++){for(let i=0;i<r.length;i++)g[a]-=J[a][i]*r[i];for(let b=0;b<3;b++)for(let i=0;i<r.length;i++)A[a*3+b]+=J[a][i]*J[b][i]}
      const d=chol(A,g,3,l);if(!d){l*=10;continue}const y=x.map((v,i)=>v+d[i]),q=F2(y),e=cos(q);if(e<c){const t=c-e;x=y;r=q;c=e;l=Math.max(1e-9,l/5);if(t<1e-13)break}else{l*=6;if(l>1e8)break}}
    if(!mj||c<mj.c)mj={c,x}}
  return {T:inv3(R(mj.x)),f:Math.exp(mj.x[2]),c:mj.c}}

/* ---------- ajuste de todas las fotos juntas (Levenberg–Marquardt) ---------- */
const conv=(H,j,d)=>{const h=H.slice();h[j]+=d;return h};
function ajustar(ids,ref,pares,H,k0){const D=1e-6,libres=ids.filter(i=>i!==ref),ix=new Map(libres.map((i,n)=>[i,n*8])),N=libres.length*8+1,cn=N-1;let k=k0,lam=1e-3;
  const res=(Hi,Vj,p,q)=>{const a=ap(Hi,p[0],p[1]),b=ap(Vj,a[0],a[1]);return [b[0]-q[0],b[1]-q[1]]};
  const costo=(H,k)=>{const V=new Map(ids.map(i=>[i,inv3(H.get(i))]));let s=0,n=0;const E=[];for(const c of pares)for(const m of c.p){const p=ideal(m[0],k),q=ideal(m[1],k),r=res(H.get(c.a),V.get(c.b),p,q),u=res(H.get(c.b),V.get(c.a),q,p),e=Math.hypot(...r),g=Math.hypot(...u);E.push([m,(e+g)/2]);const t=HUB;s+=(e<t?e*e:2*t*e-t*t)+(g<t?g*g:2*t*g-t*t);n+=2}return {s,E}};
  const HUB=.0015;let act=costo(H,k);
  for(let it=0;it<25;it++){const V=new Map(),HP=new Map(),VP=new Map();for(const i of ids){const h=H.get(i);V.set(i,inv3(h));if(i!==ref){const a=[],b=[];for(let j=0;j<8;j++){const c=conv(h,j,D);a.push(c);b.push(inv3(c))}HP.set(i,a);VP.set(i,b)}}
    const A=new Float64Array(N*N),g=new Float64Array(N),J=[new Float64Array(17),new Float64Array(17)],I=new Int32Array(17);
    for(const c of pares)for(const m of c.p){const P=[ideal(m[0],k),ideal(m[1],k)],Q=[ideal(m[0],k+1e-4),ideal(m[1],k+1e-4)];
      for(const [x,y,s] of [[c.a,c.b,0],[c.b,c.a,1]]){const p=P[s],q=P[1-s],Hi=H.get(x),Vj=V.get(y),r=res(Hi,Vj,p,q),e=Math.hypot(r[0],r[1]),w=e<HUB?1:HUB/e;let n=0;
        const pon=(id,r2,d)=>{I[n]=id;J[0][n]=(r2[0]-r[0])/d;J[1][n]=(r2[1]-r[1])/d;n++};
        if(x!==ref)for(let j=0;j<8;j++)pon(ix.get(x)+j,res(HP.get(x)[j],Vj,p,q),D);if(y!==ref)for(let j=0;j<8;j++)pon(ix.get(y)+j,res(Hi,VP.get(y)[j],p,q),D);pon(cn,res(Hi,Vj,Q[s],Q[1-s]),1e-4);
        for(let a=0;a<n;a++){g[I[a]]-=w*(J[0][a]*r[0]+J[1][a]*r[1]);for(let b=0;b<n;b++)A[I[a]*N+I[b]]+=w*(J[0][a]*J[0][b]+J[1][a]*J[1][b])}}}
    A[cn*N+cn]+=pares.reduce((s,c)=>s+c.p.length,0)*1e-6; // sin información suficiente, la lente queda como venía
    let ok=false;for(let v=0;v<6&&!ok;v++){const x=chol(A,g,N,lam);if(x){const H2=new Map(H);for(const i of libres){const h=H.get(i).slice();for(let j=0;j<8;j++)h[j]+=x[ix.get(i)+j];H2.set(i,h)}const k2=Math.max(-.12,Math.min(.12,k+x[cn])),n=costo(H2,k2);
        if(n.s<act.s){ok=true;const m=(act.s-n.s)/act.s;H=H2;k=k2;act=n;lam=Math.max(1e-9,lam/6);if(m<1e-5)return {H,k,E:act.E}}else lam*=8}else lam*=8}
    if(!ok)break}
  return {H,k,E:act.E}}
function chol(A,g,N,lam){const L=new Float64Array(N*N);for(let i=0;i<N;i++)for(let j=0;j<=i;j++){let s=A[i*N+j]+(i===j?lam*(A[i*N+i]+1e-9):0);for(let k=0;k<j;k++)s-=L[i*N+k]*L[j*N+k];if(i===j){if(!(s>0))return null;L[i*N+i]=Math.sqrt(s)}else L[i*N+j]=s/L[j*N+j]}
  const y=new Float64Array(N);for(let i=0;i<N;i++){let s=g[i];for(let k=0;k<i;k++)s-=L[i*N+k]*y[k];y[i]=s/L[i*N+i]}for(let i=N-1;i>=0;i--){let s=y[i];for(let k=i+1;k<N;k++)s-=L[k*N+i]*y[k];y[i]=s/L[i*N+i]}return y}

const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
/* hasta 140 puntos por par, repartidos en la foto */
function raleo(P){for(const c of P){if(c.p.length<=140)continue;const G=new Map();for(const m of c.p){const t=Math.floor(m[0][0]*9)+','+Math.floor(m[0][1]*9);const v=G.get(t);v?v.push(m):G.set(t,[m])}const L=[...G.values()],o=[];for(let i=0;o.length<140;i++){let h=false;for(const v of L)if(i<v.length&&o.length<140){o.push(v[i]);h=true}if(!h)break}c.p=o}}
async function unir(){const n=F.length;let h=0;for(const f of F){if(!f.d){di('av',{m:`Leyendo la foto ${h+1} de ${n}`,p:.4*h/n});await detalles(f)}h++}
  let P=[];const tot=n*(n-1)/2;let c=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(!(c++%4))di('av',{m:'Buscando qué fotos se tocan',p:.4+.35*c/Math.max(1,tot)});const r=cruzar(F[i],F[j]);if(r)P.push({a:i,b:j,h:r.h,p:r.p,s:r.s*Math.min(1,r.p.length/40)})}
  /* la foto de referencia: la que más se relaciona con las demás. De ahí se encadenan por las uniones más fuertes */
  const gr=F.map((_,i)=>P.filter(c=>c.a===i||c.b===i).reduce((s,c)=>s+Math.min(200,c.p.length),0)),ref=gr.indexOf(Math.max(...gr)),H=new Map([[ref,[1,0,0,0,1,0,0,0,1]]]);
  for(;;){let m=null;for(const c of P)if(H.has(c.a)!==H.has(c.b)&&(!m||c.s>m.s))m=c;if(!m)break;if(H.has(m.b))H.set(m.a,nor(mul(H.get(m.b),m.h)));else H.set(m.b,nor(mul(H.get(m.a),inv3(m.h))))}
  const ids=[...H.keys()],sin=F.map((_,i)=>i).filter(i=>!H.has(i));P=P.filter(c=>H.has(c.a)&&H.has(c.b));
  raleo(P);
  let R={H,k:0,E:[]};if(ids.length>1){di('av',{m:'Ajustando todas las fotos juntas',p:.76});R=ajustar(ids,ref,P,H,0);
    for(const rad of [.03,.008]){const Q=[];let t=0;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=ids[i],b=ids[j],L=guiado(F[a],F[b],R.H.get(a),R.H.get(b),rad,R.k);if(!L||L.length<12)continue;const h=ransac(L.map(m=>[ideal(m[0],R.k),ideal(m[1],R.k),m]),rad===.03?.003:.002,12);if(h&&parecido(F[a],F[b],h.h)>.3)Q.push({a,b,p:h.p.map(m=>m[2])})}
      for(const c of P)if(!Q.some(q=>q.a===c.a&&q.b===c.b))Q.push(c);P=Q;raleo(P);di('av',{m:'Ajustando todas las fotos juntas',p:rad===.03?.82:.88});R=ajustar(ids,ref,P,R.H,R.k)}
    /* pasada de limpieza: afuera las uniones y los puntos que no concuerdan con el conjunto */
    for(let v=0;v<2;v++){const lim=Math.max(.0008,3.5*med(R.E.map(e=>e[1]))),mal=new Set(R.E.filter(e=>e[1]>lim).map(e=>e[0]));for(const c of P)c.p=c.p.filter(m=>!mal.has(m));const Q=P.filter(c=>c.p.length>=10);const v2=new Set([ref]);for(let g=true;g;){g=false;for(const c of Q)if(v2.has(c.a)!==v2.has(c.b)){v2.add(c.a);v2.add(c.b);g=true}}if(v2.size===ids.length)P=Q;R=ajustar(ids,ref,P,R.H,R.k)}}
  const DF=deFrente(ids,R.H);for(const i of ids)R.H.set(i,mul(DF.T,R.H.get(i)));
  K1=R.k;RES={ids,ref,H:R.H,sin,e:med(R.E.map(e=>e[1])),n:P.length};
  /* vista previa en el plano de la foto de referencia */
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const i of ids)for(const q of borde(F[i])){const [x,y,w]=ap(R.H.get(i),...q);if(w<=0)continue;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  const s=2000/Math.max(x1-x0,y1-y0),W=Math.round((x1-x0)*s),A=Math.round((y1-y0)*s),V=[s,0,-x0*s,0,s,-y0*s,0,0,1];RES.V=V;
  const o=await componer(V,W,A,'orig',.82,1300),b=await jpg(o,.85),E=esquinas(o);o.delete();
  di('unido',{b,w:W,h:A,esq:E.Q,hoja:E.ok,sin,n:ids.length,uniones:P.length,k:K1,f:DF.f,c:DF.c})}
const borde=f=>{const a=aN(f,0,0),b=aN(f,f.w,f.h);return [[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]]};

/* la hoja en la vista previa: el contorno claro más grande con cuatro lados; después cada lado se ajusta con todos sus puntos */
function esquinas(o){const g=new cv.Mat(),b=new cv.Mat(),cs=new cv.MatVector(),hi=new cv.Mat();cv.cvtColor(o,g,cv.COLOR_RGB2GRAY);const k=cv.Mat.ones(15,15,cv.CV_8U),k2=cv.Mat.ones(7,7,cv.CV_8U);cv.morphologyEx(g,g,cv.MORPH_CLOSE,k);cv.GaussianBlur(g,g,new cv.Size(5,5),0);cv.threshold(g,b,0,255,cv.THRESH_BINARY+cv.THRESH_OTSU);cv.morphologyEx(b,b,cv.MORPH_OPEN,k2);
  cv.findContours(b,cs,hi,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_NONE);let R=null,M=o.rows*o.cols*.1;for(let i=0;i<cs.size();i++){const c=cs.get(i),h=new cv.Mat();cv.convexHull(c,h);const a=cv.contourArea(h);if(a>M){for(const t of [.015,.025,.04,.06]){const q=new cv.Mat();cv.approxPolyDP(h,q,t*cv.arcLength(h,true),true);const L=q.rows===4?Array.from(q.data32S):null;q.delete();if(L){M=a;R={q:[0,1,2,3].map(j=>[L[j*2],L[j*2+1]]),c:Array.from(c.data32S)};break}}}h.delete();c.delete()}
  for(const m of [g,b,cs,hi,k,k2])m.delete();const ok=!!R;let Q;if(R){Q=R.q;const P=[];for(let i=0;i<R.c.length;i+=2)P.push([R.c[i],R.c[i+1]]);const T=Q.map((a,i)=>{const b=Q[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];let S=P.map(p=>[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],-(p[0]-a[0])*u[1]+(p[1]-a[1])*u[0]]).filter(p=>p[0]>L*.04&&p[0]<L*.96&&Math.abs(p[1])<L*.02+4),m=0,n=0;
        for(let v=0;v<4&&S.length>20;v++){const N=S.length,x=S.reduce((s,p)=>s+p[0],0)/N,y=S.reduce((s,p)=>s+p[1],0)/N;m=S.reduce((s,p)=>s+(p[0]-x)*(p[1]-y),0)/S.reduce((s,p)=>s+(p[0]-x)**2,0);n=y-m*x;const e=S.map(p=>Math.abs(p[1]-m*p[0]-n)),t=Math.max(1,2.5*med(e));S=S.filter((_,i)=>e[i]<=t)}
        const f=t=>[a[0]+u[0]*t-u[1]*(m*t+n),a[1]+u[1]*t+u[0]*(m*t+n)];return [f(0),f(L)]});
      Q=T.map((l,i)=>{const [a,b]=T[(i+3)%4],[c,d]=l,x=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]),t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/x,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return Math.hypot(p[0]-R.q[i][0],p[1]-R.q[i][1])<o.cols*.03?p:R.q[i]})}
  else{const w=o.cols,h=o.rows;Q=[[w*.08,h*.08],[w*.92,h*.08],[w*.92,h*.92],[w*.08,h*.92]]}
  const cx=Q.reduce((s,p)=>s+p[0],0)/4,cy=Q.reduce((s,p)=>s+p[1],0)/4;Q.sort((p,q)=>Math.atan2(p[1]-cy,p[0]-cx)-Math.atan2(q[1]-cy,q[0]-cx));return {Q,ok}}
async function jpg(m,q){const a=new cv.Mat();cv.cvtColor(m,a,cv.COLOR_RGB2RGBA);const c=new OffscreenCanvas(m.cols,m.rows);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a.data),a.cols,a.rows),0,0);a.delete();return c.convertToBlob({type:'image/jpeg',quality:q})}

/* ---------- dibujar la hoja ----------
   T lleva del plano común a los píxeles de salida. En cada lugar manda la foto con más detalle y más lejos de su borde. */
async function componer(T,W,A,fil,pie,lado){const o=new cv.Mat(A,W,cv.CV_8UC3,lado?new cv.Scalar(18,40,42):new cv.Scalar(255,255,255)),best=cv.Mat.zeros(A,W,cv.CV_8U),ids=RES.ids;
  const esc=ids.map(i=>{const M=mul(T,RES.H.get(i)),d=1e-3,a=ap(M,0,0),b=ap(M,d,0),c=ap(M,0,d),j=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/d/d;return Math.sqrt(j)/Math.hypot(F[i].w,F[i].h)*2}),min=Math.min(...esc); // píxeles de salida por píxel de foto
  let n=0;for(const i of ids.map((v,k)=>[v,esc[k]]).sort((a,b)=>b[1]-a[1]).map(v=>v[0])){if(!lado)di('av',{m:`Dibujando con la foto ${n+1} de ${ids.length}`,p:n/ids.length});n++;const f=F[i],es=esc[ids.indexOf(i)],r=await leer(f.blob,lado||0),fk={w:r.d.width,h:r.d.height};let im=cv.matFromImageData(r.d);r.d=null;{const t=new cv.Mat();cv.cvtColor(im,t,cv.COLOR_RGBA2RGB);im.delete();im=t}
    if(Math.abs(K1)>1e-4){const s=Math.hypot(fk.w,fk.h)/2,C=mat64([s,0,fk.w/2,0,s,fk.h/2,0,0,1]),D=cv.matFromArray(1,4,cv.CV_64F,[K1,0,0,0]),t=new cv.Mat();cv.undistort(im,t,C,D);for(const m of [im,C,D])m.delete();im=t}
    if(fil!=='orig')limpiar(im);
    const M=mul(T,mul(RES.H.get(i),matN(fk)));let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const [x,y] of [[0,0],[fk.w,0],[fk.w,fk.h],[0,fk.h]]){const q=ap(M,x,y);if(q[2]<=0){x0=y0=0;x1=W;y1=A;break}x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
    x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(W,Math.ceil(x1));y1=Math.min(A,Math.ceil(y1));if(x1-x0<2||y1-y0<2){im.delete();continue}
    /* peso: sube desde el borde de la foto y vale más cuanto más cerca se sacó */
    const pw=240,ph=Math.round(240*fk.h/fk.w),pe=new cv.Mat(ph,pw,cv.CV_8U),q=Math.min(1,(min/es)**1.5);for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const d=Math.min(x,y,pw-1-x,ph-1-y)/Math.min(pw,ph);pe.data[y*pw+x]=Math.round(Math.min(1,.06+d*3.2)*(d<.012?0:1)*250*q)+(d<.012?0:1)}
    /* por franjas, para no pedir de golpe toda la memoria */
    const alto=700,Mp=mul(M,[fk.w/pw,0,0,0,fk.h/ph,0,0,0,1]);for(let yy=y0;yy<y1;yy+=alto){const h=Math.min(alto,y1-yy),w=x1-x0,tr=[1,0,-x0,0,1,-yy,0,0,1],A1=mat64(mul(tr,M)),A2=mat64(mul(tr,Mp)),a=new cv.Mat(),b=new cv.Mat(),sz=new cv.Size(w,h),cer=new cv.Scalar(0,0,0,0);
      cv.warpPerspective(im,a,A1,sz,es<.6?cv.INTER_AREA:cv.INTER_CUBIC,cv.BORDER_REPLICATE,cer);cv.warpPerspective(pe,b,A2,sz,cv.INTER_LINEAR,cv.BORDER_CONSTANT,cer);const X=a.data,Y=b.data,O=o.data,B=best.data;
      for(let y=0;y<h;y++){let u=(yy+y)*W+x0,v=y*w;for(let x=0;x<w;x++,u++,v++){const n=Y[v];if(!n)continue;const m=B[u];if(!m){B[u]=n;O[u*3]=X[v*3];O[u*3+1]=X[v*3+1];O[u*3+2]=X[v*3+2];continue}
        const t=(n-m)/pie*.08+.5;if(t<=0)continue;if(n>m)B[u]=n;if(t>=1){O[u*3]=X[v*3];O[u*3+1]=X[v*3+1];O[u*3+2]=X[v*3+2]}else for(let c=0;c<3;c++)O[u*3+c]+=(X[v*3+c]-O[u*3+c])*t}}
      for(const m of [A1,A2,a,b])m.delete()}
    im.delete();pe.delete()}
  best.delete();return o}
/* saca sombras y manchas de luz: divide por el blanco del papel de cada zona */
function limpiar(im){const k=16,s=new cv.Mat(),z=new cv.Size(Math.ceil(im.cols/k),Math.ceil(im.rows/k));cv.resize(im,s,z,0,0,cv.INTER_AREA);const e=cv.Mat.ones(9,9,cv.CV_8U);cv.morphologyEx(s,s,cv.MORPH_CLOSE,e);cv.GaussianBlur(s,s,new cv.Size(0,0),6);const g=new cv.Mat();cv.resize(s,g,new cv.Size(im.cols,im.rows),0,0,cv.INTER_LINEAR);cv.divide(im,g,im,248);for(const m of [s,e,g])m.delete()}

/* hoja final: esq = esquinas en la vista previa, medidas en mm */
async function armar({esq,mm,dpi,fil,tope}){
  /* la resolución sale de las fotos: ni inventar píxeles ni perder detalle */
  if(!dpi){const S=cv.matFromArray(4,1,cv.CV_32FC2,esq.flat()),D=cv.matFromArray(4,1,cv.CV_32FC2,[0,0,mm[0],0,mm[0],mm[1],0,mm[1]]),Q=cv.getPerspectiveTransform(S,D),T=mul(Array.from(Q.data64F),RES.V);for(const m of [S,D,Q])m.delete();let n=1/0;for(const i of RES.ids){const M=mul(T,RES.H.get(i)),d=1e-3,a=ap(M,0,0),b=ap(M,d,0),c=ap(M,0,d);n=Math.min(n,Math.sqrt(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])))/d/Math.hypot(F[i].w,F[i].h)*2)}
    dpi=Math.round(Math.max(110,Math.min(300,25.4/n,25.4*Math.sqrt((tope||3e7)/mm[0]/mm[1]))))}
  let W=Math.round(mm[0]/25.4*dpi),A=Math.round(mm[1]/25.4*dpi);const S=cv.matFromArray(4,1,cv.CV_32FC2,esq.flat()),D=cv.matFromArray(4,1,cv.CV_32FC2,[0,0,W,0,W,A,0,A]),Q=cv.getPerspectiveTransform(S,D),q=Array.from(Q.data64F);for(const m of [S,D,Q])m.delete();
  const T=mul(q,RES.V),o=await componer(T,W,A,fil==='orig'?'orig':'limpio',.82,0);if(fil==='bn'){di('av',{m:'Pasando a blanco y negro',p:.96});const g=new cv.Mat();cv.cvtColor(o,g,cv.COLOR_RGB2GRAY);const t=new Uint8Array(256);for(let i=0;i<256;i++)t[i]=Math.max(0,Math.min(255,(i-95)*255/115));const d=g.data;for(let i=0;i<d.length;i++)d[i]=t[d[i]];cv.cvtColor(g,o,cv.COLOR_GRAY2RGB);g.delete()}
  else if(fil==='limpio'){const t=new Uint8Array(256);for(let i=0;i<256;i++)t[i]=Math.max(0,Math.min(255,(i-22)*255/212));const d=o.data;for(let i=0;i<d.length;i++)d[i]=t[d[i]]}
  di('av',{m:'Guardando la imagen',p:.98});const b=await jpg(o,.86);o.delete();
  /* error de unión llevado a milímetros sobre el papel, en la foto de referencia */
  const M=mul(T,RES.H.get(RES.ref)),a=ap(M,0,0),c=ap(M,1e-3,0),e=RES.e*Math.hypot(c[0]-a[0],c[1]-a[1])/1e-3/dpi*25.4;di('hoja',{b,w:W,h:A,mm,dpi,err:RES.ids.length>1?e:null})}

onmessage=async e=>{const m=e.data;try{
  if(m.t==='init'){if(m.src)importScripts(m.src);cv=self.cv;if(cv&&cv.then)cv=await cv;if(!cv.Mat)await new Promise(r=>{cv.onRuntimeInitialized=r});di('listo')}
  else if(m.t==='unir'){const v=new Map(F.map(f=>[f.id,f]));F=m.fotos.map(({id,blob})=>{const a=v.get(id);v.delete(id);return a||{id,blob}});for(const f of v.values())if(f.d)f.d.delete();await unir()}
  else if(m.t==='armar')await armar(m)}
  catch(x){di('mal',{m:typeof x==='number'?'memoria insuficiente':String(x&&x.message||x)})}};
