"""Quick look at the rainy stretch. pv(cam,out,extra)"""
import numpy as np
from PIL import Image
LAKE=[('morn',0,.02),('mts',380,.05),('ter1',560,.12),('ter2',560,.24)]
def pv(cam,out,extra=(),W=1728):
    o=Image.new('RGBA',(W,1080),'#8798a9')
    def lay(nm,x,y,Q):
        im=Image.open(f'../../public/walk/{nm}.webp').convert('RGBA'); x=int(x); im=im.crop((int(max(0,x)*Q),0,int((x+W)*Q),im.height)); im=im.resize((round(im.width/Q),round(im.height/Q)),Image.LANCZOS); l=Image.new('RGBA',(W,1080)); l.paste(im,(max(0,-x),y)); o.alpha_composite(l)
    for n,y,p in LAKE: lay(n,1400-.6*W+p*(cam-16400),y,1.25)
    for n,x,y in extra: lay(n,x,y,1.5)
    o.convert('RGB').save(out,quality=92)

if __name__=='__main__':
    import sys; c=int(sys.argv[1]); e=[('ground5',c-16750,470)]+([('paper',c-19440,0)] if c>18000 else []); pv(c,sys.argv[2],e)
