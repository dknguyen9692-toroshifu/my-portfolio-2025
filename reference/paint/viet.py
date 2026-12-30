"""The living things of the last stretch: a water buffalo, egrets, a kite and the flag. python3 viet.py"""
from people import *
def buffalo(k):
    s=Sheet(2.05,1.15,1.00,1.08,3); B,B2,H='#6a6670','#55525e','#d9cdb8'; t=(0,.02)[k]
    for x,dx in ((-.20,.02),(.44,-.01)): s.limb((x,.42),(x+dx,.06),.066,.040,B2,shade=.5); s.dot(x+dx,.026,.046,.028,'#3f3b45')
    s.ink([(.62,.66),(.70,.54),(.69+4*t,.38),(.72+5*t,.27)],.020,B2); s.dot(.725+5*t,.235,.024,.044,'#3a3640')
    s.part([(-.40,.60),(-.31,.79),(-.12,.86),(.12,.80),(.36,.83),(.56,.76),(.64,.58),(.57,.38),(.30,.30),(-.05,.28),(-.30,.36)],B,shade=.46,lit=.5)
    for x,dx in ((-.28,-.02),(.52,.02)): s.limb((x,.46),(x+dx,.07),.082,.046,B,shade=.42); s.dot(x+dx-.006,.028,.052,.030,'#46424c')
    s.part([(-.18,.82),(-.38,.76),(-.56,.62-t),(-.56,.46-t),(-.40,.40),(-.22,.44)],B,shade=.35,lit=.5)
    s.part([(-.46,.66-t),(-.55,.69-t),(-.64,.62-t),(-.76,.42-t),(-.84,.30-t),(-.80,.235-t),(-.70,.235-t),(-.61,.34-t),(-.50,.45-t)],B,shade=.36,lit=.5)
    s.part([(-.84,.30-t),(-.80,.235-t),(-.70,.235-t),(-.70,.30-t),(-.78,.335-t)],'#8b838a',shade=.3)
    s.part([(-.58,.655-t),(-.53,.80-t),(-.38,.905-t),(-.20,.90-t),(-.36,.86-t),(-.46,.77-t),(-.50,.655-t)],H,shade=.4,lit=.6)
    s.part([(-.47,.64-t),(-.36,.70-t+3*t),(-.27,.65-t+3*t),(-.36,.60-t),(-.45,.59-t)],B2,shade=.3); s.dot(-.645,.525-t,.015,.017,'#1f1c26',under=0,lit=0); s.dot(-.795,.285-t,.010,.008,'#3a3640',under=0,lit=0,shade=0)
    s.ink([(-.80,.255-t),(-.90,.20-t),(-.93,.13-t)],.007,'#7fa257'); s.ink([(-.79,.25-t),(-.86,.17-t),(-.85,.10-t)],.007,'#93b562'); return s.done()
def egret(k):
    s=Sheet(.70,.60,.35,.32,4); W='#f7f3e8'; s.ink([(.10,.0),(.24,-.012)],.008,'#4a4650')
    s.part([(-.12,.010),(-.04,.035),(.07,.020),(.13,-.004),(.04,-.026),(-.07,-.022)],W,shade=.3); s.part([(-.10,.015),(-.155,.045),(-.175,.030),(-.135,.0),(-.09,-.012)],W,shade=.25); s.part([(-.165,.045),(-.24,.022),(-.165,.026)],'#e0a045',curve=False,shade=.1)
    up=[(-.05,.015),(-.02,.12),(.06,.24),(.13,.25),(.10,.12),(.06,.015)]; mid=[(-.05,.01),(.01,.07),(.12,.11),(.22,.09),(.14,.03),(.05,.005)]; dn=[(-.05,.01),(-.01,-.10),(.07,-.19),(.13,-.18),(.10,-.07),(.05,.0)]; s.part((up,mid,dn)[k],W,shade=.35,lit=.5); return s.done()
def perched():
    s=Sheet(.40,.60,.20,.56,5); W='#f7f3e8'; s.ink([(-.01,.0),(0,.14)],.008,'#4a4650'); s.ink([(.02,.0),(.02,.14)],.008,'#4a4650'); s.part([(-.05,.16),(-.03,.25),(.04,.24),(.13,.13),(.03,.12)],W,shade=.35); s.part([(-.045,.22),(-.055,.30),(-.03,.36),(-.055,.40),(-.075,.395),(-.06,.35),(-.085,.29),(-.07,.20)],W,shade=.25); s.dot(-.070,.402,.026,.021,W,shade=.2); s.part([(-.09,.408),(-.165,.388),(-.09,.392)],'#e0a045',curve=False,shade=.1); s.dot(-.078,.408,.005,.005,'#241f2b',under=0,lit=0,shade=0); return s.done()
def kite():
    s=Sheet(1.1,.90,.55,.42,6); s.ink([(0,-.10),(.03,-.25),(-.03,-.36),(.02,-.46)],.010,'#e6b9a2')
    s.part([(-.46,.17),(-.30,.02),(0,-.06),(.30,.02),(.46,.17),(.26,.15),(0,.12),(-.26,.15)],'#d9694c',shade=.25,lit=.5); s.part([(-.20,-.10),(0,-.16),(.20,-.10),(.10,-.045),(-.10,-.045)],'#eec27a',shade=.25); s.ink([(0,.12),(0,-.15)],.010,'#7a4a3c'); s.ink([(-.44,.165),(-.24,.055),(0,.02),(.24,.055),(.44,.165)],.007,'#7a4a3c',.8); [s.dot(m*.20,.085,.030,.024,'#f6e6cf',shade=.1) for m in (-1,1)]; return s.done()
def flag(k):
    s=Sheet(.75,1.55,.12,1.45,8); s.ink([(0,.0),(0,1.36)],.030,'#8a6a5c'); s.dot(0,1.37,.028,.028,'#d9c39a'); f=2*pi*k/6; xs=np.linspace(0,1,12); w=lambda x:.035*x*sin(f-x*5.2); s.part([(x*.48,1.32-.115*x+w(x)) for x in xs]+[(x*.48,1.04+.125*x+w(x)) for x in xs[::-1]],'#d2553b',curve=False,shade=.35,lit=.5); return s.done()
def run3(j): n,f,a=j; return n,globals()[f](*a)
JV=[(f'buf{i}','buffalo',(i,)) for i in range(2)]+[(f'eg{i}','egret',(i,)) for i in range(3)]+[('perch','perched',()),('kite','kite',())]+[(f'flag{i}','flag',(i,)) for i in range(6)]
AN={'buf':(1.00,1.08),'egr':(.35,.32),'eg0':(.35,.32),'eg1':(.35,.32),'eg2':(.35,.32),'per':(.20,.56),'kit':(.55,.42),'fla':(.12,1.45)}
if __name__=='__main__':
    with Pool(6) as pool: fr=pool.map(run3,JV,chunksize=1)
    x=y=row=0; at={}; place=[]
    for n,im in sorted(fr,key=lambda f:-f[1].height):
        ox,oy=AN[n[:3]]; b=im.getbbox(); c=im.crop(b)
        if x+c.width+4>1600: x=0; y+=row+4; row=0
        at[n]=[x,y,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; place.append((c,(x,y))); x+=c.width+4; row=max(row,c.height)
    sh=Image.new('RGBA',(1600,y+row)); [sh.paste(c,p) for c,p in place]; sh.save('../../public/walk/viet.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/viet.json','w')); bg=Image.new('RGBA',sh.size,'#a9cbbb'); bg.alpha_composite(sh); bg.convert('RGB').save('out/viet.jpg',quality=88)
