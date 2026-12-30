"""Brushes shared by the painted walk: noise, colour ramps, and painting a picture in strokes from broad to fine."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W=H=0; X=Y=None
def setup(w,h):
    global W,H,X,Y; W,H=int(w),int(h); Y,X=np.mgrid[0:H,0:W].astype(np.float32); return X,Y
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)/255
def noise(cx,cy,seed):
    """cx, cy: the size of a blot, px"""
    r=np.random.default_rng(seed); g=r.random((int(H/cy)+4,int(W/cx)+4)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((W,H),Image.BICUBIC))
def fbm(cx,cy,seed,o=5): return sum(noise(max(2,cx/2**i),max(2,cy/2**i),seed+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))
def slant(cx,cy,seed,k,o=4):
    """fbm with its blots leaning over by k"""
    p=int(abs(k)*H)+8; r=np.zeros((H,W+2*p),np.float32)
    for i in range(o):
        g=np.random.default_rng(seed+i).random((int(H/max(2,cy/2**i))+4,int((W+2*p)/max(2,cx/2**i))+4)).astype(np.float32); r+=np.asarray(Image.fromarray(g).resize((W+2*p,H),Image.BICUBIC))*.5**i
    r/=sum(.5**i for i in range(o)); return np.asarray(Image.fromarray(r).transform((W,H),Image.AFFINE,(1,k,p-k*H/2,0,1,0),Image.BICUBIC))
def line(cx,seed,o=6,n=None):
    n=n or W; out=np.zeros(n)
    for i in range(o):
        c=max(2,cx/2**i); m=int(n/c)+4; r=np.random.default_rng(seed+i).random(m); t=np.arange(n)/c; k=t.astype(int); a=t-k; a=a*a*(3-2*a); out+=(r[k]*(1-a)+r[k+1]*a)*.52**i
    return out/sum(.52**i for i in range(o))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mix(a,b,t): t=np.asarray(t,np.float32); return a*(1-t[...,None])+b*t[...,None]
def ramp(t,stops):
    ps=[p for p,_ in stops]; cs=np.array([hexc(c) for _,c in stops]); return np.stack([np.interp(t,ps,cs[:,k]) for k in range(3)],-1).astype(np.float32)
def blur(im,r): return np.asarray(Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def rgba(c,a): return Image.fromarray((np.dstack([np.clip(c,0,1),np.clip(a,0,1)])*255).astype(np.uint8),'RGBA')
def paint(ref,sizes,seed,jit=1.,keep=.20,flat=0,where=None):
    """Strokes laid along the forms, only where the picture still needs them. flat: rows above this keep level strokes (sky)."""
    h,w=ref.shape[:2]; r=np.random.default_rng(seed); im=Image.fromarray((np.clip(blur(ref,sizes[0][0]*.6),0,1)*255).astype(np.uint8)); dr=ImageDraw.Draw(im)
    for s,thr,le in sizes:
        rf=blur(ref,max(.6,s*.35)); cur=np.asarray(im).astype(np.float32)/255; err=blur(np.abs(rf-cur),s*.6).sum(-1); gy,gx=np.gradient(blur(ref,s*.9).mean(-1))
        st=max(2,s*.75); ys,xs=np.mgrid[0:h:st,0:w:st]; ys=(ys+r.uniform(-st,st,ys.shape)).ravel().clip(0,h-1).astype(int); xs=(xs+r.uniform(-st,st,xs.shape)).ravel().clip(0,w-1).astype(int)
        k=(err[ys,xs]>thr)|(r.random(len(ys))<.05)
        if where is not None: k&=where[ys,xs]>.02
        ys,xs=ys[k],xs[k]; o=r.permutation(len(ys)); ys,xs=ys[o],xs[o]
        ax,ay=-gy[ys,xs],gx[ys,xs]; m=np.hypot(ax,ay); weak=(m<.0011)|((ys<flat)&(m<.003)); an=np.where(weak,r.normal(0,.07,len(ys)),np.arctan2(ay,ax)+r.normal(0,.16,len(ys)))
        col=(np.clip(rf[ys,xs]+jit*r.normal(0,.014,(len(ys),1))+jit*r.normal(0,.006,(len(ys),3)),0,1)*255).astype(int); ln=s*le*r.uniform(.6,1.3,len(ys))/2; wd=np.maximum(1,s*r.uniform(.6,1.05,len(ys))).astype(int); cx,cy=np.cos(an)*ln,np.sin(an)*ln
        for x,y,a,b,c,q0 in zip(xs,ys,cx,cy,map(tuple,col),wd):
            dr.line((x-a,y-b,x+a,y+b),fill=c,width=int(q0))
            if q0>4: q=q0/2-.5; dr.ellipse((x-a-q,y-b-q,x-a+q,y-b+q),fill=c); dr.ellipse((x+a-q,y+b-q,x+a+q,y+b+q),fill=c)
    out=np.asarray(im).astype(np.float32)/255; return out*(1-keep)+blur(ref,1)*keep
