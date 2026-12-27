# Draws the home page cover's engravings (step 42): python engrave-cover.py
# The pictures in public/images/ are its output, kept in the repository, so the site's build does not
# run it. It needs Python 3 with numpy 2 and Pillow 12, on whichever computer redraws them.
# Each shape is given a tone and a direction; ink() turns the tone into lines whose thickness follows
# it. Every random choice is seeded, so the same picture comes out each time.
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# The leaf and the ink of each paper, tokens.css's --leaf and --ink.
PAPERS = {'light': ((0xf8, 0xf9, 0xfa), (0x21, 0x25, 0x29)), 'dark': ((0x34, 0x3a, 0x40), (0xf8, 0xf9, 0xfa))}
rng = np.random.default_rng(7)

class Scene:
    def __init__(s,w,h):
        s.w,s.h=w,h; s.y,s.x=np.mgrid[0:h,0:w].astype(np.float32)
        s.t=np.zeros((h,w),np.float32); s.phase=s.y.copy(); s.edge=Image.new('L',(w,h),0); s.per=np.full((h,w),7.,np.float32); s.cross=np.zeros((h,w),bool)
    def mask(s,draw):
        m=Image.new('L',(s.w,s.h),0); draw(ImageDraw.Draw(m)); return np.array(m)>127
    def put(s,m,tone,phase=None,per=None,cross=False):
        s.t[m]=(tone[m] if isinstance(tone,np.ndarray) else tone)
        if phase is not None: s.phase[m]=phase[m]
        if per: s.per[m]=per
        s.cross[m]=cross
        s.edge.paste(0,mask=Image.fromarray((m*255).astype(np.uint8)))
    def poly(s,pts,tone,phase=None,per=None,line=3,cross=False):
        s.put(s.mask(lambda d:d.polygon(pts,fill=255)),tone,phase,per,cross)
        if line: ImageDraw.Draw(s.edge).line(list(pts)+[pts[0]],fill=255,width=line,joint='curve')
    def ln(s,pts,w=2): ImageDraw.Draw(s.edge).line(pts,fill=255,width=w,joint='curve')
    def ink(s):
        f=np.abs(((s.phase/s.per)%1)-.5)*2
        a=np.clip((s.t-f)*s.per/2*1.1+.5,0,1)*(s.t>.03)
        g=((s.x*.55+s.y*.9)/s.per)%1; b=np.clip((s.t-.45-np.abs(g-.5)*1.5)*s.per/2+.5,0,1)*s.cross
        return np.maximum(np.maximum(a,b),np.array(s.edge)/255.)
def sky(s,cx,cy,r,hor,starzone,night=.62):
    x,y=s.x,s.y; d=np.hypot(x-cx,y-cy); an=np.arctan2(y-cy,x-cx)
    m=y<hor
    base=.10+.62*np.clip((d-r*2)/(s.w*night),0,1)
    s.put(m,base,d+6*np.sin(an*9)+3*np.sin(d/37),8)
    # rays: alternate straight and flame
    for k in range(32):
        a0=k*2*math.pi/32; L=r*(3.1 if k%2==0 else 2.3); wd=.07
        pts=[]
        n=14
        for sgn in(1,-1):
            rg=range(n+1) if sgn==1 else range(n,-1,-1)
            for i in rg:
                q=i/n; rr=r*1.12+(L-r*1.12)*q; w=wd*(1-q)*r*1.12/rr*1.6; wob=.05*math.sin(q*7)*(k%2)
                pts.append((cx+rr*math.cos(a0+sgn*w+wob),cy+rr*math.sin(a0+sgn*w+wob)))
        s.poly(pts,.0 if k%2==0 else .38,x*math.cos(a0+1.57)+y*math.sin(a0+1.57),6,2)
    s.put(d<r*1.06,0.0); ImageDraw.Draw(s.edge).ellipse([cx-r*1.06,cy-r*1.06,cx+r*1.06,cy+r*1.06],outline=255,width=4)
    s.put(d<r*.92,np.clip(.12+.5*((x-cx)*.5+(y-cy)*.7)/r,0.04,.6),d,7); ImageDraw.Draw(s.edge).ellipse([cx-r*.92,cy-r*.92,cx+r*.92,cy+r*.92],outline=255,width=2)
    x0,y0,x1,y1,n=starzone; got=[]
    while len(got)<n:
        px,py=rng.uniform(x0,x1),rng.uniform(y0,y1); q=rng.uniform(9,26)
        if any(math.hypot(px-a,py-b)<q+c+22 for a,b,c in got) or math.hypot(px-cx,py-cy)<r*3.4: continue
        got.append((px,py,q)); N=rng.choice([5,6,8]); ro=rng.uniform(0,1)
        s.put(np.hypot(x-px,y-py)<q*1.35,0.0)
        p=[(px+(q if i%2==0 else q*.42)*math.cos(ro+i*math.pi/N),py+(q if i%2==0 else q*.42)*math.sin(ro+i*math.pi/N)) for i in range(2*N)]
        s.poly(p,1.0,line=2) if q>17 else s.poly(p,0.0,line=2)
def sea(s,hor,amp=1):
    x,y=s.x,s.y; dep=np.clip((y-hor)/(s.h-hor),0,1)
    w=np.sin(x/58+np.sin(y/19)*1.6+y/40)*np.cos(x/131-y/23)
    s.put(y>=hor,.34+.22*w+.16*dep,y+(3+9*dep)*np.sin(x/47+y/31)*amp+4*dep*np.sin(x/113-y/50),7.5); s.ln([(0,hor),(s.w,hor)],3)
def pyramid(s,ax,ay,hw,h,base):
    x,y=s.x,s.y; L=(ax-hw,base);R=(ax+hw,base);A=(ax,ay);M=(ax+hw*.34,base)
    s.poly([A,L,M],.16+.1*np.sin(y/9.)*0,y,9); s.poly([A,M,R],.72,y+.25*x,7,cross=True)
    n=int((base-ay)/17)
    for i in range(1,n):
        yy=ay+(base-ay)*i/n; q=i/n
        for j in range(int(q*8)+1):
            xx=ax-hw*q+(hw*q*1.34)*((j+.5*(i%2))/(q*8+1)); s.ln([(xx,yy),(xx,yy+(base-ay)/n)],1)
        s.ln([(ax-hw*q,yy),(ax+hw*.34*q,yy)],1)
def temple(s,x0,base,w,h):
    x,y=s.x,s.y; st=h*.05
    for i in range(3): s.poly([(x0-(3-i)*st,base-i*st),(x0+w+(3-i)*st,base-i*st),(x0+w+(3-i)*st,base-(i+1)*st),(x0-(3-i)*st,base-(i+1)*st)],.12,line=2)
    b=base-3*st; top=b-h*.55
    s.poly([(x0+w*.02,b),(x0+w*.98,b),(x0+w*.98,top),(x0+w*.02,top)],.86,y,6,2,True)
    n=6; cw=w/(n*1.62)
    for i in range(n):
        c=x0+w*(.055+.89*i/(n-1)); m=[(c-cw*.5,b),(c+cw*.5,b),(c+cw*.42,top+h*.045),(c-cw*.42,top+h*.045)]
        s.poly(m,np.clip(.08+.75*((x-c)/cw+.12),0,.8),x,5,2)
        for k in(-.2,.05,.27): s.ln([(c+cw*k,b),(c+cw*k*.85,top+h*.05)],1)
        s.poly([(c-cw*.62,top),(c+cw*.62,top),(c+cw*.42,top+h*.05),(c-cw*.42,top+h*.05)],.05,line=2)
    s.poly([(x0-w*.02,top),(x0+w*1.02,top),(x0+w*1.02,top-h*.13),(x0-w*.02,top-h*.13)],.14,y,8,3)
    for i in range(13): c=x0+w*(i+.5)/13; [s.ln([(c+k,top-h*.11),(c+k,top-h*.02)],2) for k in(-4,0,4)]
    e=top-h*.13; s.poly([(x0-w*.06,e),(x0+w*1.06,e),(x0+w*.5,e-h*.25)],.1,y,8,4); s.poly([(x0+w*.06,e-h*.03),(x0+w*.94,e-h*.03),(x0+w*.5,e-h*.21)],.55,y+.3*x,6,2)
def stupa(s,cx,base,r):
    x,y=s.x,s.y; b=base-r*.32
    s.poly([(cx-r*1.22,base),(cx+r*1.22,base),(cx+r*1.16,b),(cx-r*1.16,b)],np.clip(.2+.35*(x-cx)/r,.08,.7),y,8,3)
    d=np.hypot(x-cx,(y-b)*1.08); m=(d<r)&(y<b); q=np.clip(d/r,0,1)
    s.put(m,np.clip(.2+.55*((x-cx)*.75+(y-(b-r*.5))*.25)/r+.1*q,.04,.8),r*1.0*np.arcsin(np.clip((b-y)/np.sqrt(np.maximum(r*r-(x-cx)**2,1)),-1,1))*1.0,8,True)
    ImageDraw.Draw(s.edge).arc([cx-r,b-r/1.08,cx+r,b+r/1.08],180,360,fill=255,width=4)
    t=b-r/1.08
    s.poly([(cx-r*.2,t+6),(cx+r*.2,t+6),(cx+r*.2,t-r*.2),(cx-r*.2,t-r*.2)],.25,x,7,3)
    for k in range(4): s.ln([(cx-r*.2,t-r*.05*k),(cx+r*.2,t-r*.05*k)],2)
    s.ln([(cx,t-r*.2),(cx,t-r*.62)],4)
    for i,f in enumerate((.2,.15,.1)): yy=t-r*(.32+.1*i); s.poly([(cx+r*f*math.cos(v*math.pi/12),yy-r*.055*math.sin(v*math.pi/12)) for v in range(13)],.95,line=2)
    for i in range(3):
        yy=base-r*(.03+.1*i); s.ln([(cx-r*1.5,yy),(cx+r*1.5,yy)],3)
    for i in range(31): c=cx-r*1.5+3*r*i/30; s.ln([(c,base),(c,base-r*.27)],3)
def torana(s,cx,base,h):
    x=s.x; w=h*.56
    for sg in(-1,1): s.poly([(cx+sg*w*.42-h*.045,base),(cx+sg*w*.42+h*.045,base),(cx+sg*w*.42+h*.045,base-h*.98),(cx+sg*w*.42-h*.045,base-h*.98)],np.clip(.3+(x-cx-sg*w*.42)/(h*.1),.05,.75),x*0+s.y,6,3)
    for i in range(3):
        yy=base-h*(.6+.15*i); W=w*.82; p=[(cx-W+2*W*k/20,yy-h*.035*math.cos((k/20-.5)*math.pi)) for k in range(21)]
        s.poly(p+[(a,b-h*.065) for a,b in p[::-1]],.18,s.y,7,3)
        for sg in(-1,1): ImageDraw.Draw(s.edge).ellipse([cx+sg*W-h*.035,yy-h*.07,cx+sg*W+h*.035,yy],outline=255,width=3)
    c,cy=cx,base-h*1.09; r=h*.07; ImageDraw.Draw(s.edge).ellipse([c-r,cy-r,c+r,cy+r],outline=255,width=4)
    for k in range(8): s.ln([(c,cy),(c+r*math.cos(k*math.pi/4),cy+r*math.sin(k*math.pi/4))],2)
def palm(s,x0,base,h,lean=0):
    top=(x0+lean,base-h); tw=h*.028
    s.poly([(x0-tw*1.3,base),(x0+lean*.35-tw,base-h*.5),(top[0]-tw*.7,top[1]),(top[0]+tw*.7,top[1]),(x0+lean*.35+tw,base-h*.5),(x0+tw*1.3,base)],.55,s.y,6,2)
    for ang,L in((-172,.46),(-150,.5),(-122,.46),(-90,.4),(-58,.46),(-30,.5),(-8,.46)):
        a=math.radians(ang); L*=h; mid=[]
        for i in range(13): q=i/12; mid.append((top[0]+L*q*math.cos(a),top[1]+L*q*math.sin(a)*.8+L*.62*q*q))
        up=[];dn=[]
        for i,(px,py) in enumerate(mid):
            q=i/12; wd=h*.05*math.sin(math.pi*min(1,q*.9+.08)); up.append((px,py-wd*.7)); dn.append((px,py+wd*(1.5 if i%2 else .6)))
        s.poly(up+dn[::-1],.8,s.x*.7+s.y*.7,5,2); s.ln(mid,1)
def cypress(s,x0,base,h):
    p=[(x0+h*.12*math.sin(q*math.pi)**.7*sg,base-h*q) for sg,R in((1,[i/14 for i in range(15)]),(-1,[i/14 for i in range(14,-1,-1)])) for q in R]
    s.poly(p,.78,s.x+.5*s.y,6,2)
def boat(s,cx,wl,L):
    s.poly([(cx-L*.56,wl-L*.2),(cx-L*.4,wl-L*.05),(cx+L*.4,wl-L*.05),(cx+L*.58,wl-L*.24),(cx+L*.42,wl+L*.05),(cx-L*.4,wl+L*.05)],.6,s.y,5,3)
    s.ln([(cx,wl-L*.05),(cx,wl-L*.82)],4); s.poly([(cx-L*.27,wl-L*.74),(cx+L*.3,wl-L*.78),(cx+L*.36,wl-L*.22),(cx-L*.32,wl-L*.18)],np.clip(.1+.5*(s.x-cx)/L,.03,.5),s.x+8*np.sin(s.y/20),7,3)
def bez(P,n=60):
    out=[]
    for i in range(0,len(P)-1,3):
        a,b,c,d=[np.array(p,float) for p in P[i:i+4]]
        for q in np.linspace(0,1,n,endpoint=False): out.append((1-q)**3*a+3*(1-q)**2*q*b+3*(1-q)*q*q*c+q**3*d)
    out.append(np.array(P[-1],float)); return np.array(out)
def dolphin(s,ox,oy,k):
    T=lambda pts:[(ox+k*x,oy+k*y) for x,y in pts]
    # spine from the tail to the brow, in a 0..600 box; y grows down
    sp=bez([(62,268),(120,150),(215,78),(330,84),(410,88),(470,120),(505,168)]); d=np.gradient(sp,axis=0); L=np.r_[0,np.cumsum(np.hypot(*np.diff(sp,axis=0).T))]; t=L/L[-1]
    n=np.stack([d[:,1],-d[:,0]],1)/np.hypot(*d.T)[:,None]           # points to the back
    up=np.interp(t,[0,.12,.3,.55,.78,.93,1],[7,12,27,42,42,36,20]); dn=np.interp(t,[0,.12,.3,.55,.78,.92,1],[7,13,31,50,45,31,15])
    ker=np.ones(15)/15; sm=lambda a:np.convolve(np.pad(a,7,'edge'),ker,'valid'); up,dn=sm(up),sm(dn)
    back=sp+n*up[:,None]; belly=sp-n*dn[:,None]
    beak=[tuple(p) for p in bez([tuple(back[-1]),(524,170),(530,184),(542,196),(560,212),(574,228),(579,240),(581,248),(570,248),(560,240),(544,226),(520,210),tuple(belly[-1])],14)]
    body=[tuple(p) for p in back]+beak+[tuple(p) for p in belly[::-1]]
    fin=[tuple(p) for p in bez([(262,58),(262,30),(246,6),(222,-8),(272,-8),(326,14),(350,46)],20)]
    pec=[tuple(p) for p in bez([(392,142),(392,178),(372,214),(338,236),(390,232),(436,196),(446,152)],20)]
    fl1=[tuple(p) for p in bez([(74,250),(44,238),(12,244),(-14,270),(14,268),(40,276),(60,290)],20)]
    fl2=[tuple(p) for p in bez([(56,262),(60,290),(56,318),(34,346),(66,334),(86,306),(84,268)],20)]
    m=np.zeros((s.h,s.w),bool); masks={}
    for nme,p in(('fl1',fl1),('fl2',fl2),('fin',fin),('body',body),('pec',pec)): masks[nme]=s.mask(lambda D,p=p:D.polygon(T(p),fill=255)); m|=masks[nme]
    halo=np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)))>127
    s.put(halo,0.0)
    x,y=(s.x-ox)/k,(s.y-oy)/k
    for nme,a,tn in(('fl1',.35,.74),('fl2',1.9,.74),('fin',-.75,.82)): s.put(masks[nme],tn,s.x*math.sin(a)+s.y*math.cos(a),6.5)
    ys,xs=np.nonzero(masks['body']); P=np.stack([x[ys,xs],y[ys,xs]],1); I=np.empty(len(P),int); V=np.empty(len(P))
    for i in range(0,len(P),20000):
        q=P[i:i+20000]; D=((q[:,None]-sp[None])**2).sum(2); j=D.argmin(1); I[i:i+20000]=j; V[i:i+20000]=((q-sp[j])*n[j]).sum(1)
    tt=t[I]; w=np.where(V>0,V/up[I],V/dn[I]); band=-.12+.10*np.sin(tt*46)*np.clip(tt*4,0,1)*np.clip((.86-tt)*9,0,1)
    tone=np.where(w>band+.15,.70+.24*np.clip(w,0,1),np.where(w>band-.03,.0,.44-.36*np.clip((band-w)/.55,0,1)+.34*np.clip((-w-.74)/.26,0,1)))
    TT=np.zeros((s.h,s.w),np.float32); PH=np.zeros_like(TT); TT[ys,xs]=tone; PH[ys,xs]=V*k*(1+.0)
    s.put(masks['body'],TT,PH,6.2)
    s.put(masks['pec'],.78,s.x*.75+s.y*.66,6)
    e=ImageDraw.Draw(s.edge)
    out=lambda p,wd:e.line(T(p)+[T(p)[0]],fill=255,width=wd,joint='curve')
    lw=max(2,round(3.4*k**.5)); inner=np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)))>127
    ring=np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))).astype(int)-inner*255
    s.edge=Image.fromarray(np.maximum(np.array(s.edge),np.clip(ring,0,255).astype(np.uint8))); e=ImageDraw.Draw(s.edge)
    e.line(T(pec),fill=255,width=lw)
    e.line(T([tuple(p) for p in bez([(572,240),(548,222),(528,204),(500,193)],20)]),fill=255,width=lw-1)       # mouth
    # an almond eye, as the figures in the courtyards have
    ex,ey=490,164; c,sn=math.cos(.62),math.sin(.62); alm=[(ex+a*c-b*sn,ey+a*sn+b*c) for a,b in [(12*math.cos(q),6.5*math.sin(q)*abs(math.sin(q))**.3) for q in np.linspace(0,2*math.pi,40)]]
    s.poly(T(alm),0.0,line=lw-1); ImageDraw.Draw(s.edge).ellipse([ox+k*(ex-4.6),oy+k*(ey-4.6),ox+k*(ex+4.6),oy+k*(ey+4.6)],fill=255)
    return halo
def rings(s,cx,cy,r):
    x,y=s.x,s.y; q=np.hypot((x-cx)/1.0,(y-cy)*3.1)
    for a,b,tn in((0,r*.3,.75),(r*.3,r*.42,0),(r*.42,r*.62,.6),(r*.62,r*.72,0)): s.put((q>=a)&(q<b),tn,y+4*np.sin(x/23),6)
    e=ImageDraw.Draw(s.edge)
    for f in(.3,.42,.62,.72): e.ellipse([cx-r*f,cy-r*f/3.1,cx+r*f,cy+r*f/3.1],outline=255,width=2)
def spray(s,cx,cy,r,seed):
    g=np.random.default_rng(seed)
    for k in range(9):
        a=-math.pi*(.14+.72*k/8); l=r*(.55+.5*g.random()); p0=(cx+math.cos(a)*r*.18,cy); p1=(cx+math.cos(a)*l*.9,cy+math.sin(a)*l); px=.11*r
        b=[tuple(p) for p in bez([(p0[0]-px*.5,p0[1]),(p0[0]-px*.4,(p0[1]+p1[1])/2),(p1[0]-px*.5,p1[1]+px),p1,(p1[0]+px*.5,p1[1]+px*1.3),(p0[0]+px*.7,(p0[1]+p1[1])/2),(p0[0]+px*.6,p0[1])],10)]
        s.poly(b,0.0,line=2)
        z=r*(.022+.03*g.random()); q=(cx+math.cos(a)*l*1.25,cy+math.sin(a)*l*1.22); s.put(np.hypot(s.x-q[0],s.y-q[1])<z,0.0); ImageDraw.Draw(s.edge).ellipse([q[0]-z,q[1]-z,q[0]+z,q[1]+z],outline=255,width=2)

def paint(amount,colour,size,box=None):
    """The lines as a picture in one ink, clear between them; `size` is its width."""
    im=Image.fromarray((np.clip(amount,0,1)*255).astype(np.uint8)).resize((size,round(size*amount.shape[0]/amount.shape[1])),Image.LANCZOS)
    out=Image.new('RGBA',im.size,colour+(0,)); out.putalpha(im)
    return out.crop(box) if box else out

# The shore: 2200 by 1500, the horizon at H, and Echo's splash where the tail leaves the water.
W,T,H=2200,1500,1200
K,OX,OY=.92,1050,985   # Echo's size and place
s=Scene(W,T); sky(s,1600,470,150,H,(40,40,2160,760,46),.5)
cypress(s,120,H,230); temple(s,190,H,400,350); cypress(s,680,H,200); palm(s,775,H,200,-14)
pyramid(s,1040,860,310,300,H); pyramid(s,1330,985,190,200,H); palm(s,1450,H,190,16)
torana(s,1590,H,250); stupa(s,1880,H,225); palm(s,2160,H,210,-14)
sea(s,H); boat(s,820,1300,150); rings(s,OX+K*52,OY+K*330,150); spray(s,OX+K*52,OY+K*330,105,4)
lines=s.ink()
# Faint behind the title, and gone at the lower edge, where the leaf goes on.
X,Y=s.x/W,s.y/T; sm=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
fade=(1-.9*(1-sm((X-.34)/.30))*(1-sm((Y-.42)/.18)))*np.clip((1-Y)/.09,0,1)
# Echo on a clear picture of its own, so the design's scroll and tilt can move it.
e=Scene(W,T); halo=dolphin(e,OX,OY,K); echo=e.ink()
cut=Image.fromarray((halo*255).astype(np.uint8)).resize((1650,1125),Image.LANCZOS); x0,y0,x1,y1=cut.getbbox(); box=(x0-4,y0-4,x1+4,y1+4)

for paper,(leaf,ink) in PAPERS.items():
    drawn=lines if paper=='light' else 1-lines   # white lines on dark paper, so light stays light
    for width in (750,1120,1650):
        # Lines alone, the leaf showing between them: drawn on the leaf's colour, the dark one took on
        # green and purple patches when compressed.
        paint(drawn*fade,ink,width).save(f'public/images/shore-{paper}-{width}.avif',quality=25 if width==1650 else 30,speed=2)
    body=Image.new('RGBA',cut.size,leaf+(0,)); body.putalpha(cut)
    body.alpha_composite(paint((echo if paper=='light' else 1-echo)*halo,ink,1650))
    body.crop(box).save(f'public/images/echo-shore-{paper}.webp',quality=82,method=6)
print('Echo stands at left {:.2%}, top {:.2%}, width {:.2%} of the shore, {} by {}'.format(box[0]/1650,box[1]/1125,(box[2]-box[0])/1650,box[2]-box[0],box[3]-box[1]))
