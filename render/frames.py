exec(open('shop.py').read()); import time
for g in('goods2','goods3','coins2'): show(GROUP[g],False)
bpy.context.view_layer.update(); par(GROUP['goods1'],pL); par(GROUP['coins1'],pR); T0=6; tilt(T0)
w,spp,thr=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]); C.adaptive_threshold=thr
for k in sys.argv[4].split(','):
    k=float(k); f=f'/home/claude/render/out/{sys.argv[5]}{k:.4f}.png'
    if os.path.exists(f): continue
    t=time.time(); at(k); render(f,w,round(w*9/16),spp); print('KEY',k,round(time.time()-t,1),flush=True)
