"""The dawn behind the walk: sky, clouds, three depths of mountain and a wooded hill, each its own strip. python3 far.py sky|m1|m2|m3|hill"""
import sys
from kit import *
import kit
WHICH=sys.argv[1]; Q=1.25; SUN=(1200,800)            # units: the stage is 1080 tall; every strip is lined up on the sun
def unit(w,y0): X,Y=setup(w*Q,(1080-y0)*Q); return X/Q,Y/Q+y0
P=lambda k=1:[(22*k,.0,5),(12*k,.02,4),(6,.04,3.4),(3.4,.055,3)]
save=lambda im,n,q=82:im.save(f'../../public/walk/{n}.webp',quality=q,method=6,alpha_quality=90)
if WHICH=='sky':
    X,Y=unit(2400,0); V=Y/1080; d=np.hypot(X-SUN[0],(Y-SUN[1]+190)*1.5)/1080
    sky=ramp(V*1.02+.115+.05*(fbm(1000,600,5)-.5),[(0,'#232946'),(.20,'#2b3a5d'),(.38,'#3f5877'),(.50,'#5f7291'),(.58,'#a68ea6'),(.635,'#dfa9a8'),(.69,'#f0ba8b'),(.75,'#f5d295')])
    sky=mix(sky,hexc('#f7d596'),.85*np.exp(-(d/.30)**2)); sky=mix(sky,hexc('#f0b08c'),.24*np.exp(-(d/.55)**2))
    save(rgba(paint(sky,[(28,.0,7),(14,.0,7),(8,.0,6)],1,.62,.35),np.ones(X.shape)).convert('RGB'),'sky',80)
    n=slant(560,64,60,-.22,6); streak=ss(.53,.70,n+(fbm(500,320,40)-.5)*.10)*ss(.08,.28,V)*(1-ss(.62,.70,V))*(.35+.65*ss(.15,.5,V))
    under=np.clip((np.roll(streak,-int(13*Q),0)-streak)*-2.2+.45,0,1)
    cc=ramp(under,[(0,'#6d6f94'),(.45,'#c79aa9'),(.8,'#f2c0a0'),(1,'#fbe0b0')]); cc=mix(cc,ramp(V,[(0,'#46587c'),(.33,'#8186a6'),(.55,'#d8a5a6')]),np.full(X.shape,.38))
    c=paint(mix(sky,cc,streak*.88),[(20,.0,6),(10,.02,5),(5,.04,4)],4,.8,.25,10**6); a=np.clip(streak*1.05+(fbm(30,14,7,2)-.5)*.35*(streak>.03)*(streak<.9),0,1); save(rgba(c,a),'clouds',78)
else:
    # depth: base height, relief, peak spacing, colours lit and misted, how strong the haze is
    M={'m1':(2400,470,[(700,170,520,101,'#a9a3ba','#eebf9f',9,.55,'#8d8bb0'),(750,170,400,131,'#8389aa','#e3b2a2',13,.47,'#646e98')]),
       'm2':(2750,560,[(815,150,380,171,'#5d6f92','#c3a0a8',17,.39,'#46577f')]),
       'm3':(3500,640,[(880,125,330,201,'#40597a','#8d8ea9',20,.31,'#2f4468')]),
       'hill':(4600,730,[(905,60,520,231,'#33505f','#5f7488',14,.16,'#263d55')])}[WHICH]
    X,Y=unit(M[0],M[1]); w=kit.W; u=X[0]; pic=np.broadcast_to(hexc('#c9a6a4'),(*X.shape,3)).copy(); A=np.zeros(X.shape,np.float32); d=np.hypot(X-SUN[0],(Y-SUN[1])*1.5)/1080
    for i,(b,amp,sp,sd,c0,c1,gk,sunk,sh) in enumerate(M[2]):
        p=sum((1-np.abs(2*line(sp*Q/2**o,sd+o*17,1)-1))**1.25*.46**o for o in range(6))/1.75; q=line(sp*2*Q,sd+9,2)
        prof=(b+30-amp*1.75*p*(.45+.95*q)).astype(np.float32)
        if WHICH=='hill': prof=prof+190*ss(2150,2620,u)            # the wooded hill falls away and the valley opens
        dep=(Y-prof[None])/(amp*.95); a=np.clip((Y-prof[None])*Q+.5,0,1)
        k=.55 if i%2 else -.55; s=slant(62*Q,360*Q,sd+70,k); gx=np.roll(s,4,1)-np.roll(s,-4,1); face=np.clip(.5+gx*gk*np.sign(SUN[0]-X),0,1); n=fbm(90*Q,120*Q,sd+50)
        c=mix(np.broadcast_to(hexc(c0),(*X.shape,3)),hexc(c1),ss(.02,.85,dep+.30*(n-.5)))
        c=mix(c,hexc('#f3c08f'),np.clip(face-.45,0,1)*sunk*np.exp(-dep*1.6)*np.exp(-(np.abs(X-SUN[0])/1500)**2)); c=mix(c,hexc(sh),np.clip(.52-face,0,1)*.8*np.exp(-dep*1.3))
        c=mix(c,hexc('#ffd9a0'),np.clip(1-np.abs(dep-.015)*45,0,1)*.5*np.clip(1.15-np.abs(X-SUN[0])/1250,0,1)); c=mix(c,hexc('#f7cf9a'),sunk*.7*np.exp(-(d/.26)**2))
        if WHICH=='hill': c=mix(c,hexc('#c9b08a'),np.exp(-np.clip(dep,0,9)*9)*.35*np.clip(1.2-np.abs(X-SUN[0])/1100,0,1))
        pic=mix(pic,c,a); A=np.maximum(A,a); mist=np.exp(-((Y-(b+34))/22)**2)*ss(.40,.64,fbm(420*Q,60*Q,sd+90))*(.75 if WHICH!='hill' else .35); pic=mix(pic,hexc(c1),mist*a)
    out=rgba(paint(pic,P(),2),A)
    if WHICH=='hill':                                   # far pines in clumps along the top, soft with distance
        r=np.random.default_rng(5); dr=ImageDraw.Draw(out); cl=line(260*Q,77,2)
        for x in np.sort(r.uniform(0,M[0],900)):
            xi=min(w-1,int(x*Q)); den=cl[xi]
            if r.random()>ss(.46,.66,den)*.95+.02: continue
            y=prof[xi]+r.uniform(2,20); h=r.uniform(24,56)*(.6+.7*den); c=mix(hexc(['#36526a','#3e5a6c','#304b61'][r.integers(3)]),hexc('#8d8390'),np.float32(.30*np.clip(1.2-abs(x-SUN[0])/900,0,1)))
            for t in np.linspace(0,1,9):
                ww=h*.17*(1-t**1.15*.93)*r.uniform(.7,1.3); yy=y-h*t; dr.polygon([((x-ww)*Q,(yy+h*.055)*Q-M[1]*Q),((x+ww)*Q,(yy+h*.055)*Q-M[1]*Q),(x*Q,(yy-h*.10)*Q-M[1]*Q)],fill=tuple((np.clip(c*r.uniform(.9,1.1),0,1)*255).astype(int))+(255,))
    save(out,WHICH)
