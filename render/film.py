# the shop film: ray-traced frames plus a depth picture for each, so the frames between them can be re-projected exactly (tween.py)
exec(open('shop.py').read()); import time
O='/home/claude/render/out2/'; os.makedirs(O,exist_ok=True)
for g in('goods2','goods3','coins2'): show(GROUP[g],False)
bpy.context.view_layer.update(); par(GROUP['goods1'],pL); par(GROUP['coins1'],pR); tilt(6); W0,H0=1600,900
dm=D.materials.new('depth'); dm.use_nodes=True; nt=dm.node_tree; nt.nodes.clear(); a=nt.nodes.new('ShaderNodeCameraData'); e=nt.nodes.new('ShaderNodeEmission'); q=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs['View Z Depth'],e.inputs['Color']); nt.links.new(e.outputs[0],q.inputs[0]); VL=bpy.context.view_layer
CAMS={}
for i in range(65): at(i/16); VL.update(); CAMS[i]=dict(M=[list(r) for r in co.matrix_world],lens=cam.lens)
json.dump(CAMS,open(O+'cams.json','w'))
L=[0,16,64,48,32,6,10,22,26,38,42,54,58] if len(sys.argv)<2 else [int(v) for v in sys.argv[1].split(',')]
for i in L:
    t=time.time(); at(i/16); key=i%16==0
    if not os.path.exists(O+f'{i:02d}.png'): C.adaptive_threshold=.05 if key else .08; render(O+f'{i:02d}.png',W0,H0,28 if key else 14)
    if not os.path.exists(O+f'{i:02d}.exr'):
        VL.material_override=dm; cam.dof.use_dof=False; C.use_denoising=False; C.samples=1; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_mode='RGB'; S.render.image_settings.color_depth='32'; S.render.filepath=O+f'{i:02d}.exr'; vt_=S.view_settings.view_transform; bpy.ops.render.render(write_still=True); VL.material_override=None; C.use_denoising=True; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_depth='8'
    print('FR',i,round(time.time()-t,1),flush=True)
