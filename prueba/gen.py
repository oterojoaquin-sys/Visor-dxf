# genera una foto numerada + DXF con la grilla en coordenadas, para comparar foto y líneas
import sys,zipfile
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
W,H,c,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
im=Image.new('RGB',(W,H),(40,60,40));d=ImageDraw.Draw(im);r=.025;E,N=5516500,6166133
for i in range(0,W,c):
    for j in range(0,H,c):
        d.rectangle([i,j,i+c-1,j+c-1],fill=((i//c*37)%200+30,(j//c*53)%200+30,(i//c*11+j//c*7)%200+30));d.ellipse([i+c*.3,j+c*.3,i+c*.7,j+c*.7],fill='white')
im.save('Foto.jpg',quality=90)
g=['0','SECTION','2','ENTITIES','0','IMAGE','8','FOTO','10',E,'20',N,'11',r,'21',0,'12',0,'22',r,'13',W,'23',H,'340','A1','70',3]
for i in range(0,W+1,c):g+=['0','LINE','8','GRILLA','62','1','10',E+i*r,'20',N,'11',E+i*r,'21',N+H*r]
for j in range(0,H+1,c):g+=['0','LINE','8','GRILLA','62','1','10',E,'20',N+(H-j)*r,'11',E+W*r,'21',N+(H-j)*r]
g+=['0','ENDSEC','0','SECTION','2','OBJECTS','0','IMAGEDEF','5','A1','1','C:\\trabajos\\Foto.jpg','10',W,'20',H,'0','ENDSEC','0','EOF']
open('Plano.dxf','w').write('\n'.join(map(str,g)))
z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED);z.write('Plano.dxf','Trabajo/Plano.dxf');z.write('Foto.jpg','Trabajo/Foto.jpg');z.close()
