"""For the rain: him under an umbrella, the corgis in raincoats, and the plane that brought him. Its own sheet, wet.webp. python3 wet.py"""
import people as pp, json, turn
from people import *
import numpy as np
COAT='#dcb04a'
def brolly(s,x,y,tilt=0,back_=False):
    """An umbrella with its handle at x,y"""
    top=.53; R=lambda l:rot([(x+a,y+b) for a,b in l],(x,y),tilt)
    s.ink(R([(0,-.085),(0,top+.03)]),.011,'#4a4458'); s.ink(R([(0,-.085),(.014,-.103),(.032,-.091)]),.012,'#7a5a4a')
    e=[(-.345,.265),(-.245,.300),(-.125,.290),(0,.306),(.125,.290),(.245,.300),(.345,.265)]; dome=[(.345*cos(t),.268+(top-.268)*sin(t)**.86) for t in np.linspace(0,pi,26)]
    under=[(a,b+.018) for a,b in e]; s.part(R(dome+[(a,b) for a,b in e]),'#c9553d',curve=False,shade=.42,lit=.5)
    for k in (-.62,-.24,.24,.62): s.ink(R([(k*.345*z,.268+(top-.268)*np.sqrt(max(0,1-(1-t)**2)) if 0 else .292+(top-.292)*(1-t**2.2)) for t,z in ((1,1),(.75,.84),(.5,.62),(.25,.34),(0,0))]),.005,'#8f3a2c',.7)
    s.ink(R([(0,top),(0,top+.035)]),.012,'#4a4458')
def held(kind,p=0):
    """The walk again, with the near hand up holding the umbrella"""
    keep_arm,keep_done,keep_sheet=pp.arm,Sheet.done,pp.Sheet; at=[None]
    def arm(s,sx,sy,a,b,far):
        if far: return keep_arm(s,sx,sy,a*.8,b,far)
        a,b=.42,1.92; e=(sx+sin(a)*.158,sy-cos(a)*.158); h=(e[0]+sin(a+b)*.150,e[1]-cos(a+b)*.150); brolly(s,h[0]+.010,h[1]+.045,-.05); keep_arm(s,sx,sy,a,b,far)
    class Tall(Sheet):
        def __init__(s,w,h,ox,oy,seed=1): super().__init__(1.10,1.72,.52,1.66,seed)
    pp.arm=arm; pp.Sheet=Tall; im=pp.man(kind,p); pp.arm,pp.Sheet=keep_arm,keep_sheet; return im
def held_back():
    keep=pp.Sheet
    class Tall(Sheet):
        def __init__(s,w,h,ox,oy,seed=1): super().__init__(1.10,1.72,.52,1.66,seed); brolly(s,.030,.835,.0)
    pp.Sheet=Tall; im=pp.back(); pp.Sheet=keep; return im
def held_turn(a):
    """On his way round, the umbrella passing from in front of him to over his shoulder"""
    x,y={30:(.128,.745),60:(.082,.738),90:(.030,.728),-30:(.118,.745),-60:(.074,.740)}[a]; keep=pp.Sheet
    class Tall(Sheet):
        def __init__(s,w,h,ox,oy,seed=1): super().__init__(1.10,1.72,.52,1.66,seed); brolly(s,x+.010,y+.052,-.05*turn.C_(a))
    pp.Sheet=Tall; im=turn.turned(a,(x,y)); pp.Sheet=keep; return im
def dog(who,kind,p=0):
    op=Sheet.part; k=.66
    def part(s,pts,col,*a,**kw):
        q=[tuple(v) for v in np.array(pts,float)[:2]] if len(pts)>4 else None
        op(s,pts,col,*a,**kw)
        if q is None: return
        x0,y0=q[0][0]/k,q[0][1]/k
        if kind=='trot' and abs(x0+.250)<.004 and .18<y0<.22 and len(pts)==11:                 # over the back, buttoned at the chest
            b=y0-.200; op(s,[((x)*k,(y+b)*k) for x,y in ((-.236,.205),(-.222,.282),(-.120,.310),(.040,.307),(.150,.318),(.176,.262),(.150,.176),(.060,.150),(-.080,.146),(-.190,.158))],COAT,shade=.36,lit=.5)
        if kind=='sit' and abs(x0+.200)<.004 and abs(y0-.010)<.004 and len(pts)==8: op(s,[(x*k,y*k) for x,y in ((-.196,.075),(-.150,.205),(-.050,.335),(.050,.345),(.086,.270),(.050,.180),(-.020,.110),(-.110,.070))],COAT,shade=.36,lit=.5)
        if kind=='rear' and abs(pts[0][0]+.0754)<.003 and len(pts)==8: op(s,[(x*.92,y*.92) for x,y in ((-.098,.060),(.098,.060),(.082,.145),(.048,.200),(-.048,.200),(-.082,.145))],COAT,shade=.36,lit=.5)
    Sheet.part=part; im=corgi(who,kind,p); Sheet.part=op; return im
def plane():
    """Coming in to land, seen from the side, heading left. No markings."""
    s=Sheet(1.60,.62,.80,.31,9); W='#eef0ee'
    s.part([(.10,.02),(.30,.10),(.40,.10),(.26,-.01)],'#b9c3ca',curve=False,shade=.3)
    s.part([(-.70,-.012),(-.655,.030),(-.56,.058),(-.30,.066),(.30,.066),(.58,.052),(.70,.030),(.70,.018),(.50,-.030),(.20,-.052),(-.40,-.056),(-.60,-.046),(-.68,-.030)],W,shade=.45,lit=.35)
    s.part([(.46,.050),(.60,.230),(.690,.230),(.665,.040)],'#7f9aa8',curve=False,shade=.3); s.part([(.52,.020),(.70,.060),(.76,.060),(.64,.005)],'#a9b5bd',curve=False,shade=.3)
    s.part([(-.13,-.020),(.10,-.150),(.215,-.165),(.13,-.018)],'#a3b0b9',curve=False,shade=.35); s.part([(-.075,-.078),(-.060,-.055),(.030,-.055),(.050,-.078),(.030,-.104),(-.055,-.104)],'#c5cdd2',shade=.45)
    for x in np.arange(-.52,.50,.044): s.dot(x,.022,.0075,.0095,'#5b7180',under=0,lit=0,shade=0)
    s.part([(-.655,.026),(-.615,.040),(-.585,.040),(-.590,.018),(-.650,.014)],'#4a6070',under=0,shade=0,lit=0); s.ink([(-.44,-.05),(-.44,-.085)],.008,'#6d7a84'); s.dot(-.44,-.094,.013,.013,'#3e4652'); s.ink([(.02,-.05),(.02,-.10)],.009,'#6d7a84'); s.dot(.02,-.112,.016,.016,'#3e4652'); return s.done()
def run2(j): n,f,a=j; return n,{'h':held,'hb':held_back,'t':held_turn,'dt':lambda w,k:turn.corgi_turn(w,k,COAT),'d':dog,'pl':plane}[f](*a)
JB=[(f'w{i}','h',('walk',i/16)) for i in range(16)]+[(f'run{i}','h',('run',i/12)) for i in range(12)]+[(f'stand{i}','h',('stand',i/3)) for i in range(3)]+[('jump','h',('jump',)),('back','hb',())]+[(n,'t',(a,)) for n,a in turn.TURNS+(('front',90),)]+[(f'{w}{i}','d',(w,'trot',i/8)) for w in DOG for i in range(8)]+[(w+k,'dt',(w,k)) for w in DOG for k in 'qf']+[(f'{w}s','d',(w,'sit')) for w in DOG]+[(f'{w}b','d',(w,'rear')) for w in DOG]+[('plane','pl',())]
if __name__=='__main__':
    with Pool(8) as pool: fr=pool.map(run2,JB,chunksize=1)
    x=y=row=0; at={}; Wd=2048; place=[]
    for n,im in sorted(fr,key=lambda f:-f[1].height):
        ox,oy=(.80,.31) if n=='plane' else (.30,.39) if n[:3] in('red','sab') else (.52,1.66); b=im.getbbox(); c=im.crop(b)
        if x+c.width+4>Wd: x=0; y+=row+4; row=0
        at[n]=[x,y,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; place.append((c,(x,y))); x+=c.width+4; row=max(row,c.height)
    sh=Image.new('RGBA',(Wd,y+row)); [sh.paste(c,p) for c,p in place]; sh.save('../../public/walk/wet.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/wet.json','w')); bg=Image.new('RGBA',sh.size,'#aab4bb'); bg.alpha_composite(sh); bg.convert('RGB').save('out/wet.jpg',quality=88); print(sh.size)
