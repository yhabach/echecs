# Dessine l'icône : cavalier blanc sur quatre cases.  python3 android/icone.py
import re,os
from PIL import Image,ImageDraw
I=os.path.dirname(os.path.abspath(__file__));src=open(I+'/../src/pieces.svg').read();b=re.search(r'id="p2"[^>]*>(.*?)</symbol>',src,re.S).group(1)
def pts(d):
    T=re.findall(r'[a-zA-Z]|-?\d*\.?\d+',d);i=0;P=[];cur=(0,0);c=''
    def n():
        nonlocal i;v=float(T[i]);i+=1;return v
    while i<len(T):
        if T[i].isalpha():c=T[i];i+=1
        r=c.islower();C=c.upper();o=cur if r else (0,0)
        if C in'ML':cur=(n()+o[0],n()+o[1]);P.append(cur)
        elif C=='H':cur=(n()+o[0],cur[1]);P.append(cur)
        elif C=='V':cur=(cur[0],n()+o[1]);P.append(cur)
        elif C=='Z':P.append(P[0])
        elif C=='C':
            a,e,f=[(n()+o[0],n()+o[1]) for _ in range(3)];p=cur
            for k in range(1,21):t=k/20;u=1-t;P.append(tuple(u**3*p[j]+3*u*u*t*a[j]+3*u*t*t*e[j]+t**3*f[j] for j in(0,1)))
            cur=f
    return P
N=1536;im=Image.new('RGB',(N,N),(15,58,64));d=ImageDraw.Draw(im);h=N//2
for x in(0,1):
    for y in(0,1):d.rectangle((x*h,y*h,x*h+h,y*h+h),fill=(255,122,89) if (x+y)%2 else (15,58,64))
s=N/45*.62;tr=lambda P,dx=0:[((x-22.3)*s+N/2+dx,(y-22.8)*s+N/2+dx) for x,y in P];D=re.findall(r' d="([^"]+)"',b)
d.polygon(tr(pts(D[0]),26),fill=(8,32,36));d.polygon(tr(pts(D[0])),fill=(255,255,255));d.line(tr(pts(D[1])),fill=(15,58,64),width=30,joint='curve');(x,y),=tr([(16.6,15.6)]);d.ellipse((x-34,y-34,x+34,y+34),fill=(15,58,64))
im.resize((1024,1024),Image.LANCZOS).save(I+'/icone.png')
