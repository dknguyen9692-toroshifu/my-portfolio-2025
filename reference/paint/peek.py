import json,sys
from PIL import Image
def peek(cam,view,out,scale=1.0):
    o=Image.new('RGBA',(view,1080)); f=.60; c0=1250-.70*view
    for n,y,p,q in [('sky',0,.02,1.25),('clouds',0,.03,1.25),('m1',470,.06,1.25),('m2',560,.12,1.25),('m3',640,.2,1.25),('hill',730,.4,1.25),('ground',470,1,1.5),('tuft',840,1,1.5),('front',910,1.3,1)]:
        im=Image.open(f'../../public/walk/{n}.webp').convert('RGBA'); x=(1200-f*view+p*(cam-c0)) if p<.9 else cam if p==1 else (cam-c0)*1.3
        o.alpha_composite(im.resize((int(im.width/q),int(im.height/q)),Image.LANCZOS),(0,y),(int(max(0,x)),0))
    o.convert('RGB').resize((int(view*scale),int(1080*scale)),Image.LANCZOS).save(out)
if __name__=='__main__':
    peek(375,1728,'out/a.jpg',.9); peek(1500,1728,'out/b.jpg',.9); peek(2600,1728,'out/c.jpg',.9)
    if len(sys.argv)>1 and sys.argv[1]=='strip': peek(500,2000,'out/strip.png'); Image.open('out/strip.png').crop((0,300,2000,960)).save('../../public/walk/strip.webp',quality=80)   # the Quick menu's sky
