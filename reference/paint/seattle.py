"""The rainy stretch of the ridge, 11900 to 16950: grad school, inside sales, undergrad, and arriving in Seattle. python3 seattle.py"""
import json
from kit import *
import kit
Q=1.5; X0,X1,Y0=11900,16950,470; UWG,SALES,UWU,SEA=12600,13750,14850,15950; r=np.random.default_rng(83)
X,Y=setup((X1-X0)*Q,(1080-Y0)*Q); u=np.arange(kit.W)/Q+X0; X=X/Q+X0; Y=Y/Q+Y0
P=lambda x,y:((x-X0)*Q,(y-Y0)*Q)
old=json.load(open('data/ground3.json'))[:601]; ox=np.arange(601)*20; near_=float(old[-1])
crest=899+14*np.sin((u-11900)/480+1.2)+7*np.sin(u/203)+3*np.sin(u/67); k=ss(12000,12300,u); crest=crest*k+np.interp(u,ox,old)*(1-k)
for x,w in ((UWG,290),(SALES+40,290),(UWU,330),(SEA,300)): m=1-ss(w-20,w+150,np.abs(u-x)); crest=crest*(1-m)+np.interp(x,u,crest)*m
gy=lambda x:float(np.interp(x,u,crest))
json.dump(old+[round(gy(x),1) for x in range(12020,X1+1,20)],open('data/ground4.json','w'))
g=np.clip((Y-crest[None])/200,0,1); a=np.clip((Y-crest[None])*Q+.5,0,1).astype(np.float32); n=fbm(330*Q,120*Q,720)
gold=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#d5b468'),(.10,'#a49d5c'),(.35,'#677c53'),(.7,'#405c4d'),(1,'#2c4549')]); wetg=ramp(np.clip(g+.5*(n-.5),0,1),[(0,'#9aab8a'),(.10,'#6f8d6b'),(.35,'#4c6f5c'),(.7,'#355654'),(1,'#284347')])
wetg=mix(wetg,hexc('#d5dcd6'),np.exp(-g*24)*.40); land=mix(gold,wetg,ss(11960,12760,X+90*(n-.5)))
pm=Image.new('L',(kit.W,kit.H),0); pd=ImageDraw.Draw(pm)
for x in np.arange(X0-20,X1,3): ry=6.5+1.8*np.sin(x/47)+1.2*np.sin(x/19); y=gy(x)+14+3*np.sin(x/140); pd.ellipse((*P(x-22,y-ry),*P(x+22,y+ry)),fill=255)
pa=blur(np.asarray(pm).astype(np.float32)/255,3)*a; land=mix(land,mix(ramp(g,[(0,'#f0cd97'),(.25,'#cda583'),(1,'#7c6c68')]),ramp(g,[(0,'#b9b2a6'),(.25,'#968f8a'),(1,'#5c6468')]),ss(12000,12600,X)),pa*.84)
pud=np.zeros(X.shape,np.float32)                                                                                          # puddles, holding the sky
for x in np.arange(12420,16850,97): 
    x+=r.uniform(-36,36); w=r.uniform(16,46); pud=np.maximum(pud,np.clip(1.25-np.sqrt(((X-x)/w)**2+((Y-gy(x)-15-r.uniform(-2,3))/(w*.085+1.2))**2)+(fbm(14*Q,5*Q,33,2)-.5)*.5,0,1))
pud=ss(.18,.34,pud)*a; land=mix(land,ramp(np.clip((Y-crest[None])/30,0,1),[(0,'#c3ced2'),(1,'#7f949f')]),pud*.80)
for x,w in ((UWG,240),(SALES-10,190),(UWU-20,150)): land=mix(land,hexc('#33484f'),.34*np.exp(-np.clip(np.abs(X-x)-w,0,999)/26)*ss(2,16,Y-crest[None])*np.exp(-np.clip(Y-crest[None]-8,0,999)/38)*(1-.6*pud))
B=Image.new('RGBA',(kit.W,kit.H),(0,0,0,0)); D=ImageDraw.Draw(B)
C=lambda s,k=1.,al=255:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(al,)
def poly(p,c,k=1.,al=255): D.polygon([P(*q) for q in p],fill=C(c,k,al))
def box(x0,y0,x1,y1,c,k=1.,al=255,rad=0): D.rounded_rectangle((*P(x0,y0),*P(x1,y1)),rad*Q,fill=C(c,k,al))
def stroke(p,c,w,k=1.,al=255): D.line([P(*q) for q in p],fill=C(c,k,al),width=max(1,int(w*Q)),joint='curve')
def el(x,y,rx,ry,c,k=1.): D.ellipse((*P(x-rx,y-ry),*P(x+rx,y+ry)),fill=C(c,k))
def lit(x0,y0,x1,y1,top='#ffdf9a',bot='#f3b260',k=.12):
    for i in range(30): t=i/30; box(x0,y0+(y1-y0)*t,x1,y0+(y1-y0)*(t+1/30)+.6,top if t<.5 else bot,1-k*abs(t-.4))

def blossom(x,y,rr,c): el(x,y,rr,rr*.9,c,.86); el(x+rr*.18,y-rr*.22,rr*.62,rr*.55,c,1.08)

def glass(x0,y0,x1,y1,top='#8ea5b1',bot='#c6d1d2',arch=0):
    """A pane with the grey sky in it"""
    for i in range(int(y1-y0)+1): c=ramp(np.array(i/(y1-y0)),[(0,top),(1,bot)]); D.rectangle((*P(x0,y0+i),*P(x1,min(y1,y0+i+1.2))),fill=tuple((c*255).astype(int))+(255,))
    if arch: xs=np.linspace(-1,1,17); w=(x1-x0)/2; cx=(x0+x1)/2; poly([(x0,y0+.5)]+[(cx+q*w,y0-arch*(1-abs(q)**1.7)) for q in xs]+[(x1,y0+.5)],top)
def lancet(cx,y0,y1,w,arch,frame='#cdbfae',bars=1):
    xs=np.linspace(-1,1,21); W2=w/2+7; poly([(cx-W2,y1+4)]+[(cx+q*W2,y0-(arch+9)*(1-abs(q)**1.7)) for q in xs]+[(cx+W2,y1+4)],frame); glass(cx-w/2,y0,cx+w/2,y1,arch=arch)
    for i in range(1,bars+1): q=-1+2*i/(bars+1); stroke([(cx+q*w/2,y1),(cx+q*w/2,y0-arch*(1-abs(q)**1.7))],'#6e7480',2.6)
    for yy in np.arange(y1-26,y0-2,-26): stroke([(cx-w/2,yy),(cx+w/2,yy)],'#6e7480',1.7)
def stone(x0,y0,x1,y1,c,h=13,wd=30):
    box(x0,y0,x1,y1,c)
    for q,yy in enumerate(np.arange(y0,y1,h)):
        for x in np.arange(x0-(wd/2 if q%2 else 0),x1,wd): box(max(x0,x),yy,min(x1,x+wd-1),min(y1,yy+h-1),c,r.uniform(.93,1.06))
# --- grad school: a tall reading hall
s=UWG; by=gy(s)+7; WALL='#ab9a90'; TRIM='#d3c6b6'
stone(s-236,by-206,s+236,by-6,WALL)
poly([(s-250,by-204),(s+250,by-204),(s+222,by-262),(s-222,by-262)],'#566270'); [stroke([(s-250+q*500,by-205),(s-222+q*444,by-261)],'#566270',1.5,.84) for q in np.linspace(.03,.97,31)]; stroke([(s-222,by-262),(s+222,by-262)],'#dfe5e4',2.4); box(s-252,by-208,s+252,by-199,TRIM)
for m in (-1,1):
    for q in (112,166,220): x=s+m*q; lancet(x,by-160,by-98,27,17)
    for q in (139,193,243): x=s+m*q; box(x-7,by-206,x+7,by-6,TRIM,.93); poly([(x-9,by-206),(x+9,by-206),(x,by-236)],TRIM,.98); box(x-9,by-60,x+9,by-6,TRIM,.88)
stone(s-84,by-268,s+84,by-6,'#b5a498'); poly([(s-92,by-266),(s+92,by-266),(s,by-352)],'#b5a498'); poly([(s-98,by-262),(s,by-354),(s+98,by-262),(s+88,by-262),(s,by-342),(s-88,by-262)],TRIM)
for m in (-1,1): box(s+m*88-10,by-300,s+m*88+10,by-6,TRIM,.95); poly([(s+m*88-13,by-300),(s+m*88+13,by-300),(s+m*88,by-338)],TRIM)
lancet(s,by-222,by-112,104,62,TRIM,5); el(s,by-243,15,15,'#6e7480'); el(s,by-243,11.5,11.5,'#c7a7a2'); [stroke([(s,by-243),(s+13*np.cos(z),by-243+13*np.sin(z))],'#6e7480',1.8) for z in np.linspace(0,6.28,9)[:-1]]
xs=np.linspace(-1,1,21); poly([(s-46,by-6)]+[(s+q*46,by-62-32*(1-abs(q)**1.7)) for q in xs]+[(s+46,by-6)],TRIM); poly([(s-35,by-8)]+[(s+q*35,by-58-26*(1-abs(q)**1.7)) for q in xs]+[(s+35,by-8)],'#6d5a50'); stroke([(s,by-84),(s,by-8)],'#4c3f3c',2); [stroke([(s+q,by-66),(s+q,by-10)],'#5d4c45',1.3) for q in (-24,-12,12,24)]; [el(s+q,by-36,2.4,2.4,'#d5c7a6') for q in (-5,5)]
for i in range(3): box(s-62-i*9,by-8+i*4,s+62+i*9,by-3+i*4,TRIM,1-.05*i)
for x0,x1 in ((s-226,s-150),(s+150,s+226)): box(x0-5,by-84,x1+5,by-24,TRIM,.95); glass(x0,by-79,x1,by-29,'#a9bcc4','#dbe2df')
for i,(q,z) in enumerate(((-216,72),(-203,74),(-190,71),(-177,73),(-164,72),(-214,58),(-200,59),(-188,57),(-164,58),(-212,45),(-190,44),(-176,45))): box(s+q-4.5,by-z,s+q+4.5,by-z+9,['#f0d78e','#efa98f','#9fc4b4','#b9b4dc'][(i*5+i//4)%4],1,255,1)      # notes, sorted into themes
for q in (156,181,206): box(s+q,by-73,s+q+16,by-35,'#f7f5ee',1,255,2); box(s+q+2.5,by-70,s+q+13.5,by-61,'#8fa3b5'); [stroke([(s+q+3,by-57+z),(s+q+13-z*.4,by-57+z)],'#8f97a5',1.4) for z in (0,5,10)]; box(s+q+3,by-41,s+q+10,by-37.5,'#d9694c')
stroke([(s+173,by-54),(s+180,by-54)],'#d9694c',1.7); stroke([(s+198,by-54),(s+205,by-54)],'#d9694c',1.7)                                                                  # screens, linked into a flow
# --- inside sales: a brick loft, and the phone that never stopped
s=SALES; by=gy(s)+7
for q,yy in enumerate(np.arange(by-222,by-8,10.6)):
    for x in np.arange(s-196-(9 if q%2 else 0),s+176,18): box(max(s-196,x),yy,min(s+176,x+17),yy+9.6,'#8a645f',r.uniform(.87,1.12))
for i in range(4): x=s-196+i*93; poly([(x,by-222),(x,by-270),(x+93,by-222)],'#5e6b76'); poly([(x+5,by-226),(x+5,by-258),(x+66,by-226)],'#a9bac1'); stroke([(x,by-270),(x+93,by-222)],'#dfe5e4',2.2); stroke([(x+26,by-248),(x+26,by-225)],'#5e6b76',2)
box(s-204,by-226,s+184,by-217,'#c9bdb0'); box(s-202,by-10,s+182,by+4,'#77706f')
for i in range(6): x=s-182+i*60; box(x,by-206,x+44,by-172,'#4d5460'); glass(x+4,by-202,x+40,by-176); stroke([(x+22,by-202),(x+22,by-176)],'#4d5460',2)
box(s-184,by-158,s+16,by-18,'#4d5460'); glass(s-177,by-151,s+9,by-24,'#b5c4c8','#d8dfdc'); [stroke([(s-177+i*62,by-151),(s-177+i*62,by-24)],'#4d5460',3) for i in (1,2)]; stroke([(s-177,by-116),(s+9,by-116)],'#4d5460',2.4)
box(s-170,by-64,s-20,by-58,'#8d6b58'); [stroke([(s+q,by-58),(s+q,by-25)],'#6d5348',3.4) for q in (-162,-28)]; box(s-140,by-100,s-98,by-72,'#3f4652',1,255,3); box(s-136,by-96,s-102,by-76,'#8fb0bd'); stroke([(s-119,by-72),(s-119,by-64)],'#3f4652',4)
box(s-84,by-76,s-52,by-64,'#c2543f',1,255,4); [stroke([(s-78,by-84),(s-58,by-84)],'#c2543f',5)]; [el(s+q,by-81,5,4.5,'#c2543f') for q in (-80,-56)]; el(s-68,by-70,4.5,4,'#f0dfd0'); [stroke(list(zip(s-84-np.arange(9)*1.6,by-68+4*np.sin(np.arange(9)*1.5)+np.arange(9)*.6)),'#8f3a2c',1.5)]            # the desk phone
for q in (-162,-46): stroke([(s+q+4,by-25),(s+q+4,by-40),(s+q+20,by-40)],'#5b6470',3) if q==-162 else None
box(s-44,by-112,s+4,by-78,'#f3f1ea'); [box(s-40+i*10,by-82-h,s-34+i*10,by-82,'#8fa3b5' if i<3 else '#d9694c') for i,h in enumerate((6,11,9,20))]                                                         # the board, still short of its number
box(s+48,by-118,s+108,by-10,'#4d5460'); box(s+54,by-112,s+102,by-11,'#55798a'); glass(s+61,by-103,s+95,by-58); el(s+94,by-46,2.6,2.6,'#dfe5e4'); poly([(s+38,by-124),(s+118,by-124),(s+128,by-112),(s+28,by-112)],'#6b7f88'); stroke([(s+38,by-124),(s+118,by-124)],'#dfe5e4',2)
box(s+130,by-104,s+162,by-58,'#5b4a46',1,255,2); box(s+133,by-101,s+159,by-61,'#f0ece2'); poly([(s+139,by-70),(s+146,by-94),(s+153,by-70)],'#8fa3b5')
s=SALES+286; by=gy(s)+8; RED='#ba4f3c'                                                                                     # a phone booth, with the receiver left hanging
box(s-38,by-8,s+38,by+2,'#6b6a70'); box(s-35,by-176,s+35,by-6,RED); box(s-29,by-146,s+29,by-12,'#93a7ae'); glass(s-28,by-145,s+28,by-13,'#9db1b9','#d3dcda'); box(s-40,by-184,s+40,by-172,RED,.9); poly([(s-34,by-184),(s+34,by-184),(s+24,by-194),(s-24,by-194)],RED); stroke([(s-24,by-194),(s+24,by-194)],'#f2d9cd',2); box(s-28,by-168,s+28,by-153,'#f1e8dc')
stroke([(s-9,by-157),(s-9,by-160),(s-6,by-163),(s+6,by-163),(s+9,by-160),(s+9,by-157)],RED,3.2)
box(s-13,by-122,s+15,by-78,'#3f4652',1,255,3); [el(s-5+(i%3)*6,by-96+(i//3)*6,1.7,1.7,'#dfe5e4') for i in range(9)]; stroke([(s-9,by-114),(s-9,by-101)],'#aab7bd',2.6); t=np.linspace(0,1,34); stroke(list(zip(s-10-6*t+2.6*np.sin(t*42),by-84+42*t)),'#3f4652',1.6); stroke([(s-20,by-43),(s-13,by-27)],'#2c313b',5.5); el(s-21,by-42,4.6,4,'#2c313b'); el(s-12.5,by-26,4.6,4,'#2c313b')
[stroke([(s+q,by-146),(s+q,by-12)],RED,3) for q in (-29,29)]; [stroke([(s-29,by-z),(s-15,by-z)],RED,2) for z in (112,78,44)]; [stroke([(s+17,by-z),(s+29,by-z)],RED,2) for z in (112,78,44)]
# --- undergrad: the quad, with its low brick hall
s=UWU-20; by=gy(s)+7
for q,yy in enumerate(np.arange(by-176,by-8,10.6)):
    for x in np.arange(s-172-(9 if q%2 else 0),s+172,18): box(max(s-172,x),yy,min(s+172,x+17),yy+9.6,'#9c7468',r.uniform(.88,1.1))
poly([(s-186,by-174),(s+186,by-174),(s+160,by-226),(s-160,by-226)],'#5d6873'); [stroke([(s-186+q*372,by-175),(s-160+q*320,by-225)],'#5d6873',1.5,.85) for q in np.linspace(.04,.96,23)]; stroke([(s-160,by-226),(s+160,by-226)],'#dfe5e4',2.2); box(s-188,by-179,s+188,by-170,TRIM)
for m in (-1,1): x=s+m*118; poly([(x-34,by-174),(x+34,by-174),(x,by-222)],'#9c7468'); poly([(x-39,by-172),(x,by-226),(x+39,by-172),(x+32,by-172),(x,by-214),(x-32,by-172)],TRIM); lancet(x,by-136,by-84,34,20,TRIM,1); box(x-22,by-62,x+22,by-22,TRIM); glass(x-17,by-57,x+17,by-27); stroke([(x,by-57),(x,by-27)],'#6e7480',2)
for i in range(3): x=s-52+i*52; xs=np.linspace(-1,1,15); poly([(x-23,by-7)]+[(x+q*23,by-76-24*(1-abs(q)**1.7)) for q in xs]+[(x+23,by-7)],TRIM); poly([(x-17,by-8)]+[(x+q*17,by-73-18*(1-abs(q)**1.7)) for q in xs]+[(x+17,by-8)],'#4f4a50'); lancet(x,by-146,by-120,15,10,TRIM,0)
s=UWU+178; b=gy(s)+10; [stroke([(s+q,b),(s+q,b-26)],'#4b4356',4) for q in (-46,46)]; box(s-58,b-31,s+58,b-25,'#8a6a5c'); [stroke([(s+q,b-26),(s+q,b-58)],'#4b4356',3.4) for q in (-46,46)]; box(s-58,b-60,s+58,b-52,'#8a6a5c'); box(s-58,b-48,s+58,b-41,'#8a6a5c')
y=b-31
for w,h,dx,c in ((40,8,0,'#5d7f8c'),(36,7,3,'#c2674f'),(38,8,-2,'#d8b56c'),(32,7,2,'#6f8a6d'),(28,6,-1,'#7d7096')): box(s-46+dx,y-h,s-46+dx+w,y,c,1,255,1.5); stroke([(s-43+dx,y-h/2),(s-48+dx+w,y-h/2)],'#f3ead9',1.3); y-=h
x=s+30; stroke([(x,b-31),(x,b-40)],'#7a5a4a',4); stroke([(x-12,b-32),(x+12,b-32)],'#7a5a4a',4); el(x,b-59,18,18,'#7fa3ae'); [poly([(x+dx+q*sx,b-59+dy+z*sy) for q,z in ((-1,-.2),(-.3,-1),(.7,-.7),(1,.2),(.2,1),(-.6,.6))],'#a3b583') for dx,dy,sx,sy in ((-7,-6,7,6),(6,3,7,8),(5,-11,4,3))]; D.arc((*P(x-22,b-81),*P(x+22,b-37)),-70,110,fill=C('#c9a86a'),width=int(2.4*Q)); el(x-6,b-66,4,3,'#cfe0e0')     # a globe: international studies
# --- arriving: a railing over the water, two suitcases, the city on the other side
s=SEA; 
for x in np.arange(s-300,s+301,50): b=gy(x)+5; stroke([(x,b),(x,b-50)],'#56636d',4.4); el(x,b-52,3.6,3.6,'#56636d')
for z in (48,32,16): stroke([(x,gy(x)+5-z) for x in np.arange(s-300,s+301,10)],'#56636d' if z<48 else '#6b7a85',2.4 if z<48 else 4)
b=gy(s-90)+10; s=SEA-90; [stroke([(s+q,b),(s+q,b-25)],'#4b4356',4) for q in (-60,60)]; box(s-74,b-30,s+74,b-24,'#8a6a5c')
def case(x,y,w,h,c,strap): box(x,y-h,x+w,y,c,1,255,5); stroke([(x+3,y-h+2),(x+w-3,y-h+2)],'#f0e6d8',1.6,1,150); [box(x+w*q-2.4,y-h,x+w*q+2.4,y,strap) for q in (.24,.76)]; stroke([(x+w*.36,y-h),(x+w*.38,y-h-9),(x+w*.62,y-h-9),(x+w*.64,y-h)],strap,3.2); box(x+w*.44,y-h*.62,x+w*.56,y-h*.48,'#d8c48c',1,255,1)
case(s-60,b-30,66,43,'#9a6648','#5f4336'); case(s+14,b-30,46,32,'#5f7f8a','#3f525c'); box(s-52,b-60,s-38,b-49,'#f0e6d8',1,255,1); el(s-45,b-54.5,3.4,3.4,'#d9694c'); poly([(s+40,b-52),(s+54,b-56),(s+52,b-43),(s+42,b-42)],'#f0e6d8')
x=SEA+150; b=gy(x)+9; stroke([(x,b),(x,b-74)],'#6b7a85',8); box(x-12,b-4,x+12,b+2,'#56636d'); box(x-15,b-101,x+17,b-74,'#7d8d97',1,255,9); [box(x-26,b-98+z,x-13,b-89+z,'#56636d',1,255,3) for z in (0,11)]; stroke([(x+16,b-91),(x+24,b-91)],'#56636d',5); stroke([(x-9,b-99),(x+9,b-99)],'#dfe5e4',2)                 # look across for a coin
x=SEA-262; b=gy(x)+8; stroke([(x,b),(x,b-206)],'#4c5962',6); box(x-9,b-10,x+9,b,'#4c5962'); poly([(x-14,b-240),(x+14,b-240),(x+9,b-206),(x-9,b-206)],'#c3ced1'); [stroke([(x+m*13,b-240),(x+m*9,b-206)],'#4c5962',2.4) for m in (-1,0,1)]; poly([(x-19,b-240),(x+19,b-240),(x,b-256)],'#4c5962')
x=16700; b=gy(x)+8; stroke([(x,b),(x,b-104)],'#6b5d5a',7); poly([(x-14,b-100),(x+62,b-100),(x+76,b-86),(x+62,b-72),(x-14,b-72)],'#94796a'); stroke([(x-14,b-100),(x+62,b-100)],'#dfe5e4',2)
bi=np.asarray(B).astype(np.float32)/255; ba=bi[...,3]; full=mix(land,bi[...,:3],ba); full=mix(full,full*(.90+.22*fbm(30*Q,30*Q,88)[...,None]),ba); wash=fbm(16*Q,170*Q,64); full=mix(full,full*.80,ss(.52,.68,wash)*ba*.55)        # rain has run down the walls
for x,w,yy in ((UWG,236,196),(SALES-10,186,214),(UWU-20,172,168)): full=mix(full,hexc('#36424e'),.40*np.exp(-np.clip(Y-(gy(x)+7-yy),0,999)/15)*((np.abs(X-x)<w)&(Y>gy(x)+7-yy)&((x!=UWG)|(np.abs(X-x)>100)))*ba)
for x,w in ((UWG,250),(SALES-10,200),(UWU-20,180)): full=mix(full,hexc('#c9d2d1'),.20*np.exp(-np.clip(gy(x)+7-Y,0,999)/42)*(np.abs(X-x)<w)*ba)                                              # mist round their feet
al=np.maximum(a,ba); ref=mix(np.broadcast_to(hexc('#93a19a'),full.shape),full,al); fat=blur(al,3)
rough_=paint(ref,[(20,.0,5),(10,.02,4),(5,.045,3.2),(3,.06,2.8)],2,where=fat); fine=paint(ref,[(6,.0,2.4),(3,.03,2.4),(1.9,.03,2.2)],3,.7,.5,where=blur(ba,6)); art=mix(rough_,fine,blur(ba,1.2))
im=rgba(art,al*ss(11930,12075,X+26*(noise(9,40,3)-.5)*(Y>near_+20))); dr=ImageDraw.Draw(im); drift=fbm(300*Q,60*Q,410,3)
def blade(dr,x,y,g0,c,h=None):
    h=h or 1080*(.006+.034*g0**1.2)*r.uniform(.5,1.3); lean=h*(.28+r.normal(0,.22)); A,b=P(x,y); dr.line([(A,b),(A+lean*.35*Q,b-h*.6*Q),(A+lean*Q,b-h*Q)],fill=tuple((np.clip(c,0,1)*255).astype(int))+(255,),width=max(1,int(1+2.6*g0*r.uniform(.5,1.3))),joint='curve'); return A+lean*Q,b-h*Q
def pine(cx,h,seed):
    """A tall pine close by, dark, with the moon on one side"""
    q=np.random.default_rng(seed); b=gy(cx)+10; dr.line([P(cx,b),P(cx,b-h*.9)],fill=C('#4b4a50'),width=int(7*Q))
    for t in np.linspace(.10,1,int(h/4.2)):
        w=h*.215*(1-t)**.85+2; y=b-h*t
        for _ in range(int(w*1.5)+5): x=cx+q.uniform(-1,1)*w; d=abs(x-cx)/w; X_,Y_=P(x,y+d*w*.34+q.uniform(-2,2)); l=q.uniform(4,10); c=C(['#2f5150','#3a5c54','#294848'][q.integers(3)],q.uniform(.85,1.15)) if x<cx+w*.6 or q.random()<.66 else C('#9fb5b0',q.uniform(.7,1)); sgn=1 if x>cx else -1; dr.line([(X_,Y_),(X_+sgn*l*Q*.7,Y_+l*Q*.42)],fill=c,width=int(2.2*Q))

def cherry(cx,h,w,seed):
    """An old cherry: a leaning trunk that forks, and blossom in clouds at the ends of its boughs with sky between"""
    q=np.random.default_rng(seed); b=gy(cx)+9; tips=[]
    def bough(x,y,an,ln,wd,d):
        x2,y2=x+np.cos(an)*ln,y-np.sin(an)*ln; mx,my=(x+x2)/2+q.normal(0,ln*.07),(y+y2)/2+q.normal(0,ln*.05); dr.line([P(x,y),P(mx,my),P(x2,y2)],fill=C('#51424b',q.uniform(.9,1.1)),width=max(2,int(wd*Q)),joint='curve'); dr.line([P(x-wd*.25,y),P(mx-wd*.25,my),P(x2,y2)],fill=C('#7d6c72'),width=max(1,int(wd*.25*Q)))
        if d==0 or ln<16: tips.append((x2,y2,d)); return
        tips.append((x2,y2,d)) if d<=2 else None
        for da in ((-.55,.0,.5) if d>2 else (-.45,.42)): bough(x2,y2,an+da+q.normal(0,.13),ln*q.uniform(.64,.80),wd*.62,d-1)
    bough(cx,b,np.pi/2+q.normal(0,.10),h*.30,h*.055,4)
    cl=[(x+q.normal(0,5),y+q.normal(0,4),w*q.uniform(.10,.17)) for x,y,d in tips if y<b-h*.34]; cl.sort(key=lambda c:c[1])
    for lay,(c,sh,m) in enumerate((('#9b7488',0,110),('#c493a3',.12,120),('#e3b4ba',.26,110),('#f5d5d3',.42,60),('#fdf0ea',.55,16))):
        for x,y,rr in cl:
            for _ in range(int(m*rr/16)): an,rad=q.uniform(0,6.28),rr*np.sqrt(q.random())*(1-.5*sh); z=q.uniform(1.2,2.9)*(1-.25*sh); px,py=x-rr*sh*.25+np.cos(an)*rad*1.18,y-rr*sh*.72+np.sin(an)*rad*.74; dr.ellipse((*P(px-z,py-z*.75),*P(px+z,py+z*.75)),fill=C(c,q.uniform(.94,1.06)))
    for _ in range(300): x=cx+q.normal(0,w*.62); y=gy(x)+q.uniform(5,34); z=q.uniform(1,2.2); dr.ellipse((*P(x-z*1.4,y-z*.6),*P(x+z*1.4,y+z*.6)),fill=C(['#f0c6c8','#f8e0dc','#dba6b0'][q.integers(3)]))
cherry(UWU-330,290,230,41); cherry(UWU+330,310,250,42); cherry(UWU+560,230,170,47)
for x,h,sd in ((12190,250,1),(12262,180,2),(12960,300,3),(13040,220,4),(13108,340,5),(13380,230,6),(13470,160,7),(14230,320,8),(14300,230,9),(15560,260,10),(15632,190,11),(16500,300,12),(16580,220,13),(16860,330,14)): pine(x,h,sd)
for g0 in np.sort(r.random(48000)**1.2):
    x=r.uniform(11960,X1); y=gy(x)+g0*(1080-gy(x))*1.05; xi,yi=int(min((x-X0)*Q,kit.W-1)),int(min((y-Y0)*Q,kit.H-1)); up=int(max(0,yi-26*g0*Q)); k_=1-float(ss(12000,12700,np.float64(x)))
    if max(pa[yi,xi],pa[up,xi])>.2 and r.random()<.985: continue
    if ba[max(0,yi-9),xi]>.5 or (g0<.05 and ba[max(0,yi-24),xi]>.5 and r.random()<.7): continue
    c=art[yi,xi]*r.uniform(.74,1.12); z=r.random()
    if z<.42*np.exp(-g0*3.0)+.05: c=c*.45+(hexc('#ffd98c')*k_+hexc('#c3d2bd')*(1-k_))*.55*(1-.42*g0)
    tx,ty=blade(dr,x,y,g0,c)
    if g0>.07 and drift[yi,xi]>.56 and r.random()<.06: z=1080*(.0010+.0019*g0)*r.uniform(.7,1.2)*Q; cc=hexc(['#eef0ea','#c9cfe0','#f0d5d2'][r.integers(3)])*(1-.26*g0); dr.ellipse((tx-z,ty-z,tx+z,ty+z*.8),fill=tuple((np.clip(cc,0,1)*255).astype(int))+(255,))
im.save('../../public/walk/ground4.webp',quality=84,method=6,alpha_quality=92)
tuft=Image.new('RGBA',(kit.W,kit.H)); td=ImageDraw.Draw(tuft)
for _ in range(6000):
    x=r.uniform(12080,X1); y=gy(x)+r.uniform(21,30)
    if abs(x-UWG)<70 or np.sin(x/37)+np.sin(x/13.3)+r.uniform(-1,1)<=.1: continue
    blade(td,x,y,.05,hexc(['#6f8d6b','#5a7a62','#8fa582','#b3c2a8'][r.integers(4)])*.88,r.uniform(9,21))
tuft.crop((0,int((840-Y0)*Q),kit.W,int((1000-Y0)*Q))).save('../../public/walk/tuft4.webp',quality=82,method=6)
