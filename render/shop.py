# A kirana counter in the morning, modelled and path-traced (Blender Cycles). Units: metres. x right, y away, z up.
import bpy, math, random, sys, os, json, glob
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
random.seed(7); D=bpy.data; TEX='/home/claude/render/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def hexc(h):
    h=h.lstrip('#'); h=''.join(c*2 for c in h) if len(h)==3 else h; return tuple((lambda c: c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
# ── materials ──
def mat(name,base='#fff',rough=.5,metal=0,**k):
    m=D.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(base); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def N(m,t,**p):
    n=m.node_tree.nodes.new(t)
    for a,v in p.items(): setattr(n,a,v)
    return n
def link(m,a,b): m.node_tree.links.new(a,b)
def P(m): return m.node_tree.nodes['Principled BSDF']
def noise(m,scale,detail=6,rough=.6,vec=None,stretch=None):
    tc=N(m,'ShaderNodeTexCoord'); mp=N(m,'ShaderNodeMapping'); link(m,tc.outputs['Object'],mp.inputs['Vector'])
    if stretch: mp.inputs['Scale'].default_value=stretch
    n=N(m,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough
    link(m,mp.outputs['Vector'],n.inputs['Vector']); return n.outputs[0]
def ramp(m,f,stops):
    r=N(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for el,(p,c) in zip(e,stops): el.position=p; el.color=hexc(c) if isinstance(c,str) else (c,c,c,1)
    link(m,f,r.inputs[0]); return r.outputs[0]
def bump(m,f,strength=.3,dist=.002):
    b=N(m,'ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist; link(m,f,b.inputs['Height']); link(m,b.outputs[0],P(m).inputs['Normal']); return b
WALLOLD=0
# ── scanned surfaces (Poly Haven, CC0): colour, normal and roughness photographed from real wood, plaster, stone and metal ──
SCAN='/home/claude/scan/'
def scan(name,src,size,tint=None,k=0.,val=1.,sat=1.,rough=(.35,.75),nrm=1.,coat=0,grain=False,wear=None):
    m=mat(name); d=glob.glob(SCAN+src+'/2k/*'); fd=lambda q:[f for f in d if q in f][0]; uvn=N(m,'ShaderNodeUVMap'); uvn.uv_map='W'; mp=N(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,1/size,1); link(m,uvn.outputs[0],mp.inputs['Vector']); T=[]
    for q in('_diff_','_nor_gl_','_rough_'):
        t=N(m,'ShaderNodeTexImage'); t.image=D.images.load(fd(q),check_existing=True); t.interpolation='Cubic'; link(m,mp.outputs[0],t.inputs[0]); T.append(t)
        if q!='_diff_': t.image.colorspace_settings.name='Non-Color'
    hs=N(m,'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=val; link(m,T[0].outputs[0],hs.inputs['Color']); c=hs.outputs[0]
    if tint:                                   # painted: keep the scan's stains and grain, change the paint
        mx=N(m,'ShaderNodeMix',data_type='RGBA',blend_type='COLOR'); mx.inputs[0].default_value=k; link(m,c,mx.inputs[6]); mx.inputs[7].default_value=hexc(tint); c=mx.outputs[2]
    if wear: mw=N(m,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mw.inputs[0].default_value=wear; link(m,c,mw.inputs[6]); link(m,ramp(m,noise(m,1.1,9,.68),[(.35,.45),(.62,1.)]),mw.inputs[7]); c=mw.outputs[2]
    link(m,c,P(m).inputs['Base Color']); mr=N(m,'ShaderNodeMapRange'); mr.inputs[1].default_value=.1; mr.inputs[2].default_value=.9; mr.inputs[3].default_value,mr.inputs[4].default_value=rough; link(m,T[2].outputs[0],mr.inputs[0]); link(m,mr.outputs[0],P(m).inputs['Roughness'])
    nm=N(m,'ShaderNodeNormalMap'); nm.uv_map='W'; nm.inputs[0].default_value=nrm; link(m,T[1].outputs[0],nm.inputs[1]); link(m,nm.outputs[0],P(m).inputs['Normal']); P(m).inputs['Coat Weight'].default_value=coat; P(m).inputs['Coat Roughness'].default_value=.16; m['grain']=grain; return m
wall=scan('wall','concrete/blue_plaster_weathered',1.7,'#a9c9ae',.62,1.55,.55,(.7,.95),1.,wear=.16)
if 0: wall=mat('wall'); f=noise(wall,1.6,9,.65); link(wall,ramp(wall,f,[(.3,'#b5d6be'),(.5,'#c8e2cd'),(.72,'#d8ecd9')]),P(wall).inputs['Base Color']); P(wall).inputs['Roughness'].default_value=.88; bump(wall,noise(wall,14,10,.7),.35,.006)
dado=scan('dado','concrete/blue_plaster_weathered',1.5,'#0f5a42',.95,.42,1.3,(.22,.55),1.2,coat=.25)
if 0: dado=mat('dado'); link(dado,ramp(dado,noise(dado,3,8),[(.35,'#0d4836'),(.65,'#146048')]),P(dado).inputs['Base Color']); P(dado).inputs['Roughness'].default_value=.38; bump(dado,noise(dado,16,8),.25,.004)
def wood(name,a,b,c,rough,axis='x',coat=0):
    m=mat(name); st=(1.2,14,14) if axis=='x' else (14,14,1.2); g=noise(m,3.2,9,.62,stretch=st)
    link(m,ramp(m,g,[(.32,a),(.5,b),(.7,c)]),P(m).inputs['Base Color'])
    link(m,ramp(m,noise(m,5,7,.6,stretch=st),[(.3,rough-.1),(.7,rough+.18)]),P(m).inputs['Roughness']); bump(m,g,.25,.0012); P(m).inputs['Coat Weight'].default_value=coat; P(m).inputs['Coat Roughness'].default_value=.18; return m
top=scan('top','wood/dark_wood',.95,'#6a4326',.45,.95,.72,(.24,.60),.9,coat=.22,grain=True,wear=.35); shelfw=scan('shelf','wood/dark_wood',1.3,'#7a5230',.5,1.25,.62,(.42,.8),.9,grain=True); upright=shelfw; panel=scan('panel','wood/dark_wood',1.1,'#4a2c18',.4,.72,.75,(.35,.7),1.,coat=.1,grain=True)
brass=mat('brass','#c9953c',.2,1); link(brass,ramp(brass,noise(brass,5,9,.72),[(.25,'#b5823a'),(.48,'#d09f4a'),(.72,'#dfb45e')]),P(brass).inputs['Base Color']); link(brass,ramp(brass,noise(brass,34,9,.75),[(.34,.17),(.66,.34)]),P(brass).inputs['Roughness']); bump(brass,noise(brass,300,5,.7,stretch=(1,1,.12)),.10,.0004)
brassd=mat('brassd','#8a5f22',.38,1); steel2=mat('steel2','#8d8f90',.38,1); link(steel2,ramp(steel2,noise(steel2,60,6,.7,stretch=(.05,1,1)),[(.3,.28),(.7,.6)]),P(steel2).inputs['Roughness']); steel=mat('steel','#c8ccd0',.22,1); bump(steel,noise(steel,40,3),.05,.0006); iron=mat('iron','#2b2c2f',.45,.9)
glass=mat('glass','#ffffff',.03,0,Transmission_Weight=1.0,IOR=1.45); glass.use_nodes=True
# thin, shadow-friendly glass
nt=glass.node_tree; out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; mix=N(glass,'ShaderNodeMixShader'); tr=N(glass,'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.93,.97,.95,1); gl=N(glass,'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.04; fr=N(glass,'ShaderNodeFresnel'); fr.inputs[0].default_value=1.5; link(glass,fr.outputs[0],mix.inputs[0]); link(glass,tr.outputs[0],mix.inputs[1]); link(glass,gl.outputs[0],mix.inputs[2]); link(glass,mix.outputs[0],out.inputs['Surface'])
chaim=mat('chai','#b06a35',.16,0,Coat_Weight=.4,Subsurface_Weight=.3); jute=mat('jute','#a98250',.95); link(jute,ramp(jute,noise(jute,160,3,.6),[(.35,'#6f5230'),(.6,'#b8925c')]),P(jute).inputs['Base Color']); bump(jute,noise(jute,160,3),1.,.004); string=mat('string','#efe6cf',.9)
leaf=mat('leaf','#2f7a34',.45,0,Subsurface_Weight=.4); P(leaf).inputs['Subsurface Radius'].default_value=(.4,1,.2); 
def tex(name,file,rough=.4,coat=0,**k):
    m=mat(name,'#fff',rough,0,Coat_Weight=coat); t=N(m,'ShaderNodeTexImage'); t.image=D.images.load(TEX+file); link(m,t.outputs[0],P(m).inputs['Base Color']); return m
paper=tex('paper','news.png',.85)
# ── geometry helpers ──
def add(o,m=None,smooth=False):
    S.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def mesh(name,v,f,m,smooth=False,uv=None):
    me=D.meshes.new(name); me.from_pydata(v,[],f); me.update()
    if uv:
        l=me.uv_layers.new()
        for p in me.polygons:
            for li,vi in zip(p.loop_indices,p.vertices): l.data[li].uv=uv[vi]
    return add(D.objects.new(name,me),m,smooth)
_uvr=random.Random(3)
def boxuv(o,sx,sy,sz,m):
    w=o.data.uv_layers.new(name='W'); g=m is not None and m.get('grain'); long=max(range(3),key=lambda i:(sx,sy,sz)[i]); du,dv=(_uvr.random()*5,_uvr.random()*5) if g else (0,0); wx=o.location if not g else (0,0,0)
    for p in o.data.polygons:
        n=[abs(c) for c in p.normal]; ax=[i for i in range(3) if i!=n.index(max(n))]
        if g and long in ax and ax[1]==long: ax=ax[::-1]
        for li in p.loop_indices: c=o.data.vertices[o.data.loops[li].vertex_index].co; w.data[li].uv=(c[ax[0]]+wx[ax[0]]+du,c[ax[1]]+wx[ax[1]]+dv)
def box(x,y,z,sx,sy,sz,m,bev=.004,rot=0):  # centre x,y; base z
    v=[(a*sx/2,b*sy/2,c*sz) for a,b,c in [(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    o=mesh('box',v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m); o.location=(x,y,z); o.rotation_euler[2]=rot
    l=o.data.uv_layers.new()
    for p in o.data.polygons:
        for k,li in enumerate(p.loop_indices): l.data[li].uv=((0,0),(1,0),(1,1),(0,1))[k]
    boxuv(o,sx,sy,sz,m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def lathe(prof,m,x=0,y=0,z=0,seg=48,close=True):
    v=[];f=[]
    for r,h in prof:
        for i in range(seg): a=i/seg*math.tau; v.append((r*math.cos(a),r*math.sin(a),h))
    for j in range(len(prof)-1):
        for i in range(seg): k=(i+1)%seg; f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    o=mesh('lathe',v,f,m,True); o.location=(x,y,z); 
    e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
def tube(pts,r,m,name='tube'):
    c=D.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    return add(D.objects.new(name,c),m)
def dup(o,loc,rot=None,scale=None):
    n=D.objects.new(o.name,o.data)
    for md in o.modifiers:
        k=n.modifiers.new(md.name,md.type)
        for a in('width','segments','split_angle'):
            if hasattr(md,a): setattr(k,a,getattr(md,a))
    n.location=loc; 
    if rot: n.rotation_euler=rot
    if scale: n.scale=scale
    S.collection.objects.link(n); return n
def img_plane(w,h,m,loc,rot): o=mesh('img',[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)]); o.location=loc; o.rotation_euler=rot; return o
def pouch(w,h,d,m):
    n=34; v=[];uv=[];f=[]
    for side in(-1,1):
        for j in range(n+1):
            for i in range(n+1):
                u,t=i/n,j/n; bul=(math.sin(math.pi*u)*math.sin(math.pi*min(1,t*1.02)))**.45 if 0<u<1 and 0<t<1 else 0
                edge=max(0,1-min(t,1-t)*7); wr=.0026*math.sin(u*47+3*math.sin(t*9)+side)*edge+.0016*math.sin(t*19+u*6+side*2)+.0013*math.sin((u*1.3+t)*37)*(1-edge)
                v.append(((u-.5)*w*(1-.05*math.sin(math.pi*t)),side*(d/2*bul+wr*(1 if bul else 0)),t*h)); uv.append((u,t) if side<0 else (1-u,t))
    o2=(n+1)**2
    for s in(0,1):
        for j in range(n):
            for i in range(n):
                a=s*o2+j*(n+1)+i; q=(a,a+1,a+n+2,a+n+1); f.append(q if s==0 else q[::-1])
    return mesh('pouch',v,f,m,True,uv)
HIDE=(0,-50,-50)
# ── room ──
box(0,2.1,0,9,.1,1.08,dado,0); box(0,2.1,1.08,9,.1,2.6,wall,0); box(0,2.04,1.06,9,.03,.03,shelfw,.004)
_lw=box(-3.6,0,0,.1,6,3.6,wall,0); _lw.visible_shadow=False; box(3.7,0,0,.1,6,3.6,wall,0); box(0,0,-.05,9,8,.05,scan('floor','stone/floor_tiles_06',1.5,None,0,.95,.6,(.25,.7),1.),0); box(0,1.2,3.3,9,2.2,.1,wall,0)
# shelves
X0,X1=-.12,3.3; ZS=[1.12,1.47,1.82,2.17]
for z in ZS: box((X0+X1)/2,1.86,z-.028,X1-X0,.34,.028,shelfw,.004)
for x in(X0,1.02,2.16,X1): box(x,1.86,.0,.03,.35,2.42,upright,.004)
box((X0+X1)/2,1.86,2.40,X1-X0+.06,.36,.03,shelfw)
sign=tex('sign','sign.png',.35,.3); img_plane(2.05,.32,sign,(1.3,1.66,2.60),(math.radians(84),0,0)); box(1.3,1.69,2.43,2.09,.03,.35,panel)
# products
names=['atta','chai','sabun','namak','besan','masala','biskut','dal','poha','papad','tel','cheeni']
pm={n:tex(n,n+'.png',.34,.35) for n in names}
for m_ in pm.values(): P(m_).inputs['Coat Roughness'].default_value=.12; bump(m_,noise(m_,38,5,.62,stretch=(1,1,.55)),.55,.006)
pm=pm; pou={n:pouch(.135,.215,.07,pm[n]) for n in names}
for o in pou.values(): o.location=HIDE
def row(n,x0,z,cnt,step=.142,s=1):
    for i in range(cnt):
        for d in(0,1): 
            if d and random.random()<.15: continue
            dup(pou[n],(x0+i*step+random.uniform(-.008,.008),1.765+d*.09+random.uniform(-.012,.012),z),(math.radians(random.uniform(-7,2)),math.radians(random.uniform(-2.5,2.5)),math.radians(random.uniform(-13,13))),(s*random.uniform(.95,1.02),s*random.uniform(.85,1.2),s*random.uniform(.96,1.03)))
row('atta',.0,ZS[1],3);row('dal',.46,ZS[1],4);row('chai',1.13,ZS[1],3);row('namak',1.57,ZS[1],4);row('masala',2.27,ZS[1],4);row('poha',2.85,ZS[1],3)
row('besan',1.13,ZS[2],4);row('cheeni',1.72,ZS[2],3);row('biskut',.0,ZS[2],4);row('papad',.6,ZS[2],3);row('sabun',2.27,ZS[2],4);row('tel',2.86,ZS[2],3)
row('chai',.0,ZS[3],3,s=.95);row('masala',.45,ZS[3],4,s=.95)
# steel dabbas
db=lathe([(0,0),(.066,0),(.07,.004),(.07,.14),(.073,.143),(.073,.155),(.07,.158),(.071,.185),(.066,.19),(.0,.192)],steel,*HIDE); 
for i in range(6): dup(db,(1.15+i*.17,1.82,ZS[3]))
for i in range(5): dup(db,(2.3+i*.17,1.82,ZS[3]))
# glass barni jars full of sweets and spices
jar=lathe([(0,.004),(.062,.004),(.07,.012),(.07,.15),(.066,.168),(.052,.178),(.052,.198)],glass,*HIDE); 
lidm=[mat('lid'+str(i),c,.42) for i,c in enumerate(['#c8321f','#f2b705','#0f4d3a','#1f5fae'])]; lids=[lathe([(0,.224),(.05,.224),(.056,.219),(.057,.196),(.05,.196)],m,*HIDE) for m in lidm]
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=HIDE); sp0=bpy.context.object
for p in sp0.data.polygons: p.use_smooth=True
def fill(cols,r,h,cnt,seed):
    rr=random.Random(seed); R=.066-r; pts=[]
    # jittered hex layers, only the outer shell and the top (the inside is never seen)
    z=.006+r; k=0
    while z<h:
        for ring,(rad) in enumerate((R,R-1.9*r)):
            n=max(3,int(math.tau*rad/(2.03*r)))
            for i in range(n):
                a=(i+(k%2)*.5)/n*math.tau+rr.uniform(-.06,.06); pts.append((rad*math.cos(a)*rr.uniform(.97,1),rad*math.sin(a)*rr.uniform(.97,1),z+rr.uniform(-.1,.1)*r))
        z+=1.75*r; k+=1
    for _ in range(int(.6*(R/r)**2)): a=rr.uniform(0,math.tau); q=R*math.sqrt(rr.random()); pts.append((q*math.cos(a),q*math.sin(a),h+rr.uniform(-.3,.5)*r))
    verts=[];faces=[];mi=[]; base=[v.co.copy() for v in sp0.data.vertices]; fs=[tuple(p.vertices) for p in sp0.data.polygons]
    for p in pts:
        o=len(verts); s=r*rr.uniform(.9,1.05); c=rr.randrange(len(cols)); verts+=[(p[0]+b.x*s,p[1]+b.y*s,p[2]+b.z*s*.92) for b in base]; faces+=[tuple(i+o for i in f) for f in fs]; mi+=[c]*len(fs)
    me=D.meshes.new('fill'); me.from_pydata(verts,[],faces)
    for i,c in enumerate(cols): me.materials.append(mat('f',c,.28,0,Subsurface_Weight=.15,Coat_Weight=.4))
    me.polygons.foreach_set('material_index',mi); me.polygons.foreach_set('use_smooth',[True]*len(faces)); o=D.objects.new('fill',me); o.location=HIDE; S.collection.objects.link(o); return o
fills=[fill(c,r,.14,0,i) for i,(c,r) in enumerate([(['#e23b2e','#ffd23c','#2f9e4f','#ff8a1f'],.0095),(['#f0a020'],.0075),(['#7c3f1d','#a35a2b'],.0088),(['#f6efe0'],.0075),(['#c11f2a','#e85163'],.0105),(['#3c7d32','#6da544'],.0065),(['#f3c64b','#e8a92b'],.006),(['#f59ab5','#ffffff','#a6d8f0'],.0105)])]
def jarat(x,y,z,i,s=1):
    for o in(jar,fills[i%8],lids[(i*3+1)%4]): dup(o,(x,y,z),(0,0,i),(s,s,s))
for i in range(21): jarat(.02+i*.158+(.03 if i>6 else 0)+(.02 if i>13 else 0),1.80,ZS[0],i*5+i//8)
# sachet strips hanging from a rod
box(2.75,1.2,2.36,1.5,.012,.012,steel,.002)
sm=[pm[n] for n in('masala','chai','sabun','biskut','poha')]
sache=[pouch(.062,.078,.010,m) for m in sm]
for o in sache: o.location=HIDE
for k in range(7):
    for j in range(10): dup(sache[k%5],(2.2+k*.078,1.2+.004*math.sin(j),2.28-j*.077),(math.radians(2*math.sin(j+k)),0,math.radians(5*math.sin(j*.7+k))))
# marigold toran along the front of the shelves
pet=[mat('mg'+c,c,.7,0,Subsurface_Weight=.3) for c in('#f28a12','#f7b51c')]
def marigold(m):
    v=[];f=[]
    for l in range(6):
        n=15-l; rad=.021*(1-l*.15); z=.003+l*.0042
        for i in range(n):
            a=(i+l*.5)/n*math.tau; ca,sa=math.cos(a),math.sin(a); w=.0052; o=len(v); q=rad*.3
            for (r,t,h) in((q,-w*.5,z),(q,w*.5,z),(rad,w,z+.002+.0012*l),(rad*1.08,0,z+.0035+.001*l),(rad,-w,z+.002+.0012*l)): v.append((r*ca-t*sa,r*sa+t*ca,h))
            f.append((o,o+1,o+2,o+3,o+4))
    o=mesh('mg',v,f,m); o.location=HIDE; return o
mgs=[marigold(m) for m in pet]
lf=mesh('lf',[(0,0,0),(.016,.002,-.03),(.012,.004,-.075),(0,0,-.11),(-.012,.004,-.075),(-.016,.002,-.03)],[(0,1,2,3,4,5)],leaf); lf.location=HIDE
xs=[-.15+i*.585 for i in range(7)]
for a,b in zip(xs,xs[1:]):
    for i in range(15):
        u=i/15; x=a+(b-a)*u; z=2.44-.17*4*u*(1-u); dup(mgs[(i//3)%2],(x,1.63,z),(math.radians(90+random.uniform(-25,25)),random.uniform(0,6),random.uniform(-.4,.4)),(1.05,)*3)
    for i in range(7): dup(mgs[(i+1)%2],(a,1.62,2.42-i*.036),(math.radians(90+random.uniform(-25,25)),random.uniform(0,6),0),(1.0,)*3)
    for r in(-.45,-.15,.15,.45): dup(lf,(a+r*.03,1.615,2.17),(0,r,random.uniform(-.4,.4)))
# calendar on the plain wall
img_plane(.30,.42,tex('cal','cal.png',.6),(-3.0,2.035,1.98),(math.radians(89),0,math.radians(1.2)))
# ── the counter ──
CT=1.0
box(0,.42,CT-.05,7.2,.86,.05,top,.010); box(0,.50,0,7.1,.66,CT-.05,panel,.004)
for i in range(-5,6): box(i*.62,.155,.12,.54,.03,.68,panel,.012)
box(0,-.012,CT-.047,7.2,.006,.043,steel2,.002)
# khata: a closed red bahi and an open book, phone, weights, chai
def book(x,y,rot):
    b=box(x,y,CT,.27,.19,.034,mat('pgs','#eadfc0',.8),.002,rot); b2=box(x,y,CT-.0005,.285,.205,.005,mat('cv','#a3170f',.75),.002,rot); box(x,y,CT+.034,.285,.205,.006,mat('cv2','#a3170f',.7),.003,rot)
    cl=tex('bahi','bahi.png',.75); bump(cl,noise(cl,260,2),.3,.0006); img_plane(.279,.198,cl,(x,y,CT+.0405),(0,0,rot))
    tube([(x+math.cos(rot)*-.10-math.sin(rot)*t,y+math.sin(rot)*-.10+math.cos(rot)*t,CT+.043) for t in(-.104,0,.104)],.0016,string)
book(-.62,.50,.16)
def openbook(x,y,rot):
    pg=tex('page','page.png',.8); n=16
    for s in(-1,1):
        v=[];uv=[];f=[]
        for i in range(n+1):
            u=i/n; h=.016*math.sin(math.pi*min(1,u*1.25)**.55)*(1-u*.55)+.003
            for t in(0,1): v.append((s*u*.20,(t-.5)*.275,h)); uv.append((u if s>0 else 1-u,t))
        for i in range(n): q=(2*i,2*i+2,2*i+3,2*i+1); f.append(q if s>0 else q[::-1])
        o=mesh('pg',v,f,pg,True,uv); o.location=(x,y,CT+.004); o.rotation_euler[2]=rot
    box(x,y,CT,.42,.29,.005,mat('cv3','#8f140d',.7),.002,rot)
openbook(-.12,.29,.10)
tube([(-.02,.21,CT+.026),(.10,.32,CT+.020)],.0042,mat('pen','#1f3f9e',.25)); tube([(.10,.32,CT+.020),(.112,.331,CT+.0195)],.003,steel)
ph=box(.20,.27,CT,.074,.152,.008,mat('phb','#17181a',.25,.3),.003,-.16); scr=tex('scr','phone.png',.12); t=[n for n in scr.node_tree.nodes if n.type=='TEX_IMAGE'][0]; link(scr,t.outputs[0],P(scr).inputs['Emission Color']); P(scr).inputs['Emission Strength'].default_value=.55; img_plane(.068,.143,scr,(.20,.27,CT+.0084),(0,0,-.16))
def baat(x,y,r,h): lathe([(0,0),(r,0),(r*1.02,.002),(r*1.02,h*.55),(r*.9,h*.62),(r*.35,h*.66),(r*.3,h*.8),(r*.42,h*.88),(r*.42,h*.96),(r*.3,h),(0,h)],brass,x,y,CT)
for x,y,r,h in((1.17,.50,.034,.075),(1.255,.47,.028,.062),(1.325,.455,.022,.05),(1.38,.445,.017,.04)): baat(x,y,r,h)
def ribs(o,n,a):
    for v in o.data.vertices:
        r_=math.hypot(v.co.x,v.co.y)
        if r_>.015 and v.co.z<.060: k=1+a*abs(math.cos(math.atan2(v.co.y,v.co.x)*n/2))*min(1,max(0,(.060-v.co.z)/.012)); v.co.x*=k; v.co.y*=k
    return o
froth=mat('froth','#d9a873',.55,0,Subsurface_Weight=.3); link(froth,ramp(froth,noise(froth,420,4,.6),[(.42,'#b67d47'),(.6,'#e6c092')]),P(froth).inputs['Base Color']); bump(froth,noise(froth,500,3),.5,.0008)
def chai(x,y):
    ribs(lathe([(0,.002),(.0215,.002),(.0235,.006),(.0262,.035),(.0290,.066),(.0300,.0845),(.0296,.0855),(.0288,.0845)],glass,x,y,CT,96),12,.045); ribs(lathe([(0,.008),(.0222,.008),(.0250,.035),(.0278,.0665)],chaim,x,y,CT,96),12,.045); lathe([(.0279,.0665),(.0262,.0660),(0,.0662)],froth,x,y,CT,96)
    box(x,y,CT+.0002,.058,.058,.0004,mat('wet','#2a150a',.05),0) if 0 else None
chai(.41,.21)
# jars and sacks at the counter's right end
for i,(x,y) in enumerate(((1.62,.46),(1.80,.38),(1.98,.47),(1.71,.60),(1.90,.62))): jarat(x,y,CT,[0,4,2,7,3][i],1.18)
def sack(x,y,r,h,col,gr):
    pr=[(0,0),(r*.92,0),(r*1.04,h*.2),(r*1.06,h*.55),(r*.98,h*.86),(r*1.05,h*.93),(r*1.10,h),(r*1.02,h*1.05),(r*.94,h)]
    o=lathe(pr,jute,x,y,CT,56); 
    for v in o.data.vertices: a=math.atan2(v.co.y,v.co.x); k=1+.025*math.sin(a*9+v.co.z*30)+.02*math.sin(a*4); v.co.x*=k; v.co.y*=k
    rr=random.Random(gr); base=[v.co.copy() for v in sp0.data.vertices]; fs=[tuple(p.vertices) for p in sp0.data.polygons]; vs=[];fc=[]
    for _ in range(1500):
        a=rr.uniform(0,math.tau); q=r*.95*math.sqrt(rr.random()); s=gr*rr.uniform(.85,1.15); z=h*.93+.045*(1-(q/r)**2)+rr.uniform(0,.004); o=len(vs); vs+=[(q*math.cos(a)+b.x*s,q*math.sin(a)+b.y*s*.9,z+b.z*s*.7) for b in base]; fc+=[tuple(i+o for i in f) for f in fs]
    m=mesh('grain',vs,fc,mat('gr',col,.5,0,Subsurface_Weight=.1),True); m.location=(x,y,CT)
sack(-1.02,.56,.115,.15,'#e0952a',.0058); sack(-1.30,.50,.115,.15,'#f3ead6',.0050)
sack(-1.62,.56,.12,.15,'#5f8f3a',.0056)
# bulb
tube([(.35,1.0,3.2),(.35,1.0,2.52)],.004,iron); lathe([(0,.06),(.018,.058),(.018,.02),(.014,.0)],brassd,.35,1.0,2.46); bl=mat('bulb','#ffd9a0',.3); P(bl).inputs['Emission Color'].default_value=(1,.62,.28,1); P(bl).inputs['Emission Strength'].default_value=4; lathe([(0,-.075),(.022,-.068),(.034,-.045),(.032,-.02),(.014,.0)],bl,.35,1.0,2.46)
STATIC=list(S.objects)
# ── the tarazu ──
SX,SY=.72,.33; PIV=(SX,SY,CT+.53); L=.285
base=[lathe([(0,0),(.105,0),(.112,.006),(.112,.016),(.098,.024),(.06,.034),(.034,.05),(.022,.075),(.017,.11),(.026,.125),(.017,.14),(.0145,.28),(.024,.295),(.0145,.31),(.013,.455),(.021,.468),(.021,.480),(.010,.488),(0,.488)],brass,SX,SY,CT,72)]
for s in(-1,1): base.append(box(SX,SY+s*.014,CT+.478,.020,.006,.075,brass,.002))
base.append(lathe([(0,0),(.012,.002),(.016,.012),(.010,.024),(.005,.034),(0,.040)],brass,SX,SY,CT+.553,40))
# dial plate behind the needle
dial=mesh('dial',[(0,0,0)]+[(.075*math.sin(a),0,.075*math.cos(a)) for a in [(-32+i*4)*math.pi/180 for i in range(17)]],[(0,i,i+1) for i in range(1,17)],mat('dialm','#fff6dc',.4)); dial.location=(SX,SY+.026,PIV[2]+.035); base.append(dial)
for i in range(-4,5): a=math.radians(i*7); base.append(box(0,0,0,.0012 if i else .0024,.001,.014,iron,0)); o=base[-1]; o.location=(SX+.058*math.sin(a),SY+.0245,PIV[2]+.035+.058*math.cos(a)); o.rotation_euler[1]=a
E=lambda n:add(D.objects.new(n,None)); beamE=E('beam'); beamE.location=PIV
def par(objs,e):
    for o in objs: o.parent=e; o.matrix_parent_inverse=e.matrix_world.inverted()
bpy.context.view_layer.update()
bm=[]
n=48; v=[];f=[]   # swan beam: gently curved, thicker at the middle
for i in range(n+1):
    u=i/n*2-1; x=u*L; t=.0125*(1-.62*abs(u)**.8); zc=.018*(1-u*u)-.018*0+ .012*math.sin(abs(u)*math.pi)**2*.4-.002
    zc=.020*math.cos(u*math.pi/2)-.0; 
    for (dy,dz) in((-.0055,-t),(.0055,-t),(.0055,t),(-.0055,t)): v.append((x,dy,zc-.02+dz))
for i in range(n):
    a=i*4
    for k in range(4): f.append((a+k,a+4+k,a+4+(k+1)%4,a+(k+1)%4))
o=mesh('beam',v,f,brass); o.location=PIV; b=o.modifiers.new('b','BEVEL'); b.width=.0018; b.segments=2; bm.append(o)
bm.append(lathe([(0,-.013),(.012,-.013),(.012,.013),(0,.013)],brassd,*PIV,32)); bm[-1].rotation_euler=(math.pi/2,0,0)
for s in(-1,1):
    k=lathe([(0,-.016),(.007,-.012),(.0105,0),(.007,.012),(.0035,.018),(0,.026)],brass,PIV[0]+s*(L+.006),SY,PIV[2]-.02,32); k.rotation_euler=(0,s*math.pi/2,0); bm.append(k)
nd=mesh('needle',[(-.0035,0,.0),(.0035,0,.0),(.0006,0,.105),(-.0006,0,.105)],[(0,1,2,3)],mat('ndm','#b3170e',.35)); nd.location=(SX,SY+.018,PIV[2]+.0); nd.modifiers.new('s','SOLIDIFY').thickness=.0015; bm.append(nd)
par(bm,beamE)
# pans: hook, ring, three chains of real links, a hammered bowl
def pan(sx):
    hx=PIV[0]+sx*L; hz=PIV[2]-.026; e=E('pan'); e.location=(hx,SY,hz); bpy.context.view_layer.update(); ob=[]
    ob.append(tube([(hx+.007*math.sin(a),SY,hz-.006-.009*math.cos(a)+.004) for a in [i/20*5.0-.2 for i in range(21)]],.0017,brassd)); 
    bpy.ops.mesh.primitive_torus_add(major_radius=.011,minor_radius=.0016,location=(hx,SY,hz-.022),rotation=(math.pi/2,0,.5)); r=bpy.context.object; r.data.materials.append(brass); ob.append(r)
    R=.112; H=.300
    bpy.ops.mesh.primitive_torus_add(major_radius=.0042,minor_radius=.00105,major_segments=14,minor_segments=6,location=HIDE); lk=bpy.context.object; lk.data.materials.append(brass)
    for p in lk.data.polygons: p.use_smooth=True
    for k in range(3):
        a=k/3*math.tau+math.pi/2+.35; p0=Vector((hx+.006*math.cos(a),SY+.006*math.sin(a),hz-.032)); p1=Vector((hx+R*math.cos(a),SY+R*math.sin(a),hz-H)); d=p1-p0; nl=int(d.length/.0083); q=d.to_track_quat('X','Z')
        for i in range(nl):
            l=D.objects.new('link',lk.data); l.location=p0+d*((i+.5)/nl); l.rotation_mode='QUATERNION'; l.rotation_quaternion=q@__import__('mathutils').Euler((math.pi/2*(i%2)+.4,0,0)).to_quaternion(); l.scale=(1.35,.85,1); S.collection.objects.link(l); ob.append(l)
        ob.append(lathe([(0,-.004),(.004,-.003),(.004,.003),(0,.004)],brassd,*p1,16))
    zb=hz-H; bw=lathe([(0,-.030),(.045,-.029),(.080,-.022),(.104,-.009),(.114,.001),(.118,.002),(.119,-.001),(.116,-.004),(.105,-.012),(.081,-.0255),(.045,-.0325),(0,-.0335)],brass,hx,SY,zb,80); ob.append(bw)
    par(ob,e); return e,ob,(hx,SY,zb-.030)
pL,oL,cL=pan(-1); pR,oR,cR=pan(1)
# what goes in the pans
def pudiya(x,y,z,s=1,rot=.4):  # folded newspaper packet tied with string
    n=22; W_,D_,H_=.080*s,.060*s,.046*s; v=[];f=[];uv=[]; rr=random.Random(5); ph=[rr.uniform(0,6) for _ in range(8)]
    def face(o,a,b,c,u0,v0):
        k=len(v)
        for j in range(n+1):
            for i in range(n+1):
                p=[o[q]+a[q]*i/n+b[q]*j/n for q in range(3)]; X,Y,Z=p; r_=(abs(X/W_*2)**5+abs(Y/D_*2)**5+abs((Z/H_-.5)*2)**5)**.2; kk=1/max(r_,.9)
                cr=.0020*(abs(math.sin(X*210+Y*130+ph[0]))-.5)+.0016*(abs(math.sin(Y*260-Z*170+ph[1]))-.5)+.0016*(abs(math.sin(Z*300+X*120+ph[2]))-.5); fold=.0022 if (c[2]>0 and Y>.004+.12*X) else 0; ed=min(1,min(i,n-i,j,n-j)/3); cr*=ed; fold*=ed; q=[X*kk+c[0]*(cr+fold),Y*kk+c[1]*(cr+fold),(Z-H_/2)*kk+H_/2+c[2]*(cr+fold)]
                if q[2]<0: q[2]=0
                v.append(tuple(q)); uv.append((u0+i/n*.30+(.08*j/n if c[2]>0 else 0),v0+j/n*.26))
        for j in range(n):
            for i in range(n): e=k+j*(n+1)+i; f.append((e,e+1,e+n+2,e+n+1))
    w,d,h=W_/2,D_/2,H_; face((-w,-d,0),(W_,0,0),(0,0,h),(0,-1,0),.05,.1); face((w,-d,0),(0,D_,0),(0,0,h),(1,0,0),.4,.3); face((w,d,0),(-W_,0,0),(0,0,h),(0,1,0),.1,.55); face((-w,d,0),(0,-D_,0),(0,0,h),(-1,0,0),.6,.1); face((-w,-d,h),(W_,0,0),(0,D_,0),(0,0,1),.3,.6)
    pr=mesh('pud',v,f,paper,True,uv); pr.location=(x,y,z); pr.rotation_euler[2]=rot; md=pr.modifiers.new('w','WELD'); md.merge_threshold=.0004; out=[pr]
    def loop(ax):
        pts=[]; A=(W_ if ax==0 else D_)/2+.0012; 
        for t in range(41): a_=t/40*math.tau; c_,s_=math.cos(a_),math.sin(a_); q=(abs(c_)**5+abs(s_)**5)**-.2; u_=c_*q*A; zz=max(.0008,H_/2+s_*q*(H_/2+.0022)); pts.append((u_,.004,zz) if ax==0 else (-.006,u_,zz))
        o=tube(pts,.0009,string); o.location=(x,y,z); o.rotation_euler[2]=rot; return o
    out+=[loop(0),loop(1)]; b1=tube([(-.006+.016*math.sin(t/14*math.tau)*(1 if t<7 else .9),.004+.007*math.sin(t/14*math.tau*2),H_+.004+.002*math.cos(t)) for t in range(15)],.0009,string); b1.location=(x,y,z); b1.rotation_euler[2]=rot; return out+[b1]
def coins(x,y,z,n,seed):
    rr=random.Random(seed); o=[]
    for i in range(n): c=lathe([(0,0),(.0128,0),(.0135,.0006),(.0135,.0014),(.0128,.002),(.0108,.0016),(0,.0016)],brass if i%3 else steel,x+rr.uniform(-.0015,.0015),y+rr.uniform(-.0015,.0015),z+i*.0021,36); o.append(c)
    return o
print_pm=pm['dal']; g1=pudiya(*cL); po=dup(pou['cheeni'],(cL[0],cL[1]+.012,cL[2]),(math.radians(-6),0,.2),(.56,)*3); g2=[po]; po2=dup(pou['chai'],(cL[0],cL[1]+.012,cL[2]),(math.radians(-6),0,-.2),(.52,)*3); g3=[po2]
c1=coins(cR[0],cR[1],cR[2],9,1); c2=coins(cR[0]-.012,cR[1],cR[2],5,2)+coins(cR[0]+.018,cR[1]-.008,cR[2],3,3)+coins(cR[0]+.006,cR[1]+.02,cR[2],7,4)
UVB=1
GROUP={'goods1':g1,'goods2':g2,'goods3':g3,'coins1':c1,'coins2':c2}
# ── light: low morning sun from the open street side, through a grille; sky; the bulb ──
def hdri(f,strength,rot=0):
    W=D.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; bg=t.nodes['Background']; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=D.images.load('/home/claude/render/hdri/'+f+'.exr'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,rot); tc=t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength; return W
hdri('city',.55,1.2)
sun=D.lights.new('sun','SUN'); sun.energy=11; sun.color=(1,.80,.55); sun.angle=math.radians(.9); so=add(D.objects.new('sun',sun)); so.rotation_euler=Vector((.62,.62,-.42)).to_track_quat('-Z','Y').to_euler()
ar=D.lights.new('fill','AREA'); ar.energy=62; ar.size=3.4; ar.color=(1,.95,.88); ao=add(D.objects.new('fill',ar)); ao.location=(.4,-2.6,2.9); ao.rotation_euler=Vector((0,.8,-.45)).to_track_quat('-Z','Y').to_euler()
bp=D.lights.new('bulbl','POINT'); bp.energy=5; bp.color=(1,.62,.3); bp.shadow_soft_size=.04; bo=add(D.objects.new('bulbl',bp)); bo.location=(.35,.95,2.34)
# grille the sun comes through (never in the picture)
sd=Vector((.62,.62,-.42)).normalized()
def gob(cx,cz,w,h,parts):
    c=Vector((cx,2.03,cz))-sd*3.6; q=sd.to_track_quat('-Z','Y')
    for(x,y,a,b) in parts: o=box(0,0,0,a,b,.02,iron,0); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q; o.location=c+q@Vector((x,y,0)); o.visible_camera=False; o.visible_diffuse=False; o.visible_glossy=False
gob(-.55,1.75,2,1.4,[(i*.42,0,.03,3) for i in range(-9,10)]+[(0,.50,9,.03),(0,-.05,9,.03),(0,-.6,9,.03),(0,2.55,12,2.5)])
# ── camera ──
cam=D.cameras.new('cam'); co=add(D.objects.new('cam',cam)); S.camera=co; cam.sensor_width=36; cam.clip_start=.02
def look(eye,tgt,lens,fstop=5.6,focus=None):
    co.location=eye; co.rotation_euler=(Vector(tgt)-Vector(eye)).to_track_quat('-Z','Y').to_euler(); cam.lens=lens; cam.dof.use_dof=True; cam.dof.aperture_fstop=fstop; cam.dof.focus_distance=(Vector(focus or tgt)-Vector(eye)).dot((Vector(tgt)-Vector(eye)).normalized())
if os.environ.get('NOPPL')!='1' and 'RZ' not in globals():
    exec(open('rb.py').read()); CAST['owner']=('Business_Male_06',(.80,.71,.63),None)
    person('owner',dict(at=(1.50,1.16,0),h=1.72,turn=-.30,bend=.08,hands=((1.20,.80,1.045),(1.72,.79,1.045)),grip=(P3(0,0,-1),P3(0,0,-1)),look=(-.30,.12)))
KEYS=[ # eye, target, lens, focus
 ((.02,-2.35,1.60),(.02,1.0,1.46),34,(SX,SY,1.3)),
 ((.42,-1.10,1.46),(.38,.8,1.27),34,(SX,SY,1.3)),
 ((.70,.14,1.86),(.62,1.8,1.66),30,(.6,1.8,1.7)),
 ((-.42,-.62,1.56),(-.34,.62,1.02),34,(-.12,.3,1.0)),
 ((.17,-.34,1.62),(.20,.33,1.0),34,(-.05,.29,1.0))]
def at(p):
    i=min(len(KEYS)-2,int(p)); u=p-i; u=u*u*u*(u*(u*6-15)+10); A,B=KEYS[i],KEYS[i+1]; m=lambda a,b:tuple(x+(y-x)*u for x,y in zip(a,b)); look(m(A[0],B[0]),m(A[1],B[1]),A[2]+(B[2]-A[2])*u,9.,m(A[3],B[3]))
S.view_settings.exposure=.12; S.render.engine='CYCLES'; C=S.cycles; C.samples=48; C.use_adaptive_sampling=True; C.adaptive_threshold=.04; C.use_denoising=True; C.filter_width=1.15
try: C.denoiser='OPENIMAGEDENOISE'
except Exception as e: print(e)
C.max_bounces=6; C.diffuse_bounces=2; C.glossy_bounces=3; C.transmission_bounces=3; C.ao_bounces_render=2; C.transparent_max_bounces=14; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4; C.use_fast_gi=False; S.render.use_persistent_data=True; S.render.threads_mode='AUTO'
for vt in('ACES 2.0','ACES 1.3','AgX','Filmic'):
    try: S.view_settings.view_transform=vt; print('view',vt); break
    except Exception: pass
def tilt(deg):
    a=math.radians(deg); beamE.rotation_euler=(0,-a,0)  # + = left pan heavy → left goes down
    for e,s in((pL,-1),(pR,1)): e.location=(PIV[0]+s*L*math.cos(a)-.026*math.sin(a)*1, SY, PIV[2]+s*L*math.sin(a)-.026*math.cos(a))
def show(objs,v,cam_only=False):
    for o in objs:
        if cam_only: o.visible_camera=v
        else: o.hide_render=not v
def render(path,w,h,spp,alpha=False):
    S.render.resolution_x=w; S.render.resolution_y=h; S.render.resolution_percentage=100; C.samples=spp; S.render.film_transparent=alpha
    S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA' if alpha else 'RGB'; S.render.filepath=path; bpy.ops.render.render(write_still=True)
