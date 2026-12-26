# reads a rigged person (Microsoft Rocketbox, MIT) once and keeps mesh, weights, bones and textures as plain arrays
import bpy,sys,numpy as np,glob,os
from PIL import Image
R='/home/claude/scan/rb/Assets/Avatars/'; O='/home/claude/render/ppl/'; os.makedirs(O,exist_ok=True)
for n in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); d=glob.glob(R+'*/'+n)[0]; f=glob.glob(d+'/Export/*.fbx')[0]
    try: bpy.ops.wm.fbx_import(filepath=f)
    except Exception as e: print('alt',e); bpy.ops.import_scene.fbx(filepath=f)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; ms=[o for o in bpy.data.objects if o.type=='MESH']; print(n,[(o.name,len(o.data.vertices),[m.name for m in o.data.materials]) for o in ms],arm.scale[:],arm.rotation_euler[:])
    o=max(ms,key=lambda o:len(o.data.vertices)); bpy.context.view_layer.update(); me=o.data; W=np.array(o.matrix_world); co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)@W[:3,:3].T+W[:3,3]
    me.calc_loop_triangles(); T=len(me.loop_triangles); tv=np.empty(T*3,int); tl=np.empty(T*3,int); tm=np.empty(T,int); me.loop_triangles.foreach_get('vertices',tv); me.loop_triangles.foreach_get('loops',tl); me.loop_triangles.foreach_get('material_index',tm); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[tl]
    A=np.array(arm.matrix_world); names=[b.name for b in arm.data.bones]; H=np.array([(A@np.array([*b.head_local,1]))[:3] for b in arm.data.bones]); par=np.array([names.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]); w=np.zeros((len(co),len(names)),np.float32); g={v.index:v.name for v in o.vertex_groups}
    for v in me.vertices:
        for e in v.groups:
            if g[e.group] in names: w[v.index,names.index(g[e.group])]=e.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-6); print('z',co.min(0),co.max(0)); print([(b,H[i].round(3).tolist()) for i,b in enumerate(names) if any(k in b for k in('Pelvis','Spine','Neck','Head','Clav','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe','Finger0','Finger2','Finger4'))] if n==sys.argv[1] else '')
    np.savez(O+n,co=co,tv=tv.reshape(-1,3),uv=uv,tm=tm,mats=[m.name for m in me.materials],names=names,H=H,par=par,w=w)
    for t in glob.glob(d+'/Textures/*.tga'): i=Image.open(t); print(os.path.basename(t),i.size,i.mode); i.save(O+n+'_'+os.path.basename(t).split('_',1)[1][:-4]+'.png',compress_level=1)
