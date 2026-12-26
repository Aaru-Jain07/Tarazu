# Realistic people: rigged scans from Microsoft Rocketbox (MIT), posed here bone by bone. A person faces -y at turn 0. Metres.
import numpy as np, math
from PIL import Image as PImg
import people as PP
PD='/home/claude/render/ppl/'; _RB={}; PEOPLE={}
P3=lambda *a:PP.nrm(np.array(a,float))
def _align(a,b):
    a,b=PP.nrm(a),PP.nrm(b); v=np.cross(a,b); c=a@b
    if c<-.9999: return -np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def _axis(u,a): u=PP.nrm(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def _tone(src,dst,k):                       # warmer, deeper skin; cloth and hair are left alone
    if os.path.exists(dst): return
    a=np.asarray(PImg.open(src).convert('RGB')).astype(np.float32)/255; r,g,b=a[...,0],a[...,1],a[...,2]; hot=np.clip((r-b)/.10,0,1)*np.clip((r-g+.01)/.05,0,1)*np.clip((r-.16)/.18,0,1); import cv2; hot=cv2.GaussianBlur(hot,(0,0),2)[...,None]; PImg.fromarray((np.clip(a*(1-hot)+a*np.array(k)*hot,0,1)*255).astype(np.uint8)).save(dst,compress_level=1)
def load(n,tone=None,cloth=None):
    key=(n,str(tone),str(cloth))
    if key in _RB: return _RB[key]
    z=dict(np.load(PD+n+'.npz',allow_pickle=True)); z['ix']={str(b).replace('Bip01 ',''):i for i,b in enumerate(z['names'])}; mats=[]
    for m in z['mats']:
        part=str(m).split('_')[1]; op=part=='opacity'; f=PD+n+'_'+part+'_color.png'
        if tone and not op: t=PD+n+'_'+part+'_t%d.png'%int(sum(tone)*1000); _tone(f,t,tone); f=t
        q=mat(n+part,'#fff',.6); ti=N(q,'ShaderNodeTexImage'); ti.image=D.images.load(f); out=ti.outputs[0]
        if cloth and part=='body':           # dye the cloth, keep its folds and the skin
            hs=N(q,'ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value=cloth[0]; hs.inputs['Saturation'].default_value=cloth[1]; hs.inputs['Value'].default_value=cloth[2]; link(q,out,hs.inputs['Color']); out=hs.outputs[0]
        link(q,out,P(q).inputs['Base Color'])
        if op: link(q,ti.outputs[1],P(q).inputs['Alpha'])
        else:
            nt=N(q,'ShaderNodeTexImage'); nt.image=D.images.load(PD+n+'_'+part+'_normal.png'); nt.image.colorspace_settings.name='Non-Color'; nm=N(q,'ShaderNodeNormalMap'); nm.inputs[0].default_value=1.0; link(q,nt.outputs[0],nm.inputs[1]); bp=N(q,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.0006; link(q,noise(q,520 if part=='body' else 900,2),bp.inputs['Height']); link(q,nm.outputs[0],bp.inputs['Normal']); link(q,bp.outputs[0],P(q).inputs['Normal'])
            sp=N(q,'ShaderNodeTexImage'); sp.image=D.images.load(PD+n+'_'+part+'_specular.png'); sp.image.colorspace_settings.name='Non-Color'; lo=.40 if part=='head' else .62; mr=N(q,'ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.86; mr.inputs[4].default_value=lo; link(q,sp.outputs[0],mr.inputs[0]); link(q,mr.outputs[0],P(q).inputs['Roughness'])
            if part=='head': P(q).inputs['Subsurface Weight'].default_value=.10; P(q).inputs['Subsurface Radius'].default_value=(.010,.004,.002)
            else: P(q).inputs['Sheen Weight'].default_value=.15
        mats.append(q)
    z['bm']=mats; _RB[key]=z; return z
def solve(z,p):
    ix,Hd,par=z['ix'],z['H'],z['par']; s=p.get('h',1.74)/1.81; R0=PP.rz(p['turn']); at=np.asarray(p['at'],float); sq=p.get('squat',0); bend=p.get('bend',0); T=R0@PP.rx(bend); tw=T@PP.rz(p.get('twist',0)); lk=p.get('look',(0,0))
    n=len(Hd); R=[None]*n; X=np.zeros((n,3)); aim={}
    spine={'Pelvis':R0@PP.rx(bend*.45),'Spine':R0@PP.rx(bend*.6),'Spine1':T,'Spine2':tw,'Neck':tw@PP.rz(lk[0]*.45)@PP.rx(lk[1]*.45-bend*.25),'Head':tw@PP.rz(lk[0])@PP.rx(lk[1]-bend*.55)}
    hip=at+R0@np.array((p.get('sway',0),.02+.16*sq+.10*max(0,bend),0.))*s; hip[2]=at[2]+(.888-.34*sq)*s-.02*abs(bend)
    def fk(only=None):
        for i in range(n):
            nm=str(z['names'][i]).replace('Bip01 ',''); q=par[i]
            if q<0: R[i]=R0; X[i]=hip+R0@(Hd[i]-Hd[ix['Pelvis']])*s; continue
            X[i]=hip if nm=='Pelvis' else X[q]+R[q]@(Hd[i]-Hd[q])*s; R[i]=spine[nm] if nm in spine else aim.get(nm,R[q])
    fk(); g=p.get('grip',(None,None))
    for i,(sd,L) in enumerate(((-1,'R'),(1,'L'))):
        b=lambda nm:ix[L+' '+nm]; ln=lambda a,c:np.linalg.norm(Hd[b(c)]-Hd[b(a)])*s
        ft=p.get('feet'); f=np.asarray(ft[i],float) if ft else at+R0@np.array((sd*.115,(.05 if sd<0 else -.05),0))*s; an=f+np.array((0,0,Hd[b('Foot')][2]*s)); hj=X[b('Thigh')]; kn,an=PP.ik(hj,an,ln('Thigh','Calf'),ln('Calf','Foot'),R0@np.array((sd*.22,-1,0)))
        aim[L+' Thigh']=_align(R0@(Hd[b('Calf')]-Hd[b('Thigh')]),kn-hj)@R0; aim[L+' Calf']=_align(R0@(Hd[b('Foot')]-Hd[b('Calf')]),an-kn)@R0; aim[L+' Foot']=R0@PP.rz(sd*.12)
        sh=X[b('UpperArm')]; hh=p.get('hands',(None,None))[i]; tg=np.asarray(hh,float) if hh is not None else sh+R0@np.array((sd*.09,-.05,-.50))*s
        el,wr=PP.ik(sh,tg,ln('UpperArm','Forearm'),ln('Forearm','Hand'),tw@np.array((sd*.50,.75,-.7)))
        aim[L+' UpperArm']=A1=_align(tw@(Hd[b('Forearm')]-Hd[b('UpperArm')]),el-sh)@tw; A2=_align(A1@(Hd[b('Hand')]-Hd[b('Forearm')]),wr-el)@A1; u0=Hd[b('Finger2')]-Hd[b('Hand')]; sid=Hd[b('Finger4')]-Hd[b('Finger1')]; pn=np.cross(u0,sid)*(-1 if L=='L' else 1); u=PP.nrm(wr-el)
        if g[i] is not None: tp=np.asarray(g[i],float)
        else: tp=R0@np.array((-sd,.15,0))
        a=A2@PP.nrm(pn); a=a-u*(a@u); c=tp-u*(tp@u); th=math.atan2(np.cross(PP.nrm(a),PP.nrm(c))@u,PP.nrm(a)@PP.nrm(c)); aim[L+' Forearm']=_axis(u,th*.5)@A2; hR=_axis(u,th)@A2
        if g[i] is not None:                # wrist bends so the palm lies on what it holds
            want=PP.nrm(tp); ax=np.cross(hR@PP.nrm(pn),want); m=np.linalg.norm(ax)
            if m>1e-4: hR=_axis(ax,min(1.25,math.asin(min(1,m))))@hR
        aim[L+' Hand']=hR
        if g[i] is None or p.get('curl'):
            for k in range(1,5):
                for j,am in(('',.25),('1',.35),('2',.25)): nm=f'{L} Finger{k}{j}'; aim[nm]=_axis(hR@PP.nrm(sid)*(-1 if L=='L' else 1),am*(1 if j=='' else 1+int(j)*.8))@hR if nm in ix else None
            for nm in [q for q,v in aim.items() if v is None]: aim.pop(nm)
    fk(); return np.array(R),X,s
CAST={}   # name → (model, skin tone, cloth change)
def person(name,pose,sex=None,parent=None,**k):
    for o in PEOPLE.get(name,[]): me=o.data; D.objects.remove(o); D.meshes.remove(me)
    z=load(*CAST[name]); R,X,s=solve(z,pose); at=np.asarray(pose['at'],float); v=np.einsum('vb,bij,vj->vi',z['w'],R,z['co'])*s+np.einsum('vb,bi->vi',z['w'],X-np.einsum('bij,bj->bi',R,z['H'])*s)
    me=D.meshes.new(name); me.from_pydata((v-at).tolist(),[],z['tv'].tolist()); l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',z['uv'].ravel().astype(np.float32)); 
    for m in z['bm']: me.materials.append(m)
    me.polygons.foreach_set('material_index',z['tm']); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update(); o=add(D.objects.new(name,me)); o.location=tuple(at)
    if parent: o.parent=parent
    PEOPLE[name]=[o]; return X
