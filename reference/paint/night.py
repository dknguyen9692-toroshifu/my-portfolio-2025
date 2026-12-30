"""The night stretch of the ridge, 4300 to 7900: the late counter (TikTok), the observatory (Domino AI) and what's between. python3 night.py"""
import json
from kit import *
import kit
Q=1.5; X0,X1,Y0=4300,7900,470; TIK,DOM=5120,6420; r=np.random.default_rng(31)
X,Y=setup((X1-X0)*Q,(1080-Y0)*Q); u=np.arange(kit.W)/Q+X0; X=X/Q+X0; Y=Y/Q+Y0
P=lambda x,y:((x-X0)*Q,(y-Y0)*Q)
old=json.load(open('data/ground.json'))[:220]; start=float(np.interp(4300,np.arange(220)*20,old))
crest=start+34*ss(4400,4960,u)+9*np.sin((u-4400)/310)*ss(4400,4700,u)+5*np.sin(u/143)*ss(4400,4700,u)-46*ss(7000,7700,u)
k=ss(4300,4420,u); crest=crest*k+np.interp(u,np.arange(220)*20,old)*(1-k)
for x,w in ((TIK,250),(DOM+20,330)): m=1-ss(w-20,w+140,np.abs(u-x)); crest=crest*(1-m)+np.interp(x,u,crest)*m
gy=lambda x:float(np.interp(x,u,crest))
json.dump(old+[round(gy(x),1) for x in range(4400,X1+1,20)],open('data/ground2.json','w'))
g=np.clip((Y-crest[None])/215,0,1); a=np.clip((Y-crest[None])*Q+.5,0,1).astype(np.float32); n=fbm(330*Q,120*Q,520)
land=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#7d8a5c'),(.10,'#5c7355'),(.35,'#3a574a'),(.7,'#263d42'),(1,'#1d2b3b')]); land=mix(land,hexc('#e6b568'),np.exp(-g*20)*.165); land=mix(land,hexc('#b9c6e6'),np.exp(-g*26)*.42*ss(4500,5000,X))   # the moon along the top
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for x in np.arange(X0-20,X1,3): ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,ramp(g,[(0,'#dcb581'),(.25,'#b0907a'),(1,'#5c5a70')]),pa*.82)
for x,sx in ((TIK-70,150),(TIK+105,70),(DOM,105)): land=mix(land,hexc('#f3b765'),.62*np.exp(-((X-x)/sx)**2-((Y-gy(x)-14)/26)**2))
B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255,rad=0): D.rounded_rectangle((*P(x0,y0),*P(x1,y1)),rad*Q,fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def lit(x0,y0,x1,y1,top='#ffdf9a',bot='#f3b260',k=.12):
    for i in range(30): t=i/30; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/30)+.6,top if t<.5 else bot,1-k*abs(t-.4))
# --- the late counter: somewhere you can just ask
s=TIK; by=gy(s)+7
box(s-222,by-13,s+176,by+4,'#5b4d58'); [stroke([(x,by-12),(x,by+3)],'#5b4d58',1.4,.7) for x in np.arange(s-214,s+176,17)]     # deck
stroke([(s-222,by-13),(s+176,by-13)],'#b08d7d',2)
box(s-206,by-214,s+160,by-12,'#5a4f6e'); 
for x in np.arange(s-206,s+160,11): kx=r.uniform(.9,1.1); box(x,by-214,min(x+11,s+160),by-12,'#5a4f6e',kx); stroke([(x,by-214),(x,by-12)],'#5a4f6e',1,.7)
box(s-194,by-176,s+44,by-72,'#3a3249'); lit(s-188,by-171,s+38,by-74)                                                    # the open counter, warm inside
for yy in (-136,-108): box(s-182,by+yy,s+32,by+yy+3,'#b87f4c')
for i,x in enumerate(np.arange(s-176,s+26,13)):                                                                         # cups, jars and tea tins
    for yy in (-136,-108):
        h=r.uniform(8,16); c=['#b8604a','#6f86a0','#f3e2c8','#8a9a6a','#a8545a','#7c6a90','#e0a860'][r.integers(7)]; box(x,by+yy-h,x+r.uniform(6,9.5),by+yy,c,1,255,1.5)
for x in (-150,-95,-40,15): stroke([(s+x,by-171),(s+x,by-160)],'#6a4636',1.6); poly([(s+x-9,by-152),(s+x+9,by-152),(s+x+5,by-161),(s+x-5,by-161)],'#6a4636'); el(s+x,by-150,4.5,3,'#fff4cf')
box(s-66,by-98,s-40,by-76,'#7d8aa0',1,255,4); stroke([(s-66,by-90),(s-76,by-96)],'#7d8aa0',3); stroke([(s-60,by-98),(s-53,by-105),(s-46,by-98)],'#5c667c',2)      # kettle
for x in (-150,-128,-12): box(s+x,by-86,s+x+10,by-75,'#f6ecdc',1,255,2)
box(s-204,by-76,s+54,by-64,'#a87455'); stroke([(s-204,by-76),(s+54,by-76)],'#ffd9a0',2.4); box(s-198,by-64,s+48,by-13,'#6d4b50'); [stroke([(x,by-62),(x,by-14)],'#6d4b50',1.4,.74) for x in np.arange(s-190,s+46,16)]
for x in (-160,-104,-48,8): stroke([(s+x,by-34),(s+x,by-12)],'#3d3348',3); stroke([(s+x-8,by-12),(s+x+8,by-12)],'#3d3348',2.6); box(s+x-13,by-41,s+x+13,by-34,'#c98a5c',1,255,3)      # stools
box(s+72,by-170,s+138,by-12,'#3a3249'); lit(s+78,by-164,s+132,by-13); poly([(s+78,by-13),(s+132,by-13),(s+122,by-34),(s+88,by-34)],'#c98a55'); box(s+88,by-118,s+122,by-115,'#d99a58')
for x,h,c in ((90,14,'#6f86a0'),(97,18,'#b8604a'),(104,12,'#f3e2c8'),(111,16,'#8a9a6a')): box(s+x,by-118-h,s+x+5,by-118,c)
for i in range(9):                                                                                                       # curtain across the top of the door
    x=s+78+i*6; poly([(x,by-164),(x+6.2,by-164),(x+5.6,by-140-3*np.sin(i)),(x+.6,by-140-3*np.sin(i+.7))],'#b8513f',1 if i%2 else .9)
for i,x in enumerate(np.arange(s-206,s+56,20.2)):                                                                        # striped awning
    c='#c2583f' if i%2 else '#f0dfc8'; poly([(x+4,by-196),(x+24.2,by-196),(x+20.2,by-160),(x,by-160)],c); D.pieslice((*P(x,by-168),*P(x+20.2,by-152)),0,180,fill=C(c,.94))
box(s-216,by-226,s+170,by-210,'#383a55'); box(s-220,by-234,s+174,by-224,'#6c6a84'); stroke([(s-220,by-234),(s+174,by-234)],'#c5cdea',2.6)
stroke([(s-120,by-234),(s-120,by-262)],'#3a3249',4); stroke([(s-52,by-234),(s-52,by-262)],'#3a3249',4)                    # a sign shaped like a chat bubble: ask me
box(s-150,by-318,s-22,by-258,'#4a4060',1,255,19); poly([(s-136,by-268),(s-98,by-264),(s-142,by-240)],'#4a4060'); box(s-145,by-313,s-27,by-263,'#ffe3a4',1,255,15); poly([(s-130,by-268),(s-108,by-265),(s-136,by-247)],'#ffe3a4')
for x in (-113,-86,-59): el(s+x,by-288,7.4,7.4,'#a8573f')
stroke([(s-262,by+4),(s-262,by-190)],'#5b4d58',6); stroke([(s+232,by+4),(s+232,by-196)],'#5b4d58',6)                      # paper lanterns strung to a post each side
def lantern(x,y,c='#ffc676'): stroke([(x,y-15),(x,y-9)],'#3a3249',1.4); el(x,y,9.5,10.5,c); [stroke([(x-9,y+q),(x+9,y+q)],'#e09a55',1) for q in (-5,0,5)]; box(x-4,y-12,x+4,y-9,'#3a3249'); box(x-4,y+9,x+4,y+12,'#3a3249')
sag=lambda x0,y0,x1,y1,d,m:[(x0+(x1-x0)*t,y0+(y1-y0)*t+d*4*t*(1-t)) for t in np.linspace(0,1,m)]
stroke(sag(s-262,by-188,s-218,by-226,9,9),'#9a93b4',1.6); stroke(sag(s+172,by-226,s+232,by-194,10,9),'#9a93b4',1.6); lantern(s-240,by-186); lantern(s+202,by-184);
# --- a bench that looks out over the city
x=5790; b=gy(x)+9; [stroke([(x+q,b),(x+q,b-26)],'#4b4356',4) for q in (-34,34)]; box(x-44,b-30,x+44,b-25,'#8a6a5c'); [stroke([(x+q,b-26),(x+q,b-58)],'#4b4356',3.4) for q in (-34,34)]; box(x-44,b-59,x+44,b-51,'#8a6a5c'); box(x-44,b-47,x+44,b-40,'#8a6a5c'); stroke([(x-44,b-59),(x+44,b-59)],'#c5cdea',1.8)
# --- the observatory
s=DOM; by=gy(s)+7; R=152; dy=by-196
box(s-178,by-12,s+178,by+4,'#5f5a70'); stroke([(s-178,by-12),(s+178,by-12)],'#a9b2d2',2)
for i in range(60): t=i/60; box(s-R+2*R*t,by-196,s-R+2*R*(t+1/60)+.7,by-10,'#8f8aa6',.68+.42*np.sin(np.pi*(t*.92+.1)))    # a round stone wall
for q in range(7): yy=by-22-q*25; stroke([(s-R,yy),(s+R,yy)],'#7a7592',1.3,.9,170); [stroke([(xx,yy),(xx,yy-25)],'#7a7592',1.2,.9,150) for xx in np.arange(s-R+(14 if q%2 else 34),s+R-4,42)]
box(s-R-9,by-208,s+R+9,by-193,'#4d4a66'); stroke([(s-R-9,by-208),(s+R+9,by-208)],'#b9c3e4',2.4)
D.pieslice((*P(s-R,dy-9-R),*P(s+R,dy-9+R)),180,360,fill=C('#66698c'))                                                      # the dome, ribbed
for q in np.linspace(-1,1,11): p=[(s+R*np.sin(q*np.pi/2)*np.cos(t),dy-10-R*np.sin(t)) for t in np.linspace(0,np.pi/2,18)]; stroke(p,'#50537a',1.8)
D.arc((*P(s-R,dy-9-R),*P(s+R,dy-9+R)),188,352,fill=C('#c5cff0'),width=int(3*Q))
open_=[(s+26,dy-10)]+[(s+26+ (R*.30)*np.sin(t*np.pi*.5)*.6+6*t,dy-10-t*(R-15)) for t in np.linspace(0,1,14)]+[(s+92-26*t,dy-10-(1-t*.0)*(R-34)*(1-t)) for t in np.linspace(.06,1,14)]
slit=[(s+20,dy-12),(s+22,dy-70),(s+28,dy-118),(s+38,dy-R+1),(s+62,dy-R+8),(s+80,dy-116),(s+90,dy-70),(s+94,dy-12)]; poly([(x+(-5 if x<s+50 else 5),y) for x,y in slit],'#3a3a58')
m=Image.new('L',B.size,0); ImageDraw.Draw(m).polygon([P(*q) for q in slit],fill=255); gl=Image.new('RGBA',B.size,C('#ffd58a')); gd=ImageDraw.Draw(gl); [gd.rectangle((*P(s,dy-R+(R/24)*i),*P(s+110,dy-R+(R/24)*(i+1)+1)),fill=C('#f0a75a' if i<9 else '#ffd58a',.80+.22*i/24)) for i in range(24)]; B.paste(gl,(0,0),m); D=ImageDraw.Draw(B)
def tube(p,q,w0,w1,c,k=1.): v=np.array(q)-np.array(p); nn=np.array([-v[1],v[0]])/np.hypot(*v); poly([tuple(np.array(p)+nn*w0),tuple(np.array(q)+nn*w1),tuple(np.array(q)-nn*w1),tuple(np.array(p)-nn*w0)],c,k)
tube((s+44,dy-26),(s+122,dy-150),13,17,'#4a4f74'); tube((s+107,dy-126),(s+128,dy-160),20,21,'#5d638c'); tube((s+126,dy-157),(s+130,dy-164),22,22,'#c9a26a'); stroke([(s+33,dy-34),(s+108,dy-152)],'#aeb9e0',2.2); el(s+54,dy-34,13,13,'#3a3a58'); el(s+54,dy-34,6,6,'#c9a26a')
box(s-40,by-126,s+40,by-10,'#4a4560'); D.pieslice((*P(s-40,by-166),*P(s+40,by-86)),180,360,fill=C('#4a4560')); lit(s-31,by-126,s+31,by-11); D.pieslice((*P(s-31,by-157),*P(s+31,by-95)),180,360,fill=C('#ffdf9a'))
poly([(s-31,by-11),(s+31,by-11),(s+21,by-32),(s-21,by-32)],'#c98a55'); stroke([(s-14,by-33),(s-6,by-88),(s+2,by-33)],'#8a5a3c',2.4); tube((s-22,by-84),(s+14,by-104),3.4,5.4,'#8a5a3c')                                   # a little star map easel and glass
box(s+10,by-72,s+27,by-32,'#8a5a3c'); [box(s+12,by-70+i*13,s+25,by-60+i*13,c) for i,c in enumerate(('#6f86a0','#b8604a','#f3e2c8'))]
for x in (-100,100):
    el(s+x,by-104,19,19,'#4a4560'); el(s+x,by-104,14.5,14.5,'#ffd98a'); stroke([(s+x,by-118),(s+x,by-90)],'#4a4560',2.2); stroke([(s+x-14,by-104),(s+x+14,by-104)],'#4a4560',2.2)
s2=DOM+282; b=gy(s2)+8                                                                                                    # the rack of crates: each one kept, named and used again
box(s2-84,b-168,s2-78,b+2,'#7d5f58'); box(s2+78,b-168,s2+84,b+2,'#7d5f58')
for q,yy in enumerate((-8,-62,-116)):
    box(s2-84,b+yy,s2+84,b+yy+6,'#95705f'); stroke([(s2-84,b+yy),(s2+84,b+yy)],'#c5cdea',1.4)
    for i in range(3):
        if (q,i)==(2,2): continue
        x=s2-74+i*51; c=['#b98a5a','#7f93ad','#a9745c','#8f9a78','#c09a62','#8d7ba2'][(q*3+i*2)%6]; box(x,b+yy-41,x+45,b+yy,c); [stroke([(x+2,b+yy-41+z),(x+43,b+yy-41+z)],c,1.6,.74) for z in (13,27)]; stroke([(x+3,b+yy-40),(x+3,b+yy-1)],c,3,.8); stroke([(x+42,b+yy-40),(x+42,b+yy-1)],c,3,.8); box(x+13,b+yy-30,x+32,b+yy-17,'#f3e8d6'); stroke([(x+16,b+yy-23.5),(x+28,b+yy-23.5)],'#6f6a80',1.6)
poly([(s2-96,b-172),(s2+96,b-182),(s2+96,b-174),(s2-96,b-164)],'#5c5a78'); stroke([(s2-96,b-172),(s2+96,b-182)],'#c5cdea',2)
x=7530; b=gy(x)+8; stroke([(x,b),(x,b-104)],'#6d5a5c',7); poly([(x-14,b-100),(x+62,b-100),(x+76,b-86),(x+62,b-72),(x-14,b-72)],'#8a6f66'); stroke([(x-14,b-100),(x+62,b-100)],'#e0ac84',2)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba); full=mix(full,full*(.90+.22*fbm(30*Q,30*Q,88)[...,None]),ba); lum=bi[...,:3].mean(-1); warm=bi[...,0]>bi[...,2]*1.12
lamps=[(TIK-75,gy(TIK)-112,190,95),(TIK+105,gy(TIK)-84,70,95),(TIK-86,gy(TIK)-283,90,60),(DOM,gy(DOM)-80,85,100),(DOM-100,gy(DOM)-97,55,55),(DOM+100,gy(DOM)-97,55,55),(DOM+60,gy(DOM)-255,75,100)]
glowy=np.zeros(X.shape,np.float32)
for wx,wy,sx,sy in lamps: glowy=np.maximum(glowy,np.exp(-((X-wx)/sx)**2-((Y-wy)/sy)**2))
dim=1-ss(.62,.76,lum); full=mix(full,hexc('#f0a860'),.40*glowy*dim*ba); full=mix(full,hexc('#26284a'),.46*np.exp(-np.clip(Y-(gy(TIK)-203),0,999)/16)*((np.abs(X-TIK+23)<184)&(Y>gy(TIK)-203))*dim*ba); full=mix(full,hexc('#26284a'),.5*np.exp(-np.clip(Y-(gy(DOM)-186),0,999)/22)*((np.abs(X-DOM)<R)&(Y>gy(DOM)-186))*dim*ba)
al=np.maximum(a,ba); ref=mix(np.broadcast_to(hexc('#6b7a72'),full.shape),full,al); fat=blur(al,3)
rough_=paint(ref,[(20,.0,5),(10,.02,4),(5,.045,3.2),(3,.06,2.8)],2,where=fat); fine=paint(ref,[(6,.0,2.4),(3,.03,2.4),(1.9,.03,2.2)],3,.7,.45,where=blur(ba,6)); art=mix(rough_,fine,blur(ba,1.2))
# what the lamps light keeps its colour after dark: insides fully, walls and ground near a lamp a little
inside=(lum>.52)&(((np.abs(X-TIK+75)<114)&(np.abs(Y-gy(TIK)+116)<53))|((np.abs(X-TIK-105)<28)&(np.abs(Y-gy(TIK)+81)<77))|((np.abs(X-TIK+86)<62)&(np.abs(Y-gy(TIK)+274)<37))|((np.abs(X-DOM)<32)&(np.abs(Y-gy(DOM)+77)<75))|((np.abs(np.abs(X-DOM)-100)<16)&(np.abs(Y-gy(DOM)+97)<16))|((X>DOM+20)&(X<DOM+95)&(Y<gy(DOM)-196)&(lum>.55))|((np.abs(X-TIK+240)<11)|(np.abs(X-TIK-202)<11))&(np.abs(Y-gy(TIK)+177)<14))
lt=np.maximum(blur(inside.astype(np.float32)*ba,1),.42*glowy*al*(Y<gy(TIK)+70)); rgba(art,lt).save('../../public/walk/lamps2.webp',quality=82,method=6)
im=rgba(art,al*ss(4300,4400,X)); dr=ImageDraw.Draw(im); drift=fbm(300*Q,60*Q,410,3); door=lambda x:min(abs(x-TIK),abs(x-DOM))
def blade(dr,x,y,g0,c,h=None):
    h=h or 1080*(.006+.034*g0**1.2)*r.uniform(.5,1.3); lean=h*(.28+r.normal(0,.22)); A,b=P(x,y); dr.line([(A,b),(A+lean*.35*Q,b-h*.6*Q),(A+lean*Q,b-h*Q)],fill=tuple((np.clip(c,0,1)*255).astype(int))+(255,),width=max(1,int(1+2.6*g0*r.uniform(.5,1.3))),joint='curve'); return A+lean*Q,b-h*Q
def pine(cx,h,seed):
    """A tall pine close by, dark, with the moon on one side"""
    q=np.random.default_rng(seed); b=gy(cx)+10; dr.line([P(cx,b),P(cx,b-h*.9)],fill=C('#3b3446'),width=int(7*Q))
    for t in np.linspace(.10,1,int(h/5.2)):
        w=h*.215*(1-t)**.85+2; y=b-h*t
        for _ in range(int(w*1.5)+5): x=cx+q.uniform(-1,1)*w; d=abs(x-cx)/w; X_,Y_=P(x,y+d*w*.34+q.uniform(-2,2)); l=q.uniform(4,10); c=C(['#2c4a54','#35565a','#27404c'][q.integers(3)],q.uniform(.85,1.15)) if x<cx+w*.45 or q.random()<.5 else C('#8d9cbd',q.uniform(.7,1)); sgn=1 if x>cx else -1; dr.line([(X_,Y_),(X_+sgn*l*Q*.7,Y_+l*Q*.42)],fill=c,width=int(2.2*Q))
for x,h,sd in ((4560,250,1),(4648,190,2),(4506,150,3),(5530,285,4),(5612,205,5),(6000,170,6),(6084,300,7),(7010,250,8),(7094,330,9),(7168,210,10)): pine(x,h,sd)
for g0 in np.sort(r.random(35000)**1.2):
    x=r.uniform(4330,X1); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min((x-X0)*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q))
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    c=art[yi,xi]*r.uniform(.72,1.12); w=np.exp(-(door(x)/190)**2-(g0/.16)**2); z=r.random()
    if z<.4*w: c=c*.35+hexc('#e9b96c')*.6
    elif z<.4*w+.20*np.exp(-g0*3.2)+.02: c=c*.45+hexc('#a9bade')*.5*(1-.45*g0)
    tx,ty=blade(dr,x,y,g0,c)
    if g0>.08 and drift[yi,xi]>.55 and r.random()<.07: z=1080*(.0009+.0019*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#c9cdea','#f4efe6','#aebbe6'][r.integers(3)])*(1-.38*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((cc*255).astype(int))+(255,))
im.save('../../public/walk/ground2.webp',quality=84,method=6,alpha_quality=92)
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(4400):
    x=r.uniform(4400,X1); y=gy(x)+r.uniform(21,30)
    if abs(x-TIK-105)<36 or abs(x-DOM)<40 or np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)<=.1: continue
    blade(td,x,y,.05,hexc(['#6f8456','#5d7452','#8f9558','#8d9cbd'][r.integers(4)])*.7,r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft2.webp',quality=82,method=6)
