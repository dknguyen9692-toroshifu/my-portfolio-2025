"""What the rainy stretch looks out on: low cloud, the city over a silver lake, and firs in the mist. python3 rain.py grey|skyline|lake|firs1|firs2"""
import sys
from kit import *
import kit
WHICH=sys.argv[1]; Q=1.25; HZ=802
def unit(w,y0,y1=1080): X,Y=setup(w*Q,(y1-y0)*Q); return X/Q,Y/Q+y0
save=lambda im,n,q=82:im.save(f'../../public/walk/{n}.webp',quality=q,method=6,alpha_quality=90)
def firs(dr,r,xs,prof,y0,hs,cols):
    """Firs, tier over ragged tier, with loose sprays at the edges of the near ones"""
    for x in xs:
        b=prof(x); h=hs(x); c0=hexc(cols[r.integers(len(cols))])*r.uniform(.93,1.07); lean=r.normal(0,.012)*h; n=max(9,int(h/7)); f=lambda c:tuple((np.clip(c,0,1)*255).astype(int))+(255,)
        dr.line([(x*Q,(b-y0)*Q),(x*Q,(b-h*.3-y0)*Q)],fill=f(c0*.8),width=max(1,int(h*.02*Q)))
        for t in np.linspace(.07,1,n):
            w=h*.185*(1-t)**.86+h*.008; yy=b-h*t; xx=x+lean*t; a,e=w*r.uniform(.72,1.2),w*r.uniform(.72,1.2); d=h/n; c=c0*r.uniform(.92,1.08)
            pts=[(xx,yy-d*1.7),(xx+e*.45,yy-d*.1),(xx+e,yy+d*r.uniform(.5,1.1)),(xx+e*.55,yy+d*.35),(xx+e*.25,yy+d*r.uniform(.7,1.2)),(xx,yy+d*.4),(xx-a*.3,yy+d*r.uniform(.7,1.2)),(xx-a*.55,yy+d*.35),(xx-a,yy+d*r.uniform(.5,1.1)),(xx-a*.45,yy-d*.1)]
            dr.polygon([(p*Q,(q-y0)*Q) for p,q in pts],fill=f(c))
            if h>80:
                for _ in range(int(w/5)+1): q=r.uniform(-1,1)*w; k=r.uniform(3,8); sg=1 if q>0 else -1; dr.line([((xx+q*.8)*Q,(yy-y0)*Q),((xx+q*.8+sg*k)*Q,(yy+k*.55-y0)*Q)],fill=f(c0*r.uniform(.84,1.2)),width=2)
if WHICH=='grey':
    X,Y=unit(2500,0,HZ+30); V=Y/HZ; sky=ramp(V+.05*(fbm(900,420,5)-.5),[(0,'#8798a9'),(.3,'#9eacb8'),(.6,'#bcc5ca'),(.85,'#d8d9d3'),(1,'#e6dfd2')])
    for sd,cy,h,c0,c1 in ((31,.06,.20,'#74879a','#aab6c0'),(41,.24,.17,'#8494a4','#bfc8ce'),(51,.45,.13,'#9aa7b2','#d3d7d7')):            # three shelves of low cloud, soft bellies
        n=slant(560,120,sd,-.03,6); d=np.exp(-((V-cy)/h)**2); m=ss(.44,.66,n*.75+d*.36); under=np.clip((np.roll(n,-int(26*Q),0)-n)*2.6+.5,0,1); sky=mix(sky,ramp(under,[(0,c0),(1,c1)]),m*d*.85)
    sky=mix(sky,hexc('#f3e8d6'),.40*np.exp(-((X-1500)/520)**2-((V-.90)/.16)**2)); save(rgba(paint(sky,[(30,.0,6),(15,.0,6),(8,.0,5)],1,.7,.4),np.ones(X.shape)).convert('RGB'),'grey',80)
elif WHICH=='lake':
    X,Y=unit(2600,HZ-4); t=np.clip((Y-HZ)/280,0,1); w=ramp(t**.7,[(0,'#dcdcd6'),(.15,'#bcc6ca'),(.45,'#93a4ae'),(1,'#667c88')]); rip=fbm(130*Q,3.4*Q,8,4)-.5; w=w*(1+.20*rip*(.4+t))[...,None]
    w=mix(w,hexc('#f0e8dc'),np.clip(np.exp(-((X-1500)/(90+300*t))**2)*(.25+1.4*rip),0,.6)); w=mix(w,hexc('#71858f'),.35*np.exp(-t*9)*ss(.45,.6,fbm(120*Q,30*Q,18)))
    save(rgba(paint(w,[(14,.0,8),(6,.015,8),(3,.03,7)],3,.9,.3,10**6),np.clip((Y-HZ)*Q+.5,0,1)),'lake',80)
elif WHICH=='skyline':
    X,Y=unit(2700,500,860); u=X[0]; r=np.random.default_rng(3); prof=(HZ-12-46*line(300*Q,71)-18*line(70*Q,77)).astype(np.float32); prof2=(HZ-3-16*line(160*Q,81)).astype(np.float32)
    back=(HZ-40-96*line(520*Q,91)).astype(np.float32); A=np.clip((Y-back[None])*Q/6+.5,0,1)*np.clip((HZ-Y)*Q+.5,0,1)*.6; pic=mix(np.broadcast_to(hexc('#a9b6bf'),(*X.shape,3)),hexc('#cdd2d1'),ss(0,90,Y-back[None]))
    a=np.clip((Y-prof[None])*Q+.5,0,1)*np.clip((HZ-Y)*Q+.5,0,1); pic=mix(pic,mix(np.broadcast_to(hexc('#8b9ca6'),(*X.shape,3)),hexc('#c3cacb'),ss(0,55,Y-prof[None])),a); A=np.maximum(A,a)
    im=rgba(paint(pic,[(14,.0,5),(7,.02,4),(4,.04,3)],2,.8,.3),A); dr=ImageDraw.Draw(im); P=lambda x,y:(x*Q,(y-500)*Q); F=lambda s,k=1:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(255,)
    def tower(x,w,h,c,step=0):
        b=float(np.interp(x,u,prof2)); dr.rectangle((*P(x-w/2,b-h),*P(x+w/2,HZ-1)),fill=F(c)); dr.rectangle((*P(x+w*.18,b-h),*P(x+w/2,HZ-1)),fill=F(c,1.07))
        if step: dr.rectangle((*P(x-w*.3,b-h-step),*P(x+w*.3,b-h)),fill=F(c,1.02))
        for yy in np.arange(b-h+5,HZ-8,6.2):
            for xx in np.arange(x-w/2+2.5,x+w/2-2,4.4):
                z=r.random(); dr.rectangle((*P(xx,yy),*P(xx+2,yy+2.7)),fill=F('#dfe3df' if z<.16 else '#ecd9b4' if z<.20 else c,1 if z<.2 else .91))
    for x in np.sort(r.uniform(1240,2420,96)): tower(x,r.uniform(13,30),r.uniform(12,46)*(1+.5*np.exp(-((x-1880)/200)**2)),['#8fa0ab','#9babb3','#879aa8'][r.integers(3)])
    for x,w,h,st in ((1712,30,92,6),(1748,34,122,0),(1786,28,150,10),(1826,40,196,0),(1864,30,142,12),(1898,38,168,8),(1938,34,128,0),(1974,42,150,7),(2014,30,104,0),(2052,36,84,5),(1682,26,66,0)): tower(x,w,h,['#7f93a2','#8a9ca8','#7689 9a'.replace(' ','')][int(x)%3],st)
    x,b=1560,HZ-8; c='#7e909c'; pg=lambda p,k=1:dr.polygon([P(x+q,b-z) for q,z in p],fill=F(c,k))                                          # the tower with the saucer on top
    pg([(-17,0),(-12,0),(-3.2,96),(-5.6,150),(-8.4,150),(-6.4,96)]); pg([(17,0),(12,0),(3.2,96),(5.6,150),(8.4,150),(6.4,96)],1.08); pg([(-2.4,0),(2.4,0),(2.4,150),(-2.4,150)],.94); pg([(-9,60),(9,60),(9,64),(-9,64)])
    pg([(-11,150),(11,150),(33,161),(-33,161)],.92); pg([(-36,161),(36,161),(33,167),(-33,167)],1.14); pg([(-24,167),(24,167),(15,177),(-15,177)],.98); pg([(-9,177),(9,177),(3,186),(-3,186)]); pg([(-1.2,186),(1.2,186),(.5,214),(-.5,214)],.9)
    o=np.asarray(im).astype(np.float32)/255; mist=ss(60,0,HZ-Y)*.55+.30*ss(.45,.65,fbm(320*Q,50*Q,14))*ss(150,40,HZ-Y); o[...,:3]=mix(o[...,:3],hexc('#d9dcd9'),mist*.8+.10); save(rgba(o[...,:3],o[...,3]),'skyline')
else:
    W0,y0,base,sd=(2900,640,824,5) if WHICH=='firs1' else (3600,470,900,9); X,Y=unit(W0,y0); u=X[0]; r=np.random.default_rng(sd); gap=line((430 if WHICH=='firs1' else 560)*Q,sd+40,2); land=ss(.44,.58,gap)
    prof=(base-(34 if WHICH=='firs1' else 26)*land*(.6+.6*line(140*Q,sd+7))+18*(1-land)).astype(np.float32); low=base+(3 if WHICH=='firs1' else 400); c0,c1=('#7b9096','#b5c1c2') if WHICH=='firs1' else ('#4f6a6c','#93a5a6')
    a=np.clip((Y-prof[None])*Q+.5,0,1)*np.clip((low-Y)*Q+.5,0,1); 
    if WHICH=='firs2': a=a*(1-ss(0,30,Y-prof[None]-54))*land[None]
    pic=mix(np.broadcast_to(hexc(c0),(*X.shape,3)),hexc(c1),ss(0,48,Y-prof[None])); im=rgba(paint(pic,[(12,.0,5),(6,.02,4)],2,.8,.3),a); dr=ImageDraw.Draw(im); pf=lambda x:float(np.interp(x,u,prof))+r.uniform(2,14)
    xs=[x for x in np.sort(r.uniform(20,W0-20,640 if WHICH=='firs1' else 250)) if r.random()<float(np.interp(x,u,land))**1.6]
    firs(dr,r,xs,pf,y0,(lambda x:r.uniform(26,64)) if WHICH=='firs1' else (lambda x:r.uniform(90,250)*(.55+.45*float(np.interp(x,u,land)))),['#6f878d','#7a9196','#668087'] if WHICH=='firs1' else ['#46626a','#4f6d70','#3d5a63','#587676'])
    o=np.asarray(im).astype(np.float32)/255; yy=Y-prof[None]; m=ss(-90 if WHICH=='firs2' else -26,30,yy)*(.55+.6*(fbm(260*Q,50*Q,sd+3)-.5)) + (.16 if WHICH=='firs2' else .22); o[...,:3]=mix(o[...,:3],hexc('#ccd3d2'),np.clip(m,0,.9)); al=o[...,3]*(1-ss(10,60,yy)*(WHICH=='firs2')); save(rgba(o[...,:3],al),WHICH)
