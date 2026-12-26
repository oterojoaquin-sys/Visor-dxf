/* Herramientas de agrimensura · Otero — Guardar: todo lo que hace la app va al celular, al Drive o a la PC. Siempre se elige; nada se guarda solo.
   que = {b64: función que da el contenido} o {pdf:true} si es el PDF abierto en el visor (lo tiene Android). */
let gdQ=null;
function guardarEn(n,mime,que,aviso){gdQ={n,mime,que,aviso:aviso||(t=>toast(t,3500)),vuelve:pantalla};
  if(!(window.Android&&Android.aCelular)){gdBajar();return}$('gdN').textContent=n;$('gdPs').textContent=!pcCfg?'Sin vincular':pcOk?'Conectada: '+pcNom:pcOk===false?'Sin conexión':'Elegís la carpeta';$('gd').hidden=false}
/* en un navegador, simplemente se descarga */
function gdBajar(){const q=gdQ;if(q.que.pdf)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytesDe(q.que.b64())],{type:q.mime}));a.download=q.n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}
$('gdX').onclick=()=>$('gd').hidden=true;$('gd').onclick=e=>{if(e.target.id==='gdF')$('gd').hidden=true};
$('gdO').onclick=e=>{const b=e.target.closest('button');if(!b||!gdQ)return;const d=b.dataset.d,q=gdQ;$('gd').hidden=true;
  try{if(d==='pc'){const t=q.que.pdf?Android.pdfB64():q.que.b64();if(!t){q.aviso('No se pudo leer el archivo.');return}
      pcElegir({t:'Guardar '+q.n,tipo:'carpeta',ok:'Guardar acá',r:cfg.get('pcRuta',''),vuelve:q.vuelve},async r=>{q.aviso('Guardando en la PC…');try{await pcGuardar(r,q.n,t);q.aviso('Guardado en la PC')}catch(e){q.aviso(e.cod===409?'Ya hay uno con ese nombre en esa carpeta: cambiale el nombre.':e.cod===400&&/pdf$/i.test(q.n)?'Para guardar PDF hace falta el Puente PC 1.1.':e.message)}});return}
    if(q.que.pdf)Android.pdfA(d);else Android[{cel:'aCelular',drive:'aDrive',otra:'saveB64'}[d]](q.n,q.mime,q.que.b64())}catch{q.aviso('No se pudo guardar.')}};
