# fills the frames between ray-traced ones by moving pixels along the camera motion (optical flow, both ways)
import cv2,os,numpy as np
O='/home/claude/render/out/'; f=lambda i:O+(f'K{i/16:.4f}.png' if i%16==0 else f'F{i/16:.4f}.png')
have=[i for i in range(65) if os.path.exists(f(i)) and cv2.imread(f(i)) is not None]; print('traced',have)
W,H=1120,630; dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); os.makedirs(O+'t',exist_ok=True)
def ease(p): s=int(min(p,3.9999)); u=p-s; return s+u*u*u*(u*(u*6-15)+10)
def flow(a,b):
    # start from the big camera move (feature-matched homography), then refine
    o=cv2.SIFT_create(4000); ka,da=o.detectAndCompute(a,None); kb,db=o.detectAndCompute(b,None); m=[x for x,y in cv2.BFMatcher().knnMatch(da,db,k=2) if x.distance<.72*y.distance]
    M,_=cv2.findHomography(np.float32([ka[x.queryIdx].pt for x in m]),np.float32([kb[x.trainIdx].pt for x in m]),cv2.RANSAC,6)
    q=M@np.stack([X.ravel(),Y.ravel(),np.ones(W*H)]).astype(np.float64); init=np.dstack([(q[0]/q[2]).reshape(H,W)-X,(q[1]/q[2]).reshape(H,W)-Y]).astype(np.float32)
    bw=cv2.remap(b,X+init[...,0],Y+init[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); r=dis.calc(a,bw,None); return init+r
for a,b in zip(have,have[1:]):
    if b-a<2: continue
    A,B=[cv2.resize(cv2.imread(f(i)),(W,H),interpolation=cv2.INTER_AREA) for i in(a,b)]; ga,gb=[cv2.cvtColor(i,cv2.COLOR_BGR2GRAY) for i in(A,B)]; ab,ba=flow(ga,gb),flow(gb,ga)
    for i in range(a+1,b):
        t=(ease(i/16)-ease(a/16))/(ease(b/16)-ease(a/16))
        # flow seen from the middle frame
        fa=-(1-t)*t*ab+t*t*ba; fb=(1-t)**2*ab-t*(1-t)*ba
        wa=cv2.remap(A,X+fa[...,0],Y+fa[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); wb=cv2.remap(B,X+fb[...,0],Y+fb[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        cv2.imwrite(O+f't/{i:02d}.png',cv2.addWeighted(wa,float(1-t),wb,float(t),0))
