# renders → web pictures (light bloom + grade for the opaque ones), and the JS file with the scale's joints
import cv2,json,glob,os,numpy as np
from PIL import Image
OUT='/home/claude/render/out2/'; W='/home/claude/tarazu_repo/web/film/'
def grade(im):
    s=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); hi=cv2.subtract(s,(205,205,205,0)); b=cv2.GaussianBlur(hi,(0,0),9); b=cv2.resize(b,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_LINEAR); return cv2.addWeighted(im,1,b,.9,0)
def web(src,dst,w=None,q=80,bloom=True):
    im=cv2.imread(src,cv2.IMREAD_UNCHANGED)
    if im.shape[2]==4: Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)).save(dst,quality=88,method=5); return
    if w and im.shape[1]!=w: im=cv2.resize(im,(w,round(w*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA)
    if bloom: im=grade(im)
    Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)).save(dst,quality=q,method=5)
for f in glob.glob(OUT+'hero_*.png')+glob.glob(OUT+'dock_*.png'): web(f,W+os.path.basename(f)[:-4]+'.webp',q=84)
def crisp(im): return cv2.addWeighted(im,1.35,cv2.GaussianBlur(im,(0,0),1.0),-.35,0)
for i in range(65):
    f=OUT+f'{i:02d}.png'; f=f if os.path.exists(f) else OUT+f't/{i:02d}.png'
    if os.path.exists(f): im=crisp(grade(cv2.imread(f))); Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)).save(W+f'f{i:02d}.webp',quality=82 if i%16==0 else 70,method=5)
info=json.load(open(OUT+'info.json')); r=lambda o:{k:r(v) for k,v in o.items()} if isinstance(o,dict) else [round(x,2) for x in o] if isinstance(o,list) else round(o,2)
open('/home/claude/tarazu_repo/web/js/film-info.js','w').write('// Where the ray-traced scale parts sit in their pictures (written by render/pack.py)\nexport const INFO = '+json.dumps(r(info))+';\n')
print(sum(os.path.getsize(f) for f in glob.glob(W+'*'))//1024,'KB',len(glob.glob(W+'f*.webp')),'frames')
