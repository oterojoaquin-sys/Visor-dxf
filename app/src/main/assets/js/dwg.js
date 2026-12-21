/* Visor DXF · Otero — Lectura de DWG
   LibreDWG (WebAssembly, carpeta lib/) convierte el DWG a DXF dentro del celular, sin internet,
   y el resultado se abre con el mismo lector DXF de siempre (modelo + layouts). */
let dwgLib=null;
const VER_DWG={AC1009:'R11/12',AC1012:'R13',AC1014:'R14',AC1015:'2000',AC1018:'2004',AC1021:'2007',AC1024:'2010',AC1027:'2013',AC1032:'2018'};
function bytesDe(b64){const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function cargarScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('no se encontró '+src));document.head.appendChild(s)})}
function libDwg(){
  if(!dwgLib)dwgLib=(async()=>{let wasm;
    if(window.Android&&Android.asset){const b=Android.asset('lib/libredwg-web.wasm');if(!b)throw new Error('falta el componente DWG en la app');wasm=bytesDe(b)}
    else{const r=await fetch('lib/libredwg-web.wasm');if(!r.ok)throw new Error('no se pudo cargar el componente DWG');wasm=new Uint8Array(await r.arrayBuffer())}
    if(!window.createLibreDwgModule)await cargarScript('lib/libredwg-web.js');
    return await window.createLibreDwgModule({wasmBinary:wasm,print:()=>{},printErr:()=>{}})})().catch(e=>{dwgLib=null;throw e});
  return dwgLib}
async function abrirDwg(buf,name,cod){const ver=VER_DWG[cod]||cod;
  msg(`Convirtiendo ${name} (DWG ${ver})… la primera vez tarda unos segundos.`);
  await new Promise(r=>setTimeout(r,80));
  let M;try{M=await libDwg()}catch(e){msg(`No se pudo iniciar el lector DWG (${e.message||e}). Mientras tanto podés guardarlo como DXF desde el CAD.`);return}
  let out=null,err=0;
  try{M.FS.writeFile('in.dwg',new Uint8Array(buf));err=M.dwg_write_dxf('in.dwg','out.dxf');try{out=M.FS.readFile('out.dxf')}catch{}}
  catch(e){dwgLib=null;msg(`El lector DWG no pudo con este archivo (${e.message||e}). Guardalo como DXF desde el CAD.`);return}
  finally{for(const f of['in.dwg','out.dxf'])try{M.FS.unlink(f)}catch{}}
  if(!out||!out.length){msg(`No se pudo convertir el DWG ${ver} (código ${err}). Guardalo como DXF desde el CAD.`);return}
  let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(out)}catch{txt=new TextDecoder('windows-1252').decode(out)}
  load(txt,name);
  if(err&&D)toast('El DWG tenía partes que no se pudieron leer: puede faltar algo del dibujo.',5000)}
