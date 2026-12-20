/* Visor DXF · Otero — Plano de ejemplo que se muestra al abrir */
/* ---------- plano de ejemplo ---------- */
function sample(){const o=[],a=(...kv)=>{for(let i=0;i<kv.length;i+=2)o.push(kv[i],kv[i+1])};
  const X=5620000,Y=6170000;
  a(0,'SECTION',2,'HEADER',9,'$INSUNITS',70,6,0,'ENDSEC',0,'SECTION',2,'TABLES');
  for(const [n,c] of [['PARCELA',3],['CALLE',8],['TEXTO',2],['MOJON',1],['COTAS',4]])a(0,'LAYER',2,n,70,0,62,c);
  a(0,'ENDSEC',0,'SECTION',2,'BLOCKS',0,'BLOCK',2,'MOJON',10,0,20,0,0,'CIRCLE',8,'0',10,0,20,0,40,.3,0,'LINE',8,'0',10,-.5,20,0,11,.5,21,0,0,'LINE',8,'0',10,0,20,-.5,11,0,21,.5,0,'ENDBLK',0,'ENDSEC');
  a(0,'SECTION',2,'ENTITIES');
  a(0,'LWPOLYLINE',8,'PARCELA',90,5,70,1,10,X+4,20,Y,10,X+10,20,Y,10,X+10,20,Y+30,10,X,20,Y+30,10,X,20,Y+4,42,.41421356);
  for(let i=1;i<4;i++){const x=X+10*i;a(0,'LWPOLYLINE',8,'PARCELA',90,4,70,1,10,x,20,Y,10,x+10,20,Y,10,x+10,20,Y+30,10,x,20,Y+30)}
  a(0,'LINE',8,'CALLE',10,X-25,20,Y-15,11,X+55,21,Y-15,0,'LINE',8,'CALLE',10,X-15,20,Y-25,11,X-15,21,Y+40);
  for(let i=0;i<4;i++){const x=X+10*i;a(0,'TEXT',8,'TEXTO',10,x+5,20,Y+15,40,1.2,1,'Parc. '+(i+1),72,1,11,x+5,21,Y+15,73,2);
    a(0,'TEXT',8,'COTAS',10,x+5,20,Y+.6,40,.7,1,i?'10,00':'6,00',72,1,11,x+5,21,Y+.6,73,1)}
  a(0,'TEXT',8,'COTAS',10,X+40.6,20,Y+15,40,.7,50,90,1,'30,00',72,1,11,X+40.6,21,Y+15,73,1);
  a(0,'TEXT',8,'TEXTO',10,X+20,20,Y-7.5,40,1.6,1,'CALLE 12',72,1,11,X+20,21,Y-7.5,73,2);
  a(0,'TEXT',8,'TEXTO',10,X-7.5,20,Y+15,40,1.6,50,90,1,'AV. SAN MARTÍN',72,1,11,X-7.5,21,Y+15,73,2);
  a(0,'MTEXT',8,'TEXTO',10,X,20,Y+37,40,1.1,71,7,1,'Plano de ejemplo\\PSuperficie por parcela: 300,00 m\\U+00B2');
  for(const [x,y] of [[X,Y+30],[X+10,Y],[X+20,Y],[X+30,Y],[X+40,Y],[X+40,Y+30],[X+10,Y+30],[X+20,Y+30],[X+30,Y+30]])a(0,'INSERT',8,'MOJON',2,'MOJON',10,x,20,y);
  a(0,'ENDSEC',0,'EOF');return o.join('\n')}
