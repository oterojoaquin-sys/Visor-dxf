/* Visor DXF · Estado global compartido y utilidades */
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
const DEG=Math.PI/180;
let D=null,view={ox:0,oy:0,k:1},dark=true,measure=false,mpts=[],mark=null,unit='',dpr=1,queued=false;

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
