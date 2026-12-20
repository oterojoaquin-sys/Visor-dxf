/* Visor DXF · Otero — Arranque */
iniciarPosicion();iniciarPuntos();iniciarArba();iniciarTrabajos();iniciarMas();
load(sample(),'Plano de ejemplo');
window.__check();
setTimeout(()=>{const s=$('splash');s.classList.add('fuera');setTimeout(()=>s.remove(),500)},1300);
