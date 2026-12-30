"""Inside the late counter (TikTok) and the observatory (Domino AI): the painted covers. python3 rooms.py counter|observatory"""
import sys
from kit import *
import kit, people
from pv import pv
WHICH=sys.argv[1]; Q=1.25; X,Y=setup(1920*Q,1080*Q); X=X/Q; Y=Y/Q; r=np.random.default_rng(4)
C=lambda s,k=1.,a=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(a,); S=lambda *v:tuple(q*Q for q in v)
g=lambda x,y,sx,sy:np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2)
FLOOR=900 if WHICH=='observatory' else 930
wall=ramp(Y/1080,[(0,'#1d2038'),(.55,'#282a48'),(.84,'#25263f'),(1,'#1a1b30')]); pl=(X//46).astype(int)
if WHICH!='observatory': wall=wall*(1+.10*(np.random.default_rng(2).random(200)[pl]-.5))[...,None]; wall=mix(wall,hexc('#14162a'),np.exp(-((X%46)/1.4))*.7*(Y<FLOOR))
fl=Y>FLOOR; board=((Y-FLOOR)/(34+(Y-FLOOR)*.12)).astype(int); wall=np.where(fl[...,None],hexc('#352d40')*(1+.2*(np.random.default_rng(3).random(40)[board.clip(0,39)]-.5))[...,None],wall)
im=Image.fromarray((np.clip(wall,0,1)*255).astype(np.uint8)).convert('RGBA'); D=ImageDraw.Draw(im)
box=lambda x0,y0,x1,y1,c,k=1.,rad=0:D.rounded_rectangle(S(x0,y0,x1,y1),rad*Q,fill=C(c,k)); ln=lambda p,c,w,k=1.:D.line([S(*q) for q in p],fill=C(c,k),width=int(w*Q),joint='curve'); pg=lambda p,c,k=1.:D.polygon([S(*q) for q in p],fill=C(c,k)); el=lambda x,y,a,b,c,k=1.:D.ellipse(S(x-a,y-b,x+a,y+b),fill=C(c,k))
def look(cam,crop,x0,y0,x1,y1):
    pv(cam,f'out/look-{WHICH}.png'); v=Image.open(f'out/look-{WHICH}.png').convert('RGB').crop(crop).resize((int((x1-x0)*Q),int((y1-y0)*Q)),Image.LANCZOS); return v
def tube(p,q,w0,w1,c,k=1.): v=np.array(q,float)-np.array(p); nn=np.array([-v[1],v[0]])/np.hypot(*v); pg([tuple(np.array(p)+nn*w0),tuple(np.array(q)+nn*w1),tuple(np.array(q)-nn*w1),tuple(np.array(p)-nn*w0)],c,k)
def sprite(ref,make,size,x,y,ox,oy,clip=None,tint=(.80,.77,.90),flip=False,shadow=True):
    people.OUTPX,people.SS=int(size*Q),2; people.T=people.OUTPX*2; s=make(); s=s.transpose(Image.FLIP_LEFT_RIGHT) if flip else s; l=Image.new('RGBA',(kit.W,kit.H)); l.paste(s,(int(x*Q-ox*people.OUTPX),int(y*Q-oy*people.OUTPX))); a=np.asarray(l).astype(np.float32)/255; m=a[...,3]*(Y<clip if clip else 1)
    if shadow: ref=ref*(1-.5*np.exp(-((X-x)/(size*.19))**2-((Y-y)/12)**2))[...,None]
    return mix(ref,a[...,:3]*np.array(tint,np.float32),m)
arr=lambda:np.asarray(im.convert('RGB')).astype(np.float32)/255
if WHICH=='cabin':
    import pv2; pv2.pv(8250,'out/look-cabin.png',.8)
    v=Image.open('out/look-cabin.png').convert('RGB').crop((300,440,1470,960)); A=(800,196,1920,694); im.paste(v.resize((int((A[2]-A[0])*Q),int((A[3]-A[1])*Q)),Image.LANCZOS),tuple(int(q*Q) for q in A[:2]))
    box(776,170,1920,200,'#4d4456'); box(776,170,806,716,'#4d4456'); ln([(806,200),(806,694)],'#ffd695',2.6); [box(x-6,196,x+6,700,'#4d4456') for x in (1100,1400)]; [ln([(x+7,200),(x+7,694)],'#ffd695',1.8) for x in (1100,1400)]
    box(1424,214,1960,560,'#3a3148',1,8); box(1436,226,1960,548,'#262a48',1,4)                                                   # the board: a tangle on its left, one clear line of sight on its right
    k=np.random.default_rng(8)
    for q in range(9): t=np.linspace(0,1,50); p=k.uniform(0,6.28,4); ln(list(zip(1440+t*150+16*np.sin(t*14+p[0]),386+130*np.sin(t*(5+q*.7)+p[1])*np.sin(np.pi*np.clip(t*1.08,0,1))**.5*(1-.5*t))),['#8d93b8','#8d93b8','#c4705c'][q%3],2)
    N=[(1600,386),(1668,306),(1672,462),(1742,386),(1812,296),(1816,478),(1884,386),(1950,310),(1950,470)]
    for a,b in ((0,1),(0,2),(1,3),(2,3),(1,4),(3,4),(3,5),(2,5),(4,6),(5,6),(4,7),(6,7),(6,8),(5,8)): ln([N[a],N[b]],'#c9b48a',2.6)
    for q,(x,y) in enumerate(N): el(x,y,16,16,'#262a48'); el(x,y,12.5,12.5,'#d9604a' if q==5 else '#ffe0a0'); el(x-3,y-4,4.5,4.5,'#ff9d84' if q==5 else '#fff6dc')
    box(760,694,1920,734,'#8a5d4a'); ln([(760,694),(1920,694)],'#ffcf95',3.4); box(784,734,1920,FLOOR,'#46384a'); [ln([(x,736),(x,FLOOR)],'#362c3e',2) for x in np.arange(830,1920,58)]
    for q,x in enumerate(np.arange(1440,1910,44)): z=(-13,15)[q%4==1]; box(x-13,680,x+13,696,'#2c2a3e',1,3); ln([(x,686),(x+z,592)],'#9aa3bd',6); ln([(x+z*.78,612),(x+z,592)],['#c4634c','#5f8f86','#7d8db5'][q%3],9); el(x+z,590,7,7,['#c4634c','#5f8f86','#7d8db5'][q%3])     # the levers
    for x,c in ((872,'#d9c8b4'),): box(x,662,x+32,694,c,1,6); ln([(x+4,666),(x+28,666)],'#5d4038',4)
    pg([(930,694),(1050,694),(1040,682),(944,682)],'#efe2cf'); ln([(956,688),(1026,688)],'#8d7f86',2)
    ref=arr(); ref=sprite(ref,people.back,640,1226,1012,.48,1.10); ref=sprite(ref,lambda:people.corgi('red','rear'),400,1000,1036,.30,.39); ref=sprite(ref,lambda:people.corgi('sable','sit'),400,1500,1032,.30,.39,flip=True)
    warm=[(1150,520,330,200,.20),(1000,960,330,60,.34),(1720,386,240,150,.08),(790,450,120,260,.16)]
elif WHICH=='counter':
    A=(860,214,1920,704); im.paste(look(5000,(560,470,1728,1010),*A),S(A[0],A[1]).__class__(int(v) for v in S(A[0],A[1])))
    for i,x in enumerate(np.arange(852,1920,62)):                                    # the awning, seen from inside
        c='#8d4138' if i%2 else '#a99c97'; pg([(x+6,214),(x+68,214),(x+62,268),(x,268)],c); D.pieslice(S(x,250,x+62,288),0,180,fill=C(c,.94))
    box(824,176,1920,216,'#4a3f4c'); ln([(824,216),(1920,216)],'#6a5560',2); box(824,176,862,716,'#4a3f4c'); ln([(862,268),(862,704)],'#c79a78',2.4)
    for x,y in ((1010,352),(1408,330),(1760,360)):                                   # paper lanterns
        ln([(x,216),(x,y-38)],'#2c2a3e',2.4); el(x,y,31,34,'#ffc06a'); el(x,y+4,24,24,'#ffe0a0'); [ln([(x-np.sqrt(max(0,1-(q/34)**2))*31,y+q),(x+np.sqrt(max(0,1-(q/34)**2))*31,y+q)],'#d98c48',1.6) for q in (-20,-10,0,10,20)]; box(x-12,y-39,x+12,y-31,'#2c2a3e'); box(x-12,y+31,x+12,y+38,'#2c2a3e')
    for yy in ():                                                         # shelves on the near wall
        box(706,yy,816,yy+9,'#6d4b48'); ln([(706,yy),(816,yy)],'#b98563',1.8); x=714
        while x<800: w=r.uniform(13,21); h=r.uniform(26,58); box(x,yy-h,x+w,yy,['#8d4f44','#54678a','#b9a890','#6d7a5c','#80495a','#66597c','#a97c46'][r.integers(7)],.9,3); x+=w+3
    box(800,700,1920,738,'#8a5d4a'); ln([(800,700),(1920,700)],'#f0b985',3.4); box(822,738,1920,FLOOR,'#43343f'); [ln([(x,740),(x,FLOOR)],'#33293a',2) for x in np.arange(868,1920,58)]
    box(1430,560,1676,694,'#1b1d30',1,9); box(1440,569,1666,686,'#26304e',1,4); box(1392,690,1714,703,'#2b2d44',1,5)                                  # a conversation on the screen
    box(1560,582,1652,604,'#6f8fc4',1,10); box(1454,613,1604,650,'#e9dcc6',1,11); [ln([(1466,625+q),(1590-q*3,625+q)],'#8d7f86',3) for q in (0,12)]; box(1584,659,1652,679,'#6f8fc4',1,9)
    box(956,622,1040,698,'#5d6a80',1,16); ln([(956,646),(922,628)],'#5d6a80',11); ln([(972,622),(984,596),(1012,596),(1024,622)],'#3d475c',6); box(984,612,1012,622,'#3d475c',1,3); ln([(962,634),(962,684)],'#a9b6cc',3)
    for x,c in ((1078,'#d9c8b4'),(1760,'#d9c8b4'),(1806,'#8a5148')): box(x,668,x+32,700,c,1,6); ln([(x+4,672),(x+28,672)],'#5d4038',4)
    ref=arr(); hb=1238; ref=sprite(ref,people.back,640,hb,1012,.48,1.10); 
    ref=sprite(ref,lambda:people.corgi('sable','rear'),400,1560,1030,.30,.39); ref=sprite(ref,lambda:people.corgi('red','sit'),400,1010,1036,.30,.39)
    warm=[(1010,352,190,170,.42),(1408,330,190,170,.40),(1760,360,190,170,.42),(1300,700,520,70,.18),(1550,630,150,90,.10)]
else:
    c0=(1420,610); R=1010
    ang=np.arctan2(c0[1]-Y,X-c0[0]); rr=np.hypot((X-c0[0])/1.25,(Y-c0[1])*1.02)
    a0=arr(); dome=ramp(np.clip(Y/620,0,1),[(0,'#24284a'),(1,'#313457')]); rib=np.exp(-((((X-1420)/(260+1.05*np.clip(700-Y,0,700)**.5*18)*6)%1-.5)/.035)**2); a0=mix(a0,dome,(Y<640).astype(np.float32)); a0=mix(a0,hexc('#1b1e39'),rib*.65*(Y<640))
    for i in range(12): pass
    im=Image.fromarray((np.clip(a0,0,1)*255).astype(np.uint8)).convert('RGBA'); D=ImageDraw.Draw(im)
    box(0,632,1920,664,'#3d3f60'); ln([(0,632),(1920,632)],'#7f8ab4',2.4)
    for q in range(6): yy=664+q*40; ln([(0,yy),(1920,yy)],'#1f213a',2); [ln([(x,yy),(x,min(FLOOR,yy+40))],'#1f213a',2) for x in np.arange(40 if q%2 else 92,1920,104)]
    slit=[(1196,640),(1206,420),(1238,200),(1292,0),(1616,0),(1668,200),(1698,420),(1706,640)]; pg([(x+(-16 if x<1450 else 16),y) for x,y in slit],'#4b4f78')
    v=look(5200,(790,40,1378,941),1190,-160,1712,640); m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon([S(*q) for q in slit],fill=255); l=Image.new('RGBA',im.size); l.paste(v,(int(1190*Q),int(-160*Q))); im.paste(l,(0,0),m); D=ImageDraw.Draw(im); ln(slit[:4],'#a9b6dd',2.6)
    pg([(1478,FLOOR+44),(1596,FLOOR+44),(1568,700),(1506,700)],'#3a3d5c'); ln([(1506,700),(1478,FLOOR+44)],'#8f9ac4',2.6); el(1537,690,46,46,'#2c2f4c')                              # the great telescope on its pier
    tube((1378,806),(1650,300),34,46,'#565c86'); tube((1628,341),(1688,230),56,58,'#6a719c'); tube((1682,241),(1692,222),62,62,'#b98f5c'); tube((1352,854),(1384,795),20,24,'#3a3d5c'); tube((1330,866),(1358,846),11,14,'#b98f5c'); ln([(1346,794),(1604,314)],'#bcc7ea',4); tube((1420,836),(1520,652),9,9,'#3f4468')
    for z in (.28,.62): p=np.array((1378,806))*(1-z)+np.array((1650,300))*z; q=np.array((1650-1378,300-806.))/574*6; tube(tuple(p-q),tuple(p+q),42,42,'#b98f5c')
    el(1537,690,20,20,'#b98f5c')
    x0,yb=1722,FLOOR+22; box(x0,470,x0+9,yb,'#5e4a50'); box(1920,470,1929,yb,'#5e4a50')                                     # the crates that get used again
    for q,yy in enumerate((yb-14,yb-124,yb-234,yb-344)):
        box(x0,yy,1920,yy+10,'#7a5d56'); ln([(x0,yy),(1920,yy)],'#c79a78',2)
        for i in range(2):
            x=x0+16+i*92; c=['#8f6b4a','#5f7390','#83594a','#6d785e','#94784e','#6c5e80'][(q*3+i*2)%6]
            box(x,yy-82,x+82,yy,c); [ln([(x+3,yy-82+z),(x+79,yy-82+z)],c,2.4,.7) for z in (27,54)]; [ln([(x+z,yy-80),(x+z,yy-2)],c,4,.78) for z in (6,76)]; box(x+22,yy-60,x+60,yy-36,'#d9cbb8'); ln([(x+28,yy-52),(x+54,yy-52)],'#6f6a80',2.4); ln([(x+28,yy-44),(x+46,yy-44)],'#6f6a80',2.4)
    box(884,768,1066,784,'#7a5648'); ln([(884,768),(1066,768)],'#f0b985',3); [box(x,784,x+10,FLOOR+20,'#54404a') for x in (896,1044)]     # a little desk with a lamp and a chart
    ln([(918,766),(934,690),(906,640)],'#7a7fa6',6); pg([(918,622),(894,656),(852,654),(884,606)],'#c98a4a'); pg([(894,656),(852,654),(856,661),(891,664)],'#ffe9b0'); box(898,761,942,768,'#2c2a3e',1,3); pg([(956,766),(1050,766),(1040,752),(968,752)],'#d9cbb8'); 
    ref=arr(); ref=sprite(ref,people.back,470,1216,978,.48,1.10); ref=sprite(ref,lambda:people.corgi('red','rear'),340,1090,1012,.30,.39); ref=sprite(ref,lambda:people.corgi('sable','sit'),340,1650,1020,.30,.39,flip=True)
    warm=[(880,720,230,150,.52),(872,690,80,70,.35),(1000,930,300,70,.20),(1816,760,150,240,.10)]
for x,y,sx,sy,k in warm: ref=ref+(hexc('#ffb765')-ref*.4)*(k*g(x,y,sx,sy))[...,None]
if WHICH=='observatory': ref=ref+hexc('#8fa4dc')*(.13*g(1450,930,360,80)+.05*g(1300,700,420,300))[...,None]
ref=mix(ref,hexc('#14162b'),np.clip(.62-X/1350,0,.62))
big=paint(ref,[(24,.0,5),(12,.02,4),(6,.04,3.2),(3.2,.045,2.8)],2); fine=paint(ref,[(5,.0,2.4),(2.6,.028,2.4),(1.7,.03,2)],3,.7,.45); k=blur((X>700).astype(np.float32),30); out=mix(big,fine,.2+.8*k)
o=Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).resize((1920,1080),Image.LANCZOS); o.save(f'../../public/walk/cover-{WHICH}.webp',quality=84,method=6); o.save(f'out/{WHICH}.jpg')
