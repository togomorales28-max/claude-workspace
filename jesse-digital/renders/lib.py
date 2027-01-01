import bpy, math, random, sys
from mathutils import Vector, noise
def reset(w,h,samples=64,transparent=False,world=(1,1,1),ws=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.samples=samples; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=transparent
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    W=bpy.data.worlds.new('w'); s.world=W
    try: W.use_nodes=True
    except: pass
    b=W.node_tree.nodes.get('Background'); b.inputs[0].default_value=(*world,1); b.inputs[1].default_value=ws
    return s
def hexc(h):
    h=h.lstrip('#'); f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))
def mat(col,rough=.5,metal=0,trans=0,coat=0,bump=0,bscale=20,sss=0,ior=1.45):
    m=bpy.data.materials.new('m')
    try: m.use_nodes=True
    except: pass
    nt=m.node_tree; p=nt.nodes['Principled BSDF']
    c=hexc(col) if isinstance(col,str) else col
    p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Transmission Weight'].default_value=trans; p.inputs['Coat Weight'].default_value=coat; p.inputs['IOR'].default_value=ior
    if sss: p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.1,.05,.03)
    if bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=bscale; n.inputs['Detail'].default_value=8
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.05
        nt.links.new(n.outputs[0],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    return m
def add(me,name,m,loc=(0,0,0),rot=(0,0,0),smooth=True,scale=(1,1,1)):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=scale
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def mesh(v,f): me=bpy.data.meshes.new('me'); me.from_pydata(v,[],f); me.update(); return me
def crease(o,a=35):
    bpy.context.view_layer.objects.active=o; [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(a)) if hasattr(bpy.ops.object,'shade_auto_smooth') else None
def lathe(prof,m,loc=(0,0,0),n=72,rot=(0,0,0),scale=(1,1,1),rib=0,ramp=0,twist=0):
    v=[];f=[]
    for r,z in prof:
        for i in range(n):
            a=2*math.pi*i/n; rr=r*(1+ramp*(abs(math.cos(a*rib/2+twist*z))-.6)) if rib else r
            v.append((rr*math.cos(a),rr*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n):
            k=(i+1)%n; f.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    return add(mesh(v,f),'lathe',m,loc,rot,True,scale)
def rnd(pts,r=.03,k=6):
    """redondea esquinas de un perfil"""
    out=[pts[0]]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        A,B,C=Vector(a),Vector(b),Vector(c); d1=min(r,(A-B).length/2.01); d2=min(r,(C-B).length/2.01)
        p=B+(A-B).normalized()*d1 if d1 else B; q=B+(C-B).normalized()*d2 if d2 else B
        for i in range(k+1):
            t=i/k; out.append(tuple((1-t)**2*p+2*t*(1-t)*B+t*t*q))
    out.append(pts[-1]); return out
def tube(pts,r,m,loc=(0,0,0),rot=(0,0,0),closed=False,res=6,square=False):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_resolution=0 if square else res; cu.use_fill_caps=True
    if square: cu.bevel_mode='OBJECT'; cu.bevel_object=sq(r)
    else: cu.bevel_depth=r
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    sp.use_cyclic_u=closed; sp.use_smooth=not square
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; cu.materials.append(m); return o
_s={}
def sq(r):
    cu=bpy.data.curves.new('q','CURVE'); cu.dimensions='2D'; sp=cu.splines.new('POLY'); k=r*.25
    P=[(-r+k,-r),(r-k,-r),(r,-r+k),(r,r-k),(r-k,r),(-r+k,r),(-r,r-k),(-r,-r+k)]
    sp.points.add(7)
    for p,q in zip(sp.points,P): p.co=(*q,0,1)
    sp.use_cyclic_u=True; cu.fill_mode='NONE' if False else cu.fill_mode
    o=bpy.data.objects.new('q',cu); bpy.context.collection.objects.link(o); o.hide_render=True; return o
def box(sz,m,loc=(0,0,0),rot=(0,0,0),bev=.02,seg=3):
    x,y,z=[s/2 for s in sz]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o=add(mesh(v,f),'b',m,loc,rot,False)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg
        o.data.polygons.foreach_set('use_smooth',[True]*6); w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def ball(r,m,loc,scale=(1,1,1),rot=(0,0,0),n=24):
    return lathe([(max(1e-4,r*math.sin(math.pi*i/n)),-r*math.cos(math.pi*i/n)) for i in range(n+1)],m,loc,n*2,rot,scale)
def cam(loc,at,lens=50,f=None,focus=None,shift=(0,0)):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_end=500; c.shift_x,c.shift_y=shift
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=focus or (Vector(at)-Vector(loc)).length
    bpy.context.scene.camera=o; return o
def area(loc,at,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sun(d,power=4,ang=.6,col=(1,.95,.88)):
    l=bpy.data.lights.new('s','SUN'); l.energy=power; l.angle=math.radians(ang); l.color=col
    o=bpy.data.objects.new('s',l); bpy.context.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); return o
def render(path):
    s=bpy.context.scene; s.render.filepath=path; s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'; bpy.ops.render.render(write_still=True)
