# The street outside the same shop: a painted mini-truck drives in, stops past the door, and the cartons come down.
# Uses shop.py for the room, shelves and counter, so the shop seen from the road is the shop in the hero film.
# A helper rides on the truck and hands cartons down to a man on the footpath, who stacks them (people.py).
# usage: python street.py WIDTH SAMPLES THRESHOLD frame,frame,... PREFIX   (frames 0..47)
import re
src=open('shop.py').read(); a=src.index('# ── light:'); b=src.index('# ── camera ──')
s=src[:a]+src[b:]
s=s.replace("box(0,2.1,0,9,.1,1.08,dado,0); box(0,2.1,1.08,9,.1,2.6,wall,0)","box(0,2.1,0,7.3,.1,1.08,dado,0); box(0,2.1,1.08,7.3,.1,2.6,wall,0)")
s=s.replace("_lw=box(-3.6,0,0,.1,6,3.6,wall,0); _lw.visible_shadow=False; box(3.7,0,0,.1,6,3.6,wall,0); box(0,0,-.05,9,8,.05,scan('floor','stone/floor_tiles_06',1.5,None,0,.95,.6,(.25,.7),1.),0)","box(-3.6,.6,0,.1,3.1,3.2,wall,0); box(3.7,.6,0,.1,3.1,3.2,wall,0); box(0,.5,-.05,7.3,3.2,.05,scan('floor','stone/floor_tiles_06',1.5,None,0,.95,.6,(.25,.7),1.),0)")
s=s.replace("box(0,1.2,3.3,9,2.2,.1,wall,0)","box(0,.5,3.12,7.3,3.2,.08,wall,0)")
os_=__import__('os'); os_.environ['NOPPL']='1'; exec(s); import time
FY=-1.0; RZ=-.36                                   # shop front line, road level
def wear(m,base,dark,sc=1.1,rough=.85,bz=.004):      # old plaster: soft patches, rain streaks, grain
    f=noise(m,sc,10,.68); g=noise(m,2.2,8,.6,stretch=(3,3,.22)); mx=N(m,'ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[0].default_value=.5
    link(m,ramp(m,f,[(.3,dark),(.52,base),(.75,base)]),mx.inputs[6]); link(m,ramp(m,g,[(.32,dark),(.55,base),(.8,base)]),mx.inputs[7]); link(m,mx.outputs[2],P(m).inputs['Base Color']); P(m).inputs['Roughness'].default_value=rough; bump(m,noise(m,26,10,.7),.45,bz); return m
PW='concrete/blue_plaster_weathered'; pinkw=scan('pinkw',PW,2.3,'#d98f73',.92,1.5,.9,(.75,.97),1.2,wear=.30); creamw=scan('creamw',PW,2.6,'#e2cb95',.92,1.6,.8,(.75,.97),1.2,wear=.38); bluew=scan('bluew',PW,2.1,'#7fb0c4',.8,1.45,.9,(.75,.97),1.2,wear=.34); trim=scan('trim',PW,1.9,'#efe2c6',.9,1.75,.5,(.7,.95),1.,wear=.30)
tar=scan('tar','concrete/concrete_floor_worn_001',3.1,'#59544d',.6,1.25,.6,(.62,.98),1.5,wear=.42); kota=scan('kota','stone/granite_tile',2.2,'#a59c84',.85,2.4,.8,(.55,.9),1.1,wear=.28); concrete=scan('conc','concrete/concrete_slab_wall',2.4,None,0,.85,.7,(.75,.97),1.,wear=.35)
shut=scan('shut','metal/worn_shutter',1.6,'#3f7395',.85,3.0,1.2,(.4,.8),1.2,wear=.45); shut2=scan('shut2','metal/rusty_metal_shutter',1.6,'#9c4a33',.55,.95,1.1,(.4,.85),1.2,wear=.35); teal=wear(mat('teal'),'#1f7a6a','#14564a',2,.5); dark=mat('dark','#0b0d10',.35); pglass=mat('pglass','#141d22',.06,0,Coat_Weight=1.0)
# ground
box(2,-7.4,RZ-.1,60,9.4,.1,tar,0); box(2,-2.05,RZ,60,1.3,.17,concrete,.02)               # road, footpath
for i in range(-22,27): box(i*1.2+.1,-2.74,RZ-.02,1.16,.12,.21,trim if i%2 else mat('kerb','#2a2b2c',.8),.015)
for i in range(-20,26): box(i*.62,-1.75,RZ+.168,.6,.6,.012,kota,.006); box(i*.62+.2,-2.34,RZ+.168,.6,.54,.012,kota,.006)
box(.05,-1.22,RZ+.16,7.5,.46,.10,kota,.012); box(.05,-1.10,RZ+.25,7.5,.24,.11,kota,.012)       # two steps up to the shop
# building front around the opening (x -3.5..3.6, z 0..2.62)
def wallb(x0,x1,z0,z1,m,y=FY,d=.22): return box((x0+x1)/2,y+d/2,z0,x1-x0,d,z1-z0,m,.006)
wallb(-3.95,-3.35,RZ,2.95,pinkw); wallb(3.45,4.05,RZ,2.95,pinkw); wallb(-3.95,4.05,2.95,6.6,pinkw); wallb(-3.35,3.45,2.62,2.95,panel,FY+.02,.12)
box(.05,FY-.02,2.93,8.05,.34,.07,trim,.012); box(.05,FY-.05,5.95,8.05,.4,.09,trim,.012)
for x in(-3.65,3.75): box(x,FY-.02,RZ,.52,.06,.5,trim,.01); box(x,FY-.02,2.6,.46,.06,.16,trim,.01)
# the shop's own board over the shutter box
def board(tx,w,h,x,z,y=FY-.13,tiltd=80,r=.35): img_plane(w,h,tex(tx,tx+'.png',r,.4),(x,y,z),(math.radians(tiltd),0,0)); bb=box(x,y+.05,z-h/2-.03,w+.08,.05,h+.06,panel,.01); bb.rotation_euler[0]=math.radians(tiltd-90)
board('sign',5.6,.875,.05,3.42)
for x in(-2.2,0.05,2.3):                               # board lamps
    tube([(x,FY,3.98),(x,FY-.32,4.10),(x,FY-.46,4.02)],.012,iron); lathe([(.02,.06),(.03,.055),(.085,0),(.08,0),(.025,.05)],teal,x,FY-.47,3.95,24)
# striped cloth awning with a scalloped edge, sagging a little
def awning(x0,x1,z,depth,cols,drop=.42,y0=FY-.05):
    ms=[mat('aw'+c,c,.9,0,Subsurface_Weight=.08) for c in cols]; n=int((x1-x0)/.31); w=(x1-x0)/n; seg=9
    for i in range(n):
        v=[];f=[]
        for j in range(seg+1):
            t=j/seg
            for k in range(5):
                x=x0+(i+k/4)*w; sag=.03*math.sin(math.pi*t)*(1+.4*math.sin(x*3)); v.append((x,y0-depth*t,z-drop*t-sag+.006*math.sin(x*21)*t))
        for k in range(5):
            x=x0+(i+k/4)*w; v.append((x,y0-depth-.012,z-drop-.09-.07*math.sin(math.pi*k/4)))
        for j in range(seg+1):
            for k in range(4): q=j*5+k; f.append((q,q+1,q+6,q+5))
        mesh('aw',v,f,ms[i%2],True)
    tube([(x0,y0-depth,z-drop),(x1,y0-depth,z-drop)],.014,steel)
    for x in(x0+.05,x1-.05): tube([(x,y0-depth,z-drop),(x,FY,z-drop-.38)],.011,steel)
awning(-3.3,3.4,2.92,.88,['#f5b90a','#fbf4e2'])
# upper floor: windows with wooden frames, grilles, a balcony with washing
def window(x,z,w=1.0,h=1.35,m=teal):
    box(x,FY-.012,z,w+.2,.06,h+.2,trim,.01); box(x,FY-.03,z+.1,w,.05,h,dark,0)
    for sx in(-1,1):
        o=box(x+sx*(w/2+.02),FY-.06,z+.1,w/2,.03,h,m,.006,rot=sx*.0); o.location.x=x+sx*(w/2+w/4+.03); 
        for k in range(12): sl=box(o.location.x,FY-.082,z+.16+k*(h-.1)/12,w/2-.10,.022,.05,m,.004); sl.rotation_euler[0]=.45
    for k in range(7): box(x-w/2+(k+.5)*w/7,FY-.07,z+.1,.014,.014,h,iron,0)
    for k in range(3): box(x,FY-.07,z+.35+k*.42,w,.012,.014,iron,0)
    box(x,FY-.10,z+.03,w+.34,.2,.06,trim,.01)
for x in(-2.35,2.45): window(x,4.35)
box(.05,FY-.42,4.12,2.7,.9,.09,trim,.012); box(.05,FY-.01,4.2,1.1,.05,1.85,teal,.01); box(.05,FY-.045,4.25,.02,.03,1.75,dark,0)
for i in range(17): lathe([(.018,0),(.03,.06),(.018,.13),(.032,.32),(.018,.5),(.026,.62)],trim,-1.22+i*.159,FY-.83,4.21,14)
box(.05,FY-.83,4.82,2.7,.09,.06,trim,.01)
cl=[mat('cl'+c,c,.95,0,Subsurface_Weight=.1) for c in('#d23b2b','#f4f1e6','#2f74b5','#e8a31c')]
for i,(m,w,h) in enumerate(zip(cl,(.5,.42,.46,.36),(.62,.5,.7,.44))):
    v=[(-1.05+i*.6+w*a/8+.0,FY-.90-.02*math.sin(a*2.1+i)*(j/6),5.45-h*j/6) for j in range(7) for a in range(9)]; mesh('cl',v,[(j*9+a,j*9+a+1,j*9+a+10,j*9+a+9) for j in range(6) for a in range(8)],m,True)
tube([(-1.3,FY-.90,5.46),(.05,FY-.90,5.43),(1.4,FY-.90,5.46)],.005,iron)
# neighbours
def shutter(x0,x1,z1,m):
    n=70; z0=RZ+.2; v=[];f=[]
    for i in range(n+1): z=z0+(z1-z0)*i/n; y=FY+.03-.022*abs(math.sin(i*math.pi/2.5)); v+=[(x0,y,z),(x1,y,z)]
    for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
    o_=mesh('sh',v,f,m); w_=o_.data.uv_layers.new(name='W')
    for l_ in o_.data.loops: c_=o_.data.vertices[l_.vertex_index].co; w_.data[l_.index].uv=(c_.x,c_.z)
    box((x0+x1)/2,FY,z0-.03,x1-x0,.06,.07,iron,.005); tube([((x0+x1)/2-.12,FY-.02,z0+.35),((x0+x1)/2+.12,FY-.02,z0+.35)],.012,steel)
def house(x0,x1,m,sh,openx,z1=2.5,top=5.9,step=0):
    a,b_=openx; wallb(x0,a,RZ,z1,m,FY-step); wallb(b_,x1,RZ,z1,m,FY-step); wallb(x0,x1,z1,top,m,FY-step); shutter(a,b_,z1,sh); box((x0+x1)/2,FY-.06-step,top,x1-x0+.1,.5,.12,trim,.01); box((x0+x1)/2,FY-.04-step,RZ,x1-x0,.06,.42,concrete,.01)
house(4.05,8.9,creamw,shut,(4.75,8.1)); board('nb1',3.5,.55,6.42,2.95,tiltd=84); window(5.4,3.75,.9,1.2,panel); window(7.6,3.75,.9,1.2,panel)
house(-9.4,-3.95,bluew,shut2,(-8.2,-4.8),2.45,6.3); board('nb2',3.4,.55,-6.5,2.92,tiltd=84); window(-5.3,3.8,.9,1.2,teal); window(-7.7,3.8,.9,1.2,teal)
house(8.9,16,pinkw,shut2,(10,14)); house(-17,-9.4,creamw,shut,(-15,-11))
# street things: pipe, meter boxes, pots, crates, bench, wires, bulbs
tube([(4.0,FY-.07,RZ+.3),(4.0,FY-.07,5.8)],.045,concrete); box(4.38,FY-.06,1.2,.3,.12,.42,steel,.01); tube([(4.38,FY-.08,1.62),(4.38,FY-.06,2.9),(4.1,FY-.06,3.3)],.012,dark)
def pot(x,y,s=1):
    lathe([(0,0),(.10*s,0),(.15*s,.22*s),(.17*s,.23*s),(.165*s,.27*s),(.14*s,.27*s),(.13*s,.2*s),(0,.2*s)],mat('terra','#b1552c',.85),x,y,RZ+.18,28); rr=random.Random(int(x*100))
    for i in range(70): 
        a=rr.uniform(0,6.28); q=rr.uniform(.02,.2)*s; dup(lf,(x+q*math.cos(a),y+q*math.sin(a),RZ+.18+rr.uniform(.34,.75)*s),(rr.uniform(-1,1),rr.uniform(-1,1),a),(1.3*s,)*3)
pot(-3.62,-1.55,1.1); pot(3.78,-1.45,1.0); pot(4.22,-1.4,.75)
_ct=CT; CT=RZ+.42                                    # the open sacks stand on the lower step
sack(-2.85,-1.24,.24,.40,'#e8c98a',.010); sack(-2.30,-1.26,.24,.38,'#c98b3a',.011); sack(-1.76,-1.22,.23,.40,'#f3ead6',.009); CT=_ct
for k,(z0,z1,y) in enumerate(((5.6,5.9,-2.4),(5.3,5.75,-2.7),(6.0,5.5,-3.0))): tube([(-14+i*1.4,y,z0+(z1-z0)*i/20-.45*math.sin(math.pi*i/20)) for i in range(21)],.011,dark)
bun=[mat('bn'+c,c,.8,0,Subsurface_Weight=.2) for c in('#e8452c','#f5b90a','#0f7a55','#fbf4e2')]
for i in range(44):
    t=i/43; x=-4.6+9.6*t; z=5.15-.55*4*t*(1-t)*.6-.3*t; y=-1.6-1.5*math.sin(math.pi*t); mesh('bn',[(x-.085,y,z),(x+.085,y,z),(x+.01,y-.03,z-.2)],[(0,1,2)],bun[i%4])
# ── the mini-truck. Origin: rear axle line, road level; heads to +x ──
red=mat('red','#c2281a',.28,0,Coat_Weight=.9); P(red).inputs['Coat Roughness'].default_value=.08; link(red,ramp(red,noise(red,2.5,8,.65),[(.3,'#9c1c12'),(.55,'#c62a1b'),(.8,'#d23626')]),P(red).inputs['Base Color'])
_d=N(red,'ShaderNodeMix',data_type='RGBA'); _g=N(red,'ShaderNodeNewGeometry'); _sp=N(red,'ShaderNodeSeparateXYZ'); link(red,_g.outputs['Position'],_sp.inputs[0]); _mr=N(red,'ShaderNodeMapRange'); _mr.inputs[1].default_value=.75; _mr.inputs[2].default_value=.0; _mr.inputs[3].default_value=0; _mr.inputs[4].default_value=.75; link(red,_sp.outputs[2],_mr.inputs[0]); _mu=N(red,'ShaderNodeMath',operation='MULTIPLY_ADD'); link(red,_mr.outputs[0],_mu.inputs[0]); link(red,ramp(red,noise(red,7,9,.75),[(.35,.1),(.7,1.)]),_mu.inputs[1]); _mu.inputs[2].default_value=.04; link(red,_mu.outputs[0],_d.inputs[0]); _src=P(red).inputs['Base Color'].links[0].from_socket; link(red,_src,_d.inputs[6]); _d.inputs[7].default_value=hexc('#8d7a62'); link(red,_d.outputs[2],P(red).inputs['Base Color']); link(red,ramp(red,noise(red,9,8,.7),[(.35,.22),(.7,.5)]),P(red).inputs['Roughness']); bump(red,noise(red,2.2,3,.5),.12,.006)
yel=mat('yel','#f2b705',.35,0,Coat_Weight=.6); rub=mat('rub','#17171a',.85); bump(rub,noise(rub,40,4),.4,.004); chrome=mat('chrome','#d9dde0',.12,1); lampg=mat('lampg','#f4f7f8',.05,0,Coat_Weight=1); amber=mat('amber','#f08a12',.2,0,Coat_Weight=1); seat=mat('seat','#4a3527',.8)
n0=set(S.objects)
def prism(pts,w,m,y=0,bev=.05):
    n=len(pts); v=[(x,y-w/2,z) for x,z in pts]+[(x,y+w/2,z) for x,z in pts]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=mesh('prism',v,f,m); bpy.context.view_layer.objects.active=o; o.data.validate(); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='ANGLE'; b.angle_limit=math.radians(28)
    for p in o.data.polygons: p.use_smooth=True
    wn=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
W2=.76
cab=prism([(1.52,.40),(1.80,.40),(1.86,.62),(2.02,.74),(2.28,.74),(2.44,.62),(2.50,.40),(2.80,.40),(2.86,.52),(2.88,.98),(2.80,1.10),(2.50,1.74),(2.36,1.84),(1.60,1.86),(1.52,1.78)],1.5,red)
# glass: windscreen, side windows, rear window
def quad(p,m,off=(0,0,0)): return mesh('q',[tuple(a+b for a,b in zip(x,off)) for x in p],[(0,1,2,3)],m)
quad([(2.815,-.66,1.12),(2.815,.66,1.12),(2.545,.62,1.70),(2.545,-.62,1.70)],pglass)
for s_ in(-1,1):
    y=s_*.757; quad([(1.70,y,1.13),(2.70,y,1.13),(2.46,y,1.66),(1.70,y,1.70)],pglass); box(2.16,y,1.12,.035,.012,.58,red,0)
    for x in(1.62,2.62): box(x,y+s_*.001,.62 if x<2 else .78,.007,.008,1.1 if x<2 else .34,dark,0)
    box(1.76,y+s_*.01,.98,.14,.025,.03,chrome,.008); box(2.2,y+s_*.002,.905,1.32,.008,.05,yel,.003)
    lathe([(0,0),(.105,.0),(.105,.03),(.09,.045),(0,.05)],lampg,0,0,0,28).matrix_world  # headlamp
    hl=S.objects[-1] if False else [o for o in S.objects if o not in n0][-1]
    hl.location=(2.86,s_*.52,.78); hl.rotation_euler=(0,math.radians(90),0); rg=lathe([(.10,0),(.128,0),(.128,.03),(.10,.03)],chrome,2.858,s_*.52,.78,28); rg.rotation_euler=(0,math.radians(90),0)
    box(2.86,s_*.69,.70,.05,.09,.10,amber,.012); tube([(2.62,s_*.76,1.2),(2.72,s_*.93,1.28)],.010,dark); box(2.72,s_*.95,1.20,.03,.12,.2,dark,.012)
box(2.90,0,.42,.09,1.56,.14,dark,.03); box(2.885,0,.63,.03,.74,.16,dark,.01)
for k in range(5): box(2.905,0,.645+k*.03,.012,.72,.010,chrome,.002)
img_plane(.42,.11,tex('plate','plate.png',.4),(2.952,0,.49),(math.radians(90),0,math.radians(90)))
for sx in(-.2,.2): tube([(2.80,sx,1.13),(2.68,sx+.33,1.43)],.007,dark)      # wipers
# chassis, bed, painted boards, posts
box(.95,0,.42,3.0,.7,.12,iron,.01); box(.42,0,.58,2.10,1.52,.06,red,.01)
vt=tex('van','van.png',.35,.6)
for s_ in(-1,1): img_plane(2.02,.37,vt,(.42,s_*.783,.835),(math.radians(90),0,0 if s_<0 else math.pi)); box(.42,s_*.76,.63,2.10,.04,.42,red,.008); box(.42,s_*.765,1.05,2.12,.06,.04,yel,.01)
box(1.46,0,.63,.04,1.5,.95,red,.01); tail=box(-.62,0,.63,.04,1.5,.42,red,.01); box(-.625,0,1.05,.06,1.52,.04,yel,.01)
for s_ in(-1,1):
    for x in(-.6,1.44): box(x,s_*.76,.6,.05,.05,.62 if x<0 else 1.2,yel,.008)
    box(-.65,s_*.66,.50,.03,.12,.09,mat('tl','#b3120c',.2,0,Coat_Weight=1),.01)
for k in range(3): box(1.45,0,1.62+k*.0,.04,1.52,.05,yel,.01)
for i in range(9): dup(mgs[i%2],(2.90,-.4+i*.1,1.02-.05*math.sin(math.pi*i/8)),(0,math.radians(90),i),(1.5,)*3)   # marigold on the bonnet
# wheels
WR=.285; wheels=[]
def wheel(x,s_):
    e=E('wh'); e.location=(x,s_*.665,WR); t=lathe([(.16,-.085),(.255,-.085),(.28,-.06),(WR,-.03),(WR,.03),(.28,.06),(.255,.085),(.16,.085)],rub,0,0,0,56); h=lathe([(0,.03),(.05,.035),(.06,.06),(.10,.05),(.13,.02),(.165,.045),(.172,.085),(.16,.088)],mat('rim','#e9d7a4',.4,.2),0,0,0,40); it=[t,h]
    for k in range(5): a=k/5*math.tau; it.append(lathe([(0,.0),(.012,0),(.012,.022),(0,.024)],steel,.095*math.cos(a),.095*math.sin(a),.045,8))
    for k in range(8): a=k/8*math.tau; it.append(box(.145*math.cos(a),.145*math.sin(a),.032,.03,.018,.006,dark,0,a))
    hub=E('hub'); hub.parent=e
    for o in it: o.parent=hub
    e.rotation_euler=(math.radians(90) if s_<0 else math.radians(-90),0,0); wheels.append((hub,s_)); return e
wh=[wheel(x,s_) for x in(.12,2.15) for s_ in(-1,1)]
for s_ in(-1,1):
    for x in(.12,): box(x,s_*.70,.585,.72,.16,.03,dark,.01)
box(.6,-.62,.30,.5,.25,.22,iron,.02)
VAN=E('van'); 
for o in [o for o in S.objects if o not in n0 and o is not VAN and o.parent is None]:
    o.parent=VAN
# cartons on the bed; six of them come down
ct=[tex(n_,n_+'.png',.85) for n_ in('c_atta','c_cheeni','c_dal','c_namak')]; CW,CD,CH=.46,.34,.31; cart=[]
rr=random.Random(4)
def carton(x,y,z,m): o=box(0,0,0,CW,CD,CH,m,.006,rr.uniform(-.06,.06)); o.location=(x,y,z); o.parent=VAN; return o
stay=[carton(.13+i*.49,.40-j*.36,.645+k*CH,ct[(i+j+k)%4]) for k in range(2) for j in range(2) for i in range(3) if (i,j)!=(0,1)]
STOP=3.0; START=-10.2; VY=-3.66
PER=8.0; NC=4                                          # one carton every PER frames
move=[carton(.13,(-.42,.04)[n%2],.645+(1-n//2)*CH,ct[(n*3+1)%4]) for n in range(NC)]
home=[(o.location.copy(),o.rotation_euler[2]) for o in move]
dest=[(.64,-2.02,0),(1.13,-2.00,0),(.65,-2.02,1),(1.12,-2.00,1)]
# ── morning sky and sun ──
def hdri(f,strength,rot=0):
    W=D.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; bg=t.nodes['Background']; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=D.images.load('/home/claude/render/hdri/'+f+'.exr'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,rot); tc=t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength; return W
hdri('city',1.0,.6)
sun=D.lights.new('sun','SUN'); sun.energy=8.5; sun.color=(1,.84,.62); sun.angle=math.radians(.8); so=add(D.objects.new('sun',sun)); so.rotation_euler=Vector((.60,.72,-.62)).to_track_quat('-Z','Y').to_euler()
for x in(-1.6,1.8): bp=D.lights.new('b','POINT'); bp.energy=38; bp.color=(1,.72,.42); bp.shadow_soft_size=.12; add(D.objects.new('b',bp)).location=(x,.5,2.7)
for o in list(S.objects): 
    if o.name.startswith('gob'): D.objects.remove(o)
S.view_settings.exposure=.22; C.caustics_reflective=False
exec(open('rb.py').read())
CAST.update(helper=('Wood_Male_01',None,None),loader=('Male_Adult_17',None,None),owner=('Business_Male_06',(.80,.71,.63),None),lady=('Male_Adult_15',None,None))
# standing in the shop: the owner behind his counter, a customer in front of it
person('owner',dict(at=(-.62,1.22,0),turn=.32,hands=((-.93,.72,1.055),(-.40,.70,1.055)),grip=(P3(0,0,-1),P3(0,0,-1)),belly=.035,sleeve=1,look=(-.35,.10)),cloth=('kurta',),long=True,seed=3)
person('lady',dict(at=(-1.42,-.52,0),turn=2.75,h=1.70,hands=(None,(-1.17,-.02,1.06)),grip=(None,P3(0,0,-1)),look=(-.15,.05)),'woman')
ez=lambda u:max(0,min(1,u)); smooth=lambda u:(lambda t:t*t*t*(t*(t*6-15)+10))(ez(u))
ARR=30; SET=35; NF=SET+round(NC*PER)+7                 # drives in, settles on its springs, then the cartons are handed down
HAND=Vector((2.10,-2.86,RZ+1.34))                      # where one man's hands meet the other's
def vanx(i): u=ez(i/ARR); return START+(STOP-START)*(1-(1-u)**2.2)
def key(ts,t):                                        # smooth path through (time, value) keys
    for (a,p),(b_,q) in zip(ts,ts[1:]):
        if t<=b_: u=smooth((t-a)/(b_-a)) if b_>a else 1; return tuple(x+(y-x)*u for x,y in zip(p,q))
    return ts[-1][1]
def cart_at(n,i):                                     # carton n: on the truck → lifted → handed over → carried → put down
    t=(i-SET-3)/PER-n; l,r0=home[n]; w0=(STOP+l.x,VY+l.y,RZ+l.z,r0); d=dest[n]; w1=(d[0],d[1],RZ+.182+d[2]*CH,(d[2]*.10-.05)); hz=(HAND.x,HAND.y,HAND.z-.12,-.55); mid=(1.40,-2.90,max(RZ+1.10,w1[2]+.10),-.2)
    k=[(0,w0),(.22,(w0[0]-.05,w0[1]+.05,w0[2]+.24,r0)),(.62,hz),(.72,hz),(1.05,mid),(1.42,(w1[0],w1[1],w1[2]+.06,w1[3])),(1.5,w1)]; return key(k,t) if t>0 else w0, t
def grip2(c,out,z=.10):                               # both palms on the two ends of a carton
    x,y,zc,r=c; ax=Vector((math.cos(r),math.sin(r),0)); p=Vector((x,y,zc+z)); a=p-ax*(CW/2+.035); b_=p+ax*(CW/2+.035); return (a,b_,ax)
def helper(i):                                        # on the truck bed; braced on the cartons while it moves
    x=vanx(min(i,SET)); base=(x-.36,VY+.10,RZ+.645); t=(i-SET-3)/PER; n=int(math.floor(t)); f=t-n; rest=((x+.02,VY+.20,RZ+1.33),(x+.02,VY-.14,RZ+1.33)); lk=(-.5,.05)
    if i<=SET or n>=NC and f>.0 or t<0: 
        rl=i>SET and t>=NC; return dict(at=base,turn=math.pi/2+(-.35 if rl else 0),bend=.10 if not rl else 0,hands=rest if not rl else ((x-.62,VY-.22,RZ+1.42),None),look=lk,feet=[(base[0],base[1]+.15,base[2]),(base[0]-.02,base[1]-.15,base[2])],squat=.06)
    c,_=cart_at(n,i); u=key([(0,(0,)),(.2,(0,)),(.62,(1,)),(.72,(1,)),(1,(0,))],f)[0]; a,b_,ax=grip2(c,1); turn=math.pi/2-u*2.05; g=1 if f<.72 else 1-smooth((f-.72)/.28)
    nx,_=cart_at(min(n+1,NC-1),i); p,q,_=grip2(nx,1); near=lambda v,w:tuple(v[k]*g+w[k]*(1-g) for k in range(3)); R_=PP.rz(turn); left=(a,b_) if (PP.np.array(a)-PP.np.array(base))@R_[:,0]<(PP.np.array(b_)-PP.np.array(base))@R_[:,0] else (b_,a); nl=(p,q) if (PP.np.array(p)-PP.np.array(base))@PP.rz(math.pi/2)[:,0]<(PP.np.array(q)-PP.np.array(base))@PP.rz(math.pi/2)[:,0] else (q,p)
    low=key([(0,(.5,)),(.22,(.32,)),(.62,(.42,)),(.72,(.38,)),(1,(.45,))],f)[0]; return dict(at=base,turn=turn,bend=low,squat=.12+.25*u,hands=(near(left[0],nl[0]),near(left[1],nl[1])),grip=(P3(*(R_@PP.V(1,0,0))),P3(*(R_@PP.V(-1,0,0)))),look=(0,.25),feet=[(base[0]+.02*u,base[1]+.15,base[2]),(base[0]-.10*u,base[1]-.17,base[2])])
def loader(i):                                        # on the footpath: waits, takes the carton, turns, stacks it
    FP=RZ+.182; base=(1.60,-2.38,FP); ft=[(1.45,-2.44,FP),(1.75,-2.30,FP)]; t=(i-SET-3)/PER-.5; n=int(math.floor(t)); f=t-n; dot=lambda p,R_:(PP.np.array(p)-PP.np.array(base))@R_[:,0]
    pal=lambda R_:(P3(*(R_@PP.V(1,0,0))),P3(*(R_@PP.V(-1,0,0)))); side=lambda a,b_,R_:(a,b_) if dot(a,R_)<dot(b_,R_) else (b_,a)
    if i<SET: x=vanx(i); return dict(at=base,turn=.15+.7*smooth(i/SET),bend=0,hem=-.02,look=(max(-1.0,min(.7,(x-1.6)*.12)),0),feet=ft)
    if n<0: q=smooth((i-SET)/6); return dict(at=base,turn=.85,bend=.05*q,hem=-.02,hands=((1.86,-2.76,RZ+.95+.28*q),(2.02,-2.56,RZ+.95+.28*q)),look=(.1,-.15),feet=ft)
    if n>=NC: q=smooth(f/.5) if n==NC else 1; return dict(at=base,turn=-1.6+1.75*q,bend=.25*(1-q),hem=-.02,look=(-.5*q,.12),feet=ft)
    c,_=cart_at(n,i); a,b_,ax=grip2(c,1); u=key([(0,(0,)),(.24,(0,)),(.92,(1,)),(1.0,(1,))],f)[0]; free=1
    turn=.85-u*2.99; R_=PP.rz(turn); L_=side(a,b_,R_); low=u**2*(.95-.35*dest[n][2])+.06
    if f<.13 and n>0:                                     # coming back up from the last carton
        q=smooth(f/.13); p0,p1,_=grip2((*dest[n-1][:2],FP+dest[n-1][2]*CH,-.05),1); turn=-2.14+2.99*q; R_=PP.rz(turn); S0=side(p0,p1,PP.rz(-2.14)); L0=side(a,b_,PP.rz(.85)); L_=[tuple(S0[j][k]*(1-q)+L0[j][k]*q for k in range(3)) for j in(0,1)]; low=.9*(1-q)+.06; u=1-q
    sh=u*(.30 if (n-(1 if f<.13 and n>0 else 0))%2==0 else .14); return dict(at=(1.60-sh,-2.38+.04*u,FP),turn=turn,bend=low,hem=-.02,squat=u**2*(.50-.2*dest[n][2]),hands=(tuple(L_[0]),tuple(L_[1])),grip=pal(R_),look=(0,.3*u-.1),feet=[(1.45-sh,-2.44+.05*u,FP),(1.75-sh,-2.30-.04*u,FP)])
def people(i):
    person('helper',helper(i),cloth=('check',),seed=1); person('loader',loader(i),cloth=('vest',),kind='lungi',seed=2)
    for o in PEOPLE['helper']+PEOPLE['loader']: pass
def pose(i):
    u=ez(i/ARR); x=vanx(i); VAN.location=(x,VY,RZ); dip=.9*math.sin(math.pi*ez((u-.45)/.55))**2 if u<1 else -1.0*math.exp(-(i-ARR)/2.6)*math.sin((i-ARR)*1.1); VAN.rotation_euler=(0,math.radians(dip),0)
    for h,s_ in wheels: h.rotation_euler=(0,0,(-x if s_<0 else x)/WR)
    for n_,(o,(l,r0)) in enumerate(zip(move,home)):
        c,t=cart_at(n_,i)
        if t<=0: o.location=l; o.rotation_euler=(0,0,r0)
        else: o.location=Vector(c[:3])-Vector((STOP,VY,RZ)); o.rotation_euler=(0,0,c[3])
MV=[VAN]+move+[h for h,_ in wheels]
for i in range(NF+1):
    pose(i)
    for o in MV: o.keyframe_insert('location',frame=i); o.keyframe_insert('rotation_euler',frame=i)
for o in MV:
    act=o.animation_data.action
    try: fc=act.fcurves
    except AttributeError: fc=act.layers[0].strips[0].channelbags[0].fcurves
    for c in fc:
        for k in c.keyframe_points: k.interpolation='LINEAR'
S.render.use_motion_blur=True; S.render.motion_blur_shutter=.45; S.frame_start=0; S.frame_end=NF
look((.75,-12.4,1.70),(1.45,-1,1.98),30.5,11,(1,-2.4,1.2)); SUN=Vector((.60,.72,-.62))
_r0=render
def render(path,w,h,spp,alpha=False): _r0(path,round(w*Q),round(h*Q),spp,alpha)
Q=1
def crop(objs,w,h,pad=14):
    bpy.context.view_layer.update(); q=[]
    for o in objs:
        if o.type not in('MESH','CURVE'): continue
        for c in o.bound_box:
            p=o.matrix_world@Vector(c); 
            for g in(p,p+SUN*((p.z-RZ-.15)/.62)): v=world_to_camera_view(S,co,Vector((g.x,min(g.y,-1.0),g.z))); q.append((v.x*w,(1-v.y)*h))
    x0,x1=min(a for a,_ in q)-pad,max(a for a,_ in q)+pad; y0,y1=min(a for _,a in q)-pad,max(a for _,a in q)+pad; return [int(max(0,x0)),int(max(0,y0)),int(min(w,x1+1)),int(min(h,y1+1))]
def px(p): v=world_to_camera_view(S,co,Vector(p)); return v.x*1600,(1-v.y)*900
S.render.resolution_x,S.render.resolution_y=1600,900; bpy.context.view_layer.update(); _q=[px(p) for p in((.30,-2.0,RZ),(4.35,-4.5,RZ+.2),(2.6,-3.6,RZ+2.45),(.4,-3.2,RZ))]; UBOX=[int(min(a for a,_ in _q))-10,int(min(b for _,b in _q)),int(max(a for a,_ in _q))+10,int(max(b for _,b in _q))+34]
if __name__=='__main__':
    w,h=1600,900; Q=float(os.environ.get('Q','1')); mode,spp,thr=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); C.adaptive_threshold=thr; OUT='/home/claude/render/out2/'; IJ=OUT+'gali.json'; info=json.load(open(IJ)) if os.path.exists(IJ) else {'w':w,'h':h,'f':{}}
    kids=[o for o in S.objects if o.parent is VAN or o.parent in wh or (o.parent and o.parent.parent in wh)]; r=S.render
    if mode=='plate':
        S.frame_set(0); people(0); show(kids+PEOPLE['helper'],False); r.use_motion_blur=False; t=time.time(); render(OUT+(sys.argv[4] if len(sys.argv)>4 else 'G_plate.png'),w,h,spp); print('PLATE',time.time()-t,flush=True); sys.exit()
    r.resolution_x=w; r.resolution_y=h
    for k in [int(v) for v in sys.argv[4].split(',')]:
        f=OUT+f'G{k:02d}.png'; t=time.time(); people(k); S.frame_set(k); pp=PEOPLE['helper']+PEOPLE['loader']
        for o in PEOPLE['helper']:                    # he moves with the truck, so he blurs with it
            if k<=SET:
                bx=o.location.x
                for j in(k-1,k,k+1): o.location.x=bx+vanx(max(0,j))-vanx(k); o.keyframe_insert('location',frame=j)
                o.location.x=bx
        S.frame_set(k)
        if k<=SET:
            r.resolution_x=w; r.resolution_y=h; a=crop(kids+PEOPLE['helper'],w,h); S.frame_set(max(0,k-1)); b=crop(kids,w,h); c=[min(a[0],(a[0]+b[0])//2),min(a[1],b[1]),max(a[2],(a[2]+b[2])//2),max(a[3],b[3])]
            if c[2]-c[0]<24: print('off',k); continue
            e_=crop(PEOPLE['loader'],w,h); c=[min(c[0],e_[0]),min(c[1],e_[1]),max(c[2],e_[2]),max(c[3],e_[3])] if k>0 else c
        else: c=[max(0,crop(PEOPLE['loader'],w,h)[0]-190),0,0,0]; c=UBOX
        r.use_motion_blur=k<SET; S.frame_set(k); info=json.load(open(IJ)) if os.path.exists(IJ) else info; info['f'][str(k)]=c; json.dump(info,open(IJ,'w'))
        r.use_border=True; r.use_crop_to_border=True; r.border_min_x=c[0]/w; r.border_max_x=c[2]/w; r.border_min_y=1-c[3]/h; r.border_max_y=1-c[1]/h
        render(f,w,h,spp); print('FR',k,c,round(time.time()-t,1),flush=True)
