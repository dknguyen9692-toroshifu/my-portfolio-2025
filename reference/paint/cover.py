"""Inside the studio: him at his desk by the window at dawn, for the Microsoft AI cover. python3 cover.py"""
from kit import *
import kit, people
Q=1.25; X,Y=setup(1920*Q,1080*Q); X=X/Q; Y=Y/Q; r=np.random.default_rng(4); W0=(905,120,1725,742)
view=Image.new('RGBA',(1500,1080))
for n,y,x in (('sky',0,480),('clouds',0,470),('m1',470,500),('m2',560,610),('m3',640,760),('hill',730,1080)):
    im=Image.open(f'../../public/walk/{n}.webp').convert('RGBA'); view.alpha_composite(im.resize((int(im.width/1.25),int(im.height/1.25)),Image.LANCZOS),(0,y),(x,0))
vw=int((W0[2]-W0[0])*Q); vh=int((W0[3]-W0[1])*Q); view=view.crop((60,150,60+int(850*vw/vh),1000)).resize((vw,vh),Image.LANCZOS)
wall=ramp(Y/1080,[(0,'#1d2038'),(.55,'#282a48'),(.84,'#25263f'),(1,'#1a1b30')]); pl=(X//46).astype(int); wall=wall*(1+.10*(np.random.default_rng(2).random(200)[pl]-.5))[...,None]; wall=mix(wall,hexc('#14162a'),np.exp(-((X%46)/1.4))*.7*(Y<880))
fl=Y>880; board=((Y-880)/(34+(Y-880)*.12)).astype(int); wall=np.where(fl[...,None],hexc('#3a2f3c')*(1+.2*(np.random.default_rng(3).random(40)[board.clip(0,39)]-.5))[...,None],wall)
wall=mix(wall,hexc('#c98f9a'),.34*np.exp(-(((X-1300-(Y-880)*.2)/520)**2)-((Y-985)/90)**2)*fl)                # dawn on the floor
im=Image.fromarray((np.clip(wall,0,1)*255).astype(np.uint8)).convert('RGBA'); D=ImageDraw.Draw(im); C=lambda s,k=1.,a=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(a,)
S=lambda *v:tuple(q*Q for q in v); box=lambda x0,y0,x1,y1,c,k=1.,rad=0:D.rounded_rectangle(S(x0,y0,x1,y1),rad*Q,fill=C(c,k)); ln=lambda p,c,w,k=1.:D.line([S(*q) for q in p],fill=C(c,k),width=int(w*Q),joint='curve'); pg=lambda p,c,k=1.:D.polygon([S(*q) for q in p],fill=C(c,k)); el=lambda x,y,a,b,c,k=1.:D.ellipse(S(x-a,y-b,x+a,y+b),fill=C(c,k))
box(W0[0]-26,W0[1]-26,W0[2]+26,W0[3]+20,'#4a3f4c'); im.paste(view,(int(W0[0]*Q),int(W0[1]*Q)))
for x in (W0[0]+273,W0[0]+547): box(x-7,W0[1],x+7,W0[3],'#4a3f4c'); ln([(x+7,W0[1]),(x+7,W0[3])],'#e9b98f',2)
box(W0[0],W0[1]+190,W0[2],W0[1]+203,'#4a3f4c'); ln([(W0[0],W0[1]+190),(W0[2],W0[1]+190)],'#e9b98f',2); ln([(W0[0]-26,W0[1]-26),(W0[2]+26,W0[1]-26)],'#5e5160',4); box(W0[0]-44,W0[3]+8,W0[2]+44,W0[3]+26,'#6a5560'); ln([(W0[0]-44,W0[3]+8),(W0[2]+44,W0[3]+8)],'#efc09a',2.5)
for x,y,w,h,a in ((770,250,62,48,-2),(764,322,52,66,2),(828,330,40,52,-3),(1772,240,58,74,2),(1778,336,64,46,-2)):    # sketches pinned to the wall
    c=np.array([x+w/2,y+h/2]); t=np.radians(a); q=[tuple(c+np.array([u*np.cos(t)-v*np.sin(t),u*np.sin(t)+v*np.cos(t)])) for u,v in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))]; pg(q,'#cbb9a8',.9)
    for k in range(3): ln([(x+9,y+13+k*11),(x+w-10-k*7,y+13+k*11)],'#8d7480',2.4)
# desk, screen, lamp, books, a plant
box(812,806,1862,830,'#7d5a4c'); ln([(812,806),(1862,806)],'#e2a87c',3); box(836,830,852,1000,'#54404a'); box(1822,830,1838,1000,'#54404a')
box(1100,560,1500,782,'#1b1d30',1,9); box(1112,572,1488,770,'#a9bfd0',1,4); box(1112,572,1488,594,'#7f98b4',1,4); box(1112,594,1180,770,'#92abc3')
for k,(w,c) in enumerate(((210,'#5f7ea6'),(150,'#e2b36b'),(250,'#5f7ea6'),(118,'#c98a8f'),(188,'#5f7ea6'))): box(1200,612+k*30,1200+w,626+k*30,c,1,4)
box(1284,782,1316,800,'#1b1d30'); box(1244,798,1356,807,'#1b1d30',1,3)
ln([(1652,804),(1690,690),(1632,612)],'#2c2a3e',7); el(1690,690,8,8,'#2c2a3e'); box(1616,798,1692,807,'#2c2a3e',1,4); pg([(1652,592),(1622,632),(1560,630),(1604,570)],'#c98a4a'); pg([(1622,632),(1560,630),(1566,638),(1618,640)],'#ffe9b0')
for k,(h,c) in enumerate(((78,'#8f5a5c'),(92,'#5f7390'),(70,'#7d8a6c'),(86,'#b58a56'),(74,'#6d5c80'))): box(1722+k*18,806-h,1738+k*18,806,c,.95)
box(900,762,948,806,'#a8644e',1,5)
for k in range(22): a=r.uniform(-1.15,1.15); L=r.uniform(50,112); ln([(924,764),(924+np.sin(a)*L*.55,764-np.cos(a)*L*.7),(924+np.sin(a)*L,764-np.cos(a)*L*.86)],['#4f6f5c','#6a8866','#8d9a68'][r.integers(3)],6)
box(1000,778,1026,806,'#d9cbbb',1,4)
ref=np.asarray(im.convert('RGB')).astype(np.float32)/255
people.OUTPX,people.SS=int(700*Q),2; people.T=people.OUTPX*2; him=people.back(); ox,oy=.48*people.OUTPX,1.10*people.OUTPX                 # seated: seen to the waist over the chair's back
def put(ref,spr,x,y,clip=None):
    l=Image.new('RGBA',(kit.W,kit.H)); l.paste(spr,(int(x*Q-ox),int(y*Q-oy))); a=np.asarray(l).astype(np.float32)/255; m=a[...,3]; m=m*(Y<clip) if clip else m; return mix(ref,a[...,:3]*np.array([.86,.80,.90],np.float32),m)
hb=1288; ref=put(ref,him,hb,1176,905)
im=Image.fromarray((np.clip(ref,0,1)*255).astype(np.uint8)).convert('RGBA'); D=ImageDraw.Draw(im)
box(hb-122,792,hb+122,936,'#41384c',1,34); D.arc(S(hb-122,792,hb+122,846),180,360,fill=C('#d9a27c'),width=4); box(hb-10,936,hb+10,1020,'#2a2536'); ln([(hb-74,1040),(hb,1016),(hb+74,1040)],'#2a2536',11)
ref=np.asarray(im.convert('RGB')).astype(np.float32)/255
people.OUTPX,people.SS=int(430*Q),2; people.T=people.OUTPX*2
for w,x,y,k in (('red',1010,1018,'rear'),('sable',1586,1030,'sit')):
    d=people.corgi(w,k); d=d.transpose(Image.FLIP_LEFT_RIGHT) if k=='sit' else d; ox,oy=(.30 if k!='sit' else .32)*people.OUTPX,.39*people.OUTPX; ref=ref*(1-.5*np.exp(-((X-x)/80)**2-((Y-y)/12)**2))[...,None]; ref=put(ref,d,x,y)
g=lambda x,y,sx,sy:np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2); inside=1-.75*blur(((X>W0[0])&(X<W0[2])&(Y>W0[1])&(Y<W0[3])).astype(np.float32),46*Q)
ref=ref+(hexc('#ffb765')-ref*.4)*(.50*g(1590,700,240,170)*inside)[...,None]+hexc('#ffca86')*(.30*g(1592,790,150,60))[...,None]; ref=mix(ref,hexc('#e6a48e'),.13*g(1310,430,760,560)*inside); ref=mix(ref,hexc('#14162b'),np.clip(.62-X/1500,0,.62))
big=paint(ref,[(24,.0,5),(12,.02,4),(6,.04,3.2),(3.2,.045,2.8)],2); fine=paint(ref,[(5,.0,2.4),(2.6,.028,2.4),(1.7,.03,2)],3,.7,.45); k=blur(np.clip(((np.abs(X-1330)<520)&(Y>540)).astype(np.float32),0,1),30); out=mix(big,fine,.25+.75*k)
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).resize((1920,1080),Image.LANCZOS).save('../../public/walk/cover-studio.webp',quality=84,method=6)
