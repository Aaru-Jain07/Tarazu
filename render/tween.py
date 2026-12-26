# fills the frames between ray-traced ones exactly: every pixel's depth is known, so it is moved in 3D to where the new camera sees it
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2,json,sys,numpy as np
O='/home/claude/render/out2/'; CA=json.load(open(O+'cams.json')); have=[i for i in range(65) if os.path.exists(O+f'{i:02d}.png') and os.path.exists(O+f'{i:02d}.exr')]; os.makedirs(O+'t',exist_ok=True)
W,H=1600,900; X,Y=np.meshgrid(np.arange(W,dtype=np.float32)+.5,np.arange(H,dtype=np.float32)+.5)
def cam(i): c=CA[str(i)]; M=np.array(c['M']); return M[:3,:3],M[:3,3],c['lens']/36*W
def lift(i,x,y,z): R,t,f=cam(i); p=np.stack([(x-W/2)/f*z,-(y-H/2)/f*z,-z],-1); return p@R.T.astype(np.float32)+t.astype(np.float32)
def proj(i,P): R,t,f=cam(i); q=(P-t.astype(np.float32))@R.astype(np.float32); z=np.maximum(-q[...,2],1e-4); return q[...,0]/z*f+W/2,-q[...,1]/z*f+H/2,-q[...,2]
def depth(i): return np.minimum(np.load(O+f'{i:02d}.npy'),60)
def splat(src,D,i):
    x,y,z=proj(i,lift(src,X,Y,D)); ok=z>.03; x,y,z=x[ok],y[ok],z[ok]; out=np.full(W*H,np.inf,np.float32)
    for dx in(-.5,.5):
        for dy in(-.5,.5):
            u=np.floor(x+dx).astype(int); v=np.floor(y+dy).astype(int); k=(u>=0)&(u<W)&(v>=0)&(v<H); np.minimum.at(out,v[k]*W+u[k],z[k])
    return out.reshape(H,W)
for a,b in zip(have,have[1:]):
    A,B=cv2.imread(O+f'{a:02d}.png').astype(np.float32),cv2.imread(O+f'{b:02d}.png').astype(np.float32); Da,Db=depth(a),depth(b); Ca,Cb=cam(a)[1],cam(b)[1]
    for i in range(a+1,b):
        d=np.minimum(splat(a,Da,i),splat(b,Db,i)); hole=~np.isfinite(d); d[hole]=0; m=cv2.dilate(d,np.ones((3,3))); d=np.where(hole,m,d)
        for _ in range(60):
            h=d<=0
            if not h.any(): break
            d=np.where(h,cv2.dilate(d,np.ones((5,5))),d)
        P=lift(i,X,Y,d); acc=0; wt=0; c=cam(i)[1]; da,db=np.linalg.norm(c-Ca)+1e-6,np.linalg.norm(c-Cb)+1e-6; ra=db/(da+db)
        for src,I,D,w in((a,A,Da,ra),(b,B,Db,1-ra)):
            x,y,z=proj(src,P); mx,my=(x-.5).astype(np.float32),(y-.5).astype(np.float32); im=cv2.remap(I,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); ds=cv2.remap(D,mx,my,cv2.INTER_NEAREST,borderValue=0)
            inn=(x>0)&(x<W)&(y>0)&(y<H)&(z>.03); vis=np.clip(1-(np.abs(ds-z)/z-.012)/.02,0,1)*inn; q=(cv2.GaussianBlur(vis.astype(np.float32),(0,0),1.2)*np.minimum(1,vis+.0)*(w**2)+1e-5*inn*w+1e-9)[...,None]; acc=acc+im*q; wt=wt+q
        cv2.imwrite(O+f't/{i:02d}.png',np.clip(acc/wt,0,255).astype(np.uint8))
    print(a,b,flush=True)
