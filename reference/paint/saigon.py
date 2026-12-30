"""What the last stretch looks out on: a clear morning over Saigon. python3 saigon.py morn|sg0|sg1|sg2
sg0: the towers in the haze (the sail-shaped one with its helipad, and the tall stepped one); sg1: apartment blocks and the brick cathedral; sg2: rooftops, water tanks and trees close by."""
import sys
from kit import *
import kit
WHICH=sys.argv[1]; Q=1.25
def unit(w,y0,y1): X,Y=setup(w*Q,(y1-y0)*Q); return X/Q,Y/Q+y0
save=lambda im,n,q=82:im.save(f'../../public/walk/{n}.webp',quality=q,method=6,alpha_quality=90)
if WHICH=='morn':
    X,Y=unit(2500,0,860); V=Y/860; sky=ramp(V+.05*(fbm(900,420,5)-.5),[(0,'#7fb2cf'),(.28,'#a3cbd8'),(.55,'#cfe2dc'),(.78,'#f2ead0'),(1,'#fbe3bd')])
    for sd,cy,h,k in ((61,.16,.13,.8),(71,.40,.10,.7),(81,.62,.07,.55)):                                      # a few high, thin clouds, lit from the right
        n=slant(620,95,sd,-.08,6); m=ss(.55,.76,n*.8+.26*np.exp(-((V-cy)/h)**2)); under=np.clip((np.roll(n,-int(16*Q),0)-n)*3+.55,0,1); sky=mix(sky,ramp(under,[(0,'#c3d3da'),(.5,'#f4ecdf'),(1,'#fff5e2')]),m*k)
    sky=mix(sky,hexc('#fff0c8'),.62*np.exp(-((X-1760)/470)**2-((V-.66)/.26)**2)); save(rgba(paint(sky,[(30,.0,6),(15,.0,6),(8,.0,5)],6,.7,.5),np.ones(X.shape)).convert('RGB'),'morn',80); sys.exit()
LEN,Y0,Y1,sd={'sg0':(2700,380,900,3),'sg1':(3000,560,940,4),'sg2':(3500,560,1000,5)}[WHICH]
X,Y=unit(LEN,Y0,Y1); r=np.random.default_rng(sd); P=lambda x,y:(x*Q,(y-Y0)*Q); B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B); G=Y1+4
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.): D.polygon([P(*q) for q in p],fill=C(c,k))
def box(x0,y0,x1,y1,c,k=1.): D.rectangle((*P(x0,y0),*P(x1,y1)),fill=C(c,k))
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def stroke(p,c,w,k=1.): D.line([P(*q) for q in p],fill=C(c,k),width=max(1,int(w*Q)))
def block(x,w,top,c,win,sx=9,sy=11,ww=4,wh=5,side=.16):
    """A plain building: windows in rows, and its right-hand side catching the sun"""
    box(x,top,x+w,G,c); box(x+w*(1-side),top,x+w,G,c,1.12)
    for yy in np.arange(top+7,G,sy):
        for xx in np.arange(x+4,x+w*(1-side)-ww,sx):
            if r.random()<.86: box(xx,yy,xx+ww,yy+wh,win,r.uniform(.9,1.08))
    stroke([(x,top),(x+w,top)],'#fff3d6',1.6)
def crown(x,y,w,h,cols,n=420):
    """A treetop, dabbed from shade to light"""
    bl=[(x+r.normal(0,w*.50),y+r.normal(0,h*.34),r.uniform(.30,.50)*min(w,h*1.5)) for _ in range(10)]
    for lay,c in enumerate(cols):
        for _ in range(n): u,v,q0=bl[r.integers(10)]; a,q=r.uniform(0,6.28),np.sqrt(r.random())*(1-.20*lay)*q0; z=r.uniform(1.5,3.8)*(1-.12*lay); el(u+np.cos(a)*q+q0*.20*lay,v+np.sin(a)*q*.86-q0*.24*lay,z*1.2,z*.8,c,r.uniform(.90,1.10))
if WHICH=='sg0':
    x=-20
    while x<LEN:                                                                                          # the city going on and on, low and pale
        w=r.uniform(34,86); block(x,w,r.uniform(700,806),['#a9c4cd','#b4ccd1','#9fbcc8'][r.integers(3)],'#8fafbe',8,10,3,4); x+=w*r.uniform(.62,.98)
    for x,w,t in ((120,52,640),(330,44,606),(455,60,660),(1010,64,650),(1190,46,622),(1420,58,640),(1800,54,612),(1890,70,664),(2090,48,590),(2230,62,640),(2430,52,610),(2560,60,660)): block(x,w,t,['#94b5c4','#9dbcc8','#8badbe'][r.integers(3)],'#7a9fb3',7,9,3,4)
    # the sail-shaped tower: a curve up its left, leaning to a point, a helipad out to one side
    s=862; t=np.linspace(0,1,30); L=[(s-34-13*np.sin(np.pi*min(1,a*1.25))+46*a**2.4,G-(G-452)*a) for a in t]; R=[(s+34+9*np.sin(np.pi*a)-20*a**3,G-(G-468)*a) for a in t[::-1]]; poly(L+R,'#7fa6ba')
    for a in np.linspace(.06,.95,46): i=int(a*29); xl=L[i][0]; xr=R[29-i][0]; y=G-(G-456)*a; stroke([(xl+2,y),(xr-2,y)],'#a5c5cf' if i%2 else '#6b95ac',1.6)
    poly([(s+16,G),(s+34,G)]+[(q[0],q[1]) for q in R]+[(s+20,470)],'#b9d2d4',1); el(s+50,588,36,6.5,'#6b95ac'); el(s+50,585,36,5.5,'#cfdfdc'); poly([(s+26,590),(s+70,592),(s+34,618)],'#6b95ac')
    # the tall stepped tower, a bundle of square tubes round a spire
    s=1640
    for dx,w,top in ((-58,26,660),(34,26,640),(-44,26,590),(22,28,560),(-32,26,520),(8,26,494),(-16,30,446)): box(s+dx,top,s+dx+w,G,'#7ea5b9',1+.05*((dx+60)%3)); box(s+dx+w*.72,top,s+dx+w,G,'#c2d7d6'); [stroke([(s+dx+w*q,top+3),(s+dx+w*q,G)],'#6d97ad',1) for q in (.22,.46)]; stroke([(s+dx,top),(s+dx+w,top)],'#fff3d6',1.6)
    poly([(s-7,448),(s+5,448),(s-1,398)],'#8fb2c2'); stroke([(s-1,400),(s-1,386)],'#8fb2c2',1.6)
elif WHICH=='sg1':
    x=-20
    while x<LEN:
        w=r.uniform(52,120); t=r.uniform(716,840); c=['#cfd3bd','#d9cdb2','#b7cbc3','#c9c7b8','#dcc3a8','#a9c3c2'][r.integers(6)]; block(x,w,t,c,['#8ba6a6','#94a9a3','#86a0a6'][r.integers(3)],11,13,5,7)
        if r.random()<.5: q=x+w*r.uniform(.2,.6); box(q,t-13,q+15,t,'#a6b6b4'); el(q+7.5,t-13,8,2.6,'#c9d2cb')
        x+=w*r.uniform(.78,1.06)
    for x in np.arange(-10,LEN,1): pass
    # the cathedral: brick, a round window, and two square towers with pointed caps
    s=1950; BR='#c08068'; box(s-86,770,s+86,G,BR); poly([(s-34,772),(s,738),(s+34,772)],BR); box(s-34,768,s+34,G,BR,1.04); el(s,800,14,14,'#e9d3b4'); el(s,800,10,10,'#86706e'); [box(s+q-6,842,s+q+6,G,'#7c5a55') for q in (-20,0,20)]
    for m in (-1,1):
        x=s+m*60; box(x-25,672,x+25,G,BR,1.0 if m<0 else 1.08); box(x+13,672,x+25,G,'#e2a585'); [box(x+q-5,y,x+q+5,y+26,'#7c5a55') for q in (-11,5) for y in (690,742,800)]; [stroke([(x-26,y),(x+26,y)],'#ecd0ae',2.4) for y in (672,728,786)]
        poly([(x-23,672),(x+23,672),(x,586)],'#a9b7b8'); poly([(x+4,672),(x+23,672),(x,586)],'#d9ddd0'); stroke([(x,588),(x,572)],'#93a3a6',1.8); stroke([(x-4,578),(x+4,578)],'#93a3a6',1.6)
    x=0
    while x<LEN: crown(x,r.uniform(880,908),r.uniform(34,70),r.uniform(24,44),('#5f8f78','#7ba67c','#a3bf83','#c6d195'),190); x+=r.uniform(56,150)
else:
    box(0,935,LEN,G,'#8fae7c'); x=-30
    while x<LEN:                                                                                          # tube houses, seen over their neighbours' roofs
        w=r.uniform(46,84); t=r.uniform(742,872); c=['#ecd7a4','#b9d6c8','#e8b9a0','#f0e2c4','#a9c9d2','#d9c9b0','#e3c08a'][r.integers(7)]; box(x,t,x+w,G,c); box(x+w*.84,t,x+w,G,c,1.10); stroke([(x-2,t),(x+w+2,t)],'#fff3d6',3)
        for yy in np.arange(t+10,G,34):
            k=2 if w<62 else 3; ww=w*.80/k
            for i in range(k): a=x+4+i*ww; box(a+3,yy,a+ww-3,yy+19,'#6f8f92' if r.random()<.7 else '#8a6a5c',r.uniform(.9,1.1)); stroke([(a+ww/2,yy),(a+ww/2,yy+19)],'#e9e3cf',1.4)
            stroke([(x+2,yy+24),(x+w*.82,yy+24)],'#8c8f86',1.6)
        z=r.random()
        if z<.42: q=x+w*r.uniform(.15,.5); [stroke([(q+a,t),(q+a,t-9)],'#7f8c8e',1.8) for a in (2,17)]; D.rounded_rectangle((*P(q-1,t-27),*P(q+20,t-9)),5*Q,fill=C('#b9c7c8')); box(q+12,t-25,q+18,t-10,'#e9ece0')      # a steel water tank
        elif z<.66: poly([(x-4,t),(x+w+4,t),(x+w-6,t-20),(x+6,t-20)],'#c97a58',r.uniform(.92,1.08))
        elif z<.84: [crown(x+w*q,t-6,9,8,('#4f8659','#79a863','#a9c56c'),46) for q in (.25,.6)]                    # a garden on the roof
        else: stroke([(x+w*.4,t),(x+w*.4,t-26)],'#7f8c8e',1.5); [stroke([(x+w*.4-7,t-y),(x+w*.4+7,t-y)],'#7f8c8e',1.2) for y in (25,20,15)]
        x+=w*r.uniform(.94,1.04)+(r.uniform(20,60) if r.random()<.18 else 0)
    x=30
    while x<LEN: crown(x,r.uniform(900,930),r.uniform(44,84),r.uniform(30,56),('#3f7550','#5f9457','#8fb762','#c3d07a'),360); x+=r.uniform(150,380)
b=np.asarray(B).astype(np.float32)/255; al=blur(b[...,3],.7); ref=mix(np.broadcast_to(hexc('#b9cfcf'),b[...,:3].shape),b[...,:3],b[...,3]); ref=ref*(.95+.10*fbm(40*Q,40*Q,88))[...,None]
art=paint(ref,{'sg0':[(9,.0,3),(4,.02,3),(2.2,.03,2.6)],'sg1':[(8,.0,3),(4,.02,3),(2.1,.03,2.6)],'sg2':[(7,.0,3),(3.6,.02,3),(2,.03,2.6)]}[WHICH],2,.9,.45)
haze={'sg0':.22+.62*ss(470,860,Y),'sg1':.32+.46*ss(640,930,Y),'sg2':.20+.34*ss(740,980,Y)}[WHICH]; art=mix(art,hexc('#e6ecdd'),haze*(.85+.3*(fbm(420*Q,80*Q,20)-.5))); save(rgba(art,al),WHICH)
