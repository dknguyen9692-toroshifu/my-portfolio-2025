"""What the night stretch looks down on: the Milky Way, and a city round a bay. python3 valley.py"""
from kit import *
import kit
Q=1.25; r=np.random.default_rng(21)
# --- the Milky Way and the moon, on black: laid over the sky as light
X,Y=setup(2400*Q,640*Q); X=X/Q; Y=Y/Q
ax=np.array([.93,-.37]); c=(X-1250)*ax[1]*-1*-1+0; across=(X-1300)*.37+(Y-250)*.93; along=(X-1300)*.93-(Y-250)*.37
wob=(fbm(420*Q,260*Q,3)-.5)*150; band=np.exp(-((across+wob)/105)**2); dust=ss(.50,.66,fbm(190*Q,70*Q,12,6))*np.exp(-((across+wob*.8+8)/46)**2)
g=band*(.35+.9*fbm(130*Q,80*Q,31,6))*(1-.72*dust)*(1-ss(330,560,Y))
im=mix(np.zeros((*X.shape,3),np.float32),hexc('#7f8fc9'),np.clip(g*.62,0,1)); im+=hexc('#d9a7b0')*(np.clip(g-.42,0,1)*.55*fbm(160*Q,90*Q,51))[...,None]
im=paint(im,[(18,.0,4),(9,.015,3),(5,.03,2.6)],2,.5,.4); im-=im[-4:].mean(); im=np.clip(im,0,1)*(1-ss(430,600,Y))[...,None]
pic=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(pic)
for _ in range(2600):
    x,y=r.uniform(0,2400),r.uniform(0,600); b=band[int(y*Q),int(x*Q)]
    if r.random()>.13+.87*b or r.random()<y/640: continue
    z=r.uniform(.4,1.0)+(r.random()<.05)*r.uniform(.5,1.3); k=r.uniform(.35,1)*(1-y/760); col=hexc(['#f4efe6','#cfdcff','#ffe3c0'][r.integers(3)])*k; d.ellipse(((x-z)*Q,(y-z)*Q,(x+z)*Q,(y+z)*Q),fill=tuple((col*255).astype(int)))
a=np.asarray(pic).astype(np.float32)/255; MO=(1690,175); q=np.hypot(X-MO[0],Y-MO[1]); a=a*(1-np.exp(-(q/60)**2))[...,None]; a+=hexc('#b8c6ee')*(.42*np.exp(-(q/78)**2)+.16*np.exp(-(q/210)**2))[...,None]
face=np.clip((34-q)*Q+.5,0,1); a=mix(a,hexc('#f7efdc'),face*(.93-.20*ss(.48,.66,fbm(26*Q,22*Q,9)))); Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save('../../public/walk/milky.webp',quality=80,method=6)
# --- the bay and its city. X0: where it starts on its strip, Y0: its top
X0,Y0,LW=1350,760,2150; X,Y=setup(LW*Q,320*Q); X=X/Q; Y=Y/Q+Y0; u=X[0]; P=lambda x,y:(x*Q,(y-Y0)*Q)
far=816+3*np.sin(u/170)+2*np.sin(u/53); shore=849+7*np.sin(u/210+1)+4*np.sin(u/77); near=908+16*np.sin(u/260+.6)+7*np.sin(u/91)
land=ramp((Y-806)/220,[(0,'#6d7396'),(.12,'#4b5680'),(.5,'#36436c'),(1,'#2a3558')]); land=land*(1+.16*(fbm(70*Q,14*Q,5)-.5))[...,None]
water=ramp((Y-840)/80,[(0,'#7f88ae'),(.4,'#5c6b9c'),(1,'#465688')])*(1+.16*(fbm(160*Q,5*Q,8)-.5))[...,None]
wet=np.clip((Y-shore[None])*Q+.5,0,1)*np.clip((near[None]-Y)*Q+.5,0,1); pic=mix(land,water,wet); al=np.clip((Y-far[None])*Q/3+.5,0,1)*ss(20,470,X)
im=rgba(paint(pic,[(14,.0,6),(7,.02,5),(3.5,.04,3.5)],3,.8,.25),al); dr=ImageDraw.Draw(im); L=Image.new('RGB',(kit.W,kit.H)); ld=ImageDraw.Draw(L); al_at=lambda x:float(ss(20,470,x))
def glow(x,y,z,c,k=1.): k*=al_at(x); c=tuple((np.clip(hexc(c)*k,0,1)*255).astype(int)); a,b=P(x,y); ld.ellipse((a-z*Q,b-z*Q,a+z*Q,b+z*Q),fill=c)
WARM=['#ffc070','#ffab52','#ffd79a','#ff9148','#ffcb85','#9fc0f5']
dens=.25+.75*np.exp(-((u-1050)/420)**2)+.35*np.exp(-((u-1750)/260)**2); den=lambda x:float(np.interp(x,u,dens)); W2=np.random.default_rng(6)
for x in np.sort(r.uniform(60,LW,520)):                                              # towers on the far shore, taller downtown
    if r.random()>den(x): continue
    h=r.uniform(3,9)+max(0,den(x)-.55)*r.uniform(8,62)*(r.random()<.42); w=r.uniform(3,7.5); b=float(np.interp(x,u,shore))-r.uniform(0,13); k=r.uniform(.8,1.15); a=int(255*al_at(x)); dr.rectangle((*P(x-w/2,b-h),*P(x+w/2,b)),fill=tuple((np.clip(hexc('#5a638c')*k,0,1)*255).astype(int))+(a,))
    for yy in np.arange(b-h+1.5,b,2.3):
        for xx in np.arange(x-w/2+1,x+w/2-.4,1.7):
            if r.random()<.42: glow(xx,yy,.55,WARM[r.integers(6)],r.uniform(.45,1))
for _ in range(2600):                                                               # street after street
    x=r.uniform(40,LW); 
    if r.random()>den(x): continue
    glow(x,float(np.interp(x,u,shore))-r.uniform(.5,1)*r.uniform(0,30)**1.0,r.uniform(.4,.95),WARM[r.integers(6)],r.uniform(.35,1))
refl=[]
for _ in range(900):                                                                # their light, standing in the water
    x=r.uniform(60,LW); 
    if r.random()>den(x): continue
    y=float(np.interp(x,u,shore))+1; hh=r.uniform(7,40); c=hexc(WARM[r.integers(5)])*r.uniform(.30,.85)*al_at(x)
    for t in np.arange(0,hh,1.9): ld.line([P(x-r.uniform(.6,2.8),y+t),P(x+r.uniform(.6,2.8),y+t)],fill=tuple((np.clip(c*(1-t/hh),0,1)*255).astype(int)),width=1)
bx=np.arange(1330,1745,3.); by=lambda x:852-6*np.sin((x-1330)/415*np.pi)            # a bridge across the bay, strung with lamps
dr.line([P(x,by(x)) for x in bx],fill=(70,78,112,255),width=3); tw=(1445,1630)
for x in tw: dr.line([P(x,by(x)+9),P(x,by(x)-40)],fill=(78,86,122,255),width=4); glow(x,by(x)-41,1.2,'#ff8d6a')
cab=lambda x:by(x)-4-36*min(1,(min(abs(x-tw[0]),abs(x-tw[1]))/92-1)**2) if 1350<x<1725 else by(x)
for x in np.arange(1352,1724,5.2): glow(x,cab(x),.7,'#ffe6bd',.85)
for x in np.arange(1334,1744,8.5): glow(x,by(x)-1,.8,'#ffc27a',.95); ld.line([P(x,by(x)+6),P(x,by(x)+22)],fill=(58,42,24),width=1)
for _ in range(620):                                                                # near shore: scattered houses and lanes
    x=r.uniform(90,LW); b=float(np.interp(x,u,near)); y=b+r.uniform(3,40)
    if np.sin(x/61+y/17)+r.uniform(-1,1)>.35: glow(x,y,r.uniform(.6,1.25),WARM[r.integers(5)],r.uniform(.35,.95))
for x,y in ((520,874),(905,868),(1180,888),(1890,876)): dr.polygon([P(x-8,y),P(x+9,y),P(x+6,y+4),P(x-6,y+4)],fill=(60,66,100,255)); glow(x,y-2,1.0,'#fff4dc'); glow(x+5,y-1,.7,'#ff9f5c')
im.save('../../public/walk/city.webp',quality=82,method=6,alpha_quality=88)
b=np.asarray(L).astype(np.float32)/255; big=np.asarray(L.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255; huge=np.asarray(L.filter(ImageFilter.GaussianBlur(16))).astype(np.float32)/255
Image.fromarray((np.clip(b*1.1+big*.8+huge*.9,0,1)*255).astype(np.uint8)).save('../../public/walk/citylights.webp',quality=86,method=6)
