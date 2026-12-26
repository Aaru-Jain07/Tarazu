exec(open('shop.py').read()); import time
OUT='/home/claude/render/out2/'; tilt(0); bpy.context.view_layer.update()
LAY={'beam':bm,'panL':oL,'panR':oR,**GROUP}; allm=[o for o in S.objects if o.type in('MESH','CURVE')]; info={}
def proj(p,w,h): c=world_to_camera_view(S,co,Vector(p)); return [c.x*w,(1-c.y)*h]
def doset(name,setcam,w,h,spp,lspp):
    setcam(); S.render.resolution_x=w; S.render.resolution_y=h; bpy.context.view_layer.update(); C.adaptive_threshold=.03
    I={'w':w,'h':h,'pivot':proj(PIV,w,h),'layers':{}}
    for s,k in((-1,'hookL'),(1,'hookR')): I[k]=proj((PIV[0]+s*L,SY,PIV[2]-.026),w,h)
    I['panL']=proj(cL,w,h); I['panR']=proj(cR,w,h); I['rim']=abs(proj((cL[0]+.112,SY,cL[2]),w,h)[0]-I['panL'][0])
    t=time.time()
    for g in LAY.values(): show(g,False)
    S.render.use_border=False; render(OUT+name+'_plate.png',w,h,spp); print('PLATE',name,time.time()-t,flush=True)
    vis={o:o.visible_camera for o in allm}
    for o in allm: o.visible_camera=False
    for n,g in LAY.items():
        t=time.time(); show(g,True)
        for o in g: o.visible_camera=True
        pts=[proj(o.matrix_world@Vector(c),w,h) for o in g for c in o.bound_box]; x0,x1=min(p[0] for p in pts)-6,max(p[0] for p in pts)+6; y0,y1=min(p[1] for p in pts)-6,max(p[1] for p in pts)+6
        x0,y0,x1,y1=[int(v) for v in(max(0,x0),max(0,y0),min(w,x1+1),min(h,y1+1))]
        r=S.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=x0/w; r.border_max_x=x1/w; r.border_min_y=1-y1/h; r.border_max_y=1-y0/h
        render(OUT+f'{name}_{n}.png',w,h,lspp,True); I['layers'][n]=[x0,y0]; print('LAYER',name,n,time.time()-t,flush=True)
        for o in g: o.visible_camera=False
        show(g,False)
    for o,v in vis.items(): o.visible_camera=v
    S.render.use_border=False; info[name]=I; json.dump(info,open(OUT+'info.json','w'))
doset('hero',lambda:at(0),1920,1080,36,64)
doset('dock',lambda:look((SX,SY-2.0,1.385),(SX,SY,1.285),50,2.4,(SX,SY,1.3)),1200,620,32,64)
