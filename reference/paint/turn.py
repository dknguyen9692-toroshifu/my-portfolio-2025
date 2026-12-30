"""The turns: him, part of the way round, so nobody goes flat when they change direction. Imported by people.py, tux.py and wet.py, which give him his clothes.
Everything is placed as if round a body: forward is screen right at 0 degrees (the side view), toward us at 90, away from us at -90."""
import people as pp
from people import *
S_=lambda d:sin(rad(d)); C_=lambda d:cos(rad(d))
EDGE=((.822,-.046,.022,.060),(.780,-.072,.052,.112),(.690,-.078,.066,.117),(.590,-.070,.066,.117),(.480,-.068,.064,.113),(.390,-.072,.074,.122))   # the jacket: height, its side view's back and front, half its front view
def wrap(s,a,wide):
    """the scarf, and its tail swinging round after him"""
    c,q=C_(a),abs(S_(a)); L=[]
    if a>0: dx,dy,x0,y0=-.17*c+.022*q,-.05*c-.20*q,-.030*c+.040*q,.800
    else: k=-a/90; dx,dy,x0,y0=-.17*cos(pi*k*.92),-.07-.11*sin(pi*k),-.030*c+.030*q,.802
    for t in np.linspace(0,1,9): L.append((x0+dx*t,y0+dy*t+.010*sin(5*t)*t,.021+.008*t))
    n=np.array([-dy,dx])/hypot(dx,dy); tail=lambda:(s.part([(x+n[0]*w,y+n[1]*w) for x,y,w in L]+[(x-n[0]*w,y-n[1]*w) for x,y,w in L[::-1]],'#b4452f',shade=.4),[s.ink([(L[-1][0]+n[0]*L[-1][2]*k,L[-1][1]+n[1]*L[-1][2]*k),(L[-1][0]+n[0]*L[-1][2]*k*1.15+dx*.08,L[-1][1]+n[1]*L[-1][2]*k*1.15+dy*.08)],.006,'#d9694c') for k in (-.6,0,.6)])
    tail(); w=wide(.066,.087); o=.004*c; s.part([(-w+o,.822),(-w*.8+o,.842),(o,.846),(w*.8+o,.842),(w+o,.816),(w*.6+o,.784),(o,.774),(-w*.6+o,.784)],SCARF,shade=.42,lit=.45); s.ink([(-w*.75+o,.818),(o,.804),(w*.75+o,.816)],.004,'#8f3324',.55)
def turned(a,grip=None):
    """a: how far round, in degrees. grip: where he holds the umbrella (wet.py), or None"""
    s=pp.Sheet(.96,1.16,.48,1.10,3); q,c=S_(a),C_(a); aq=abs(q); see=90-a; wide=lambda side,front:hypot(side*c,front*aq); mix=lambda u,v:u*(1-aq)+v*aq
    def arm(m):                                    # m=1: the arm nearer us in the side view
        x=-m*q; col=JACKET if m>0 else '#3b618a'; sh=(.098*x-.006*c,.764); el=(.142*x-.004*c,.603); hd=(.150*x+.024*c,.442)
        if grip and m>0: hd=grip; el=((sh[0]+hd[0])/2-.030*(1 if q>0 else -1)*aq+.010*c,.612) if a>0 else (sh[0]+.022,.622)
        d=np.array(hd)-el; d=d/hypot(*d); s.dot(hd[0]+d[0]*.028,hd[1]+d[1]*.032,.019,.022,SKIN,shade=.5); s.leg(sh,el,hd,mix(.036,.040),mix(.031,.034),.026,col)
    def leg(m):
        if a==90: s.part([(m*.004,.47),(m*.082,.47),(m*.080,.25),(m*.070,.035),(m*.018,.035),(m*.012,.25)],TROUSER if m>0 else '#8f806f',shade=.45); s.part([(m*.010,.040),(m*.040,.052),(m*.074,.040),(m*.086,.004),(m*.060,-.010),(m*.018,-.008),(m*.006,.008)],SHOE,shade=.42); return
        x=-m*q*.045+(-.012 if m>0 else .012)*c; f=x-m*q*.002+(-.018 if m>0 else .016)*c; k=.46+.54*c; col=(TROUSER if m>0 else '#80736d') if c>.6 else (TROUSER if m<0 else '#8f806f'); dn=.012*max(0,q)
        s.part([(f+u*k,v+(.024-dn if u>.03 else .026)) for u,v in ((-.036,.030),(-.040,.004),(-.034,-.024),(.022,-.026),(.070,-.024),(.078,-.006),(.050,.014),(.024,.034))],SHOE if m>0 or aq>.6 else '#b9b2ae',shade=.38); s.ink([(f-.032*k,.006),(f+.020*k,.004-dn*.5),(f+.068*k,.006-dn)],.006,'#8d7a72',.8)
        s.leg((x,.470),((x+f)/2+.006*c,.250),(f,.042),mix(.060,.040),mix(.045,.035),mix(.034,.027),col)
    arm(-1); leg(-1); leg(1)
    if (grip and a<0) or (aq>.98 and not grip): arm(1)   # behind his body
    E=[(y,-hypot(l*c,f*q),hypot(r*c,f*q)) for y,l,r,f in EDGE]; s.part([(l,y) for y,l,r in E[::-1]]+[(r,y) for y,l,r in E]+[(0,.376)],JACKET,shade=.42,lit=.42)
    y,l,r=E[-1]; s.part([(l,.412),(r,.412),(r+.002,.386),(0,.374),(l-.002,.386)],'#345780',shade=.32,lit=.2,under=.15)
    on=lambda x,y:((.068*c if a>0 else -.068*c)*np.sqrt(max(0,1-(x/.118)**2))+x*aq,y)     # a point on the front (or the back) of the jacket
    if a>0:
        s.ink([on(0,y) for y in (.77,.62,.50,.39)],.005,'#2d4c70',.8); pp.front_of(s,on,a)
        for m in (-1,1):
            if abs(m*30+see)<80: s.ink([on(m*.040,.500),on(m*.086,.512)],.005,'#2d4c70',.7)
    else: s.ink([on(0,.76),on(.004,.42)],.004,'#2d4c70',.5)
    if aq<.98 and not (grip and a<0): arm(1)
    elif grip: arm(1)
    # his head: the front view's shapes, wrapped round it
    hx=.006*c+.012*c; R=.0905; at=lambda x:np.arcsin(np.clip(x/R,-1,1))+rad(see); vis=lambda x:abs(at(x))<rad(78); slim=lambda y:float(np.interp(y,[.836,.846,.858,.880,.905,1.04],[.52,.70,.84,.95,1,1])); H=lambda l,w=R:[(hx+.010*c*(1-slim(y))+w*slim(y)*sin(np.clip(np.arcsin(np.clip(x/(R*slim(y)),-1,1))+rad(see),-pi/2,pi/2)),y) for x,y in l]
    s.part([(hx-.030,.862),(hx+.026,.862),(hx+.030,.800),(hx-.034,.800)],SKIN,shade=.7)
    back_=wide(.098,.094)
    hair=lambda:s.part([(hx,1.030),(hx+.060,1.016),(hx+.094,.965),(hx+.090,.905),(hx+mix(.050,.068),.866),(hx+.020,.850),(hx-.030,.846),(hx-.070,.862),(hx-back_,.905),(hx-back_-.002,.965),(hx-.062,1.018)],HAIR,shade=.5,lit=.42)
    hair()
    for k in range(5):
        an=rad(see-180)+(k-2)*.34
        if abs(an)<1.35: s.ink([(hx+.088*sin(an)*.8,.992),(hx+.088*sin(an),.935),(hx+.080*sin(an),.876)],.004,'#4a4152',.55)
    if a>0:
        s.part(H([(-.084,.950),(-.082,.900),(-.056,.856),(-.02,.838),(.02,.838),(.056,.856),(.082,.900),(.084,.950),(.050,1.000),(-.050,1.000)],.089),SKIN,shade=.36,lit=.3)
        fr=[(-.088,.915),(-.096,.960),(-.076,1.012),(-.030,1.036),(.030,1.038),(.078,1.014),(.098,.960),(.088,.915),(.076,.940),(.066,.972),(.030,.984),(-.010,.972),(-.044,.984),(-.070,.966),(-.077,.940)]; s.part(H(fr,.097),HAIR,shade=.45,lit=.45)
        for k in range(4): s.ink(H([(-.040+.028*k,1.018),(-.052+.032*k,.985)]),.004,'#4a4152',.6)
        nx=hx+(R+.006*c)*sin(rad(see)); s.dot(nx-.004*c,.899,.010+.004*c,.011,SKIN,shade=.34,lit=.5,under=.12)
        for m in (-1,1):
            x=m*.034; f=cos(at(x))
            if not vis(x): continue
            s.ink(H([(m*.050,.950),(m*.034,.955),(m*.020,.952)]),.0055,HAIR,.9); (px,_),=H([(x,0)]); s.dot(px,.919,.0068*max(.6,f),.0108,'#241f2b',under=0,lit=0); s.dot(px+.002,.923,.002,.002,'#ffffff',under=0,lit=0,shade=0)
            s.dot(px,.919,.026*f,.026,'#fff1cf',al=.16,under=0,shade=0,lit=0); s.ink([(px+cos(t)*.0265*max(.35,f),.919+sin(t)*.027) for t in np.linspace(0,2*pi,30)],.0062,'#211d2a')
            if abs(at(m*.060))<rad(85): s.ink(H([(m*.060,.922),(m*.080,.925),(m*.0904,.922)]),.005,'#211d2a')
            if vis(m*.050): s.dot(*H([(m*.050,.884)])[0],.013*max(.5,f),.008,'#e88f78',al=.42,under=0,lit=0,shade=0)
        s.ink(H([(-.008,.921),(.008,.921)]),.0055,'#211d2a'); s.ink(H([(-.020,.875),(-.010,.867),(.010,.867),(.020,.875)]),.005,'#a4584c')
    else:                                          # from behind, only a cheek
        s.part([(hx+x,y) for x,y in ((.092*sin(rad(see-90)),.950),(.088,.952),(.089,.905),(.074,.872),(.050,.856),(.092*sin(rad(see-90))-.012,.872))],SKIN,shade=.45,lit=.4); s.part([(hx+.094*sin(rad(see-90))-.012,.990),(hx+.080,.992),(hx+.093,.962),(hx+.088,.946),(hx+.094*sin(rad(see-90))-.004,.940)],HAIR,shade=.4,lit=.45)
    for sd in (-1,1):
        an=rad(see)+sd*pi/2
        if abs(an)<rad(89) or aq>.98: s.dot(hx+.087*sin(an),.908,.010+.008*cos(an),.021,SKIN,shade=.45); 
    pp.wrap(s,a,wide); return s.done()
def corgi_turn(who,kind,coat=None):
    """kind: 'q' three-quarters toward us, 'f' facing us. coat: its raincoat's colour (wet.py)"""
    c,d=DOG[who]; W='#f4e8d8'; s=pp.Sheet(.62,.42,.30,.39,11); f=kind=='f'; B=c if who=='red' else d; hx=0 if f else .088; b=0 if f else .030; o=0 if f else .026     # head, chest, and how far the muzzle leads
    for x in ((-.054,.054) if f else (-.098,-.052)): s.limb((x,.095),(x,.022),.026,.015,d); s.dot(x+o*.3,.011,.022,.012,'#b9aea6',shade=.4)
    if f: s.part([(-.052,.225),(0,.236),(.052,.225),(.078,.165),(.070,.090),(0,.072),(-.070,.090),(-.078,.165)],coat or B,shade=.42)
    else: s.dot(-.142,.158,.018,.017,c); s.part([(-.140,.150),(-.126,.190),(-.060,.206),(.020,.214),(.086,.215),(.112,.160),(.098,.090),(.020,.070),(-.090,.074),(-.134,.105)],coat or B,shade=.42)
    for m in (-1,1): x=b+m*.034; s.limb((x,.125),(x+o*.2,.022),.022,.015,W); s.dot(x+o*.4,.011,.022,.0125,'#efe3d4',shade=.4)
    s.part([(b+x+(o if y<.2 else 0)*.4,y) for x,y in ((-.046,.205),(0,.215),(.046,.205),(.042,.125),(0,.092),(-.042,.125))],W if not coat else coat,lit=.35,under=.08); s.part([(b+x+o*.8,y) for x,y in ((-.056,.216),(0,.200),(.056,.216),(.058,.194),(0,.176),(-.058,.194))],'#cf5239',lit=.3)
    for m in (-1,1): e=hx+(-o*.5 if m<0 else -o*.9); s.part([(e+m*x,y) for x,y in ((.064,.284),(.074,.336),(.058,.356),(.034,.338),(.014,.300))],c if m>0 or f else d,lit=.45); s.part([(e+m*x,y) for x,y in ((.054,.296),(.061,.330),(.053,.341),(.038,.326),(.028,.304))],'#e8ab96',under=0,shade=.2,lit=.1)
    s.part([(hx+x,y) for x,y in ((0,.322),(.044,.312),(.070,.276),(.066,.236),(.036,.208),(0,.200),(-.036,.208),(-.066,.236),(-.070,.276),(-.044,.312))],c,shade=.36)
    s.part([(hx+x+o*k,y) for x,y,k in ((0,.318,.4),(.012,.290,.8),(.020,.268,1),(.046,.246,1.1),(.046,.220,.8),(.022,.204,.6),(-.022,.204,.6),(-.046,.220,.8),(-.040,.246,1.1),(-.020,.268,1),(-.012,.290,.8))],W,lit=.3,under=0)
    s.dot(hx+o*1.45,.242,.030,.023,W,shade=.25,lit=.4,under=.10); s.dot(hx+o*2.1,.254,.0115,.0085,'#241f2b',under=0)
    for m in (-1,1): x=hx+m*.032*(1 if f else .74)+o*.62; s.dot(x,.278,.0062 if f or m<0 else .005,.0074,'#1d1924',under=0,lit=0); s.dot(x+.002,.281,.002,.002,'#ffffff',under=0,lit=0,shade=0)
    s.ink([(hx+o*1.8-.016,.234),(hx+o*1.8-.007,.229),(hx+o*1.9,.236),(hx+o*1.8+.008,.229),(hx+o*1.8+.015,.234)],.003,'#8a5a4c'); return s.done()
TURNS=(('q1',30),('q2',60),('v1',-30),('v2',-60))
if not hasattr(pp,'wrap'): pp.wrap=wrap        # tux.py puts its own collar here
