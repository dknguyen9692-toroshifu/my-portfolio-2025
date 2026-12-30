"""The ridge he walks: 4400 units of grass and path, the studio (Microsoft AI) and the family's cottage. Also where the ground is. python3 near.py"""
import json
from kit import *
import kit
Q=1.5; LEN=4400; Y0=470; HERO=1250; STUDIO=2170; HOME=3190; SUNX=1500
X,Y=setup(LEN*Q,(1080-Y0)*Q); u=np.arange(kit.W)/Q; X=X/Q; Y=Y/Q+Y0; r=np.random.default_rng(9)
P=lambda x,y:(x*Q,(y-Y0)*Q)
# the ground: rising to him as in the opening, then rolling gently, and level where the buildings stand
crest=894+60*np.clip((HERO-u)/900,0,1.5)**1.3+15*np.sin((u-HERO)/330)+9*np.sin(u/171+1)+5*(line(260*Q,5)-.5)-6*ss(3500,4200,u)
for x,w in ((STUDIO+30,300),(HOME,330)):
    k=ss(w+150,w-20,np.abs(u-x)) if False else 1-ss(w-20,w+150,np.abs(u-x)); crest=crest*(1-k)+np.interp(x,u,crest)*k
json.dump([round(float(v),1) for v in crest[::int(20*Q)]],open('data/ground.json','w'))
gy=lambda x:float(np.interp(x,u,crest))
g=np.clip((Y-crest[None])/215,0,1); a=np.clip((Y-crest[None])*Q+.5,0,1).astype(np.float32); sunny=np.clip(1.25-np.abs(X-SUNX)/1500,.22,1)
n=fbm(330*Q,120*Q,320); land=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#7d8a5c'),(.10,'#5c7355'),(.35,'#3a574a'),(.7,'#263d42'),(1,'#1d2b3b')])
land=mix(land,hexc('#e6b568'),np.exp(-g*20)*.75*sunny); land=mix(land,hexc('#c9a05c'),ss(.60,.78,fbm(230*Q,60*Q,340))*np.exp(-g*4)*.5*sunny)
# the path: up from the lower left to him, then along the top of the ridge to both doors and on
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for tt in np.linspace(0,1.25,1500):
    x=HERO-26-300*tt**1.2+120*np.sin(tt*3.4)*tt; y=gy(HERO)+13+tt*200; rx=17+62*tt**1.25*(1+.12*np.sin(tt*31)); ry=rx*.30; pd.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=255)
for x in np.arange(HERO-30,LEN,3): 
    ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,ramp(g,[(0,'#dcb581'),(.25,'#b0907a'),(1,'#5c5a70')]),pa*.82)
# lamplight spilling out of the doors
for x,sx in ((STUDIO,120),(HOME,95),(STUDIO-118,80)): land=mix(land,hexc('#f3b765'),.62*np.exp(-((X-x)/sx)**2-((Y-gy(x)-14)/26)**2))
bw,bh=kit.W,kit.H; B=Image.new('RGBA',(bw,bh),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255): D.rectangle((*P(x0,y0),*P(x1,y1)),fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def planks(x0,y0f,x1,y1,c,step,vert=True):
    for x in np.arange(x0,x1,step):
        k=r.uniform(.88,1.12); poly([(x,y0f(x)),(min(x+step,x1),y0f(min(x+step,x1))),(min(x+step,x1),y1),(x,y1)],c,k); stroke([(x,y0f(x)),(x,y1)],c,1,.68)
def window(x0,y0,x1,y1,nx,ny,frame='#3b3a4c'):
    box(x0-5,y0-5,x1+5,y1+5,frame)
    for i in range(24): t=i/24; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/24)+.5,'#ffd98a' if t<.55 else '#f3b260',1-.10*abs(t-.4))
    return lambda:([stroke([(x0+(x1-x0)*i/nx,y0),(x0+(x1-x0)*i/nx,y1)],frame,3) for i in range(1,nx)],[stroke([(x0,y0+(y1-y0)*i/ny),(x1,y0+(y1-y0)*i/ny)],frame,3) for i in range(1,ny)],box(x0-8,y1+4,x1+8,y1+9,'#6b6a80'))
# --- the studio: timber, one long sloping roof, still being built at its far end
s=STUDIO; by=gy(s)+7; top=lambda x:by-292+(x-(s-215))*.205
box(s-205,by-9,s+235,by+4,'#57566a',.9)                                              # stone footing
planks(s-200,top,s+92,by-6,'#565775',12.2)
for x in np.arange(s-200,s+92,1.6):                                                 # the wall warms toward the lamps
    pass
fin=window(s-176,by-196,s-60,by-52,3,2)                                             # studio window: a desk, a lamp, a screen, sketches on the wall
for x,y,w,h in ((-168,-186,20,16),(-142,-188,15,20),(-120,-184,22,14),(-90,-186,18,18)): box(s+x,by+y,s+x+w,by+y+h,'#fff0c4',1); stroke([(s+x+3,by+y+h*.5),(s+x+w-4,by+y+h*.5)],'#c98f55',1.5)
box(s-176,by-86,s-60,by-80,'#8a5a3c'); box(s-150,by-124,s-108,by-94,'#46506e'); box(s-146,by-120,s-112,by-98,'#a8c3cf'); stroke([(s-129,by-94),(s-129,by-86)],'#46506e',3); stroke([(s-84,by-86),(s-90,by-112),(s-76,by-126)],'#6a4636',2.4); poly([(s-84,by-118),(s-70,by-134),(s-62,by-120),(s-76,by-112)],'#6a4636')
fin()
box(s-32,by-188,s+36,by-2,'#34334a')                                                # the doorway, standing open
for i in range(30): t=i/30; box(s-25,by-181+179*t,s+29,by-181+179*(t+1/30)+.5,'#ffe3a0' if t<.45 else '#f6bd6c',1.0-.14*max(0,t-.4))
poly([(s-25,by-2),(s+29,by-2),(s+20,by-22),(s-16,by-22)],'#c98a55'); box(s-14,by-120,s+18,by-118,'#d99a58'); box(s-14,by-150,s+18,by-148,'#d99a58')
for x,h,c in ((-12,15,'#b8604a'),(-7,19,'#6f86a0'),(-2,13,'#8a9a6a'),(3,18,'#a8545a'),(8,14,'#4f6788'),(-11,11,'#7c6a90'),(0,17,'#b98a4a'),(6,13,'#6f86a0')): box(s+x,by-(120 if x>-11.5 else 120)-h,s+x+4,by-120,c)
poly([(s+29,by-181),(s+62,by-172),(s+62,by+6),(s+29,by-2)],'#7d5a4c'); poly([(s+33,by-172),(s+57,by-165),(s+57,by-94),(s+33,by-94)],'#94705a'); poly([(s+33,by-84),(s+57,by-83),(s+57,by-4),(s+33,by-9)],'#94705a'); D.ellipse((*P(s+51,by-92),*P(s+56,by-87)),fill=C('#f2c879'))
stroke([(s-50,by-206),(s-50,by-190)],'#2f2e42',2); box(s-56,by-190,s-44,by-172,'#2f2e42'); box(s-53.5,by-187,s-46.5,by-175,'#ffe6a6')          # lantern
for x in (96,140,184,228): stroke([(s+x,top(s+x)),(s+x,by-4)],'#a37e63',6.5,r.uniform(.85,1.05))             # the frame still going up
for yk in (.36,.70): stroke([(s+92,by-(by-top(s+92))*yk),(s+232,by-(by-top(s+232))*yk)],'#8f6d59',5)
stroke([(s+98,by-8),(s+138,top(s+138)+10)],'#8f6d59',4); stroke([(s+226,by-8),(s+186,top(s+186)+10)],'#8f6d59',4)
for sx in (264,282): stroke([(s+sx-22,by+5),(s+sx-44,by-214)],'#c79a6b',3.6)          # ladder
for k in np.linspace(.07,.94,11): stroke([(s+242-22*k,by+5-219*k),(s+260-22*k,by+5-219*k)],'#b88a5e',2.6)
for i in range(5): poly([(s+286,by+3-i*6),(s+356,by+1-i*6),(s+356,by-4-i*6),(s+286,by-2-i*6)],'#b48a62',r.uniform(.8,1.1))   # planks waiting
poly([(s-236,top(s-236)-15),(s+104,top(s+104)-15),(s+104,top(s+104)+4),(s-236,top(s-236)+4)],'#383a55')
poly([(s-240,top(s-240)-22),(s+104,top(s+104)-22),(s+104,top(s+104)-13),(s-240,top(s-240)-13)],'#6c6a84'); stroke([(s-240,top(s-240)-22),(s+104,top(s+104)-22)],'#f0bd86',3)
for x in np.arange(112,250,19): stroke([(s+x,top(s+x)-20),(s+x,top(s+x)-5)],'#a37e63',4.5)
stroke([(s+100,top(s+100)-12),(s+248,top(s+248)-12)],'#b48a68',5); stroke([(s+100,top(s+100)-21),(s+248,top(s+248)-21)],'#efbf8c',2)
# --- the cottage
s=HOME; by=gy(s)+7; e=by-168                                                        # e: the eaves
box(s-196,by-10,s+196,by+4,'#5f5a70')
for i in range(40): t=i/40; box(s-190,e+(by-8-e)*t,s+190,e+(by-8-e)*(t+1/40)+.6,'#a39bb0',1.02-.22*t)
wins=[window(s-150,by-122,s-86,by-58,2,2),window(s+84,by-122,s+148,by-58,2,2)]
for x in (-150,84):                                                                 # curtains, a plant on each sill
    for k in (0,1): poly([(s+x+64*k,by-122),(s+x+64*k+(16 if k==0 else -16),by-122),(s+x+64*k+(6 if k==0 else -6),by-58),(s+x+64*k,by-58)],'#f7e6cf',.95)
for w in wins: w()
for x in (-118,116):
    box(s+x-34,by-52,s+x+34,by-42,'#7a5648')
    for _ in range(70): q=r.uniform(2,4.6); xx=s+x+r.uniform(-34,34); yy=by-53+r.uniform(-9,4); D.ellipse((*P(xx-q,yy-q),*P(xx+q,yy+q)),fill=C(['#5d7a5a','#48664f','#e8a5a8','#f4e3d6','#d9776a'][r.integers(5)]))
D.pieslice((*P(s-34,by-166),*P(s+34,by-98)),180,360,fill=C('#4a4358')); box(s-34,by-132,s+34,by-2,'#4a4358'); D.pieslice((*P(s-27,by-159),*P(s+27,by-105)),180,360,fill=C('#a8574b')); box(s-27,by-132,s+27,by-3,'#a8574b')
for x in (-14,0,14): stroke([(s+x,by-150 if x==0 else by-148),(s+x,by-4)],'#8a4640',1.6)
D.ellipse((*P(s-11,by-134),*P(s+11,by-112)),fill=C('#ffd98a')); stroke([(s,by-134),(s,by-112)],'#4a4358',2); stroke([(s-11,by-123),(s+11,by-123)],'#4a4358',2); D.ellipse((*P(s+15,by-74),*P(s+21,by-68)),fill=C('#f2c879'))
stroke([(s+50,by-150),(s+50,by-136)],'#3a3850',2); box(s+44,by-136,s+56,by-117,'#3a3850'); box(s+46.5,by-133,s+53.5,by-120,'#ffe6a6')
box(s+96,by-372,s+134,by-262,'#8b7f92'); box(s+90,by-380,s+140,by-368,'#6f667e'); stroke([(s+90,by-380),(s+140,by-380)],'#f0bd86',2.4)
for k in range(12):                                                                 # tiled roof, row by row
    t0,t1=k/12,(k+1)/12+.02; xl=lambda t:s-226+58*t; xr=lambda t:s+226-58*t; yy=lambda t:e+14-150*t; poly([(xl(t0),yy(t0)),(xr(t0),yy(t0)),(xr(t1),yy(t1)),(xl(t1),yy(t1))],'#7a4a55',.86+.022*k)
    for x in np.arange(xl(t0)+(6 if k%2 else 0),xr(t0)-8,14): poly([(x,yy(t0)),(x+12,yy(t0)),(x+12,yy(t0)-11),(x,yy(t0)-11)],'#84505a',r.uniform(.93,1.06)*(.88+.022*k))
stroke([(s-168,e-136),(s+168,e-136)],'#f3c08c',4); stroke([(s-226,e+15),(s+226,e+15)],'#4a3547',5)
poly([(s-62,e+4),(s,e-92),(s+62,e+4)],'#a89fb3'); poly([(s-78,e+12),(s,e-108),(s+78,e+12),(s+64,e+12),(s,e-88),(s-64,e+12)],'#6b3f4c'); stroke([(s-78,e+10),(s,e-108),(s+78,e+10)],'#efb98a',2.6)
D.ellipse((*P(s-17,e-52),*P(s+17,e-18)),fill=C('#4a4358')); D.ellipse((*P(s-13,e-48),*P(s+13,e-22)),fill=C('#ffd98a')); stroke([(s,e-48),(s,e-22)],'#4a4358',2.4); stroke([(s-13,e-35),(s+13,e-35)],'#4a4358',2.4)
def fence(x0,x1):
    for yk in (12,27): stroke([(x,gy(x)+9-yk) for x in np.arange(x0,x1+1,8)],'#c4b4b4',3.4)
    for x in np.arange(x0,x1+1,14): b=gy(x)+10; poly([(x-3.4,b),(x-3.4,b-36),(x,b-41),(x+3.4,b-36),(x+3.4,b)],'#d8c6bd',r.uniform(.86,1.04))
fence(s-330,s-214); fence(s+214,s+470)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba)
grade=np.exp(-((Y-Y0)/1e3)); full=mix(full,full*(.90+.22*fbm(30*Q,30*Q,88)[...,None]),ba)
WALL=lambda x0,x1,y0,y1:((X>x0)&(X<x1)&(Y>y0)&(Y<y1)).astype(np.float32)*ba
lum=bi[...,:3].mean(-1); dim=1-ss(.62,.76,lum)                                          # lamps keep their light; walls take it
for wx,wy,sx,sy,k in ((STUDIO-118,gy(STUDIO)-117,105,95,.42),(STUDIO+4,gy(STUDIO)-90,85,115,.42),(HOME-118,gy(HOME)-83,78,75,.38),(HOME+116,gy(HOME)-83,78,75,.38),(HOME+50,gy(HOME)-118,45,45,.45)): full=mix(full,hexc('#f0a860'),k*np.exp(-((X-wx)/sx)**2-((Y-wy)/sy)**2)*dim*WALL(0,LEN,0,2000))
full=mix(full,hexc('#2c2b45'),.55*np.exp(-np.clip(Y-(gy(HOME)-157),0,999)/20)*WALL(HOME-190,HOME+190,gy(HOME)-161,gy(HOME)-20)*dim)
rt=gy(STUDIO)+7-292+(X-(STUDIO-215))*.205; full=mix(full,hexc('#23233c'),.5*np.exp(-np.clip(Y-rt,0,999)/24)*WALL(STUDIO-200,STUDIO+92,0,gy(STUDIO)-20)*(Y>rt+4)*dim)
al=np.maximum(a,ba); ref=mix(np.broadcast_to(hexc('#6b7a72'),full.shape),full,al); fat=blur(al,3)
rough_=paint(ref,[(20,.0,5),(10,.02,4),(5,.045,3.2),(3,.06,2.8)],2,where=fat); fine=paint(ref,[(6,.0,2.4),(3,.03,2.4),(1.9,.03,2.2)],3,.7,.45,where=blur(ba,6)); art=mix(rough_,fine,blur(ba,1.2))
rgba(art,ss(.60,.74,lum)*ba*(bi[...,0]>bi[...,2]*1.12)*(np.abs(X-HOME-10)<160 if False else 1)*((np.abs(X-STUDIO+70)<115)|(np.abs(X-HOME)<152))*(Y>640)).crop((int((STUDIO-190)*Q),int((640-Y0)*Q),int((HOME+160)*Q),int((900-Y0)*Q))).save('../../public/walk/lamps.webp',quality=80,method=6)
im=rgba(art,al); dr=ImageDraw.Draw(im); drift=fbm(300*Q,60*Q,410,3); door=lambda x:min(abs(x-STUDIO),abs(x-HOME))
def tree(cx,h,w,cols,seed):
    """A round tree, dabbed on from shade to light"""
    q=np.random.default_rng(seed); b=gy(cx)+8
    for i in range(3): dr.line([P(cx+q.uniform(-3,3),b),P(cx+q.uniform(-5,5),b-h*.30),P(cx+(i-1)*w*.35,b-h*.62)],fill=C('#4a3f4e'),width=int((9-2*i)*Q),joint='curve')
    blobs=[(cx+q.normal(0,w*.33),b-h*.68+q.normal(0,h*.11),q.uniform(.28,.44)*w) for _ in range(12)]
    for lay,(c,sh,m) in enumerate(zip(cols,(0,.14,.27,.38),(3000,3000,2200,900))):
        for _ in range(m):
            x,y,rr=blobs[q.integers(len(blobs))]; an,rad=q.uniform(0,6.28),rr*np.sqrt(q.random())*(1-.55*sh); z=q.uniform(1.7,4.2)*(1-.3*sh); px,py=x-w*sh*.55+np.cos(an)*rad,y-h*sh*.22+np.sin(an)*rad*.86
            dr.ellipse((*P(px-z,py-z*.7),*P(px+z,py+z*.7)),fill=C(c,q.uniform(.88,1.12)))
    for _ in range(26): x=cx+q.normal(0,w*.6); y=gy(x)+q.uniform(6,30); dr.ellipse((*P(x-2.4,y-1.2),*P(x+2.4,y+1.2)),fill=C(cols[3],.85))
tree(HOME+318,300,150,('#6d4a68','#a56b82','#dc9a9c','#f8cdb4'),3); tree(STUDIO-330,250,105,('#2e4a50','#4a6a5c','#7d8a5c','#d9b36c'),8); tree(3790,210,95,('#28414c','#3d5a58','#5d7560','#a99a6c'),12)
def blade(dr,x,y,g0,c,h=None):
    h=h or 1080*(.006+.034*g0**1.2)*r.uniform(.5,1.3); lean=h*(.28+r.normal(0,.22)); X0,Y1=P(x,y); dr.line([(X0,Y1),(X0+lean*.35*Q,Y1-h*.6*Q),(X0+lean*Q,Y1-h*Q)],fill=C('#ffffff') if c is None else tuple((np.clip(c,0,1)*255).astype(int))+(255,),width=max(1,int(1+2.6*g0*r.uniform(.5,1.3))),joint='curve'); return X0+lean*Q,Y1-h*Q
for g0 in np.sort(r.random(43000)**1.2):
    x=r.uniform(0,LEN); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min(x*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q))
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    s0=sunny[0,xi]; c=art[yi,xi]*r.uniform(.72,1.12); warm=np.exp(-(door(x)/170)**2-(g0/.16)**2)
    if r.random()<(.55*s0*np.exp(-g0*3.2)+.03+.4*warm): c=c*.35+hexc('#e9b96c')*.65*(1-.45*g0)
    tx,ty=blade(dr,x,y,g0,c)
    if g0>.08 and drift[yi,xi]>.55 and r.random()<.08:
        z=1080*(.0009+.0019*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#e8b4b8','#f4efe6','#f2c879'][r.integers(3)])*(1-.38*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((cc*255).astype(int))+(255,))
im.save('../../public/walk/ground.webp',quality=84,method=6,alpha_quality=92)
# blades that stand in front of everyone's feet
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(5200):
    x=r.uniform(0,LEN); y=gy(x)+r.uniform(21,30); 
    if abs(x-STUDIO)<44 or abs(x-HOME)<44: continue
    if noise_ok:=(np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)>.1): xi=int(min(x*Q,kit.W-1)); blade(td,x,y,.05,hexc(['#6f8456','#5d7452','#8f9558','#c9a05c'][r.integers(4)])*(.62+.4*sunny[0,xi]),r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft.webp',quality=82,method=6)
# grass close to the eye, out of focus, sliding past quickest
setup(5200,190); fg=Image.new('RGBA',(5400,190)); fd=ImageDraw.Draw(fg); cl=line(420,55,3); k=ss(4500,5200,np.arange(kit.W)); cl=cl*(1-k)+cl[0]*k      # its two ends meet, so it can repeat
for _ in range(5200):
    x=r.uniform(0,5200); d=cl[int(x)]; h=r.uniform(30,120)*ss(.38,.72,np.float32(d))+8; k=r.uniform(-.1,.55); c=hexc(['#17263a','#1d3140','#22384a','#1a2c3c'][r.integers(4)]); w0=int(r.uniform(2,6)); [fd.line([(x+o,192),(x+o+h*k*.35,192-h*.6),(x+o+h*k,192-h)],fill=tuple((c*255).astype(int))+(255,),width=w0) for o in (-5100,100,5300)]
fg.filter(ImageFilter.GaussianBlur(1.6)).crop((100,0,5300,190)).save('../../public/walk/front.webp',quality=70,method=6)
o=Image.new('RGBA',(int(LEN*1.0),1080)); 
