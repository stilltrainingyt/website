# Draws the site's history engravings (from step 43): python engravings.py, or with the names of the
# pictures wanted, as in: python engravings.py senate chess
# The pictures in public/images/ are its output, kept in the repository, so the site's build does not
# run it. It needs Python 3 with numpy 2 and Pillow 12, and Windows' own fonts for the few words in the
# pictures, on whichever computer redraws them. (The home cover has its own, engrave-cover.py.)
# Each shape is given a tone and a direction; out() turns the tone into lines whose thickness follows
# it. Every random choice is seeded, so the same picture comes out each time.
import math
import re
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

INK = {'light': (0x21, 0x25, 0x29), 'dark': (0xf8, 0xf9, 0xfa)}   # tokens.css's --ink of each paper
rng = np.random.default_rng(7)
# The three doorways, as Door.astro draws them in a box of 324 by 310.
DOORS = {
    'greece': 'M10 92L160 14L310 92V112H298V296H22V112H10Z',
    'egypt': 'M36 14H284Q276 38 262 48L298 296H22L58 48Q44 38 36 14Z',
    'india': 'M30 296V186C6 104 82 62 130 46Q152 38 160 10Q168 38 190 46C238 62 314 104 290 186V296Z',
}
def outline(path):
    p=[];x=y=0
    for c,a in re.findall(r'([MLHVQCZ])([^A-Z]*)',path):
        n=[float(v) for v in a.split()]
        if c in 'ML': x,y=n; p.append((x,y))
        elif c=='H': x=n[0]; p.append((x,y))
        elif c=='V': y=n[0]; p.append((x,y))
        elif c in 'QC':
            q=[(x,y)]+list(zip(n[::2],n[1::2])); k=len(q)-1
            p+=[tuple(sum(math.comb(k,i)*(1-t)**(k-i)*t**i*q[i][d] for i in range(k+1)) for d in(0,1)) for t in np.linspace(0,1,24)[1:]]; x,y=q[-1]
    return p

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
    def out(s,name,widths,door=None):
        f=np.abs(((s.phase/s.per)%1)-.5)*2
        a=np.clip((s.t-f)*s.per/2*1.1+.5,0,1)*(s.t>.03)
        g=((s.x*.55+s.y*.9)/s.per)%1; b=np.clip((s.t-.45-np.abs(g-.5)*1.5)*s.per/2+.5,0,1)*s.cross
        a=np.maximum(np.maximum(a,b),np.array(s.edge)/255.)
        for paper,ink in INK.items():
            v=Image.fromarray(((a if paper=='light' else 1-a)*255).astype(np.uint8))   # white lines on dark paper
            for w in widths:
                if door:   # the picture is 388 by 302 behind a box of 324 by 310, and cut to the doorway
                    k=w/324; i=v.resize((round(388*k),round(388*k*s.h/s.w)),Image.LANCZOS); x,y=round(34*k),(i.height-round(302*k))//2
                    page=Image.new('L',(w,round(310*k)),0); page.paste(i.crop((x,y,x+w,y+round(302*k))),(0,0))
                    cut=Image.new('L',(page.width*2,page.height*2),0); ImageDraw.Draw(cut).polygon([(px*k*2,py*k*2) for px,py in outline(DOORS[door])],fill=255)
                    i=Image.composite(page,Image.new('L',page.size,0),cut.resize(page.size,Image.LANCZOS))
                else: i=v.resize((w,round(w*s.h/s.w)),Image.LANCZOS)
                im=Image.new('RGBA',i.size,ink+(0,)); im.putalpha(i)
                file=f'public/images/{name}-{paper}'+(f'-{w}' if len(widths)>1 else '')+'.avif'; im.save(file,quality=28,speed=2); print(file,im.size,flush=True)

W,HH=1800,1000
VW,VH=900,700
def sea(s,hor,amp=1):
    x,y=s.x,s.y; dep=np.clip((y-hor)/(s.h-hor),0,1)
    w=np.sin(x/58+np.sin(y/19)*1.6+y/40)*np.cos(x/131-y/23)
    s.put(y>=hor,.34+.22*w+.16*dep,y+(3+9*dep)*np.sin(x/47+y/31)*amp+4*dep*np.sin(x/113-y/50),7.5); s.ln([(0,hor),(s.w,hor)],3)
def boat(s,cx,wl,L):
    s.poly([(cx-L*.56,wl-L*.2),(cx-L*.4,wl-L*.05),(cx+L*.4,wl-L*.05),(cx+L*.58,wl-L*.24),(cx+L*.42,wl+L*.05),(cx-L*.4,wl+L*.05)],.6,s.y,5,3)
    s.ln([(cx,wl-L*.05),(cx,wl-L*.82)],4); s.poly([(cx-L*.27,wl-L*.74),(cx+L*.3,wl-L*.78),(cx+L*.36,wl-L*.22),(cx-L*.32,wl-L*.18)],np.clip(.1+.5*(s.x-cx)/L,.03,.5),s.x+8*np.sin(s.y/20),7,3)
def echo(s,x0,y0,w):
    im=Image.open('public/images/echo-light.png'); h=int(w*325/460); im=im.resize((w,h),Image.LANCZOS); a=np.array(im).astype(np.float32); al=a[...,3]>127
    lum=a[...,:3].mean(2); lo,hi=np.percentile(lum[al],[2,97]); tn=.95-.62*np.clip((lum-lo)/(hi-lo),0,1)
    M=np.zeros((s.h,s.w),bool);TT=np.zeros((s.h,s.w),np.float32); M[y0:y0+h,x0:x0+w]=al; TT[y0:y0+h,x0:x0+w]=tn
    halo=np.array(Image.fromarray((M*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15)))>127
    s.put(halo,0.0)
    u=(s.x-x0)/w; v=(s.y-y0)/w
    s.put(M,TT,(np.hypot(s.x-(x0+w*.93),(s.y-(y0+w*1.02))))*1.0,8)
    ed=np.array(Image.fromarray((M*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))).astype(int)-np.array(Image.fromarray((M*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(int)
    s.edge=Image.fromarray(np.maximum(np.array(s.edge),np.clip(ed,0,255).astype(np.uint8)))
    ex,ey=x0+w*391/460,y0+w*90/460; r=w*.021
    s.put(np.hypot(s.x-ex,s.y-ey)<r*1.5,0.0); ImageDraw.Draw(s.edge).ellipse([ex-r*.8,ey-r*.8,ex+r*.8,ey+r*.8],fill=255)
def cr(pts,n=7,closed=True):
    o=[];N=len(pts)
    for i in range(N if closed else N-1):
        p0,p1,p2,p3=[pts[(i+k)%N] if closed else pts[min(max(i+k,0),N-1)] for k in(-1,0,1,2)]
        for j in range(n):
            t=j/n; o.append(tuple(.5*(2*p1[a]+(p2[a]-p0[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(3*p1[a]-p0[a]-3*p2[a]+p3[a])*t**3) for a in(0,1)))
    return o if closed else o+[pts[-1]]
def halo(s,m,w=9):
    w|=1; s.put(np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(w)))>127,0.)
def shp(s,x,y,k,f,pts,tone,phase=None,per=6,line=3,smooth=True,h=0):
    p=[(x+f*a*k,y-b*k) for a,b in pts]; p=cr(p) if smooth else p
    if h: halo(s,s.mask(lambda d:d.polygon(p,fill=255)),h)
    s.poly(p,tone,phase if phase is not None else s.x*.6+s.y*.8,per,line); return p
def circ(s,cx,cy,r,tone,w=3,phase=None,per=6):
    s.put(np.hypot(s.x-cx,s.y-cy)<r,tone,phase,per); ImageDraw.Draw(s.edge).ellipse([cx-r,cy-r,cx+r,cy+r],outline=255,width=w)
class Yard:
    def __init__(o,s,vx,vy,f=900,fl=1.6): o.s,o.vx,o.vy,o.f,o.fl=s,vx,vy,f,fl
    def P(o,X,Y,Z): return (o.vx+o.f*X/Z,o.vy+o.f*Y/Z)
    def base(o,Z): return o.vy+o.f*o.fl/Z
    def floor(o,far,kind='tile'):
        s=o.s; yy=np.maximum(s.y-o.vy,1); Z=o.f*o.fl/yy; X=(s.x-o.vx)*Z/o.f; m=s.y>=o.base(far)
        if kind=='tile': t=np.where((np.floor(X)+np.floor(Z))%2>0,.52,.1)
        else:
            a=np.abs((X%1)-.5)<.05; b=(np.abs((Z%1)-.5)<.05)&((np.floor(X)*7+np.floor(Z)*3)%5<2); c=np.hypot((X%1)-.5,(Z%1)-.5)<.14
            t=np.where(c,.95,np.where(a|b,.7,.1))
        s.put(m,t.astype(np.float32),s.y+0*s.x,6)
    def quad(o,X,y0,y1,z0,z1,tone,ph=None,per=6,line=3,cross=False): o.s.poly([o.P(X,y0,z0),o.P(X,y1,z0),o.P(X,y1,z1),o.P(X,y0,z1)],tone,ph if ph is not None else o.s.y,per,line,cross)
    def colon(o,Xs,zs,top=-3.0,kind='greek'):
        s=o.s
        for sg in(-1,1):
            X=sg*Xs; zf,zn=zs[-1]+1.5,2.2
            if kind=='arch':
                o.quad(X,o.fl,-3.6,zn,zf,.22 if sg>0 else .12,s.y,8)
                for Z in reversed(zs):
                    p=[o.P(X,o.fl,Z-.62),o.P(X,-.9,Z-.62)]+[o.P(X,-.9-.62*math.sin(q*math.pi/10)*1.25,Z-.62*math.cos(q*math.pi/10)) for q in range(11)]+[o.P(X,-.9,Z+.62),o.P(X,o.fl,Z+.62)]
                    s.poly(p,.88,s.y+.3*s.x,6,3,True)
                    p=[o.P(X,-2.2,Z-.3),o.P(X,-3.0,Z-.3),o.P(X,-3.0,Z+.3),o.P(X,-2.2,Z+.3)]; s.poly(p,.7,s.x,6,2)
                for yy in(-1.95,-3.2,-3.6): s.ln([o.P(X,yy,zn),o.P(X,yy,zf)],3)
                continue
            if kind=='greek': o.quad(sg*(Xs+1.7),o.fl,top,zn,zf,.86,s.y,6,2,True)
            for Z in reversed(zs):
                r=.36; a,b=o.P(X-r,o.fl,Z),o.P(X+r,top,Z); cw=b[0]-a[0]; c=(a[0]+b[0])/2
                if kind=='greek':
                    s.poly([(c-cw*.5,a[1]),(c+cw*.5,a[1]),(c+cw*.42,b[1]+cw*.2),(c-cw*.42,b[1]+cw*.2)],np.clip(.05+.7*((s.x-c)/cw+.1),0,.78),s.x,max(5,cw/16),3)
                    for q in(-.3,-.15,0,.15,.3): s.ln([(c+cw*q,a[1]),(c+cw*q*.85,b[1]+cw*.2)],2)
                    s.poly([(c-cw*.64,b[1]),(c+cw*.64,b[1]),(c+cw*.42,b[1]+cw*.24),(c-cw*.42,b[1]+cw*.24)],.1,line=3)
                    s.poly([(c-cw*.62,a[1]),(c+cw*.62,a[1]),(c+cw*.62,a[1]-cw*.16),(c-cw*.62,a[1]-cw*.16)],.15,line=3)
                else:
                    d=.75; q=o.P(X-sg*r,o.fl,Z+d),o.P(X-sg*r,top,Z+d); e=(a if sg>0 else (b[0],a[1])); ex=o.P(X-sg*r,0,Z)[0]
                    s.poly([(a[0],a[1]),(b[0],a[1]),(b[0],b[1]),(a[0],b[1])],.82,s.y,5,3)
                    s.poly([(ex,a[1]),(ex,b[1]),q[1],q[0]],.4,s.y,6,3)
                    n=13; hh=a[1]-b[1]
                    for i in range(n):
                        y0=b[1]+hh*(i+.25)/n; s.poly([(a[0]+cw*.1,y0),(b[0]-cw*.1,y0),(b[0]-cw*.1,y0+hh*.5/n),(a[0]+cw*.1,y0+hh*.5/n)],.12,line=0)
                        for j in range(6):
                            if (i*5+j*3+int(Z*7))%4: xx=a[0]+cw*(.17+.13*j); s.poly([(xx,y0+hh*.14/n),(xx+cw*.06,y0+hh*.14/n),(xx+cw*.06,y0+hh*.36/n),(xx,y0+hh*.36/n)],1.,line=0)
            o.quad(X-sg*.36,top,top-.75,zn,zf,.14,s.y,8,4); o.quad(X-sg*.5,top-.75,top-1.0,zn,zf,.5,s.y,6,3)
def heavens(s,cx,cy,r,hor,phase,tone,stars,rays=0,moon=False):
    s.put(s.y<hor,np.broadcast_to(tone,s.t.shape).astype(np.float32),np.broadcast_to(phase,s.t.shape).astype(np.float32),8)
    d=np.hypot(s.x-cx,s.y-cy)
    for k in range(rays):
        a0=k*2*math.pi/rays; L=r*(2.6 if k%2==0 else 2.0); s.poly([(cx+r*1.1*math.cos(a0-.09),cy+r*1.1*math.sin(a0-.09)),(cx+L*math.cos(a0),cy+L*math.sin(a0)),(cx+r*1.1*math.cos(a0+.09),cy+r*1.1*math.sin(a0+.09))],0.,line=2)
    if r: s.put(d<r*1.12,0.); circ(s,cx,cy,r,np.clip(.08+.5*((s.x-cx)*.6+(s.y-cy)*.6)/r,.03,.6),4,d,7)
    if moon: s.put((d<r*.98)&(np.hypot(s.x-cx-r*.45,s.y-cy+r*.15)>r*.95),.0)
    x0,y0,x1,y1,n=stars; got=[]; tries=0
    while len(got)<n and tries<4000:
        tries+=1; px,py=rng.uniform(x0,x1),rng.uniform(y0,y1); q=rng.uniform(7,20)
        if any(math.hypot(px-a,py-b)<q+c+26 for a,b,c in got) or math.hypot(px-cx,py-cy)<r*2.8: continue
        got.append((px,py,q)); N=rng.choice([5,6,8]); ro=rng.uniform(0,1); s.put(np.hypot(s.x-px,s.y-py)<q*1.3,0.)
        s.poly([(px+(q if i%2==0 else q*.42)*math.cos(ro+i*math.pi/N),py+(q if i%2==0 else q*.42)*math.sin(ro+i*math.pi/N)) for i in range(2*N)],1. if q>13 else 0.,line=2)
def suit(s,x,b,h,f=1,arm='out',hair='side',tone=.8,seat=False):
    k=h/100.
    if seat:
        shp(s,x,b,k,f,[(-18,0),(-14,0),(-12,30),(12,30),(12,0),(16,0),(16,34),(-14,35),(-19,68),(-23,68)],.5,s.y,5,3,False,8)
        shp(s,x,b,k,f,[(-9,36),(24,38),(29,34),(32,6),(38,3),(38,0),(26,0),(22,26),(-9,28)],.9,s.y,5,3,False,8)
        shp(s,x,b,k,f,[(-12,62),(-4,68),(5,65),(9,50),(9,34),(-12,33)],tone,None,5,3,True,8); shp(s,x,b,k,f,[(2,60),(10,46),(22,48),(22,44),(9,41),(-2,54)],tone,None,5,3); shp(s,x,b,k,f,[(18,45),(32,49),(33,59),(19,54)],.05,None,6,3,False); hd=(0,78)
    else:
        shp(s,x,b,k,f,[(-9,46),(9,46),(8,3),(14,0),(2,0),(1,38),(-2,38),(-3,0),(-11,0),(-9,3)],.9,s.y,5,3,False,10)
        shp(s,x,b,k,f,[(-12,78),(-4,83),(5,82),(11,77),(12,58),(11,38),(-12,36),(-13,58)],tone,None,5,3,True,10)
        shp(s,x,b,k,f,[(0,82),(6,81),(5,60),(1,66)],.0,None,6,2,False)
        A={'out':[(5,77),(13,72),(24,70),(33,74),(34,70),(25,64),(12,64)],'up':[(6,78),(14,80),(22,92),(28,101),(31,99),(25,87),(16,73),(8,70)],'down':[(8,77),(13,64),(13,46),(9,42),(7,58)]}[arm]; shp(s,x,b,k,f,A,tone-.1,None,5,3); hd=(1,91)
    hx,hy=x+f*hd[0]*k,b-hd[1]*k
    shp(s,hx,hy,k,f,[(-5.5,-5),(-6.5,3),(-3,8),(3,8),(5.6,4),(6,1),(8,-1),(6,-2.4),(5.4,-7),(1,-9),(-3,-7)],.06,None,6,3,True,7)
    H={'side':[(-7,-3),(-7.6,4),(-4,9.4),(3,9.8),(7,6),(3,6),(-2,5),(-4,-2)],'part':[(-7,-2),(-7.8,5),(-4,10),(1,8.6),(5,10),(7,5.4),(2,6),(-3,4),(-4.6,-2)]}[hair]
    shp(s,hx,hy,k,f,H,.95 if hair=='part' else .45,None,5,2)
    if hair=='part': shp(s,hx,hy,k,f,[(3,-3.4),(7,-3),(7,-5),(3,-5)],1.,None,5,2)
    s.ln([(hx+f*3.2*k,hy-1.6*k),(hx+f*5*k,hy-1.5*k)],3)
def word(s,x,y,t,size,font='georgiab.ttf',inv=False,anchor='mm'):
    f=ImageFont.truetype('C:/Windows/Fonts/'+font,size)
    if inv:
        m=s.mask(lambda d:d.text((x,y),t,fill=255,font=f,anchor=anchor)); s.put(m,0.)
    else: ImageDraw.Draw(s.edge).text((x,y),t,fill=255,font=f,anchor=anchor)
def ell(s,cx,cy,a,b,tone,w=3,phase=None,per=6):
    s.put(((s.x-cx)/a)**2+((s.y-cy)/b)**2<1,tone,phase,per); ImageDraw.Draw(s.edge).ellipse([cx-a,cy-b,cx+a,cy+b],outline=255,width=w)
def rect(s,x0,y0,x1,y1,tone,ph=None,per=6,line=3): s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],tone,ph,per,line)
def bust(s,x,b,k,hair,tone,look=0):
    # a senator from the front, behind the bench; nobody in particular
    halo(s,s.mask(lambda d:d.polygon([(x+look*k-10*k,b-24*k),(x+look*k-11*k,b-46*k),(x+look*k,b-53*k),(x+look*k+11*k,b-46*k),(x+look*k+10*k,b-24*k)],fill=255)),3)
    shp(s,x,b,k,1,[(-27,0),(-26,14),(-18,21),(-7,24),(7,24),(18,21),(26,14),(27,0)],tone,s.x*.7+s.y*.7,5,3,True,8)
    shp(s,x,b,k,1,[(-7,24),(0,4),(7,24)],0.,None,6,2,False); shp(s,x,b,k,1,[(-2,20),(2,20),(3,4),(0,0),(-3,4)],.95,None,5,2,False)
    if hair=='long': shp(s,x,b,k,1,[(-12,44),(-14,28),(-11,20),(11,20),(14,28),(12,44),(0,53)],.7,s.x,5,3)
    shp(s,x+look*k,b,k,1,[(-9,42),(-9,32),(-5,24),(0,22),(5,24),(9,32),(9,42),(0,49)],np.clip(.04+.5*(s.x-x)/(9*k),.04,.5),s.y,5,3,True)
    H={'short':[(-10,40),(-10,47),(-4,53),(5,53),(10,47),(10,40),(7,45),(0,47),(-6,45)],'long':[(-11,34),(-11,46),(-4,53),(5,53),(11,46),(11,34),(8,43),(1,46),(-6,44)],'thin':[(-10,33),(-10.5,40),(-9,44),(-7.6,40),(-8.4,34)]}[hair]
    shp(s,x+look*k,b,k,1,H,.25 if tone>.75 else .85,s.x,5,2)
    if hair=='thin': shp(s,x+look*k,b,k,1,[(10,33),(10.5,40),(9,44),(7.6,40),(8.4,34)],.5,s.x,5,2)
    for q in(-4,4): s.ln([(x+(look+q-1.8)*k,b-37*k),(x+(look+q+1.8)*k,b-37*k)],3)
    s.ln([(x+(look-2.4)*k,b-28.6*k),(x+(look+2.4)*k,b-28.6*k)],2)
def mic(s,x,y,h,f=1): s.ln(cr([(x,y),(x+f*h*.1,y-h*.6),(x+f*h*.45,y-h)],8,False),4); ell(s,x+f*h*.5,y-h*1.04,h*.13,h*.09,.9,2)
def chipsun(s,cx,cy,r):
    for k in range(40):
        a=k*math.pi/20; L=r*(2.9 if k%2==0 else 2.2); s.poly([(cx+r*1.2*math.cos(a-.05),cy+r*1.2*math.sin(a-.05)),(cx+L*math.cos(a),cy+L*math.sin(a)),(cx+r*1.2*math.cos(a+.05),cy+r*1.2*math.sin(a+.05))],0.,line=2)
    s.put(np.hypot(s.x-cx,s.y-cy)<r*1.45,0.)
    for i in range(7):
        q=-r*.78+i*r*.26
        for a,b in(((cx+q,cy-r),(cx+q,cy-r*1.26)),((cx+q,cy+r),(cx+q,cy+r*1.26)),((cx-r,cy+q),(cx-r*1.26,cy+q)),((cx+r,cy+q),(cx+r*1.26,cy+q))): s.ln([a,b],5)
    rect(s,cx-r,cy-r,cx+r,cy+r,.82,s.y,6,5); rect(s,cx-r*.62,cy-r*.62,cx+r*.62,cy+r*.62,.0,None,6,4)
    d=np.hypot(s.x-cx,s.y-cy); circ(s,cx,cy,r*.46,np.clip(.1+.5*((s.x-cx)+(s.y-cy))/r,.05,.6),3,d,6)
def photog(s,x,b,h,f=1):
    k=h/100.
    shp(s,x,b,k,f,[(-22,0),(16,0),(22,10),(16,34),(-2,30),(-20,14)],.85,s.y,5,3,True,9)
    shp(s,x,b,k,f,[(-18,22),(-16,58),(-6,70),(8,66),(12,44),(8,24)],.6,s.x*.7+s.y*.7,5,3,True,9)
    circ(s,x+f*2*k,b-80*k,12*k,.1,3); shp(s,x,b,k,f,[(-11,76),(-11,90),(0,95),(12,90),(10,84),(0,86),(-5,78)],.9,s.x,5,2)
    shp(s,x,b,k,f,[(-2,56),(14,62),(22,74),(18,78),(8,68),(-4,64)],.6,None,5,3); shp(s,x,b,k,f,[(12,72),(30,72),(30,88),(12,88)],.95,s.y,5,3,False,6); shp(s,x,b,k,f,[(30,75),(43,73),(43,87),(30,85)],.5,s.x,5,3,False,6)
def field(s,hor,cx,cy,r,rays=24,stars=(60,20,840,260,8),moon=False,flip=0):
    d=np.hypot(s.x-cx,s.y-cy); heavens(s,cx,cy,r,hor,d+5*np.sin(np.arctan2(s.y-cy,s.x-cx)*9),np.clip(.1+.6*(d-90)/620,.05,.85),stars,rays,moon)

# The models page's great days of AI (step 43).
def senate():
    s=Scene(W,HH)
    # panelled wall
    s.put(s.y<520,np.where(((s.x-20)%180)<14,.8,.24+.12*np.sin(s.x/23)).astype(np.float32),s.x+3*np.sin(s.y/60),7)
    for x in range(20,1800,180): s.ln([(x,0),(x,520)],3); s.ln([(x+14,0),(x+14,520)],3)
    rect(s,0,0,1800,26,.15,s.y,8,4); rect(s,0,26,1800,44,.7,s.x,6,3)
    d=np.hypot(s.x-1130,s.y-165); m=d<345; s.put(m,(.12+.5*np.clip(d/345,0,1)).astype(np.float32),d,8); ImageDraw.Draw(s.edge).ellipse([785,-180,1475,510],outline=255,width=4)
    chipsun(s,1130,165,74)
    # floor
    Y=Yard(s,1130,430,900,1.6); s.put(s.y>=560,(.2+.16*np.sin((s.x-1130)/np.maximum(s.y-430,1)*9)*np.sin(1400/np.maximum(s.y-430,1)*3)).astype(np.float32),s.y,8)
    # bench, gently curved: chairs, senators, desk
    cv=lambda x:.00009*(x-1130)**2
    X=[110,290,470,650,820,985,1130,1275,1440,1610,1770]; HR=['short','short','long','short','short','long','short','short','short','long','short']; TN=[.8,.6,.55,.85,.6,.7,.9,.55,.8,.6,.8]
    for i,x in enumerate(X):
        y=470+cv(x); k=2.55+.25*abs(x-1130)/900; up=26 if i==6 else 0
        shp(s,x,y-up,k,1,[(-19,0),(-20,46),(-12,62),(12,62),(20,46),(19,0)],.9,s.x,5,3,True,7); bust(s,x,y-up,k,HR[i],TN[i],-1 if x>1300 else 1 if x<950 else 0)
    top=[(x,468+cv(x)) for x in range(-40,1881,40)]; bot=[(x,640+cv(x)*1.25) for x in range(-40,1881,40)]
    s.poly(top+bot[::-1],np.where(((s.x+40)%165)<150,.62,.15).astype(np.float32),s.x,6,5)
    s.poly(top+[(x,y+24) for x,y in top[::-1]],.06,s.y,8,4)
    for i in range(12):
        x=-40+165*i; yy=cv(x+75); rect(s,x+18,520+yy,x+130,618+yy*1.2,.4,s.y,7,3)
    for i,x in enumerate(X):
        y=470+cv(x); rect(s,x-46,y-14,x+46,y+16,0.,None,6,3); s.ln([(x-30,y+1),(x+30,y+1)],4); mic(s,x+56,y+4,66,-1)
    # witness table with cloth, nameplate, microphone, water
    s.poly([(860,800),(1300,800),(1340,850),(820,850)],.05,s.y,8,5); s.poly([(820,850),(1340,850),(1326,985),(834,985)],np.clip(.62+.28*np.sin(s.x/13),.2,.92),s.x,6,5)
    rect(s,900,792,1100,838,0.,None,6,4); word(s,1000,815,'MR. HUANG',25)
    mic(s,1230,822,110,1); rect(s,1140,786,1168,826,.1,None,6,3); rect(s,1140,804,1168,826,.5,s.y,5,2)
    s.poly([(1165,838),(1290,838),(1276,814),(1180,814)],0.,None,6,3); [s.ln([(1186,820+i*6),(1272-i*0,820+i*6)],2) for i in range(3)]
    # the witness stands, right hand raised
    x,b,h=1470,985,520; k=h/100.; f=-1
    suit(s,x,b,h,f,'down','side',.88)
    shp(s,x,b,k,f,[(4,77),(12,72),(20,66),(24,78),(25,92),(21,93),(18,80),(14,76),(6,67)],.8,None,5,4,True,7)
    shp(s,x,b,k,f,[(20,92),(19,98),(20,105),(21.6,105.4),(22.4,107),(24,107),(25,105.6),(26.6,105),(27,98),(25.6,92)],.03,None,6,4,True,7)
    for q in(21.7,23.4,25.1): s.ln([(x+f*q*k,b-100*k),(x+f*q*k,b-105*k)],2)
    hx,hy=x+f*k,b-91*k; s.ln([(hx+f*2*k,hy-2.4*k),(hx+f*6*k,hy-2.4*k),(hx+f*6*k,hy+.4*k),(hx+f*2*k,hy+.4*k),(hx+f*2*k,hy-2.4*k)],4); s.ln([(hx+f*2*k,hy-1.6*k),(hx-f*4*k,hy-2.2*k)],4)
    shp(s,x,b,k,f,[(0,83),(4,83),(9,75),(4,58),(1,60)],.96,None,5,2,False); s.ln([(x+f*5*k,b-82*k),(x+f*9*k,b-70*k),(x+f*6*k,b-56*k)],4)
    photog(s,1655,985,225,-1)
    s.out('moment-senate',(900,1440))
def dart():
    s=Scene(VW,VH); field(s,470,655,212,40)
    x0,x1,b=190,760,480
    rect(s,x0,300,x1,b,.1,s.y,7,4); s.poly([(x0-16,300),(x1+16,300),(x1-30,246),(x0+30,246)],.7,s.y,6,4)
    for i in range(9):
        x=x0+38+i*62
        for y in(322,396): rect(s,x-13,y,x+13,y+48,.85,s.y,5,3); s.ln([(x,y),(x,y+48)],2)
    rect(s,388,288,562,b,.04,s.y,8,4); s.poly([(372,290),(578,290),(475,222)],.05,s.y,8,4); s.poly([(410,280),(540,280),(475,238)],.5,s.x,6,2)
    for x in(420,475,530): rect(s,x-13,310,x+13,360,.85,s.y,5,3)
    rect(s,455,390,495,b,.92,s.x,5,3);
    for x in(402,440,510,548): rect(s,x-6,376,x+6,b,.0,None,6,3)
    rect(s,435,166,515,236,.08,s.y,7,4); rect(s,455,180,495,224,.8,s.x,5,3); s.poly([(428,168),(522,168),(505,140),(445,140)],.2,s.y,6,3); rect(s,452,104,498,140,.1,s.x,6,3); s.poly([(446,106),(504,106),(475,46)],.75,s.x,6,3); s.ln([(475,48),(475,14)],4)
    s.put(s.y>=b,.2+.14*np.sin(s.x/70+s.y/18),s.y+6*np.sin(s.x/50),8); s.ln([(0,b),(VW,b)],3)
    # the elm
    s.poly([(136,560),(148,470),(142,360),(178,360),(174,470),(192,560)],.75,s.x,6,3)
    t=[(152+112*math.cos(a)*(1+.09*math.sin(7*a)),260+128*math.sin(a)*(1+.1*math.cos(6*a))) for a in np.linspace(0,6.28,60)]; s.poly(t,np.clip(.6+.3*np.sin(s.x/17)*np.cos(s.y/15),.2,.95),s.x*.6+s.y*.8,6,4)
    # blackboard and the workshop
    rect(s,404,500,600,622,.93,s.y,5,6); word(s,502,560,'A.I.?',58,'segoesc.ttf',True); s.ln([(430,622),(412,682)],6); s.ln([(576,622),(594,682)],6)
    suit(s,350,690,225,1,'out','side',.55); suit(s,668,690,225,-1,'up','part',.85); suit(s,270,692,215,1,'down','part',.75); suit(s,732,692,212,-1,'down','side',.35)
    s.out('moment-dart',(648,),'greece')
def chess():
    s=Scene(VW,VH); d=np.hypot(s.x-450,s.y-230); s.put(s.y<480,np.clip(.9-.0*d,0,1)*np.ones_like(d),d,7); s.put((d<330)&(s.y<480),np.clip(.05+.55*d/330,0,.7),d,8)
    Y=Yard(s,450,330,700,1.5); yy=np.maximum(s.y-330,1); Z=700*1.5/yy; X=(s.x-450)*Z/700; s.put(s.y>=470,np.where((np.floor(X*1.4)+np.floor(Z*1.4))%2>0,.85,.05).astype(np.float32),s.y,6); s.ln([(0,470),(VW,470)],4)
    # the machine
    s.poly([(560,560),(716,560),(716,120),(560,120)],.88,s.y,5,5); s.poly([(560,560),(560,120),(530,140),(530,546)],.55,s.y,6,4)
    for i in range(11):
        y=140+i*37; rect(s,574,y,702,y+25,.15,s.y,7,2)
        for j in range(8):
            if (i*3+j*5)%4: rect(s,581+j*15,y+7,588+j*15,y+17,1.,None,5,0)
    # table, board, pieces
    rect(s,318,420,548,438,.1,None,6,4); rect(s,425,438,441,580,.8,s.x,5,3); rect(s,385,576,481,590,.8,s.y,5,3)
    def piece(x,b,h,t,king=0):
        k=h/60; shp(s,x,b,k,1,[(-13,0),(13,0),(11,6),(6,10),(5,28),(8,34),(-8,34),(-5,28),(-6,10),(-11,6)],t,s.y,5,3,False,5); circ(s,x,b-41*k,8*k,t,3,s.y,5)
        if king: s.ln([(x,b-48*k),(x,b-62*k)],max(3,int(3*k))); s.ln([(x-6*k,b-56*k),(x+6*k,b-56*k)],max(3,int(3*k)))
    for x,h,t,q in((338,44,.05,0),(370,56,.05,1),(400,40,.05,0),(460,40,.9,0),(490,58,.9,1),(520,44,.9,0)): piece(x,420,h,t,q)
    suit(s,262,600,300,1,'out','part',.6,True)
    # the fallen king
    k=2.9; a=math.radians(-90); cx,cy=360,636
    def rot(p): return [(cx+k*(u*math.cos(a)-v*math.sin(a)),cy-k*(u*math.sin(a)+v*math.cos(a))) for u,v in p]
    body=rot([(-13,0),(13,0),(11,6),(6,10),(5,28),(8,34),(5,36),(9,44),(5,50),(-5,50),(-9,44),(-5,36),(-8,34),(-5,28),(-6,10),(-11,6)]); halo(s,s.mask(lambda d:d.polygon(body,fill=255)),11); s.poly(body,np.clip(.08+.4*(s.y-640)/50,.03,.6),s.x,6,4); s.ln(rot([(0,50),(0,64)]),9); s.ln(rot([(-6,58),(6,58)]),9)
    s.out('moment-chess',(648,),'egypt')
def cards():
    s=Scene(VW,VH); d=np.hypot(s.x-450,s.y-340); an=np.arctan2(s.y-340,s.x-450)
    s.put(s.y<900,np.where(np.sin(an*18)>0,.62,.16).astype(np.float32),d,8)
    for x0,y0,t in((215,205,.85),(262,368,.72)):
        w,h=400,132; halo(s,s.mask(lambda q:q.rectangle([x0-26,y0,x0+w,y0+h+22],fill=255)),13)
        rect(s,x0-26,y0-14,x0-8,y0+h+26,.1,s.y,6,4); rect(s,x0,y0,x0+w,y0+h,t,s.y,6,5); rect(s,x0+110,y0+h,x0+330,y0+h+18,.0,None,6,3)
        for i in range(17): s.ln([(x0+118+i*12,y0+h),(x0+118+i*12,y0+h+18)],3)
        fx,fy,r=x0+w-76,y0+h/2,54; dd=np.hypot(s.x-fx,s.y-fy); aa=np.arctan2(s.y-fy,s.x-fx); s.put(dd<r+8,0.); circ(s,fx,fy,r,np.where(np.sin(aa*9+dd/16)>0,.85,.1).astype(np.float32),5,dd,6); circ(s,fx,fy,r*.32,.05,4,dd,6)
        rect(s,x0+20,y0+16,x0+250,y0+52,.05,None,6,3); rect(s,x0+20,y0+68,x0+250,y0+h-18,.4,s.x,7,3)
        for i in range(5): s.ln([(x0+34+i*43,y0+76),(x0+58+i*43,y0+h-26)],3)
        word(s,x0+135,y0+34,'GPU '+('ONE' if y0<300 else 'TWO'),26)
    # the photographs it learned to name
    def photo(x,y,r,dr):
        rect(s,x-62,y-62,x+62,y+74,0.,None,6,4); halo(s,s.mask(lambda q:q.rectangle([x-62,y-62,x+62,y+74],outline=255,width=3)),7); rect(s,x-62,y-62,x+62,y+74,0.,None,6,4); rect(s,x-50,y-50,x+50,y+46,.3,s.y,7,3); dr(x,y)
    def cat(x,y): shp(s,x,y+44,1,1,[(-28,0),(-26,40),(-32,74),(-14,62),(14,62),(32,74),(26,40),(28,0)],.85,s.x,5,3,False,5); [circ(s,x+q,y-2,5,0.,2) for q in(-11,11)]
    def flower(x,y): s.ln([(x,y+44),(x,y)],5); [ell(s,x+20*math.cos(a),y-10+20*math.sin(a),12,12,.05,3) for a in np.linspace(0,5.24,6)]; circ(s,x,y-10,11,.9,3)
    def ship(x,y): boat(s,x,y+26,62)
    for x,dr in((300,cat),(450,flower),(600,ship)): photo(x,608,0,dr)
    s.out('moment-cards',(648,),'india')
def go():
    s=Scene(VW,VH); field(s,430,450,128,50,0,(60,20,840,230,9),True)
    for amp,y0,t,sd in((90,330,.35,0),(70,380,.6,2),(40,420,.8,4)):
        p=[(0,440)]+[(x,y0-amp*abs(math.sin(x/150+sd))-.3*amp*math.sin(x/47+sd)) for x in range(0,901,15)]+[(900,440)]; s.poly(p,t,s.x*.5+s.y,6,3)
    # palace gate roofs
    def roof(cx,y,w,h): p=[(cx-w,y)]+[(cx-w+2*w*q/12,y-h*(1-abs(q/6-1)**1.7)*.9-h*.1) for q in range(13)]+[(cx+w,y),(cx+w*1.1,y-h*.22),(cx+w*.9,y+h*.16),(cx-w*.9,y+h*.16),(cx-w*1.1,y-h*.22)]; s.poly(p,.9,s.x,5,3)
    rect(s,190,392,440,440,.15,s.y,6,3); [rect(s,x,402,x+34,440,.9,s.x,5,2) for x in(214,298,382)]; rect(s,215,352,415,372,.5,s.x,7,2); roof(315,388,150,40); roof(315,350,118,44)
    # board as the ground
    vx,vy=450,250; P=lambda u,v:(vx+(u-.5)*(560+900*v),440+ (v**1.25)*250)
    s.poly([P(0,0),P(1,0),P(1,1.05),P(0,1.05)],.07,s.y,9,5); s.put((s.y>440)&(s.t<=.0),.0)
    n=10
    for i in range(n+1): s.ln([P(i/n,0),P(i/n,1.05)],3)
    for i in range(9): s.ln([P(0,i/8),P(1,i/8)],3)
    st=[(3,1,1),(4,1,0),(5,1,1),(6,2,0),(4,2,1),(3,2,0),(3,3,0),(5,3,1),(6,3,1),(7,2,1),(7,3,0),(4,4,0),(3,4,1),(6,4,0),(2,3,1),(8,2,0),(4,5,1),(6,5,0),(3,5,0),(5,6,1),(7,5,1)]
    for u,v,c in st: x,y=P(u/n,v/8); r=20+22*v/8; ell(s,x,y-r*.25,r,r*.52,np.clip(.98-.5*(np.hypot(s.x-x+r*.3,s.y-y+r*.4)<r*.22),0,1) if c else np.clip(.03+.3*(s.y-y+r*.25)/(r*.5),0,.3),3,s.y,5)
    x,y=P(5/n,4.0/8); r=33
    for q in range(22): a=q*math.pi/11; s.poly([(x+r*1.35*math.cos(a-.07),y-8+r*.9*math.sin(a-.07)),(x+r*(2.8 if q%2 else 2.2)*math.cos(a),y-8+r*(2. if q%2 else 1.55)*math.sin(a)),(x+r*1.35*math.cos(a+.07),y-8+r*.9*math.sin(a+.07))],.95,line=2)
    ell(s,x,y-8,r*1.3,r*.78,0.,0); ell(s,x,y-8,r,r*.55,np.clip(.99-.6*(np.hypot(s.x-x+9,s.y-y+15)<7),0,1),4,s.y,5)
    s.out('moment-go',(648,),'greece')
def chat():
    s=Scene(VW,VH); hor=500; d=np.hypot(s.x-450,s.y-280); heavens(s,450,280,0,hor,d+6*np.sin(np.arctan2(s.y-280,s.x-450)*11),np.clip(.1+.75*(d-150)/480,.06,.88),(60,20,840,200,9))
    for q in range(36): a=q*math.pi/18; L=1.5 if q%2 else 1.28; s.poly([(450+235*math.cos(a-.035),280+165*math.sin(a-.035)),(450+235*L*math.cos(a),280+165*L*math.sin(a)),(450+235*math.cos(a+.035),280+165*math.sin(a+.035))],0.,line=2)
    b=[(262,170),(300,140),(600,140),(638,170),(638,360),(600,392),(420,392),(352,452),(362,392),(300,392),(262,360)]; halo(s,s.mask(lambda q:q.polygon(b,fill=255)),21); s.poly(b,.0,None,6,7)
    word(s,304,218,'Ask me',50,'segoesc.ttf',anchor='lm'); word(s,304,290,'anything',50,'segoesc.ttf',anchor='lm'); rect(s,560,262,570,316,1.,None,5,0); [s.ln([(304,348),(560,348)],3)]
    sea(s,hor); boat(s,250,590,120); boat(s,450,640,165); boat(s,650,585,110); boat(s,140,545,60); boat(s,772,540,56)
    s.out('moment-chat',(648,),'egypt')
def weights():
    s=Scene(VW,VH); field(s,470,450,150,0,0,(60,20,840,150,7)); s.put(s.y>=470,.2+.12*np.sin(s.x/80+s.y/20),s.y+6*np.sin(s.x/60),8); s.ln([(0,470),(VW,470)],3)
    # stream of numbers from the open chest to the laptop
    s.poly([(166,448),(158,372),(180,340),(372,340),(392,372),(384,448)],np.where(((s.x-166)%48)<6,.95,.7).astype(np.float32),s.y,6,5); s.ln([(160,380),(390,380)],3)
    C1=cr([(275,440),(268,320),(345,215),(470,190),(585,265),(615,410)],14,False); band=[(x-46,y-14) for x,y in C1]+[(x+46,y+26) for x,y in C1[::-1]]; s.put(s.mask(lambda q:[q.ellipse([x-54,y-54,x+54,y+54],fill=255) for x,y in C1]),0.)
    for j in(-44,44):
        s.ln([(x+j*math.cos(i/len(C1)*3.0),y+j*math.sin(i/len(C1)*3.0)) for i,(x,y) in enumerate(C1)],4)
    for i in range(2,len(C1)-3,5): x,y=C1[i]; [word(s,x+q*20*math.cos(i/len(C1)*3.0),y+q*20*math.sin(i/len(C1)*3.0),'01'[(i*3+q+1)%2],30,'consolab.ttf') for q in(-1,0,1)]
    # chest
    s.poly([(166,460),(384,460),(372,590),(178,590)],np.where(((s.x-150)%48)<6,.95,.5).astype(np.float32),s.y,6,5); rect(s,158,446,392,472,.1,s.y,6,4); s.poly([(142,446),(120,360),(150,318),(380,300),(402,340),(398,446),(380,420),(160,420)],.0,line=0) if 0 else None
    rect(s,250,462,290,520,.05,None,6,4); circ(s,270,484,8,1.,2); s.poly([(265,488),(275,488),(279,508),(261,508)],1.,line=1)
    # open padlock
    s.ln([(338,630),(338,596),(344,584),(356,578),(368,578),(380,584),(386,596),(386,606)],10); rect(s,322,628,394,680,.7,s.y,5,5)
    # laptop
    s.poly([(498,420),(726,420),(726,568),(498,568)],.0,None,6,8); rect(s,512,434,712,554,.86,s.y,5,3); s.poly([(498,568),(726,568),(752,608),(472,608)],.1,s.y,7,5);
    for i in range(3): s.ln([(500-i*7,578+i*9),(724+i*7,578+i*9)],3)
    echo(s,536,440,150)
    s.out('moment-weights',(648,),'india')

PICTURES=[senate,dart,chess,cards,go,chat,weights]
if __name__=='__main__':
    for draw in PICTURES:
        if len(sys.argv)<2 or draw.__name__ in sys.argv[1:]: draw()
