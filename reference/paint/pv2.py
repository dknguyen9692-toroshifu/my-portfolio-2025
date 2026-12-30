"""Quick look at the evening. pv(cam,out,h,n,extra): h 0 last light .. 1 golden hour; n: night left on the ridge"""
import numpy as np,sys
from PIL import Image
SEA=[('cumulus',120,.035),('isles0',500,.05),('water',768,.03),('isles1',640,.10),('isles2',700,.2)]
def pv(cam,out,h=1.,n=0.,extra=(),W=1728):
    o=np.zeros((1080,W,3),np.float32); N0=np.array([104,112,176])/255; T=np.array([176,158,196])/255; T=T+(1-T)*h
    def lay(nm,x,y,Q=1.25,al=1.,k=None):
        nonlocal o
        im=Image.open(f'../../public/walk/{nm}.webp').convert('RGBA'); x=int(x); im=im.crop((int(max(0,x)*Q),0,int((x+W)*Q),im.height)); im=im.resize((round(im.width/Q),round(im.height/Q)),Image.LANCZOS); l=Image.new('RGBA',(W,1080)); l.paste(im,(max(0,-x),y)); a=np.asarray(l).astype(np.float32)/255; m=a[...,3:]*al; c=a[...,:3]*(k if k is not None else 1); o=o*(1-m)+c*m
    f=lambda p:1400-.6*W+p*(cam-7000)
    lay('rose',f(.02),0); lay('gold',f(.02),0,1.25,h)
    Y,X=np.mgrid[0:1080,0:W]; sx,sy=.6*W,sun(cam+.42*W); d=np.hypot(X-sx,Y-sy)
    def glow(k): 
        nonlocal o; g=(k*.55*np.exp(-(d/170)**2)+k*.35*np.exp(-(d/420)**2))[...,None]*np.array([1,.74,.42]); o=1-(1-o)*(1-np.clip(g,0,1))
    glow(1); m=np.clip(37-d,0,1)[...,None]*(Y<775)[...,None]; o=o*(1-m)+np.array([1,.94,.76])*m
    for nm,y,p in SEA: lay(nm,f(p),y)
    o*=T; glow(.35)
    for nm,x,y in extra: lay(nm,x,y,1.5,1.,1-n+n*N0)
    Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(out,quality=92)
def sun(mx): t=np.clip((mx-8150)/3300,0,1); return 806-t*230
if __name__=='__main__':
    pv(7650,'out/s1.jpg',0); pv(9000,'out/s2.jpg',1); pv(10500,'out/s3.jpg',1)
    a=[Image.open(f'out/s{i}.jpg').resize((1152,720)) for i in (1,2,3)]; o=Image.new('RGB',(1152,2160)); [o.paste(k,(0,720*i)) for i,k in enumerate(a)]; o.save('out/sound.jpg',quality=90)
