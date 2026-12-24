/* Visor DXF · Lectura de DXF: colores ACI, parser y armado de geometría */
/* ---------- colores AutoCAD (ACI) ---------- */
const ACI0=['FG','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','FG','#808080','#c0c0c0'];
function hsv(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))))};return `rgb(${f(5)},${f(3)},${f(1)})`}
function aci(i){i=Math.abs(i|0);if(i<10)return ACI0[i];if(i>=250){const g=[51,91,132,173,214,255][i-250]||128;return `rgb(${g},${g},${g})`}
  const m=i%10;return hsv((Math.floor(i/10)-1)*15,m%2?.5:1,[1,1,.8,.8,.6,.6,.5,.5,.3,.3][m])}
const rgb=n=>'#'+(n&0xffffff).toString(16).padStart(6,'0');

/* ---------- lectura DXF ---------- */
const num=(r,c,d=0)=>{for(const p of r.g)if(p[0]===c){const v=parseFloat(p[1]);return isNaN(v)?d:v}return d};
const str=(r,c,d='')=>{for(const p of r.g)if(p[0]===c)return p[1];return d};
const all=(r,c)=>r.g.filter(p=>p[0]===c).map(p=>parseFloat(p[1]));
const dec=s=>s.replace(/%%[dD]/g,'°').replace(/%%[cC]/g,'Ø').replace(/%%[pP]/g,'±').replace(/%%[uUoOkK]/g,'').replace(/\\U\+([0-9a-fA-F]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
const mtx=s=>dec(s).replace(/\\P/g,'\n').replace(/\\S([^;]*);/g,(_,a)=>a.replace(/[\^#]/,'/')).replace(/\\[ACFHQTWfhpcqtwal][^;\\]*;/g,'').replace(/\\[LlOoKk]/g,'').replace(/\\~/g,' ').replace(/[{}]/g,'').replace(/\\\\/g,'\\');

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
  const layers=new Map(),blocks=new Map(),top=[],paper=[],brs=[],lays=new Map(),layH=new Map(),defs=new Map();let blk=null;
  hdr.$defs=defs; // IMAGEDEF: archivo y tamaño de cada foto insertada
  for(const r of recs){
    if(r.sec==='TABLES'){if(r.t==='LAYER'){const n=str(r,2).trim(),c=num(r,62,7),tc=str(r,420,'');layH.set(str(r,5).trim(),n);
      layers.set(n,{name:n,color:tc?rgb(+tc):aci(c),on:c>=0&&!(num(r,70,0)&1),n:0})}
      else if(r.t==='BLOCK_RECORD')brs.push({name:str(r,2).trim(),h:str(r,5).trim(),lay:str(r,340).trim()});continue}
    if(r.sec==='BLOCKS'){if(r.t==='BLOCK'){blk={name:str(r,2).trim(),bx:num(r,10),by:num(r,20),ents:[]};blocks.set(blk.name,blk)}
      else if(r.t==='ENDBLK')blk=null;else if(blk)blk.ents.push(r);continue}
    if(r.sec==='ENTITIES'){if(num(r,67,0)===1)paper.push(r);else top.push(r);continue}
    if(r.sec==='OBJECTS'&&r.t==='IMAGEDEF'){defs.set(str(r,5).trim(),{n:dec(str(r,1)),w:num(r,10),h:num(r,20)});continue}
    if(r.sec==='OBJECTS'&&r.t==='LAYOUT'){const ns=r.g.filter(q=>q[0]===1).map(q=>q[1].trim()).filter(Boolean);
      lays.set(str(r,5).trim(),{name:ns[ns.length-1]||'',tab:num(r,71,99),lim:[num(r,10),num(r,20),num(r,11),num(r,21)]})}
  }
  const model=build(group(top),blocks,layers,hdr);model.name='Modelo';model.layouts=espacios(paper,brs,lays,layH,blocks,layers,hdr,model);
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
      st:num(r,68,1),id:num(r,69,2),fz:new Set(r.g.filter(q=>q[0]===341).map(q=>layH.get(q[1].trim())).filter(Boolean))}))
      .filter(v=>v.id!==1&&v.st!==0&&v.w>0&&v.h>0&&v.vh>0);
    const S=build(group(list.filter(r=>r.t!=='VIEWPORT')),blocks,layers,hdr);
    if(!S.prims.length&&!S.texts.length&&!S.fotos.length&&!vps.length)return;
    S.paper=true;S.model=model;S.vps=vps;S.name=(L&&L.name)||('Layout '+(i+1));S.tab=L?L.tab:99+i;
    S.lim=L&&L.lim[2]>L.lim[0]&&L.lim[3]>L.lim[1]?L.lim:null;
    const bb=S.bb,ext=(x,y)=>{bb[0]=Math.min(bb[0],x);bb[1]=Math.min(bb[1],y);bb[2]=Math.max(bb[2],x);bb[3]=Math.max(bb[3],y)};
    for(const v of vps){ext(v.cx-v.w/2,v.cy-v.h/2);ext(v.cx+v.w/2,v.cy+v.h/2)}
    if(S.lim){ext(S.lim[0],S.lim[1]);ext(S.lim[2],S.lim[3])}
    out.push(S)});
  return out.sort((a,b)=>a.tab-b.tab);
}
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

function build(top,blocks,layers,hdr){
  const prims=[],texts=[],snaps=[],fotos=[];
  const lay=n=>{let l=layers.get(n);if(!l){l={name:n,color:'FG',on:true,n:0};layers.set(n,l)}return l};
  const tf=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const sc=m=>Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));
  let I=null;const inf=(t,L,B,o)=>Object.assign({t,L,B},o);
  function poly(pts,z,m,c,lo){const o=new Array(pts.length);let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
    for(let i=0;i<pts.length;i+=2){const x=m[0]*pts[i]+m[2]*pts[i+1]+m[4],y=m[1]*pts[i]+m[3]*pts[i+1]+m[5];o[i]=x;o[i+1]=y;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(!isFinite(x0+x1+y0+y1))return;prims.push({p:o,z,c,lo,b:[x0,y0,x1,y1],I});lo.n++}
  function snap(m,...xy){for(let i=0;i+1<xy.length;i+=2){const p=tf(m,xy[i],xy[i+1]);if(isFinite(p[0]+p[1]))snaps.push(p[0],p[1])}}
  function text(m,x,y,h,rot,s,c,lo,ha,va){if(!s)return;const p=tf(m,x,y),sc=Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));
    if(!isFinite(p[0]+p[1]))return;texts.push({x:p[0],y:p[1],h:h*sc,r:rot+Math.atan2(m[1],m[0]),s,c,lo,ha,va,I});lo.n++}
  function ent(r,m,cx,depth){
    const L0=str(r,8,'0').trim(),L=(L0==='0'&&cx.L)?cx.L:L0,lo=lay(L);
    const tc=str(r,420,''),ci=num(r,62,256);
    const c=tc?rgb(+tc):ci===256?lo.color:ci===0?(cx.c||'FG'):aci(ci);
    const mo=num(r,230,1)<0?mul(m,FLIP):m,B=cx.B||'';
    switch(r.t){
    case 'LINE':{const a=[num(r,10),num(r,20),num(r,11),num(r,21)];I=inf('Línea',L,B,{v:[tf(m,a[0],a[1]),tf(m,a[2],a[3])]});poly(a,false,m,c,lo);snap(m,...a);break}
    case 'LWPOLYLINE':{const v=[];let cur=null;for(const [k,s] of r.g){if(k===10){cur=[+s,0,0];v.push(cur)}else if(cur&&k===20)cur[1]=+s;else if(cur&&k===42)cur[2]=+s}
      const z=!!(num(r,70,0)&1);I=inf('Polilínea',L,B,{v:v.map(p=>tf(mo,p[0],p[1])),z});poly(bulgePts(v,z),z,mo,c,lo);for(const p of v)snap(mo,p[0],p[1]);break}
    case 'POLYLINE':{const f=num(r,70,0);if(f&80)break;const v=r.verts.filter(q=>!(num(q,70,0)&16)).map(q=>[num(q,10),num(q,20),num(q,42)]);
      const mm=f&8?m:mo,z=!!(f&1);I=inf('Polilínea',L,B,{v:v.map(p=>tf(mm,p[0],p[1])),z});poly(bulgePts(v,z),z,mm,c,lo);for(const p of v)snap(mm,p[0],p[1]);break}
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
    case 'POINT':{const p=tf(m,num(r,10),num(r,20));if(isFinite(p[0]+p[1])){prims.push({p,pt:true,c,lo,b:[p[0],p[1],p[0],p[1]],I:inf('Punto',L,B,{v:[p]})});lo.n++;snaps.push(p[0],p[1])}break}
    case 'IMAGE':{const im=imagenDe(r,m,hdr.$defs,lo,null);if(im){fotos.push(im);lo.n++}break}
    case 'SOLID':case 'TRACE':case '3DFACE':{const o=r.t==='3DFACE'?[10,11,12,13]:[10,11,13,12],a=[];for(const k of o)a.push(num(r,k),num(r,k+10));I=inf('Sólido',L,B,{});poly(a,true,m,c,lo);break}
    case 'LEADER':{const X=all(r,10),Y=all(r,20),a=[];X.forEach((x,i)=>a.push(x,Y[i]));I=inf('Directriz',L,B,{});poly(a,false,m,c,lo);break}
    case 'TEXT':case 'ATTRIB':{if(r.t==='ATTRIB'&&num(r,70,0)&1)break;
      let ha=num(r,72,0),va=num(r,74,num(r,73,0));if(r.t==='TEXT')va=num(r,73,0);
      let x=num(r,10),y=num(r,20);
      if(ha===3||ha===5){x=(x+num(r,11,x))/2;y=(y+num(r,21,y))/2;ha=1}
      else if(ha||va){x=num(r,11,x);y=num(r,21,y)}
      if(ha===4){ha=1;va=2}
      I=inf('Texto',L,B,{s:dec(str(r,1)),v:[tf(mo,num(r,10),num(r,20))]});text(mo,x,y,num(r,40,1),num(r,50,0)*DEG,dec(str(r,1)),c,lo,ha,va);break}
    case 'MTEXT':{const s=mtx(r.g.filter(p=>p[0]===3).map(p=>p[1]).join('')+str(r,1)),a=num(r,71,1);
      const rot=r.g.some(p=>p[0]===11)?Math.atan2(num(r,21),num(r,11)):num(r,50,0)*DEG;
      I=inf('Texto',L,B,{s,v:[tf(m,num(r,10),num(r,20))]});text(m,num(r,10),num(r,20),num(r,40,1),rot,s,c,lo,(a-1)%3,[3,2,1][Math.floor((a-1)/3)]??3);break}
    case 'INSERT':{const b=blocks.get(str(r,2).trim());if(!b||depth>12)break;
      if(!b.g)b.g=group(b.ents);
      const sx=num(r,41,1),sy=num(r,42,1),ro=num(r,50,0)*DEG,co=Math.cos(ro),si=Math.sin(ro),ix=num(r,10),iy=num(r,20);
      const nc=Math.max(1,num(r,70,1)|0),nr=Math.max(1,num(r,71,1)|0),dc=num(r,44,0),dr=num(r,45,0);
      for(let i=0;i<nc&&i<200;i++)for(let j=0;j<nr&&j<200;j++){
        const ex=ix+co*i*dc-si*j*dr,ey=iy+si*i*dc+co*j*dr;
        const mi=[co*sx,si*sx,-si*sy,co*sy,ex-(co*sx*b.bx-si*sy*b.by),ey-(si*sx*b.bx+co*sy*b.by)];
        const mm=mul(mo,mi);for(const e of b.g)ent(e,mm,{L,c,B:B||str(r,2).trim()},depth+1);if(i===0&&j===0)snap(mo,ix,iy)}
      break}
    case 'DIMENSION':{const b=blocks.get(str(r,2).trim());
      if(b&&depth<12){if(!b.g)b.g=group(b.ents);for(const e of b.g)ent(e,m,{L,c,B:'Cota'},depth+1)}
      else{const t=str(r,1)||num(r,42,0).toFixed(2);I=inf('Cota',L,B,{});text(m,num(r,11),num(r,21),2.5,num(r,53,0)*DEG,dec(t.replace('<>',num(r,42,0).toFixed(2))),c,lo,1,2)}
      break}
    }
  }
  for(const r of top)ent(r,ID,{},0);
  const col=q=>q.c;prims.sort((a,b)=>col(a)<col(b)?-1:col(a)>col(b)?1:0);
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
  for(const q of prims){const b=q.b;if(b[0]<x0)x0=b[0];if(b[1]<y0)y0=b[1];if(b[2]>x1)x1=b[2];if(b[3]>y1)y1=b[3]}
  for(const t of texts){if(t.x<x0)x0=t.x;if(t.x>x1)x1=t.x;if(t.y<y0)y0=t.y;if(t.y>y1)y1=t.y}
  for(const q of fotos){const b=q.b;x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3])}
  const u={1:'in',2:'ft',4:'mm',5:'cm',6:'m',7:'km'}[hdr.$INSUNITS]||'';
  return {prims,texts,snaps,fotos,layers,bb:[x0,y0,x1,y1],unit:u};
}
