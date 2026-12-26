/* Visor DXF · Otero — Arranque */
iniciarPosicion();iniciarPuntos();iniciarArba();iniciarTrabajos();iniciarMas();iniciarFotos();iniciarCroquis();iniciarInicio();
load(sample(),'Plano de ejemplo');irA('inicio');
window.__check();
setTimeout(()=>{const s=$('splash');s.classList.add('fuera');setTimeout(()=>s.remove(),500)},1300);
