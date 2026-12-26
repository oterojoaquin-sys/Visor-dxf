/* Visor DXF · Lectura de DXF: colores ACI, parser y armado de geometría */
/* ---------- colores AutoCAD (ACI) ---------- */
const ACI0=['FG','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','FG','#414141','#808080'];
function hsv(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))))};return `rgb(${f(5)},${f(3)},${f(1)})`}
function aci(i){i=Math.abs(i|0);if(i<10)return ACI0[i];if(i>=250){const g=[51,80,105,130,190,255][i-250]||128;return `rgb(${g},${g},${g})`}
  const m=i%10;return hsv((Math.floor(i/10)-1)*15,m%2?1/3:1,[1,1,.741,.741,.506,.506,.408,.408,.31,.31][m])}
const rgb=n=>'#'+(n&0xffffff).toString(16).padStart(6,'0');

/* ---------- lectura DXF ---------- */
const num=(r,c,d=0)=>{for(const p of r.g)if(p[0]===c){const v=parseFloat(p[1]);return isNaN(v)?d:v}return d};
const str=(r,c,d='')=>{for(const p of r.g)if(p[0]===c)return p[1];return d};
const all=(r,c)=>r.g.filter(p=>p[0]===c).map(p=>parseFloat(p[1]));
const dec=s=>s.replace(/%%[dD]/g,'°').replace(/%%[cC]/g,'Ø').replace(/%%[pP]/g,'±').replace(/%%[uUoOkK]/g,'').replace(/\\U\+([0-9a-fA-F]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));

function parse(txt){
  const L=txt.split(/\r\n|\r|\n/),recs=[],hdr={};let sec='',r=null,hv=null;
  for(let i=0;i+1<L.length;i+=2){
    const c=parseInt(L[i],10);if(isNaN(c)){i--;continue}
    const v=L[i+1];
    if(c===0){const t=v.trim();
      if(t==='SECTION'){sec=(L[i+3]||'').trim();i+=2;r=null;continue}
      if(t==='ENDSEC'){sec='';r=null;continue}
      if(sec==='HEADER')continue;
      r={t,g:[],sec};recs.push(r);continue}
    if(sec==='HEADER'){if(c===9)hv=v.trim();else if(hv&&!(hv in hdr))hdr[hv]=v.trim();continue}
    if(r)r.g.push([c,v]);
  }
  const layers=new Map(),blocks=new Map(),top=[],paper=[],brs=[],orden=new Map(),lts=new Map(),sts=new Map(),dst=new Map(),lays=new Map(),layH=new Map(),defs=new Map();let blk=null;
  hdr.$defs=defs;hdr.$lts=lts;hdr.$sts=sts;hdr.$dst=dst;hdr.$stH=new Map(); // IMAGEDEF: archivo y tamaño de cada foto insertada
  for(const r of recs){
    if(r.sec==='TABLES'){if(r.t==='LAYER'){const n=str(r,2).trim(),c=num(r,62,7),tc=str(r,420,'');layH.set(str(r,5).trim(),n);
      layers.set(n,{name:n,color:tc?rgb(+tc):aci(c),on:c>=0&&!(num(r,70,0)&1),n:0,lt:str(r,6,'').trim().toUpperCase(),lw:num(r,370,-3)})}
      else if(r.t==='LTYPE')lts.set(str(r,2).trim().toUpperCase(),tipoLinea(r));
      else if(r.t==='STYLE'){const e=estilo(r);if(str(r,2).trim())sts.set(str(r,2).trim().toUpperCase(),e);hdr.$stH.set(str(r,5).trim(),e)}
      else if(r.t==='DIMSTYLE')dst.set(str(r,2).trim().toUpperCase(),{asz:num(r,41,2.5),esc:num(r,40,1)||1});
      else if(r.t==='BLOCK_RECORD')brs.push({name:str(r,2).trim(),h:str(r,5).trim(),lay:str(r,340).trim()});continue}
    if(r.sec==='BLOCKS'){if(r.t==='BLOCK'){blk={name:str(r,2).trim(),bx:num(r,10),by:num(r,20),ents:[]};blocks.set(blk.name,blk)}
      else if(r.t==='ENDBLK')blk=null;else if(blk)blk.ents.push(r);continue}
    if(r.sec==='ENTITIES'){if(num(r,67,0)===1)paper.push(r);else top.push(r);continue}
    if(r.t==='SORTENTSTABLE'){let a='';for(const [c,v] of r.g)if(c===331)a=v.trim();else if(c===5&&a){orden.set(a,parseInt(v,16));a=''}continue}
    if(r.sec==='OBJECTS'&&r.t==='IMAGEDEF'){defs.set(str(r,5).trim(),{n:dec(str(r,1)),w:num(r,10),h:num(r,20)});continue}
    if(r.sec==='OBJECTS'&&r.t==='LAYOUT'){const ns=r.g.filter(q=>q[0]===1).map(q=>q[1].trim()).filter(Boolean);
      lays.set(str(r,5).trim(),{name:ns[ns.length-1]||'',tab:num(r,71,99),lim:[num(r,10),num(r,20),num(r,11),num(r,21)]})}
  }
  /* orden de dibujo (traer al frente / enviar atrás) */
  const ord=l=>{if(!orden.size||!l.some(e=>orden.has(str(e,5).trim())))return l;return l.map((e,i)=>{const h=str(e,5).trim();return [orden.get(h)??parseInt(h,16)??0,i,e]}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])};hdr.$ord=ord;
  const model=build(ord(group(top)),blocks,layers,hdr);model.name='Modelo';model.layouts=espacios(paper,brs,lays,layH,blocks,layers,hdr,model);
  return model;
}
/* Layouts (espacio papel): cada *Paper_Space es una presentación con sus ventanas gráficas */
function duenio(r){let dentro=false;for(const [c,v] of r.g){if(c===102)dentro=v.trim().startsWith('{');else if(c===330&&!dentro)return v.trim()}return ''}
function espacios(paper,brs,lays,layH,blocks,layers,hdr,model){
  const pbr=brs.filter(b=>/^\*paper_space/i.test(b.name)),out=[];
  if(!pbr.length&&paper.length)pbr.push({name:'*Paper_Space',h:'',lay:''});
  const act=(pbr.find(b=>b.name.toLowerCase()==='*paper_space')||pbr[0]||{}).h,por=new Map();
  for(const r of paper){let h=duenio(r);if(!pbr.some(b=>b.h===h))h=act;if(!por.has(h))por.set(h,[]);por.get(h).push(r)}
  pbr.forEach((b,i)=>{const L=lays.get(b.lay),bk=blocks.get(b.name);
    const list=[...(por.get(b.h)||[]),...(bk?bk.ents:[])];
    const vps=list.filter(r=>r.t==='VIEWPORT').map(r=>({cx:num(r,10),cy:num(r,20),w:num(r,40),h:num(r,41),vcx:num(r,12),vcy:num(r,22),vh:num(r,45),tx:num(r,17),ty:num(r,27),tw:num(r,51,0)*DEG,
      st:num(r,68,1),id:num(r,69,2),lo:layers.get(str(r,8,'0').trim())||{on:true,color:'FG'},cl:recorteVp(r,list),fz:new Set(r.g.filter(q=>q[0]===331||q[0]===341).map(q=>layH.get(q[1].trim())).filter(Boolean))}))
      .filter(v=>v.id!==1&&v.st!==0&&v.w>0&&v.h>0&&v.vh>0);
    const S=build(hdr.$ord(group(list.filter(r=>r.t!=='VIEWPORT'))),blocks,layers,hdr);
    if(!S.prims.length&&!S.texts.length&&!S.fotos.length&&!vps.length)return;
    S.paper=true;S.psl=+(hdr.$PSLTSCALE??1);S.mm=L&&L.lim[2]-L.lim[0]<150?.1:1;S.model=model;S.vps=vps;S.name=(L&&L.name)||('Layout '+(i+1));S.tab=L?L.tab:99+i;
    S.lim=L&&L.lim[2]>L.lim[0]&&L.lim[3]>L.lim[1]?L.lim:null;
    const bb=S.bb,ext=(x,y)=>{bb[0]=Math.min(bb[0],x);bb[1]=Math.min(bb[1],y);bb[2]=Math.max(bb[2],x);bb[3]=Math.max(bb[3],y)};
    for(const v of vps){ext(v.cx-v.w/2,v.cy-v.h/2);ext(v.cx+v.w/2,v.cy+v.h/2)}
    if(S.lim){ext(S.lim[0],S.lim[1]);ext(S.lim[2],S.lim[3])}
    out.push(S)});
  return out.sort((a,b)=>a.tab-b.tab);
}
/* ventana gráfica con contorno propio (recortada con una polilínea o un círculo) */
function recorteVp(r,list){const h=str(r,340).trim();if(!h||!(num(r,90,0)&65536))return null;const e=list.find(x=>str(x,5).trim()===h);if(!e)return null;
  if(e.t==='LWPOLYLINE'){const v=[];let c=null;for(const [k,s] of e.g){if(k===10){c=[+s,0,0];v.push(c)}else if(c&&k===20)c[1]=+s;else if(c&&k===42)c[2]=+s}return bulgePts(v,true)}
  if(e.t==='CIRCLE')return arcPts([],num(e,10),num(e,20),num(e,40),0,2*Math.PI);return null}
/* tipo de línea: [{l:largo (0 = punto, <0 = hueco), tx, h, r, abs, dx, dy, st}] */
function tipoLinea(r){const E=[];let e=null;for(const [c,v] of r.g){if(c===49){e={l:+v};E.push(e)}else if(!e)continue;else if(c===74)e.f=+v;else if(c===9)e.tx=v.trim();else if(c===46)e.h=+v;else if(c===50)e.r=+v;else if(c===44)e.dx=+v;else if(c===45)e.dy=+v;else if(c===340)e.st=v.trim()}
  const T=E.reduce((a,x)=>a+Math.abs(x.l),0);return E.length>1&&T>0?{E,T}:null}
function estilo(r){let fam='',B=false,I=false;for(let i=0;i<r.g.length;i++)if(r.g[i][0]===1000&&r.g[i-1]&&r.g[i-1][0]===1001&&r.g[i-1][1].trim()==='ACAD'){fam=r.g[i][1].trim();const n=r.g[i+1];if(n&&n[0]===1071){B=!!(+n[1]&0x2000000);I=!!(+n[1]&0x1000000)}}
  const a=str(r,3).trim();return {f:famDe(fam||a,B,I),w:num(r,41,1)||1,ob:num(r,50,0),h:num(r,40,0)}}
function group(list){const out=[];let pl=null;for(const r of list){
  if(r.t==='VERTEX'){if(pl)pl.verts.push(r);continue}
  if(r.t==='SEQEND'){pl=null;continue}
  pl=null;if(r.t==='POLYLINE'){r.verts=[];pl=r}out.push(r)}return out}

const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const ID=[1,0,0,1,0,0],FLIP=[-1,0,0,1,0,0];
function arcPts(o,cx,cy,r,a0,a1){const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/(Math.PI/90)));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push(cx+r*Math.cos(a),cy+r*Math.sin(a))}return o}
function bulgePts(v,closed){const o=[],n=v.length;
  for(let i=0;i<n;i++){const p=v[i];o.push(p[0],p[1]);const q=i+1<n?v[i+1]:closed?v[0]:null;const b=p[2];
    if(!q||Math.abs(b)<1e-9)continue;
    const dx=q[0]-p[0],dy=q[1]-p[1],c=Math.hypot(dx,dy);if(!c)continue;
    const f=(1-b*b)/(4*b),cx=(p[0]+q[0])/2-dy*f,cy=(p[1]+q[1])/2+dx*f,r=Math.hypot(p[0]-cx,p[1]-cy),a0=Math.atan2(p[1]-cy,p[0]-cx),sw=4*Math.atan(b);
    const t=arcPts([],cx,cy,r,a0,a0+sw);for(let j=2;j<t.length-2;j++)o.push(t[j])}
  return o}
function deBoor(t,K,P,p){let k=p;const n=P.length;while(k<n-1&&t>=K[k+1])k++;
  const d=[];for(let j=0;j<=p;j++)d.push(P[j+k-p].slice());
  for(let r=1;r<=p;r++)for(let j=p;j>=r;j--){const i0=j+k-p,den=K[j+1+k-r]-K[i0],a=den?(t-K[i0])/den:0;d[j][0]=(1-a)*d[j-1][0]+a*d[j][0];d[j][1]=(1-a)*d[j-1][1]+a*d[j][1]}
  return d[p]}

/* contornos de un sombreado: lista de anillos de puntos */
function anillos(r){const g=r.g;let i=g.findIndex(q=>q[0]===91);if(i<0)return {R:[],i:g.length};let n=+g[i][1];i++;const R=[];
  const lee=c=>{while(i<g.length&&g[i][0]!==c)i++;return i<g.length?+g[i++][1]:0};const hay=c=>i<g.length&&g[i][0]===c;
  for(;n>0&&i<g.length;n--){const fl=lee(92);let P=[];
    if(fl&2){const bu=lee(72);lee(73);const k=lee(93),v=[];for(let j=0;j<k;j++){const x=lee(10),y=lee(20);v.push([x,y,bu&&hay(42)?+g[i++][1]:0])}P=bulgePts(v,true)}
    else{const k=lee(93);for(let j=0;j<k;j++){const t=lee(72);
        if(t===1){P.push(lee(10),lee(20),lee(11),lee(21))}
        else if(t===2){const x=lee(10),y=lee(20),R2=lee(40);let a=lee(50)*DEG,b=lee(51)*DEG;const ccw=lee(73);if(b<=a)b+=2*Math.PI;ccw?arcPts(P,x,y,R2,a,b):arcPts(P,x,y,R2,-a,-b)}
        else if(t===3){const x=lee(10),y=lee(20),mx=lee(11),my=lee(21),q=lee(40);let a=lee(50)*DEG,b=lee(51)*DEG;const s=lee(73)?1:-1;if(b<=a)b+=2*Math.PI;for(let u=0;u<=60;u++){const w=s*(a+(b-a)*u/60),C=Math.cos(w),S=Math.sin(w);P.push(x+C*mx-S*my*q,y+C*my+S*mx*q)}}
        else if(t===4){const p=lee(94),rat=lee(73);lee(74);const nk=lee(95),nc=lee(96),K=[],C=[];for(let u=0;u<nk;u++)K.push(lee(40));for(let u=0;u<nc;u++){C.push([lee(10),lee(20)]);if(rat&&hay(42))i++}
          if(C.length>p&&K.length===C.length+p+1){const a=K[p],b=K[C.length];for(let u=0;u<=nc*8;u++){const q=deBoor(Math.min(a+(b-a)*u/(nc*8),b-1e-12*(b-a||1)),K,C,p);P.push(q[0],q[1])}}else for(const q of C)P.push(q[0],q[1])}}}
    if(P.length>5){P.tx=!!(fl&8);R.push(P)}}
  return {R,i}}
/* líneas de un sombreado recortadas al contorno → [x0,y0,x1,y1,…] */
function tramado(r,R,i0){const g=r.g.slice(i0),S=[];let b=[1/0,1/0,-1/0,-1/0];for(const P of R)for(let i=0;i<P.length;i+=2){b[0]=Math.min(b[0],P[i]);b[1]=Math.min(b[1],P[i+1]);b[2]=Math.max(b[2],P[i]);b[3]=Math.max(b[3],P[i+1])}
  const F=[];let f=null;for(const [c,v] of g){if(c===53){f={a:+v*DEG,x:0,y:0,dx:0,dy:0,d:[]};F.push(f)}else if(!f)continue;else if(c===43)f.x=+v;else if(c===44)f.y=+v;else if(c===45)f.dx=+v;else if(c===46)f.dy=+v;else if(c===49)f.d.push(+v);else if(c===98||c===47)break}
  for(const f of F){const c=Math.cos(f.a),s=Math.sin(f.a),paso=-f.dx*s+f.dy*c,av=f.dx*c+f.dy*s;if(Math.abs(paso)<1e-9)continue;
    const cor=[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].map(([x,y])=>(-(x-f.x)*s+(y-f.y)*c)/paso),k0=Math.ceil(Math.min(...cor)),k1=Math.floor(Math.max(...cor));if(k1-k0>4000)return null;
    const T=f.d.reduce((a,x)=>a+Math.abs(x),0);
    for(let k=k0;k<=k1;k++){const h=k*paso,ts=[],hue=[];for(const P of R){const ts0=ts,L0=[];for(let i=0,n=P.length;i<n;i+=2){const j=(i+2)%n,h0=-(P[i]-f.x)*s+(P[i+1]-f.y)*c-h,h1=-(P[j]-f.x)*s+(P[j+1]-f.y)*c-h;if((h0>0)===(h1>0))continue;const u=h0/(h0-h1);(P.tx?L0:ts0).push((P[i]+(P[j]-P[i])*u-f.x)*c+(P[i+1]+(P[j+1]-P[i+1])*u-f.y)*s)}if(L0.length>1)hue.push([Math.min(...L0),Math.max(...L0)])}
      ts.sort((a,b)=>a-b);
      /* los recuadros de los textos nunca se rayan */
      if(hue.length){let V=[];for(let i=0;i+1<ts.length;i+=2)V.push([ts[i],ts[i+1]]);for(const [a,b] of hue)V=V.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[...(a>p?[[p,a]]:[]),...(b<q?[[b,q]]:[])]);ts.length=0;for(const v of V)ts.push(...v)}const pon=(a,b)=>S.push(f.x+a*c-h*s,f.y+a*s+h*c,f.x+b*c-h*s,f.y+b*s+h*c);
      for(let i=0;i+1<ts.length;i+=2){const a=ts[i],e=ts[i+1];if(!T||(e-a)/T>3000){pon(a,e);continue}
        let p=k*av+Math.floor((a-k*av)/T)*T;while(p<e)for(const d of f.d){const q=p+Math.abs(d);if(d>=0){const u=Math.max(p,a),w=Math.min(d?q:p+T*.01,e);if(w>u)pon(u,w)}p=q;if(p>=e)break}}
      if(S.length>400000)return null}}
  return S}

function build(top,blocks,layers,hdr){
  const prims=[],texts=[],snaps=[],fotos=[],lts=hdr.$lts||new Map(),sts=hdr.$sts||new Map(),LTS=+(hdr.$LTSCALE??1)||1,pdm=+(hdr.$PDMODE??0)||0,pds=+(hdr.$PDSIZE??0)||0;
  /* atributos de la entidad en curso: tipo de línea, ancho, capa del bloque congelada */
  let at={},seq=0;const STD=sts.get('STANDARD')||{f:famDe('txt'),w:1,ob:0,h:0};
  const lay=n=>{let l=layers.get(n);if(!l){l={name:n,color:'FG',on:true,n:0};layers.set(n,l)}return l};
  const tf=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const sc=m=>Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));
  let I=null;const inf=(t,L,B,o)=>Object.assign({t,L,B},o);
  function poly(pts,z,m,c,lo){const o=new Array(pts.length);let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
    for(let i=0;i<pts.length;i+=2){const x=m[0]*pts[i]+m[2]*pts[i+1]+m[4],y=m[1]*pts[i]+m[3]*pts[i+1]+m[5];o[i]=x;o[i+1]=y;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(!isFinite(x0+x1+y0+y1))return;prims.push({p:o,z,c,lo,b:[x0,y0,x1,y1],I,n:seq++,lt:at.lt,le:at.le,lw:at.lw,w:at.w?at.w*sc(m):0,pa:at.pa});lo.n++}
  /* relleno: anillos de puntos en coordenadas del dibujo. tapa = WIPEOUT (color de fondo) */
  function relleno(R,m,c,lo,tapa){const F=[];let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const P of R){const o=new Array(P.length);for(let i=0;i<P.length;i+=2){const q=tf(m,P[i],P[i+1]);o[i]=q[0];o[i+1]=q[1];x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}F.push(o)}
    if(!F.length||!isFinite(x0+x1+y0+y1))return;prims.push({f:F,p:F[0],z:true,c,lo,b:[x0,y0,x1,y1],I:null,n:seq++,tapa,pa:at.pa});lo.n++}
  function segs(S,m,c,lo){const o=new Array(S.length);let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(let i=0;i<S.length;i+=2){const q=tf(m,S[i],S[i+1]);o[i]=q[0];o[i+1]=q[1];x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
    if(o.length&&isFinite(x0+x1+y0+y1)){prims.push({sg:true,p:o,z:false,c,lo,b:[x0,y0,x1,y1],I:null,n:seq++,pa:at.pa});lo.n++}}
  /* polilínea con ancho variable: un cuadrilátero por tramo */
  function anchos(v,z,m,c,lo){const R=[],n=v.length;for(let i=0;i<(z?n:n-1);i++){const a=v[i],b=v[(i+1)%n],w0=a[3]||0,w1=a[4]||0;if(!w0&&!w1)continue;const P=bulgePts([a,[b[0],b[1],0]],false),k=P.length/2,A=[],B=[];
      for(let j=0;j<k;j++){const p=Math.max(0,j-1),q=Math.min(k-1,j+1),dx=P[2*q]-P[2*p],dy=P[2*q+1]-P[2*p+1],l=Math.hypot(dx,dy)||1,w=(w0+(w1-w0)*j/(k-1||1))/2;A.push([P[2*j]-dy/l*w,P[2*j+1]+dx/l*w]);B.unshift([P[2*j]+dy/l*w,P[2*j+1]-dx/l*w])}R.push([...A,...B].flat())}for(const q of R)relleno([q],m,c,lo)}
  function polil(v,z,m,c,lo){const w=v.length&&v.every(p=>p[3]===v[0][3]&&p[4]===v[0][3])?v[0][3]:0;if(w>0){at={...at,w,lt:null};poly(bulgePts(v,z),z,m,c,lo)}else{if(v.some(p=>p[3]||p[4]))anchos(v,z,m,c,lo);poly(bulgePts(v,z),z,m,c,lo)}}
  function snap(m,...xy){for(let i=0;i+1<xy.length;i+=2){const p=tf(m,xy[i],xy[i+1]);if(isFinite(p[0]+p[1]))snaps.push(p[0],p[1])}}
  /* o: {P:párrafos, mt, an:ancho de párrafo (en alturas), ls, le, fit, fitA, esp:1 atrás|2 cabeza abajo, wf, ob, mk} */
  function text(m,x,y,h,rot,o,c,lo,ha,va){if(!h)return;const s=textoDe(o.P);if(!s.trim())return;const p=tf(m,x,y),k=sc(m);if(!isFinite(p[0]+p[1])||!k)return;
    const C=Math.cos(rot),S=Math.sin(rot),ob=Math.tan((o.ob||0)*DEG),ex=o.esp&2?-1:1,ey=o.esp&4?-1:1,a=[C*ex,S*ex,(-S+C*ob)*ey,(C+S*ob)*ey],M=[m[0]*a[0]+m[2]*a[1],m[1]*a[0]+m[3]*a[1],m[0]*a[2]+m[2]*a[3],m[1]*a[2]+m[3]*a[3]].map(v=>v*h);
    texts.push({x:p[0],y:p[1],h:h*k,r:Math.atan2(M[1],M[0]),s,c,lo,ha,va,I,n:seq++,M,h0:h,pa:at.pa,...o});lo.n++}
  const dstDe=r=>hdr.$dst&&hdr.$dst.get(str(r,3,'STANDARD').trim().toUpperCase())||{asz:2.5,esc:1};
  function flecha(a,t,m,c,lo){const dx=a[2]-a[0],dy=a[3]-a[1],l=Math.hypot(dx,dy);if(!l||l<t)return;const ux=dx/l*t,uy=dy/l*t;relleno([[a[0],a[1],a[0]+ux-uy/6,a[1]+uy+ux/6,a[0]+ux+uy/6,a[1]+uy-ux/6]],m,c,lo)}
  function ent(r,m,cx,depth){
    const L0=str(r,8,'0').trim(),L=(L0==='0'&&cx.L)?cx.L:L0,lo=lay(L);
    const tc=str(r,420,''),ci=num(r,62,256);
    const c=tc?rgb(+tc):ci===256?lo.color:ci===0?(cx.c||'FG'):aci(ci);
    const mo=num(r,230,1)<0?mul(m,FLIP):m,B=cx.B||'';
    if(num(r,60,0)===1)return;
    let ln=str(r,6,'BYLAYER').trim().toUpperCase();const lt=ln==='BYLAYER'?lts.get(lo.lt||''):ln==='BYBLOCK'?cx.lt:lts.get(ln);
    let lw=num(r,370,-1);lw=lw===-1?(lo.lw??-3):lw===-2?(cx.lw??-3):lw;const le=LTS*num(r,48,1);
    at={lt:lt||null,le,lw,w:0,pa:cx.pa};const est=()=>sts.get(str(r,7,'STANDARD').trim().toUpperCase())||STD;
    switch(r.t){
    case 'LINE':{const a=[num(r,10),num(r,20),num(r,11),num(r,21)];I=inf('Línea',L,B,{v:[tf(m,a[0],a[1]),tf(m,a[2],a[3])]});poly(a,false,m,c,lo);snap(m,...a);break}
    case 'LWPOLYLINE':{const v=[];let cur=null;for(const [k,s] of r.g){if(k===10){cur=[+s,0,0];v.push(cur)}else if(cur&&k===20)cur[1]=+s;else if(cur&&k===42)cur[2]=+s;else if(cur&&k===40)cur[3]=+s;else if(cur&&k===41)cur[4]=+s}const gw=num(r,43,0);for(const p of v){p[3]=p[3]??gw;p[4]=p[4]??gw}
      const z=!!(num(r,70,0)&1);I=inf('Polilínea',L,B,{v:v.map(p=>tf(mo,p[0],p[1])),z});polil(v,z,mo,c,lo);for(const p of v)snap(mo,p[0],p[1]);break}
    case 'POLYLINE':{const f=num(r,70,0);if(f&80)break;const v=r.verts.filter(q=>!(num(q,70,0)&16)).map(q=>[num(q,10),num(q,20),num(q,42),num(q,40,num(r,40,0)),num(q,41,num(r,41,0))]);
      const mm=f&8?m:mo,z=!!(f&1);I=inf('Polilínea',L,B,{v:v.map(p=>tf(mm,p[0],p[1])),z});polil(v,z,mm,c,lo);for(const p of v)snap(mm,p[0],p[1]);break}
    case 'CIRCLE':{const x=num(r,10),y=num(r,20),R=num(r,40);I=inf('Círculo',L,B,{c:tf(mo,x,y),r:R*sc(mo)});poly(arcPts([],x,y,R,0,2*Math.PI),true,mo,c,lo);snap(mo,x,y);break}
    case 'ARC':{const x=num(r,10),y=num(r,20),R=num(r,40);let a0=num(r,50)*DEG,a1=num(r,51)*DEG;if(a1<=a0)a1+=2*Math.PI;
      I=inf('Arco',L,B,{c:tf(mo,x,y),r:R*sc(mo),v:[tf(mo,x+R*Math.cos(a0),y+R*Math.sin(a0)),tf(mo,x+R*Math.cos(a1),y+R*Math.sin(a1))]});poly(arcPts([],x,y,R,a0,a1),false,mo,c,lo);snap(mo,x+R*Math.cos(a0),y+R*Math.sin(a0),x+R*Math.cos(a1),y+R*Math.sin(a1),x,y);break}
    case 'ELLIPSE':{const x=num(r,10),y=num(r,20),Mx=num(r,11),My=num(r,21),q=num(r,40,1);let t0=num(r,41,0),t1=num(r,42,2*Math.PI);if(t1<=t0)t1+=2*Math.PI;
      const o=[],n=Math.max(8,Math.ceil((t1-t0)/(Math.PI/90)));for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,C=Math.cos(t),S=Math.sin(t);o.push(x+C*Mx-S*My*q,y+C*My+S*Mx*q)}
      I=inf('Elipse',L,B,{c:tf(m,x,y)});poly(o,false,m,c,lo);snap(m,x,y);break}
    case 'SPLINE':{const p=num(r,71,3),X=all(r,10),Y=all(r,20),K=all(r,40),FX=all(r,11),FY=all(r,21);let o=[];
      const P=X.map((x,i)=>[x,Y[i]]);
      if(P.length>p&&K.length===P.length+p+1){const t0=K[p],t1=K[P.length],n=P.length*10;for(let i=0;i<=n;i++){const t=Math.min(t0+(t1-t0)*i/n,t1-1e-12*(t1-t0||1));const q=deBoor(t,K,P,p);o.push(q[0],q[1])}}
      else if(FX.length>1)FX.forEach((x,i)=>o.push(x,FY[i]));else P.forEach(q=>o.push(q[0],q[1]));
      I=inf('Spline',L,B,{});poly(o,!!(num(r,70,0)&1),m,c,lo);break}
    case 'POINT':{const p=tf(m,num(r,10),num(r,20));if(isFinite(p[0]+p[1])){const pm=cx.B==='Cota'?0:pdm;prims.push({p,pt:true,pm,ps:pds*(pds>0?1:1),n:seq++,pa:at.pa,c,lo,b:[p[0],p[1],p[0],p[1]],I:inf('Punto',L,B,{v:[p]})});lo.n++;snaps.push(p[0],p[1])}break}
    case 'IMAGE':{const im=imagenDe(r,m,hdr.$defs,lo,null);if(im){fotos.push(im);lo.n++}break}
    case 'SOLID':case 'TRACE':case '3DFACE':{const o=r.t==='3DFACE'?[10,11,12,13]:[10,11,13,12],a=[];for(const k of o)a.push(num(r,k,num(r,12)),num(r,k+10,num(r,22)));I=inf('Sólido',L,B,{});if(r.t==='3DFACE')poly(a,true,m,c,lo);else relleno([a],mo,c,lo);break}
    case 'HATCH':{const {R,i}=anillos(r);if(!R.length)break;if(num(r,70,0)===1){relleno(R,mo,c,lo);break}const S=tramado(r,R,i);if(S)segs(S,mo,c,lo);break}
    case 'WIPEOUT':{const X=all(r,14),Y=all(r,24);if(X.length<2)break;const q=num(r,71,1)===1?[[X[0],Y[0]],[X[1],Y[0]],[X[1],Y[1]],[X[0],Y[1]]]:X.map((x,i)=>[x,Y[i]]);
      const x0=num(r,10),y0=num(r,20),ux=num(r,11),uy=num(r,21),vx=num(r,12),vy=num(r,22);relleno([q.flatMap(([a,b])=>[x0+ux*(a+.5)+vx*(.5-b),y0+uy*(a+.5)+vy*(.5-b)])],m,c,lo,true);break}
    case 'MLINE':{const V=[];let v=null;for(const [k,s] of r.g){if(k===11){v={x:+s,y:0,mx:0,my:0,e:[],ab:0};V.push(v)}else if(!v)continue;else if(k===21)v.y=+s;else if(k===13)v.mx=+s;else if(k===23)v.my=+s;else if(k===74){v.ab=1}else if(k===41&&v.ab){v.e.push(+s);v.ab=0}}
      const ne=V.length?V[0].e.length:0,z=!!(num(r,71,0)&2);I=inf('Multilínea',L,B,{v:V.map(q=>tf(m,q.x,q.y)),z});for(let k=0;k<ne;k++)poly(V.flatMap(q=>[q.x+q.mx*(q.e[k]||0),q.y+q.my*(q.e[k]||0)]),z,m,c,lo);break}
    case 'RAY':case 'XLINE':{const x=num(r,10),y=num(r,20),dx=num(r,11),dy=num(r,21),Q=1e5;I=inf('Línea auxiliar',L,B,{v:[tf(m,x,y)]});const a=prims.length;poly([x-(r.t==='XLINE'?dx*Q:0),y-(r.t==='XLINE'?dy*Q:0),x+dx*Q,y+dy*Q],false,m,c,lo);if(prims.length>a)prims[a].inf=true;break}
    case 'MULTILEADER':case 'MLEADER':{let ll=false,P=null,h=0,tx='',ix=null,iy=null,th=0,en=false,col=c;const ls=[];for(const [k,s] of r.g){const t=s.trim();if(k===300&&/^CONTEXT_DATA/.test(t))en=true;else if(k===304&&/^LEADER_LINE/.test(t)){ll=true;P=[];ls.push(P)}else if(k===305)ll=false;else if(ll&&k===10)P.push(+s);else if(ll&&k===20)P.push(+s);
        else if(en&&k===304)tx=s;else if(en&&k===41&&!th)th=+s;else if(en&&k===12)ix=+s;else if(en&&k===22&&iy===null)iy=+s;else if(k===302&&/^LEADER\{/.test(t))h=1;else if(h===1&&k===10){h=2;P=[+s];ls.fin=P}else if(h===2&&k===20){P.push(+s);h=3}}
      I=inf('Directriz',L,B,{});for(const q of ls){const f=ls.fin||[];if(q.length>=2&&f.length===2)q.push(...f);if(q.length>=4){poly(q,false,m,c,lo);flecha(q,th||1,m,c,lo)}}
      if(tx&&ix!==null){I=inf('Texto',L,B,{s:textoDe(tramosM(tx,STD.f)),v:[tf(m,ix,iy)]});text(m,ix,iy,th||1,0,{P:tramosM(tx,STD.f),mt:true,wf:STD.w},c,lo,0,3)}break}
    case 'LEADER':{const X=all(r,10),Y=all(r,20),a=[];X.forEach((x,i)=>a.push(x,Y[i]));I=inf('Directriz',L,B,{});poly(a,false,m,c,lo);if(num(r,71,1)&&a.length>3){const d=dstDe(r);flecha(a,d.asz*d.esc,m,c,lo)}break}
    case 'TEXT':case 'ATTRIB':{if(r.t==='ATTRIB'&&num(r,70,0)&1)break;
      let ha=num(r,72,0),va=num(r,74,num(r,73,0));if(r.t==='TEXT')va=num(r,73,0);
      let x=num(r,10),y=num(r,20);
      const E=est(),h=num(r,40,1),x2=num(r,11,x),y2=num(r,21,y);let rot=num(r,50,0)*DEG,fit=0;const fitA=ha===3;
      if(ha===3||ha===5){fit=Math.hypot(x2-x,y2-y)/h;if(fit>0)rot=Math.atan2(y2-y,x2-x);ha=0;va=0}
      else if(ha||va){x=x2;y=y2}
      if(ha===4){ha=1;va=2}
      const P=tramosT(str(r,1),E.f);I=inf('Texto',L,B,{s:textoDe(P),v:[tf(mo,num(r,10),num(r,20))]});
      text(mo,x,y,h,rot,{P,wf:num(r,41,1)||1,ob:num(r,51,0),esp:num(r,71,0),fit,fitA},c,lo,ha,va);break}
    case 'MTEXT':{const E=est(),a=num(r,71,1),h=num(r,40,1)||1,P=tramosM(r.g.filter(p=>p[0]===3).map(p=>p[1]).join('')+str(r,1),E.f);
      const rot=r.g.some(p=>p[0]===11)?Math.atan2(num(r,21),num(r,11)):num(r,50,0)*DEG,bf=num(r,90,0),fc=num(r,63,0);
      I=inf('Texto',L,B,{s:textoDe(P),v:[tf(mo,num(r,10),num(r,20))]});
      text(mo,num(r,10),num(r,20),h,rot,{P,mt:true,an:num(r,41,0)/h,ls:num(r,44,1)||1,le:num(r,73,1),wf:E.w,ob:E.ob,mk:bf&3?{e:num(r,45,1.5),c:bf&2?null:r.g.some(q=>q[0]===421)?rgb(num(r,421)):aci(fc)}:null},c,lo,(a-1)%3,[3,2,1][Math.floor((a-1)/3)]??3);break}
    case 'ACAD_TABLE':
    case 'INSERT':{const b=blocks.get(str(r,2).trim());if(!b||depth>12)break;
      if(!b.g)b.g=(hdr.$ord||(l=>l))(group(b.ents));
      const tb=r.t==='ACAD_TABLE',sx=tb?1:num(r,41,1),sy=tb?1:num(r,42,1),ro=r.t==='ACAD_TABLE'?Math.atan2(num(r,21,0),num(r,11,1)):num(r,50,0)*DEG,co=Math.cos(ro),si=Math.sin(ro),ix=num(r,10),iy=num(r,20);
      const nc=tb?1:Math.max(1,num(r,70,1)|0),nr=tb?1:Math.max(1,num(r,71,1)|0),dc=num(r,44,0),dr=num(r,45,0);
      for(let i=0;i<nc&&i<200;i++)for(let j=0;j<nr&&j<200;j++){
        const ex=ix+co*i*dc-si*j*dr,ey=iy+si*i*dc+co*j*dr;
        const mi=[co*sx,si*sx,-si*sy,co*sy,ex-(co*sx*b.bx-si*sy*b.by),ey-(si*sx*b.bx+co*sy*b.by)];
        const mm=mul(mo,mi),nx={L,c,B:B||str(r,2).trim(),lt:at.lt,lw:at.lw,pa:lo.on?cx.pa:lo};for(const e of b.g)ent(e,mm,nx,depth+1);if(i===0&&j===0)snap(mo,ix,iy)}
      break}
    case 'DIMENSION':{const b=blocks.get(str(r,2).trim());
      if(b&&depth<12){if(!b.g)b.g=group(b.ents);const nx={L,c,B:'Cota',lt:at.lt,lw:at.lw,pa:cx.pa};for(const e of b.g)ent(e,m,nx,depth+1)}
      else{const t=str(r,1)||num(r,42,0).toFixed(2);I=inf('Cota',L,B,{});text(m,num(r,11),num(r,21),2.5,num(r,53,0)*DEG,{P:tramosM(t.replace('<>',num(r,42,0).toFixed(2)),STD.f),mt:true},c,lo,1,2)}
      break}
    }
  }
  for(const r of top)ent(r,ID,{},0);
  /* capas de dibujo: cada relleno empieza una; adentro las líneas van juntas por color (rápido) y el orden visible se respeta */
  const pis=[{f:null,l:[],t:[]}];{let j=0;for(const q of prims){while(j<texts.length&&texts[j].n<q.n)pis[pis.length-1].t.push(texts[j++]);if(q.f)pis.push({f:q,l:[],t:[]});else pis[pis.length-1].l.push(q)}while(j<texts.length)pis[pis.length-1].t.push(texts[j++])}
  for(const s of pis)s.l.sort((a,b)=>a.c<b.c?-1:a.c>b.c?1:0);
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
  for(const q of prims){if(q.inf)continue;const b=q.b;if(b[0]<x0)x0=b[0];if(b[1]<y0)y0=b[1];if(b[2]>x1)x1=b[2];if(b[3]>y1)y1=b[3]}
  for(const t of texts){if(t.x<x0)x0=t.x;if(t.x>x1)x1=t.x;if(t.y<y0)y0=t.y;if(t.y>y1)y1=t.y}
  for(const q of fotos){const b=q.b;x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3])}
  const u={1:'in',2:'ft',4:'mm',5:'cm',6:'m',7:'km'}[hdr.$INSUNITS]||'';
  return {prims,texts,pis,lwd:hdr.$LWDISPLAY==='1',snaps,fotos,layers,bb:[x0,y0,x1,y1],unit:u};
}
