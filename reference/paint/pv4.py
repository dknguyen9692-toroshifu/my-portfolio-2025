"""Quick look at Saigon. python3 pv4.py cam out.jpg"""
import sys
from PIL import Image
def pv(cam,out,W=1728):
    o=Image.new('RGBA',(W,1080),'#8798a9')
    def lay(nm,x,y,Q):
        im=Image.open(f'../../public/walk/{nm}.webp').convert('RGBA'); x=int(x); im=im.crop((int(max(0,x)*Q),0,int((x+W)*Q),im.height)); im=im.resize((round(im.width/Q),round(im.height/Q)),Image.LANCZOS); l=Image.new('RGBA',(W,1080)); l.paste(im,(max(0,-x),y)); o.alpha_composite(l)
    for n,y,p in [('morn',0,.02),('sg0',380,.05),('sg1',560,.12),('sg2',560,.24)]: lay(n,1400-.6*W+p*(cam-16400),y,1.25)
    lay('ground5',cam-16750,470,1.5)
    if cam>18000: lay('paper',cam-19440,0,1.5)
    o.convert('RGB').save(out,quality=92)
if __name__=='__main__': pv(int(sys.argv[1]),sys.argv[2])
