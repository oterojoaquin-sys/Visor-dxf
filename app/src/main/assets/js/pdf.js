/* Herramientas de agrimensura · Otero — PDF: visor y armado de archivos.
   En el celular las páginas las dibuja Android (PdfRenderer): primero la hoja entera y, al acercarse, solo la zona que se ve, nítida. */
const PDF={
  /* hojas: [{jpg:Uint8Array, w,h (píxeles), mm:[ancho,alto], caja:[x,y,ancho,alto] en mm (si no, ocupa toda la hoja)}] */
  armar(H,titulo){const P=[],of=[];let n=0;const T=new TextEncoder(),pon=b=>{const u=typeof b==='string'?T.encode(b):b;P.push(u);n+=u.length},obj=(i,...c)=>{of[i]=n;pon(i+' 0 obj\n');c.forEach(pon);pon('\nendobj\n')},pt=v=>(v*72/25.4).toFixed(3);
    const tx='FEFF'+[...String(titulo||'').normalize()].map(c=>c.codePointAt(0)<65536?c.charCodeAt(0).toString(16).padStart(4,'0'):'').join('').toUpperCase(),d=new Date(),z=v=>String(v).padStart(2,'0');
    pon('%PDF-1.4\n');pon(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${H.length}/Kids[${H.map((_,i)=>4+i*3+' 0 R').join(' ')}]>>`);
    obj(3,`<</Title<${tx}>/Producer(Herramientas de agrimensura)/CreationDate(D:${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())})>>`);
    H.forEach((h,i)=>{const p=4+i*3,[W,A]=h.mm,c=h.caja||[0,0,W,A],s=`q ${pt(c[2])} 0 0 ${pt(c[3])} ${pt(c[0])} ${pt(A-c[1]-c[3])} cm /I Do Q`;
      obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(W)} ${pt(A)}]/Resources<</XObject<</I ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);obj(p+1,`<</Length ${s.length}>>\nstream\n${s}\nendstream`);
      obj(p+2,`<</Type/XObject/Subtype/Image/Width ${h.w}/Height ${h.h}/ColorSpace/${h.gris?'DeviceGray':'DeviceRGB'}/BitsPerComponent 8/Filter/DCTDecode/Length ${h.jpg.length}>>\nstream\n`,h.jpg,'\nendstream')});
    const x=n,N=of.length;pon(`xref\n0 ${N}\n0000000000 65535 f \n`+Array.from({length:N-1},(_,i)=>String(of[i+1]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${N}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    const o=new Uint8Array(n);let q=0;for(const u of P){o.set(u,q);q+=u.length}return o}};
const b64De=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)};

/* ---------- visor ---------- */
let pdD=null,pdP=0,pdV={k:1,x:0,y:0},pdB=null,pdZ=null,pdN=0,pdTm=null,pdVuelve='inicio';const pdC=$('pdC'),pdPt=new Map();let pdG=null,pdUlt=0;
const pdApp=()=>!!(window.Android&&Android.pdfInfo);
const pdW=()=>pdC.clientWidth,pdH=()=>pdC.clientHeight,pdHoja=()=>pdD?pdD.p[pdP]:null;
/* medida de la hoja en centímetros; las normales, por su nombre */
function pdMed(w,h){const a=w*2.54/72,b=h*2.54/72,m=[Math.min(a,b),Math.max(a,b)];for(const [n,x,y] of [['A4',21,29.7],['A3',29.7,42],['A2',42,59.4],['A1',59.4,84.1],['A0',84.1,118.9],['Oficio',21.6,35.6],['Carta',21.6,27.9]])if(Math.abs(m[0]-x)<.35&&Math.abs(m[1]-y)<.35)return n;return fmtN(a,1)+' × '+fmtN(b,1)+' cm'}
function pdTexto(){const h=pdHoja();$('pdTi').textContent=pdD?pdD.n:'Visor PDF';$('pdSu').textContent=h?`Hoja ${pdP+1} de ${pdD.p.length} · ${pdMed(...h)}`:'';$('pdNo').hidden=!!pdD;$('pdBa').hidden=!pdD;$('pdPg').hidden=!pdD||pdD.p.length<2;$('pdAn').disabled=pdP<1;$('pdSi').disabled=!pdD||pdP>=pdD.p.length-1}
function pdAbrirActual(vuelve){pdVuelve=vuelve||'inicio';let j=null;try{j=JSON.parse(Android.pdfInfo())}catch{}pdD=null;pdB=pdZ=null;$('pdAv').textContent='';if(j&&j.p&&j.p.length)pdD=j;else if(j&&j.e)$('pdAv').textContent=j.e;pdP=0;if(pantalla!=='pdf')irA('pdf');else pdPantalla();if(pdD)pdIr(0)}
window.__pdfCheck=()=>{if(window.Android&&Android.pdfPendiente&&Android.pdfPendiente()){cerrarHojas();msg('');pdAbrirActual('inicio')}};
function pdPantalla(){pdTexto();if(!pdD&&!$('pdAv').textContent&&pdApp()&&Android.pdfHay()){pdAbrirActual(pdVuelve);return}requestAnimationFrame(pdDib)}
function pdIr(i){if(!pdD)return;pdP=Math.max(0,Math.min(pdD.p.length-1,i));pdB=pdZ=null;pdTexto();requestAnimationFrame(()=>{pdEnc();pdPedir(false)})}
function pdEnc(){const [w,h]=pdHoja();pdV.k=Math.min(pdW()/w,pdH()/h)*.98;pdV.x=(pdW()-w*pdV.k)/2;pdV.y=(pdH()-h*pdV.k)/2;pdDib()}
const pdCb=new Map();window.__pdfImg=(id,b)=>{const f=pdCb.get(id);pdCb.delete(id);if(f)f(b)};
/* pide a Android un rectángulo de la hoja, en puntos, con el tamaño en píxeles que hace falta */
function pdPedir(zona){const h=pdHoja();if(!h||!pdApp())return;const r=window.devicePixelRatio||1;let z;if(!zona){const s=Math.min(2400/Math.max(...h),6);z=[0,0,h[0],h[1],Math.round(h[0]*s),Math.round(h[1]*s)]}
  else{const x0=Math.max(0,-pdV.x/pdV.k),y0=Math.max(0,-pdV.y/pdV.k),x1=Math.min(h[0],(pdW()-pdV.x)/pdV.k),y1=Math.min(h[1],(pdH()-pdV.y)/pdV.k);if(x1-x0<1||y1-y0<1)return;z=[x0,y0,x1-x0,y1-y0,Math.round((x1-x0)*pdV.k*r),Math.round((y1-y0)*pdV.k*r)]}
  if(z[4]<2||z[5]<2)return;const id=++pdN,p=pdP,d=pdD;pdCb.set(id,b=>{if(p!==pdP||d!==pdD)return;if(!b){if(!zona)$('pdAv').textContent='No se pudo dibujar esta hoja.';return}const im=new Image();im.onload=()=>{if(p!==pdP||d!==pdD||(zona&&id<pdN))return;if(zona)pdZ={im,z};else pdB=im;pdDib();if(!zona)pdFino()};im.src='data:image/jpeg;base64,'+b});Android.pdfDibujar(p,z[0],z[1],z[2],z[3],z[4],z[5],id)}
/* al dejar de mover, si la hoja entera ya no alcanza, pide la zona nítida */
function pdFino(){clearTimeout(pdTm);pdTm=setTimeout(()=>{if(pdB&&!pdPt.size&&pdV.k*(window.devicePixelRatio||1)>pdB.naturalWidth/pdHoja()[0]*1.05)pdPedir(true)},160)}
function pdDib(){const w=pdW(),h=pdH(),r=window.devicePixelRatio||1;if(!w||!h)return;if(pdC.width!==Math.round(w*r)||pdC.height!==Math.round(h*r)){pdC.width=Math.round(w*r);pdC.height=Math.round(h*r)}const x=pdC.getContext('2d');x.setTransform(r,0,0,r,0,0);x.fillStyle=COL.vid;x.fillRect(0,0,w,h);const p=pdHoja();if(!p)return;
  x.fillStyle='#fff';x.fillRect(pdV.x,pdV.y,p[0]*pdV.k,p[1]*pdV.k);x.imageSmoothingQuality='high';if(pdB)x.drawImage(pdB,pdV.x,pdV.y,p[0]*pdV.k,p[1]*pdV.k);if(pdZ){const z=pdZ.z;x.drawImage(pdZ.im,pdV.x+z[0]*pdV.k,pdV.y+z[1]*pdV.k,z[2]*pdV.k,z[3]*pdV.k)}}
function pdZoom(f,cx,cy){const h=pdHoja(),m=Math.min(pdW()/h[0],pdH()/h[1])*.6,k=Math.max(m,Math.min(40,pdV.k*f));f=k/pdV.k;pdV.x=cx-(cx-pdV.x)*f;pdV.y=cy-(cy-pdV.y)*f;pdV.k=k}
/* la hoja nunca se pierde de vista */
function pdTope(){const h=pdHoja(),W=h[0]*pdV.k,A=h[1]*pdV.k,m=60;pdV.x=Math.max(m-W,Math.min(pdW()-m,pdV.x));pdV.y=Math.max(m-A,Math.min(pdH()-m,pdV.y))}
pdC.addEventListener('pointerdown',e=>{if(!pdD)return;try{pdC.setPointerCapture(e.pointerId)}catch{}pdPt.set(e.pointerId,[e.offsetX,e.offsetY]);if(pdPt.size===1){pdG={x:e.offsetX,y:e.offsetY,t:Date.now(),m:false}}else if(pdG)pdG.m=true});
pdC.addEventListener('pointermove',e=>{const a=pdPt.get(e.pointerId);if(!a||!pdD)return;const b=[e.offsetX,e.offsetY];if(pdPt.size===1){if(pdG&&!pdG.m&&Math.hypot(b[0]-pdG.x,b[1]-pdG.y)<7)return;if(pdG)pdG.m=true;pdV.x+=b[0]-a[0];pdV.y+=b[1]-a[1]}
  else{const o=[...pdPt.entries()].find(([i])=>i!==e.pointerId)[1],d0=Math.hypot(a[0]-o[0],a[1]-o[1])||1,d1=Math.hypot(b[0]-o[0],b[1]-o[1])||1,c=[(a[0]+o[0])/2,(a[1]+o[1])/2];pdZoom(d1/d0,...c);pdV.x+=(b[0]-a[0])/2;pdV.y+=(b[1]-a[1])/2}
  pdPt.set(e.pointerId,b);pdTope();requestAnimationFrame(pdDib)});
const pdFin=e=>{if(!pdPt.delete(e.pointerId)||!pdD)return;if(!pdPt.size&&pdG&&!pdG.m&&e.type==='pointerup'){const t=Date.now();if(t-pdUlt<320){const h=pdHoja(),m=Math.min(pdW()/h[0],pdH()/h[1])*.98;if(pdV.k>m*1.3)pdEnc();else pdZoom(3.2,e.offsetX,e.offsetY);pdUlt=0;pdDib()}else pdUlt=t}if(!pdPt.size)pdFino()};
pdC.addEventListener('pointerup',pdFin);pdC.addEventListener('pointercancel',pdFin);pdC.addEventListener('wheel',e=>{if(!pdD)return;e.preventDefault();pdZoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY);pdTope();pdDib();pdFino()},{passive:false});
new ResizeObserver(()=>{if(pantalla==='pdf'&&pdD)pdEnc()}).observe(pdC);
$('pdAt').onclick=()=>window.__atras();$('pdAn').onclick=()=>pdIr(pdP-1);$('pdSi').onclick=()=>pdIr(pdP+1);
for(const i of ['pdAb','pdAb2'])$(i).onclick=()=>{if(!pdApp()){$('pdAv').textContent='El visor de PDF anda en la app instalada.';return}$('file').click()};
$('pdCo').onclick=()=>Android.pdfCompartir();$('pdGu').onclick=()=>guardarEn(pdD.n,'application/pdf',{pdf:true});
