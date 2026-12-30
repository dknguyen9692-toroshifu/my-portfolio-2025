import numpy as np,sys
from PIL import Image
def pv(cam,out,extra=()):
    o=np.zeros((1080,1728,3),np.float32); N0=np.array([104,112,176])/255; N=N0*np.array([.62,.76,.9])
    t=np.linspace(0,1,1080)[:,None,None]; o[:]=np.array([40,60,112])/255*(1-np.clip(t/.75,0,1))+np.array([165,172,205])/255*np.clip(t/.75,0,1)
    def lay(n,x,y,Q=1.25,mode='a',k=None):
        nonlocal o
        im=Image.open(f'../../public/walk/{n}.webp').convert('RGBA'); im=im.resize((int(im.width/Q),int(im.height/Q)),Image.LANCZOS); l=Image.new('RGBA',(1728,1080)); l.paste(im,(-int(x),y)); a=np.asarray(l).astype(np.float32)/255; c=a[...,:3]*(k if k is not None else 1)
        o=o*(1-a[...,3:])+c*a[...,3:] if mode=='a' else 1-(1-o)*(1-c)
    f=lambda p:163+p*(cam-40)
    lay('m1',f(.06),470);lay('m2',f(.12),560);lay('m3',f(.2),640);lay('city',f(.2)-1350,760); o*=N; lay('milky',f(.02),0,1.25,'s'); lay('citylights',f(.2)-1350,760,1.25,'s'); lay('hill',f(.4),730,1.25,'a',N0)
    for n,x,y,q,k in extra: lay(n,x-0 if n!='x' else x,y,q,'a',N0 if k else None)
    Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(out,quality=92)
if __name__=='__main__': pv(4400,'out/valley.jpg')
