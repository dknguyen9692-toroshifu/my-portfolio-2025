"""What moves in Saigon: motorbikes, electric taxis, the people at the stalls, egrets, a kite and the flag. python3 viet.py"""
from people import *
def lid(s,x,y,c):
    """A helmet"""
    s.part([(x-.066,y-.004),(x-.062,y+.048),(x-.020,y+.078),(x+.030,y+.074),(x+.064,y+.040),(x+.074,y-.002),(x+.030,y+.006)],c,shade=.42,lit=.6); s.ink([(x-.060,y+.004),(x+.078,y+.004)],.007,'#3a3640',.5)
def face(s,x,y,hair):
    s.part([(x-.026,y-.05),(x+.022,y-.05),(x+.018,y-.10),(x-.030,y-.10)],SKIN,shade=.7); s.dot(x+.006,y-.012,.056,.062,SKIN,shade=.36); s.part([(x+.010,y+.050),(x-.050,y+.040),(x-.064,y-.010),(x-.050,y-.060),(x-.022,y-.050),(x-.014,y+.010)],hair,shade=.4); s.dot(x+.044,y-.004,.0055,.009,'#241f2b',under=0,lit=0)
def rider(s,x,y,c,tr,hat,hair,hands=True,skirt=False):
    """Someone sitting astride, hip at x,y, facing right"""
    k=(x+.175,y-.015); f=(x+.125,y-.225); s.leg((x,y),k,f,.058,.046,.030,tr); s.part([(f[0]-.030,f[1]+.012),(f[0]+.070,f[1]+.004),(f[0]+.076,f[1]-.014),(f[0]-.030,f[1]-.016)],'#5a4c4a',shade=.3)
    s.part([(x-.055,y+.330),(x+.010,y+.345),(x+.062,y+.300),(x+.072,y+.160),(x+.064,y-.020),(x-.072,y-.030),(x-.082,y+.120),(x-.080,y+.260)],c,shade=.42,lit=.45); face(s,x+.022,y+.440,hair); lid(s,x+.020,y+.456,hat)
    if hands: e=(x+.120,y+.165); s.limb((x+.010,y+.290),e,.034,.028,c); s.limb(e,(x+.235,y+.215),.027,.020,c); s.dot(x+.250,y+.218,.019,.018,SKIN)
    else: e=(x+.080,y+.140); s.limb((x+.004,y+.285),e,.033,.027,c); s.limb(e,(x+.180,y+.110),.026,.020,c); s.dot(x+.190,y+.108,.018,.017,SKIN)
def bike(kind,k):
    """A step-through motorbike heading right. kind: 0 alone, 1 a couple, 2 with flowers for the market, 3 with boxes tied on"""
    s=Sheet(1.34,1.16,.66,1.12,20+kind); body,c,tr,hat=(('#c9553f','#e6d9bf','#5f6d80','#f1e6cf'),('#4d8b8d','#7d93b0','#6d5f58','#d9694c'),('#7a9a68','#e9b26a','#4f5a6b','#8fb0b8'),('#6d7f9e','#c98a7a','#5a5650','#e6c25c'))[kind]; j=.005*k
    for x in (-.330,.335): s.dot(x,.118,.118,.118,'#34333b',shade=.3,lit=.3); s.dot(x,.118,.088,.088,'#8d9296',shade=.3); s.dot(x,.118,.070,.070,'#575861',shade=.2,lit=.2); [s.ink([(x-.07*cos(a+k*.5),.118-.07*sin(a+k*.5)),(x+.07*cos(a+k*.5),.118+.07*sin(a+k*.5))],.007,'#b9bcbb') for a in (0,1.05,2.1)]; s.dot(x,.118,.020,.020,'#c9ccc8')
    s.ink([(-.33,.118),(-.02,.150)],.030,'#6a6b72'); s.ink([(-.42,.150),(-.10,.120)],.026,'#a9adad'); s.ink([(.335,.118),(.270,.420+j)],.026,'#a9adad')
    s.part([(-.455,.300+j),(-.330,.375+j),(-.120,.360+j),(-.020,.230+j),(.120,.190+j),(.110,.150+j),(-.060,.150+j),(-.170,.200+j),(-.250,.245+j),(-.380,.235+j)],body,shade=.36,lit=.55); s.part([(.120,.150+j),(.215,.200+j),(.300,.500+j),(.262,.520+j),(.180,.330+j),(.090,.200+j)],body,shade=.32,lit=.6); s.part([(.225,.225),(.330,.262),(.425,.225),(.440,.170),(.330,.215)],body,shade=.3)
    s.part([(-.440,.375+j),(-.420,.425+j),(-.200,.430+j),(-.030,.395+j),(-.050,.355+j),(-.240,.370+j)],'#3f3a42',shade=.3,lit=.35); s.ink([(.275,.500+j),(.225,.585+j)],.022,'#55565e'); s.dot(.305,.500+j,.034,.034,'#f3ead2',shade=.2); s.ink([(.235,.585+j),(.205,.660+j)],.010,'#7f8488'); s.dot(.196,.678+j,.026,.017,'#a9b9bd'); s.dot(-.455,.312+j,.020,.017,'#d2553b')
    if kind==1: rider(s,-.290,.455+j,'#e8a9a0','#e9dfcf','#f0c9b0','#332a3a',False)
    if kind==2:
        r=np.random.default_rng(4); s.part([(-.52,.40+j),(-.20,.40+j),(-.18,.56+j),(-.54,.56+j)],'#b98a5a',curve=False,shade=.4)
        for _ in range(190): a=r.uniform(0,pi); q=1-_/190+.05; s.dot(-.36+cos(a)*q*.25,.55+j+sin(a)*q*.25,.026,.023,['#e98a8f','#f3d27a','#fbeadb','#d9694c','#7fa257','#93b562','#e9a4b4'][r.integers(7)],shade=.2,under=.2,lit=.3)
    if kind==3:
        for x,y,w,h,cc in ((-.52,.43,.32,.17,'#c99a68'),(-.50,.60,.27,.14,'#d9b27c'),(-.46,.74,.20,.12,'#b98658')): s.part([(x,y+j),(x+w,y+j),(x+w,y+h+j),(x,y+h+j)],cc,curve=False,shade=.35); s.ink([(x+w*.5,y+j),(x+w*.5,y+h+j)],.012,'#eadcb8',.8)
    rider(s,-.080,.440+j,c,tr,hat,'#2a2434'); return s.done()
def taxi(k,left=False):
    """A turquoise electric crossover heading right (or left), a driver and two passengers aboard. No maker's marks."""
    s=Sheet(2.64,1.12,1.32,1.08,41); C='#35c2ba'; D='#34333b'
    s.part([(-.75,.20),(.75,.20),(.75,.10),(-.75,.10)],'#2b2a32',curve=False,shade=.2,lit=0)
    s.part([(-1.13,.62),(-1.07,.76),(-.94,.89),(-.70,.955),(-.36,.975),(.00,.960),(.22,.910),(.42,.800),(.64,.640),(.20,.560),(-.70,.560)],C,shade=.24,lit=.45)
    s.part([(-.99,.655),(-.93,.775),(-.80,.860),(-.60,.900),(-.34,.915),(-.02,.900),(.17,.855),(.34,.760),(.50,.650),(.10,.640),(-.60,.640)],'#3c4a58',shade=.3,lit=.12,under=0)
    for x,c,h in ((-.50,'#c98a7a','#332a3a'),(-.30,'#e6d9bf','#2f2836'),(.085,'#3f8f92','#2a2434')): s.part([(x-.085,.600),(x-.070,.715),(x-.020,.745),(x+.045,.715),(x+.070,.600)],c,shade=.4,lit=.3); face(s,x,.812,h)
    s.limb((.11,.690),(.235,.655),.026,.020,'#3f8f92'); s.ink([(.225,.625),(.275,.705)],.016,D)
    s.part([(-.90,.77),(-.80,.85),(-.62,.70),(-.70,.65)],'#dff1f2',curve=False,al=.13,under=0,shade=0,lit=0); s.part([(.28,.79),(.35,.745),(.42,.66),(.34,.66)],'#dff1f2',curve=False,al=.40,under=0,shade=0,lit=0)
    for a,b,w,c in (((-.115,.915),(-.105,.640),.050,D),((-.690,.900),(-.735,.640),.040,D),((.180,.865),(.350,.640),.034,C)): s.ink([a,b],w,c)
    s.part([(-1.18,.300),(-1.20,.470),(-1.15,.600),(-1.06,.665),(-.70,.660),(-.20,.655),(.40,.660),(.70,.640),(.98,.575),(1.13,.490),(1.19,.380),(1.17,.230),(1.05,.180),(-1.06,.180),(-1.16,.210)],C,shade=.34,lit=.55)
    s.ink([(-1.10,.548),(-.40,.545),(.40,.550),(1.00,.510)],.007,'#1f918d',.75); s.part([(-1.165,.250),(-1.150,.190),(-1.105,.160),(1.100,.160),(1.150,.190),(1.168,.250)],D,curve=False,shade=.2,lit=.2,under=0); s.ink([(-.46,.268),(.44,.268)],.020,'#dfe6e4')
    for x in (-.105,.385): s.ink([(x,.640),(x+.012,.450),(x-.010,.270)],.006,'#1f918d',.9)
    s.ink([(-.690,.640),(-.640,.500),(-.520,.300)],.006,'#1f918d',.9); [s.ink([(x,.575),(x+.085,.575)],.018,'#1f918d') for x in (-.240,.250)]
    s.part([(.360,.655),(.375,.715),(.450,.722),(.475,.680),(.440,.650)],D,shade=.3,lit=.5); s.ink([(.985,.520),(1.150,.450)],.020,'#eef6f4'); s.dot(1.130,.350,.026,.036,'#e8efe9',shade=.2); s.part([(-1.185,.560),(-1.175,.450),(-1.110,.500),(-1.080,.590),(-1.130,.600)],'#c9463a',shade=.2,lit=.4)
    for x in (-.735,.755):
        s.dot(x,.205,.232,.225,D,shade=.1,lit=.1,under=0); s.dot(x,.182,.182,.182,'#26252c',shade=.3,lit=.3); s.dot(x,.182,.128,.128,'#4a4b54',shade=.2)
        for i in range(5): a=2*pi*(i+k*.5)/5; s.ink([(x+.02*cos(a),.182+.02*sin(a)),(x+.112*cos(a),.182+.112*sin(a))],.034,'#d5d9d7')
        s.dot(x,.182,.030,.030,'#8d9296')
    im=s.done(); im=im.transpose(Image.FLIP_LEFT_RIGHT) if left else im
    from PIL import ImageFont
    d=ImageDraw.Draw(im); f=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf',30); m=-1 if left else 1; d.text(((1.32+m*.145)*OUTPX,(1.08-.415)*OUTPX),'TAXI',font=f,fill='#fdf3df',anchor='mm'); return im
def cone(s,x,y,w=.150): s.part([(x-w,y),(x-.020,y+.112),(x+.014,y+.112),(x+w,y),(x,y-.020)],'#ead9a8',curve=False,shade=.34,lit=.55); [s.ink([(x,y+.105),(x+q*w,y-.004)],.004,'#c4ae7c',.7) for q in (-.6,-.2,.2,.6)]
def vendor(k,c='#b56a86',ap='#f3ead2'):
    """Behind her stall, ladling: from the front, in a cone hat"""
    s=Sheet(.84,1.10,.42,1.05,31); z=lambda l:[(x*.92,y*.92) for x,y in l]
    for m in (-1,1): s.part(z([(m*.012,.42),(m*.074,.42),(m*.064,.03),(m*.018,.03)]),'#4c4a57',shade=.4); s.dot(m*.042,.020,.040,.020,'#8a6a5c')
    s.part(z([(-.056,.815),(.056,.815),(.108,.770),(.104,.60),(.112,.38),(-.112,.38),(-.104,.60),(-.108,.770)]),c,shade=.40,lit=.4); s.part(z([(-.062,.62),(.062,.62),(.088,.32),(-.088,.32)]),ap,shade=.3)
    s.part(z([(-.024,.86),(.024,.86),(.030,.800),(-.030,.800)]),SKIN,shade=.7); s.part(z([(-.072,.93),(-.068,.875),(-.044,.838),(0,.822),(.044,.838),(.068,.875),(.072,.93)]),SKIN,shade=.36,lit=.3); [s.dot(m*.028,.818,.006,.009,'#241f2b',under=0,lit=0) for m in (-1,1)]; s.ink(z([(-.018,.857),(0,.850),(.018,.857)]),.005,'#a4584c'); [s.part(z([(m*.076,.95),(m*.082,.84),(m*.060,.80),(m*.056,.90)]),'#2f2836') for m in (-1,1)]; cone(s,0,.862)
    a=(0,.05)[k]; e=(-.170,.560); s.limb(z([(-.092,.745)])[0],e,.034,.028,c); s.limb(e,(-.225,.520+a),.026,.020,SKIN); s.ink([(-.230,.540+a),(-.255,.430+a)],.010,'#9aa3a5'); e=(.160,.555); s.limb(z([(.092,.745)])[0],e,.034,.028,c); s.limb(e,(.070,.500),.026,.020,SKIN); return s.done()
def eater(k,c='#7d9fb8',tr='#5a5650',hair='#2a2434'):
    """On a low stool over a bowl, facing right"""
    s=Sheet(.70,.86,.34,.82,33); a=(0,.030)[k]; s.leg((-.06,.170),(.135,.215),(.115,.035),.058,.046,.030,tr); s.part([(.085,.045),(.190,.036),(.196,.004),(.085,.0)],'#8a6a5c',shade=.3)
    s.part([(-.055,.470),(.020,.480),(.066,.430),(.056,.300),(.034,.130),(-.120,.120),(-.126,.260),(-.096,.400)],c,shade=.42,lit=.45); face(s,.030,.575-a*.4,hair); s.part([(.074,.606-a*.4),(.066,.640-a*.4),(.026,.660-a*.4),(-.020,.652-a*.4),(-.044,.616-a*.4),(-.040,.560-a*.4),(-.014,.596-a*.4),(.030,.616-a*.4)],hair,shade=.4); e=(.095,.300); s.limb((.0,.430),e,.034,.028,c); s.limb(e,(.180,.375+a),.026,.020,SKIN); s.ink([(.175,.385+a),(.245,.345+a)],.006,'#8a5d4a'); return s.done()
def carrier(k):
    """Walking the street with two baskets of fruit on a pole"""
    s=Sheet(1.30,1.16,.65,1.10,35); b=.010*cos(2*pi*k/4*2); d=(.085,.0,-.085,.0)[k]; u=(0,.03,0,.03)[k]
    s.leg((-.005,.46+b),(.02-d*.4,.25),(-d,.045+(u if k==1 else 0)),.056,.044,.030,'#3f3d49'); s.leg((.005,.46+b),(.03+d*.4,.25),(d,.045+(u if k==3 else 0)),.058,.046,.032,'#4c4a57'); [s.part([(x-.03,.03),(x+.06,.03),(x+.066,.0),(x-.03,.0)],'#8a6a5c') for x in (-d,d)]
    s.part([(-.050,.790+b),(.026,.795+b),(.064,.740+b),(.070,.56+b),(.082,.39+b),(-.080,.39+b),(-.076,.58+b),(-.070,.720+b)],'#8a6fa0',shade=.42,lit=.45); face(s,.020,.885+b,'#2f2836'); cone(s,.016,.905+b,.140)
    s.ink([(-.50,.715+b),(-.25,.765+b),(0,.780+b),(.25,.765+b),(.50,.715+b)],.018,'#b98a5a')
    for m,cs in ((-1,('#e0903f','#e9b84f')),(1,('#8fb75c','#d9563f'))):
        x=m*.48; y=.235-b; [s.ink([(m*.49,.715+b),(x+q,y+.05)],.006,'#a98a62') for q in (-.10,.10)]; r=np.random.default_rng(8+m); [s.dot(x+q,y+.075+z,.036,.034,cs[r.integers(2)],shade=.3) for q,z in ((-.09,0),(-.03,.01),(.03,.01),(.09,0),(-.055,.050),(.0,.060),(.055,.050))]; s.part([(x-.125,y+.055),(x+.125,y+.055),(x+.085,y-.050),(x-.085,y-.050)],'#b98a5a',curve=False,shade=.4)
    e=(.100,.640+b); s.limb((.0,.735+b),e,.033,.027,'#8a6fa0'); s.limb(e,(.135,.755+b),.026,.020,SKIN); return s.done()
def egret(k):
    s=Sheet(.70,.60,.35,.32,4); W='#f7f3e8'; s.ink([(.10,.0),(.24,-.012)],.008,'#4a4650')
    s.part([(-.12,.010),(-.04,.035),(.07,.020),(.13,-.004),(.04,-.026),(-.07,-.022)],W,shade=.3); s.part([(-.10,.015),(-.155,.045),(-.175,.030),(-.135,.0),(-.09,-.012)],W,shade=.25); s.part([(-.165,.045),(-.24,.022),(-.165,.026)],'#e0a045',curve=False,shade=.1)
    up=[(-.05,.015),(-.02,.12),(.06,.24),(.13,.25),(.10,.12),(.06,.015)]; mid=[(-.05,.01),(.01,.07),(.12,.11),(.22,.09),(.14,.03),(.05,.005)]; dn=[(-.05,.01),(-.01,-.10),(.07,-.19),(.13,-.18),(.10,-.07),(.05,.0)]; s.part((up,mid,dn)[k],W,shade=.35,lit=.5); return s.done()
def kite():
    s=Sheet(1.1,.90,.55,.42,6); s.ink([(0,-.10),(.03,-.25),(-.03,-.36),(.02,-.46)],.010,'#e6b9a2')
    s.part([(-.46,.17),(-.30,.02),(0,-.06),(.30,.02),(.46,.17),(.26,.15),(0,.12),(-.26,.15)],'#d9694c',shade=.25,lit=.5); s.part([(-.20,-.10),(0,-.16),(.20,-.10),(.10,-.045),(-.10,-.045)],'#eec27a',shade=.25); s.ink([(0,.12),(0,-.15)],.010,'#7a4a3c'); s.ink([(-.44,.165),(-.24,.055),(0,.02),(.24,.055),(.44,.165)],.007,'#7a4a3c',.8); [s.dot(m*.20,.085,.030,.024,'#f6e6cf',shade=.1) for m in (-1,1)]; return s.done()
def flag(k):
    s=Sheet(.75,1.55,.12,1.45,8); s.ink([(0,.0),(0,1.36)],.030,'#8a6a5c'); s.dot(0,1.37,.028,.028,'#d9c39a'); f=2*pi*k/6; xs=np.linspace(0,1,12); w=lambda x:.035*x*sin(f-x*5.2); s.part([(x*.48,1.32-.115*x+w(x)) for x in xs]+[(x*.48,1.04+.125*x+w(x)) for x in xs[::-1]],'#d2553b',curve=False,shade=.35,lit=.5); return s.done()
def run3(j): n,f,a=j; return n,globals()[f](*a)
JV=[(f'bike{q}{i}','bike',(q,i)) for q in range(4) for i in range(2)]+[(f'tax{i}','taxi',(i,)) for i in range(2)]+[(f'txl{i}','taxi',(i,True)) for i in range(2)]+[(f'ven{i}','vendor',(i,)) for i in range(2)]+[(f'sel{i}','vendor',(i,'#6f97a8','#e6b45c')) for i in range(2)]+[(f'eat{i}','eater',(i,)) for i in range(2)]+[(f'sip{i}','eater',(i,'#d98f7a','#6d7486','#3a2f33')) for i in range(2)]+[(f'car{i}','carrier',(i,)) for i in range(4)]+[(f'eg{i}','egret',(i,)) for i in range(3)]+[('kite','kite',())]+[(f'flag{i}','flag',(i,)) for i in range(6)]
AN={'bik':(.66,1.12),'tax':(1.32,1.08),'txl':(1.32,1.08),'ven':(.42,1.05),'sel':(.42,1.05),'eat':(.34,.82),'sip':(.34,.82),'car':(.65,1.10),'eg0':(.35,.32),'eg1':(.35,.32),'eg2':(.35,.32),'kit':(.55,.42),'fla':(.12,1.45)}
if __name__=='__main__':
    with Pool(8) as pool: fr=pool.map(run3,JV,chunksize=1)
    x=y=row=0; at={}; place=[]
    for n,im in sorted(fr,key=lambda f:-f[1].height):
        ox,oy=AN[n[:3]]; b=im.getbbox(); c=im.crop(b)
        if x+c.width+4>2048: x=0; y+=row+4; row=0
        at[n]=[x,y,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; place.append((c,(x,y))); x+=c.width+4; row=max(row,c.height)
    sh=Image.new('RGBA',(2048,y+row)); [sh.paste(c,p) for c,p in place]; sh.save('../../public/walk/viet.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/viet.json','w')); bg=Image.new('RGBA',sh.size,'#8d949c'); bg.alpha_composite(sh); bg.convert('RGB').save('out/viet.jpg',quality=88)
