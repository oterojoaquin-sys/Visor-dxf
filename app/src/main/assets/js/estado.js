/* Visor DXF · Otero — Estado global compartido y utilidades */
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
const DEG=Math.PI/180;
const VERSION='3.1';
let D=null,view={ox:0,oy:0,k:1},dark=true,measure=false,mpts=[],mark=null,dpr=1,queued=false;
let sel=null,selV=null,selRows=[]; // entidad seleccionada y punto destino [x,y,nombre]

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* configuración guardada en el celular */
const cfg={get(k,d){try{const v=localStorage.getItem('vdxf-'+k);return v===null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem('vdxf-'+k,JSON.stringify(v))}catch{}}};
/* base de datos del celular, para lo que no entra en la configuración (fotos de los croquis, último plano) */
const bd={_:null,ab(){return this._||(this._=new Promise((ok,no)=>{const r=indexedDB.open('herramientas',1);r.onupgradeneeded=()=>r.result.createObjectStore('cosas');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async op(m,f){const d=await this.ab();return new Promise((ok,no)=>{const t=d.transaction('cosas',m),q=f(t.objectStore('cosas'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})},
  get(k){return this.op('readonly',s=>s.get(k))},put(k,v){return this.op('readwrite',s=>s.put(v,k))},del(k){return this.op('readwrite',s=>s.delete(k))},claves(){return this.op('readonly',s=>s.getAllKeys())}};
/* números en formato argentino */
const fmtN=(v,d)=>v.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmt=v=>fmtN(v,3);
const fc=v=>v.toFixed(3).replace('.',',');
const numAR=s=>{s=String(s).trim().replace(/\s/g,'');if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.')}return parseFloat(s)};
function dms(a){a=((a%360)+360)%360;let d=Math.floor(a),m=Math.floor((a-d)*60),s=((a-d)*60-m)*60;if(s>=59.995){s=0;m++}if(m>=60){m=0;d++}return `${d}°${String(m).padStart(2,'0')}'${s.toFixed(2).padStart(5,'0')}"`}
function gms(v,pos,neg){const h=v<0?neg:pos;v=Math.abs(v);let d=Math.floor(v),m=Math.floor((v-d)*60),s=((v-d)*60-m)*60;
  if(s>=59.995){s=0;m++}if(m>=60){m=0;d++}return `${d}°${String(m).padStart(2,'0')}'${s.toFixed(2).replace('.',',').padStart(5,'0')}" ${h}`}
/* aviso breve abajo del plano */
let toastT=null;function toast(t,ms=2600){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',ms)}
const enApp=()=>!!(window.Android&&Android.rxConnect);
/* copiar al portapapeles */
function copiar(t,b){let ok=false;try{if(window.Android&&Android.copy){Android.copy(t);ok=true}}catch{}
  const done=()=>{if(b){const o=b.textContent;b.textContent='Copiado';setTimeout(()=>b.textContent=o,1500)}else toast('Copiado')};
  if(ok)return done();try{navigator.clipboard.writeText(t).then(done,()=>toast('No se pudo copiar'))}catch{toast('No se pudo copiar')}}
