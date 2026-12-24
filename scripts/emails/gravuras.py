"""Gera as gravuras do topo dos e-mails (frontend/public/brand/email/hero-*.jpg).
Uso: pip install numpy opencv-python-headless cairocffi pillow && python3 scripts/emails/gravuras.py"""
import numpy as np,cv2,cairocffi as C,math
from PIL import Image
R=__import__('os').path.join(__import__('os').path.dirname(__file__),'../../frontend/public')
W,H=1200,500
def hexc(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def fundo(seed):
    y,x=np.mgrid[0:H,0:W].astype(np.float32); u=x/W; v=y/H
    a,b,c=hexc('#2145c8'),hexc('#2f5bf0'),hexc('#6a28dc')
    t=np.clip((u*.85+v*.45)-.12,0,1)[...,None]
    im=np.where(t<.5,a+(b-a)*t*2,b+(c-b)*(t-.5)*2)
    def luz(cx,cy,r,cor,k):
        d=np.exp(-(((u-cx)*W)**2+((v-cy)*H)**2)/(2*r*r))[...,None]*k; return d,hexc(cor)
    for l in((.12,1.05,260,'#2f7bff',.55),(.95,1.0,330,'#a03df0',.55),(.62,-.1,260,'#4a6cff',.4)):
        d,k=luz(*l); im=im*(1-d)+k*d
    g=np.random.default_rng(seed).normal(0,3.2,(H,W,1)); return np.clip(im+g,0,255)
def pontilha(cinza,passo=8,gam=.8):
    """tons -> grade de quadradinhos brancos, como na landing"""
    h,w=cinza.shape; out=np.zeros((h,w),np.float32)
    for y in range(0,h-passo+1,passo):
        for x in range(0,w-passo+1,passo):
            m=cinza[y:y+passo,x:x+passo].mean()/255
            if m<.1: continue
            s=int((passo-1)*min(1,m**gam*1.12)+_g.random())
            if s<2: continue
            o=(passo-s)//2; out[y+o:y+o+s,x+o:x+o+s]=1
    return out
_g=np.random.default_rng(3)
def logo():
    a=np.array(Image.open(R+'/landing-page/logo-branca.webp').convert('RGBA'))[...,3].astype(np.float32)
    k=6; b=cv2.GaussianBlur(cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC),(0,0),3)
    b=np.clip((b-105)/45,0,1); w=520; return cv2.resize(b,(w,int(b.shape[0]*w/b.shape[1])),interpolation=cv2.INTER_AREA)
def tela(w,h):
    s=C.ImageSurface(C.FORMAT_A8 if 0 else C.FORMAT_RGB24,w,h); return s,C.Context(s)
def cinza(s): return np.frombuffer(bytes(s.get_data()),np.uint8).reshape(s.get_height(),-1,4)[...,0].astype(np.float32)
def rr(c,x,y,w,h,r):
    c.new_sub_path();c.arc(x+w-r,y+r,r,-math.pi/2,0);c.arc(x+w-r,y+h-r,r,0,math.pi/2);c.arc(x+r,y+h-r,r,math.pi/2,math.pi);c.arc(x+r,y+r,r,math.pi,1.5*math.pi);c.close_path()
def grad(c,x0,y0,x1,y1,a,b):
    g=C.LinearGradient(x0,y0,x1,y1);g.add_color_stop_rgb(0,a,a,a);g.add_color_stop_rgb(1,b,b,b);c.set_source(g)
def tom(c,v): c.set_source_rgb(v,v,v)
def cartao():
    s,c=tela(640,500); c.translate(330,262); c.rotate(-.2)
    rr(c,-235,-120,500,310,34);grad(c,-235,-120,265,190,.34,.16);c.fill()      # cartão de trás
    c.rotate(.12); rr(c,-270,-165,500,310,34);tom(c,0);c.fill_preserve();grad(c,-270,-165,230,145,1,.42);c.fill()
    tom(c,.02);c.rectangle(-270,-108,500,52);c.fill()
    rr(c,-232,-22,82,62,12);tom(c,.02);c.fill();rr(c,-222,-12,62,42,6);tom(c,.95);c.fill()
    tom(c,.02)
    for i in range(4): rr(c,-232+i*100,72,72,18,7);c.fill()
    rr(c,-232,106,150,14,6);c.fill()
    return cinza(s)
def pix():
    s,c=tela(640,500); c.translate(330,300); c.rotate(.12)
    rr(c,-170,-250,340,640,56);grad(c,-170,-250,170,300,1,.5);c.fill()
    rr(c,-148,-228,296,600,38);tom(c,0);c.fill()
    n=17;q=15;x0=-n*q/2;y0=-170;r=np.random.default_rng(5).random((n,n))<.5
    def olho(i,j):
        for a in range(-1,8):
            for b in range(-1,8):
                if 0<=i+a<n and 0<=j+b<n: r[i+a,j+b]=(0<=a<7 and 0<=b<7 and(a in(0,6) or b in(0,6) or(2<=a<=4 and 2<=b<=4)))
    olho(0,0);olho(0,n-7);olho(n-7,0)
    for i in range(n):
        for j in range(n):
            if r[i,j]: tom(c,1-.35*(i+j)/(2*n));c.rectangle(x0+j*q,y0+i*q,q,q);c.fill()
    rr(c,-120,112,240,46,23);tom(c,.8);c.fill()
    return cinza(s)
def balao():
    s,c=tela(640,500)
    def b(x,y,w,h,a,z,lado):
        rr(c,x,y,w,h,58);tom(c,0);c.fill_preserve();grad(c,x,y,x+w,y+h,a,z);c.fill()
        c.move_to(*( (x+70,y+h-6) if lado<0 else (x+w-70,y+h-6)));px=x+30 if lado<0 else x+w-30
        c.line_to(px,y+h+56);c.line_to(x+140 if lado<0 else x+w-140,y+h-6);c.close_path();tom(c,(a*.2+z*.8) if lado>0 else (a+z)/2);c.fill()
    b(60,50,420,190,.4,.2,-1); b(170,160,430,220,1,.55,1)
    tom(c,.0)
    for i in range(3): c.arc(290+i*95,270,24,0,7);c.fill()
    return cinza(s)
def folha():
    s,c=tela(640,500); c.translate(340,280); c.rotate(.13)
    rr(c,-190,-215,400,640,28);grad(c,-190,-215,210,300,1,.62);c.fill()
    tom(c,.02);rr(c,-150,-175,190,22,8);c.fill()
    m=[1,3,0,4,2,1]
    for i,k in enumerate(m):
        y=-105+i*62; tom(c,.02); rr(c,-150,y-9,34,18,6);c.fill()
        for j in range(5):
            c.arc(-70+j*56,y,19,0,7);c.set_line_width(6);tom(c,.02);c.fill() if j==k else c.stroke()
    return cinza(s)
def cadeado():
    s,c=tela(640,500); c.set_line_width(46); c.new_path();c.move_to(222,260);c.line_to(222,170);c.arc(330,170,108,math.pi,0);c.line_to(438,260);grad(c,200,60,460,260,1,.45);c.stroke()
    rr(c,150,225,360,265,48);tom(c,0);c.fill_preserve();grad(c,150,225,510,490,1,.42);c.fill()
    tom(c,.0);c.arc(330,335,34,0,7);c.fill();rr(c,316,340,28,84,12);c.fill()
    return cinza(s)
def calendario():
    s,c=tela(640,500); c.translate(330,285); c.rotate(.1)
    rr(c,-200,-190,400,420,40);grad(c,-200,-190,200,230,1,.5);c.fill()
    tom(c,0);c.rectangle(-200,-86,400,16);c.fill()
    for x in(-105,85): rr(c,x,-232,24,92,12);tom(c,0);c.fill_preserve();c.set_line_width(14);c.stroke();rr(c,x,-232,24,92,12);tom(c,.95);c.fill()
    for i in range(4):
        for j in range(5):
            x,y=-152+j*76,-30+i*62; rr(c,x-22,y-20,44,40,9); tom(c,.02)
            if (i,j)==(2,3): c.save();c.arc(x,y,36,0,7);c.fill();rr(c,x-13,y-12,26,24,5);tom(c,1);c.fill();c.restore()
            else: c.set_line_width(7);c.stroke()
    return cinza(s)
def aprovado():
    s,c=tela(640,500); c.translate(330,250); n=16
    c.new_path()
    for i in range(n*2):
        r=205 if i%2==0 else 176; a=math.pi*i/n; c.line_to(r*math.cos(a),r*math.sin(a))
    c.close_path();c.set_line_join(C.LINE_JOIN_ROUND);grad(c,-170,-190,190,200,1,.4);c.set_line_width(26);c.stroke_preserve();c.fill()
    tom(c,0);c.arc(0,0,142,0,7);c.set_line_width(9);c.stroke()
    c.move_to(-68,6);c.line_to(-18,56);c.line_to(76,-48);c.set_line_width(40);c.set_line_cap(C.LINE_CAP_ROUND);c.stroke()
    return cinza(s)
def orgao(n,z):
    g=np.array(Image.open(f'{R}/landing-page/gravura-{n}.webp').convert('L')).astype(np.float32)
    g=cv2.resize(g,(z,z),interpolation=cv2.INTER_CUBIC); return np.clip((g-12)*1.5,0,255)
LG=logo()
def faz(nome,arte,x,y,passo=8,seed=1,gam=.8):
    im=fundo(seed); d=pontilha(arte,passo,gam); h,w=d.shape
    X0,Y0=max(x,0),max(y,0); X1,Y1=min(x+w,W),min(y+h,H); m=np.zeros((H,W),np.float32); m[Y0:Y1,X0:X1]=d[Y0-y:Y1-y,X0-x:X1-x]
    f=np.clip((np.arange(W)-560)/90,0,1)[None,:]; m=m*f*.94
    lh,lw=LG.shape; ly=(H-lh)//2; m[ly:ly+lh,72:72+lw]=np.maximum(m[ly:ly+lh,72:72+lw],LG)
    im=im*(1-m[...,None])+255*m[...,None]
    Image.fromarray(im.round().astype(np.uint8)).save(f'{R}/brand/email/{nome}.jpg',quality=80,optimize=True,progressive=True)
faz('hero-cartao',cartao(),590,0); faz('hero-pix',pix(),620,0); faz('hero-conversa',balao(),590,30); faz('hero-gabarito',folha(),610,0); faz('hero-senha',cadeado(),590,0)
faz('hero-coracao',orgao('coracao',640),620,-50,7,gam=.7); faz('hero-cerebro',orgao('cerebro',640),610,-60,7,gam=.7)
faz('hero-calendario',calendario(),600,0); faz('hero-aprovado',aprovado(),600,0)
