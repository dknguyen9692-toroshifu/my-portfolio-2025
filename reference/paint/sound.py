"""What the evening stretch looks out on: a wide sound with islands, a snow peak, and the sun low over the water. python3 sound.py rose|gold|cumulus|isles0|water|isles1|isles2"""
import sys
from kit import *
import kit
WHICH=sys.argv[1]; Q=1.25; SUN=1400; HZ=772                 # units; HZ: where the water meets the sky
def unit(w,y0,y1=1080): X,Y=setup(w*Q,(y1-y0)*Q); return X/Q,Y/Q+y0
save=lambda im,n,q=82:im.save(f'../../public/walk/{n}.webp',quality=q,method=6,alpha_quality=90)
def melt(z,r):
    """A blur for plain numbers: three passes of a running mean each way"""
    for _ in range(3):
        for ax in (0,1): p=np.pad(z,[(r+1,r) if i==ax else (0,0) for i in (0,1)],mode='edge').cumsum(ax,dtype=np.float64); z=((p.take(range(2*r+1,p.shape[ax]),ax)-p.take(range(p.shape[ax]-2*r-1),ax))/(2*r+1)).astype(np.float32)
    return z
if WHICH in('rose','gold'):
    X,Y=unit(2500,0,HZ+30); V=Y/HZ; d=np.hypot((X-SUN)/1500,(Y-HZ)/620)
    st={'rose':[(0,'#2c3560'),(.22,'#46487a'),(.45,'#7a6594'),(.64,'#b97f98'),(.80,'#e39a8b'),(.92,'#f3b57f'),(1,'#f8cd8d')],
        'gold':[(0,'#86a2c8'),(.25,'#a5b6d0'),(.48,'#ccc6cf'),(.68,'#ecd3bd'),(.85,'#f8dba6'),(1,'#fbe2a0')]}[WHICH]
    sky=ramp(V+.05*(fbm(1000,500,5)-.5),st); sky=mix(sky,hexc('#ffd48a' if WHICH=='rose' else '#ffeebc'),(.55 if WHICH=='rose' else .6)*np.exp(-(d/.42)**2))
    n=slant(700,40,61,-.05,6); s=ss(.55,.72,n)*ss(.15,.5,V)*(1-ss(.93,1,V)); sky=mix(sky,ramp(V,[(0,'#6a6394'),(.5,'#d08c97'),(.8,'#f7b98a'),(1,'#ffd79a')] if WHICH=='rose' else [(0,'#c4cbdc'),(.5,'#f3dccb'),(1,'#fff0c6')]),s*.6)
    save(rgba(paint(sky,[(28,.0,7),(14,.0,7),(8,.0,6)],1,.6,.35),np.ones(X.shape)).convert('RGB'),WHICH,80)
elif WHICH=='cumulus':                                                                # heaps of soft cloud: puffs on puffs, one height map, lit from the sun's side
    X,Y=unit(2700,120,HZ); r=np.random.default_rng(12); Z=np.zeros(X.shape,np.float32); B0=np.zeros(X.shape,np.float32); up=np.zeros(X.shape,np.float32); h_,w_=X.shape
    for bx,by,w,h in ((420,716,300,250),(1990,712,380,330),(2360,722,240,150),(700,722,170,80),(1640,722,170,70)):
        big=[(bx+t*w,by-20-(1-(t/.62)**2)*h*r.uniform(.12,.80),w*r.uniform(.12,.21)) for t in np.clip(r.normal(0,.27,34),-.6,.6)]; sm=[]
        for x,y,q in big:
            for _ in range(9): a=r.uniform(-3.5,.4); sm.append((x+np.cos(a)*q*.86,y+np.sin(a)*q*.80,q*r.uniform(.24,.50)))
        for x,y,q in big+sm:
            x0,x1,y0,y1=[int(v) for v in (max(0,(x-q)*Q),min(w_,(x+q)*Q+1),max(0,(y-q-120)*Q),min(h_,(y+q-120)*Q+1))]
            if x1<=x0 or y1<=y0: continue
            d=((X[y0:y1,x0:x1]-x)**2+(Y[y0:y1,x0:x1]-y)**2)/q**2; k=np.sqrt(np.clip(1-d,0,1))*q**.8; Z[y0:y1,x0:x1]=np.maximum(Z[y0:y1,x0:x1],k)
        m=np.abs(X-bx)<w*.95; B0=np.where(m,by,B0); up=np.where(m,np.clip((by-Y)/h,0,1),up)
    A=np.clip(Z/7,0,1)*ss(-4,46,B0-Y); A=np.clip(blur(A,2.4)*1.25-.25*fbm(46*Q,34*Q,9,5),0,1); z=.6*melt(Z,4)+.4*melt(Z,12); gy,gx=np.gradient(z)
    side=np.tanh((SUN-X)/160); lit=np.clip(.50-.60*gx*side+.52*gy+.22*(up-.45)+.20*(fbm(60*Q,44*Q,19)-.5),0,1); c=ramp(lit,[(0,'#a395b8'),(.3,'#c9a9b6'),(.55,'#ecc3ae'),(.8,'#ffdfb6'),(1,'#fff3d6')]); c=mix(c,hexc('#e7bfae'),(1-ss(0,.35,up))*.6)
    save(rgba(paint(c,[(16,.0,2.6),(8,.02,2.4),(4.5,.035,2.2)],4,.7,.45),A*.95),'cumulus',80)
elif WHICH=='water':
    X,Y=unit(2600,HZ-4); t=np.clip((Y-HZ)/308,0,1); w=ramp(t**.7,[(0,'#f6cf9b'),(.10,'#e3b39d'),(.30,'#b69ba8'),(.6,'#7f86a6'),(1,'#5a6b90')])
    rip=fbm(120*Q,3.2*Q,8,4)-.5; w=w*(1+.24*rip*(.4+t))[...,None]; w=mix(w,hexc('#ffe2a6'),np.clip(np.exp(-((X-SUN)/(46+260*t))**2)*(.55+2.2*rip),0,.85)); a=np.clip((Y-HZ)*Q+.5,0,1)
    save(rgba(paint(w,[(14,.0,8),(6,.015,8),(3,.03,7)],3,.9,.3,10**6),a),'water',80)
else:
    # each: base y, relief, spacing, seed, near colour, haze colour, pines, where the land breaks into islands
    M={'isles0':(2550,500,[(788,64,420,301,'#9a94b4','#dcb7ae',0,None)]),
       'isles1':(2700,640,[(812,60,300,331,'#6f7a9c','#c4a3a9',1,(560,.44)),(826,46,240,351,'#5b6d90','#a592a5',1,(480,.52))]),
       'isles2':(3000,700,[(872,86,330,371,'#4a6078','#8d8798',2,(760,.47))])}[WHICH]
    X,Y=unit(M[0],M[1]); w=kit.W; u=X[0]; r=np.random.default_rng(7); A=np.zeros(X.shape,np.float32); pic=np.broadcast_to(hexc('#a592a5'),(*X.shape,3)).copy(); tops=[]
    if WHICH=='isles0':                                                                # one great snow peak, far behind everything
        cx,pk,base=930,536,788; prof=(pk+(np.abs(u-cx)/430)**.92*(base-pk)*1.02+16*(line(120*Q,5)-.5)*ss(0,120,np.abs(u-cx))+9*np.cos((u-cx)/26)*np.exp(-((u-cx)/60)**2)).astype(np.float32); a=np.clip((Y-prof[None])*Q+.5,0,1)*np.clip((base-Y)*Q+.5,0,1)
        dep=(Y-prof[None]); k=slant(34*Q,300*Q,91,.55*1)*1.; k2=slant(34*Q,300*Q,95,-.55); s=np.where(X<cx,k2,k); snow=ss(.40,.56,s+.55*(1-ss(0,190,Y-pk))-.06); c=mix(ramp((Y-pk)/(base-pk),[(0,'#a39dbd'),(1,'#cdb0b4')]),hexc('#fbe6cf'),snow*(.9-.45*ss(80,230,Y-pk))); c=mix(c,hexc('#9c95ba'),(X<cx-8+22*np.sin(Y/19))*.42*(1-ss(150,250,Y-pk))); pic=mix(pic,c,a); A=np.maximum(A,a)
    for b,amp,sp,sd,c0,c1,pines,br in M[2]:
        p=sum((1-np.abs(2*line(sp*Q/2**o,sd+o*17,1)-1))**1.2*.46**o for o in range(6))/1.75; h=amp*1.6*p
        if br: gap=line(br[0]*Q,sd+5,2); h=h*ss(br[1]-.07,br[1]+.10,gap)-4*(gap<br[1]-.06)
        prof=(b-h).astype(np.float32); a=np.clip((Y-prof[None])*Q+.5,0,1)*np.clip((b-Y)*Q+.5,0,1); dep=(Y-prof[None])/(amp*1.2)
        s=slant(40*Q,160*Q,sd+70,.5); gx=np.roll(s,4,1)-np.roll(s,-4,1); face=np.clip(.5+gx*.6*np.sign(X-SUN),0,1); c=mix(np.broadcast_to(hexc(c0),(*X.shape,3)),hexc(c1),ss(.0,1.,dep)); c=mix(c,hexc('#f6c391'),np.clip(face-.45,0,1)*.6*np.exp(-dep)); c=mix(c,hexc('#ffdba2'),np.clip(1-np.abs(dep-.02)*30,0,1)*.6*np.clip(1.2-np.abs(X-SUN)/900,0,1)); c=mix(c,hexc('#fbd9a4'),.45*np.exp(-((X-SUN)/260)**2))
        ref=np.clip((Y-b)*Q+.5,0,1)*np.exp(-np.clip(Y-b,0,999)/16)*(h[None]>8)*(.55+.9*(fbm(60*Q,2.4*Q,sd,3)-.5)); pic=mix(pic,c,a); rk=ref*(1-A); pic=mix(pic,hexc(c0),(rk>0)&(a<.01)); A=np.maximum(A,np.maximum(a,ref*.6)); tops.append((b,h,prof,c0,pines))
    out=rgba(paint(pic,[(16,.0,5),(8,.02,4),(4,.04,3.2),(2.6,.05,2.6)],2,.8,.25),A); dr=ImageDraw.Draw(out)
    for b,h,prof,c0,pines in tops:
        if not pines: continue
        for x in np.sort(r.uniform(0,M[0],1500 if pines==1 else 1100)):
            xi=min(w-1,int(x*Q)); 
            if h[xi]<6: continue
            y=prof[xi]+r.uniform(0,min(h[xi],30 if pines==2 else 12)); hh=r.uniform(5,12) if pines==1 else r.uniform(16,40); c=mix(hexc(c0)*r.uniform(.78,1.),hexc('#f2c08c'),np.float32(.42*np.clip(1-abs(x-SUN)/520,0,1)))
            for t in np.linspace(0,1,7): ww=hh*.19*(1-t**1.1*.94)*r.uniform(.7,1.3); yy=y-hh*t-M[1]; dr.polygon([((x-ww)*Q,(yy+hh*.07)*Q),((x+ww)*Q,(yy+hh*.07)*Q),(x*Q,(yy-hh*.13)*Q)],fill=tuple((np.clip(c*r.uniform(.92,1.08),0,1)*255).astype(int))+(255,))
    if WHICH=='isles1':                                                                # a ferry and two sails, no names on them
        def P(x,y): return x*Q,(y-M[1])*Q
        x,y=1690,838; dr.polygon([P(x-34,y-6),P(x+36,y-6),P(x+30,y+1),P(x-29,y+1)],fill=(70,82,112,255)); dr.rectangle((*P(x-27,y-13),*P(x+28,y-6)),fill=(247,232,212,255)); dr.rectangle((*P(x-18,y-18),*P(x+18,y-13)),fill=(240,218,198,255)); dr.rectangle((*P(x-4,y-24),*P(x+3,y-18)),fill=(196,106,86,255)); [dr.rectangle((*P(x+q,y-11),*P(x+q+3,y-9)),fill=(120,124,150,255)) for q in range(-23,25,7)]
        for x,y,z in ((1180,846,1),(2010,836,.7)): dr.polygon([P(x,y-24*z),P(x,y-2),P(x+13*z,y-2)],fill=(255,240,216,255)); dr.polygon([P(x-1.5,y-20*z),P(x-1.5,y-2),P(x-9*z,y-2)],fill=(244,206,176,255)); dr.polygon([P(x-10*z,y-1),P(x+13*z,y-1),P(x+9*z,y+3),P(x-7*z,y+3)],fill=(84,86,116,255))
    save(out,WHICH)
