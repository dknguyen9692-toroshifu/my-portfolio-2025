"""The last stretch of the ridge, 16750 to 20250: a street in Saigon, a park, the flag, and the bare paper past it. python3 home.py [paper]"""
import json,sys
from kit import *
import kit
Q=1.5; r=np.random.default_rng(97); VN,FLAG=18050,19390
old=json.load(open('data/ground4.json'))[:848]; ox=np.arange(848)*20; last=float(old[-1]); X0,X1,Y0=16750,20250,470
def crest_(u):
    c=897+15*np.sin((u-16950)/430+.4)+7*np.sin(u/190)+3*np.sin(u/61); k=ss(16950,17250,u); c=c*k+np.interp(u,ox,old)*(1-k)
    for x,w in ((18160,860),(FLAG,170)): m=1-ss(w-20,w+160,np.abs(u-x)); c=c*(1-m)+(880 if x==FLAG else 892)*m
    return c
if len(sys.argv)>1:                                                                                     # past the flag the paint runs out: bare paper, and a pencil line going on
    X0,X1,Y0=19440,20260,0; X,Y=setup((X1-X0)*Q,1080*Q); u=X[0]/Q+X0; X=X/Q+X0; Y=Y/Q; crest=crest_(u); gy=lambda x:float(np.interp(x,u,crest)); g=fbm(3,3,1,2)-.5; pap=np.broadcast_to(hexc('#f2e9d8'),(*X.shape,3))*(1+.035*g+.03*(fbm(400,400,2)-.5))[...,None]
    im=Image.fromarray((np.clip(pap,0,1)*255).astype(np.uint8)).convert('RGB'); lay=Image.new('L',(kit.W,kit.H)); dr=ImageDraw.Draw(lay)
    def pencil(p,w=1.5,al=150,n=2):
        p=np.array(p,float)
        for _ in range(n):
            j=np.cumsum(r.normal(0,.16,(len(p),2)),0); j-=np.linspace(0,1,len(p))[:,None]*j[-1]; q=[((x-X0+a)*Q,(y+b)*Q) for (x,y),(a,b) in zip(p,j+r.normal(0,.5,2))]
            for a,b in zip(q,q[1:]): dr.line([a,b],fill=int(np.clip(al*r.uniform(.72,1.1),0,255)),width=max(1,int(w*Q*r.uniform(.8,1.15))))
    xs=np.arange(19440,20262,6); R=lambda c,a,sd,y:[(x,y-a*float(v)) for x,v in zip(xs,line(c,sd,5,len(xs)))]
    pencil([(x,gy(x)+12) for x in xs],3.4,225,2); pencil(R(46,190,3,700),1.4,95); pencil(R(38,150,8,790),1.5,115)
    for i in range(4): pencil([(x,gy(x)+46+34*i+7*np.sin(x/(90+13*i)+i)) for x in xs],1.4,95-12*i,1)
    for cx,cy,s_ in ((19880,230,1.),(20130,330,.7)):                                        # clouds in one loose, unclosed line each
        x_=cx-120*s_; 
        for w_,h_ in ((62,26),(84,46),(70,30)): t=np.linspace(np.pi*1.02,-.12,26); pencil([(x_+w_*s_*(.5+.5*np.cos(a)),cy-h_*s_*np.sin(a)) for a in t],1.4,100); x_+=w_*s_*.86
        pencil([(cx+q,cy+9+3*np.sin(q/30)) for q in np.linspace(-70*s_,96*s_,24)],1.2,62,1)
    t=np.linspace(.5,7.3,70); pencil([(20030+(38+1.1*a)*np.cos(a),470+(38+1.1*a)*np.sin(a)) for a in t],1.4,105,1)
    for x in xs[::3]:
        if r.random()<.6: b=gy(x)+r.uniform(12,30); pencil([(x,b),(x+2,b-9),(x+6,b-17)],1.2,90,1)
    a=np.asarray(lay.filter(ImageFilter.GaussianBlur(.6))).astype(np.float32)/255*(.70+.6*(fbm(4,4,9,2))); c=mix(np.asarray(im).astype(np.float32)/255,hexc('#4b4763'),np.clip(a,0,1))
    t=(X-19478)/300+.75*(fbm(150*Q,15*Q,31,4)-.5)+.25*(fbm(40*Q,5*Q,33,2)-.5); al=ss(.30,.52,t)*ss(19440,19500,X); rim=ss(.22,.36,t)*(1-ss(.40,.60,t)); c=mix(c,hexc('#e8dcc4'),.5*rim); rgba(c,al).save('../../public/walk/paper.webp',quality=86,method=6,alpha_quality=90); sys.exit()
X,Y=setup((X1-X0)*Q,(1080-Y0)*Q); u=np.arange(kit.W)/Q+X0; X=X/Q+X0; Y=Y/Q+Y0; P=lambda x,y:((x-X0)*Q,(y-Y0)*Q)
crest=crest_(u); gy=lambda x:float(np.interp(x,u,crest)); json.dump(old+[round(gy(x),1) for x in range(16960,X1+1,20)],open('../../src/walk/data/ground.json','w'))
g=np.clip((Y-crest[None])/200,0,1); a=np.clip((Y-crest[None])*Q+.5,0,1).astype(np.float32); n=fbm(330*Q,120*Q,920); D0=Y-crest[None]
wetg=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#9aab8a'),(.10,'#6f8d6b'),(.35,'#4c6f5c'),(.7,'#355654'),(1,'#284347')]); sun=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#cfd580'),(.10,'#a0c063'),(.35,'#6aa056'),(.7,'#3f7a52'),(1,'#2a5a4c')]); mor=ss(16900,17600,X+90*(n-.5)); land=mix(wetg,sun,mor)
# the street below the path: pavement, kerb, two lanes, and the near kerb. It comes in out of the grass and goes back into it
edge=150*(fbm(110*Q,60*Q,931,4)-.5); bend=.0075*np.clip(D0-30,0,200)**2; town=ss(17205,17235,X+edge+bend)*(1-ss(19065,19095,X+edge-bend))*a       # its ends swing round toward us
pav=mix(np.broadcast_to(hexc('#d9c7a8'),land.shape),hexc('#c3b096'),ss(.45,.6,fbm(80*Q,10*Q,933))); joint=((np.abs(((X+(D0*.5))%46)-23)>22.1)|(np.abs((D0%13)-6.5)>6.05)).astype(np.float32); pav=mix(pav,hexc('#a8967f'),joint*.55)
tar=mix(ramp(np.clip((D0-46)/130,0,1),[(0,'#8b8f96'),(.5,'#7c828b'),(1,'#6d747f')]),hexc('#a9a8a2'),.38*ss(.5,.72,fbm(260*Q,12*Q,935)))
tar=mix(tar,hexc('#eee6cf'),.8*((np.abs(D0-107)<1.9)&((X%74)<44))); road=mix(pav,tar,ss(45,46.5,D0)*(1-ss(171,172.5,D0)))
for y0,c in ((38,'#ece0c6'),(43.5,'#8f8a86'),(171,'#ece0c6')): road=mix(road,hexc(c),ss(y0-.8,y0,D0)*(1-ss(y0+(5 if c[1]=='e' else 2.6),y0+(5.8 if c[1]=='e' else 3.4),D0)))
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for x in np.arange(X0-20,X1,3): ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,mix(ramp(g,[(0,'#b9b2a6'),(.25,'#968f8a'),(1,'#5c6468')]),ramp(g,[(0,'#e8bd8d'),(.25,'#c98d66'),(1,'#7d6256')]),mor),pa*.86)
land=mix(land,road,town); land=mix(land,hexc('#57636e'),.34*town*np.exp(-np.clip(D0,0,99)/13))          # the houses' shade along the foot of the wall
B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255,rad=0): D.rounded_rectangle((*P(x0,y0),*P(x1,y1)),rad*Q,fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def lit(x0,y0,x1,y1,top='#ffdf9a',bot='#f3b260',k=.12):
    for i in range(30): t=i/30; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/30)+.6,top if t<.5 else bot,1-k*abs(t-.4))


F7=892+7
def flowers(x,y,w,n,cols,z0=1.8,z1=3.6,h=7):
    for _ in range(n): z=r.uniform(z0,z1); xx,yy=x+r.normal(0,w),y+r.normal(0,h); el(xx,yy,z,z*.8,cols[r.integers(len(cols))],r.uniform(.9,1.1))
PLANT=['#4f8652','#6fa056','#93b862','#3f7350']; BLOOM=PLANT+['#d6577f','#ee9fb0']
def shop(x,w,n,c,trim,awn,shut,roof='flat',seed=0):
    """A tube house: narrow, n floors over an open shop, balconies with plants, an awning"""
    q=np.random.default_rng(seed); by=F7; fh=68; g0=82; top=by-g0-fh*n
    box(x,top,x+w,by,c); box(x+w-9,top,x+w,by,c,1.09); box(x,top,x+5,by,c,.90)
    for i in range(n):
        y1=by-g0-fh*i; y0=y1-fh; box(x-2,y1-5,x+w+2,y1+1,trim)
        k=2 if w<110 else 3; ww=(w-18)/k
        for j in range(k):
            a=x+9+j*ww; box(a+4,y0+13,a+ww-4,y1-6,'#fff5e0'); box(a+7,y0+16,a+ww-7,y1-6,'#54707a',q.uniform(.9,1.1))
            if (i+j)%3!=1: box(a+7,y0+16,a+ww/2-1,y1-6,shut); box(a+ww/2+1,y0+16,a+ww-7,y1-6,shut,.92); [stroke([(a+9,z),(a+ww-9,z)],shut,1.1,.78) for z in np.arange(y0+20,y1-8,5)]
            else: stroke([(a+ww/2,y0+16),(a+ww/2,y1-6)],'#fff5e0',2)
        box(x-5,y1-3,x+w+5,y1+2,trim,1.04); stroke([(x-4,y1-23),(x+w+4,y1-23)],'#59666a',2.2); [stroke([(z,y1-23),(z,y1-3)],'#59666a',1.3) for z in np.arange(x-3,x+w+5,6.5)]
        for z in q.uniform(x+8,x+w-8,2+q.integers(3)): box(z-5,y1-9,z+5,y1-3,'#b8694c'); flowers(z,y1-15,5,20,BLOOM if q.random()<.5 else PLANT,1.6,3.4,5)
        if q.random()<.45: z=x+w-25; box(z,y0+16,z+19,y0+29,'#e9ebe4'); el(z+7,y0+22.5,4.6,4.6,'#9fb0b2')                    # an air conditioner
    if roof=='tile': poly([(x-8,top+3),(x+w+8,top+3),(x+w-9,top-26),(x+9,top-26)],'#c06a4c'); [stroke([(x-6+16*t,top-28*t),(x+w+6-16*t,top-28*t)],'#a4553e',1.4) for t in (.2,.45,.7)]
    else:
        box(x-3,top-9,x+w+3,top,trim)
        if roof=='tank': z=x+w*.55; [stroke([(z+t,top-9),(z+t,top-20)],'#7f8c8e',2) for t in (3,27)]; box(z-2,top-42,z+32,top-20,'#c3cfcf',1,255,8); box(z+22,top-40,z+29,top-22,'#f0f1e4')
        else: flowers(x+w*.45,top-15,w*.24,150,BLOOM,1.8,4,6)
    box(x+7,by-70,x+w-7,by-4,'#4c4a50'); [box(x+10,by-68+z,x+w-10,by-64+z,'#73706f',.9+.3*q.random()) for z in (0,5,10)]                       # the shop, open to the street
    for yy in (-44,-25): box(x+12,by+yy,x+w-12,by+yy+2,'#9c7a5c'); [box(z,by+yy-q.uniform(7,13),z+5.5,by+yy,['#d9694c','#e6b45c','#6f9a89','#e9dcc0','#7d93b0'][q.integers(5)]) for z in np.arange(x+14,x+w-18,8)]
    m=int(w/11)
    for i in range(m): a0,a1=x-7+(w+14)*i/m,x-7+(w+14)*(i+1)/m; poly([(a0+3,by-80),(a1+3 if i<m-1 else a1-3,by-80),(a1,by-60),(a0,by-60)],awn if i%2 else '#fbf0dc'); D.pieslice((*P(a0,by-65),*P(a1,by-55)),0,180,fill=C(awn if i%2 else '#fbf0dc',.95))
def umbrella(x,y,w,c1,c2,h=104):
    stroke([(x,y),(x,y-h)],'#8d8078',2.6); k=8
    for i in range(k): t0,t1=np.pi*(1-i/k),np.pi*(1-(i+1)/k); poly([(x,y-h-w*.30),(x+w*np.cos(t0)*.55,y-h-w*.22*abs(np.sin(t0))),(x+w*np.cos(t0),y-h+w*.12),(x+w*np.cos(t1),y-h+w*.12),(x+w*np.cos(t1)*.55,y-h-w*.22*abs(np.sin(t1)))],c1 if i%2 else c2,1.0+.04*(i-4)); 
    stroke([(x,y-h-w*.30),(x,y-h-w*.36)],'#8d8078',2.4)
def stool(x,y,c): poly([(x-8,y-15),(x+8,y-15),(x+10,y),(x+6,y),(x+4,y-10),(x-4,y-10),(x-6,y),(x-10,y)],c,.92); box(x-9,y-18,x+9,y-14,c,1.08,255,1.5)
def table(x,y): stroke([(x-15,y-22),(x-17,y)],'#8f9aa0',2.2); stroke([(x+15,y-22),(x+17,y)],'#8f9aa0',2.2); box(x-22,y-26,x+22,y-22,'#cfd8d8',1,255,1); el(x-8,y-28.5,6,3,'#fbf6e8'); el(x+8,y-28.5,6,3,'#fbf6e8'); el(x-8,y-30,4.8,1.6,'#d99a58'); box(x-1.5,y-36,x+1.5,y-26,'#c9553f')
def pho(x,y):
    """The noodle cart: a glass case, the big pot, bowls stacked up"""
    box(x-46,y-44,x+34,y-8,'#6f9a89'); box(x-46,y-44,x+34,y-39,'#e9dcc0'); [box(x-42+k*25,y-35,x-22+k*25,y-13,'#5d8577') for k in (0,1,2)]; [el(x+q,y-6,7.5,7.5,'#3f4148') or el(x+q,y-6,3,3,'#b9b5ac') for q in (-32,20)]
    box(x-44,y-74,x-4,y-44,'#dfeeea',1,215); [stroke([(x+a,y-74),(x+a,y-44)],'#8f9aa0',1.8) for a in (-44,-4)]; stroke([(x-44,y-74),(x-4,y-74)],'#8f9aa0',3); stroke([(x-42,y-58),(x-6,y-58)],'#8f9aa0',1.4); [el(x+a,y-62,4.6,3,c) for a,c in ((-37,'#c9705a'),(-27,'#e3b08c'),(-17,'#c9705a'),(-9,'#8fb75c'))]; flowers(x-24,y-48,9,40,['#6fa056','#93b862','#f3ecd2'],1.4,2.8,1.6)
    box(x+2,y-66,x+32,y-44,'#b9c3c6',1,255,3); box(x+24,y-65,x+31,y-45,'#eef1e8'); el(x+17,y-66,15,3.6,'#8f9aa0'); [box(x+36,y-46-5*k,x+50,y-43-5*k,'#fbf6e8',1-.06*(k%2)) for k in range(4)]; stroke([(x+34,y-42),(x+52,y-42)],'#8a6a50',3)
def banhmi(x,y):
    box(x-36,y-46,x+36,y-9,'#e2a84e'); box(x-36,y-46,x+36,y-41,'#fbf0dc'); [el(x+q,y-7,7.5,7.5,'#3f4148') or el(x+q,y-7,3,3,'#b9b5ac') for q in (-25,25)]; box(x-34,y-80,x+34,y-46,'#e3efea',1,215)
    for j in range(3):
        for i in range(5): el(x-26+13*i+(j%2)*4,y-51-8.5*j,8,3.8,'#d18f4a',r.uniform(.94,1.12)); stroke([(x-31+13*i+(j%2)*4,y-52-8.5*j),(x-22+13*i+(j%2)*4,y-53-8.5*j)],'#f3cf8e',1.3)
    [stroke([(x+a,y-80),(x+a,y-46)],'#8f9aa0',1.8) for a in (-34,0,34)]; box(x-40,y-86,x+40,y-79,'#c9553f')
def fruit(x,y):
    for k,(a,c) in enumerate(((-34,'#e0903f'),(-12,'#8fb75c'),(10,'#d9563f'),(32,'#e9c14f'))): poly([(x+a-12,y-20),(x+a+12,y-20),(x+a+9,y),(x+a-9,y)],'#b98a5a',.95); [stroke([(x+a-11,y-20+z),(x+a+11,y-20+z)],'#94693f',1.2) for z in (5,11)]; [el(x+a+q,y-22-z,4.4,4.2,c,r.uniform(.9,1.12)) for q,z in ((-8,0),(0,0),(8,0),(-4,6),(4,6),(0,11))]
# the houses, and the market in the middle with its clock
shop(17318,112,3,'#ecca7f','#fbf0dc','#c9553f','#5f8f83','tank',1); shop(17432,88,2,'#a9d0c0','#fdf6e6','#e2a84e','#8a5d4a','tile',2); shop(17522,104,4,'#e9b49c','#fbf0dc','#4d8b8d','#6f8fa3','garden',3)
shop(18432,104,3,'#a8c8d4','#fdf6e6','#c9553f','#7c5546','garden',4); shop(18538,86,2,'#f0dcae','#fdf6e6','#6f9a58','#5f8f83','tile',5); shop(18626,112,4,'#b9d2a8','#fbf0dc','#e2a84e','#8a5d4a','tank',6); shop(18740,92,2,'#e6a88c','#fdf6e6','#4d8b8d','#6b8792','garden',7)
s=VN; by=F7; W0='#eed29a'; T0='#fbf0d6'; TILE='#b8644a'
box(s-296,by-112,s+296,by-2,W0,.97)
for m in (-1,1):                                                                                      # its long low halls
    for i in range(4): x=s+m*(104+52*i); box(x-20,by-80,x+20,by-2,T0); box(x-16,by-76,x+16,by-2,'#5c5552'); D.pieslice((*P(x-16,by-90),*P(x+16,by-62)),180,360,fill=C('#5c5552')); [box(x-15+q,by-24-z,x-6+q,by-2,c) for q,z,c in ((0,r.uniform(4,16),'#d9694c'),(10,r.uniform(4,16),'#6f9a89'),(20,r.uniform(4,16),'#e6b45c'))]; box(x-16,by-62,x+16,by-55,['#c9553f','#4d8b8d'][i%2],1.05)
    x0,x1=sorted((s+m*58,s+m*312)); poly([(x0,by-110),(x1,by-110),(x1-(22 if m>0 else 0),by-156),(x0+(22 if m<0 else 0),by-156)],TILE)
    for j in range(5):
        for x in np.arange(x0+(24*j/5 if m<0 else 0)+4,x1-(24*j/5 if m>0 else 0)-3,10): el(x,by-112-9.2*j,5.2,3.4,TILE,r.uniform(.84,1.16))
    stroke([(x0+(22 if m<0 else 0),by-156),(x1-(22 if m>0 else 0),by-156)],'#e0a07c',3.4); box(x0,by-113,x1,by-106,T0)
box(s-66,by-190,s+66,by-2,W0); box(s+50,by-190,s+66,by-2,W0,1.07); box(s-72,by-196,s+72,by-187,T0); box(s-70,by-116,s+70,by-109,T0)
box(s-25,by-88,s+25,by-2,'#54504f'); D.pieslice((*P(s-25,by-108),*P(s+25,by-68)),180,360,fill=C('#54504f')); [box(s+m*47-11,by-76,s+m*47+11,by-2,'#54504f') or D.pieslice((*P(s+m*47-11,by-86),*P(s+m*47+11,by-66)),180,360,fill=C('#54504f')) for m in (-1,1)]
for z,c in ((-20,'#d9694c'),(-9,'#e6b45c'),(4,'#6f9a89'),(13,'#d9694c')): box(s+z,by-30,s+z+8,by-12,c,.8)
[box(s+q-9,by-176,s+q+9,by-128,'#8f8a7a') or [stroke([(s+q-9,z),(s+q+9,z)],T0,2) for z in range(int(by-170),int(by-128),7)] for q in (-44,-15,15,44)]
box(s-38,by-256,s+38,by-194,W0); box(s+27,by-256,s+38,by-194,W0,1.07); box(s-43,by-262,s+43,by-254,T0); el(s,by-225,21,21,T0); el(s,by-225,17.5,17.5,'#5f6f78'); el(s,by-225,15.5,15.5,'#fffaf0'); stroke([(s,by-225),(s,by-237)],'#4a4152',2); stroke([(s,by-225),(s+8,by-221)],'#4a4152',2.2)
poly([(s-46,by-260),(s+46,by-260),(s+20,by-282),(s-20,by-282)],TILE); stroke([(s-20,by-282),(s+20,by-282)],'#e0a07c',3); stroke([(s,by-282),(s,by-296)],'#8d8078',2)
# street lamps, off: it's morning
for x in (17280,17700,18398,18868): b=gy(x)+9; stroke([(x,b),(x,b-176),(x+7,b-188),(x+26,b-190)],'#5f7074',3.4); poly([(x+20,b-192),(x+40,b-189),(x+38,b-185),(x+20,b-187)],'#dfe5dc')
# the stalls on the pavement
b=F7+4
umbrella(17604,b,56,'#d9563f','#fbf0dc',112); pho(17592,b); table(17680,b+4); [stool(x,b+5,c) for x,c in ((17652,'#d9563f'),(17709,'#4f86b5'))]
table(17748,b+4); stool(17776,b+5,'#d9563f'); stool(17720,b+6,'#d9563f') if False else None
umbrella(18376,b,46,'#e9b84f','#fbf0dc',110); banhmi(18374,b)
umbrella(18592,b,50,'#4d8b8d','#fbf0dc',108); table(18592,b+4); [stool(x,b+5,c) for x,c in ((18562,'#4f86b5'),(18622,'#d9563f'))]
fruit(18776,b+3)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba); full=mix(full,full*(.92+.18*fbm(30*Q,30*Q,88)[...,None]),ba); full=mix(full,hexc('#fff0c8'),.13*(.4+.6*ss(17300,18900,X))*ba)
al=np.maximum(a,ba); ref=mix(np.broadcast_to(hexc('#9fb98a'),full.shape),full,al); rough_=paint(ref,[(16,.0,5),(8,.02,4),(4.5,.04,3.4),(2.8,.05,2.8)],2,where=blur(al,3)); fine=paint(ref,[(6,.0,2.4),(3,.03,2.4),(1.9,.03,2.2)],3,.7,.5,where=blur(ba,6)); art=mix(rough_,fine,blur(ba,1.2))
im=rgba(art,al*ss(16785,16925,X+26*(noise(9,40,3)-.5)*(Y>last+20))); dr=ImageDraw.Draw(im); drift=fbm(300*Q,60*Q,410,3)
def blade(dr,x,y,g0,c,h=None):
    h=h or 1080*(.006+.034*g0**1.2)*r.uniform(.5,1.3); lean=h*(.28+r.normal(0,.22)); A,b=P(x,y); dr.line([(A,b),(A+lean*.35*Q,b-h*.6*Q),(A+lean*Q,b-h*Q)],fill=tuple((np.clip(c,0,1)*255).astype(int))+(255,),width=max(1,int(1+2.6*g0*r.uniform(.5,1.3))),joint='curve'); return A+lean*Q,b-h*Q

def leaf(x,y,an,l,w,c): dx,dy=np.cos(an)*l,-np.sin(an)*l; nx,ny=-dy/l*w,dx/l*w; dr.polygon([P(x,y),P(x+dx*.4+nx,y+dy*.4+ny),P(x+dx,y+dy),P(x+dx*.4-nx,y+dy*.4-ny)],fill=c)
def bamboo(cx,h,n,seed,wd=80):
    """A stand of bamboo: jointed canes bowing outward, and leaves in hanging sprays"""
    q=np.random.default_rng(seed); G=['#3f7350','#5b8f50','#7dab57','#a9c667','#d3d982']
    for i in range(n):
        o=q.uniform(-1,1); x0=cx+o*wd*.35; b=gy(x0)+9; hh=h*q.uniform(.72,1.05); bow=o*wd*.9+q.normal(0,12); t=np.linspace(0,1,15); xs=x0+bow*t**2.1; ys=b-hh*(t-.10*t**3*abs(o)); k=q.uniform(.86,1.14); c='#88a95a' if i%3 else '#b3b765'
        dr.line([P(a,e) for a,e in zip(xs,ys)],fill=C(c,k*.80),width=int(6.6*Q)); dr.line([P(a+1.1,e) for a,e in zip(xs,ys)],fill=C(c,k*1.12),width=int(2.6*Q)); [dr.line([P(a-3.6,e),P(a+3.6,e)],fill=C('#e3dfa4',k*.95),width=2) for a,e in zip(xs[1:-2],ys[1:-2])]
        for a,e,tt in zip(xs[5:],ys[5:],t[5:]):
            for _ in range(int(5+12*tt)):
                sx,sy=a+q.normal(0,wd*.30*(.5+tt)),e+q.normal(0,13); d=q.integers(5); 
                for _ in range(3): leaf(sx,sy,q.uniform(-1.25,-.15) if q.random()<.5 else q.uniform(-3.0,-1.9),q.uniform(10,20),q.uniform(1.3,2.4),C(G[min(4,max(0,int(d*.6+tt*2+q.uniform(-.6,.6))))],q.uniform(.9,1.1)))
def palm(cx,h,seed,lean=0):
    """A slim areca palm"""
    q=np.random.default_rng(seed); b=gy(cx)+9; t=np.linspace(0,1,12); xs=cx+lean*t**1.6; ys=b-h*t; dr.line([P(a,e) for a,e in zip(xs,ys)],fill=C('#a79a84'),width=int(6*Q)); dr.line([P(a+1.4,e) for a,e in zip(xs,ys)],fill=C('#d8cbad'),width=int(2*Q)); [dr.line([P(xs[0]+lean*z**1.6-3,b-h*z),P(xs[0]+lean*z**1.6+3,b-h*z)],fill=C('#877a68'),width=1) for z in np.linspace(.04,.85,22)]; dr.line([P(xs[-3],ys[-3]),P(xs[-1],ys[-1])],fill=C('#7dab57'),width=int(7*Q)); X_,Y_=xs[-1],ys[-1]
    for an in (2.95,.15,2.5,.62,2.05,1.1,1.6):
        an+=q.normal(0,.08); L=h*.34*q.uniform(.9,1.1); s_=np.linspace(0,1,16); fx=X_+np.cos(an)*L*s_; fy=Y_-np.sin(an)*L*s_*1.0+L*.62*s_**2.2; k=q.uniform(.88,1.1); dr.line([P(a,e) for a,e in zip(fx,fy)],fill=C('#7da357',k),width=int(2.2*Q))
        for a,e,z in zip(fx[2:],fy[2:],s_[2:]): ll=L*.30*(1-.55*z); [leaf(a,e,sg,ll*q.uniform(.8,1.1),1.8,C(co,k*q.uniform(.9,1.1))) for sg,co in ((-1.05,'#8fb75c'),(-2.05,'#4b8052'))]
def banana(cx,h,seed):
    q=np.random.default_rng(seed); b=gy(cx)+9; dr.line([P(cx,b),P(cx+3,b-h*.5)],fill=C('#8fa565'),width=int(10*Q)); dr.line([P(cx+3,b),P(cx+5,b-h*.5)],fill=C('#c3cf8a'),width=int(3*Q))
    for an in (2.8,.35,2.3,.85,1.95,1.25,1.6):
        an+=q.normal(0,.08); L=h*.62*q.uniform(.85,1.1); s_=np.linspace(0,1,18); fx=cx+3+np.cos(an)*L*s_; fy=b-h*.48-np.sin(an)*L*s_+L*.50*s_**2.4; w=h*.085*np.sin(np.pi*np.clip(s_*.93+.05,0,1))**.7; dx,dy=np.gradient(fx),np.gradient(fy); m=np.hypot(dx,dy); nx,ny=-dy/m,dx/m; k=q.uniform(.9,1.1)
        up=[P(a+i*w_,e+j*w_) for a,e,i,j,w_ in zip(fx,fy,nx,ny,w)]; dn=[P(a-i*w_,e-j*w_) for a,e,i,j,w_ in zip(fx,fy,nx,ny,w)]; mid=[P(a,e) for a,e in zip(fx,fy)]; dr.polygon(up+mid[::-1],fill=C('#5f9a55',k)); dr.polygon(dn+mid[::-1],fill=C('#a3c868',k)); dr.line(mid,fill=C('#dfe3a4'),width=int(1.8*Q)); [dr.line([mid[i],up[i]],fill=C('#4b8250',k),width=1) for i in range(2,17)]; [dr.line([mid[i],dn[i]],fill=C('#83ad58',k),width=1) for i in range(2,17)]
def shady(cx,h,w,cols,seed,n=5200):
    """A big street tree: a bare trunk, and a wide crown of small dabs"""
    q=np.random.default_rng(seed); b=gy(cx)+9
    for i in range(5): dr.line([P(cx+q.uniform(-3,3),b),P(cx+q.uniform(-4,4),b-h*.46),P(cx+(i-2)*w*.34,b-h*.70)],fill=C('#8a7566' if i else '#6d5a50'),width=int((11-1.6*i)*Q),joint='curve')
    bl=[(cx+q.uniform(-1,1)*w*.72,b-h*.80+q.normal(0,h*.075),q.uniform(.24,.40)*w) for _ in range(16)]
    for lay,(c,sh,m) in enumerate(zip(cols,(0,.12,.24,.36,.44),(1.,1.,.7,.5,.2))):
        for _ in range(int(n*m)): x,y,rr=bl[q.integers(16)]; an,rad=q.uniform(0,6.28),rr*np.sqrt(q.random())*(1-.55*sh); z=q.uniform(1.4,3.4)*(1-.3*sh); px,py=x+rr*sh*.55+np.cos(an)*rad,y-rr*sh*.75+np.sin(an)*rad*.72; dr.ellipse((*P(px-z,py-z*.7),*P(px+z,py+z*.7)),fill=C(c,q.uniform(.90,1.10)))
FLAME=('#4c7f4e','#79a557','#c9513c','#e36a45','#f3a065'); TAMA=('#3f7550','#5f9457','#86b25e','#b2cc6e','#dfe08c')
bamboo(17075,310,12,1,90); shady(17225,300,112,TAMA,2); palm(17812,215,4,-10) ; palm(18300,226,6,12); shady(18922,310,120,FLAME,8); shady(19085,230,92,TAMA,9); banana(19185,120,7)
import PIL.ImageFont as IF
def sign(x,y,t,sz,bg,fg):
    """Plain words over a stall; no real names"""
    f=IF.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',int(sz*Q)); w=dr.textlength(t,font=f)/Q; dr.rounded_rectangle((*P(x-w/2-7,y-sz*.82),*P(x+w/2+7,y+sz*.72)),3*Q,fill=C(bg)); dr.text(P(x,y),t,font=f,fill=C(fg),anchor='mm')
sign(17604,870,'PHỞ',15,'#c9553f','#fbf0dc'); sign(18374,874,'BÁNH MÌ',12,'#c9553f','#fbf0dc'); sign(18588,824,'CÀ PHÊ',14,'#4d6f58','#fbf0dc'); sign(17476,824,'TẠP HÓA',12,'#fbf0dc','#8a4a38')
for g0 in np.sort(r.random(38000)**1.2):
    x=r.uniform(16800,X1); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min((x-X0)*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q)); k_=float(ss(16900,17600,np.float64(x)))
    if town[yi,xi]>.6 or (town[up,xi]>.6 and r.random()<.75): continue
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    c=art[yi,xi]*r.uniform(.78,1.14); z=r.random()
    if z<.42*np.exp(-g0*3.0)+.07: c=c*.45+(hexc('#ecec9c')*k_+hexc('#c3d2bd')*(1-k_))*.55*(1-.36*g0)
    tx,ty=blade(dr,x,y,g0,c)
    if g0>.05 and drift[yi,xi]>.54 and r.random()<.06: z=1080*(.0010+.0018*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#fff6e0','#f6c9c0','#f2dd8f'][r.integers(3)])*(1-.2*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((np.clip(cc,0,1)*255).astype(int))+(255,))
im.save('../../public/walk/ground5.webp',quality=84,method=6,alpha_quality=92)
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(4200):
    x=r.uniform(16950,X1); y=gy(x)+r.uniform(21,30)
    if 17200<x<19100 or np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)<=.1: continue
    blade(td,x,y,.05,hexc(['#8fb75c','#6fa056','#b9cc6c','#dfe08c'][r.integers(4)])*.92,r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft5.webp',quality=82,method=6)
