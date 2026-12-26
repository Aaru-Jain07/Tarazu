import bpy,glob,numpy as np
for f in glob.glob('/home/claude/render/out2/*.exr'):
    i=bpy.data.images.load(f); i.colorspace_settings.name='Non-Color'; w,h=i.size; a=np.empty(w*h*i.channels,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,-1)[::-1,:,0]; np.save(f[:-4]+'.npy',a); print(f[-6:],a.min(),np.median(a),a.max())
