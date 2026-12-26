"""Draws the sample panel designs. Each is one connected sheet: black = metal, white = cut away. 1000 units = the pattern area."""
import math, json
import numpy as np
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon
from shapely.ops import unary_union, nearest_points
from shapely import affinity as A
pi=math.pi; T=2*pi
def ln(p,w,cap=1): return LineString(p).buffer(w/2,cap_style=cap,quad_segs=8)
def bez(a,b,c,d,n=40):
    t=np.linspace(0,1,n)[:,None]; a,b,c,d=map(np.array,(a,b,c,d)); return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
def leaf(x,y,ang,l,fat=.36,vein=True):
    up=bez((0,0),(l*.25,-l*fat),(l*.7,-l*fat*.8),(l,0)); dn=bez((l,0),(l*.7,l*fat*.8),(l*.25,l*fat),(0,0)); g=Polygon(np.vstack([up,dn])).buffer(0)
    if vein and l>75: g=g.difference(leaf(l*.24,0,0,l*.52,fat*.42,False))
    return A.translate(A.rotate(g,ang,origin=(0,0),use_radians=True),x,y)
def flower(x,y,r,n=8,rot=0):
    o=[]
    for k in range(n):
        p=leaf(0,0,0,r,min(.62,2.6/n),False); q=leaf(r*.42,0,0,r*.4,min(.4,1.6/n),False)
        o.append(A.translate(A.rotate(p.difference(q),rot+k*T/n,origin=(0,0),use_radians=True),x,y))
    return unary_union(o+[Point(x,y).buffer(r*.34)]).difference(Point(x,y).buffer(r*.15))
def stem(P,w0,w1,leaves=0,l0=70,l1=40,spread=.85,start=.12,end=.95,sides=(1,-1)):
    P=np.asarray(P);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];L=d[-1];o=[]
    for i in range(len(P)-1): w=w0+(w1-w0)*d[i]/L;o.append(ln([P[i],P[i+1]],w))
    for i in range(leaves):
        t=start+(end-start)*i/max(1,leaves-1);s=t*L;x,y=np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1]);x2,y2=np.interp(min(L,s+3),d,P[:,0]),np.interp(min(L,s+3),d,P[:,1]);x1,y1=np.interp(max(0,s-3),d,P[:,0]),np.interp(max(0,s-3),d,P[:,1])
        o.append(leaf(x,y,math.atan2(y2-y1,x2-x1)+sides[i%len(sides)]*spread,l0+(l1-l0)*t))
    return unary_union(o)
def spiral(cx,cy,r0,r1,a0,turns,n=120):
    t=np.linspace(0,1,n);a=a0+turns*T*t;r=r0+(r1-r0)*t**.8;return np.c_[cx+r*np.cos(a),cy+r*np.sin(a)]
def d4(g,c=500):
    o=[g,A.scale(g,-1,1,origin=(c,c))];o+=[A.rotate(x,90,origin=(c,c)) for x in o];o+=[A.rotate(x,180,origin=(c,c)) for x in o];return unary_union(o)
def pic(poly,ang,w):
    """Classic star-pattern construction: rays from each edge midpoint meet inside the tile."""
    n=len(poly);o=[];c=np.mean(poly,0);R=[]
    for i in range(n):
        a,b=poly[i],poly[(i+1)%n];m=(a+b)/2;e=(b-a)/np.hypot(*(b-a));k=np.array([-e[1],e[0]]);k=k if k@(c-m)>0 else -k;R.append((m,e*math.cos(ang)+k*math.sin(ang),-e*math.cos(ang)+k*math.sin(ang)))
    for i in range(n):
        m,f,_=R[i];q,_,g=R[(i+1)%n];M=np.c_[f,-g];t=np.linalg.solve(M,q-m);x=m+f*t[0];o+=[ln([m,x,q],w)]
    return o
def ngon(x,y,r,n,rot): return np.array([(x+r*math.cos(rot+k*T/n),y+r*math.sin(rot+k*T/n)) for k in range(n)])

def medallion():
    g=[flower(500,500,146,12)]
    for r,w in((138,12),(352,14),(376,9)): g.append(Point(500,500).buffer(r,quad_segs=48).exterior.buffer(w/2))
    for k in range(12):
        a=k*T/12;R=lambda q:A.rotate(q,a,origin=(500,500),use_radians=True)
        g.append(R(leaf(638,500,0,205,.30)));g.append(R(unary_union([stem(bez((640,500),(690,560),(760,575),(825,590)),10,8,0),leaf(742,565,1.0,58,.4,False),leaf(742,565,-.1,62,.4,False)])))
        g.append(R(unary_union([stem(bez((640,500),(690,440),(760,425),(825,410)),10,8,0),leaf(742,435,-1.0,58,.4,False),leaf(742,435,.1,62,.4,False)])))
        g.append(R(Point(864,500).buffer(24)))
    for k in range(24): g.append(A.rotate(leaf(870,500,0,66,.5,False),(k+.5)*T/24,origin=(500,500),use_radians=True))
    c=[flower(108,108,100,8,pi/8),stem(bez((108,108),(200,60),(330,150),(500,62)),13,9,7,72,44),flower(500,46,44,8)]
    g.append(d4(unary_union(c)));return unary_union(g)
def girih(w=15):
    e=92;ap12=e/2/math.tan(pi/12);ap6=e*math.sqrt(3)/2;d=2*ap12+e;o=[];ang=math.radians(66)   # 4.6.12 tiling
    r12=e/2/math.sin(pi/12);b1=np.array([d,0]);b2=np.array([d/2,d*math.sqrt(3)/2]);c=np.array([500,500.])
    for i in range(-4,5):
        for j in range(-4,5):
            p=c+i*b1+j*b2
            if max(abs(p-500))>1000: continue
            o+=pic(ngon(*p,r12,12,pi/12),ang,w);o.append(Point(*p).buffer(e*.62).exterior.buffer(w*.42));o.append(flower(*p,e*.6,6));o+=[ln([p+57*np.array([math.cos(q),math.sin(q)]),p+113*np.array([math.cos(q),math.sin(q)])],w*.8) for q in [pi/12+k*pi/3 for k in range(6)]]
            for k in range(3):
                a=k*pi/3;m=p+d/2*np.array([math.cos(a),math.sin(a)]);o+=pic(ngon(*m,e/math.sqrt(2),4,a+pi/4),ang,w)
            for q in((b1+b2)/3,(2*b2-b1)/3): o+=pic(ngon(*(p+q),e,6,0),ang,w)
    return unary_union(o)
def garden():
    q=[flower(500,500,126,8,pi/8),Point(500,500).buffer(118,quad_segs=48).exterior.buffer(7)]
    s=spiral(650,168,52,112,2.0-1.15*T,1.15)[::-1]                              # curl, travelling inwards to a flower
    q+=[stem(s,15,10,10,56,40,.95,.02,.62,(1,)),flower(650,168,58,8)]
    q.append(stem(bez((583,417),(640,360),(560,330),tuple(s[0])),16,15,0))
    q.append(stem(bez((500,382),(500,300),(500,150),(500,0)),13,10,7,56,44,.8,.1,.9))
    q.append(stem(bez((583,417),(690,310),(780,220),(840,160)),16,13,0));q.append(flower(888,112,84,8,0))
    q.append(stem(bez((800,200),(800,120),(790,60),(740,0)),11,9,4,50,42,.8,.3,.9))
    return d4(unary_union(q))
# Diamond faces: triangle, base 44 in, sloped height 39.7 in, 25 units = 1 inch
S=44*25;H=S*math.hypot(.5,.75);yb=500+H/2;TRI=Polygon([(500-S/2,yb),(500+S/2,yb),(500,yb-H)]);INN=TRI.buffer(-50,join_style=2)
def fan():
    cx,cy=500,yb-50;g=[]
    for i,(r,n) in enumerate([(120,1),(245,7),(375,11),(505,15),(640,19),(790,23),(900,27)]):
        g.append(Point(cx,cy).buffer(r,quad_segs=64).exterior.buffer(6.5))
        if n==1:
            for k in range(7): g.append(leaf(cx,cy,-pi*(k+.5)/7,112,.3))
            continue
        r0=[120,245,375,505,640,790][i-1]
        for k in range(n):
            a=-pi*(k+.5)/n;L=r-r0;w=math.tan(pi/n/2)*(r0+L*.5)/L;R=lambda q:A.rotate(A.translate(q,cx,cy),a,origin=(cx,cy),use_radians=True)
            p=leaf(r0,0,0,L,min(1.0,w*1.5),False);g.append(R(p.difference(p.buffer(-11))));g.append(R(leaf(r0,0,0,L*.62,w*.62,False)))
    return unary_union(g)
def tree():
    B=yb-50;top=yb-H+190;g=[stem([(500,B),(500,top)],30,12,0)]
    for s in(1,-1):
        h=[]
        def curl(y,ex,ey,r,a1,turns,n,f):
            sp=spiral(ex,ey,r*.5,r,a1-turns*T,turns)[::-1];v=sp[0]-sp[1];v=v/np.hypot(*v);p=bez((500,y),(500+(ex-500)*.4,y-10),tuple(sp[0]+v*70),tuple(sp[0]));h.append(stem(np.vstack([p,sp[1:]]),17,9,n,52,36,.95,.1,.72,(1,)));h.append(flower(ex,ey,r*.54,8))
        curl(B-70,745,B-150,104,1.9,1.1,13,0);curl(B-335,652,B-398,74,1.9,1.1,10,0);curl(B-545,583,B-590,44,1.9,1.05,6,0)
        h.append(stem(bez((500,B-10),(640,B-14),(800,B-14),(965,B-8)),14,10,11,46,38,.95,.1,.95,(-1,)));h.append(stem(bez((500,B-235),(570,B-330),(700,B-255),(800,B-315)),12,8,7,46,36,.85));h.append(leaf(505,B-150,-.75,95));h.append(leaf(505,B-440,-.8,80))
        g.append(A.scale(unary_union(h),s,1,origin=(500,0)))
    g.append(flower(500,top,50,8));return unary_union(g)

def finish(g,outer,inner):
    g=unary_union([g.intersection(outer),outer.difference(inner)]).buffer(1.5).buffer(-1.5)
    g=unary_union([Polygon(p.exterior,[h for h in p.interiors if Polygon(h).buffer(-3).area>25]) for p in (g.geoms if hasattr(g,'geoms') else [g])]);bridges=0
    while hasattr(g,'geoms'):
        P=sorted(g.geoms,key=lambda p:-p.area);rest=P[1:]
        if rest[0].area<350: g=P[0];break
        main=P[0];q=min(rest,key=lambda p:p.distance(main));a,b=nearest_points(q,main);v=np.array([b.x-a.x,b.y-a.y]);v=v/max(1e-6,np.hypot(*v))*8;keep=[p for p in rest if p.area>=350]
        g=unary_union([main,*keep,ln([(a.x-v[0],a.y-v[1]),(b.x+v[0],b.y+v[1])],14)]);bridges+=1
    return g.simplify(.35),bridges
SQ=box(0,0,1000,1000);SQi=box(12,12,988,988)
D=[('cube-1-garden-medallion','Garden medallion','cube',medallion,SQ,SQi),('cube-2-twelve-point-star','Twelve-point star','cube',girih,SQ,SQi),('cube-3-spiral-garden','Spiral garden','cube',garden,SQ,SQi),('diamond-1-rising-fan','Rising fan','octa',fan,TRI,INN),('diamond-2-flowering-tree','Flowering tree','octa',tree,TRI,INN)]
if __name__=='__main__':
    js={}
    for f,n,form,fn,o,i in D:
        g,b=finish(fn(),o,i);rs=[g.exterior,*g.interiors];d=''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in list(r.coords)[:-1])+'Z' for r in rs)
        thin=next((w for w in np.arange(3,40,1.) if g.buffer(-w/2).area<g.area*.0 or len(getattr(g.buffer(-w/2),'geoms',[0]))>len(g.interiors)*.15+3),40);upi=1000/56 if form=='cube' else 25
        print(f,'one piece',g.geom_type,'holes',len(g.interiors),'open %.2f'%(1-g.area/o.area),'bridges',b,'starts parting at %.2f in'%(thin/upi),'KB',len(d)//1024)
        size=56 if form=='cube' else 40
        vb='0 0 1000 1000' if form=='cube' else '-50 3.7 1100 992.6'; wh=('60in','60in') if form=='cube' else ('44in','39.7in')
        if form!='cube': vb=f'{500-S/2:.1f} {yb-H:.1f} {S:.1f} {H:.1f}'
        B=2*1000/56; sheet=d if form!='cube' else f'M{-B:.1f} {-B:.1f}H{1000+B:.1f}V{1000+B:.1f}H{-B:.1f}Z'+d[d.index('Z')+1:]   # the file is the full face, border included
        if form=='cube': vb=f'{-B:.1f} {-B:.1f} {1000+2*B:.1f} {1000+2*B:.1f}'
        open(f+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{wh[0]}" height="{wh[1]}" viewBox="{vb}"><title>{n}</title><path fill="#000" fill-rule="evenodd" d="{sheet}"/></svg>')
        js[f.split('-')[0][0]+f.split('-')[1]]={'name':n,'form':form,'d':d}
    open('../panels.js','w').write('// Sample panel designs, made by panels/make_panels.py. Black = metal; 1000 units across the pattern area.\nconst PANELS = '+json.dumps(js,indent=1)+';\n')
