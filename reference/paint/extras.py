"""Small extras on one sheet, extras.webp: him sitting on the ridge with his back to us (dry, and under his umbrella), the two wedding rings, and his partner blowing him a kiss. python3 extras.py"""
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
def rings():
    s=Sheet(.40,.30,.20,.15,5)
    for x,y in ((-.052,-.010),(.052,.010)): s.ring(x,y,.076,.021,'#b9772c'); s.ring(x-.002,y+.003,.076,.011,'#f0bd62'); s.ink([(x+cos(t)*.077,y+.004+sin(t)*.077) for t in np.linspace(.5,1.9,12)],.006,'#fff0c4')
    s.ink([(-.052+cos(t)*.076,-.010+sin(t)*.076) for t in np.linspace(-.9,-.1,10)],.021,'#b9772c'); s.ink([(-.054+cos(t)*.076,-.007+sin(t)*.076) for t in np.linspace(-.9,-.1,10)],.011,'#f0bd62'); return s.done()
def heart():
    s=Sheet(.24,.24,.12,.12,9); s.part([(.0,-.075),(-.040,-.040),(-.076,.002),(-.074,.040),(-.044,.062),(-.012,.050),(.0,.028),(.012,.050),(.044,.062),(.074,.040),(.076,.002),(.040,-.040)],'#e0665f',shade=.3,lit=.5); return s.done()
if __name__=='__main__':
    x=0; at={}; fr=[('sit',seated(),(.48,1.10)),('sitw',seated(True),(.52,1.66)),('rings',rings(),(.20,.15)),('heart',heart(),(.12,.12))]+[(k,partner(0,False,k),(.40,1.05)) for k in ('lips','half','blow')]; sh=Image.new('RGBA',(1400,440))
    for n,im,(ox,oy) in fr: b=im.getbbox(); c=im.crop(b); sh.paste(c,(x,0)); at[n]=[x,0,c.width,c.height,round(b[0]-ox*OUTPX,1),round(b[1]-oy*OUTPX,1)]; x+=c.width+4
    sh=sh.crop((0,0,x,max(a[3] for a in at.values()))); sh.save('../../public/walk/extras.webp',quality=90,method=6); json.dump(at,open('../../src/walk/data/extras.json','w')); bg=Image.new('RGBA',sh.size,'#aab4bb'); bg.alpha_composite(sh); bg.convert('RGB').save('out/extras.png'); print(sh.size,at)
