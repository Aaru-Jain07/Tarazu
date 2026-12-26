# street renders → web pictures: every changed part is laid on the street picture, graded together, then cut out with soft edges
import cv2, json, os, sys, numpy as np
from PIL import Image
SET=35; O='/home/claude/render/out2/'; W=sys.argv[1]+'/web/'; os.makedirs(W+'film/gali2',exist_ok=True); [os.remove(W+'film/gali2/'+f) for f in os.listdir(W+'film/gali2')]; I=json.load(open(O+'gali.json'))
def grade(im):
    im=cv2.addWeighted(im,1.3,cv2.GaussianBlur(im,(0,0),1.0),-.3,0)
    s=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); b=cv2.GaussianBlur(cv2.subtract(s,(205,205,205,0)),(0,0),9); return cv2.addWeighted(im,1,cv2.resize(b,(im.shape[1],im.shape[0])),.8,0)
P=cv2.imread(O+'G_plate.png'); h,w=P.shape[:2]; Q=w/1600; I0=I; I={**I,'f':{k:[round(v*Q) for v in b] for k,b in I['f'].items()}}; save=lambda a,f,q:Image.fromarray(a).save(f,quality=q,method=5); save(cv2.cvtColor(grade(P),cv2.COLOR_BGR2RGB),W+'film/gali2/plate.webp',84)
def mask(b,e=14):
    x0,y0,x1,y1=b; m=np.full((y1-y0,x1-x0),255,np.uint8); r=cv2.copyMakeBorder(m,1,1,1,1,cv2.BORDER_CONSTANT,value=0); d=cv2.distanceTransform(r,cv2.DIST_C,3)[1:-1,1:-1]; a=np.clip(d/e,0,1)
    X=np.arange(x1-x0)[None]; Y=np.arange(y1-y0)[:,None]
    f=lambda i,n,lo,hi:np.minimum(1 if lo else np.clip((i+1)/e,0,1),1 if hi else np.clip((n-i)/e,0,1)); a=np.minimum(f(X,x1-x0,x0==0,x1==w)*np.ones_like(a),f(Y,y1-y0,y0==0,y1==h)*np.ones_like(a)); return a
base=P.copy()
def lay(on,k):
    b=I['f'][str(k)]; c=cv2.imread(O+f'G{k:02d}.png'); a=mask(b)[...,None]; x0,y0,x1,y1=b; c=cv2.resize(c,(x1-x0,y1-y0)) if c.shape[:2]!=(y1-y0,x1-x0) else c; o=on.copy(); o[y0:y1,x0:x1]=(on[y0:y1,x0:x1]*(1-a)+c*a).astype(np.uint8); return o
ks=sorted(int(k) for k in I['f'] if os.path.exists(O+f'G{int(k):02d}.png')); still=lay(P,SET)
for k in ks:
    im=grade(lay(P if k<=SET else still,k)); x0,y0,x1,y1=I['f'][str(k)]; a=(mask(I['f'][str(k)])*255).astype(np.uint8); save(np.dstack([cv2.cvtColor(im[y0:y1,x0:x1],cv2.COLOR_BGR2RGB),a]),W+f'film/gali2/{k:02d}.webp',74 if k!=SET else 82)
info={'w':1600,'h':900,'first':ks[0],'set':SET,'end':ks[-1],'focus':[I.get('fx',800),I.get('fy',700)],'f':{k:[round(v/Q,2) for v in I['f'][str(k)]] for k in ks}}
open(W+'js/gali-info.js','w').write('// Where each changed part sits in the street picture (written by render/pack_gali.py)\nexport const G = '+json.dumps(info,separators=(',',':'))+';\n'); print(len(ks),sum(os.path.getsize(W+'film/gali2/'+f) for f in os.listdir(W+'film/gali2'))//1024,'KB')
