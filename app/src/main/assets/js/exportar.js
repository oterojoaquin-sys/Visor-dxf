/* Visor DXF · Otero — Exportar: puntos (CSV, DXF, KML) y plano a Google Earth (KML) */
const AUTOR='Joaquín M. Otero · Ingeniero Agrimensor';
const MIME={csv:'text/csv',dxf:'application/dxf',kml:'application/vnd.google-earth.kml+xml'};
const xmlEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fecha=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`};
const baseNombre=()=>($('fn').textContent||'plano').replace(/\.dxf$/i,'').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'plano';

/* entregar el archivo: compartir, guardar o abrir con otra app */
function entregar(nombre,tipo,texto,modo){if(modo==='guardar'){guardarEn(nombre,tipo,{b64:()=>b64De(new TextEncoder().encode(texto))});return}
  try{if(window.Android&&Android.share){if(modo==='abrir')Android.openFile(nombre,tipo,texto);else Android.share(nombre,tipo,texto);return}}catch(e){toast('No se pudo exportar: '+e.message);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nombre;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
window.__exportado=(ok,m)=>toast(m||(ok?'Listo':'No se pudo'));

/* ---------- puntos ---------- */
function puntosCSV(){const n=v=>v==null||!isFinite(v)?'':fc(v),q=v=>/[;"\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v;
  return ['Nombre;X (Este);Y (Norte);Z;Código;Calidad;Precisión H (m);Posiciones;Latitud;Longitud;Sistema;Fecha',
    ...ptos.map(p=>{const [E,N]=ptoXY(p);return [q(p.n),n(E),n(N),n(p.h),q(p.c||''),calidad(p.q)[0],n(p.acc),p.k||1,p.la.toFixed(9).replace('.',','),p.lo.toFixed(9).replace('.',','),q(sysNow().n),p.t].join(';')})].join('\r\n')}
function puntosDXF(){const o=['999','Herramientas de agrimensura - '+AUTOR,'999','Sistema: '+sysNow().n,'0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','70','2',
    '0','LAYER','2','PUNTOS_MEDIDOS','70','0','62','3','6','CONTINUOUS','0','LAYER','2','PUNTOS_NOMBRES','70','0','62','2','6','CONTINUOUS','0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES'];
  const f=v=>(v==null||!isFinite(v)?0:v).toFixed(4);
  for(const p of ptos){const [E,N]=ptoXY(p);o.push('0','POINT','8','PUNTOS_MEDIDOS','10',f(E),'20',f(N),'30',f(p.h));
    o.push('0','TEXT','8','PUNTOS_NOMBRES','10',f(E+.3),'20',f(N+.3),'30',f(p.h),'40','0.5','1',p.n+(p.c?' '+p.c:''))}
  o.push('0','ENDSEC','0','EOF');return o.join('\r\n')}
function kmlDoc(nombre,cuerpo){return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:atom="http://www.w3.org/2005/Atom"><Document><name>${xmlEsc(nombre)}</name>
<atom:author><atom:name>${xmlEsc(AUTOR)}</atom:name></atom:author>
<description>Generado con Herramientas de agrimensura · ${xmlEsc(AUTOR)}. Sistema del plano: ${xmlEsc(sysNow().n)}.</description>
<Style id="pto"><IconStyle><color>ff6bd322</color><scale>0.8</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0.9</scale></LabelStyle></Style>
<Style id="txt"><IconStyle><scale>0</scale></IconStyle><LabelStyle><scale>0.8</scale></LabelStyle></Style>
${cuerpo}</Document></kml>`}
function puntosKML(){return kmlDoc('Puntos medidos',ptos.map(p=>`<Placemark><name>${xmlEsc(p.n)}</name><styleUrl>#pto</styleUrl><description>${xmlEsc((p.c?p.c+' · ':'')+calidad(p.q)[0]+(p.h!=null?' · Z '+fc(p.h):''))}</description><Point><coordinates>${p.lo.toFixed(9)},${p.la.toFixed(9)},0</coordinates></Point></Placemark>`).join('\n'))}
function exportarPuntos(guardar){if(!ptos.length){toast('No hay puntos para exportar.');return}
  const t=pFmt==='dxf'?puntosDXF():pFmt==='kml'?puntosKML():puntosCSV();entregar(`Puntos ${fecha()}.${pFmt}`,MIME[pFmt],t,guardar?'guardar':'compartir')}

/* ---------- plano completo a KML (Google Earth) ---------- */
function kmlColor(c){if(c==='FG')return 'ffffffff';let r,g,b;const m=/^#([0-9a-f]{6})$/i.exec(c);
  if(m){r=parseInt(m[1].slice(0,2),16);g=parseInt(m[1].slice(2,4),16);b=parseInt(m[1].slice(4,6),16)}else{const n=(c.match(/\d+/g)||[255,255,255]).map(Number);[r,g,b]=n}
  const h=v=>v.toString(16).padStart(2,'0');return 'ff'+h(b)+h(g)+h(r)}
function planoKML(){if(!D)return null;const S=sysNow(),g=(x,y)=>{const p=S.inv(x,y);return p[1].toFixed(8)+','+p[0].toFixed(8)+',0'};
  const t0=S.inv((D.bb[0]+D.bb[2])/2,(D.bb[1]+D.bb[3])/2);if(!isFinite(t0[0])||Math.abs(t0[0])>85)return null;
  const capas=new Map(),est=new Map();let n=0;
  for(const q of D.prims){if(!q.lo.on||n>250000||q.f||q.sg||q.inf)continue;const k=q.lo.name;if(!capas.has(k))capas.set(k,[]);const c=kmlColor(q.c==='FG'?q.lo.color:q.c);est.set(c,1);
    let co;if(q.pt)co=`<Point><coordinates>${g(q.p[0],q.p[1])}</coordinates></Point>`;
    else{const a=[];for(let i=0;i<q.p.length;i+=2)a.push(g(q.p[i],q.p[i+1]));if(q.z)a.push(a[0]);n+=a.length;co=`<LineString><tessellate>1</tessellate><coordinates>${a.join(' ')}</coordinates></LineString>`}
    capas.get(k).push(`<Placemark><styleUrl>#c${c}</styleUrl>${co}</Placemark>`)}
  let nt=0;for(const t of D.texts){if(!t.lo.on||nt>3000)continue;nt++;const k=t.lo.name;if(!capas.has(k))capas.set(k,[]);
    capas.get(k).push(`<Placemark><name>${xmlEsc(t.s.replace(/\n/g,' '))}</name><styleUrl>#txt</styleUrl><Point><coordinates>${g(t.x,t.y)}</coordinates></Point></Placemark>`)}
  const estilos=[...est.keys()].map(c=>`<Style id="c${c}"><LineStyle><color>${c}</color><width>2</width></LineStyle><IconStyle><color>${c}</color><scale>0.5</scale></IconStyle></Style>`).join('');
  return kmlDoc(baseNombre(),estilos+[...capas].map(([k,v])=>`<Folder><name>${xmlEsc(k)}</name>${v.join('')}</Folder>`).join('\n'))}
function exportarPlano(modo){const k=planoKML();if(!k){toast('El plano no parece georreferenciado en el sistema elegido (Posición → Sistema).',4500);return}
  entregar(baseNombre()+'.kml',MIME.kml,k,modo)}
