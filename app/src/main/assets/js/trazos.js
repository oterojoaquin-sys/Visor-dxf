/* Herramientas de agrimensura · Otero — Croquis: reconocimiento de trazos hechos con el dedo.
   Sin pantalla ni variables globales de la app: recibe puntos [x,y] y devuelve figuras.
   Elementos del croquis:
     {t:'poli', p:[[x,y]…], z:cerrado, c:[cota por lado o ''], semi:bool, n:nombre}
     w:[{i:lado, a:desde, b:hasta (0…1), f:metros afuera del eje, d:metros adentro}] son los muros sobre los lados
     {t:'libre', p:[[x,y]…]}   {t:'txt', x, y, s} */
const Trazos=(()=>{
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const largo=p=>{let L=0;for(let i=1;i<p.length;i++)L+=dist(p[i-1],p[i]);return L};
const caja=p=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const [x,y] of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return [a,b,c,d]};
const diagCaja=p=>{const b=caja(p);return Math.hypot(b[2]-b[0],b[3]-b[1])};
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
/* diferencia entre direcciones sin sentido (0…90°) */
const difDir=(a,b)=>{let d=Math.abs(a-b)%Math.PI;return d>Math.PI/2?Math.PI-d:d};
const G=Math.PI/180;
/* distancia de un punto a un segmento: {d, q:pie, t} */
function aSeg(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));
  const q=[a[0]+t*dx,a[1]+t*dy];return {d:dist(p,q),q,t}}
/* corte de los segmentos ab y cd: {q,t,u} (parámetros en cada uno) o null si son paralelos */
function corte(a,b,c,d){const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],k=r[0]*s[1]-r[1]*s[0];
  if(Math.abs(k)<1e-9*(Math.hypot(...r)*Math.hypot(...s)||1))return null;
  const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/k,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k;return {q:[a[0]+t*r[0],a[1]+t*r[1]],t,u}}
function dentro(p,P){let s=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])s=!s}return s}
function areaS(P){let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}return A/2}
/* simplificación de Douglas-Peucker */
function simp(p,e){if(p.length<3)return p.slice();let m=0,k=0;const a=p[0],b=p[p.length-1];
  for(let i=1;i<p.length-1;i++){const d=aSeg(p[i],a,b).d;if(d>m){m=d;k=i}}
  if(m<=e)return [a,b];return simp(p.slice(0,k+1),e).slice(0,-1).concat(simp(p.slice(k),e))}
const lados=e=>{const n=e.p.length,r=[];for(let i=0;i<(e.z?n:n-1);i++)r.push([e.p[i],e.p[(i+1)%n]]);return r};

/* saca vértices que no son esquinas y une las esquinas redondeadas */
function limpiar(p,z,min){let q=p.map(x=>x.slice()),cambio=true;
  while(cambio&&q.length>(z?3:2)){cambio=false;const n=q.length;
    for(let i=0;i<n;i++){if(!z&&(i===0||i===n-1))continue;const a=q[(i-1+n)%n],b=q[i],c=q[(i+1)%n];
      if(difDir(ang(a,b),ang(b,c))<20*G&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0){q.splice(i,1);cambio=true;break}}
    if(cambio)continue;
    for(let i=0;i<(z?n:n-1);i++){const j=(i+1)%n;if(dist(q[i],q[j])>=min||n<=(z?3:2))continue;
      const a=q[(i-1+n)%n],d=q[(j+1)%n],borde=!z&&(i===0||j===n-1);
      if(borde){q.splice(i===0?0:j,1);cambio=true;break}
      const x=corte(a,q[i],q[j],d),m=[(q[i][0]+q[j][0])/2,(q[i][1]+q[j][1])/2];
      const v=x&&dist(x.q,m)<min*2?x.q:m;q[i]=v;q.splice(j,1);cambio=true;break}}
  return q}

/* endereza: lados casi paralelos/perpendiculares a la dirección principal quedan a escuadra,
   y los que caen casi encima de una pared ya dibujada se apoyan en ella */
function escuadrar(p,z,dirs,paredes,tol){const n=p.length,m=z?n:n-1,E=[];
  let s=0,c=0;for(let i=0;i<m;i++){const a=p[i],b=p[(i+1)%n],w=dist(a,b),t=ang(a,b);s+=w*Math.sin(4*t);c+=w*Math.cos(4*t)}
  let th=Math.atan2(s,c)/4,mej=12*G;
  for(const d of [0,...dirs]){const k=Math.min(difDir(th,d),difDir(th,d+Math.PI/2));if(k<mej-(d?1*G:0)){mej=k;th=d}}
  for(let i=0;i<m;i++){const a=p[i],b=p[(i+1)%n],t=ang(a,b),me=[(a[0]+b[0])/2,(a[1]+b[1])/2];let d=t,rec=false;
    for(const k of [th,th+Math.PI/2])if(difDir(t,k)<(m===1?9:17)*G){d=k;rec=true}
    const o={m:me,d,rec};
    if(rec)for(const [u,v] of paredes){if(difDir(d,ang(u,v))>3*G)continue;const l=[Math.cos(d),Math.sin(d)],h=(u[0]-me[0])*-l[1]+(u[1]-me[1])*l[0];
      if(Math.abs(h)>tol)continue;const pr=q=>q[0]*l[0]+q[1]*l[1],r1=[pr(a),pr(b)].sort((x,y)=>x-y),r2=[pr(u),pr(v)].sort((x,y)=>x-y);
      if(Math.min(r1[1],r2[1])-Math.max(r1[0],r2[0])<-tol)continue;o.m=[me[0]-l[1]*h,me[1]+l[0]*h];break}
    E.push(o)}
  const pie=(q,o)=>{const l=[Math.cos(o.d),Math.sin(o.d)],k=(q[0]-o.m[0])*l[0]+(q[1]-o.m[1])*l[1];return [o.m[0]+l[0]*k,o.m[1]+l[1]*k]};
  const lim=diagCaja(p)*.25,R=[];
  for(let i=0;i<n;i++){if(!z&&i===0){R.push(pie(p[0],E[0]));continue}if(!z&&i===n-1){R.push(pie(p[i],E[m-1]));continue}
    const a=E[(i-1+m)%m],b=E[i],x=difDir(a.d,b.d)>8*G?corte(a.m,[a.m[0]+Math.cos(a.d),a.m[1]+Math.sin(a.d)],b.m,[b.m[0]+Math.cos(b.d),b.m[1]+Math.sin(b.d)]):null;
    R.push(x&&dist(x.q,p[i])<lim?x.q:p[i])}
  return R}

/* corta lo que sobra cuando el dedo se pasa al cerrar la figura */
function recortarSobrante(p,k){const n=p.length;if(n<8)return null;const L=largo(p);let ac=0;const s=[0];for(let i=1;i<n;i++)s.push(ac+=dist(p[i-1],p[i]));
  for(let i=0;i<n-1&&s[i]<L*.22;i++)for(let j=n-2;j>i+2&&s[j+1]>L*.78;j--){const x=corte(p[i],p[i+1],p[j],p[j+1]);
    if(x&&x.t>=0&&x.t<=1&&x.u>=0&&x.u<=1)return [x.q,...p.slice(i+1,j+1)]}
  /* pasó de largo sin llegar a cruzar: corta donde estuvo más cerca del comienzo */
  const pasa=q=>{let m=24*k,c=-1;const T=[0];for(let i=1;i<n;i++)T.push(T[i-1]+dist(q[i-1],q[i]));for(let j=n-1;j>2&&T[j]>L*.78;j--){const d=dist(q[j],q[0]);if(d<m){m=d;c=j}}
    return c>0&&L-T[c]>14*k?q.slice(0,c+1):null};
  return pasa(p)||pasa(p.slice().reverse())}

const polis=E=>E.filter(e=>e.t==='poli'&&e.z);
/* polígono más chico que contiene al punto */
function contiene(q,E){let r=null,A=1/0;for(const e of polis(E))if(dentro(q,e.p)){const a=Math.abs(areaS(e.p));if(a<A){A=a;r=e}}return r}
/* ¿el tramo ab es la diagonal de una cruz de semicubierto dentro de P? */
function esDiagonal(a,b,P){const n=P.p.length,D=diagCaja(P.p),l=dist(a,b);if(l<D*.3)return false;
  const cerca=q=>{let k=0,m=1/0;P.p.forEach((v,i)=>{const d=dist(q,v);if(d<m){m=d;k=i}});return [k,m]};
  const [i,di]=cerca(a),[j,dj]=cerca(b),s=Math.abs(i-j);
  if(s>1&&s<n-1&&di+dj<l*.45){const me=lados(P).map(([u,v])=>Math.min(dist(a,u)+dist(b,v),dist(a,v)+dist(b,u)));if(di+dj<Math.min(...me))return true}
  return lados(P).every(([u,v])=>difDir(ang(a,b),ang(u,v))>17*G)}
/* dos tramos que se cruzan por el medio */
function cruzan(a,b,c,d){const x=corte(a,b,c,d);return x&&x.t>.18&&x.t<.82&&x.u>.18&&x.u<.82&&difDir(ang(a,b),ang(c,d))>15*G?x.q:null}

/* Interpreta un trazo. k = unidades del croquis por píxel. Modifica E (lista de elementos) y devuelve
   {que:'nada'|'poli'|'linea'|'semi'|'diagonal'|'sigue', e:elemento, lado:primer lado nuevo} */
function interpretar(tr,E,k){
  const D=diagCaja(tr);if(tr.length<2||D<14*k)return {que:'nada'};
  /* --- cruz de semicubierto --- */
  const med=[(caja(tr)[0]+caja(tr)[2])/2,(caja(tr)[1]+caja(tr)[3])/2],eps=Math.max(6*k,Math.min(22*k,D*.055));
  const S0=simp(tr,eps),P=contiene(med,E);
  const adentro=P&&tr.filter(q=>dentro(q,P.p)||lados(P).some(([a,b])=>aSeg(q,a,b).d<20*k)).length>tr.length*.9;
  if(adentro&&S0.length>3){for(let i=0;i<S0.length-1;i++)for(let j=i+2;j<S0.length-1;j++){const a=S0[i],b=S0[i+1],c=S0[j],d=S0[j+1];
    const dp=diagCaja(P.p)*.25;if(dist(a,b)>dp&&dist(c,d)>dp&&cruzan(a,b,c,d)&&esDiagonal(a,b,P)&&esDiagonal(c,d,P)){P.semi=true;return {que:'semi',e:P}}}}
  if(adentro&&S0.length===2&&esDiagonal(S0[0],S0[1],P)){
    const o=E.find(e=>e.diag&&e.t==='poli'&&!e.z&&e.p.length===2&&!e.c[0]&&contiene([(e.p[0][0]+e.p[1][0])/2,(e.p[0][1]+e.p[1][1])/2],E)===P&&cruzan(S0[0],S0[1],e.p[0],e.p[1]));
    if(o){E.splice(E.indexOf(o),1);P.semi=true;return {que:'semi',e:P}}
    /* si va de esquina a esquina se engancha a las esquinas: con su cota sirve para fijar los ángulos */
    const V=S0.map(q=>P.p.reduce((a,v)=>dist(q,v)<dist(q,a)?v:a)),l=dist(S0[0],S0[1]);
    const ok=V[0]!==V[1]&&dist(V[0],S0[0])+dist(V[1],S0[1])<l*.45&&!lados(P).some(([a,b])=>(a===V[0]&&b===V[1])||(a===V[1]&&b===V[0]));
    const e={t:'poli',p:ok?V.map(v=>v.slice()):[S0[0],S0[1]],z:false,c:[''],semi:false,n:'',diag:true};E.push(e);return {que:'diagonal',e}}
  /* --- ¿cerrada? --- */
  let p=tr,z=false;const L=largo(tr),gap=dist(tr[0],tr[tr.length-1]),rec=recortarSobrante(tr,k);
  if(rec){p=rec;z=true}else if(gap<Math.max(26*k,L*.12)&&L>gap*3)z=true;
  else{const l=limpiar(S0,false,Math.max(12*k,D*.09)),m=l.length;
    /* faltó el último lado: una U o una figura casi completa se cierra sola */
    if(m>=4&&(gap<L*.36||(gap<L*.6&&Math.cos(ang(l[0],l[1])-ang(l[m-2],l[m-1]))<-.85)))z=true}
  let q;const min=Math.max(12*k,D*.09);
  if(z){let far=0,m=0;p.forEach((x,i)=>{const d=dist(x,p[0]);if(d>m){m=d;far=i}});
    q=simp(p.slice(0,far+1),eps).slice(0,-1).concat(simp(p.slice(far),eps));
    if(q.length>3&&dist(q[0],q[q.length-1])<min)q.pop();
    q=limpiar(q,true,min);if(q.length<3||Math.abs(areaS(q))<D*D*.02){z=false;q=limpiar(S0,false,min)}}
  else q=limpiar(S0,false,min);
  if(q.length<2)return {que:'nada'};
  const dirs=[],paredes=[];for(const e of E)if(e.t==='poli'&&!e.diag)for(const [a,b] of lados(e)){paredes.push([a,b]);dirs.push(ang(a,b))}
  q=escuadrar(q,z,dirs,paredes,13*k);
  if(z){const e={t:'poli',p:q,z:true,c:q.map(()=>''),semi:false,n:''};E.push(e);return {que:'poli',e,lado:0}}
  /* --- abierta: engancha las puntas --- */
  const abiertas=E.filter(e=>e.t==='poli'&&!e.z&&!e.diag);
  const punta=v=>{let r=null,m=22*k;for(const e of abiertas)for(const i of [0,e.p.length-1]){const d=dist(e.p[i],v);if(d<m){m=d;r={e,i}}}return r};
  const engancha=(v,prev)=>{let r=null,m=20*k;for(const e of E)if(e.t==='poli'&&!e.diag)for(const w of e.p){const d=dist(w,v);if(d<m){m=d;r=w}}
    if(r)return {q:r.slice(),v:true};m=22*k;let l=null;for(const [a,b] of paredes){const s=aSeg(v,a,b);if(s.d<m){m=s.d;l=[a,b,s.q]}}
    if(!l)return null;const x=corte(prev,v,l[0],l[1]);return {q:x&&x.u>=0&&x.u<=1&&dist(x.q,v)<44*k?x.q:l[2],pared:l}};
  const u0=punta(q[0]);let n=q.length,u1=punta(q[n-1]);if(u0&&u1&&u0.e===u1.e&&u0.i===u1.i)u1=null;
  const h0=engancha(q[0],q[1]),h1=engancha(q[n-1],q[n-2]);
  /* mueve la punta y, si hay esquina, corre la esquina para no perder la escuadra */
  const llevar=(i,j,l,h)=>{const d=[h.q[0]-q[i][0],h.q[1]-q[i][1]];if(l!==undefined&&q[l]){const a=ang(q[i],q[j]),t=[Math.cos(a),Math.sin(a)],s=-d[0]*t[1]+d[1]*t[0];
      const c=[q[j][0]-t[1]*s,q[j][1]+t[0]*s],x=corte([c[0],c[1]],[c[0]+t[0],c[1]+t[1]],q[j],q[l]);if(x&&dist(x.q,q[j])<40*k)q[j]=x.q}
    else if(l===undefined&&!h.v){} q[i]=h.q};
  if(h0)llevar(0,1,n>2?2:undefined,h0);if(h1)llevar(n-1,n-2,n>2?n-3:undefined,h1);
  /* apoyada en una pared existente: se cierra contra ella */
  if(n>=4&&h0&&h1&&!u0&&!u1){const w=paredes.find(([a,b])=>aSeg(q[0],a,b).d<2*k&&aSeg(q[n-1],a,b).d<2*k);
    if(w){const e={t:'poli',p:q,z:true,c:q.map(()=>''),semi:false,n:''};E.push(e);return {que:'poli',e,lado:0}}}
  /* sigue una línea ya empezada */
  if(u0||u1){const u=u0||u1,e=u.e;if(!u0)q.reverse();
    if(u.i===0)invertir(e);const l0=e.c.length;e.p.push(...q.slice(1));for(let i=1;i<q.length;i++)e.c.push('');
    const m=e.p.length,g=dist(e.p[0],e.p[m-1]);
    if(m>3&&g<24*k){e.p.pop();e.z=true;return {que:'poli',e,lado:Math.min(l0,e.c.length-1)}}
    const o=punta2(e);if(o){if(o.i!==0)invertir(o.e);if(o.e.w)e.w=[...(e.w||[]),...o.e.w.map(w=>({...w,i:w.i+e.c.length}))];e.p.push(...o.e.p.slice(1));e.c.push(...o.e.c);E.splice(E.indexOf(o.e),1)}
    return {que:'sigue',e,lado:l0}}
  function punta2(e){const v=e.p[e.p.length-1];for(const o of abiertas)if(o!==e&&E.includes(o))for(const i of [0,o.p.length-1])if(dist(o.p[i],v)<2*k)return {e:o,i};return null}
  const e={t:'poli',p:q,z:false,c:q.slice(1).map(()=>''),semi:false,n:''};E.push(e);return {que:'linea',e,lado:0}}

/* tramos de la cruz: diagonales si tiene 4 lados; si no, las de la caja recortadas al contorno */
function cruz(P){if(P.length===4)return [[P[0],P[2]],[P[1],P[3]]];
  let m=0,t=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length],d=dist(a,b);if(d>m){m=d;t=ang(a,b)}});
  const r=(q,s)=>[q[0]*Math.cos(s)-q[1]*Math.sin(s),q[0]*Math.sin(s)+q[1]*Math.cos(s)],B=caja(P.map(q=>r(q,-t)));
  const out=[];for(const [a,b] of [[[B[0],B[1]],[B[2],B[3]]],[[B[0],B[3]],[B[2],B[1]]]]){const A=r(a,t),C=r(b,t),ts=[0,1];
    P.forEach((u,i)=>{const x=corte(A,C,u,P[(i+1)%P.length]);if(x&&x.u>=0&&x.u<=1&&x.t>0&&x.t<1)ts.push(x.t)});ts.sort((x,y)=>x-y);
    const pt=s=>[A[0]+(C[0]-A[0])*s,A[1]+(C[1]-A[1])*s];
    for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>1e-6&&dentro(pt((ts[i]+ts[i-1])/2),P))out.push([pt(ts[i-1]),pt(ts[i])])}
  return out}

/* Cuentas con las cotas: perímetro, superficie y cierre.
   Solo en figuras a escuadra (deduce hasta un lado faltante por dirección) y triángulos con los tres lados. */
function cuentas(e,num){if(!e.z)return null;const n=e.p.length,v=e.c.map(c=>c===''?null:num(c)),todas=v.every(x=>x!=null),r={};
  if(todas)r.per=v.reduce((a,b)=>a+b,0);
  const L=lados(e),t0=ang(...L[0]);
  if(n===3&&todas){const s=r.per/2,x=s*(s-v[0])*(s-v[1])*(s-v[2]);if(x>0)r.sup=Math.sqrt(x);else r.mal=true;return r}
  const d=L.map(([a,b])=>{const t=ang(a,b)-t0,c=Math.cos(t),s=Math.sin(t);return Math.abs(s)<.06?[Math.sign(c),0]:Math.abs(c)<.06?[0,Math.sign(s)]:null});
  if(d.some(x=>!x))return r;
  r.ded=[];
  for(const ax of [0,1]){const id=d.map((x,i)=>x[ax]?i:-1).filter(i=>i>=0),f=id.filter(i=>v[i]==null),s=id.reduce((a,i)=>a+(v[i]==null?0:v[i]*d[i][ax]),0);
    if(f.length>1)return r;if(f.length===1){const x=-s*d[f[0]][ax];if(x<=0){r.mal=true;return r}v[f[0]]=x;r.ded.push(f[0])}
    else if(Math.abs(s)>.0005)r.err=Math.max(r.err||0,Math.abs(s))}
  let q=[0,0];const Q=v.map((x,i)=>{const o=q;q=[q[0]+x*d[i][0],q[1]+x*d[i][1]];return o});r.sup=Math.abs(areaS(Q));r.per=v.reduce((a,b)=>a+b,0);return r}

/* ---------- llevar a escala ----------
   Busca la figura con los largos cargados que menos cambia los ángulos dibujados (Gauss-Newton con pesos).
   Los ángulos rectos pesan más. diags: [[i,j,metros]…]. Devuelve puntos en metros, con el giro del dibujo. */
function resolver(e,num,diags){const n=e.p.length,L=lados(e),v=e.c.map(c=>c===''?null:num(c)),D0=L.map(([a,b])=>dist(a,b));
  const rz=[];v.forEach((x,i)=>{if(x&&D0[i])rz.push(x/D0[i])});for(const [i,j,m] of diags)rz.push(m/dist(e.p[i],e.p[j]));if(!rz.length)return null;
  rz.sort((a,b)=>a-b);const R=rz[rz.length>>1],S=D0.reduce((a,b)=>a+b,0)/D0.length*R;
  const giro=(a,b,c)=>Math.atan2((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]));
  const T=[];for(let i=e.z?0:1;i<(e.z?n:n-1);i++){const g=giro(e.p[(i-1+n)%n],e.p[i],e.p[(i+1)%n]);T.push([(i-1+n)%n,i,(i+1)%n,g,Math.abs(Math.abs(g)-Math.PI/2)<3*G?3:.6])}
  const p0=e.p.map(q=>[q[0]*R,q[1]*R]);let x=p0.flat();const P=(x,i)=>[x[2*i],x[2*i+1]];
  const res=(x,W)=>{const r=[];L.forEach((_,i)=>{const d=dist(P(x,i),P(x,(i+1)%n));r.push(v[i]!=null?W*(d-v[i]):.01*(d-D0[i]*R))});for(const [i,j,m] of diags)r.push(W*(dist(P(x,i),P(x,j))-m));
    for(const [a,b,c,g,w] of T){let d=giro(P(x,a),P(x,b),P(x,c))-g;d=Math.atan2(Math.sin(d),Math.cos(d));r.push(w*S*d)}
    x.forEach((q,i)=>r.push(1e-4*(q-p0[i>>1][i&1])));return r};
  const nor=r=>r.reduce((a,b)=>a+b*b,0),N=2*n;
  for(const W of [10,100,2000]){let lam=1e-3,f=res(x,W),F=nor(f);
    for(let it=0;it<40;it++){const J=[];for(let k=0;k<N;k++){const y=x.slice(),h=1e-6*S;y[k]+=h;const g=res(y,W);J.push(g.map((q,i)=>(q-f[i])/h))}
      const A=J.map((a,i)=>J.map((b,j)=>{let t=0;for(let q=0;q<a.length;q++)t+=a[q]*b[q];return t})),b=J.map(a=>-a.reduce((t,q,i)=>t+q*f[i],0));let listo=false;
      for(let in2=0;in2<8;in2++){const M=A.map((a,i)=>[...a.map((q,j)=>i===j?q*(1+lam)+1e-12:q),b[i]]);
        for(let i=0;i<N;i++){let m=i;for(let k=i+1;k<N;k++)if(Math.abs(M[k][i])>Math.abs(M[m][i]))m=k;[M[i],M[m]]=[M[m],M[i]];for(let k=i+1;k<N;k++){const q=M[k][i]/M[i][i];if(q)for(let j=i;j<=N;j++)M[k][j]-=q*M[i][j]}}
        const d=Array(N).fill(0);for(let i=N-1;i>=0;i--){let t=M[i][N];for(let j=i+1;j<N;j++)t-=M[i][j]*d[j];d[i]=t/M[i][i]}
        const y=x.map((q,i)=>q+d[i]),g=res(y,W),K=nor(g);if(K<F){listo=F-K<1e-13*F+1e-18;x=y;f=g;F=K;lam=Math.max(lam/8,1e-9);break}lam*=8;if(in2===7)listo=true}
      if(listo)break}}
  const p=p0.map((_,i)=>P(x,i));let err=0;L.forEach((_,i)=>{if(v[i]!=null)err=Math.max(err,Math.abs(dist(p[i],p[(i+1)%n])-v[i]))});for(const [i,j,m] of diags)err=Math.max(err,Math.abs(dist(p[i],p[j])-m));
  /* mismo giro que el dibujo, según el lado más largo */
  let m=0;D0.forEach((d,i)=>{if(d>D0[m])m=i});const a=ang(...L[m])-ang(p[m],p[(m+1)%n]),o=p[m];
  const q=p.map(([x,y])=>[(x-o[0])*Math.cos(a)-(y-o[1])*Math.sin(a),(x-o[0])*Math.sin(a)+(y-o[1])*Math.cos(a)]);
  let desv=0;for(const [a2,b2,c2,g,w] of T)if(w>1){let d=giro(q[a2],q[b2],q[c2])-g;desv=Math.max(desv,Math.abs(Math.atan2(Math.sin(d),Math.cos(d))))}
  const sab=v.filter(x=>x!=null).length+diags.length,cu=cuentas(e,num);
  /* firme: las medidas alcanzan para definir la figura (a escuadra, triángulo o con diagonales) */
  return {p:q,err,desv:desv/G,firme:e.z?(sab>=2*n-3||!!(cu&&cu.sup!=null)):v.every(x=>x!=null),cierre:!diags.length&&cu&&cu.err||0,sup:!e.z?0:cu&&cu.sup!=null&&!cu.err?cu.sup:Math.abs(areaS(q))}}

/* Lleva e a la escala común del croquis (C.u = unidades de dibujo por metro) y acomoda lo que está pegado.
   Devuelve el resultado de resolver o null si no hay medidas. */
function escalar(e,C,num){const E=C.els,tol=1.5,otros=E.filter(o=>o!==e&&o.t==='poli');
  const vert=q=>e.p.findIndex(v=>dist(v,q)<tol),diags=[];
  if(e.z)for(const o of otros)if(!o.z&&o.p.length===2&&o.c[0]){const i=vert(o.p[0]),j=vert(o.p[1]),k=Math.abs(i-j);if(i>=0&&j>=0&&k>1&&k<e.p.length-1)diags.push([i,j,num(o.c[0])])}
  /* los ángulos se toman siempre del dibujo original: corregir una medida no arrastra la deformación anterior */
  const base=e.d||e.p.map(q=>q.map(x=>+x.toFixed(2))),r=resolver({...e,p:base},num,diags);if(!r)return null;
  if(!r.p.every(q=>isFinite(q[0])&&isFinite(q[1]))||r.err>.02){r.mal=true;return r}
  if(!C.u||!E.some(o=>o.esc))C.u=diagCaja(e.p)/diagCaja(r.p);
  const viejo=e.p,Lv=lados(e),B0=caja(viejo);let nu=r.p.map(q=>[q[0]*C.u,q[1]*C.u]);
  /* dónde apoyarla: contra una figura que ya está a escala, si no, en su lugar */
  let apoyo=null;if(!e.esc)for(const o of otros){if(!o.esc)continue;for(const [a,b] of lados(o)){Lv.forEach(([c,d],i)=>{if(apoyo&&apoyo.l>=dist(c,d))return;const x=aSeg(c,a,b),y=aSeg(d,a,b);if(x.d<tol&&y.d<tol&&dist(c,d)>tol)apoyo={i,a,b,c,d,l:dist(c,d)}})}}
  if(apoyo){const {i,a,b,c,d}=apoyo,j=(i+1)%nu.length,g=ang(c,d)-ang(nu[i],nu[j]),o=nu[i];
    nu=nu.map(([x,y])=>[(x-o[0])*Math.cos(g)-(y-o[1])*Math.sin(g),(x-o[0])*Math.sin(g)+(y-o[1])*Math.cos(g)]);
    const l=dist(nu[i],nu[j]),W=dist(a,b),t=[(b[0]-a[0])/W,(b[1]-a[1])/W],pr=q=>(q[0]-a[0])*t[0]+(q[1]-a[1])*t[1];
    const pc=pr(c),pd=pr(d),s=pd>pc?1:-1,lo=Math.min(pc,pd),hi=Math.max(pc,pd);
    /* respeta la esquina compartida; si no hay, queda centrada donde se dibujó, sin salirse de la pared */
    let k=lo<tol?0:W-hi<tol?W-l:(lo+hi)/2-l/2;if(lo>=tol&&W-hi>=tol&&l<W)k=Math.max(0,Math.min(W-l,k));
    const ini=s>0?k:k+l,des=[a[0]+t[0]*ini-nu[i][0],a[1]+t[1]*ini-nu[i][1]];nu=nu.map(q=>[q[0]+des[0],q[1]+des[1]])}
  else{const B1=caja(nu),d=[(B0[0]+B0[2]-B1[0]-B1[2])/2,(B0[1]+B0[3]-B1[1]-B1[3])/2];nu=nu.map(q=>[q[0]+d[0],q[1]+d[1]])}
  /* a dónde va un punto que estaba en la figura (esquina, lado o adentro) */
  const B1=caja(nu),borde=q=>{const i=vert(q);if(i>=0)return nu[i].slice();for(let k=0;k<Lv.length;k++){const x=aSeg(q,...Lv[k]);if(x.d<tol){const a=nu[k],b=nu[(k+1)%nu.length];return [a[0]+(b[0]-a[0])*x.t,a[1]+(b[1]-a[1])*x.t]}}return null};
  const f=(x,a,b,c,d)=>b-a>1e-6?c+(x-a)*(d-c)/(b-a):x+c-a,adentro=q=>[f(q[0],B0[0],B0[2],B1[0],B1[2]),f(q[1],B0[1],B0[3],B1[1],B1[3])];
  const visto=new Set([e]);
  const toca=(o,p)=>{const l=lados({p,z:o.z});return m=>m.p.some(q=>l.some(([a,b])=>aSeg(q,a,b).d<tol))||p.some(q=>lados(m).some(([a,b])=>aSeg(q,a,b).d<tol))};
  const arrastrar=(o,d)=>{if(visto.has(o))return;visto.add(o);const t=toca(o,o.p),sig=otros.filter(m=>!visto.has(m)&&t(m));o.p=o.p.map(q=>[q[0]+d[0],q[1]+d[1]]);for(const m of sig)arrastrar(m,d)};
  /* primero lo de adentro (tabiques, diagonales); después lo pegado por afuera */
  if(e.z)for(const o of otros)if(!o.esc&&o.p.every(q=>dentro(q,viejo)||borde(q))&&!(o.z&&o.p.every(borde))){visto.add(o);o.p=o.p.map(q=>borde(q)||adentro(q))}
  for(const o of otros){if(visto.has(o))continue;
    if(o.esc&&!e.esc)continue;
    let w=null;for(const q of o.p){const b=borde(q);if(b){w=[b[0]-q[0],b[1]-q[1]];break}}
    if(!w)for(let i=0;i<viejo.length;i++)if(lados(o).some(([a,b])=>aSeg(viejo[i],a,b).d<tol)){w=[nu[i][0]-viejo[i][0],nu[i][1]-viejo[i][1]];break}
    if(w&&Math.hypot(...w)>1e-6)arrastrar(o,w)}
  if(e.z)for(const o of E){if(o.t==='txt'&&dentro([o.x,o.y],viejo))[o.x,o.y]=adentro([o.x,o.y]);else if(o.t==='libre'&&o.p.every(q=>dentro(q,viejo)))o.p=o.p.map(adentro)}
  e.p=nu;e.d=base;e.esc=true;e.r={s:+r.sup.toFixed(4),f:r.firme,k:+r.cierre.toFixed(4),g:+r.desv.toFixed(2)};return r}

/* da vuelta una línea sin perder cotas ni muros */
function invertir(e){const n=e.c.length;e.p.reverse();e.c.reverse();if(e.w)e.w=e.w.map(w=>({i:n-1-w.i,a:1-w.b,b:1-w.a,f:w.d,d:w.f}))}
/* normal hacia afuera del lado ab (en líneas abiertas, siempre del mismo lado) */
function afuera(e,a,b){const L=dist(a,b)||1,s=e.z&&areaS(e.p)<0?-1:1;return [(b[1]-a[1])/L*s,-(b[0]-a[0])/L*s]}
/* contorno de cada muro. esc(metros) = unidades de dibujo. En las esquinas donde siguen dos muros, empalman a inglete */
function muros(e,esc){const L=lados(e),n=L.length,W=(e.w||[]).filter(w=>w.i<n);
  const cara=(i,m)=>{const [a,b]=L[i],o=afuera(e,a,b);return [[a[0]+o[0]*m,a[1]+o[1]*m],[b[0]+o[0]*m,b[1]+o[1]*m]]};
  const vec=(w,fin)=>{const j=fin?w.i+1:w.i-1;if(!e.z&&(j<0||j>=n))return null;const k=(j+n)%n;return W.find(v=>v!==w&&v.i===k&&(fin?v.a<.001:v.b>.999))||null};
  return W.map(w=>{const [a,b]=L[w.i],en=(m,t)=>{const c=cara(w.i,m);return [c[0][0]+(c[1][0]-c[0][0])*t,c[0][1]+(c[1][1]-c[0][1])*t]};
    const punta=(m,mk,t,fin)=>{const v=(fin?w.b>.999:w.a<.001)&&vec(w,fin),q=en(m,t);if(!v)return q;const c=cara(w.i,m),d=cara(v.i,mk==='f'?esc(v.f):-esc(v.d)),x=corte(c[0],c[1],d[0],d[1]);return x&&dist(x.q,q)<4*(esc(v.f)+esc(v.d)+esc(w.f)+esc(w.d))?x.q:q};
    const F=esc(w.f),D=-esc(w.d);return {w,P:[punta(F,'f',w.a,false),punta(F,'f',w.b,true),punta(D,'d',w.b,true),punta(D,'d',w.a,false)],a:en(0,w.a),b:en(0,w.b),o:afuera(e,a,b)}})}
/* rayado a 45° de un contorno: tramos separados por paso */
function rayado(P,paso){const S=[],s=Math.SQRT1_2,pr=q=>(q[0]+q[1])*s,h=P.map(pr),a=Math.min(...h),b=Math.max(...h);if(!(paso>0)||(b-a)/paso>800)return S;
  for(let v=Math.ceil(a/paso)*paso;v<b;v+=paso){const t=[];P.forEach((q,i)=>{const r=P[(i+1)%P.length],x=h[i]-v,y=pr(r)-v;if((x>0)===(y>0))return;const u=x/(x-y);t.push([q[0]+(r[0]-q[0])*u,q[1]+(r[1]-q[1])*u])});t.sort((x,y)=>x[0]-y[0]);for(let i=0;i+1<t.length;i+=2)S.push([t[i],t[i+1]])}return S}
/* pasar el dedo sobre los ejes: devuelve los tramos [{e,i,a,b}] que cubrió el trazo */
function sobreEjes(tr,E,k){const M=new Map(),O=E.filter(e=>e.t==='poli'&&!e.diag);if(!O.length)return [];const pts=[];for(let i=1;i<tr.length;i++){const n=Math.max(1,Math.ceil(dist(tr[i-1],tr[i])/(6*k)));for(let j=0;j<n;j++)pts.push([tr[i-1][0]+(tr[i][0]-tr[i-1][0])*j/n,tr[i-1][1]+(tr[i][1]-tr[i-1][1])*j/n])}pts.push(tr[tr.length-1]);
  let fuera=0;for(const q of pts){let r=null,m=42*k,lg=0;for(const e of O)lados(e).forEach(([a,b],i)=>{const s=aSeg(q,a,b),l=dist(a,b);if(s.d<m-1.5*k||(s.d<m+1.5*k&&s.d<42*k&&l>lg*1.02)){m=Math.min(m,s.d);lg=l;r={e,i,t:s.t,l}}});
    if(!r){fuera++;continue}let g=M.get(r.e);if(!g)M.set(r.e,g=new Map());const v=g.get(r.i);if(v){v.a=Math.min(v.a,r.t);v.b=Math.max(v.b,r.t)}else g.set(r.i,{e:r.e,i:r.i,a:r.t,b:r.t,l:r.l})}
  if(fuera>pts.length*.6)return [];const R=[...M.values()].flatMap(g=>[...g.values()]).filter(v=>(v.b-v.a)*v.l>18*k||(v.b-v.a)>.6);
  for(const v of R){if(v.a*v.l<26*k)v.a=0;if((1-v.b)*v.l<26*k)v.b=1}return R}
/* pone un muro en un tramo; si pisa otro, se unen. Devuelve el muro */
function ponerMuro(e,i,a,b,f,d){e.w=e.w||[];for(const w of e.w.filter(w=>w.i===i&&w.a<=b&&w.b>=a)){a=Math.min(a,w.a);b=Math.max(b,w.b);f=w.f;d=w.d;e.w.splice(e.w.indexOf(w),1)}const w={i,a,b,f,d};e.w.push(w);return w}
/* rectángulo arrastrado de esquina a esquina: sigue la dirección de la figura más cercana y se apoya en las paredes */
function rect(a,b,E,k,semi){const paredes=[],dirs=[];let th=0,m=140*k;for(const e of E)if(e.t==='poli'&&!e.diag)for(const [u,v] of lados(e)){paredes.push([u,v]);dirs.push(ang(u,v));const d=Math.min(aSeg(a,u,v).d,aSeg(b,u,v).d);if(d<m&&dist(u,v)>20*k){m=d;th=ang(u,v)}}
  th=((th%(Math.PI/2))+Math.PI/2)%(Math.PI/2);if(th>Math.PI/4)th-=Math.PI/2;const c=Math.cos(th),s=Math.sin(th),dx=b[0]-a[0],dy=b[1]-a[1],w=dx*c+dy*s,h=-dx*s+dy*c;if(Math.abs(w)<14*k||Math.abs(h)<14*k)return null;
  let q=[a,[a[0]+c*w,a[1]+s*w],b.slice(),[a[0]-s*h,a[1]+c*h]].map(x=>x.slice());q=escuadrar(q,true,dirs,paredes,13*k);return {t:'poli',p:q,z:true,c:['','','',''],semi:!!semi,n:''}}
/* al soltar una figura cerca de otra, la pega: esquina con esquina o pared con pared. Devuelve el corrimiento */
function iman(S,E,k){const O=E.filter(o=>o!==S.e&&o.t==='poli'&&!o.diag&&!(S.con||[]).includes(o));let r=null,m=15*k;for(const o of O)for(const v of o.p)for(const q of S.e.p){const d=dist(v,q);if(d<m){m=d;r=[v[0]-q[0],v[1]-q[1]]}}if(r)return r;
  let tot=[0,0],p=S.e.p,usada=null;for(let v=0;v<2;v++){let b=null,mb=15*k;for(const o of O)for(const [u,w] of lados(o))for(const [c,d] of lados({p,z:S.e.z})){const t=ang(u,w);if(difDir(t,ang(c,d))>4*G||(usada!==null&&difDir(t,usada)<20*G))continue;const l=[Math.cos(t),Math.sin(t)],h=(u[0]-c[0])*-l[1]+(u[1]-c[1])*l[0];if(Math.abs(h)>=mb)continue;
      const P=q=>q[0]*l[0]+q[1]*l[1],r1=[P(c),P(d)].sort((x,y)=>x-y),r2=[P(u),P(w)].sort((x,y)=>x-y);if(Math.min(r1[1],r2[1])-Math.max(r1[0],r2[0])<0)continue;mb=Math.abs(h);b=[-l[1]*h,l[0]*h,t]}
    if(!b)break;usada=b[2];tot=[tot[0]+b[0],tot[1]+b[1]];p=p.map(q=>[q[0]+b[0],q[1]+b[1]])}
  return tot}
return {muros,rayado,sobreEjes,ponerMuro,afuera,rect,iman,escalar,resolver,dist,aSeg,dentro,contiene,caja,lados,ang,areaS,interpretar,cruz,cuentas,simp}})();
if(typeof module!=='undefined')module.exports=Trazos;
