"""Quick look at the rainy stretch. pv(cam,out,extra)"""
import numpy as np
from PIL import Image
LAKE=[('grey',0,.02),('skyline',500,.07),('lake',798,.04),('firs1',640,.14),('firs2',470,.28)]
def pv(cam,out,extra=(),W=1728):
    o=Image.new('RGBA',(W,1080),'#8798a9')
    def lay(nm,x,y,Q):
        im=Image.open(f'../../public/walk/{nm}.webp').convert('RGBA'); x=int(x); im=im.crop((int(max(0,x)*Q),0,int((x+W)*Q),im.height)); im=im.resize((round(im.width/Q),round(im.height/Q)),Image.LANCZOS); l=Image.new('RGBA',(W,1080)); l.paste(im,(max(0,-x),y)); o.alpha_composite(l)
    for n,y,p in LAKE: lay(n,1400-.6*W+p*(cam-11200),y,1.25)
    for n,x,y in extra: lay(n,x,y,1.5)
    o.convert('RGB').save(out,quality=92)
if __name__=='__main__':
    pv(11900,'out/r1.jpg'); pv(15300,'out/r2.jpg'); a=[Image.open(f'out/r{i}.jpg').resize((1152,720)) for i in (1,2)]; o=Image.new('RGB',(1152,1440)); [o.paste(k,(0,720*i)) for i,k in enumerate(a)]; o.save('out/rain.jpg',quality=90)
