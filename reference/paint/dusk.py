"""The evening stretch of the ridge, 7700 to 12100: the wedding, the signal cabin (Salesforce) and the first office (Oracle). python3 dusk.py"""
import json
from kit import *
import kit
Q=1.5; X0,X1,Y0=7700,12100,470; WED,SF,ORA=8330,9720,11000; r=np.random.default_rng(57)
X,Y=setup((X1-X0)*Q,(1080-Y0)*Q); u=np.arange(kit.W)/Q+X0; X=X/Q+X0; Y=Y/Q+Y0
P=lambda x,y:((x-X0)*Q,(y-Y0)*Q)
old=json.load(open('data/ground2.json'))[:396]; ox=np.arange(396)*20
crest=897+15*np.sin((u-7700)/520+2.6)+7*np.sin(u/190)+3*np.sin(u/71); k=ss(7800,8060,u); crest=crest*k+np.interp(u,ox,old)*(1-k)
for x,w in ((WED,260),(SF,300),(ORA+10,310)): m=1-ss(w-20,w+150,np.abs(u-x)); crest=crest*(1-m)+np.interp(x,u,crest)*m
gy=lambda x:float(np.interp(x,u,crest))
json.dump(old+[round(gy(x),1) for x in range(7920,X1+1,20)],open('data/ground3.json','w'))
g=np.clip((Y-crest[None])/200,0,1); a=np.clip((Y-crest[None])*Q+.5,0,1).astype(np.float32); n=fbm(330*Q,120*Q,620)
land=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#c2a35f'),(.10,'#97945a'),(.35,'#677c53'),(.7,'#405c4d'),(1,'#2c4549')]); land=mix(land,hexc('#ffd68c'),np.exp(-g*22)*.62); dusk_=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#8d9468'),(.10,'#5f7657'),(.35,'#3b584b'),(.7,'#273e43'),(1,'#1e2c3c')]); land=mix(dusk_,land,ss(7820,8620,X+90*(n-.5)))      # the night's grass, turning gold
land=mix(land,hexc('#e9b96f'),.30*ss(7900,8600,X)*ss(.52,.72,fbm(260*Q,26*Q,77))*np.exp(-g*2))
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for x in np.arange(X0-20,X1,3): ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,ramp(g,[(0,'#f0cd97'),(.25,'#cda583'),(1,'#7c6c68')]),pa*.84)
for x,w in ((SF,190),(ORA-10,220)): land=mix(land,hexc('#3d4b55'),.46*np.exp(-np.clip(np.abs(X-x+(Y-crest[None])*.55)-w,0,999)/26)*ss(2,16,Y-crest[None])*np.exp(-np.clip(Y-crest[None]-12,0,999)/75))   # their shade falls toward us
land=mix(land,hexc('#f3b765'),.55*np.exp(-((X-SF)/62)**2-((Y-gy(SF)-16)/24)**2))
B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255,rad=0): D.rounded_rectangle((*P(x0,y0),*P(x1,y1)),rad*Q,fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def lit(x0,y0,x1,y1,top='#ffdf9a',bot='#f3b260',k=.12):
    for i in range(30): t=i/30; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/30)+.6,top if t<.5 else bot,1-k*abs(t-.4))

def blossom(x,y,rr,c): el(x,y,rr,rr*.9,c,.86); el(x+rr*.18,y-rr*.22,rr*.62,rr*.55,c,1.08)
PET=['#f3b9a8','#fbeadb','#e9937c','#f7d3bf','#fff3e4']; LEAF=['#7f9a74','#5f7f66','#98ab7e']
# --- the wedding: an arch of flowers with the sea behind it
s=WED+40; by=gy(WED)+9
for i,x in enumerate((-328,-272,300,356,412,468)):                                                             # folding chairs, a ribbon on each
    x+=WED; b=gy(x)+10; f=1 if i<2 else -1; c='#f2e6d8'; stroke([(x-12*f,b),(x+13*f,b-31)],c,3,.84); stroke([(x+12*f,b),(x-13*f,b-31)],c,3,.92); stroke([(x-13*f,b-31),(x-20*f,b-70)],c,5.4,.97); box(x-15,b-35,x+15,b-29,c,.96,255,1); [blossom(x-18*f+q,b-56+z,3.8,PET[(i+j)%5]) for j,(q,z) in enumerate(((-3,0),(3,-2),(0,4)))]
t0=WED-150; b=gy(t0)+9; poly([(t0-46,b-52),(t0+46,b-52),(t0+54,b),(t0-54,b)],'#f0e2d6',.90); [stroke([(t0+q*.86,b-50),(t0+q,b-2)],'#c9b2b4',1.6) for q in (-38,-20,0,20,38)]; el(t0,b-52,47,6,'#fdf3e6')      # the cake
for w,h0,h1 in ((25,52,74),(18,74,93),(11,93,110)): box(t0-w,b-h1,t0+w,b-h0,'#fff4e6',.98,255,2); stroke([(t0-w,b-h0-2),(t0+w,b-h0-2)],'#eab9a4',2.2)
[blossom(t0+q,b-z,4.4,PET[i%5]) for i,(q,z) in enumerate(((-3,113),(4,113),(0,118),(14,95),(18,92),(-22,76),(-17,78),(22,73)))]
for m in (-1,1): stroke([(s+m*104,by),(s+m*104,by-190)],'#a98468',7)
arc=[(s+104*np.cos(t),by-190-74*np.sin(t)) for t in np.linspace(0,np.pi,40)]; stroke(arc,'#a98468',7)
poly([(s-104,by-196),(s-84,by-238),(s-60,by-252),(s-78,by-190),(s-92,by-110),(s-97,by-6),(s-112,by-6),(s-108,by-110)],'#fbeee2',1,205); poly([(s+104,by-196),(s+84,by-238),(s+60,by-252),(s+78,by-190),(s+92,by-110),(s+97,by-6),(s+112,by-6),(s+108,by-110)],'#fbeee2',1,205)    # cloth drawn to each side
path=[(s-104,by-y) for y in np.linspace(60,190,22)]+arc[::-1]+[(s+104,by-y) for y in np.linspace(190,128,10)]
for q,(x,y) in enumerate(path):
    d=.65+.7*np.exp(-((q-22)/12)**2)
    for _ in range(int(9*d)): an=r.uniform(0,6.28); z=r.uniform(4,10); xx,yy=x+r.normal(0,9*d),y+r.normal(0,9*d); poly([(xx,yy),(xx+np.cos(an-.4)*z*.6,yy+np.sin(an-.4)*z*.6),(xx+np.cos(an)*z,yy+np.sin(an)*z),(xx+np.cos(an+.4)*z*.6,yy+np.sin(an+.4)*z*.6)],LEAF[r.integers(3)],r.uniform(.82,1.1))
for q,(x,y) in enumerate(path):
    d=.6+.8*np.exp(-((q-22)/12)**2)
    for _ in range(int(5*d)): blossom(x+r.normal(0,8*d),y+r.normal(0,8*d),r.uniform(3.6,8.5)*(.7+.4*d),PET[r.integers(5)])
for m in (-1,1):                                                                                                          # an urn at each foot
    x=s+m*146; poly([(x-15,by-30),(x+15,by-30),(x+9,by),(x-9,by)],'#cbb6b0',.95)
    for _ in range(26): q=r.normal(0,13); blossom(x+q,by-36-abs(r.normal(0,14))*(1-abs(q)/44),r.uniform(3.4,7),PET[r.integers(5)] if r.random()<.7 else LEAF[r.integers(3)])
# --- the poles and their wires: a tangle comes in from the left, clear lines go out to the right
s=SF; by=gy(s)+7; POLES=[(s-760,262),(s-350,268),(s+360,268),(s+742,262)]
def pole(x,h): b=gy(x)+9; stroke([(x,b),(x,b-h)],'#5f4c50',7); [ (stroke([(x-32,b-h+q),(x+32,b-h+q)],'#5f4c50',5), [box(x+z-2.4,b-h+q-8,x+z+2.4,b-h+q-2,'#dfe4e4') for z in (-28,-13,13,28)]) for q in (12,34)]; stroke([(x+3,b),(x+3,b-h)],'#e9b27a',1.6)
top=lambda i,q:(POLES[i][0],gy(POLES[i][0])+9-POLES[i][1]+q)
def wire(p,q,sag,c='#4a4152',w=1.7,wob=0,seed=0):
    k=np.random.default_rng(seed); t=np.linspace(0,1,60); f=[k.uniform(2,6) for _ in range(3)]; ph=[k.uniform(0,6.28) for _ in range(3)]; e=np.sin(np.pi*t); x=p[0]+(q[0]-p[0])*t+wob*e*np.sin(f[0]*2*t*np.pi+ph[0])*1.1; y=p[1]+(q[1]-p[1])*t+sag*4*t*(1-t)+wob*e*(np.sin(f[1]*t*np.pi*1.7+ph[1])+.6*np.sin(f[2]*t*np.pi*2.3+ph[2]))*.62; stroke(list(zip(x,y)),c,w)
for i in range(11): wire((top(0,0)[0]+(-28,-13,13,28)[i%4],top(0,12+22*(i%2))[1]-6),(top(1,0)[0]+(28,-13,13,-28)[i%4],top(1,12+22*(i%3>0))[1]-6),r.uniform(8,44),['#4a4152','#4a4152','#c4634c'][i%3 if i%5 else 0],1.7,r.uniform(12,34),i+3)
for i in range(9): wire((top(1,0)[0]+(-28,-13,13,28)[i%4],top(1,12+22*(i%2))[1]-6),(s-176,by-262+i*9),r.uniform(6,34),['#4a4152','#4a4152','#c4634c'][i%3 if i%4 else 0],1.7,r.uniform(9,26),i+31)
for q in (0,1):
    for z in (0,1): c=['#4a4152','#5f8f86'][z]; wire((s+176,by-256+q*22+z*8),(top(2,0)[0]+(-28,-13)[z],top(2,12+22*q)[1]-6),16,c); wire((top(2,0)[0]+(13,28)[z],top(2,12+22*q)[1]-6),(top(3,0)[0]+(-28,-13)[z],top(3,12+22*q)[1]-6),24,c); wire((top(3,0)[0]+(13,28)[z],top(3,12+22*q)[1]-6),(top(3,0)[0]+34,gy(s+742)-60),0,c) if False else None
for p in POLES: pole(*p)
# --- the signal cabin: one lit room that can see the whole network
box(s-136,by-10,s+136,by+5,'#6d5f68')
for q,yy in enumerate(np.arange(by-138,by-8,10.6)):                                                                       # brick below
    for x in np.arange(s-126-(9 if q%2 else 0),s+126,18): box(max(s-126,x),yy,min(s+126,x+17),yy+9.6,'#8d6260',r.uniform(.86,1.12))
box(s-176,by-150,s+176,by-136,'#5a4c5e'); [stroke([(s+m*126,by-104),(s+m*168,by-138)],'#5a4c5e',6) for m in (-1,1)]
box(s-168,by-292,s+168,by-148,'#5d7380'); [stroke([(x,by-292),(x,by-148)],'#5d7380',1.2,.8) for x in np.arange(s-160,s+168,14)]
box(s-158,by-276,s+158,by-176,'#4a4458'); lit(s-153,by-271,s+153,by-181)
nodes=[(-128,-232),(-100,-255),(-86,-216),(-58,-242),(-30,-222),(-6,-252),(20,-226),(46,-250),(70,-218),(98,-244),(128,-226)]
for i,j in ((0,1),(0,2),(1,3),(2,3),(3,4),(4,5),(4,6),(5,7),(6,7),(6,8),(7,9),(8,9),(9,10),(8,10)): stroke([(s+nodes[i][0],by+nodes[i][1]),(s+nodes[j][0],by+nodes[j][1])],'#a8693f',1.8)
for i,(x,y) in enumerate(nodes): el(s+x,by+y,6.2,6.2,'#7a4a3a'); el(s+x,by+y,4.2,4.2,'#d2553f' if i==8 else '#fff4d6')                 # one of them needs a look
for i,x in enumerate(np.arange(-134,140,17)): k=(-7,6)[i%5==2]; stroke([(s+x,by-181),(s+x+k,by-201)],'#4a4458',3); el(s+x+k,by-203,3.4,3.4,['#c4634c','#5f8f86','#6b7a98'][i%3])      # the levers
for x in np.linspace(-153,153,7)[1:-1]: stroke([(s+x,by-272),(s+x,by-180)],'#4a4458',3)
stroke([(s-153,by-262),(s+153,by-262)],'#4a4458',2); box(s-164,by-178,s+164,by-172,'#8a96a0')
poly([(s-196,by-288),(s+196,by-288),(s+128,by-344),(s-128,by-344)],'#4c4a63'); [stroke([(s-196+q*392,by-289),(s-128+q*256,by-343)],'#4c4a63',1.6,.8) for q in np.linspace(.05,.95,17)]; box(s-134,by-349,s+134,by-341,'#6a6780'); stroke([(s-134,by-349),(s+134,by-349)],'#ffe0a0',2.6); stroke([(s+134,by-347),(s+196,by-289)],'#ffd695',2.4); box(s-200,by-291,s+200,by-284,'#6a6780')
box(s+78,by-376,s+98,by-344,'#8d6260'); box(s+74,by-381,s+102,by-374,'#6a6780')
box(s-36,by-120,s+36,by-9,'#4a4458'); lit(s-29,by-113,s+29,by-10); poly([(s-29,by-10),(s+29,by-10),(s+20,by-34),(s-20,by-34)],'#c98a55'); [stroke([(s-22,by-38-q*11),(s+4+q*4,by-38-q*11)],'#b5753f',3) for q in range(6)]; stroke([(s-24,by-32),(s-24,by-108)],'#8a5a3c',2.6); stroke([(s+4,by-32),(s+28,by-98)],'#8a5a3c',2.6)     # stairs going up inside
for m in (-1,1): box(s+m*82-19,by-96,s+m*82+19,by-52,'#4a4458'); lit(s+m*82-15,by-92,s+m*82+15,by-56); stroke([(s+m*82,by-92),(s+m*82,by-56)],'#4a4458',2.4); box(s+m*82-22,by-50,s+m*82+22,by-46,'#b08d80')
x=s+226; b=gy(x)+9; stroke([(x,b),(x,b-150)],'#5a4c5e',6); stroke([(x-44,b-118),(x+44,b-118)],'#5a4c5e',5); [ (stroke([(x+q,b-118),(x+q,b-132)],'#5a4c5e',3), el(x+q,b-143,13.5,13.5,'#4a4458'), el(x+q,b-143,9.5,9.5,c,.92), el(x+q-2,b-146,4,4,c,1.16)) for q,c in ((-38,'#8fb39b'),(0,'#8fb39b'),(38,'#d2604a'))]      # healthy, healthy, look here
# --- the first office: a plain block with a band of windows on each floor, all of them full of sky
s=ORA; by=gy(s)+7; L_,R_=s-206,s+186
box(L_-8,by-10,R_+8,by+5,'#83757c'); [box(L_+(R_-L_)*i/50,by-318,L_+(R_-L_)*(i+1)/50+.7,by-9,'#c9a795',.84+.16*(i/50)) for i in range(50)]
for yy in np.arange(by-306,by-12,14): stroke([(L_,yy),(R_,yy)],'#b8947f',.9,1,70)
def sky(x0,y0,x1,y1,k):
    for i in range(int(y1-y0)+1): t=i/(y1-y0); c=ramp(np.array(t),[(0,'#8fabcd'),(.45,'#c9c6d2'),(1,'#f3d8c2')]); D.rectangle((*P(x0,y0+i),*P(x1,min(y1,y0+i+1.2))),fill=tuple((c*255).astype(int))+(255,))
    for z in (.18,.62): w=x1-x0; poly([(x0+w*z,y0),(x0+w*(z+.13),y0),(x0+w*(z+.13)-(y1-y0)*.5,y1),(x0+w*z-(y1-y0)*.5,y1)],'#f7ecdf',1,86) if x0+w*z-(y1-y0)*.5>x0 else None
for f,(a0,a1) in enumerate(((-296,-226),(-196,-126))):
    box(L_+16,by+a0-6,R_-16,by+a1+6,'#6b6a80'); sky(L_+22,by+a0,R_-22,by+a1,f); box(L_+12,by+a1+5,R_-12,by+a1+11,'#e3cbb8')
    for i in range(9): x=L_+22+(R_-L_-44)*i/8; stroke([(x,by+a0),(x,by+a1)],'#6b6a80',3)
    stroke([(L_+22,by+a0+20),(R_-22,by+a0+20)],'#6b6a80',2)
b=by-226; poly([(s-128,b-14),(s-60,b-34),(s-58,b-30),(s-126,b-10)],'#5a5568'); stroke([(s-118,b-12),(s-108,b)],'#5a5568',2.6); stroke([(s-72,b-28),(s-78,b)],'#5a5568',2.6); poly([(s-116,b-20),(s-78,b-31),(s-76,b-36),(s-112,b-25)],'#f7efe2'); stroke([(s-52,b),(s-52,b-30),(s-70,b-46)],'#5a5568',2.4); poly([(s-78,b-40),(s-64,b-50),(s-60,b-42)],'#5a5568')      # a drafting table by the glass, and its lamp, off
for x,c in ((s+64,'#7f9a74'),(s+128,'#6d8c70')): poly([(x-8,b),(x+8,b),(x+10,b-13),(x-10,b-13)],'#a8705c'); [stroke([(x,b-12),(x+q,b-34-abs(q)*-.5)],c,3) for q in (-13,-6,0,7,13)]
b=by-126; [(box(s-150+i*62,b-26,s-122+i*62,b-7,'#5a5568',1,255,2), stroke([(s-136+i*62,b-7),(s-136+i*62,b)],'#5a5568',3)) for i in range(5)]                                            # screens along the first floor
box(L_-12,by-332,R_+12,by-314,'#a88a80'); stroke([(L_-12,by-332),(R_+12,by-332)],'#ffe6ae',3); stroke([(R_-1,by-312),(R_-1,by-10)],'#ffdba0',2.4)
box(s-40,by-104,s+40,by-9,'#6b6a80'); box(s-34,by-98,s-2,by-10,'#6f9096'); box(s+2,by-98,s+34,by-10,'#6f9096'); [box(s+q,by-90,s+q+20,by-44,'#b5c6cf') for q in (-28,8)]; [stroke([(s+q,by-56),(s+q,by-42)],'#e8d9c4',2.4) for q in (-7,7)]; poly([(s-54,by-108),(s+54,by-108),(s+64,by-98),(s-64,by-98)],'#8d6260'); stroke([(s-54,by-108),(s+54,by-108)],'#ffdba0',2)
for x0 in (L_+26,s+66): box(x0,by-92,x0+94,by-34,'#6b6a80'); sky(x0+5,by-87,x0+89,by-39,2); stroke([(x0+47,by-88),(x0+47,by-38)],'#6b6a80',3); box(x0-4,by-34,x0+98,by-28,'#e3cbb8')
stroke([(L_-2,by-214),(L_-52,by-214)],'#5a4c5e',4); [stroke([(L_-q,by-213),(L_-q,by-200)],'#5a4c5e',1.6) for q in (14,44)]; box(L_-54,by-200,L_-4,by-160,'#f3e6d4',1,255,5); poly([(L_-44,by-170),(L_-20,by-192),(L_-15,by-186),(L_-39,by-164)],'#cf6a4c'); poly([(L_-44,by-170),(L_-39,by-164),(L_-48,by-161)],'#5a4c5e')       # a sign with a pencil on it
for _ in range(520):                                                                                                     # ivy up the right corner
    t=r.random()**1.5; x=R_-6-abs(r.normal(0,1))*(46*(1-t)+5); y=by-10-t*270+r.normal(0,8); el(x,y,r.uniform(2.6,5.4),r.uniform(2.2,4.4),['#5f7f5c','#7d965f','#a3a767','#4c6b57'][r.integers(4)],r.uniform(.88,1.1))
x=s+252; b=gy(x)+9                                                                                                       # a bicycle leaning there
for q in (-31,31): D.ellipse((*P(x+q-21,b-43),*P(x+q+21,b-1)),outline=C('#4a4458'),width=int(3*Q)); [stroke([(x+q,b-22),(x+q+20*np.cos(z),b-22+20*np.sin(z))],'#8d8796',.8) for z in np.linspace(0,6.28,11)]
stroke([(x-31,b-22),(x-12,b-52),(x+22,b-52),(x+31,b-22)],'#c4634c',3.6); stroke([(x-12,b-52),(x-2,b-21),(x+22,b-52)],'#c4634c',3.6); stroke([(x-31,b-22),(x-2,b-21)],'#c4634c',3.4); stroke([(x-12,b-52),(x-15,b-62)],'#4a4458',3); box(x-25,b-66,x-6,b-61,'#4a3a40',1,255,2); stroke([(x+22,b-52),(x+18,b-68),(x+8,b-70)],'#4a4458',3); box(x+20,b-70,x+42,b-53,'#b98a5a',1,255,2)
x=11790; b=gy(x)+8; stroke([(x,b),(x,b-104)],'#7a6058',7); poly([(x-14,b-100),(x+62,b-100),(x+76,b-86),(x+62,b-72),(x-14,b-72)],'#a98468'); stroke([(x-14,b-100),(x+62,b-100)],'#ffe0a0',2)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba); full=mix(full,full*(.90+.22*fbm(30*Q,30*Q,88)[...,None]),ba); lum=bi[...,:3].mean(-1)
gl=np.zeros(X.shape,np.float32)
for wx,wy,sx,sy in ((SF,gy(SF)-225,230,80),(SF,gy(SF)-60,85,90)): gl=np.maximum(gl,np.exp(-((X-wx)/sx)**2-((Y-wy)/sy)**2))
dim=1-ss(.62,.76,lum); full=mix(full,hexc('#f0a860'),.22*gl*dim*ba)
for x,w,yy in ((SF,172,284),(ORA-10,196,314)): full=mix(full,hexc('#3a3856'),.42*np.exp(-np.clip(Y-(gy(x)+7-yy),0,999)/17)*((np.abs(X-x)<w)&(Y>gy(x)+7-yy))*dim*ba)
full=mix(full,hexc('#3a3856'),.40*np.exp(-np.clip(Y-(gy(SF)-129),0,999)/18)*((np.abs(X-SF)<126)&(Y>gy(SF)-129))*dim*ba)
al=np.maximum(a,ba); ref=mix(np.broadcast_to(hexc('#a99a78'),full.shape),full,al); fat=blur(al,3)
rough_=paint(ref,[(20,.0,5),(10,.02,4),(5,.045,3.2),(3,.06,2.8)],2,where=fat); fine=paint(ref,[(6,.0,2.4),(3,.03,2.4),(1.9,.03,2.2)],3,.7,.5,where=blur(ba,6)); art=mix(rough_,fine,blur(ba,1.2))
im=rgba(art,al*ss(7760,7895,X+26*(noise(9,40,3)-.5)*(Y>gy(7830)+20))); dr=ImageDraw.Draw(im); drift=fbm(300*Q,60*Q,410,3)
def blade(dr,x,y,g0,c,h=None):
    h=h or 1080*(.006+.034*g0**1.2)*r.uniform(.5,1.3); lean=h*(.28+r.normal(0,.22)); A,b=P(x,y); dr.line([(A,b),(A+lean*.35*Q,b-h*.6*Q),(A+lean*Q,b-h*Q)],fill=tuple((np.clip(c,0,1)*255).astype(int))+(255,),width=max(1,int(1+2.6*g0*r.uniform(.5,1.3))),joint='curve'); return A+lean*Q,b-h*Q
def pine(cx,h,seed):
    """A tall pine close by, dark, with the moon on one side"""
    q=np.random.default_rng(seed); b=gy(cx)+10; dr.line([P(cx,b),P(cx,b-h*.9)],fill=C('#5a4a50'),width=int(7*Q))
    for t in np.linspace(.10,1,int(h/5.2)):
        w=h*.215*(1-t)**.85+2; y=b-h*t
        for _ in range(int(w*1.5)+5): x=cx+q.uniform(-1,1)*w; d=abs(x-cx)/w; X_,Y_=P(x,y+d*w*.34+q.uniform(-2,2)); l=q.uniform(4,10); c=C(['#41605a','#4d6a5a','#385650'][q.integers(3)],q.uniform(.85,1.15)) if x<cx+w*.45 or q.random()<.5 else C('#f0bf80',q.uniform(.7,1)); sgn=1 if x>cx else -1; dr.line([(X_,Y_),(X_+sgn*l*Q*.7,Y_+l*Q*.42)],fill=c,width=int(2.2*Q))
def tree(cx,h,w,cols,seed):
    """A round tree: a full crown of small dabs, shade first, light last and only on the sun's side"""
    q=np.random.default_rng(seed); b=gy(cx)+8; cy=b-h*.66
    for i in range(4): dr.line([P(cx+q.uniform(-3,3),b),P(cx+q.uniform(-4,4),b-h*.30),P(cx+(i-1.5)*w*.36,b-h*.62)],fill=C('#5a464e'),width=int((10-2*i)*Q),joint='curve')
    blobs=[(cx,cy,w*.60),(cx-w*.12,cy+h*.05,w*.42),(cx,cy+h*.03,w*.36)]*2+[(cx+np.cos(t)*w*.56*q.uniform(.8,1.1),cy+np.sin(t)*h*.20*q.uniform(.8,1.15),q.uniform(.30,.42)*w) for t in np.linspace(0,6.28,11)[:-1]]
    for lay,(c,sh,m) in enumerate(zip((*cols[:2],cols[1],cols[2],cols[3]),(0,.10,.2,.30,.44),(5200,5200,3600,3000,620))):
        for _ in range(m):
            x,y,rr=blobs[q.integers(len(blobs))]; an,rad=q.uniform(0,6.28),rr*np.sqrt(q.random())*(1-.6*sh); z=q.uniform(1.3,3.0)*(1-.35*sh); px,py=x+rr*sh*.62+np.cos(an)*rad,y-rr*sh*.80+np.sin(an)*rad*.86
            dr.ellipse((*P(px-z,py-z*.7),*P(px+z,py+z*.7)),fill=C(c,q.uniform(.90,1.08)))
    for _ in range(40): x=cx+q.normal(0,w*.6); y=gy(x)+q.uniform(6,30); dr.ellipse((*P(x-2.2,y-1.1),*P(x+2.2,y+1.1)),fill=C(cols[2],.95))

MAPLE=('#7a4a4a','#a65f4e','#cc7f55','#f3b878'); GOLD=('#7a6748','#a08349','#c9a257','#efcf88'); GREEN=('#44604f','#5f7a55','#85955c','#cfc07c')
tree(WED+640,330,170,MAPLE,31); tree(7925,230,100,GREEN,32)
tree(10350,250,120,GOLD,34); tree(10210,190,88,GREEN,35)
def poplar(cx,h,w,cols,seed):
    q=np.random.default_rng(seed); b=gy(cx)+8; dr.line([P(cx,b),P(cx,b-h*.8)],fill=C('#6d5a58'),width=int(6*Q))
    for lay,(c,sh,m) in enumerate(zip(cols,(0,.12,.25,.36),(3000,3000,2200,420))):
        for _ in range(m): t=q.random(); ww=w*np.sin(np.pi*min(1,(t*.93+.07))**.72)*(1-.4*sh)+2; x=cx+q.uniform(-1,1)*ww+w*sh*.5; y=b-h*(.10+.90*t); z=q.uniform(1.3,2.8)*(1-.3*sh); dr.ellipse((*P(x-z,y-z*.8),*P(x+z,y+z*.8)),fill=C(c,q.uniform(.88,1.12)))
for x,h,w,sd in ((11412,330,30,1),(11486,380,34,2),(11560,300,28,3)): poplar(x,h,w,GOLD if sd!=2 else GREEN,sd)
for x,h,sd in ((10620,250,5),(10690,180,9),(11960,270,6),(12030,340,7)): pine(x,h,sd)
door=lambda x:abs(x-SF)
for g0 in np.sort(r.random(43000)**1.2):
    x=r.uniform(7800,X1); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min((x-X0)*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q))
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    c=art[yi,xi]*r.uniform(.72,1.12)
    if r.random()<.50*np.exp(-g0*3.0)+.05: k_=float(ss(7850,8600,np.float64(x))); c=c*(1-.6*k_)+hexc('#ffd98c')*.6*k_*(1-.42*g0)
    tx,ty=blade(dr,x,y,g0,c)
    if g0>.07 and drift[yi,xi]>.52 and r.random()<.09: z=1080*(.0010+.0021*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#fbeadb','#f3b08c','#f8d98a','#e98f74'][r.integers(4)])*(1-.22*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((np.clip(cc,0,1)*255).astype(int))+(255,))
for _ in range(420): x=WED+40+r.normal(0,150); y=gy(x)+r.uniform(9,30); z=r.uniform(1.2,2.6); dr.ellipse((*P(x-z*1.4,y-z*.6),*P(x+z*1.4,y+z*.6)),fill=C(PET[r.integers(5)]))                             # petals on the path
im.save('../../public/walk/ground3.webp',quality=84,method=6,alpha_quality=92)
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(5200):
    x=r.uniform(7880,X1); y=gy(x)+r.uniform(21,30)
    if abs(x-SF)<44 or abs(x-WED-40)<120 or np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)<=.1: continue
    blade(td,x,y,.05,hexc(['#a0985a','#7f8c56','#d9b36c','#f0c987'][r.integers(4)])*.86,r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft3.webp',quality=82,method=6)
