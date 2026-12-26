/* Herramientas de agrimensura · Otero — Color de la app. A partir de un solo color arma todos los tonos (en OKLCH: conserva la claridad de cada uno, así se sigue leyendo bien). */
const COLBASE={tq:'#19e6d6',tq2:'#0fa9a6',tq3:'#0b4a4c',tq4:'#072022',tecla:'#0a1314',tec2:'#0f1c1e',tinta:'#e9fffc',cel:'#7fb9b6',vid:'#020c0d',vid2:'#06282a',pto:'#0c3032',gh:'#1b5c5d',tenue:'#4c7a78'};
const COLORES=[['Turquesa','#19e6d6'],['Celeste','#4cc4ff'],['Azul','#5b9bff'],['Violeta','#b08cff'],['Rosa','#ff7ac0'],['Rojo','#ff5b52'],['Naranja','#ff9a2e'],['Amarillo','#ffd60a'],['Lima','#b6ee3c'],['Verde','#3fe07a'],['Arena','#dcb878'],['Blanco','#eef1f1']];
const COL={...COLBASE};
function aLch(h){const f=i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},r=f(1),g=f(3),b=f(5),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),a=1.9779984951*l-2.428592205*m+.4505937099*s,c=.0259040371*l+.7827717662*m-.808675766*s;return [.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(a,c),Math.atan2(c,a)]}
function deLch(L,C,h){for(let k=0;k<40;k++){const a=C*Math.cos(h),c=C*Math.sin(h),l=(L+.3963377774*a+.2158037573*c)**3,m=(L-.1055613458*a-.0638541728*c)**3,s=(L-.0894841775*a-1.291485548*c)**3,v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
    if(k===39||v.every(x=>x>-.0005&&x<1.0005))return '#'+v.map(x=>{x=Math.max(0,Math.min(1,x));x=x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055;return Math.round(x*255).toString(16).padStart(2,'0')}).join('');C*=.94}}
const colTono=g=>deLch(.8,.16,g*Math.PI/180);
function aplicarColor(hex,guardar){if(!/^#[0-9a-f]{6}$/i.test(hex))hex=COLBASE.tq;let [L,C,h]=aLch(hex);if(L<.62){L=.62;hex=deLch(L,C,h)}const b=aLch(COLBASE.tq),kc=Math.min(1.5,C/b[1]);
  for(const [k,v] of Object.entries(COLBASE)){const o=aLch(v);COL[k]=hex.toLowerCase()===COLBASE.tq?v:k==='tq'?hex:deLch(k==='tq2'?o[0]*(.4+.6*L/b[0]):o[0],o[1]*kc,h)}
  /* los avisos tienen que distinguirse siempre del color elegido */
  const g=((h*180/Math.PI)+360)%360,col=C>.05,rojizo=col&&(g<62||g>345),amar=col&&g>75&&g<112;COL.coral=rojizo?'#ffe14d':'#ff7a59';COL.act=amar?'#ffffff':rojizo?'#7fe9ff':'#ffd84a';COL.so=L>.66?'#04100f':'#ffffff';if(hex.toLowerCase()===COLBASE.tq)COL.so='#00211f';
  const s=document.documentElement.style;for(const k of ['tq','tq2','tq3','tq4','tecla','tec2','tinta','cel','vid','vid2','coral','so'])s.setProperty('--'+k,COL[k]);
  /* el visor de planos lleva su amarillo de siempre con el turquesa, y el color elegido con los demás */
  const otro=hex.toLowerCase()!==COLBASE.tq;s.setProperty('--acc',otro?hex:'#ffe600');s.setProperty('--acct',otro?COL.so:'#111');
  if(typeof TEMA!=='undefined'){Object.assign(TEMA.noche,{fondo:COL.vid,pto:COL.pto,l:COL.tq,cota:COL.tinta,gh:COL.gh,suave:COL.tq2,som:COL.tq+'2e',act:COL.act,sel:COL.coral,muro:rojizo?'#ffd9a0':'#ff9f8a'})}
  if(guardar)cfg.set('color',hex)}
aplicarColor(cfg.get('color',COLBASE.tq));
function colPintar(){const a=COL.tq.toLowerCase();$('coLi').innerHTML=COLORES.map(([n,c])=>`<button data-c="${c}" aria-pressed="${c===a}"><i style="background:${c}"></i>${n}</button>`).join('')}
function abrirColores(){const [,C,h]=aLch(COL.tq);$('coTo').value=Math.round(((h*180/Math.PI)+360)%360);colPintar();$('coM').hidden=false}
function iniciarColores(){aplicarColor(cfg.get('color',COLBASE.tq));$('coLi').onclick=e=>{const b=e.target.closest('button');if(!b)return;aplicarColor(b.dataset.c,true);$('coTo').value=Math.round(((aLch(b.dataset.c)[2]*180/Math.PI)+360)%360);colPintar();reloj()};
  $('coTo').oninput=e=>{aplicarColor(colTono(+e.target.value),true);colPintar()};$('coX').onclick=()=>$('coM').hidden=true}
