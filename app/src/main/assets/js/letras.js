/* Herramientas de agrimensura · Otero — Letras: estilos de texto de AutoCAD.
   Las TrueType usan letras libres con las mismas medidas (Liberation = Arial y Times, Carlito = Calibri).
   Las SHX (txt, simplex, romans, romand, complex…) se dibujan con un trazo simple propio. */
const CAP={sans:.716,narrow:.716,serif:.662,calibri:.644,mono:.7,verdana:.727};
const FAM={sans:'VSans,Arial,sans-serif',narrow:'VNarrow,"Arial Narrow",Arial,sans-serif',serif:'VSerif,"Times New Roman",serif',verdana:'VVerdana,Verdana,sans-serif',calibri:'VCalibri,Calibri,sans-serif',mono:'"Liberation Mono","Roboto Mono",monospace'};
/* nombre de letra (archivo o familia) → {fam,b,i} */
function famDe(n,b,i){n=String(n||'').toLowerCase().split(/[\\/]/).pop().trim();const shx=/\.shx$/.test(n)||(!/\.(ttf|ttc|otf)$/.test(n)&&/^(txt|simplex|romans|romand|romanc|romant|complex|isocp\d?|isoct\d?|monotxt|italic|gothice|xxx.*|.*\.txt|)$/.test(n));
  if(shx)return {fam:'shx',g:/romand|romanc|romant|complex/.test(n)?1.9:1,b:!!b,i:!!i||/italic/.test(n),mono:/monotxt/.test(n)};
  const m=n.replace(/\.(ttf|ttc|otf)$/,'');let fam='sans';
  if(/arialn|narrow|cond|swiss?c|swis721.*cn|\bcn\b|ltcn/.test(m))fam='narrow';else if(/verdana|tahoma|dejavu/.test(m))fam='verdana';else if(/^times|roman|garamond|georgia|cambria|bookman|serif(?! *sans)|^gara/.test(m)&&!/sans/.test(m))fam='serif';else if(/calibri|carlito/.test(m))fam='calibri';else if(/cour|consol|mono/.test(m))fam='mono';
  const cond=/swis721.*lt ?cn|swisscl/.test(m)?.87:1;if(cond<1)fam='narrow';return {fam,cd:cond,b:!!b||/(bd|bold|black|b)$/.test(m)&&/^(arialbd|arialblk|arialnb|timesbd|calibrib|.*bold|.*black)$/.test(m),i:!!i||/^(ariali|arialbi|timesi|timesbi|calibrii|.*italic|.*oblique)$/.test(m)}}

/* ---------- trazo simple (alto de mayúscula 21) ---------- */
const TZ={' ':'16',
'!':'10|5 21 5 7|5 2 4 1 5 0 6 1 5 2','"':'16|4 21 4 14|12 21 12 14','#':'21|11 25 4 -7|17 25 10 -7|4 12 18 12|3 6 17 6','$':'20|8 25 8 -4|12 25 12 -4|17 18 15 20 12 21 8 21 5 20 3 18 3 16 4 14 5 13 7 12 13 10 15 9 16 8 17 6 17 3 15 1 12 0 8 0 5 1 3 3',
'%':'24|21 21 3 0|8 21 10 19 10 17 9 15 7 14 5 14 3 16 3 18 4 20 6 21 8 21|17 7 15 6 14 4 14 2 16 0 18 0 20 1 21 3 21 5 19 7 17 7','&':'26|23 12 23 13 22 14 21 14 20 13 19 11 17 6 15 3 13 1 11 0 7 0 5 1 4 2 3 4 3 6 4 8 5 9 12 13 13 14 14 16 14 18 13 20 11 21 9 20 8 18 8 16 9 13 11 10 16 3 18 1 20 0 22 0 23 1 23 2',
"'":'10|5 21 5 15','(':'14|11 25 9 23 7 20 5 16 4 11 4 7 5 2 7 -2 9 -5 11 -7',')':'14|3 25 5 23 7 20 9 16 10 11 10 7 9 2 7 -2 5 -5 3 -7','*':'16|8 21 8 9|3 18 13 12|13 18 3 12','+':'26|13 18 13 0|4 9 22 9',',':'10|6 1 5 0 4 1 5 2 6 1 6 -1 5 -3 4 -4','-':'26|4 9 22 9','.':'10|5 2 4 1 5 0 6 1 5 2','/':'22|20 25 2 -7',
'0':'20|9 21 6 20 4 17 3 12 3 9 4 4 6 1 9 0 11 0 14 1 16 4 17 9 17 12 16 17 14 20 11 21 9 21','1':'20|6 17 8 18 11 21 11 0','2':'20|4 16 4 17 5 19 6 20 8 21 12 21 14 20 15 19 16 17 16 15 15 13 13 10 3 0 17 0','3':'20|5 21 16 21 10 13 13 13 15 12 16 11 17 8 17 6 16 3 14 1 11 0 8 0 5 1 4 2 3 4','4':'20|13 21 3 7 18 7|13 21 13 0','5':'20|15 21 5 21 4 12 5 13 8 14 11 14 14 13 16 11 17 8 17 6 16 3 14 1 11 0 8 0 5 1 4 2 3 4','6':'20|16 18 15 20 12 21 10 21 7 20 5 17 4 12 4 7 5 3 7 1 10 0 11 0 14 1 16 3 17 6 17 7 16 10 14 12 11 13 10 13 7 12 5 10 4 7','7':'20|17 21 7 0|3 21 17 21','8':'20|8 21 5 20 4 18 4 16 5 14 7 13 11 12 14 11 16 9 17 7 17 4 16 2 15 1 12 0 8 0 5 1 4 2 3 4 3 7 4 9 6 11 9 12 13 13 15 14 16 16 16 18 15 20 12 21 8 21','9':'20|16 14 15 11 13 9 10 8 9 8 6 9 4 11 3 14 3 15 4 18 6 20 9 21 10 21 13 20 15 18 16 14 16 9 15 4 13 1 10 0 8 0 5 1 4 3',
':':'10|5 14 4 13 5 12 6 13 5 14|5 2 4 1 5 0 6 1 5 2',';':'10|5 14 4 13 5 12 6 13 5 14|6 1 5 0 4 1 5 2 6 1 6 -1 5 -3 4 -4','<':'24|20 18 4 9 20 0','=':'26|4 12 22 12|4 6 22 6','>':'24|4 18 20 9 4 0','?':'18|3 16 3 17 4 19 5 20 7 21 11 21 13 20 14 19 15 17 15 15 14 13 13 12 9 10 9 7|9 2 8 1 9 0 10 1 9 2','@':'27|18 13 17 15 15 16 12 16 10 15 9 14 8 11 8 8 9 6 11 5 14 5 16 6 17 8|18 16 17 8 17 6 19 5 21 5 23 7 24 10 24 12 23 15 22 17 20 19 18 20 15 21 12 21 9 20 7 19 5 17 4 15 3 12 3 9 4 6 5 4 7 2 9 1 12 0 15 0 18 1 20 2',
'A':'18|9 21 1 0|9 21 17 0|4 7 14 7','B':'21|4 21 4 0|4 21 13 21 16 20 17 19 18 17 18 15 17 13 16 12 13 11|4 11 13 11 16 10 17 9 18 7 18 4 17 2 16 1 13 0 4 0','C':'21|18 16 17 18 15 20 13 21 9 21 7 20 5 18 4 16 3 13 3 8 4 5 5 3 7 1 9 0 13 0 15 1 17 3 18 5','D':'21|4 21 4 0|4 21 11 21 14 20 16 18 17 16 18 13 18 8 17 5 16 3 14 1 11 0 4 0','E':'19|4 21 4 0|4 21 17 21|4 11 12 11|4 0 17 0','F':'18|4 21 4 0|4 21 17 21|4 11 12 11','G':'21|18 16 17 18 15 20 13 21 9 21 7 20 5 18 4 16 3 13 3 8 4 5 5 3 7 1 9 0 13 0 15 1 17 3 18 5 18 8 13 8','H':'22|4 21 4 0|18 21 18 0|4 11 18 11','I':'8|4 21 4 0','J':'16|12 21 12 5 11 2 10 1 8 0 6 0 4 1 3 2 2 5 2 7','K':'21|4 21 4 0|18 21 4 7|9 12 18 0','L':'17|4 21 4 0 16 0','M':'24|4 0 4 21 12 0 20 21 20 0','N':'22|4 0 4 21 18 0 18 21',
'O':'22|9 21 7 20 5 18 4 16 3 13 3 8 4 5 5 3 7 1 9 0 13 0 15 1 17 3 18 5 19 8 19 13 18 16 17 18 15 20 13 21 9 21','P':'21|4 21 4 0|4 21 13 21 16 20 17 19 18 17 18 14 17 12 16 11 13 10 4 10','Q':'22|9 21 7 20 5 18 4 16 3 13 3 8 4 5 5 3 7 1 9 0 13 0 15 1 17 3 18 5 19 8 19 13 18 16 17 18 15 20 13 21 9 21|12 4 18 -2','R':'21|4 21 4 0|4 21 13 21 16 20 17 19 18 17 18 15 17 13 16 12 13 11 4 11|11 11 18 0','S':'20|17 18 15 20 12 21 8 21 5 20 3 18 3 16 4 14 5 13 7 12 13 10 15 9 16 8 17 6 17 3 15 1 12 0 8 0 5 1 3 3','T':'16|8 21 8 0|1 21 15 21','U':'22|4 21 4 6 5 3 7 1 10 0 12 0 15 1 17 3 18 6 18 21','V':'18|1 21 9 0 17 21','W':'24|2 21 7 0 12 21 17 0 22 21','X':'20|3 21 17 0|17 21 3 0','Y':'18|1 21 9 11 9 0|17 21 9 11','Z':'20|17 21 3 0 17 0|3 21 17 21',
'[':'14|11 25 4 25 4 -7 11 -7','\\':'14|0 21 14 -3',']':'14|3 25 10 25 10 -7 3 -7','^':'16|3 15 8 20 13 15','_':'16|0 -2 16 -2','`':'10|4 21 7 17',
'a':'19|15 14 15 0|15 11 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','b':'19|4 21 4 0|4 11 6 13 8 14 11 14 13 13 15 11 16 8 16 6 15 3 13 1 11 0 8 0 6 1 4 3','c':'18|15 11 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','d':'19|15 21 15 0|15 11 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','e':'18|3 8 15 8 15 10 14 12 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','f':'12|10 21 8 21 6 20 5 17 5 0|2 14 9 14','g':'19|15 14 15 -2 14 -5 13 -6 11 -7 8 -7 6 -6|15 11 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','h':'19|4 21 4 0|4 10 7 13 9 14 12 14 14 13 15 10 15 0','i':'8|3 21 4 20 5 21 4 22 3 21|4 14 4 0','j':'10|5 21 6 20 7 21 6 22 5 21|6 14 6 -3 5 -6 3 -7 1 -7','k':'17|4 21 4 0|14 14 4 4|8 8 15 0','l':'8|4 21 4 0','m':'30|4 14 4 0|4 10 7 13 9 14 12 14 14 13 15 10 15 0|15 10 18 13 20 14 23 14 25 13 26 10 26 0','n':'19|4 14 4 0|4 10 7 13 9 14 12 14 14 13 15 10 15 0',
'o':'19|8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3 16 6 16 8 15 11 13 13 11 14 8 14','p':'19|4 14 4 -7|4 11 6 13 8 14 11 14 13 13 15 11 16 8 16 6 15 3 13 1 11 0 8 0 6 1 4 3','q':'19|15 14 15 -7|15 11 13 13 11 14 8 14 6 13 4 11 3 8 3 6 4 3 6 1 8 0 11 0 13 1 15 3','r':'13|4 14 4 0|4 8 5 11 7 13 9 14 12 14','s':'17|14 11 13 13 10 14 7 14 4 13 3 11 4 9 6 8 11 7 13 6 14 4 14 3 13 1 10 0 7 0 4 1 3 3','t':'12|5 21 5 4 6 1 8 0 10 0|2 14 9 14','u':'19|4 14 4 4 5 1 7 0 10 0 12 1 15 4|15 14 15 0','v':'16|2 14 8 0 14 14','w':'22|3 14 7 0 11 14 15 0 19 14','x':'17|3 14 14 0|14 14 3 0','y':'16|2 14 8 0|14 14 8 0 6 -4 4 -6 2 -7 1 -7','z':'17|14 14 3 0 14 0|3 14 14 14',
'{':'14|9 25 7 24 6 22 6 13 4 9 6 5 6 -4 7 -6 9 -7','|':'8|4 25 4 -7','}':'14|5 25 7 24 8 22 8 13 10 9 8 5 8 -4 7 -6 5 -7','~':'24|3 6 3 8 4 11 6 12 8 12 10 11 14 8 16 7 18 7 20 8 21 10',
'°':'14|6 21 4 20 3 18 3 16 4 14 6 13 8 13 10 14 11 16 11 18 10 20 8 21 6 21','Ø':'22|9 21 7 20 5 18 4 16 3 13 3 8 4 5 5 3 7 1 9 0 13 0 15 1 17 3 18 5 19 8 19 13 18 16 17 18 15 20 13 21 9 21|18 23 4 -2','±':'26|13 19 13 5|4 12 22 12|4 1 22 1','²':'12|2 18 3 20 5 21 7 21 9 19 8 16 2 11 9 11','³':'12|2 21 9 21 5 17 8 16 9 14 7 11 3 11','º':'13|6 21 3 19 3 15 6 13 9 15 9 19 6 21|3 10 9 10','ª':'13|9 20 9 13|9 18 6 20 3 17 6 13 9 15|3 10 9 10','ñ~':'','¿':'18|9 14 9 12|9 7 9 5 4 2 3 0 4 -4 7 -6 11 -6 15 -3','¡':'10|5 14 5 12|5 7 5 -7'};
const TZc=new Map();
/* glifo: {w:ancho, t:[[x,y,x,y…]…]} — las acentuadas se arman con la letra base */
function glifo(c){let g=TZc.get(c);if(g)return g;let s=TZ[c],ac='';
  if(!s){const d=c.normalize('NFD');if(d.length>1&&TZ[d[0]]){s=TZ[d[0]];ac=d[1]}else s=TZ[{'–':'-','—':'-','“':'"','”':'"','’':"'",'‘':"'",'\u00a0':' '}[c]]||'20|3 0 3 21 17 21 17 0 3 0'}
  const p=s.split('|');g={w:+p[0],t:p.slice(1).filter(Boolean).map(q=>q.split(' ').map(Number))};
  if(ac){const y=/[A-ZÀ-Þ]/.test(c)?24:17,x=g.w/2;if(c==='í'||c==='ì'||c==='ï')g.t=g.t.slice(1);
    g.t.push(...({'\u0301':[[x-1,y,x+3,y+4]],'\u0300':[[x+1,y,x-3,y+4]],'\u0303':[[x-5,y,x-3,y+2,x,y+1,x+3,y,x+5,y+2]],'\u0308':[[x-3,y+1,x-3,y+2],[x+3,y+1,x+3,y+2]],'\u0302':[[x-3,y,x,y+3,x+3,y]],'\u0327':[[x,0,x+1,-3,x-2,-5]]}[ac]||[]))}
  TZc.set(c,g);return g}

/* ---------- medir ---------- */
const mCtx=document.createElement('canvas').getContext('2d'),mCache=new Map();
const fontCSS=(f,px)=>`${f.i?'italic ':''}${f.b?'bold ':''}${px}px ${FAM[f.fam]||FAM.sans}`;
/* ancho de un texto con altura 1 */
function anchoT(s,f){if(f.fam==='shx'){let w=0;for(const c of s)w+=f.mono?20:glifo(c).w;return w/21}
  const k=f.fam+(f.b?1:0)+(f.i?1:0)+(f.cd<1?'c':'')+s;let w=mCache.get(k);if(w===undefined){mCtx.font=fontCSS(f,100);w=mCtx.measureText(s).width/100/CAP[f.fam]*(f.cd||1);if(mCache.size>20000)mCache.clear();mCache.set(k,w)}return w}

/* ---------- códigos de texto ---------- */
const CTRL={d:'°',c:'Ø',p:'±','%':'%'};
const uni=s=>s.replace(/\\U\+([0-9a-fA-F]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\M\+\d([0-9a-fA-F]{4})/g,'?');
/* TEXT: %%d %%c %%p %%u %%o %%nnn → tramos */
function tramosT(s,f){const R=[];let b='',u=false,o=false,k=false;const cer=()=>{if(b)R.push({s:b,f,h:1,w:1,u,o,k});b=''};s=uni(s);
  for(let i=0;i<s.length;i++){if(s[i]==='%'&&s[i+1]==='%'){const c=(s[i+2]||'').toLowerCase(),n=/^\d{3}/.exec(s.slice(i+2));
      if(n){b+=String.fromCharCode(+n[0]);i+=4;continue}if(CTRL[c]){b+=CTRL[c];i+=2;continue}
      if(c==='u'||c==='o'||c==='k'){cer();if(c==='u')u=!u;else if(c==='o')o=!o;else k=!k;i+=2;continue}}
    b+=s[i]}
  cer();return [{r:R,al:-1}]}
/* MTEXT: códigos de formato → párrafos con tramos {s,f,h,w,ob,u,o,k,c} o fracciones {st:[a,b,tipo]} */
function tramosM(s,f0){s=uni(s).replace(/%%([dcpDCP])/g,(_,c)=>CTRL[c.toLowerCase()]).replace(/%%(\d{3})/g,(_,n)=>String.fromCharCode(+n));
  const P=[{r:[],al:-1}],pila=[];let e={f:f0,h:1,w:1,ob:0,u:false,o:false,k:false,c:null},b='';
  const cer=()=>{if(b)P[P.length-1].r.push({...e,s:b});b=''};const hasta=i=>{const j=s.indexOf(';',i);return j<0?s.length:j};
  for(let i=0;i<s.length;i++){const c=s[i];
    if(c==='{'){cer();pila.push(e);e={...e};continue}if(c==='}'){cer();e=pila.pop()||e;continue}
    if(c==='^'&&/[IJM]/.test(s[i+1]||'')){if(s[i+1]==='I')b+='    ';else if(s[i+1]==='J'){cer();P.push({r:[],al:P[P.length-1].al})}i++;continue}
    if(c==='\t'){b+='    ';continue}
    if(c!=='\\'){b+=c;continue}
    const q=s[++i];if(q===undefined)break;
    if(q==='P'||q==='X'||q==='N'){cer();P.push({r:[],al:P[P.length-1].al});continue}
    if(q==='~'){b+='\u00a0';continue}if(q==='\\'||q==='{'||q==='}'){b+=q;continue}
    if('LlOoKk'.includes(q)){cer();const m={l:'u',o:'o',k:'k'}[q.toLowerCase()];e={...e,[m]:q===q.toUpperCase()};continue}
    if('ACcFfHQTWpS'.includes(q)){const j=hasta(i),v=s.slice(i+1,j);cer();i=j;
      if(q==='S'){const m=/^((?:[^\^\/#\\]|\\.)*)([\^\/#])(.*)$/.exec(v);if(m)P[P.length-1].r.push({...e,st:[m[1].trim(),m[3].trim(),m[2]],s:''});else b+=v}
      else if(q==='f'||q==='F'){const [n,...o]=v.split('|');const B=o.some(x=>/^b1/i.test(x)),I=o.some(x=>/^i1/i.test(x));e={...e,f:/^symbol$/i.test(n)?{...e.f,sym:true}:famDe(q==='F'&&!/\./.test(n)?n+'.shx':n,B,I)}}
      else if(q==='H'){const x=parseFloat(v);if(x>0)e={...e,...(/x/i.test(v)?{h:e.h*x}:{ha:x})}}
      else if(q==='W'){const x=parseFloat(v);if(x>0)e={...e,w:x}}
      else if(q==='Q')e={...e,ob:parseFloat(v)||0};
      else if(q==='C')e={...e,c:+v===256||+v===0?null:aci(+v)};
      else if(q==='c'){const n=+v;e={...e,c:'#'+[n&255,n>>8&255,n>>16&255].map(x=>x.toString(16).padStart(2,'0')).join('')}}
      else if(q==='p'){const m=/q([lrcjd])/.exec(v);if(m)P[P.length-1].al={l:0,c:1,r:2,j:0,d:0}[m[1]]}
      continue}
    b+=q}
  cer();return P}
const GRI={a:'α',b:'β',c:'χ',d:'δ',D:'Δ',e:'ε',f:'φ',F:'Φ',g:'γ',l:'λ',m:'μ',p:'π',q:'θ',r:'ρ',s:'σ',S:'Σ',w:'ω',W:'Ω','°':'°','Æ':'∅','±':'±'};
const textoDe=P=>P.map(p=>p.r.map(r=>r.st?r.st[0]+(r.st[2]==='^'?' ':'/')+r.st[1]:r.s).join('')).join('\n');

/* arma los renglones de un texto en unidades de su altura: {L:[{x,y,w,r}], w, h} (y hacia abajo desde la 1ª línea base) */
function componer(t){if(t.lay&&t.layV===letrasV)return t.lay;const R=[];
  for(const p of t.P){let ln={r:[],w:0,h:0,al:p.al};const fin=()=>{let q=ln.r[ln.r.length-1];while(q&&!q.st&&/ $/.test(q.s)){const s=q.s.replace(/ +$/,'');ln.w-=q.an;q.s=s;q.an=anchoT(s,q.f)*q.h*q.w;ln.w+=q.an;if(!s)ln.r.pop();else break;q=ln.r[ln.r.length-1]}R.push(ln);ln={r:[],w:0,h:0,al:p.al}};
    for(const r0 of p.r){const h=r0.ha?r0.ha/t.h0:r0.h,w=r0.w*(t.wf||1),f=r0.f.fam==='shx'&&r0.f.sym?r0.f:r0.f;
      if(r0.st){const [a,b,k]=r0.st,hh=h*.7,A=anchoT(a,f)*hh*w,B=anchoT(b,f)*hh*w,an=(k==='#'?A+B+.4*h:Math.max(A,B))+.15*h;if(t.an&&ln.w&&ln.w+an>t.an)fin();ln.r.push({...r0,h,w,f,x:ln.w,an,A,B,hh});ln.w+=an;ln.h=Math.max(ln.h,k==='#'?h:h*1.2);continue}
      let s=f.sym?[...r0.s].map(c=>GRI[c]||c).join(''):r0.s;
      const pon=s=>{const u=ln.r[ln.r.length-1];const an=anchoT(s,f)*h*w;if(u&&u.o0===r0&&!u.st){u.s+=s;ln.w-=u.an;u.an=anchoT(u.s,f)*h*w;ln.w+=u.an}else{ln.r.push({...r0,o0:r0,h,w,f,s,x:ln.w,an});ln.w+=an}ln.h=Math.max(ln.h,h)};
      if(!t.an){pon(s);continue}
      for(const pal of s.match(/ +|[^ ]+/g)||[]){if(pal[0]!==' '&&ln.w&&ln.w+anchoT(pal,f)*h*w>t.an*1.001)fin();if(pal[0]===' '&&!ln.w&&R.length&&!ln.r.length)continue;pon(pal)}}
    if(!ln.h)ln.h=1;fin()}
  let y=0,W=0;R.forEach((l,i)=>{if(i)y+=(t.ls||1)*(t.le===2?1:Math.max(1,l.h))*5/3;l.y=y;W=Math.max(W,l.w);let x=0;for(const r of l.r){r.x=x;x+=r.an}l.w=x});
  t.lay={L:R,w:W,a:R[0].h,h:y+R[0].h};t.layV=letrasV;return t.lay}
let letrasV=0;
if(document.fonts){Promise.all(['16px VSans','bold 16px VSans','italic 16px VSans','16px VSerif','bold 16px VSerif','16px VNarrow','16px VCalibri','bold 16px VCalibri','16px VVerdana','bold 16px VVerdana'].map(f=>document.fonts.load(f).catch(()=>0))).then(()=>{letrasV++;mCache.clear();if(window.req)req()})}

/* dibuja un texto. (x,y) de pantalla; M = [a,b,c,d] matriz de altura 1 en píxeles, eje y del texto hacia arriba */
function pintarTexto(t,x,y,M,col,fdo){const Y=componer(t),L=Y.L,alto=Math.hypot(M[2],M[3]);let fx=1,fy=1;
  if(t.fit&&Y.w){fx=t.fit/Y.w;if(t.fitA)fy=fx}
  /* altura de la primera línea base respecto del punto de inserción (en alturas) */
  let y0;if(t.mt)y0=t.va===3?-Y.a:t.va===2?Y.h/2-Y.a:Y.h-Y.a;else y0=t.va===3?-1:t.va===2?-.5:t.va===1?.3:0;
  ctx.save();ctx.transform(M[0]*fx,M[1]*fx,M[2]*fy,M[3]*fy,x,y);
  if(t.mk){const m=(t.mk.e-1),w=t.an||Y.w,x0=t.ha===1?-w/2:t.ha===2?-w:0;ctx.fillStyle=t.mk.c||fdo;ctx.fillRect(x0-m,y0-(Y.h-Y.a)-m-.2,w+2*m,Y.h+2*m+.2)}
  const caja=t.mt&&t.an?t.an:Y.w,bx=t.ha===1?-caja/2:t.ha===2?-caja:0;
  for(const l of L){const al=l.al>=0?l.al:t.ha,lx=bx+(al===1?(caja-l.w)/2:al===2?caja-l.w:0);
    for(const r of l.r){const c=r.c?(r.c==='FG'?col:r.c):col,by=y0-l.y;
      if(r.st){const [a,b,k]=r.st,q={...r,h:r.hh};if(k==='#'){tramo(a,q,lx+r.x,by+r.h*.3,c,alto);tramo('/',{...r},lx+r.x+r.A,by,c,alto);tramo(b,q,lx+r.x+r.A+.4*r.h,by,c,alto)}
        else{const w=Math.max(r.A,r.B);tramo(a,q,lx+r.x+(w-r.A)/2,by+r.h*.62,c,alto);tramo(b,q,lx+r.x+(w-r.B)/2,by-r.h*.35,c,alto);if(k==='/')raya(lx+r.x,lx+r.x+w,by+r.h*.48,c,alto)}continue}
      tramo(r.s,r,lx+r.x,by,c,alto);
      if(r.u)raya(lx+r.x,lx+r.x+r.an,by-r.h*.2,c,alto);if(r.o)raya(lx+r.x,lx+r.x+r.an,by+r.h*1.2,c,alto);if(r.k)raya(lx+r.x,lx+r.x+r.an,by+r.h*.5,c,alto)}}
  ctx.restore()}
const raya=(a,b,y,c,alto)=>{ctx.strokeStyle=c;ctx.lineWidth=Math.max(1/alto,.045);ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.stroke()};
function tramo(s,r,x,y,c,alto){if(!s)return;const f=r.f,ob=Math.tan(((r.ob||0)+(f.fam==='shx'&&f.i?15:0))*DEG);ctx.save();ctx.transform(r.h*r.w,0,r.h*ob,r.h,x,y);
  if(f.fam==='shx'){ctx.scale(1/21,1/21);ctx.strokeStyle=c;ctx.lineWidth=Math.max(1*21/(alto*r.h),f.g>1||f.b?1.7:.4);ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();let q=0;
    for(const ch of s){const g=glifo(ch);for(const t of g.t){ctx.moveTo(q+t[0],t[1]);for(let i=2;i<t.length;i+=2)ctx.lineTo(q+t[i],t[i+1])}q+=f.mono?20:g.w}ctx.stroke()}
  else{ctx.scale(.01/CAP[f.fam]*(f.cd||1),-.01/CAP[f.fam]);ctx.font=fontCSS(f,100);ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=c;ctx.fillText(s,0,0)}
  ctx.restore()}
