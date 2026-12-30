"""What the last stretch looks out on: a clear morning, blue mountains, and hillsides cut into rice terraces. python3 hills.py morn|mts|ter1|ter2"""
import sys
from kit import *
import kit
WHICH=sys.argv[1]; Q=1.25
def unit(w,y0,y1): X,Y=setup(w*Q,(y1-y0)*Q); return X/Q,Y/Q+y0
save=lambda im,n,q=82:im.save(f'../../public/walk/{n}.webp',quality=q,method=6,alpha_quality=90)
if WHICH=='morn':
    X,Y=unit(2500,0,860); V=Y/860; sky=ramp(V+.05*(fbm(900,420,5)-.5),[(0,'#7fb2cf'),(.28,'#a3cbd8'),(.55,'#cfe2dc'),(.78,'#f2ead0'),(1,'#fbe3bd')])
    for sd,cy,h,k in ((61,.16,.13,.8),(71,.40,.10,.7),(81,.62,.07,.55)):                                      # a few high, thin clouds, lit from the right
        n=slant(620,95,sd,-.08,6); m=ss(.55,.76,n*.8+.26*np.exp(-((V-cy)/h)**2)); under=np.clip((np.roll(n,-int(16*Q),0)-n)*3+.55,0,1); sky=mix(sky,ramp(under,[(0,'#c3d3da'),(.5,'#f4ecdf'),(1,'#fff5e2')]),m*k)
    sky=mix(sky,hexc('#fff0c8'),.62*np.exp(-((X-1760)/470)**2-((V-.66)/.26)**2)); save(rgba(paint(sky,[(30,.0,6),(15,.0,6),(8,.0,5)],6,.7,.5),np.ones(X.shape)).convert('RGB'),'morn',80)
elif WHICH=='mts':
    X,Y=unit(2700,380,900); out=None; A=np.zeros(X.shape,np.float32); pic=np.zeros((*X.shape,3),np.float32)
    for base,amp,sd,c0,c1 in ((640,190,11,'#9dbcc9','#dbe4d8'),(700,170,23,'#7ea7b2','#d3e0cf'),(770,130,37,'#639489','#c9dcc0')):
        p=(base-amp*(line(430*Q,sd,6)-.42)*1.9).astype(np.float32); a=np.clip((Y-p[None])*Q/1.6+.5,0,1); d=Y-p[None]; fold=slant(120*Q,300*Q,sd+3,.55,5); c=mix(np.broadcast_to(hexc(c0),pic.shape),hexc(c1),ss(10,170,d)); c=c*(1+.20*(fold-.5)[...,None]); c=mix(c,hexc('#fff0cf'),.30*ss(.50,.66,fold)*ss(120,0,d)); pic=mix(pic,c,a) if A.any() else c; A=np.maximum(A,a)
    save(rgba(paint(pic,[(18,.0,5),(9,.02,5),(5,.03,4)],2,.9,.3),A),'mts')
else:
    near=WHICH=='ter2'; W0,y0,y1,base,N,sd=(3500,560,1000,985,11,5) if near else (3000,560,940,925,13,19); X,Y=unit(W0,y0,y1); u=X[0]; r=np.random.default_rng(sd)
    hill=line((640 if near else 520)*Q,sd+40,4); p=((900-250*ss(.36,.72,hill)-24*line(90*Q,sd+3)) if near else (770-170*(hill-.3)*1.5-14*line(70*Q,sd+3))).astype(np.float32); d=Y-p[None]; v=np.clip(d/(base-p[None]),0,1)
    f=N*v**.92*(base-p[None])/((330 if near else 260))+2.6*(fbm(460*Q,1100*Q,sd+5,3)-.5)+.55*(fbm(90*Q,500*Q,sd+6,3)-.5)+20; lv=np.floor(f).astype(int); t=f-lv      # each step of the hill
    q=X/(118 if near else 84)+lv*.618+.5*noise(60*Q,60*Q,sd+8); cell=(np.sin(np.floor(q)*12.9898+lv*78.233)*43758.5453)%1; edge=np.abs((q%1)-.5)*2
    cols=['#d9e9e4','#b9d9d8','#93bb60','#7dac57','#bccb68','#a7c463','#6c9f55']; ref=np.zeros((*X.shape,3),np.float32); k=(cell*len(cols)).astype(int)
    for i,c in enumerate(cols): ref=np.where((k==i)[...,None],hexc(c),ref)
    ref=mix(ref,hexc('#fff3d2'),np.where(k<2,.45*ss(.1,.5,t),.10)); ref=mix(ref,hexc('#5c8f54'),.7*ss(.93,.98,edge))
    lip=ss(.55,.62,t)*(1-ss(.68,.72,t)); ref=mix(ref,hexc('#e3dc8c'),lip*.75); ris=ss(.69,.75,t); ref=mix(ref,mix(np.broadcast_to(hexc('#5d9155'),ref.shape),hexc('#2f6650'),ss(.72,1,t)),ris)
    wood=ss(54 if near else 34,12,d+34*(fbm(70*Q,40*Q,sd+11)-.5)); ref=mix(ref,mix(np.broadcast_to(hexc('#2f6350'),ref.shape),hexc('#7da860'),ss(.45,.7,fbm(16*Q,12*Q,sd+12))),wood)
    ref=mix(ref,ref*.80,ss(.50,.68,fbm(330*Q,170*Q,sd+13))*.8); art=paint(ref,[(9,.0,4),(4.5,.03,4),(2.6,.04,3.4)],4,.9,.35); al=np.clip(d*Q+.5,0,1); im=rgba(art,al); dr=ImageDraw.Draw(im); P=lambda x,y:(x*Q,(y-y0)*Q); C=lambda s,k=1:tuple((np.clip(hexc(s)*k,0,1)*255).astype(int))+(255,); py=lambda x:float(np.interp(x,u,p))
    for x in np.sort(r.uniform(10,W0-10,900 if near else 700)):                                             # the trees along the tops
        h=r.uniform(8,24)*(1.2 if near else .8); y=py(x)+r.uniform(0,10); s=r.uniform(.8,1.2)
        for i in range(46): b=h*r.random(); a=r.normal(0,h*.30*(1.15-.6*b/h)); z=r.uniform(.9,2.6)*(1.1 if near else .8); w_=(a/h+b/h*.9)+r.normal(0,.22); dr.ellipse((*P(x+a-z*1.25,y-b-z*.7),*P(x+a+z*1.25,y-b+z*.7)),fill=C('#2b5c4c' if w_<.42 else '#4b8154' if w_<.80 else '#8fb262',s*r.uniform(.9,1.1)))
    for x in r.uniform(60,W0-60,9 if near else 12):                                                           # a few small roofs among the fields
        y=py(x)+r.uniform(70,150)*(1 if near else .7); s=1 if near else .62
        if y>base-90: continue
        dr.rectangle((*P(x-13*s,y-12*s),*P(x+13*s,y)),fill=C('#8a6a55')); dr.polygon([P(x-19*s,y-11*s),P(x+19*s,y-11*s),P(x+11*s,y-25*s),P(x-11*s,y-25*s)],fill=C('#b8815c')); dr.line([P(x-11*s,y-25*s),P(x+11*s,y-25*s)],fill=C('#f0d3a0'),width=2); dr.rectangle((*P(x-3*s,y-9*s),*P(x+3*s,y)),fill=C('#54433f'))
    o=np.asarray(im).astype(np.float32)/255; m=(.10+.55*ss(.52,.74,fbm(420*Q,60*Q,sd+20))*ss(20,130,d)) if near else (.30+.50*ss(40,190,d)); o[...,:3]=mix(o[...,:3],hexc('#eaf0df'),np.clip(m,0,.85)); save(rgba(o[...,:3],o[...,3]),WHICH)
