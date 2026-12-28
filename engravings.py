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

# The home page's long walk (step 45): one wind from a cave to a city of chips, in ten tiles that join edge to edge.
H=900; G=720
TW=[1080,720,720,720,720,720,720,720,720,1080]; X0=[sum(TW[:i]) for i in range(10)]
R0,R1=790,862     # the road: two unbroken lines, and a surface that changes with the age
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
def robed(s,x,b,h,f=1,arm='down',seat=False,beard=True,tone=.3):
    k=h/100.; ph=s.x*.95+s.y*.12
    if seat:
        shp(s,x,b,k,f,[(-22,0),(16,0),(16,26),(-22,26)],.15,s.y,7,3,False,9)
        body=[(-14,62),(-4,66),(8,60),(12,42),(32,38),(36,30),(34,4),(20,1),(16,22),(-8,20),(-17,30)]; hd=(1,74)
    else: body=[(-13,78),(-3,84),(8,80),(14,68),(13,44),(17,3),(6,0),(-13,1),(-17,4),(-15,40)]; hd=(0,91)
    shp(s,x,b,k,f,body,np.clip(tone+.4*np.sin((s.x-x)/(3.4*k))*.6+.25*f*(s.x-x)/(20*k),.04,.85),ph,6,3,True,11)
    top=body[0][1]
    for q in range(4): s.ln([(x+f*(-10+q*6)*k,b-(top-6-q*3)*k),(x+f*(-2+q*5)*k,b-(top*.55)*k),(x+f*(-9+q*8)*k,b-(8 if not seat else 24)*k)],2)
    A={'up':[(6,76),(12,79),(17,92),(19,106),(16,107),(12,93),(5,72)],'out':[(6,74),(14,72),(28,69),(38,70),(38,66),(27,64),(8,64)],'down':[(8,74),(13,66),(14,50),(11,42),(8,50),(6,66)],'chin':[(6,58),(14,52),(16,62),(6,71),(3,68),(10,60),(9,57)]}[arm]
    if seat and arm!='chin': A=[(a,c-17) for a,c in A]
    shp(s,x,b,k,f,A,.12,None,6,3)
    hx,hy=x+f*hd[0]*k,b-hd[1]*k
    shp(s,hx,hy,k,f,[(-6,-4),(-7,3),(-3,8),(3,8),(6,4),(6.5,1),(8.6,-1),(6.4,-2.4),(5.6,-6),(1,-8),(-4,-7)],.08,None,6,3,True,7)
    shp(s,hx,hy,k,f,[(-7.4,-5),(-8,3),(-4,9),(3,8.6),(4,6),(-1,5),(-3,0),(-4,-6)],.8,s.x,5,2)
    if beard: shp(s,hx,hy,k,f,[(0,-3),(6.6,-3.4),(7,-8),(3,-15),(-2,-9)],.6,s.x,5,2)
    s.ln([(hx+f*3.4*k,hy-2.2*k),(hx+f*5.2*k,hy-2.0*k)],3)
def wheel(s,x,y,r,n=6):
    s.put(np.hypot(s.x-x,s.y-y)<r*1.08,0.);
    for q in(r,r*.86,r*.16): ImageDraw.Draw(s.edge).ellipse([x-q,y-q,x+q,y+q],outline=255,width=5)
    for k in range(n): s.ln([(x,y),(x+r*.9*math.cos(k*2*math.pi/n+.3),y+r*.9*math.sin(k*2*math.pi/n+.3))],5)
def tile(i):
    s=Scene(TW[i],H); g=s.x+X0[i]; s.g=g
    ph=s.y+30*np.sin(g/210+s.y/130)+11*np.sin(g/67+s.y/90)
    s.put(s.y<G,np.clip(.2+.2*np.sin(g/260+s.y/70)+.3*(1-s.y/420),.04,.72).astype(np.float32),ph,8)
    s.put(s.y>=G,(.17+.13*np.sin(g/140+s.y/33)).astype(np.float32),s.y+6*np.sin(g/90+s.y/40),9); s.ln([(-5,G),(s.w+5,G)],3)
    return s
def road(s,kind):
    g=s.g; y=s.y; v=(y-R0)/(R1-R0); m=(y>=R0)&(y<R1); ph=y; per=6
    if kind=='dirt': t=.12+.35*(np.sin(g/23+np.sin(y/9)*2)*np.sin(y/8+g/90)>.55)
    elif kind=='rut': t=.12+.75*((np.abs(v-.3)<.09)|(np.abs(v-.75)<.09))
    elif kind=='slab': r=np.floor(v*2); t=.1+.85*((((g+r*60)%120)<5)|(np.abs(v-.5)<.03))
    elif kind=='tile': r=np.floor(v*2); t=np.where((np.floor(g/60)+r)%2>0,.6,.08)
    elif kind=='brick': r=np.floor(v*4); t=.22+.7*((((g+r*24)%48)<4)|((v*4)%1<.1))
    elif kind=='rail': t=np.where((np.abs(v-.18)<.07)|(np.abs(v-.82)<.07),1.,np.where((g%40)<16,.75,.08))
    elif kind=='floor': t=.06+.9*((((g+0)%90)<4)|(np.abs(v-.5)<.03))
    else:
        t=np.zeros_like(g)+.08
        for j,(q,p) in enumerate(((.15,240),(.38,180),(.62,216),(.85,154))): t=np.where((np.abs(v-q)<.045),.95,t); t=np.where((np.hypot(((g+j*50)%p)-p/2,(v-q)*72)<8),1.,t)
    s.put(m,t.astype(np.float32),ph,per); s.ln([(-5,R0),(s.w+5,R0)],4); s.ln([(-5,R1),(s.w+5,R1)],4)
def hand(x,y,r,f=1,rot=0):
    # an open hand, as polygons, for the first print and the last
    P=[]; c,q=math.cos(rot),math.sin(rot); T=lambda u,v:(x+f*(u*c-v*q)*r,y-(u*q+v*c)*r)
    P.append([T(.42*math.cos(a),.45*math.sin(a)-.05) for a in np.linspace(0,6.28,24)])
    for a,L,w in((62,1.08,.095),(80,1.2,.1),(98,1.17,.1),(118,1.02,.09),(20,.86,.105)):
        a=math.radians(a); dx,dy=math.cos(a),math.sin(a); n=(-dy*w,dx*w); b=(.22*dx,.22*dy); e=(L*dx,L*dy)
        P.append([T(b[0]+n[0],b[1]+n[1]),T(e[0]+n[0]*.9,e[1]+n[1]*.9),T(e[0]+dx*w,e[1]+dy*w),T(e[0]-n[0]*.9,e[1]-n[1]*.9),T(b[0]-n[0],b[1]-n[1])])
    return P
def hands(s,x,y,r,f=1,rot=0,pos=False):
    P=hand(x,y,r,f,rot); m=s.mask(lambda d:[d.polygon(p,fill=255) for p in P])
    if pos: halo(s,m,9); s.put(m,1.,s.y,5); return
    d=np.hypot(s.x-x,s.y-y+r*.35); s.put(d<r*1.65+6*np.sin(np.arctan2(s.y-y,s.x-x)*11),.93,d,6); s.put(m,0.)
def primal(s,x,b,h,f=1,arm='up',tone=.62):
    k=h/100.
    for q in([(-9,42),(0,42),(-2,22),(-3,4),(4,0),(-12,0),(-10,20)],[(0,42),(10,42),(13,24),(9,4),(17,0),(4,0),(5,20)]): shp(s,x,b,k,f,q,.14,s.x,6,3,True,7)
    shp(s,x,b,k,f,[(-12,76),(-3,81),(7,78),(13,62),(13,38),(8,43),(5,34),(0,41),(-5,33),(-8,40),(-14,34),(-15,56)],np.clip(tone+.3*np.sin(s.x/7)*np.sin(s.y/9),.2,.95),None,6,4,True,9)
    A={'up':[(4,75),(13,82),(22,97),(26,95),(20,78),(9,65)],'out':[(5,75),(16,70),(33,73),(34,69),(18,62),(7,64)],'down':[(7,75),(14,64),(16,48),(12,46),(8,58)]}[arm]
    shp(s,x,b,k,f,A,.12,None,6,3)
    if arm=='up': [s.poly(p,.06,None,6,2) for p in hand(x+f*25*k,b-100*k,7*k,f,-.3)]
    hx,hy=x+f*2*k,b-88*k
    shp(s,hx,hy,k,f,[(-6,-5),(-7,3),(-3,8),(3,7),(6.4,4),(6.4,1),(9,-1),(6.6,-2.6),(6,-7),(1,-9),(-4,-8)],.08,None,6,3,True,7)
    shp(s,hx,hy,k,f,[(5,5),(2,10),(-2,8),(-5,12),(-8,7),(-12,6),(-9,1),(-13,-5),(-9,-6),(-10,-13),(-5,-9),(-3,-2),(-1,4)],.88,s.x*.7+s.y*.4,5,3)
    shp(s,hx,hy,k,f,[(-1,-4),(6,-4),(7,-9),(3,-18),(-3,-14),(-4,-7)],.8,s.x,5,2); s.ln([(hx+f*3*k,hy-2*k),(hx+f*5.4*k,hy-1.6*k)],3)
def lady(s,x,b,h,f=1,arm='up',tone=.7):
    k=h/100.
    for q in((-5,1),(3,9)): shp(s,x,b,k,f,[(q[0],22),(q[1]-1,22),(q[1]-1.5,4),(q[1]+3,0),(q[0]+1,0)],.1,s.x,6,3,False,6)
    shp(s,x,b,k,f,[(-8,52),(8,52),(14,18),(-13,18)],tone,s.x,5,3,False,8); shp(s,x,b,k,f,[(-9,78),(-3,83),(5,82),(10,76),(9,62),(8,50),(-8,50),(-8,64)],.18,s.y,7,3,True,8)
    A={'up':[(5,77),(14,80),(25,90),(28,87),(18,72),(7,67)],'out':[(5,76),(16,70),(29,70),(30,66),(15,62),(6,66)]}[arm]; shp(s,x,b,k,f,A,.08,None,6,3)
    hx,hy=x+f*1*k,b-91*k; shp(s,hx,hy,k,f,[(-5,-5),(-6,3),(-3,8),(3,8),(5.4,4),(5.8,1),(7.4,-1),(5.6,-2.4),(5,-7),(1,-9),(-3,-7)],.05,None,6,3,True,7)
    shp(s,hx,hy,k,f,[(5,5),(3,10),(-4,10.5),(-9,6),(-11,-2),(-9,-9),(-5,-8),(-4,0),(0,5)],.85,s.x*.5+s.y,5,3); s.ln([(hx+f*3*k,hy-1.6*k),(hx+f*4.8*k,hy-1.5*k)],3)
def gear(s,x,y,r,n,tone=.4,hole=.2,sp=5):
    p=[]
    for i in range(n):
        for q,rr in((-.3,.86),(-.17,1),(.17,1),(.3,.86)): a=(i+q)*2*math.pi/n; p.append((x+r*rr*math.cos(a),y+r*rr*math.sin(a)))
    halo(s,s.mask(lambda d:d.polygon(p,fill=255)),7); s.poly(p,tone,np.hypot(s.x-x,s.y-y),6,4); circ(s,x,y,r*.66,.06,3)
    for i in range(sp): a=i*2*math.pi/sp+.3; s.ln([(x,y),(x+r*.66*math.cos(a),y+r*.66*math.sin(a))],max(4,int(r*.09)))
    circ(s,x,y,r*hole,tone,3)
def ox(s,x,b,k,f=1):
    for q in([(16,30),(25,30),(24,2),(16,0)],[(74,30),(83,30),(82,2),(74,0)]): shp(s,x,b,k,f,q,.85,s.x,5,3,False)
    shp(s,x,b,k,f,[(4,52),(2,34),(8,26),(24,24),(70,22),(84,26),(92,36),(98,38),(108,30),(116,30),(118,37),(110,48),(104,58),(94,60),(84,64),(66,60),(40,58),(16,60)],np.clip(.35+.4*(s.y-(b-42*k))/(22*k),.08,.85),s.y+.3*s.x+4*np.sin(s.x/16),7,4,True,9)
    for q in([(6,34),(18,32),(16,2),(8,0)],[(64,30),(75,30),(72,2),(64,0)]): shp(s,x,b,k,f,q,.3,s.y,6,3,False)
    s.ln(cr([(x+f*100*k,b-58*k),(x+f*101*k,b-72*k),(x+f*112*k,b-77*k)],6,False),8); circ(s,x+f*106*k,b-47*k,1.7*k,1.,1); s.ln(cr([(x+f*3*k,b-54*k),(x-f*4*k,b-40*k),(x-f*1*k,b-20*k)],6,False),5)
def wafer(s,x,y,r):
    m=np.hypot(s.x-x,s.y-y)<r; halo(s,m,15); c=r/5.2; t=np.where((((s.x-x)%c)<4)|(((s.y-y)%c)<4),0.,.25+.6*((np.floor((s.x-x)/c)*3+np.floor((s.y-y)/c)*5)%4)/4); circ(s,x,y,r,t.astype(np.float32),6,s.x+s.y,6); s.poly([(x-r*.16,y+r*1.02),(x+r*.16,y+r*1.02),(x,y+r*.84)],0.,None,6,3)
def bunny(s,x,b,h,f=1):
    k=h/100.
    shp(s,x,b,k,f,[(-13,48),(13,48),(13,6),(16,0),(2,0),(1,36),(-2,36),(-3,0),(-15,0),(-13,6)],.08,s.x,8,4,False,9)
    shp(s,x,b,k,f,[(-14,78),(-5,84),(6,84),(13,78),(15,58),(14,42),(-14,42),(-16,58)],.12,s.x+s.y*.4,8,4,True,9); s.ln([(x,b-82*k),(x+f*1*k,b-44*k)],3)
    hx,hy=x+f*1*k,b-92*k; shp(s,hx,hy,k,f,[(-9,-9),(-10,2),(-6,10),(3,11),(9,6),(10,-3),(7,-10)],.08,s.x,8,4,True,7); shp(s,hx,hy,k,f,[(0,4),(9,4),(9.6,-1),(0,-1)],.92,s.y,5,3,False); shp(s,hx,hy,k,f,[(1,-2),(9.4,-2),(8,-8),(2,-8)],.0,None,6,3,False)
def cave():
    s=tile(0); d=np.hypot(s.x-560,s.y-650)
    edge=cr([(1010,-20),(945,120),(905,270),(912,430),(890,560),(935,680),(985,G+4)],10,False); rock=[(-20,-20)]+edge+[(-20,G+4)]
    s.poly(rock,np.clip(.05+.9*(np.clip(d-120,0,None)/760)**1.15+.09*np.sin(s.x/43+s.y/61)*np.sin(s.y/37),.03,.93),d+16*np.sin(s.x/57+s.y/80)+7*np.sin(s.y/23),8,5)
    s.poly(edge+[(x-46-22*math.sin(i/4),y) for i,(x,y) in enumerate(edge)][::-1],.9,s.x+6*np.sin(s.y/20),6,4)
    for x,w,h in((120,46,150),(250,30,95),(420,40,120),(560,26,80),(700,44,140),(820,28,90)): s.poly([(x-w,-10),(x+w,-10),(x+w*.3,h*.55),(x+3,h),(x-w*.35,h*.5)],np.clip(.55+.35*(s.x-x)/w,.2,.95),s.x,6,3)
    # what they painted
    bis=[(0,30),(3,44),(14,49),(24,60),(40,61),(56,50),(78,47),(94,42),(99,28),(96,12),(95,0),(90,0),(88,15),(76,19),(52,17),(40,13),(38,0),(32,0),(30,14),(20,13),(12,6),(3,13),(-2,21)]
    shp(s,250,365,2.35,1,bis,.86,s.x*.4+s.y,6,5); s.ln(cr([(257,265),(236,250),(240,226)],6,False),6); s.ln(cr([(272,258),(262,238),(272,216)],6,False),6); circ(s,268,292,4,0.,1); s.ln([(400,270),(470,205)],4); s.ln([(360,250),(425,180)],4)
    shp(s,640,330,1.5,-1,[(0,30),(6,42),(20,46),(60,44),(72,40),(78,30),(76,0),(72,0),(69,24),(24,24),(20,0),(15,0),(14,26),(8,28)],.8,s.y,6,4); shp(s,640,330,1.5,-1,[(4,40),(-6,58),(-18,60),(-18,54),(-6,48),(2,32)],.8,s.y,6,4)
    for q in(-1,1): s.ln([(651,243),(655+q*10,214),(650+q*26,190)],4); s.ln([(655+q*10,214),(660+q*4,192)],4)
    for x,y,r,f,t in((150,470,36,1,.15),(232,520,33,-1,-.1),(120,580,30,1,-.2)): hands(s,x,y,r,f,t)
    hands(s,416,478,40,1,-.1)
    for i in range(5): s.ln([(540+i*17,418-(i%2)*6),(546+i*17,452)],6)
    q=np.clip((1010-s.x)/330,0,1); s.put(s.y>=G,(q*np.clip(.12+.6*np.clip(d-90,0,None)/560,.05,.85)+(1-q)*(.17+.13*np.sin(s.g/140+s.y/33))).astype(np.float32),s.y+6*np.sin(s.g/90+s.y/40),9); s.ln([(-5,G),(985,G)],4)
    # the fire
    x,b=590,748
    for q in((-62,62,10),(62,-58,14),(-46,40,-4)): s.ln([(x+q[0],b),(x+q[1],b-16-q[2])],15)
    halo(s,s.mask(lambda q:q.ellipse([x-46,b-130,x+46,b-6],fill=255)),3)
    shp(s,x,b-12,1,1,[(-44,0),(-52,34),(-30,62),(-34,92),(-10,70),(-2,136),(18,92),(20,64),(38,84),(50,36),(42,0)],.0,None,6,5); shp(s,x,b-12,1,1,[(-24,0),(-28,26),(-10,44),(0,80),(12,44),(27,28),(22,0)],.55,s.x,6,3); shp(s,x,b-12,1,1,[(-10,0),(-11,14),(0,34),(11,14),(10,0)],.0,None,6,2)
    primal(s,330,770,310,1,'up');
    # the one who looks out
    primal(s,785,772,270,1,'down',.45); s.ln([(828,772),(838,470)],8); s.poly([(829,474),(849,476),(841,428)],.85,s.x,5,3)
    road(s,'dirt'); s.out('walk-1',(s.w*4//5,))
def cart():
    s=tile(1)
    for x,h in((110,120),(420,140),(600,150)): shp(s,x,G,1,1,[(-60,0),(60,0),(52,h*.45),(-52,h*.45)],.2,s.x,7,3,False); shp(s,x,G,1,1,[(-78,h*.42),(78,h*.42),(0,h*1.15)],.7,s.x*.8+s.y*.5,6,4,False); shp(s,x,G,1,1,[(-14,0),(14,0),(12,h*.36),(-12,h*.36)],.95,None,5,3,False)
    for x in range(-10,740,13): y=742+7*math.sin(x*.9); s.ln([(x,y+30),(x+5,y-32)],3); shp(s,x+5,y-26,1,1,[(-4,0),(4,0),(5,14),(0,24),(-5,14)],.5,s.y,5,2)
    road(s,'rut'); ox(s,322,846,2.05,1)
    s.ln([(110,748),(540,738)],9); s.poly([(50,752),(268,752),(280,654),(38,654)],.35,s.y,7,5,); [s.ln([(38+i*40.3,654),(50+i*36.3,752)],4) for i in range(7)]
    for i,(x,y) in enumerate(((80,640),(134,630),(190,638),(240,644),(164,600),(110,606),(214,608))): ell(s,x,y,40,24,.25,3,s.x+s.y*.5,6); [s.ln([(x-24+q*16,y-14),(x-28+q*16,y+14)],2) for q in range(4)]
    for r,t in((66,.18),): circ(s,158,780,r+7,0.,0); circ(s,158,780,r,t,6,s.x,8); [s.ln([(158+q,780-math.sqrt(r*r-q*q)),(158+q,780+math.sqrt(r*r-q*q))],4) for q in(-24,24)]; circ(s,158,780,14,.95,4)
    s.ln(cr([(538,758),(585,790),(640,726)],8,False),4); robed(s,632,850,275,1,'down',tone=.35); s.out('walk-2',(s.w*4//5,))
def scribe():
    s=tile(2); d=np.hypot(s.x-190,s.y-190)
    for k in range(28): a=k*math.pi/14; L=172 if k%2 else 214; s.poly([(190+92*math.cos(a-.07),190+92*math.sin(a-.07)),(190+L*math.cos(a),190+L*math.sin(a)),(190+92*math.cos(a+.07),190+92*math.sin(a+.07))],0.,line=2)
    s.put(d<88,0.); circ(s,190,190,76,np.clip(.1+.5*((s.x-190)+(s.y-190))/150,.04,.6),4,d,7)
    pyramid(s,430,330,300,300,G); pyramid(s,655,560,120,160,G); palm(s,150,G,250,12); palm(s,215,G,180,-8)
    s.poly([(560,770),(596,770),(590,500),(566,500)],np.clip(.15+.6*(s.x-566)/28,.1,.8),s.y,6,4); s.poly([(566,500),(590,500),(578,472)],.3,s.y,6,3)
    for i in range(6): y=520+i*40; [circ(s,578,y,7,.0,3),s.ln([(570,y+18),(586,y+18)],3),s.ln([(572,y+26),(584,y+26)],3)]
    road(s,'slab'); robed(s,330,846,330,1,'chin',True,False,.12)
    s.poly([(352,716),(470,702),(476,742),(360,756)],0.,None,6,4); [s.ln([(366+i*15,722-i*1.7),(368+i*15,744-i*1.7)],3) for i in range(7)]; circ(s,476,722,14,.3,4); s.out('walk-3',(s.w*4//5,))
def greek():
    s=tile(3); s.poly([(-10,G),(40,690),(110,640),(540,640),(640,696),(730,G)],.4,s.y+.4*s.x,7,4); temple(s,150,640,340,300); cypress(s,90,668,190); cypress(s,560,666,210); cypress(s,612,692,150)
    road(s,'tile'); robed(s,250,846,335,1,'out',tone=.28)
    gear(s,470,650,112,40,.35,.12,4); gear(s,560,742,52,18,.6,.2,4); gear(s,405,756,38,14,.75,.24,3); s.poly([(420,846),(528,846),(510,778),(440,778)],.6,s.x,6,4)
    s.ln([(470,650),(540,588)],6); circ(s,540,588,9,1.,2); circ(s,470,560,10,.0,4); s.out('walk-4',(s.w*4//5,))
def zero():
    s=tile(4); stupa(s,470,G,185); torana(s,190,G,250); palm(s,118,G,215,4); palm(s,606,G,215,-4)
    cx,cy=360,175
    for k in range(36): a=k*math.pi/18; L=150 if k%2 else 180; s.poly([(cx+108*math.cos(a-.045),cy+108*math.sin(a-.045)),(cx+L*math.cos(a),cy+L*math.sin(a)),(cx+108*math.cos(a+.045),cy+108*math.sin(a+.045))],0.,line=2)
    s.put(((s.x-cx)/88)**2+((s.y-cy)/104)**2<1.0,0.); ell(s,cx,cy,78,94,.92,5,np.hypot(s.x-cx,s.y-cy),6); s.put(((s.x-cx)/44)**2+((s.y-cy)/60)**2<1,0.); ImageDraw.Draw(s.edge).ellipse([cx-44,cy-60,cx+44,cy+60],outline=255,width=5)
    road(s,'slab'); robed(s,330,846,325,1,'out',True,True,.2)
    s.poly([(462,846),(640,846),(640,700),(462,700)],.0,None,6,6)
    try: word(s,551,745,'१ २ ३','44'and 44,'Nirmala.ttc');
    except Exception as e: print('font',e); word(s,551,745,'1 2 3',44)
    ImageDraw.Draw(s.edge).ellipse([526,778,576,832],outline=255,width=9); s.out('walk-5',(s.w*4//5,))
def press():
    s=tile(5)
    for x,w,h in((14,100,170),(118,86,230),(516,90,200),(606,98,250)):
        rect(s,x,G-h,x+w,G,.12,s.y,8,4); s.poly([(x-10,G-h),(x+w+10,G-h),(x+w/2,G-h-w*.95)],.8,s.x*.6+s.y,6,4)
        for i in range(2):
            for j in range(int(h/70)): rect(s,x+18+i*(w-52),G-h+22+j*62,x+34+i*(w-52),G-h+52+j*62,.9,None,5,3)
        for q in(.33,.66): s.ln([(x,G-h*q),(x+w,G-h*q)],4)
    road(s,'brick')
    for x0,x1,t in((250,286,.75),(470,506,.75)): rect(s,x0,380,x1,842,np.clip(t+.2*np.sin(s.y/40),.3,.95),s.x+3*np.sin(s.y/30),6,5)
    rect(s,226,350,530,402,.5,s.y+3*np.sin(s.x/40),6,5); rect(s,236,560,520,590,.6,s.y,6,4)
    rect(s,362,402,394,560,.05,None,6,4); [s.ln([(362,410+i*15),(394,418+i*15)],5) for i in range(10)]; rect(s,330,590,426,626,.9,s.y,5,4); s.ln([(378,575),(150,604)],11); circ(s,150,604,10,.2,4)
    rect(s,214,668,544,700,.35,s.y,6,5); rect(s,300,632,456,668,0.,None,6,4); [s.ln([(312,642+i*8),(444,642+i*8)],3) for i in range(3)]; rect(s,286,700,310,842,.8,s.x,6,3); rect(s,446,700,470,842,.8,s.x,6,3)
    suit(s,96,846,330,1,'out','part',.5)
    # printed sheets, taken by the wind
    for x,y,w,a in((560,330,74,-.25),(640,220,66,.35),(470,250,58,.1),(668,372,50,-.5),(560,130,50,.6)):
        c,q=math.cos(a),math.sin(a); T=lambda u,v:(x+u*w*c-v*w*q+6*math.sin(v*3),y+u*w*q+v*w*c); p=[T(-.5,-.65),T(0,-.72),T(.5,-.62),T(.5,.62),T(0,.7),T(-.5,.6)]; halo(s,s.mask(lambda d:d.polygon(p,fill=255)),9); s.poly(p,.0,None,6,4); [s.ln([T(-.36,-.42+i*.17),T(.36 if i%3 else .1,-.42+i*.17)],3) for i in range(6)]
    s.out('walk-6',(s.w*4//5,))
def steam():
    s=tile(6); s.poly([(-5,G),(120,610),(260,664),(420,590),(600,660),(670,650),(725,G)],.55,s.y+.5*s.x,6,4)
    for x in(60,664): s.poly([(x-6,G+60),(x+6,G+60),(x+4,360),(x-4,360)],.85,s.x,5,3); [s.ln([(x-40,y),(x+40,y)],7) for y in(388,418)]
    for y in(382,412): s.ln(cr([(0,y),(360,y+52),(720,y)],10,False),3)
    road(s,'rail'); x,b,k=150,812,1
    for i,(cx,cy,r) in enumerate(((566,392,34),(520,330,50),(440,280,64),(330,236,78),(212,192,74),(118,150,50))): ell(s,cx,cy,r*1.25,r,np.clip(.03+.5*(s.y-cy+r*.2)/r,.03,.6),4,np.hypot(s.x-cx,s.y-cy+r),8)
    rect(s,150,500,290,740,.75,s.y,6,5); rect(s,134,482,306,504,.9,s.y,5,4); rect(s,172,530,268,614,.0,None,6,4); suit(s,220,690,170,1,'down','side',.8); rect(s,150,614,290,740,.75,s.y,6,5)
    s.poly([(290,560),(600,560),(600,700),(290,700)],np.clip(.95-1.5*np.abs((s.y-600)/140),.1,.95),s.y,6,5); [s.ln([(q,560),(q,700)],6) for q in(360,440,520)]
    circ(s,604,630,70,.35,5,np.hypot(s.x-604,s.y-630),6); circ(s,604,630,28,.05,4)
    s.poly([(552,560),(592,560),(600,440),(544,440)],.9,s.x,5,4); rect(s,534,426,610,446,.4,s.y,5,4); ell(s,420,556,30,26,.3,4); rect(s,120,700,650,736,.95,s.y,5,4); s.poly([(640,736),(690,796),(620,796)],.6,s.x,5,4)
    for x,r in((210,58),(340,58),(470,42),(570,42)): wheel(s,x,796-r+18,r,10 if r>50 else 8)
    s.ln([(210,772),(340,772),(500,742)],9); s.out('walk-7',(s.w*4//5,))
def eniac():
    s=tile(7); rect(s,30,250,690,G+20,.88,s.y,6,6); rect(s,14,226,706,254,.3,s.y,6,4)
    for i in range(6):
        x=48+i*106; rect(s,x,272,x+94,G+6,.12,s.y,8,4)
        for r in range(4):
            for c in range(4):
                q=(i*7+r*3+c*5)%5; circ(s,x+17+c*20,298+r*22,7,1. if q<2 else 0.,3)
        for r in range(2):
            for c in range(2): cx,cy=x+27+c*42,410+r*44; circ(s,cx,cy,16,.3,4); a=(i+r*2+c)*1.3; s.ln([(cx,cy),(cx+13*math.cos(a),cy+13*math.sin(a))],4)
        rect(s,x+8,490,x+86,650,.7,s.x,7,3)
        for r in range(6):
            for c in range(4): circ(s,x+20+c*18,508+r*25,5,0.,3)
    for a,b_ in(((90,533),(330,583)),((200,508),(470,608)),((420,533),(610,558)),((108,608),(268,633)),((520,583),(650,508)),((310,533),(560,633))): s.ln(cr([a,((a[0]+b_[0])/2,max(a[1],b_[1])+90),b_],12,False),7)
    road(s,'floor'); lady(s,250,846,330,1,'up',.75); lady(s,560,846,325,-1,'out',.5); s.out('walk-8',(s.w*4//5,))
def fab():
    s=tile(8); s.put(s.y<G,np.where((((s.g-X0[8])%120)<5)|((s.y%120)<5),.9,.07).astype(np.float32),s.y,6)
    for i in range(3): rect(s,40+i*230,20,220+i*230,56,0.,None,6,5); s.poly([(40+i*230,56),(220+i*230,56),(250+i*230,300),(10+i*230,300)],.0,None,6,0) if 0 else None
    rect(s,392,250,696,G+44,.2,s.y,8,6); rect(s,392,250,696,300,.85,s.y,6,4); rect(s,430,330,682,560,.92,s.y,5,5)
    for q in(0,700): rect(s,q,-5,q+20,G+44,.8,s.x,6,4)
    # light through mirrors, down to a wafer
    for p in([(470,350),(640,420),(490,480),(560,545)],): s.put(s.mask(lambda d:d.line(p,fill=255,width=26)),0.); s.ln([(a-9,b_) for a,b_ in p],3); s.ln([(a+9,b_) for a,b_ in p],3)
    for x,y,a in((648,420,1),(482,482,-1)): s.poly([(x,y-34),(x+a*14,y-34),(x+a*14,y+34),(x,y+34)],.0,None,6,4)
    ell(s,560,548,78,13,.0,4); [circ(s,440+i*34,600,10,1. if i%3 else 0.,4) for i in range(8)]; rect(s,430,630,682,730,.5,s.x,7,4); [s.ln([(446,650+i*18),(666,650+i*18)],5) for i in range(4)]
    road(s,'trace'); bunny(s,150,848,350,1); wafer(s,292,520,104)
    k=3.5; shp(s,150,848,k,1,[(8,79),(20,74),(30,82),(33,79),(22,65),(9,66)],.08,s.y,8,4,True,7); shp(s,150,848,k,1,[(6,66),(18,58),(29,68),(32,65),(19,50),(6,54)],.08,s.y,8,4,True,7); s.out('walk-9',(s.w*4//5,))
def future():
    s=tile(9); cx,cy=560,250; d=np.hypot(s.x-cx,s.y-cy); s.put((s.y<G)&(d<330),np.clip(.04+.5*d/330,0,.6).astype(np.float32),d,8); chipsun(s,cx,cy,78)
    # a city that is a circuit: towers of stacked dies on legs of pins
    T=[(70,120,330),(190,90,430),(285,110,270),(400,80,190),(700,84,210),(790,110,330),(905,96,250)]
    for x,w,h in T:
        y=G-h; rect(s,x,y,x+w,G,.75,s.y,6,5); n=int(h/42)
        for i in range(n):
            yy=y+10+i*42; rect(s,x-7,yy,x+w+7,yy+20,.1 if i%2 else .3,s.y,7,4); [rect(s,x+10+j*17,yy+26,x+18+j*17,yy+36,0.,None,5,0) for j in range(int((w-14)/17)) if (i*3+j*5+x)%4]
        s.ln([(x+w/2,y),(x+w/2,y-46)],5); circ(s,x+w/2,y-52,8,.0,4)
    for a,b_,y in((130,235,G-250),(340,440,G-150),(742,845,G-160),(845,950,G-215)): s.ln([(a,y),(b_,y)],11); s.ln([(a,y+14),(b_,y+14)],4)
    for x in range(15,1080,54):
        h=20+(x*7)%26; s.ln([(x,G+62),(x,G+h),(x+(16 if x%4 else -16),G+h-14)],4); circ(s,x+(16 if x%4 else -16),G+h-16,6,0. if x%3 else 1.,3)
    # the last arch, shaped like the first cave, and the same hand
    edge=cr([(960,-20),(985,120),(940,270),(968,430),(925,560),(945,680),(930,G+64)],10,False); s.poly(edge+[(1100,G+64),(1100,-20)],np.where((((s.x*.5+s.y*.866)%70)<5)|(((s.x*.5-s.y*.866)%70)<5)|((s.x%70)<5),.95,.14).astype(np.float32),s.y,8,6)
    road(s,'trace')
    x,y=826,560; s.poly([(x-14,y+286),(x+14,y+286),(x+14,y+60),(x-14,y+60)],.8,s.x,5,4); rect(s,x-66,y-96,x+66,y+76,.0,None,6,7); hands(s,x,y+12,36,-1,.1)
    suit(s,668,846,315,1,'up','part',.72); suit(s,300,846,250,1,'out','side',.4); primal(s,170,846,250,1,'down',.55); echo(s,320,330,190) if 0 else None
    s.out('walk-10',(s.w*4//5,))


PICTURES=[senate,dart,chess,cards,go,chat,weights,cave,cart,scribe,greek,zero,press,steam,eniac,fab,future]
if __name__=='__main__':
    for draw in PICTURES:
        if len(sys.argv)<2 or draw.__name__ in sys.argv[1:]: draw()
