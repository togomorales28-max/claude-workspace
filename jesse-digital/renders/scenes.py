import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
which=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else .4
out=sys.argv[3] if len(sys.argv)>3 else 'prev'; os.makedirs(out,exist_ok=True)
SP=24 if Q<.7 else 44
def R(w,h,**k): return reset(int(w*Q),int(h*Q),SP,**k)
def save(n): render(os.path.abspath(f'{out}/{n}.png'))

def nogales():
    R(2400,1250,transparent=True,world=(.72,.82,1),ws=.5); bpy.context.scene.view_settings.view_transform='Standard'; bpy.context.scene.view_settings.look='None'
    random.seed(11)
    def h(x,y):
        g=lambda cx,cy,s,a,e=1:a*math.exp(-(((x-cx)/s)**2+((y-cy)/(s*e))**2))
        z=g(-9,8,6.5,6.2)+g(9.5,9,7.5,7.6)+g(1,17,9,5.5)+g(-19,12,7,5)+g(21,13,6,5.4)
        return z+.35*noise.noise(Vector((x*.25,y*.25,3)))
    clay=mat('#DEDAD2',.95); N=150; X=34; v=[];f=[]
    for j in range(N+1):
        for i in range(N+1):
            x=-X+2*X*i/N; y=-8+34*j/N; v.append((x,y,h(x,y)))
    for j in range(N):
        for i in range(N): a=j*(N+1)+i; f.append((a,a+1,a+N+2,a+N+1))
    add(mesh(v,f),'t',clay)
    tones=[mat(c,.9) for c in('#EFECE6','#E6E2DA','#F4F2EE','#DCD7CD')]; dark=mat('#4b4842',.8); tin=mat('#1b1b1c',.45); blue=mat((.018,.075,1.0),.55); tree=mat('#b9b6a6',1)
    warm=bpy.data.materials.new('e')
    try: warm.use_nodes=True
    except: pass
    wp=warm.node_tree.nodes['Principled BSDF']; wp.inputs['Emission Color'].default_value=(1,.62,.25,1); wp.inputs['Emission Strength'].default_value=2.2
    def house(x,y,w,d,hh,rz,m,win,big=False):
        z=min(h(x+dx,y+dy) for dx in(-w/2,w/2) for dy in(-d/2,d/2)); top=max(h(x,y),z)+hh; H=top-z+.3
        o=box((w,d,H),m,(x,y,z-.3+H/2),(0,0,rz),.012,1)
        c,s=math.cos(rz),math.sin(rz); L=lambda lx,ly:(x+c*lx-s*ly,y+s*lx+c*ly)
        t=.05
        for lx,ly,sx,sy in((0,-d/2+t/2,w,t),(0,d/2-t/2,w,t),(-w/2+t/2,0,t,d),(w/2-t/2,0,t,d)): # pretil
            px,py=L(lx,ly); box((sx,sy,.1),m,(px,py,top+.05),(0,0,rz),0)
        k=random.choice((1,2,2)) if w>.75 else 1
        for i in range(k): # ventanas
            lx=(i-(k-1)/2)*w*.46; px,py=L(lx,-d/2-.002); box((.17,.03,.2),win,(px,py,top-hh*.42),(0,0,rz),0)
        if hh>1.05: px,py=L(-w*.22,-d/2-.002); box((.17,.03,.3),dark,(px,py,top-hh*.84),(0,0,rz),0)
        px,py=L(w/2+.002,0); box((.03,.16,.18),win,(px,py,top-hh*.42),(0,0,rz),0)
        if random.random()<.55 or big: # tinaco
            px,py=L(w*.22,d*.18); 
            box((.2,.2,.1),m,(px,py,top+.09),(0,0,rz),0); lathe(rnd([(.001,.0),(.1,0),(.1,.19),(.055,.25),(.045,.28),(.001,.28)],.02,3),tin,(px,py,top+.14),20)
        if random.random()<.3 and w>.8: px,py=L(-w*.2,d*.1); box((w*.45,d*.6,.5),m,(px,py,top+.25),(0,0,rz),.01,1)
        return top
    pts=[]; B=(2.15,2.2)
    pts.append((*B,1.25)); 
    tries=0
    while len(pts)<430 and tries<30000:
        tries+=1; x=random.uniform(-27,27); y=random.uniform(-2.5,19); z=h(x,y)
        if z<.45 and random.random()<.7: continue
        sx=(h(x+.1,y)-h(x-.1,y))/.2; sy=(h(x,y+.1)-h(x,y-.1))/.2
        if sy<-.15 or math.hypot(sx,sy)>1.5: continue
        if abs(x-B[0])<1.3 and y<B[1]+.1: continue
        w=random.uniform(.65,1.25)
        if any((x-a)**2+(y-b)**2<((w+c)*.60)**2 for a,b,c in pts): continue
        pts.append((x,y,w))
    for i,(x,y,w) in enumerate(pts):
        sx=(h(x+.1,y)-h(x-.1,y))/.2; rz=max(-.5,min(.5,-sx*.35))+random.uniform(-.12,.12)
        if i==0: house(x,y,1.25,1.05,1.2,.16,blue,warm,True); continue
        house(x,y,w,random.uniform(.6,1),random.choice((.62,.7,.8,1.15)),rz,random.choice(tones),dark)
    n=0
    while n<130: # arboles
        x=random.uniform(-27,27);y=random.uniform(-3,18)
        if any((x-a)**2+(y-b)**2<(c*.62)**2 for a,b,c in pts) or (abs(x-B[0])<1 and y<B[1]): continue
        r=random.uniform(.12,.3); ball(r,tree,(x,y,h(x,y)+r*1.1),(1,1,1.25),n=7); n+=1
    sun((.78,.42,-.44),3.1,.7,(1,.84,.66)); cam((0,-19,6.2),(0,6,3.9),35)
    if out=='casa':
        r=bpy.context.scene.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x=.545,.655; r.border_min_y,r.border_max_y=.24,.46; r.resolution_percentage=450; bpy.context.scene.cycles.samples=32
    save('nogales')

def cactus(kind):
    w,hh=(1800,1200) if kind=='a' else (1100,1400)
    R(w,hh,world=(.75,.85,1),ws=.5); wall=mat('#E9B08E',.95,bump=.25,bscale=6)
    box((30,.2,14),wall,(0,2.6,6),bev=0); box((30,14,.2),mat('#DC9A76',.95,bump=.2,bscale=5),(0,-3,-.1),bev=0)
    box((4.2,1.7,.55),mat('#EDBd9c',.95,bump=.2,bscale=7),(1.3,1.2,.275),bev=.03)
    def pot(x,y,z,s,c='#B5522F'):
        m=mat(c,.85,bump=.15,bscale=30)
        lathe(rnd([(.001,0),(.34,0),(.47,.62),(.54,.62),(.56,.84),(.49,.84),(.46,.66),(.001,.66)],.025),m,(x,y,z),scale=(s,s,s)); lathe([(.001,.72),(.49,.72)],mat('#3a2a20',1,bump=1,bscale=60),(x,y,z),scale=(s,s,s)); return z+.72*s
    G=[mat(c,.65,bump=.12,bscale=25,sss=.08) for c in('#3F6B45','#5C8452','#2F5A48','#7A9A62')]; sp=mat('#F2E3C0',.6)
    def col(x,y,z,H,r,m,rib=11,rot=(0,0,0)):
        P=[(r*.86,0),(r,.2*H)]+[(r,H*t) for t in(.35,.5,.65)]+[(max(.001,r*math.cos(a)),H-r+r*1.1*math.sin(a)) for a in[math.pi/2*i/9 for i in range(10)]]
        lathe(P,m,(x,y,z-.06),rib*8,rot,rib=rib,ramp=.32)
        from mathutils import Euler
        E=Euler(rot).to_matrix()
        for i in range(rib):
            a=2*math.pi*i/rib
            for k in range(int(H/.14)):
                zz=.12+k*.14
                if zz>H-r*.7: break
                p=E@Vector((r*1.13*math.cos(a),r*1.13*math.sin(a),zz))+Vector((x,y,z-.06)); ball(.014,sp,p,n=4)
    def ballc(x,y,z,r,m):
        n=18; lathe([(max(.001,r*math.sin(math.pi*i/26)),r*.9-r*.95*math.cos(math.pi*i/26)) for i in range(27)],m,(x,y,z-.1),n*8,rib=n,ramp=.22)
        for i in range(n):
            a=2*math.pi*i/n
            for k in range(5,20): t=math.pi*k/22; ball(.016,sp,(x+r*1.09*math.sin(t)*math.cos(a),y+r*1.09*math.sin(t)*math.sin(a),z-.1+r*.9-r*.98*math.cos(t)),n=4)
        ball(.07,mat('#E8447A',.5),(x+.03,y-.04,z+r*1.78),(1,1,.8)); ball(.05,mat('#F3A03B',.5),(x-.1,y-.05,z+r*1.74))
    def nopal(x,y,z,m):
        def pad(p,s,ry): ball(s,m,p,(.72,.16,1),(0,ry,.15),n=28)
        pad((x,y,z+.42),.48,0); pad((x-.38,y+.02,z+1.02),.38,-.55); pad((x+.33,y,z+1.12),.42,.4); pad((x-.16,y+.02,z+1.55),.3,.15); pad((x+.66,y,z+1.66),.27,.55)
        for p in((x+.2,y,z+1.58),(x+.38,y,z+1.6),(x-.66,y,z+1.36),(x-.15,y,z+1.87)): ball(.065,mat('#D6336C',.5),p,(1,1,1.3))
    z=pot(-1.9,-.2,0,1.25); col(-1.9,-.2,z,2.7,.34,G[0]); col(-1.62,-.25,z,1.35,.2,G[0],9,(0,.1,0))
    z=pot(-.35,-.9,0,.95,'#E7D9C6'); ballc(-.35,-.9,z,.43,G[1])
    z=pot(1.0,1.1,.55,1.0,'#8E3B22'); nopal(1.0,1.1,z,G[3])
    z=pot(2.35,1.1,.55,.8,'#E7D9C6'); col(2.35,1.1,z,1.5,.24,G[2],9)
    z=pot(1.75,-.75,0,.7); ballc(1.75,-.75,z,.32,G[2])
    z=pot(2.9,-.35,0,.85,'#8E3B22'); col(2.9,-.35,z,.95,.27,G[1],10); 
    sun((.62,.62,-.62),5,.5); 
    if kind=='a': cam((.4,-10.5,2.5),(.35,0,1.95),48)
    else: cam((-.9,-9.5,2.2),(-.75,0,2.15),55)
    save('vivero-'+kind)

def rojo():
    R(1800,1200,world=(.8,.88,1),ws=.35); box((20,.2,12),mat('#E4D3BD',.97,bump=.5,bscale=3),(0,1.25,3),bev=0); box((20,10,.2),mat('#9d8b78',.95,bump=.4,bscale=4),(0,-3,-.1),bev=0)
    I=mat('#141313',.42,.75,bump=.35,bscale=22)
    def spiral(cx,cz,r0,turn,dirx,dirz,a0=0,y=0,r=.034):
        P=[]
        for i in range(90):
            t=i/89; a=a0+turn*2*math.pi*t; q=r0*(1-t)**.85+.05; P.append((cx+dirx*q*math.cos(a),y,cz+dirz*q*math.sin(a)))
        tube(P,r,I); e=P[-1]; ball(.06,I,e,(1,.8,1),n=10)
    W=3.6;H=4.3
    for x in(-W/2,-.06,.06,W/2): tube([(x,0,.12),(x,0,H-(0 if abs(x)>1 else -.62))],.055,I,square=True)
    for z in(.35,1.15,3.05): 
        for s in(-1,1): tube([(s*.06,0,z),(s*W/2,0,z)],.045,I,square=True)
    arc=[(W/2*math.cos(a)*-1,0,H+.62*math.sin(a)) for a in[math.pi*i/60 for i in range(61)]]; tube(arc,.05,I,square=True)
    for s in(-1,1):
        for i in range(1,8):
            x=s*(.06+i*(W/2-.06)/8); top=H+.62*math.sqrt(max(0,1-(x/(W/2))**2)); tube([(x,0,.35),(x,0,top)],.024,I,square=True)
            if i%2==0: # cesto
                for k in range(4): tube([(x+.075*math.sin(math.pi*t/16)*math.cos(k*math.pi/2+t*.35),.075*math.sin(math.pi*t/16)*math.sin(k*math.pi/2+t*.35),3.5+.42*t/16) for t in range(17)],.012,I)
            ball(.05,I,(x,0,3.05),(1,1,.8),n=8)
        cx=s*W/4
        spiral(cx-.33,2.42,.3,1.6,1,1,0,-.05); spiral(cx+.33,2.42,.3,1.6,-1,1,0,-.05); spiral(cx-.33,1.8,.3,1.6,1,-1,0,-.05); spiral(cx+.33,1.8,.3,1.6,-1,-1,0,-.05)
        box((.13,.13,.1),I,(cx-.02,-.05,2.11),bev=.01)
    red=mat('#B3241F',.5,.1); 
    tube([(.16,-.12,1.95),(.16,-.3,1.95),(.16,-.3,1.5),(.16,-.12,1.5)],.028,I); box((.2,.06,.75),I,(.16,-.06,1.72),bev=.01)
    sun((-.62,.72,-.55),5.5,.35); cam((-2.2,-8.6,2.1),(-.35,0,2.55),44); save('rojo')
    
def victoria():
    R(1400,1500,world=(1,.9,.9),ws=.35); wine='#6d1a2d'
    box((20,.2,14),mat('#E9B9B4',.95),(0,3,6),bev=0); box((20,14,.2),mat('#E3ABA6',.9),(0,-3,-.1),bev=0)
    st=mat('#F1DCD4',.7,bump=.08,bscale=14)
    lathe(rnd([(.001,0),(1.35,0),(1.35,.6),(.001,.6)],.03),st,(-.1,.4,0),128); lathe(rnd([(.001,0),(.62,0),(.62,1.35),(.001,1.35)],.03),mat(wine,.55),(1.5,1.1,0),96)
    ch=mat('#eeeeee',.06,1); gold=mat('#E8B27A',.16,1)
    bpy_m=lathe(rnd([(.001,0),(1.18,0),(1.18,.09),(.001,.09)],.03),gold,(-.35,1.55,2.35),128,(math.pi/2,0,.12)); lathe([(.001,0),(1.1,0)],ch,(-.36,1.455,2.35),96,(math.pi/2,0,.12)); tube([(-.3,1.6,.5),(-.3,1.6,1.3)],.06,gold)
    am=mat('#C4541c',.05,0,.95,ior=1.4); blk=mat('#1b0d10',.35); cream=mat('#F7EEE7',.4)
    def bottle(x,y,z,s,g,cap,lab=True,pump=True):
        lathe(rnd([(.001,0),(.3,0),(.3,.92),(.13,1.08),(.12,1.2),(.001,1.2)],.05),g,(x,y,z),scale=(s,s,s))
        if g is am: lathe(rnd([(.001,.03),(.27,.03),(.27,.7),(.001,.7)],.03),mat('#7d2a10',.3),(x,y,z),scale=(s,s,s))
        if lab:
            lathe([(.304,.24),(.304,.72)],cream,(x,y,z),scale=(s,s,s)); lathe([(.3065,.40),(.3065,.415)],mat(wine,.5),(x,y,z),scale=(s,s,s)); lathe([(.3065,.55),(.3065,.6)],mat(wine,.5),(x,y,z),scale=(s,s,s))
        lathe(rnd([(.001,1.18),(.15,1.18),(.15,1.36),(.05,1.38),(.05,1.52),(.1,1.52),(.1,1.6),(.001,1.6)],.015),cap,(x,y,z),scale=(s,s,s))
        if pump: tube([(x,y,z+1.56*s),(x-.2*s,y-.16*s,z+1.56*s),(x-.24*s,y-.2*s,z+1.5*s)],.035*s,cap)
    bottle(-.55,.15,.6,1,am,blk); bottle(.2,-.1,.6,.78,cream,gold,True,True); bottle(1.5,1.0,1.35,1.05,mat(wine,.18,coat=1),gold,False,False)
    lathe(rnd([(.001,0),(.34,0),(.34,.26),(.001,.26)],.05),cream,(.62,-.62,0)); lathe(rnd([(.001,.26),(.355,.26),(.355,.4),(.001,.4)],.03),gold,(.62,-.62,0))
    # peine
    co=mat('#2b0f16',.25,coat=.6); box((1.25,.09,.16),co,(-.95,-1.05,.3),(0,0,.28),.03)
    for i in range(34): t=-.57+i*1.14/33; box((.016,.06,.26),co,(-.95+t*math.cos(.28),-1.05+t*math.sin(.28),.13),(0,0,.28),0)
    ball(.17,mat('#D98E96',.3,coat=.5),(1.35,-.35,.17)); 
    area((-4,-4,6.5),(0,0,1),1.6,620,(1,.93,.88)); area((5,-3,3),(0,0,1),4,110,(1,.8,.8)); area((0,-7,2),(0,1.5,2.3),3,60); cam((.05,-9.6,2.25),(.12,0,1.72),62); save('victoria')

def goods(kind):
    Y=mat('#FFC51F',.32,coat=.3);T=mat('#12A594',.35,coat=.3);Wt=mat('#FAFAF5',.4,coat=.2);P=mat('#F0527A',.35,coat=.3);B=mat('#1E4FD8',.3,coat=.3);Gr=mat('#2F8F4E',.9,bump=1,bscale=45)
    def jug(x,y,z=0,m=None,c=None,rz=0):
        m=m or Wt;c=c or B
        o=lathe(rnd([(.001,0),(.42,0),(.44,.9),(.16,1.3),(.15,1.42),(.001,1.42)],.09),m,(x,y,z),scale=(1,.72,1),rot=(0,0,rz)); lathe(rnd([(.001,1.38),(.19,1.38),(.19,1.62),(.001,1.62)],.02),c,(x,y,z),rib=26,ramp=.06,n=156)
        s=math.cos(rz);tube([(x+.12*s,y,z+1.28),(x+.38*s,y,z+1.3),(x+.5*s,y,z+1.12),(x+.47*s,y,z+.72),(x+.4*s,y,z+.6)],.06,m)
        lathe([(.447,.2),(.452,.72)],c,(x,y,z),scale=(1,.72,1)); lathe([(.455,.36),(.457,.54)],Wt if c is not Wt else B,(x,y,z),scale=(1,.72,1))
    def spray(x,y,z=0,m=None,c=None):
        m=m or T;c=c or Y
        lathe(rnd([(.001,0),(.33,0),(.33,.62),(.22,.86),(.3,1.05),(.12,1.3),(.12,1.4),(.001,1.4)],.07),m,(x,y,z),scale=(1,.75,1)); lathe([(.334,.14),(.334,.54)],Wt,(x,y,z),scale=(1,.75,1)); lathe([(.337,.27),(.337,.42)],c,(x,y,z),scale=(1,.75,1))
        lathe(rnd([(.001,1.36),(.17,1.36),(.17,1.54),(.001,1.54)],.02),Wt,(x,y,z)); box((.62,.2,.24),c,(x-.12,y,z+1.7),bev=.06); box((.1,.12,.13),Wt,(x-.48,y,z+1.72),bev=.02); tube([(x-.24,y,z+1.6),(x-.32,y,z+1.42),(x-.27,y,z+1.22)],.045,c)
    def bucket(x,y,z=0,m=None):
        m=m or Y; lathe(rnd([(.001,0),(.5,0),(.66,1.0),(.72,1.0),(.72,1.07),(.63,1.07),(.48,.06),(.001,.06)],.02),m,(x,y,z),96); tube([(x+.7*math.cos(a),y-.45*math.sin(a),z+1.0-.3*math.sin(a)) for a in[math.pi*i/30 for i in range(31)]],.02,mat('#dddddd',.2,1))
    def sponge(x,y,z=0,rz=0): box((.85,.52,.22),mat('#FFD84A',.95,bump=1.2,bscale=18),(x,y,z+.11),(0,0,rz),.05); box((.85,.52,.08),Gr,(x,y,z+.26),(0,0,rz),.03)
    def soap(x,y,z=0,m=None): box((.8,.46,.3),m or P,(x,y,z+.15),(0,0,.2),.13,6)
    def bottle(x,y,z=0,m=None,c=None):
        m=m or Gr2; c=c or Wt
        lathe(rnd([(.001,0),(.3,0),(.3,1.05),(.11,1.32),(.11,1.42),(.001,1.42)],.07),m,(x,y,z)); lathe([(.303,.28),(.303,.85)],Wt,(x,y,z)); lathe([(.306,.45),(.306,.62)],m,(x,y,z)); lathe(rnd([(.001,1.4),(.15,1.4),(.15,1.64),(.001,1.64)],.02),c,(x,y,z),rib=20,ramp=.06,n=120)
    Gr2=mat('#1F7A4D',.25,coat=.6)
    def mop(x,y,z=0):
        tube([(x,y,z+.45),(x+.18,y+.05,z+2.5)],.045,T); lathe(rnd([(.001,.36),(.2,.36),(.13,.58),(.001,.58)],.03),Y,(x,y,z)); random.seed(2); s=mat('#F7F4EA',.95)
        for i in range(95):
            a=random.uniform(0,2*math.pi); R2=random.uniform(.28,.62); tube([(x+.1*math.cos(a),y+.1*math.sin(a),z+.42),(x+R2*.62*math.cos(a),y+R2*.62*math.sin(a),z+.36),(x+R2*.9*math.cos(a),y+R2*.9*math.sin(a),z+.16),(x+R2*1.1*math.cos(a+.1),y+R2*1.1*math.sin(a+.1),z+.035)],.03,s,res=2)
    if kind=='group':
        R(1700,1200,world=(.9,.95,1),ws=.6); box((30,.2,14),mat('#14B3A0',.9),(0,3.2,6),bev=0); box((30,16,.2),mat('#14B3A0',.9),(0,-4,-.1),bev=0)
        return dict(globals(),**locals())
    return locals()
def mop():
    R(1700,1200,world=(.9,.95,1),ws=.55); box((30,.2,14),mat('#FFC51F',.9),(0,3.2,6),bev=0); box((30,16,.2),mat('#FFC51F',.9),(0,-4,-.1),bev=0)
    g=goods('none'); 
    box((1.5,1.5,.5),mat('#F0527A',.6),(-1.55,.6,.25),bev=.03); box((1.3,1.3,1.0),mat('#FAFAF5',.6),(1.9,.9,.5),bev=.03)
    g['jug'](-1.55,.55,.5); g['spray'](-.35,-.35); T=mat('#12A594',.35,coat=.3); g['bucket'](.75,.5,0,T); g['mop'](3.1,.2); g['bottle'](1.9,.8,1.0); g['sponge'](.55,-1.1,0,.35); g['soap'](-1.5,-1.0); g['sponge'](-2.75,-.1,0,-.4)
    sun((.5,.72,-.62),4,1.2); cam((.25,-11,3.0),(.3,0,1.35),60); save('mop')
def cut(n):
    R(620,620,transparent=True,world=(1,1,1),ws=.75); g=goods('none')
    zc={'jug':.8,'spray':.9,'bucket':.55,'sponge':.17,'soap':.15,'bottle':.82,'mop':1.25}[n]; d={'mop':10.6,'sponge':4.4,'soap':4,'bucket':6.8,'spray':7.9}.get(n,7.2)
    g[n](0,0); area((-4,-4,6),(0,0,zc),3,520); area((4,-3,2),(0,0,zc),3,140); cam((.6,-d,zc+d*.2),(0.02,0,zc),120); save('p-'+n)
def pole():
    R(1100,1400,world=(1,1,1),ws=.12); box((20,.2,20),mat('#17181A',.8),(0,2.4,0),bev=0)
    m=mat('#F3F3EE',.3,coat=1); nt=m.node_tree; p=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sx.inputs[0])
    M=lambda op,a,b:(lambda n:(setattr(n,'operation',op),[nt.links.new(v,n.inputs[i]) if hasattr(v,'links') else setattr(n.inputs[i],'default_value',v) for i,v in enumerate((a,b)) if v is not None],n.outputs[0])[-1])(nt.nodes.new('ShaderNodeMath'))
    at=M('ARCTAN2',sx.outputs[1],sx.outputs[0]); t=M('FRACT',M('ADD',M('DIVIDE',at,2*math.pi),M('MULTIPLY',sx.outputs[2],.62)),None); t2=M('FRACT',M('MULTIPLY',t,2),None)
    r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; e=r.color_ramp.elements; e[0].color=(*hexc('#F3F3EE'),1); e[1].position=.34; e[1].color=(*hexc('#101113'),1); x=e.new(.67); x.color=(*hexc('#E8FF3A'),1)
    nt.links.new(t2,r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color'])
    lathe([(.5,-1.9),(.5,1.9)],m,(0,0,0),128); ch=mat('#f2f2f2',.07,1)
    for s in(1,-1): lathe(rnd([(.001,1.85),(.66,1.85),(.66,2.0),(.56,2.05),(.56,2.25),(.66,2.3),(.66,2.42),(.3,2.62),(.001,2.64)],.04),ch,(0,0,0),128,(0 if s>0 else math.pi,0,0))
    ball(.3,ch,(0,0,2.85)); ball(.24,ch,(0,0,-2.82)); tube([(0,2.4,2.1),(0,.5,2.1)],.12,ch); tube([(0,2.4,-2.1),(0,.5,-2.1)],.12,ch)
    area((-4,-3.5,2),(0,0,0),1.2,420,sy=6); area((4,-2,1),(0,0,0),.5,160,sy=6); area((1.5,-6,5),(0,2,0),3,160); cam((1.9,-8.4,-1.1),(.0,0,.35),62); save('turnex')
{'nogales':nogales,'va':lambda:cactus('a'),'vb':lambda:cactus('b'),'rojo':rojo,'victoria':victoria,'mop':mop,'pole':pole}.get(which,lambda:cut(which[4:]))()
