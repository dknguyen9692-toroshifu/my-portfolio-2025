"""Small extras on one sheet, extras.webp: him sitting on the ridge with his back to us (dry, and under his umbrella), him facing us, his partner blowing him a kiss, and the corgis barking. python3 extras.py"""
import json
from people import *
from wet import brolly
DOWN=.335
class Low(Sheet):
    """Everything drawn on it sits lower by s.dn"""
    dn=0
    def part(s,p,col,*a,**k): super().part([(x,y-s.dn) for x,y in p],col,*a,**k)
    def ink(s,p,w,col,al=1.): super().ink([(x,y-s.dn) for x,y in p],w,col,al)
def seated(rain=False):
    s=Low(1.10,1.72,.52,1.66,3) if rain else Low(.96,1.16,.48,1.10,3)
    if rain: brolly(s,.030,.835-DOWN,.0)
    for m,c in ((-1,'#8f806f'),(1,TROUSER)): s.part([(0,.150),(m*.090,.150),(m*.175,.118),(m*.222,.070),(m*.214,.026),(m*.150,.004),(0,.0)],c,shade=.45)
    s.dn=DOWN
    for m in (-1,1): s.dot(m*.176,.440,.021,.018,SKIN); s.leg((m*.098,.760),(m*.158,.610),(m*.170,.470),.040,.034,.027,JACKET if m>0 else '#3b618a')
    s.part([(-.060,.822),(.060,.822),(.112,.780),(.118,.62),(.114,.48),(.126,.375),(0,.352),(-.126,.375),(-.114,.48),(-.118,.62),(-.112,.780)],JACKET,shade=.42,lit=.42); s.part([(-.124,.402),(.124,.402),(.127,.374),(0,.350),(-.127,.374)],'#345780',shade=.3,lit=.2,under=.15); s.ink([(.0,.76),(.004,.40)],.004,'#2d4c70',.5)
    for m in (-1,1): s.dot(m*.086,.905,.013,.020,SKIN)
    s.part([(0,1.028),(.060,1.014),(.094,.965),(.090,.905),(.070,.862),(.030,.842),(-.030,.842),(-.070,.862),(-.090,.905),(-.094,.965),(-.060,1.014)],HAIR,shade=.5,lit=.45)
    for k in range(5): s.ink([(-.052+.026*k,.985-abs(k-2)*.012),(-.060+.030*k,.930),(-.044+.022*k,.872)],.004,'#4a4152',.55)
    L=[(.030+.15*t,.806-.13*t+.016*sin(1.2-4.4*t)*t,.022+.008*t) for t in np.linspace(0,1,9)]; s.part([(x,y+w) for x,y,w in L]+[(x,y-w) for x,y,w in L[::-1]],'#b4452f',shade=.4); s.part([(-.080,.838),(0,.850),(.080,.838),(.086,.806),(0,.786),(-.086,.806)],SCARF,shade=.42); s.ink([(-.066,.822),(0,.812),(.066,.822)],.004,'#8f3324',.55)
    s.dn=0; return s.done()
def front(blink=False):
    """Him facing us: his hands at his sides, his scarf over one shoulder, his glasses"""
    s=Sheet(.96,1.16,.48,1.10,3)
    for m,c in ((-1,'#8f806f'),(1,TROUSER)): s.part([(m*.004,.47),(m*.082,.47),(m*.080,.25),(m*.070,.035),(m*.018,.035),(m*.012,.25)],c,shade=.45); s.part([(m*.010,.040),(m*.040,.052),(m*.074,.040),(m*.086,.004),(m*.060,-.010),(m*.018,-.008),(m*.006,.008)],SHOE,shade=.42); s.ink([(m*.012,.000),(m*.046,-.006),(m*.080,.002)],.006,'#8d7a72',.8)
    for m in (-1,1): s.dot(m*.150,.405,.019,.022,SKIN); s.leg((m*.098,.760),(m*.142,.600),(m*.150,.440),.040,.034,.027,JACKET if m>0 else '#3b618a')
    s.part([(-.060,.822),(.060,.822),(.112,.780),(.118,.62),(.112,.48),(.122,.385),(0,.374),(-.122,.385),(-.112,.48),(-.118,.62),(-.112,.780)],JACKET,shade=.42,lit=.42); s.part([(-.121,.412),(.121,.412),(.123,.386),(0,.374),(-.123,.386)],'#345780',shade=.3,lit=.2,under=.15)
    s.ink([(.0,.77),(.0,.39)],.005,'#2d4c70',.8); [s.dot(.012,y,.0055,.0055,'#c9d3da',under=0) for y in (.68,.59,.50)]; [s.ink([(m*.040,.500),(m*.086,.512)],.005,'#2d4c70',.7) for m in (-1,1)]
    s.part([(-.030,.862),(.030,.862),(.036,.800),(-.036,.800)],SKIN,shade=.7)
    for m in (-1,1): s.dot(m*.084,.915,.014,.021,SKIN)
    s.part([(-.082,.950),(-.080,.900),(-.056,.856),(0,.836),(.056,.856),(.080,.900),(.082,.950),(.050,1.005),(-.050,1.005)],SKIN,shade=.36,lit=.3)
    s.part([(-.088,.915),(-.096,.960),(-.076,1.012),(-.030,1.036),(.030,1.038),(.078,1.014),(.098,.960),(.088,.915),(.076,.940),(.066,.972),(.030,.984),(-.010,.972),(-.044,.984),(-.070,.966),(-.077,.940)],HAIR,shade=.45,lit=.45)
    for k in range(4): s.ink([(-.040+.028*k,1.022),(-.052+.032*k,.985)],.004,'#4a4152',.6)
    for m in (-1,1):
        s.ink([(m*.050,.950),(m*.034,.955),(m*.020,.952)],.0055,HAIR,.9)
        if blink: s.ink([(m*.044,.918),(m*.034,.914),(m*.024,.918)],.005,'#241f2b')
        else: s.dot(m*.034,.919,.0068,.0108,'#241f2b',under=0,lit=0); s.dot(m*.034+.002,.923,.002,.002,'#ffffff',under=0,lit=0,shade=0)
        s.dot(m*.034,.919,.026,.026,'#fff1cf',al=.16,under=0,shade=0,lit=0); s.ring(m*.034,.919,.0265,.0062,'#211d2a'); s.ink([(m*.060,.922),(m*.080,.925)],.005,'#211d2a'); s.dot(m*.050,.884,.013,.008,'#e88f78',al=.42,under=0,lit=0,shade=0)
    s.ink([(-.008,.921),(.008,.921)],.0055,'#211d2a'); s.ink([(.001,.902),(.005,.894),(-.002,.892)],.004,'#c98a70',.8); s.ink([(-.020,.875),(-.010,.867),(.010,.867),(.020,.875)],.005,'#a4584c')
    L=[(.040+.022*t,.800-.20*t+.008*sin(5*t),.026+.006*t) for t in np.linspace(0,1,8)]; s.part([(x-w,y) for x,y,w in L]+[(x+w,y) for x,y,w in L[::-1]],'#b4452f',shade=.4); x,y,w=L[-1]; [s.ink([(x+w*k,y),(x+w*k*1.1,y-.018)],.006,'#d9694c') for k in (-.6,0,.6)]
    s.part([(-.076,.842),(-.030,.832),(.030,.832),(.076,.842),(.088,.812),(.050,.780),(0,.770),(-.050,.780),(-.088,.812)],SCARF,shade=.42,lit=.45); s.ink([(-.066,.815),(0,.798),(.066,.815)],.004,'#8f3324',.55); return s.done()
def heart():
    s=Sheet(.24,.24,.12,.12,9); s.part([(.0,-.075),(-.040,-.040),(-.076,.002),(-.074,.040),(-.044,.062),(-.012,.050),(.0,.028),(.012,.050),(.044,.062),(.074,.040),(.076,.002),(.040,-.040)],'#e0665f',shade=.3,lit=.5); return s.done()
if __name__=='__main__':
    x=0; at={}; fr=[('sit',seated(),(.48,1.10)),('sitw',seated(True),(.52,1.66)),('front',front(),(.48,1.10)),('frontb',front(True),(.48,1.10)),('heart',heart(),(.12,.12))]+[(k,partner(0,False,k),(.40,1.05)) for k in ('lips','half','blow')]+[(k+'k',corgi(k,'bark'),(.30,.52)) for k in DOG]; sh=Image.new('RGBA',(1400,440))
    for n,im,(ox,oy) in fr: b=im.getbbox(); c=im.crop(b); sh.paste(c,(x,0)); at[n]=[x,0,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; x+=c.width+4
    sh=sh.crop((0,0,x,max(a[3] for a in at.values()))); sh.save('../../public/walk/extras.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/extras.json','w')); bg=Image.new('RGBA',sh.size,'#aab4bb'); bg.alpha_composite(sh); bg.convert('RGB').save('out/extras.png'); print(sh.size,at)
