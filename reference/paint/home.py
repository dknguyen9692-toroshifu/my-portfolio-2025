"""The last stretch of the ridge, 16750 to 20250: paddies, home, the flag, and the bare paper past it. python3 home.py [paper]"""
import json,sys
from kit import *
import kit
Q=1.5; r=np.random.default_rng(97); VN,FLAG=18050,19390
old=json.load(open('data/ground4.json'))[:848]; ox=np.arange(848)*20; last=float(old[-1]); X0,X1,Y0=16750,20250,470
def crest_(u):
    c=897+15*np.sin((u-16950)/430+.4)+7*np.sin(u/190)+3*np.sin(u/61); k=ss(16950,17250,u); c=c*k+np.interp(u,ox,old)*(1-k)
    for x,w in ((VN,330),(FLAG,170)): m=1-ss(w-20,w+160,np.abs(u-x)); c=c*(1-m)+(892 if x==VN else 880)*m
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
# the paddies below the path, step under step, holding the sky
f=(D0-40)/43+1.5*(fbm(420*Q,900*Q,931,3)-.5)+.4*(fbm(80*Q,500*Q,935,2)-.5); lv=np.floor(f); t=f-lv; pad=ss(17230,17330,X+40*np.sin(lv*2.1))*(1-ss(19060,19170,X+40*np.sin(lv*1.7)))*ss(-.02,.06,f)*a
wat=ramp(np.clip(t/.72,0,1),[(0,'#8fbccb'),(.35,'#b9d8d8'),(1,'#f1ecd2')]); wat=wat*(1-.05*np.clip(lv,0,5))[...,None]; wat=mix(wat,hexc('#f8f3e2'),.45*ss(.55,.72,fbm(130*Q,5*Q,940))); wat=mix(wat,hexc('#7fae6a'),.35*ss(.5,.7,fbm(200*Q,60*Q,944)))
bund=ramp(np.clip((t-.74)/.26,0,1),[(0,'#d5d884'),(.25,'#8fb35a'),(1,'#33694c')]); field=mix(wat,bund,ss(.71,.76,t)); land=mix(land,field,pad); iswat=(pad>.6)&(t<.68)
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for x in np.arange(X0-20,X1,3): ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,mix(ramp(g,[(0,'#b9b2a6'),(.25,'#968f8a'),(1,'#5c6468')]),ramp(g,[(0,'#e8bd8d'),(.25,'#c98d66'),(1,'#7d6256')]),mor),pa*.86)
land=mix(land,hexc('#2f5a4c'),.32*np.exp(-np.clip(np.abs(X-VN)-230,0,999)/26)*ss(2,16,D0)*np.exp(-np.clip(D0-8,0,999)/38))
B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255,rad=0): D.rounded_rectangle((*P(x0,y0),*P(x1,y1)),rad*Q,fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def lit(x0,y0,x1,y1,top='#ffdf9a',bot='#f3b260',k=.12):
    for i in range(30): t=i/30; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/30)+.6,top if t<.5 else bot,1-k*abs(t-.4))


# --- home: a tiled country house, open to the morning
s=VN; by=gy(s)+7; WALL='#b9d0c4'; WOOD='#7c5546'; TILE='#b8644a'
box(s-226,by-14,s+226,by+3,'#b6a692'); box(s-226,by-14,s+226,by-10,'#dccdb4'); box(s-54,by-6,s+54,by+6,'#c9b9a2'); box(s-62,by+1,s+62,by+10,'#b6a692')
box(s-196,by-124,s+196,by-14,WALL); box(s-196,by-36,s+196,by-14,'#93aea5')
for m in (-1,1):
    x=s+m*122; box(x-39,by-100,x+39,by-44,'#5d8577'); box(x-34,by-95,x+34,by-49,'#3f4f55'); [box(x+q-15.5,by-96,x+q+15.5,by-48,'#6f9a89',1.02 if q<0 else .95) for q in (-52*0-17,17)]; [stroke([(x+q-12,by-z),(x+q+12,by-z)],'#507566',1.6) for q in (-17,17) for z in range(54,95,5)]
box(s-62,by-108,s+62,by-14,WOOD,.8); box(s-24,by-102,s+24,by-14,'#3a3439')                                                    # the middle doors stand open on the cool dark inside
for q in (-43,43): box(s+q-17,by-102,s+q+17,by-15,WOOD,1.12); [stroke([(s+q-12,by-98+z),(s+q+12,by-98+z)],'#5d3f36',1.5) for z in range(0,34,6)]; box(s+q-12,by-58,s+q+12,by-22,WOOD,.96)
box(s-13,by-44,s+13,by-40,'#6a4a40'); [stroke([(s+q,by-40),(s+q,by-16)],'#6a4a40',2) for q in (-10,10)]; box(s-6,by-52,s+1,by-44,'#c9d6cf',1,255,2); el(s+7,by-46,2.6,2.4,'#c9d6cf')
for i,z in enumerate((0,1)):                                                                       # two sweeps of roof tiles
    x0,x1,y0,y1=((s-248,s+248,by-116,by-162),(s-205,s+205,by-168,by-232))[z]; k=24 if z==0 else 40; e=9
    poly([(x0-7,y0-e)]+[(x,y0+3*np.sin((x-x0)/(x1-x0)*np.pi)) for x in np.linspace(x0+14,x1-14,18)]+[(x1+7,y0-e),(x1-k,y1),(x0+k,y1)],TILE,.98 if z else .9)
    rows=7 if z else 5
    for j in range(rows):
        t_=j/rows; yy=y0+(y1-y0)*t_-1; a0,a1=x0+k*t_+7,x1-k*t_-7
        for x in np.arange(a0+(5 if j%2 else 0),a1,10): el(x,yy,5.2,3.6,TILE,r.uniform(.84,1.16)*(1.06 if z else .96))
    stroke([(x0+k-3,y1),(x1-k+3,y1)],'#e0a07c',5 if z else 3); 
for m in (-1,1): poly([(s+m*165,by-230),(s+m*184,by-248),(s+m*178,by-230)],'#c97a5a')
box(s-200,by-168,s+200,by-160,'#8f5a45')
for q in (-212,-140*0-78,78,212): box(s+q-5,by-118,s+q+5,by-14,WOOD,1.18); box(s+q-8,by-18,s+q+8,by-12,'#a5978a')
for x,c,k in ((s-146,'#cf5a45',1),(s-104,'#4d8b8d',.86),(s+104,'#d98a6a',.86),(s+146,'#cf5a45',1)):                               # silk lanterns, unlit: it's morning
    stroke([(x,by-116),(x,by-108)],'#4a3a3c',1.6); el(x,by-97,10*k,11*k,c); [stroke([(x+q*8*k,by-97-9*k*(1-abs(q)*.4)),(x+q*10*k,by-97),(x+q*8*k,by-97+9*k*(1-abs(q)*.4))],c,1.2,.8) for q in (-.6,0,.6)]; box(x-4,by-109,x+4,by-106,'#4a3a3c'); box(x-4,by-88+(k-1)*8,x+4,by-85+(k-1)*8,'#4a3a3c'); stroke([(x,by-86),(x,by-76)],c,2.4,.9)
for x,y,k in ((s-70,by-84,1),(s+70,by-80,1)): poly([(x-15,y+9),(x,y-9),(x+15,y+9)],'#e9d9ae'); [stroke([(x,y-9),(x+q,y+9)],'#c4ae7c',1) for q in (-8,0,8)]; stroke([(x-15,y+9),(x+15,y+9)],'#c4ae7c',1.6)       # cone hats on their pegs
x=s+170; box(x-22,by-34,x+22,by-30,'#8d6b58'); [stroke([(x+q,by-30),(x+q*1.1,by-14)],'#8d6b58',3) for q in (-17,17)]; el(x-6,by-40,7,6,'#e6ebe2'); stroke([(x+1,by-41),(x+7,by-44)],'#e6ebe2',2.4); el(x-6,by-46.5,2,1.8,'#7fa3ae'); el(x+13,by-37,3.4,3,'#e6ebe2')          # tea
for x,w,h,c in ((s-252,17,40,'#9a6a52'),(s-282,13,30,'#8a5d4a')): b=gy(x)+9; poly([(x-w*.6,b),(x-w,b-h*.55),(x-w*.62,b-h*.93),(x+w*.62,b-h*.93),(x+w,b-h*.55),(x+w*.6,b)],c); box(x-w*.72,b-h,x+w*.72,b-h*.90,c,1.15); stroke([(x-w*.9,b-h*.62),(x+w*.9,b-h*.62)],'#6d4a3c',1.6)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba); full=mix(full,full*(.92+.18*fbm(30*Q,30*Q,88)[...,None]),ba); full=mix(full,hexc('#33434e'),.36*np.exp(-np.clip(Y-(gy(VN)+7-116),0,999)/20)*((np.abs(X-VN)<194)&(Y>gy(VN)+7-116))*ba); full=mix(full,hexc('#fff0c8'),.13*ss(VN-120,VN+230,X)*ba)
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
bamboo(17100,330,13,1,95); bamboo(17245,230,8,2,70); palm(17770,300,3,-26); palm(17812,235,4,16); banana(17755,150,5); palm(18318,320,6,24); banana(18345,165,7); banana(18392,115,8); bamboo(18640,300,12,9,90); bamboo(18760,210,7,10,60)
for x0,w,h in ((VN+226,54,120),):                                                                    # bougainvillea climbing the corner post
    for _ in range(620): t_=r.random()**.7; x=x0+r.normal(0,w*(.16+.34*t_)); y=gy(x0)+4-h*t_+r.normal(0,8); z=r.uniform(1.6,3.8); dr.ellipse((*P(x-z,y-z*.8),*P(x+z,y+z*.8)),fill=C(['#4f8652','#6fa056','#c9527e','#dd7496','#ee9fb0','#c9527e'][r.integers(6)],r.uniform(.9,1.1)))
for _ in range(3300):                                                                                    # rice, set out in rows
    x=r.uniform(17240,19150); y=r.uniform(gy(x)+44,1076); xi,yi=int((x-X0)*Q),int((y-Y0)*Q)
    if not iswat[yi,xi] or t[yi,xi]<.10: continue
    g0=(y-gy(x))/200; h=6+13*g0; k=r.uniform(.85,1.12); dr.line([P(x-3*g0,y+1.5),P(x+3*g0,y+1.5)],fill=C('#6f9f8e',1,150),width=1)
    for q in (-.34,-.1,.12,.36): dr.line([P(x,y),P(x+q*h,y-h*r.uniform(.8,1.1))],fill=C(['#5d9a4d','#86b95a','#b9d36c'][r.integers(3)],k),width=max(1,int((.8+g0)*Q*.9)))
for g0 in np.sort(r.random(38000)**1.2):
    x=r.uniform(16800,X1); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min((x-X0)*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q)); k_=float(ss(16900,17600,np.float64(x)))
    if pad[yi,xi]>.4 and (t[yi,xi]<.80 or r.random()<.35): continue
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    c=art[yi,xi]*r.uniform(.78,1.14); z=r.random(); pd_=pad[yi,xi]>.4
    if z<.42*np.exp(-g0*3.0)+.07: c=c*.45+(hexc('#ecec9c')*k_+hexc('#c3d2bd')*(1-k_))*.55*(1-.36*g0)
    tx,ty=blade(dr,x,y,g0*(.35 if pd_ else 1),c)
    if g0>.05 and drift[yi,xi]>.54 and r.random()<.06: z=1080*(.0010+.0018*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#fff6e0','#f6c9c0','#f2dd8f'][r.integers(3)])*(1-.2*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((np.clip(cc,0,1)*255).astype(int))+(255,))
im.save('../../public/walk/ground5.webp',quality=84,method=6,alpha_quality=92)
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(4200):
    x=r.uniform(16950,X1); y=gy(x)+r.uniform(21,30)
    if abs(x-VN)<76 or np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)<=.1: continue
    blade(td,x,y,.05,hexc(['#8fb75c','#6fa056','#b9cc6c','#dfe08c'][r.integers(4)])*.92,r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft5.webp',quality=82,method=6)
