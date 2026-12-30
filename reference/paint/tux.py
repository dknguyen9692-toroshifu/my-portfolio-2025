"""The wedding clothes: every pose of his in a tuxedo, and the bride. Its own sheet, tux.webp. python3 tux.py"""
import people as pp, json, turn
from people import *
import numpy as np
SW={JACKET:'#34354a','#345780':'#2a2b3e','#2d4c70':'#4c4e68','#3b618a':'#2f3044','#33547a':'#2a2b3d','#2b4668':'#232434',TROUSER:'#3d3e52','#80736d':'#303144','#8f806f':'#34354a',SHOE:'#2b2a38','#b9b2ae':'#24232f','#8d7a72':'#1f1e2a','#6f6468':'#1c1b26','#d9d0c4':'#2b2a38'}
def dress_up():
    op,oi=Sheet.part,Sheet.ink
    Sheet.part=lambda s,p,col,*a,**k:op(s,p,SW.get(col,col),*a,**k); Sheet.ink=lambda s,p,w,col,*a,**k:oi(s,p,w,SW.get(col,col),*a,**k)
    def bow(s,cx,cy,ph,lift=0,tail=.24):           # where the scarf was: a white collar, shirt front and bow tie
        s.part([(cx-.040,cy+.010),(cx+.012,cy+.020),(cx+.052,cy+.004),(cx+.050,cy-.026),(cx,cy-.030),(cx-.044,cy-.018)],'#f6efe4',shade=.3,lit=.3); s.part([(cx+.028,cy-.018),(cx+.056,cy-.022),(cx+.074,cy-.110),(cx+.070,cy-.185),(cx+.060,cy-.110)],'#f6efe4',shade=.2,lit=.3)
        for a,b in ((.022,.030),(.076,.030)): s.part([(cx+.050,cy-.022),(cx+a,cy-.004),(cx+a,cy-.044)],'#1e1d2a',curve=False,shade=.2)
        s.dot(cx+.024,cy-.108,.010,.010,'#f3b9a8',under=.1)                                                                  # a flower on the lapel
    pp.scarf=bow
    def collar(s,a,wide):                          # the same, on his way round (turn.py)
        w=wide(.054,.064); o=.006*turn.C_(a); s.part([(-w+o,.822),(-w*.7+o,.842),(o,.846),(w*.7+o,.842),(w+o,.818),(w*.6+o,.798),(o,.790),(-w*.6+o,.798)],'#f6efe4',shade=.3,lit=.3)
        if a<0: return
        x=.066*turn.C_(a)+.004*turn.C_(a); k=max(.42,abs(turn.S_(a)))
        for m in (-1,1): s.part([(x,.800),(x+m*.036*k,.822),(x+m*.036*k,.778)],'#1e1d2a',curve=False,shade=.2)
        s.dot(x,.800,.008,.009,'#2b2a38',shade=.2)
    def shirt(s,on,a):
        s.part([on(-.040,.815),on(0,.822),on(.040,.815),on(.022,.700),on(0,.610),on(-.022,.700)],'#f6efe4',shade=.25,lit=.3); [s.dot(*on(0,y),.0045,.0045,'#4c4e68',under=0) for y in (.740,.690)]
        for m in (-1,1): s.part([on(m*.034,.815),on(m*.066,.770),on(m*.052,.720),on(0,.600),on(m*.020,.700)],'#2a2b3e',shade=.3,lit=.35)
        s.dot(*on(-.062,.715),.011,.011,'#f3b9a8',under=.1)
    pp.wrap=collar; pp.front_of=shirt
def groom_back():
    keep=Sheet.part,Sheet.ink; RED={'#b4452f','#d9694c'}
    def part(s,p,col,*a,**k):
        if col=='#b4452f': return
        if col==SCARF: p=[(-.058,.838),(0,.846),(.058,.838),(.060,.822),(0,.812),(-.060,.822)]; col='#f6efe4'
        return keep[0](s,p,col,*a,**k)
    def ink(s,p,w,col,*a,**k):
        if col=='#8f3324': return
        return keep[1](s,p,w,col,*a,**k)
    Sheet.part,Sheet.ink=part,ink; im=back(); Sheet.part,Sheet.ink=keep; return im
def bride(p,up=0.):
    """White dress, a short veil, flowers. up: 0 holding them low .. 1 thrown up high"""
    s=Sheet(1.10,1.42,.55,1.36,7); H='#332a3a'; W='#fbf3e8'; b=.004*sin(2*pi*p); z=lambda l,k=.92:[(x*k,y*k) for x,y in l]; sway=.012*sin(2*pi*p)
    s.part(z([(-.070,1.00),(.070,1.00),(.130,.86),(.165+sway,.62),(.190+sway,.44),(0,.40),(-.190+sway,.44),(-.165+sway,.62),(-.130,.86)]),'#f3e9e4',al=.62,shade=.3,lit=.5,under=.05)      # veil
    s.part(z([(-.092,.93),(-.098,.84),(-.070,.78),(.070,.78),(.098,.84),(.092,.93),(0,1.02)]),H,shade=.4)
    s.part(z([(-.052,.800),(-.020,.785),(.020,.785),(.052,.800),(.086,.770),(.082,.68),(.070,.60),(.120,.44),(.190,.22),(.250,.010),(.10,-.008),(-.10,-.008),(-.250,.010),(-.190,.22),(-.120,.44),(-.070,.60),(-.082,.68),(-.086,.770)]),W,shade=.30,lit=.35)
    for x in (-.7,-.35,0,.35,.7): s.ink(z([(x*.09,.56),(x*.19,.30),(x*.30,.02)]),.004,'#d9c6c6',.65)
    s.ink(z([(-.070,.602),(0,.588),(.070,.602)]),.010,'#eab9a4',.8); s.ink(z([(-.235,.040),(-.1,.018),(.1,.018),(.235,.040)]),.006,'#e6cfc4',.8)
    s.part(z([(-.024,.86),(.024,.86),(.036,.790),(0,.768),(-.036,.790)]),SKIN,shade=.6)
    s.part(z([(-.074,.93),(-.072,.880),(-.046,.838),(0,.822),(.046,.838),(.072,.880),(.074,.93),(.05,.985),(-.05,.985)]),SKIN,shade=.36,lit=.3)
    for m in (-1,1): s.part(z([(m*-.004,1.022),(m*.064,1.004),(m*.098,.950),(m*.094,.870),(m*.076,.850),(m*.074,.890),(m*.058,.935),(m*.012,.980)]),H,lit=.45)
    for x,y,c in ((-.070,.965,'#f3b9a8'),(-.044,.992,'#fbeadb'),(-.012,1.006,'#f0a58f'),(.020,1.007,'#fbeadb'),(.050,.990,'#f3b9a8'),(.073,.962,'#fbeadb')): s.dot(x*.98,y*.94,.017,.015,c,under=.15,shade=.25)
    for m in (-1,1): s.dot(m*.030,.823,.0062,.0098,'#241f2b',under=0,lit=0); s.ink([(m*.044,.846),(m*.032,.851),(m*.020,.849)],.004,'#4a3a44',.7); s.dot(m*.044,.800,.012,.008,'#e88f78',al=.5,under=0,shade=0,lit=0)
    s.ink([(-.020,.793),(-.010,.783),(.010,.783),(.020,.793)],.005,'#a4584c'); s.ink([(0,.812),(.003,.806)],.004,'#c98a70',.8)
    bx,by=.010,.505+b+.50*up
    for m in (-1,1):
        sh=(m*.080,.700); el=(m*(.140+.030*up),.575+.215*up); hd=(bx+m*(.022+.075*up),by-.012+.03*up); s.leg(sh,el,hd,.028,.024,.018,SKIN,shade=.4); s.dot(*hd,.019,.016,SKIN)
    bouquet(s,bx,by) if up<.9 else None
    return s.done()
def bouquet(s,bx,by):
    s.part([(bx-.020,by-.02),(bx+.020,by-.02),(bx+.012,by-.095),(bx-.012,by-.095)],'#7d9a72',shade=.4)
    for x,y,rr,c in ((-.052,.012,.022,'#8aa57c'),(.052,.010,.022,'#8aa57c'),(0,.056,.022,'#8aa57c'),(-.030,.030,.025,'#f3b9a8'),(.030,.030,.025,'#fbeadb'),(0,.010,.027,'#e9937c'),(-.030,.0,.021,'#fbeadb'),(.032,.0,.021,'#f3b9a8'),(.004,.042,.020,'#fbeadb')): s.dot(bx+x,by+y,rr,rr*.92,c,shade=.35,lit=.4,under=.2)
def flowers(): s=Sheet(.30,.30,.15,.15,5); bouquet(s,0,0); return s.done()
def run2(j):
    n,k,a=j; dress_up()
    return n,(groom_back() if n=='back' else turn.turned(*a) if k=='turn' else pp.man(*a) if k=='man' else bride(*a) if k=='bride' else flowers())
JB=[(f'w{i}','man',('walk',i/16)) for i in range(16)]+[(f'run{i}','man',('run',i/12)) for i in range(12)]+[(f'stand{i}','man',('stand',i/3)) for i in range(3)]+[('jump','man',('jump',)),('back','man',())]+[(n,'turn',(a,)) for n,a in turn.TURNS+(('front',90),)]+[(f'b{i}','bride',(i/2,)) for i in range(2)]+[('bu','bride',(0,1.)),('bm','bride',(0,.5)),('fl','fl',())]
if __name__=='__main__':
    with Pool(8) as pool: fr=pool.map(run2,JB,chunksize=1)
    x=y=row=0; at={}; Wd=2048; place=[]
    for n,im in sorted(fr,key=lambda f:-f[1].height):
        ox,oy=(.55,1.36) if n[0]=='b' and n!='back' else (.15,.15) if n=='fl' else (.48,1.10); b=im.getbbox(); c=im.crop(b)
        if x+c.width+4>Wd: x=0; y+=row+4; row=0
        at[n]=[x,y,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; place.append((c,(x,y))); x+=c.width+4; row=max(row,c.height)
    sh=Image.new('RGBA',(Wd,y+row)); [sh.paste(c,p) for c,p in place]; sh.save('../../public/walk/tux.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/tux.json','w')); bg=Image.new('RGBA',sh.size,'#a98fa6'); bg.alpha_composite(sh); bg.convert('RGB').save('out/tux.jpg',quality=88); print(sh.size)
