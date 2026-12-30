"""Everyone on the walk, painted: him (walking, running, standing, jumping, and from behind), his partner with the baby, and the two corgis. python3 people.py"""
import json, sys
import numpy as np
from math import sin,cos,pi,atan2,acos,hypot,radians as rad
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
OUTPX=300; SS=3; T=OUTPX*SS                       # his height, px; drawn 3x and brought down
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)/255
JACKET,TROUSER,SHOE,SCARF,HAIR,SKIN='#46709a','#a18f7d','#ece3d4','#cf5239','#2a2434','#e8b594'
def smooth(p,n=8):
    p=np.array(p,float); m=len(p); o=[]
    for i in range(m):
        a,b,c,e=p[i-1],p[i],p[(i+1)%m],p[(i+2)%m]
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-e)*t*t+(-a+3*b-3*c+e)*t**3))
    return np.array(o)
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
class Sheet:
    def __init__(s,w,h,ox,oy,seed=1):
        s.w,s.h,s.ox,s.oy=int(w*T),int(h*T),ox*T,oy*T; s.rgb=np.zeros((s.h,s.w,3),np.float32); s.a=np.zeros((s.h,s.w),np.float32)
        r=np.random.default_rng(seed); f=lambda c,k:np.asarray(Image.fromarray(r.random((int(s.h/c)+3,int(s.w/k)+3)).astype(np.float32)).resize((s.w,s.h),Image.BICUBIC)); s.n=(f(26,9)+f(60,40)+f(9,4))/3-.5
    def part(s,p,col,shade=.34,lit=.5,curve=True,al=1.,under=.30,warm='#ffc98f'):
        """One painted shape: lit along its upper right, turning cool and dark to the lower left"""
        p=smooth(p) if curve else np.array(p,float); q=[(s.ox+x*T,s.oy-y*T) for x,y in p]; xs=[a for a,_ in q]; ys=[b for _,b in q]; pad=int(.03*T)
        x0,x1,y0,y1=max(0,int(min(xs))-pad),min(s.w,int(max(xs))+pad),max(0,int(min(ys))-pad),min(s.h,int(max(ys))+pad)
        if x1-x0<2 or y1-y0<2: return
        im=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(im).polygon([(a-x0,b-y0) for a,b in q],fill=255); m=np.asarray(im).astype(np.float32)/255*al; sz=min(x1-x0,y1-y0)-2*pad
        d=max(2,int(min(sz*.42,.030*T))); sh=lambda dx,dy:np.roll(np.roll(m,dx,1),dy,0); hi=blur(np.clip(m-sh(-d,d),0,1),d*.5)*m; lo=blur(np.clip(m-sh(d,-d),0,1),d*.6)*m
        n=s.n[y0:y1,x0:x1,None]; c=hexc(col)*(1+(.10 if col==SKIN else .19)*n); c=c*(1-shade*lo[...,None])+np.array([.10,.11,.24],np.float32)*shade*.55*lo[...,None]; c=c+(hexc(warm)-c)*lit*.62*hi[...,None]
        if under: u=blur(np.roll(m,int(.007*T),0),.006*T)*(1-m)*under; s.rgb[y0:y1,x0:x1]*=1-u[...,None]
        M=m[...,None]; A=s.a[y0:y1,x0:x1]; s.rgb[y0:y1,x0:x1]=s.rgb[y0:y1,x0:x1]*(1-M)+c*M; s.a[y0:y1,x0:x1]=A+m*(1-A)
    def limb(s,a,b,ra,rb,col,**k):
        an=atan2(b[1]-a[1],b[0]-a[0]); p=[(a[0]+cos(an+pi/2+pi*t)*ra,a[1]+sin(an+pi/2+pi*t)*ra) for t in np.linspace(0,1,9)]+[(b[0]+cos(an-pi/2+pi*t)*rb,b[1]+sin(an-pi/2+pi*t)*rb) for t in np.linspace(0,1,9)]; s.part(p,col,curve=False,**k)
    def leg(s,a,b,c,ra,rb,rc,col,**k):
        """hip, knee, foot as one bent trouser"""
        def nrm(p,q): an=atan2(q[1]-p[1],q[0]-p[0]); return np.array([-sin(an),cos(an)])
        a,b,c=map(np.array,(a,b,c)); n1,n2=nrm(a,b),nrm(b,c); nb=(n1+n2)/2; s.part([a+n1*ra,(a+b)/2+n1*(ra+rb)*.51,b+nb*rb,(b+c)/2+n2*(rb+rc)*.52,c+n2*rc,c-n2*rc,(b+c)/2-n2*(rb+rc)*.52,b-nb*rb,(a+b)/2-n1*(ra+rb)*.51,a-n1*ra],col,**k)
    def dot(s,x,y,rx,ry,col,**k): s.part([(x+cos(t)*rx,y+sin(t)*ry) for t in np.linspace(0,2*pi,20,endpoint=False)],col,curve=False,**k)
    def ink(s,p,w,col,al=1.):
        im=Image.new('L',(s.w,s.h),0); q=[(s.ox+x*T,s.oy-y*T) for x,y in p]; d=ImageDraw.Draw(im); d.line(q,fill=255,width=max(1,int(w*T)),joint='curve'); r=w*T/2
        for x,y in (q[0],q[-1]): d.ellipse((x-r,y-r,x+r,y+r),fill=255)
        m=np.asarray(im).astype(np.float32)[...,None]/255*al; s.rgb=s.rgb*(1-m)+hexc(col)*m; s.a=np.maximum(s.a,m[...,0])
    def ring(s,x,y,r,w,col): s.ink([(x+cos(t)*r,y+sin(t)*r*1.02) for t in np.linspace(0,2*pi,30)],w,col)
    def done(s):
        """Dawn comes from behind: a warm edge all round, strongest up and to the right, and the feet in cooler shade"""
        a=s.a; sh=lambda dx,dy:np.roll(np.roll(a,dx,1),dy,0); e1=blur(np.clip(a-sh(-int(.012*T),int(.010*T)),0,1),.005*T)*a; e2=blur(np.clip(a-sh(int(.007*T),int(.004*T)),0,1),.003*T)*a; c=s.rgb*(1+.04*s.n[...,None])
        yy=np.clip((s.oy-np.arange(s.h))/T,0,1)[:,None,None]; c=c*(.86+.20*yy)*np.array([.97,.95,1.02],np.float32); c+=(hexc('#ffd9a0')-c)*(.72*e1+.30*e2)[...,None]
        im=Image.fromarray((np.dstack([np.clip(c,0,1),a])*255).astype(np.uint8),'RGBA'); pm=np.asarray(im).astype(np.float32); pm[...,:3]*=pm[...,3:]/255; small=np.asarray(Image.fromarray(pm.astype(np.uint8),'RGBA').resize((s.w//SS,s.h//SS),Image.LANCZOS)).astype(np.float32); al=np.maximum(small[...,3:],1); small[...,:3]=np.clip(small[...,:3]*255/al,0,255); return Image.fromarray(small.astype(np.uint8),'RGBA')
rot=lambda p,c,a:[(c[0]+(x-c[0])*cos(a)-(y-c[1])*sin(a),c[1]+(x-c[0])*sin(a)+(y-c[1])*cos(a)) for x,y in p]
def ik(h,f,l1,l2):
    d=min(hypot(f[0]-h[0],f[1]-h[1]),(l1+l2)*.9995); b=atan2(f[1]-h[1],f[0]-h[0]); return (h[0]+cos(b+acos((l1*l1+d*d-l2*l2)/(2*l1*d)))*l1,h[1]+sin(b+acos((l1*l1+d*d-l2*l2)/(2*l1*d)))*l1)
STRIDE=.205                                        # half a step, in his heights: the page moves him by this so feet never slip
def foot(p):
    """where a foot is at p (0..1) of its stride: x, height, pitch"""
    p%=1
    if p<.58: t=p/.58; return STRIDE*(1-2*t),.008*0+.030*max(0,(t-.72)/.28)**1.5,(.30*max(0,1-t/.16)-.62*max(0,(t-.70)/.30)**1.2)
    t=(p-.58)/.42; e=t*t*(3-2*t); return -STRIDE+2*STRIDE*e,.030*(1-t)**2+.075*sin(pi*min(1,t*1.02))**1.1,(-.62*(1-t)**1.4+.30*t**2)
def stride(p):
    """foot(), running: on the ground for a third of it, then the heel comes up behind and the knee through in front"""
    p%=1
    if p<.35: t=p/.35; return .17-.42*t,.035*max(0,(t-.65)/.35)**1.5,.15-.80*max(0,(t-.45)/.55)**1.2
    q=[0,.12,.28,.45,.62,.80,.92,1]; u=(p-.35)/.65; f=lambda v:float(np.interp(u,q,v)); return f([-.25,-.29,-.27,-.12,.08,.22,.215,.17]),f([.035,.13,.225,.215,.155,.085,.030,0]),f([-.65,-1.05,-1.30,-1.05,-.50,.05,.20,.15])
def shoe(s,x,y,a,far): s.part(rot([(x-.030,y+.030),(x-.036,y+.006),(x-.032,y-.022),(x+.022,y-.024),(x+.068,y-.022),(x+.074,y-.006),(x+.050,y+.012),(x+.022,y+.034)],(x,y),a),SHOE if not far else '#b9b2ae',shade=.35); s.ink(rot([(x-.028,y-.020),(x+.020,y-.021),(x+.066,y-.018)],(x,y),a),.007,'#8d7a72' if not far else '#6f6468',.9)
def head(s,cx,cy,a=0,far=False):
    R=lambda p:rot([(cx+x*1.12,cy+y*1.12) for x,y in p],(cx,cy-.05),a)
    s.part(R([(-.022,-.02),(.026,-.03),(.024,-.10),(-.030,-.10)]),SKIN,shade=.7)
    s.part(R([(.052,.052),(.064,.030),(.062,.008),(.082,-.012),(.080,-.022),(.070,-.026),(.075,-.036),(.071,-.046),(.069,-.060),(.048,-.072),(.012,-.066),(-.018,-.045),(-.040,-.01),(-.03,.04),(.02,.07)]),SKIN,shade=.40,lit=.45)
    s.dot(*R([(.042,-.030)])[0],.017,.011,'#e88f78',al=.42,under=0,lit=0,shade=0)
    s.part(R([(.074,.040),(.086,.062),(.076,.088),(.040,.104),(-.010,.104),(-.056,.086),(-.082,.046),(-.084,.000),(-.070,-.040),(-.044,-.056),(-.030,-.030),(-.022,-.006),(-.008,-.028),(.002,-.012),(.008,.016),(.026,.030),(.052,.034)]),HAIR,shade=.5,lit=.35)
    s.part(R([(.030,.060),(.070,.044),(.092,.058),(.090,.084),(.056,.104),(.010,.104),(.000,.080)]),'#37303f',shade=.45,lit=.45)
    for k in range(4): s.ink(R([(-.058+.026*k,.080-.004*k),(-.066+.026*k,.040),(-.056+.024*k,.006+.008*k)]),.0035,'#4a4152',.6)
    s.part(R([(-.016,.004),(-.004,.010),(.004,-.002),(-.002,-.020),(-.014,-.020),(-.020,-.008)]),SKIN,shade=.5,lit=.3)
    s.ink(R([(.034,.026),(.050,.030),(.060,.027)]),.0055,HAIR); s.dot(*R([(.056,.000)])[0],.0055,.0095,'#241f2b',under=0,lit=0)
    gx,gy=R([(.052,.000)])[0]; s.dot(gx,gy,.023,.0235,'#fff1cf',al=.20,under=0,shade=0,lit=0); s.ring(gx,gy,.0235,.0062,'#211d2a'); s.ink(R([(.031,.002),(-.004,.004)]),.0055,'#211d2a'); s.ink(R([(.073,.004),(.079,.002)]),.005,'#211d2a')
    s.ink(R([(.072,-.047),(.060,-.049),(.053,-.044)]),.0045,'#a4584c')
def scarf(s,cx,cy,ph,lift=0,tail=.24):
    pts=[]; L=[]
    for t in np.linspace(0,1,9): L.append((cx-.030-tail*t*(1-.10*lift),cy-.030-.075*t+.085*lift*t+.018*sin(ph-t*4.6)*t**.7*1.6,.020+.010*t))
    s.part([(x,y+w) for x,y,w in L]+[(x-.004,y-w) for x,y,w in L[::-1]],'#b4452f',shade=.4); x,y,w=L[-1]
    for k in (-.6,0,.6): s.ink([(x,y+w*k),(x-.016,y+w*k*1.2-.004)],.006,'#d9694c')
    s.part([(cx-.062,cy+.016),(cx-.02,cy+.032),(cx+.040,cy+.022),(cx+.062,cy+.000),(cx+.056,cy-.030),(cx+.010,cy-.046),(cx-.045,cy-.038),(cx-.068,cy-.012)],SCARF,lit=.5,shade=.45); s.ink([(cx-.050,cy-.004),(cx,cy-.016),(cx+.052,cy-.006)],.004,'#8f3324',.55)
def arm(s,sx,sy,a,b,far):
    c=JACKET if not far else '#33547a'; e=(sx+sin(a)*.158,sy-cos(a)*.158); h=(e[0]+sin(a+b)*.135,e[1]-cos(a+b)*.135); q=(e[0]+sin(a+b)*.158,e[1]-cos(a+b)*.158); s.dot(*q,.019,.021,SKIN if not far else '#c4937c',shade=.5); s.leg((sx,sy),e,h,.036,.031,.025,c); s.limb((h[0]-sin(a+b)*.010,h[1]+cos(a+b)*.010),h,.027,.026,'#345780' if not far else '#2b4668')
def torso(s,hx,hy,ln,ph=0,sway=0):
    P=lambda l:rot([(hx+x,hy-.445+y) for x,y in l],(hx,hy),-ln)
    s.part(P([(-.046,.815),(.022,.818),(.052,.775),(.066,.680),(.066,.560),(.064,.470),(.074+sway,.392),(.0,.380),(-.072+sway,.392),(-.068,.480),(-.070,.590),(-.078,.700),(-.072,.780)]),JACKET,shade=.42,lit=.42)
    s.part(P([(.072+sway,.412),(.074+sway,.388),(.0,.376),(-.074+sway,.388),(-.072+sway,.412),(.0,.400)]),'#345780',shade=.4,lit=.2,under=.15); s.ink(P([(.040,.76),(.050,.62),(.050,.50),(.054,.41)]),.004,'#2d4c70',.7); s.ink(P([(.018,.50),(.044,.485)]),.005,'#2d4c70',.7)
    return P([(-.010,.765)])[0],P([(-.006,.822)])[0],P([(.006,.922)])[0]
def man(kind,p=0):
    s=Sheet(.96,1.16,.48,1.10,3)
    if kind=='back': return back()
    if kind=='walk':
        hy=.462+.011*cos(4*pi*(p-.29)); L=[foot(p),foot(p+.5)]; sw=.62*cos(2*pi*(p-.04)); ln=.055; tw=.010*sin(4*pi*p); ph=2*pi*p*2; li=.75
    elif kind=='run': hy=.440+.020*cos(4*pi*(p-.425)); L=[stride(p),stride(p+.5)]; sw=.80*cos(2*pi*(p-.02)); ln=.19; tw=.012*sin(4*pi*p); ph=2*pi*p*2; li=1.35
    elif kind=='stand': hy=.4835; L=[(-.030,0,0),(.026,0,0)]; sw=.05; ln=.0; tw=0; ph=2*pi*p; li=.12
    else: hy=.490; L=[(.10,.150,-.10),(-.13,.090,-.55)]; sw=-.85; ln=.08; tw=.012; ph=1.2; li=1.25
    hx=0; n,f=L; F=lambda q:(q[0]-.004,q[1]+.040)
    up=.7 if kind=='jump' else 1.15 if kind=='run' else 0; far_arm=lambda:arm(s,hx+.012+(.045 if kind=='run' else 0),hy+.320,sw*.80+ln*.3,.30+.28*max(0,sw)+up,True)
    far_arm(); k=ik((hx+.010,hy),F(f),.222,.222); shoe(s,f[0],f[1]+.026,f[2],True); s.leg((hx+.010,hy),k,F(f),.056,.043,.033,'#80736d')
    k=ik((hx-.004,hy),F(n),.222,.222); shoe(s,n[0],n[1]+.026,n[2],False); s.leg((hx-.004,hy),k,F(n),.062,.046,.035,TROUSER)
    sh,nk,hd=torso(s,hx,hy,ln,ph,tw); scarf_at=(nk[0],nk[1]+.010); head(s,hd[0],hd[1],-ln*.4); scarf(s,*scarf_at,ph,li,.24 if kind!='stand' else .17); arm(s,sh[0],sh[1]+.004,-sw*.80+ln*.3,.30+.28*max(0,-sw)+up,False)
    return s.done()
def back():
    s=Sheet(.96,1.16,.48,1.10,3)
    for m,c in ((-1,'#8f806f'),(1,TROUSER)): s.part([(m*.004,.47),(m*.082,.47),(m*.080,.25),(m*.070,.035),(m*.018,.035),(m*.012,.25)],c,shade=.45); s.part([(m*.012,.044),(m*.074,.044),(m*.082,.0),(m*.008,.0)],'#d9d0c4',shade=.5)
    for m in (-1,1): s.dot(m*.150,.405,.019,.022,SKIN); s.leg((m*.098,.760),(m*.142,.600),(m*.150,.440),.040,.034,.027,JACKET if m>0 else '#3b618a')
    s.part([(-.060,.822),(.060,.822),(.112,.780),(.118,.62),(.112,.48),(.122,.385),(0,.374),(-.122,.385),(-.112,.48),(-.118,.62),(-.112,.780)],JACKET,shade=.42,lit=.42); s.part([(-.121,.412),(.121,.412),(.123,.386),(0,.374),(-.123,.386)],'#345780',shade=.3,lit=.2,under=.15); s.ink([(.0,.76),(.004,.42)],.004,'#2d4c70',.5)
    for m in (-1,1): s.dot(m*.086,.905,.013,.020,SKIN)
    s.part([(0,1.028),(.060,1.014),(.094,.965),(.090,.905),(.070,.862),(.030,.842),(-.030,.842),(-.070,.862),(-.090,.905),(-.094,.965),(-.060,1.014)],HAIR,shade=.5,lit=.45)
    for k in range(5): s.ink([(-.052+.026*k,.985-abs(k-2)*.012),(-.060+.030*k,.930),(-.044+.022*k,.872)],.004,'#4a4152',.55)
    L=[(.030+.17*t,.806-.10*t+.016*sin(1.2-4.4*t)*t,.022+.008*t) for t in np.linspace(0,1,9)]; s.part([(x,y+w) for x,y,w in L]+[(x,y-w) for x,y,w in L[::-1]],'#b4452f',shade=.4); s.part([(-.080,.838),(0,.850),(.080,.838),(.086,.806),(0,.786),(-.086,.806)],SCARF,shade=.42); s.ink([(-.066,.822),(0,.812),(.066,.822)],.004,'#8f3324',.55); return s.done()
def partner(p,wave=False,kiss=None):
    """kiss: 'lips', 'half' or 'blow', her free hand on its way from her lips to him"""
    s=Sheet(.80,1.10,.40,1.05,7); H='#332a3a'; G='#7d9a72'; b=.004*sin(2*pi*p); z=lambda l,k=.92:[(x*k,y*k) for x,y in l]
    s.part(z([(-.104,.93),(-.112,.80),(-.108,.68),(-.070,.655),(.070,.655),(.110,.68),(.112,.80),(.104,.93),(0,1.02)]),H,shade=.4)
    for m in (-1,1): s.part(z([(m*.018,.30),(m*.064,.30),(m*.056,.04),(m*.026,.04)]),SKIN,shade=.5); s.part(z([(m*.014,.052),(m*.064,.052),(m*.078,.0),(m*.010,.0)]),'#efe4d6',shade=.4)
    if wave: a=.35*sin(2*pi*p); e=(-.205,.715); s.leg(z([(-.094,.755)])[0],e,(e[0]-.030+.10*sin(a),e[1]+.135),.036,.030,.024,G); s.dot(e[0]-.034+.12*sin(a),e[1]+.158,.021,.025,SKIN)
    elif kiss: pass
    else: s.leg(z([(-.094,.755)])[0],(-.142,.590),(-.060,.548),.037,.032,.025,G)
    s.part(z([(-.052,.815),(.052,.815),(.104,.780),(.100,.68),(.092,.60),(.128,.40),(.150,.262),(0,.248),(-.150,.262),(-.128,.40),(-.092,.60),(-.100,.68),(-.104,.780)]),G,shade=.40,lit=.38); s.ink(z([(-.142,.282),(0,.268),(.142,.282)]),.006,'#5f7c58',.7)
    for x in (-.05,.0,.05): s.ink(z([(x*.6,.56),(x*1.5,.29)]),.004,'#5f7c58',.45)
    s.part(z([(-.024,.86),(.024,.86),(.030,.800),(0,.788),(-.030,.800)]),SKIN,shade=.7)
    s.part(z([(-.074,.93),(-.072,.880),(-.046,.838),(0,.822),(.046,.838),(.072,.880),(.074,.93),(.05,.985),(-.05,.985)]),SKIN,shade=.36,lit=.3)
    s.part(z([(.004,1.020),(-.064,1.004),(-.104,.950),(-.108,.840),(-.092,.760),(-.076,.80),(-.074,.880),(-.056,.938),(-.010,.980)]),H,lit=.45); s.part(z([(-.004,1.020),(.064,1.004),(.104,.950),(.108,.840),(.092,.760),(.076,.80),(.074,.880),(.058,.930),(.016,.978)]),H,lit=.45)
    for m in (-1,1):
        if kiss=='lips': s.ink([(m*.040,.824),(m*.030,.819),(m*.020,.823)],.005,'#241f2b')
        else: s.dot(m*.030,.823,.0062,.0098,'#241f2b',under=0,lit=0)
        s.ink([(m*.044,.846),(m*.032,.851),(m*.020,.849)],.004,'#4a3a44',.7); s.dot(m*.044,.800,.012,.008,'#e88f78',al=.45,under=0,shade=0,lit=0)
    s.ink([(-.017,.791),(-.008,.784),(.008,.784),(.017,.791)],.005,'#a4584c'); s.ink([(0,.812),(.003,.806)],.004,'#c98a70',.8)
    B=lambda l:[(x,y+b) for x,y in l]; was=s.rgb.copy(),s.a.copy()
    s.part(B([(-.088,.556),(-.070,.612),(.000,.648),(.070,.664),(.118,.640),(.110,.590),(.050,.552),(-.030,.530)]),'#f6ecdc',shade=.34,lit=.4); s.ink(B([(-.04,.548),(-.03,.624)]),.006,'#e0b574',.8); s.ink(B([(.012,.548),(.016,.648)]),.006,'#e0b574',.8)
    BABY=lambda:(s.dot(.070,.652+b,.040,.037,SKIN,lit=.35,shade=.2),s.part(B([(.038,.676),(.062,.695),(.096,.688),(.114,.656),(.106,.632),(.096,.664),(.066,.676)]),'#3a303c',lit=.3,under=.1),s.ink(B([(.052,.650),(.059,.646),(.066,.650)]),.004,'#3a303c'),s.ink(B([(.078,.650),(.085,.646),(.092,.650)]),.004,'#3a303c'),s.dot(.050,.638+b,.008,.005,'#e88f78',al=.5,under=0,lit=0,shade=0),s.ink(B([(.067,.632),(.073,.630),(.079,.633)]),.0035,'#a4584c'))
    if kiss=='shift':                              # upright in both arms, on the way from one to the other
        s.a[:]=was[1]; s.rgb[:]=was[0]; s.part([(-.050,.640),(0,.660),(.050,.640),(.056,.580),(.032,.520),(0,.508),(-.032,.520),(-.056,.580)],'#f6ecdc',shade=.34,lit=.4); [s.ink([(x,.528),(x*1.4,.640)],.006,'#e0b574',.8) for x in (-.020,.020)]
        s.dot(0,.672,.040,.037,SKIN,lit=.35,shade=.2); s.part([(-.038,.676),(-.026,.704),(.004,.713),(.030,.703),(.040,.676),(.022,.692),(-.018,.692)],'#3a303c',lit=.3,under=.1); [s.ink([(x-.007,.671),(x,.667),(x+.007,.671)],.004,'#3a303c') for x in (-.015,.015)]; s.ink([(-.006,.652),(0,.650),(.006,.652)],.0035,'#a4584c')
        for m in (-1,1): s.leg(z([(m*.094,.755)])[0],(m*.148,.596),(m*.030,.556-.022*(m<0)),.037,.033,.025,G); s.dot(m*.006,.553-.022*(m<0),.021,.017,SKIN)
        return s.done()
    s.leg(z([(.094,.755)])[0],(.150,.590+b),(.034,.548+b),.037,.033,.025,G); s.dot(.012,.546+b,.021,.017,SKIN); BABY()
    if not (wave or kiss): s.dot(-.046,.544+b,.021,.017,SKIN)
    if kiss: e,h={'lips':((-.178,.610),(-.046,.752)),'half':((-.205,.650),(-.165,.790)),'blow':((-.190,.668),(-.318,.752))}[kiss]; s.limb(z([(-.090,.755)])[0],e,.036,.031,G); s.limb(e,h,.031,.024,G); d=np.array(h)-e; d=d/np.hypot(*d); s.dot(h[0]+d[0]*.022,h[1]+d[1]*.022,.022,.022,SKIN)
    return s.done()
DOG={'red':('#c9793f','#a75f30'),'sable':('#6a4d40','#4a3732')}
def corgi(who,kind,p=0):
    c,d=DOG[who]; W='#f4e8d8'; s=Sheet(.86,.56,.30,.52,11) if kind=='bark' else Sheet(.62,.42,.30,.39,11); k=.66; t=2*pi*p; bob=.010*sin(2*t) if kind=='trot' else 0; P=lambda l:[(x*k,(y+bob)*k) for x,y in l]
    def legs(far):
        for i,(x,o) in enumerate(((-.150,0),(.135,.5))):
            q=t+2*pi*(o+(.5 if far else 0)); dx=.062*cos(q) if kind=='trot' else 0; up=.035*max(0,-sin(q)) if kind=='trot' else 0; x+=.028 if far else 0; col=(d if i==0 else '#c9bcae') if far else (c if i==0 else W)
            s.leg((x*k,.165*k),((x+dx*.45)*k,.090*k),((x+dx)*k,(.026+up)*k),.040,.026,.017,col,under=.2); s.part([((x+dx+a)*k,(b+up)*k) for a,b in ((-.026,.034),(.026,.034),(.046,.014),(.040,.0),(-.026,.0))],'#efe3d4' if not far else '#b9aea6',shade=.4)
    def hd(x,y,a=0):
        R=lambda l:P(rot([(x+u,y+v) for u,v in l],(x,y),a))
        if kind=='bark': s.part(R([(.000,-.040),(.050,-.046),(.098,-.092),(.094,-.116),(.060,-.120),(.010,-.092),(-.030,-.060)]),W,lit=.3); s.part(R([(.030,-.034),(.112,-.030),(.092,-.098),(.060,-.092)]),'#7a2f35',under=0,shade=.2,lit=0); s.part(R([(.046,-.066),(.086,-.066),(.092,-.092),(.064,-.092)]),'#e58a86',under=0,shade=.1,lit=.3)
        s.part(R([(-.066,.050),(-.084,.112),(-.066,.134),(-.034,.118),(-.004,.076)]),d,lit=.4); s.part(R([(-.052,.076),(-.066,.110),(-.054,.118),(-.026,.086)]),'#e0a08c',under=0,shade=.2,lit=.1)
        s.part(R([(-.086,.020),(-.060,.080),(-.010,.092),(.038,.068),(.066,.026),(.118,.006),(.128,-.018),(.104,-.040),(.050,-.052),(-.020,-.066),(-.076,-.040)]),c,shade=.36); s.part(R([(.030,.070),(.052,.040),(.070,.022),(.118,.004),(.126,-.020),(.102,-.042),(.044,-.054),(-.004,-.060),(.018,-.020),(.028,.020)]),W,lit=.3,under=0)
        s.part(R([(-.022,.074),(-.018,.122),(.004,.144),(.030,.120),(.044,.064)]),c,lit=.5); s.part(R([(-.004,.084),(-.002,.118),(.008,.126),(.022,.110),(.028,.078)]),'#e8ab96',under=0,shade=.2,lit=.1); q=R([(.122,.002)])[0]; s.dot(*q,.0105,.0085,'#241f2b',under=0); q=R([(.034,.020)])[0]; s.dot(*q,.0070,.0080,'#1d1924',under=0,lit=0); s.dot(q[0]+.0022,q[1]+.0026,.0020,.0020,'#ffffff',under=0,lit=0,shade=0); s.ink(R([(.108,-.022),(.078,-.030),(.056,-.022)]),.0030,'#8a5a4c')
    if kind=='sit':
        s.part(P([(-.225,.030),(-.255,.060),(-.215,.085),(-.18,.05)]),c); s.part(P([(-.200,.010),(-.215,.090),(-.150,.200),(-.050,.330),(.050,.340),(.090,.260),(.080,.130),(.060,.010)]),c,shade=.4); s.part(P([(.010,.300),(.075,.300),(.104,.220),(.090,.110),(.076,.012),(.020,.012),(.024,.120),(-.010,.220)]),W,lit=.35,under=.1); s.part(P([(-.200,.010),(-.196,.090),(-.120,.130),(-.050,.080),(-.044,.010)]),c,shade=.45); s.part(P([(-.13,.032),(-.02,.032),(.0,.012),(-.02,.0),(-.13,.0)]),W); s.part(P([(.022,.034),(.090,.034),(.112,.012),(.10,.0),(.022,.0)]),W); s.part(P([(-.030,.325),(.040,.300),(.100,.315),(.096,.285),(.036,.268),(-.034,.292)]),'#cf5239',lit=.3); s.part(P([(-.040,.300),(-.036,.370),(.030,.390),(.085,.360),(.090,.290),(.03,.27)]),c,under=.05); s.part(P([(-.034,.325),(.040,.300),(.100,.315),(.096,.285),(.036,.268),(-.038,.292)]),'#cf5239',lit=.3); hd(.026,.405)
    elif kind=='rear':
        z=lambda l:[(x*.92,y*.92) for x,y in l]; s.part(z([(-.082,.0),(.082,.0),(.100,.05),(.080,.140),(.046,.195),(-.046,.195),(-.080,.140),(-.100,.05)]),c,shade=.4); s.part(z([(-.050,.003),(.050,.003),(.056,.036),(0,.066),(-.056,.036)]),W,under=.1); s.dot(0,.062,.022,.018,c); s.part(z([(-.056,.186),(.056,.186),(.074,.240),(.046,.292),(-.046,.292),(-.074,.240)]),c)
        for m in (-1,1): s.part(z([(m*.070,.252),(m*.010,.282),(m*.030,.322),(m*.054,.346),(m*.070,.306)]),d,lit=.5)
        s.part(z([(-.054,.196),(0,.186),(.054,.196),(.056,.176),(0,.164),(-.056,.176)]),'#cf5239')
    else:
        legs(True); s.dot((-.262)*k,(.235+bob+.006*sin(2*t))*k,.022,.019,c); s.part(P([(-.250,.200),(-.225,.275),(-.120,.300),(.040,.296),(.150,.310),(.190,.260),(.185,.170),(.120,.115),(-.040,.105),(-.190,.110),(-.245,.150)]),c if who=='red' else d,shade=.42); s.part(P([(.200,.290),(.214,.210),(.180,.130),(.110,.108),(-.010,.100),(.080,.150),(.120,.230),(.130,.300)]),W,under=.05,lit=.3); 
        if who=='sable': s.part(P([(-.245,.200),(-.228,.140),(-.120,.110),(-.10,.170),(-.17,.215)]),'#c9793f',under=0)
        legs(False); s.part(P([(.080,.260),(.110,.350),(.170,.375),(.225,.340),(.222,.250),(.150,.200)]),c if who=='red' else d,shade=.3,under=.1); s.part(P([(.180,.350),(.228,.335),(.222,.230),(.175,.190),(.160,.260)]),W,under=.05,lit=.3); s.part(P([(.088,.335),(.150,.280),(.214,.272),(.212,.246),(.140,.250),(.072,.305)]),'#cf5239',lit=.3); hd(.186,.392,.30 if kind=='bark' else .02*sin(2*t))
        if kind=='bark':  # the sound of it
            for a,r in ((.78,.105),(.22,.130),(-.34,.105)): L=[((.345+q*cos(a))*k,(.418+q*sin(a))*k) for q in (.026,.026+r)]; s.ink(L,.030,'#fff1d8'); s.ink(L,.019,'#d9503f')
    return s.done()
def front_of(s,on,a):
    """his buttons"""
    for y in (.68,.59,.50): s.dot(*on(.012,y),.0055,.0055,'#c9d3da',under=0)
def corgi_turn(who,kind): import turn; return turn.corgi_turn(who,kind)
def turned(a): import turn; return turn.turned(a)
JOBS=[(f'w{i}',man,('walk',i/16)) for i in range(16)]+[(f'run{i}',man,('run',i/12)) for i in range(12)]+[('stand0',man,('stand',0)),('stand1',man,('stand',.33)),('stand2',man,('stand',.66)),('jump',man,('jump',)),('back',man,('back',))]+[(n,turned,(a,)) for n,a in (('q1',30),('q2',60),('v1',-30),('v2',-60),('front',90))]+[(f'p{i}',partner,(i/2,)) for i in range(2)]+[('pt',partner,(0,False,'shift'))]+[(f'pw{i}',partner,(i/4,True)) for i in range(4)]+[(f'{w}{i}',corgi,(w,'trot',i/8)) for w in DOG for i in range(8)]+[(w+k,corgi_turn,(w,k)) for w in DOG for k in 'qf']+[(f'{w}s',corgi,(w,'sit')) for w in DOG]+[(f'{w}b',corgi,(w,'rear')) for w in DOG]
BOX={'m':(.48,1.10),'p':(.40,1.05),'d':(.30,.39)}
def run(j): return j[0],j[1](*j[2])
if __name__=='__main__':
    with Pool(8) as pool: fr=pool.map(run,JOBS,chunksize=1)
    kind=lambda n:'d' if n[:3] in('red','sab') else 'p' if n[0]=='p' else 'm'
    x=y=row=0; at={}; Wd=2048; place=[]
    for n,im in sorted(fr,key=lambda f:-f[1].height):
        b=im.getbbox(); c=im.crop(b)
        if x+c.width+4>Wd: x=0; y+=row+4; row=0
        ox,oy=BOX[kind(n)]; at[n]=[x,y,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; place.append((c,(x,y))); x+=c.width+4; row=max(row,c.height)
    sheet=Image.new('RGBA',(Wd,y+row)); [sheet.paste(c,p) for c,p in place]; sheet.save('../../public/walk/people.webp',quality=90,method=6); json.dump({'tall':OUTPX,'stride':STRIDE,'at':at},open('../../src/walk/data/people.json','w'))
    bg=Image.new('RGBA',sheet.size,'#7d86a6'); bg.alpha_composite(sheet); bg.convert('RGB').save('out/people.jpg',quality=88); print(sheet.size)
