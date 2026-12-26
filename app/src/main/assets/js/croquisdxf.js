/* Herramientas de agrimensura · Otero — Croquis → DXF para AutoCAD.
   Formato AC1015 completo (tablas, bloques, handles). Las cotas son objetos DIMENSION alineados que muestran solo el texto.
   No usa la pantalla: se puede probar con node. */
const CroquisDXF=(()=>{
const CAPAS=[['CROQUIS',7],['SEMICUBIERTO',8],['COTAS',3],['TEXTOS',2],['A MANO',4],['MUROS',1]];
const n6=v=>{const s=(Math.abs(v)<5e-7?0:v).toFixed(6);return s};
/* unidades de dibujo por metro: la escala del croquis o, si no se confirmó nada, la que mejor da con las cotas */
function unidad(c,num){if(c.u&&c.els.some(e=>e.esc))return c.u;const r=[];for(const e of c.els)if(e.t==='poli')Trazos.lados(e).forEach(([a,b],i)=>{const v=e.c[i]?num(e.c[i]):0;if(v>0)r.push(Trazos.dist(a,b)/v)});
  r.sort((a,b)=>a-b);return r.length?r[r.length>>1]:20}
function armar(c,num,fmt){const u=unidad(c,num),els=c.els.filter(e=>e.t!=='foto');let bb=[1/0,1/0,-1/0,-1/0];
  for(const e of els)for(const p of e.t==='txt'?[[e.x,e.y]]:e.p)bb=[Math.min(bb[0],p[0]),Math.min(bb[1],p[1]),Math.max(bb[2],p[0]),Math.max(bb[3],p[1])];
  if(!isFinite(bb[0]))return null;const T=p=>[(p[0]-bb[0])/u,(bb[3]-p[1])/u],An=(bb[2]-bb[0])/u,Al=(bb[3]-bb[1])/u;
  const h=Math.max(.1,Math.min(.6,Math.max(An,Al)*.014));let H=0x100;const hd=()=>(++H).toString(16).toUpperCase(),E=[],B=[];
  const ent=(t,lay,sub,g,o={})=>(o.to||E).push(0,t,5,hd(),330,o.ow||'1F',100,'AcDbEntity',8,lay,...(o.col!==undefined?[62,o.col]:[]),...(sub?[100,sub]:[]),...g);
  const sano=s=>[...String(s).replace(/[\r\n]+/g,' ')].map(ch=>byte(ch)>=0?ch:'\\U+'+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');
  const texto=(p,al,s,lay,o={})=>ent('TEXT',lay,'AcDbText',[10,n6(p[0]),20,n6(p[1]),30,n6(0),40,n6(al),1,sano(s),...(o.rot?[50,n6(o.rot)]:[]),7,'OTERO',...(o.med?[72,1,11,n6(p[0]),21,n6(p[1]),31,n6(0)]:[]),100,'AcDbText',...(o.med?[73,2]:[])],o);
  const poli=(P,z,lay)=>ent('LWPOLYLINE',lay,'AcDbPolyline',[90,P.length,70,z?1:0,43,n6(0),...P.flatMap(p=>[10,n6(p[0]),20,n6(p[1])])]);
  const cota=(a,b,lado,s,ex=0)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)return;const nx=-dy/L*lado,ny=dx/L*lado,of=h*1.05+ex,m=[(a[0]+b[0])/2+nx*of,(a[1]+b[1])/2+ny*of];let an=Math.atan2(dy,dx)*180/Math.PI;if(an>90.001)an-=180;if(an<=-90.001)an+=180;
    const nb='*D'+(B.length+1),br=hd(),cu=[],med=fmt(L.toFixed(2).replace('.',','));texto(m,h,s,'COTAS',{rot:an,med:true,to:cu,ow:br,col:0});B.push([nb,br,cu]);
    ent('DIMENSION','COTAS','AcDbDimension',[2,nb,10,n6(b[0]+nx*of),20,n6(b[1]+ny*of),30,n6(0),11,n6(m[0]),21,n6(m[1]),31,n6(0),70,161,...(med===s?[]:[1,sano(s)]),71,5,42,n6(L),3,'AGRIM',100,'AcDbAlignedDimension',13,n6(a[0]),23,n6(a[1]),33,n6(0),14,n6(b[0]),24,n6(b[1]),34,n6(0)])};
  /* espesor del muro: cota del eje a la cara, con el texto por fuera */
  const cotaE=(a,b,s)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)return;const t=h*.7,q=s.length*t*.36+t*.5,m=[b[0]+dx/L*q,b[1]+dy/L*q];let an=Math.atan2(dy,dx)*180/Math.PI;if(an>90.001)an-=180;if(an<=-90.001)an+=180;const nb='*D'+(B.length+1),br=hd(),cu=[],med=fmt(L.toFixed(2).replace('.',','));texto(m,t,s,'MUROS',{rot:an,med:true,to:cu,ow:br,col:0});B.push([nb,br,cu]);
    ent('DIMENSION','MUROS','AcDbDimension',[2,nb,10,n6(b[0]),20,n6(b[1]),30,n6(0),11,n6(m[0]),21,n6(m[1]),31,n6(0),70,161,...(med===s?[]:[1,sano(s)]),71,5,42,n6(L),3,'AGRIM',100,'AcDbAlignedDimension',13,n6(a[0]),23,n6(a[1]),33,n6(0),14,n6(b[0]),24,n6(b[1]),34,n6(0)])};
  for(const e of els){
    if(e.w)for(const m of Trazos.muros(e,v=>v*u)){poli(m.P.map(T),true,'MUROS');for(const [a,b] of Trazos.rayado(m.P,.12*u)){const q=T(a),w=T(b);ent('LINE','MUROS','AcDbLine',[10,n6(q[0]),20,n6(q[1]),30,n6(0),11,n6(w[0]),21,n6(w[1]),31,n6(0)])}
      const L=Trazos.dist(m.a,m.b)||1,t=Math.min(.5,h*2*u/L),c=[m.a[0]+(m.b[0]-m.a[0])*t,m.a[1]+(m.b[1]-m.a[1])*t];for(const [v,s] of [[m.w.f,1],[m.w.d,-1]])if(v>0)cotaE(T(c),T([c[0]+m.o[0]*s*v*u,c[1]+m.o[1]*s*v*u]),fmt(v.toFixed(2).replace('.',',')))}
    if(e.t==='txt'){const p=T([e.x,e.y]);texto([p[0],p[1]-h*.5],h,e.s,'TEXTOS');continue}
    if(e.t==='libre'){if(e.p.length>1)poli(e.p.map(T),false,'A MANO');continue}
    const P=e.p.map(T);poli(P,e.z,e.semi?'SEMICUBIERTO':'CROQUIS');
    if(e.semi)for(const [a,b] of Trazos.cruz(e.p)){const q=T(a),w=T(b);ent('LINE','SEMICUBIERTO','AcDbLine',[10,n6(q[0]),20,n6(q[1]),30,n6(0),11,n6(w[0]),21,n6(w[1]),31,n6(0)])}
    const A=e.z?Trazos.areaS(P):0;Trazos.lados({p:P,z:e.z}).forEach(([a,b],i)=>{if(!e.c[i])return;
      /* afuera de la figura; en las líneas sueltas, arriba o a la izquierda */
      let l=e.z?(A>0?-1:1):(b[0]-a[0]>1e-9||(Math.abs(b[0]-a[0])<=1e-9&&b[1]>a[1])?1:-1);
      if(e.z){const m=[(e.p[i][0]+e.p[(i+1)%e.p.length][0])/2,(e.p[i][1]+e.p[(i+1)%e.p.length][1])/2],L=Trazos.dist(a,b)||1,nx=-(b[1]-a[1])/L*l,ny=(b[0]-a[0])/L*l,q=[m[0]+nx*h*u,m[1]-ny*h*u];if(els.some(o=>o!==e&&o.t==='poli'&&o.z&&Trazos.dentro(q,o.p)&&!e.p.every(v=>Trazos.dentro(v,o.p))))l=-l}
      const o=Trazos.afuera(e,e.p[i],e.p[(i+1)%e.p.length]),L=Trazos.dist(a,b)||1,nx=-(b[1]-a[1])/L*l,ny=(b[0]-a[0])/L*l,ad=o[0]*nx-o[1]*ny<0;let ex=0;for(const w of e.w||[])if(w.i===i&&w.a<.7&&w.b>.3)ex=Math.max(ex,ad?w.d:w.f);
      cota(a,b,l,fmt(e.c[i]),ex)});
    if(e.n){const p=T(centro(e.p));texto(p,h*1.15,e.n,'TEXTOS',{med:true})}}
  const tab=(n,R,hh,x=[])=>[0,'TABLE',2,n,5,hh,330,0,100,'AcDbSymbolTable',70,R.length,...x,...R.flat(),0,'ENDTAB'],rec=(t,hh,ow,sub,g,hc=5)=>[0,t,hc,hh,330,ow,100,'AcDbSymbolTableRecord',100,sub,...g],f=n6;
  const vh=Math.max(Al,An/1.5,1)*1.15,o=[0,'SECTION',2,'TABLES'];
  o.push(...tab('VPORT',[rec('VPORT','29','8','AcDbViewportTableRecord',[2,'*Active',70,0,10,f(0),20,f(0),11,f(1),21,f(1),12,f(An/2),22,f(Al/2),13,f(0),23,f(0),14,f(.5),24,f(.5),15,f(.5),25,f(.5),16,f(0),26,f(0),36,f(1),17,f(0),27,f(0),37,f(0),40,f(vh),41,f(1.5),42,f(50),43,f(0),44,f(0),50,f(0),51,f(0),71,0,72,1000,73,1,74,3,75,0,76,0,77,0,78,0])],'8'),
    ...tab('LTYPE',[['14','ByBlock'],['15','ByLayer'],['16','Continuous']].map(([a,n])=>rec('LTYPE',a,'5','AcDbLinetypeTableRecord',[2,n,70,0,3,'',72,65,73,0,40,f(0)])),'5'),
    ...tab('LAYER',[['0',7],...CAPAS].map(([n,k])=>rec('LAYER',n==='0'?'10':hd(),'2','AcDbLayerTableRecord',[2,n,70,0,62,k,6,'Continuous'])),'2'),
    ...tab('STYLE',[['11','Standard','txt'],['12','OTERO','arial.ttf']].map(([a,n,q])=>rec('STYLE',a,'3','AcDbTextStyleTableRecord',[2,n,70,0,40,f(0),41,f(1),50,f(0),71,0,42,f(.2),3,q,4,''])),'3'),
    ...tab('VIEW',[],'6'),...tab('UCS',[],'7'),...tab('APPID',[rec('APPID','13','9','AcDbRegAppTableRecord',[2,'ACAD',70,0])],'9'));
  const ds=(hh,n,g)=>rec('DIMSTYLE',hh,'A','AcDbDimStyleTableRecord',[2,n,70,0,...g],105);
  o.push(...tab('DIMSTYLE',[ds('27','Standard',[]),ds('28','AGRIM',[41,f(0),42,f(0),44,f(0),140,f(h),147,f(h*.3),73,0,74,0,75,1,76,1,77,1,271,2,278,44,279,2,281,1,282,1,340,'12'])],'A',[100,'AcDbDimStyleTable',71,0]));
  const Q=[['*Model_Space','1F',null],['*Paper_Space','1B',null],...B];o.push(...tab('BLOCK_RECORD',Q.map(([n,r])=>rec('BLOCK_RECORD',r,'1','AcDbBlockTableRecord',[2,n])),'1'),0,'ENDSEC',0,'SECTION',2,'BLOCKS');
  for(const [n,r,b] of Q)o.push(0,'BLOCK',5,hd(),330,r,100,'AcDbEntity',8,'0',100,'AcDbBlockBegin',2,n,70,b?1:0,10,f(0),20,f(0),30,f(0),3,n,1,'',...(b||[]),0,'ENDBLK',5,hd(),330,r,100,'AcDbEntity',8,'0',100,'AcDbBlockEnd');
  o.push(0,'ENDSEC',0,'SECTION',2,'ENTITIES',...E,0,'ENDSEC',0,'SECTION',2,'OBJECTS',0,'DICTIONARY',5,'C',330,0,100,'AcDbDictionary',281,1,3,'ACAD_GROUP',350,'D',0,'DICTIONARY',5,'D',330,'C',100,'AcDbDictionary',281,1,0,'ENDSEC',0,'EOF');
  const hdr=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$DWGCODEPAGE',3,'ANSI_1252',9,'$INSBASE',10,f(0),20,f(0),30,f(0),9,'$EXTMIN',10,f(0),20,f(0),30,f(0),9,'$EXTMAX',10,f(An),20,f(Al),30,f(0),9,'$TEXTSIZE',40,f(h),9,'$HANDSEED',5,(H+16).toString(16).toUpperCase(),9,'$INSUNITS',70,6,0,'ENDSEC'];
  return [...hdr,...o].join('\r\n')+'\r\n'}
function centro(P){let m=null,M=-1;const B=Trazos.caja(P);for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[B[0]+(B[2]-B[0])*i/12,B[1]+(B[3]-B[1])*j/12];if(!Trazos.dentro(q,P))continue;let d=1/0;P.forEach((a,k)=>d=Math.min(d,Trazos.aSeg(q,a,P[(k+1)%P.length]).d));d-=Trazos.dist(q,[(B[0]+B[2])/2,(B[1]+B[3])/2])*.01;if(d>M){M=d;m=q}}return m||P[0]}
/* Windows-1252: AutoCAD espera esa codificación en un DXF 2000 */
const EX='€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
function byte(ch){const c=ch.codePointAt(0);if(c<128||(c>=160&&c<256))return c;const i=EX.indexOf(ch);return i>=0&&c>255?128+i:-1}
const bytes=s=>Uint8Array.from([...s].map(ch=>Math.max(0,byte(ch))));
return {armar,bytes,unidad}})();
if(typeof module!=='undefined')module.exports=CroquisDXF;
