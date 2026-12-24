# People for the street, sculpted here from smooth solids (no downloaded models): each garment, the skin and the hair is its own
# surface, rebuilt for every pose, so sleeves and knees fold where the body bends. Units: metres. A person faces -y at turn 0.
import numpy as np, math
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
def nrm(v): return v/(np.linalg.norm(v)+1e-9)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
class Field:
    def __init__(s,lo,hi,h): s.h=h; s.lo=np.array(lo,float); n=[int((b-a)/h)+2 for a,b in zip(lo,hi)]; g=[s.lo[i]+np.arange(n[i])*h for i in range(3)]; s.P=np.stack(np.meshgrid(*g,indexing='ij'),-1).astype(np.float32); s.d=np.full(n,9.,np.float32)
    def add(s,d,k=.03): s.d=smin(s.d,d,k) if s.d.min()<8 else np.minimum(s.d,d)
    def cone(s,a,b,r0,r1,flat=None):   # tapered limb; flat=(axis, squash) makes it oval
        a=np.asarray(a,np.float32); b=np.asarray(b,np.float32); ba=b-a; pa=s.P-a; t=np.clip((pa@ba)/(ba@ba),0,1)[...,None]; q=pa-ba*t
        if flat is not None: ax=np.asarray(flat[0],np.float32); q=q+(q@ax)[...,None]*ax*(flat[1]-1)
        return np.sqrt((q*q).sum(-1))-(r0+(r1-r0)*t[...,0])
    def ell(s,c,r,R=None):
        q=s.P-np.asarray(c,np.float32); q=q@np.asarray(R,np.float32) if R is not None else q; r=np.asarray(r,np.float32); k0=np.sqrt(((q/r)**2).sum(-1)); k1=np.sqrt(((q/(r*r))**2).sum(-1))+1e-6; return k0*(k0-1)/k1
    def box(s,c,b,R,r=.01):
        q=np.abs((s.P-np.asarray(c,np.float32))@np.asarray(R,np.float32))-np.asarray(b,np.float32)+r; return np.sqrt((np.maximum(q,0)**2).sum(-1))+np.minimum(q.max(-1),0)-r
    def mesh(s):
        if s.d.min()>0: return None
        d=np.pad(s.d,1,constant_values=.05); v,f,_,_=marching_cubes(d,0,spacing=(s.h,)*3); return v+s.lo-s.h,f[:,::-1]
def wob(P,fr,seed,st=(1,1,1)):         # soft pseudo-noise for cloth
    r=np.random.RandomState(seed); o=0
    for i in range(7): k=nrm(r.randn(3))*fr*(.7+.25*i)*np.array(st); o=o+np.sin(P@k.astype(np.float32)+r.rand()*6.28)/(1+.35*i)
    return o/4
def fold(P,fr,seed,st=(1,1,1)): w=wob(P,fr,seed,st); return 1-2.4*np.abs(w)      # sharp ridges, soft valleys
def rz(a): c,s_=math.cos(a),math.sin(a); return np.array([[c,-s_,0],[s_,c,0],[0,0,1.]])
def rx(a): c,s_=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s_],[0,s_,c]])
def ry(a): c,s_=math.cos(a),math.sin(a); return np.array([[c,0,s_],[0,1,0],[-s_,0,c]])
def ik(a,t,l0,l1,pole):
    d=t-a; L=min(np.linalg.norm(d),(l0+l1)*.995); u=nrm(d); t=a+u*L; x=(l0*l0-l1*l1+L*L)/(2*L); h=math.sqrt(max(0,l0*l0-x*x)); p=nrm(pole-u*(pole@u)); return a+u*x+p*h,t
# pose: at (feet centre), turn, bend (forward lean), twist (shoulders over hips), feet [(x,y,z)..] world or None, hands world targets or None, look (turn,nod)
def body(p):
    H=p.get('h',1.70)/1.70; R=rz(p['turn']); at=np.asarray(p['at'],float); sq=p.get('squat',0); w=lambda v:at+R@(np.asarray(v,float)*H); J={}
    J['hip']=w((p.get('sway',0),.02+.10*sq,.93-.30*sq)); T=R@rx(p.get('bend',0)); tw=T@rz(p.get('twist',0)); up=lambda v:J['hip']+T@(np.asarray(v,float)*H); ut=lambda v:J['hip']+tw@(np.asarray(v,float)*H)
    J.update(waist=up((0,0,.14)),chest=ut((0,-.005,.33)),neck=ut((0,.015,.52)),T=T,tw=tw,R=R,H=H)
    hd=tw@rz(p.get('look',(0,0))[0])@rx(p.get('look',(0,0))[1]-p.get('bend',0)*.6); J['hd']=hd; J['head']=J['neck']+hd@(np.array((0,-.028,.132))*H)
    for i,s in enumerate((-1,1)):
        J['sh',s]=ut((s*.168,.005,.445)); J['hj',s]=J['hip']+R@(np.array((s*.092,0,-.02))*H); ft=p.get('feet'); f=np.asarray(ft[i],float) if ft else w((s*.12,-.02+(.05 if s<0 else -.05),0)); J['foot',s]=f; an=f+V(0,0,.085*H)+R@V(0,.03,0)
        kn,an=ik(J['hj',s],an,.43*H,.42*H,R@V(s*.18,-1,0)); J['kn',s]=kn; J['an',s]=an
        hh=p.get('hands',(None,None))[i]; tg=np.asarray(hh,float) if hh is not None else J['sh',s]+R@(np.array((s*.10,-.06,-.53))*H)
        el,wr=ik(J['sh',s],tg,.285*H,.255*H,tw@V(s*.55,.75,-.6)); J['el',s]=el; J['wr',s]=wr
    return J
def head(F,J,moust=True,beard=0):
    H=J['H']; R=J['hd']; c=J['head']; q=lambda v:c+R@(np.array(v)*H); r=lambda *a:np.array(a)*H
    F.add(F.ell(q((0,.012,.030)),r(.076,.096,.090),R)); F.add(F.ell(q((0,-.018,-.035)),r(.062,.074,.080),R),.03*H); F.add(F.ell(q((0,-.052,-.085)),r(.034,.032,.026),R),.03*H)
    for s in(-1,1): F.add(F.ell(q((s*.040,-.060,-.022)),r(.024,.022,.022),R),.022*H); F.add(F.ell(q((s*.079,.012,-.012)),r(.009,.020,.031),R),.006*H)
    F.add(F.ell(q((0,-.078,.018)),r(.052,.020,.012),R),.018*H)                                    # brow
    for s in(-1,1): F.d=smax(F.d,-F.ell(q((s*.031,-.098,-.002)),r(.017,.016,.011),R),.010*H)          # eye sockets
    F.add(F.cone(q((0,-.088,.004)),q((0,-.106,-.034)),.0085*H,.0125*H),.012*H); 
    for s in(-1,1): F.add(F.ell(q((s*.011,-.094,-.037)),r(.0085,.010,.008),R),.006*H)
    F.add(F.ell(q((0,-.083,-.062)),r(.022,.012,.006),R),.006*H); F.add(F.ell(q((0,-.081,-.072)),r(.019,.012,.0065),R),.005*H)
    F.add(F.cone(J['neck']+J['tw']@V(0,.012,-.05),q((0,.018,-.05)),.064*H,.053*H),.028*H)
def hand(F,wr,el,J,s,grip):
    H=J['H']; u=nrm(wr-el); pal=grip if grip is not None else nrm(-J['R']@V(s,0,0)); pal=nrm(pal-u*(pal@u)); side=np.cross(u,pal); M=np.stack([u,side,pal],1)
    F.add(F.box(wr+u*.050*H,np.array((.050,.040,.0145))*H,M,.013*H),.02*H)
    for i in range(4): o=(i-1.5)*.0195*H; a=wr+u*.092*H+side*o; b=a+u*(.040-.004*abs(i-1.4))*H+pal*.008*H; c=b+u*.022*H+pal*.024*H; F.add(F.cone(a,b,.0092*H,.0085*H),.007*H); F.add(F.cone(b,c,.0085*H,.007*H),.004*H)
    t=side*(-1 if (side@(J['R']@V(0,-1,0)))<0 else 1); a=wr+u*.028*H+t*.036*H; F.add(F.cone(a,a+u*.045*H+t*.022*H+pal*.016*H,.012*H,.0085*H),.012*H)
def bounds(J,ex=.13): q=np.array([v for k,v in J.items() if isinstance(v,np.ndarray) and v.shape==(3,)]); return q.min(0)-ex,q.max(0)+ex
# → list of (name, verts, faces)
def man(p,h=.0075,long=False,kind='pants',seed=1,folds=1.):
    J=body(p); H=J['H']; R=J['R']; out=[]; g=p.get('grip',(None,None))
    lo,hi=J['head']-.17,J['head']+.17; F=Field(np.minimum(lo,J['neck']-.10),np.maximum(hi,J['neck']+.10),.0045); head(F,J); out.append(('skin',)+F.mesh())
    # hair: a cap over the skull, cut along a hairline; moustache and brows
    q=lambda v:J['head']+J['hd']@(np.array(v)*H); hr=J['hd']; F2=Field(lo,hi,.0045); d=F2.ell(q((0,.016,.036)),np.array((.086,.108,.101))*H,hr); L=(F2.P-J['head'].astype(np.float32))@hr.astype(np.float32)/H; y,z,x=L[...,1],L[...,2],L[...,0]
    cut=np.maximum(-(z-(.062-.55*np.clip(y+.055,0,1)-.10*np.clip(y,0,1)))*.8,0); d=smax(d,-(z-(.064-.95*np.clip(y+.062,0,.12))),.008); d=d-.0045*wob(F2.P,70,seed,(1,1,.5))-.003*wob(F2.P,150,seed+1); F2.d=d
    for s in(-1,1): F2.d=np.minimum(F2.d,F2.cone(q((s*.014,-.099,.020)),q((s*.048,-.086,.021)),.0042*H,.003*H))
    if p.get('moust',True):
        for s in(-1,1): F2.d=np.minimum(F2.d,F2.cone(q((0,-.0985,-.050)),q((s*.030,-.085,-.056)),.0065*H,.0035*H))
    out.append(('hair',)+F2.mesh())
    F3=Field(lo,hi,.004); 
    for s in(-1,1): F3.d=np.minimum(F3.d,F3.ell(q((s*.031,-.0895,-.001)),np.array((.0105,.006,.0052))*H,hr))
    out.append(('eye',)+F3.mesh())
    # arms and hands
    sl=p.get('sleeve',.55)
    for i,s in enumerate((-1,1)):
        S,E,Wr=J['sh',s],J['el',s],J['wr',s]; a=np.minimum(np.minimum(E,Wr),S)-.16; b=np.maximum(np.maximum(E,Wr),S)+.16; F=Field(a,b,.0055); F.add(F.cone(S+(E-S)*.30,E,.044*H,.038*H)); m=E+(Wr-E)*.28; F.add(F.cone(E,m,.038*H,.042*H),.02); F.add(F.cone(m,Wr,.042*H,.026*H,),.02); hand(F,Wr,E,J,s,g[i]); out.append(('skin',)+F.mesh())
    # shirt or kurta
    lo,hi=bounds(J,.16); F=Field(np.minimum(lo,J['hip']-(.55 if long else .3)),hi,h); T,tw=J['T'],J['tw']; hp,ch,wa=J['hip'],J['chest'],J['waist']; belly=p.get('belly',0)
    F.add(F.ell(ch,np.array((.170,.118,.205))*H,tw)); F.add(F.ell(J['hip']+tw@(V(0,.005,.425)*H),np.array((.200,.086,.070))*H,tw),.05); F.add(F.cone(J['neck']+tw@V(0,.012,-.01),J['neck']+tw@V(0,.012,-.07),.052*H,.10*H),.07); F.add(F.ell(wa+T@V(0,-.012-belly*.5,0),np.array((.152+belly,.112+belly,.17))*H,T),.07); F.add(F.cone(hp+T@V(0,0,.06)*H,hp+T@V(0,0,-.17)*H,.158*H,.186*H,(T@V(0,1,0),1.36)),.07)
    for s in(-1,1): S,E,Wr=J['sh',s],J['el',s],J['wr',s]; end=S+(E-S)*min(1,sl/.55*.72) if sl<.8 else E; F.add(F.cone(S-tw@V(s*.02,0,.012),end,.070*H,.075*H if sl<.8 else .060*H),.045)
    if sl>=.8:
        for s in(-1,1): F.add(F.cone(J['el',s],J['el',s]+(J['wr',s]-J['el',s])*(.45 if sl<1 else .93),.053*H,.047*H),.025)
    Lq=(F.P-hp.astype(np.float32))@T.astype(np.float32)/H; hem=-.42 if long else p.get('hem',-.135)
    if long: sk=F.cone(hp,hp+R@V(0,-.01,-.42)*H,.165*H,.225*H,(R@V(0,1,0),1.32)); F.add(sk,.06)
    dl=np.clip((.30-Lq[...,2])/.45,.25,1); F.d=F.d-(.0165*dl*fold(F.P,11,seed,(1.5,1.5,.75))+.0085*fold(F.P,25,seed+3,(1.3,1.3,.7))+.002*wob(F.P,60,seed+4))*folds; F.d=smax(F.d,-(Lq[...,2]-hem-.006*np.sin(Lq[...,0]*19+seed)),.008)
    for s in(-1,1):
        E,S=J['el',s],J['sh',s]; e=(E if sl<.8 else J['wr',s]); b0=S if sl<.8 else E; ax=nrm(e-b0); c=b0+(e-b0)*(min(1,sl/.55*.72) if sl<.8 else (.45 if sl<1 else .93)); near=np.linalg.norm(F.P-c.astype(np.float32),axis=-1)<.13; F.d=np.where(near,np.maximum(F.d,(F.P-c.astype(np.float32))@ax.astype(np.float32)),F.d)
    nk=F.cone(J['neck']+tw@V(0,-.012,-.035),J['neck']+tw@V(0,0,.12),.058*H,.066*H); F.d=smax(F.d,-nk,.008); F.add(np.maximum(np.abs(F.cone(J['neck']+tw@V(0,.0,-.018),J['neck']+tw@V(0,.006,.012),.066*H,.064*H))-.0045,-(((F.P-J['neck'].astype(np.float32))@tw.astype(np.float32))[...,2]+.03)),.012) if not long else None
    out.append(('shirt',)+F.mesh())
    # legs
    lo=np.minimum(np.minimum(J['foot',-1],J['foot',1]),hp)-.2; hi=np.maximum(np.maximum(J['kn',-1],J['kn',1]),hp)+.2; F=Field(lo,hi,h); F.add(F.ell(hp-T@V(0,0,.02),np.array((.160,.115,.12))*H,T))
    if kind=='pants':
        for s in(-1,1): F.add(F.cone(J['hj',s],J['kn',s],.097*H,.076*H),.035); F.add(F.cone(J['kn',s],J['an',s]+V(0,0,.0),.074*H,.072*H),.02)
        Z=F.P[...,2]; low=np.clip(1-(Z-(min(J['foot',-1][2],J['foot',1][2])+.04))/.28,0,1); Lp=(F.P-hp.astype(np.float32))@T.astype(np.float32)/H; F.d=np.maximum(F.d,Lp[...,2]-(-.30 if long else -.075)) if True else F.d
        F.d=F.d-(.0125*fold(F.P,13,seed+9,(1.4,1.4,.8))+.0070*fold(F.P,30,seed+2,(1,1,1))+.007*low*fold(F.P,24,seed+5,(.5,.5,1.7)))*folds
        for s in(-1,1): c=J['an',s]-V(0,0,.028); near=np.linalg.norm((F.P-c.astype(np.float32)),axis=-1)<.15; F.d=np.where(near,np.maximum(F.d,c[2]-Z),F.d)
    else:                                       # lungi, folded up to the knee
        F.add(F.cone(hp-T@V(0,0,.03),hp+T@V(0,0,.10),.176*H,.170*H,(T@V(0,1,0),1.22)),.03); a,b=J['kn',-1],J['kn',1]; m=(a+b)/2; e=m+V(0,0,-.05 if kind=='lungi' else -.33); F.add(F.cone(hp,e,.155*H,.172*H,(R@V(0,1,0),1.25)),.05)
        for s in(-1,1): F.add(F.cone(J['hj',s],J['kn',s],.105*H,.105*H),.05)
        LT=(F.P-hp.astype(np.float32))@T.astype(np.float32)/H; F.d=smax(F.d,LT[...,2]-.105,.012); ang=(F.P-hp.astype(np.float32))@R.astype(np.float32); F.d=F.d-.009*np.sin(ang[...,0]*62+2.2*wob(F.P,7,seed))*np.clip(-ang[...,2]/.35,0,1)-.004*wob(F.P,30,seed); F.d=np.maximum(F.d,e[2]-F.P[...,2])
    out.append(('pants',)+F.mesh())
    F=Field(lo,hi,.0075) if kind!='pants' else None
    if F is not None:
        for s in(-1,1): m=J['kn',s]+(J['an',s]-J['kn',s])*.28; F.add(F.cone(J['kn',s],m,.052*H,.056*H),.01); F.add(F.cone(m,J['an',s],.056*H,.034*H),.02)
        out.append(('skin',)+F.mesh())
    for i,s in enumerate((-1,1)):
        f=J['foot',s]; D=R@rz(s*.22 if s<0 else .22*s); c=f+D@V(0,-.045,0); F=Field(c-.2,c+.2,.0055); fl=lambda v:f+D@(np.array(v)*H); F.add(F.cone(J['an',s],fl((0,.02,.045)),.034*H,.036*H)); F.add(F.cone(fl((0,.035,.040)),fl((0,-.10,.030)),.034*H,.026*H,(D@V(1,0,0),.86)),.02); F.add(F.ell(fl((0,-.125,.026)),np.array((.044,.045,.017))*H,D),.02); F.d=np.maximum(F.d,f[2]+.014-F.P[...,2]); out.append(('skin',)+F.mesh())
        F=Field(c-.2,c+.2,.0055); F.add(F.cone(fl((0,.045,.008)),fl((0,-.135,.008)),.038*H,.047*H)); F.d=np.maximum(np.maximum(F.d,f[2]-F.P[...,2]),F.P[...,2]-f[2]-.017)
        for t in(-1,1): F.d=np.minimum(F.d,F.cone(fl((t*.040,-.02,.026)),fl((0,-.095,.050)),.0065,.0065))
        out.append(('sole',)+F.mesh())
    return out,J
def woman(p,h=.009,seed=5):
    J=body(p); H=J['H']; R=J['R']; T=J['T']; tw=J['tw']; hp=J['hip']; out=[]; g=p.get('grip',(None,None))
    lo,hi=J['head']-.17,J['head']+.17; F=Field(np.minimum(lo,J['neck']-.10),np.maximum(hi,J['neck']+.10),.0045); head(F,J); out.append(('skin',)+F.mesh()); hr=J['hd']; q=lambda v:J['head']+hr@(np.array(v)*H)
    F=Field(lo-.02,hi+.02,.0045); L=(F.P-J['head'].astype(np.float32))@hr.astype(np.float32)/H; F.d=F.ell(q((0,.018,.030)),np.array((.084,.104,.094))*H,hr); F.d=smax(F.d,-(L[...,2]-(.066-1.5*np.clip(L[...,1]+.070,0,.10))),.008); F.add(F.ell(q((0,.120,-.015)),np.array((.047,.040,.047))*H,hr),.015); F.d=F.d-.0016*np.sin(L[...,0]*330)*(L[...,1]<.09); out.append(('hair',)+F.mesh())
    for i,s in enumerate((-1,1)):
        S,E,Wr=J['sh',s],J['el',s],J['wr',s]; a=np.minimum(np.minimum(E,Wr),S)-.16; b=np.maximum(np.maximum(E,Wr),S)+.16; F=Field(a,b,.0055); F.add(F.cone(S+(E-S)*.30,E,.043*H,.036*H)); F.add(F.cone(E,Wr,.036*H,.023*H),.02); hand(F,Wr,E,J,s,g[i]); out.append(('skin',)+F.mesh())
        F=Field(Wr-.09,Wr+.09,.004); u=nrm(E-Wr)
        for k in range(5): c=Wr+u*(.022+.011*k); pq=F.P-c.astype(np.float32); al=pq@u.astype(np.float32); ra=np.sqrt(np.maximum((pq**2).sum(-1)-al**2,0)); F.d=np.minimum(F.d,np.sqrt((ra-.034*H)**2+al**2)-.0038)
        out.append(('gold',)+F.mesh())
    F=Field(np.minimum(hp,J['waist'])-.26,J['neck']+.25,h); F.add(F.ell(J['waist'],np.array((.135,.100,.17))*H,T)); out.append(('skin',)+F.mesh())
    F=Field(hp-.35,J['neck']+.3,h); F.add(F.ell(J['chest']+tw@V(0,-.004,.01),np.array((.150,.115,.165))*H,tw)); F.add(F.ell(hp+tw@(V(0,.0,.44)*H),np.array((.170,.072,.060))*H,tw),.05)
    for s in(-1,1): F.add(F.cone(J['sh',s],J['sh',s]+(J['el',s]-J['sh',s])*.55,.056*H,.050*H),.035); c=J['sh',s]+(J['el',s]-J['sh',s])*.62; u=nrm(J['el',s]-J['sh',s]); near=np.linalg.norm(F.P-c.astype(np.float32),axis=-1)<.10; F.d=np.where(near,np.maximum(F.d,(F.P-c.astype(np.float32))@u.astype(np.float32)),F.d)
    Lq=(F.P-hp.astype(np.float32))@T.astype(np.float32)/H; F.d=smax(F.d,-(Lq[...,2]-.225),.006); nk=F.ell(J['neck']+tw@V(0,.03,.0),(.085,.10,.075),tw); F.d=smax(F.d,-nk,.006); F.d-=.003*wob(F.P,40,seed); out.append(('blouse',)+F.mesh())
    fz=min(J['foot',-1][2],J['foot',1][2]); base=np.array((hp[0],hp[1],fz+.015))+R@V(0,-.015,0); F=Field(np.minimum(hp,base)-V(.36,.36,.02),np.maximum(hp,base)+V(.36,.36,.42),h); L=(F.P-hp.astype(np.float32))@R.astype(np.float32)
    F.add(F.ell(hp+V(0,0,-.02),np.array((.182,.150,.17))*H,R)); F.add(F.cone(hp,base,.150*H,.215*H,(R@V(0,1,0),1.12)),.06); dn=np.clip(-L[...,2]/.8,0,1); an=np.arctan2(L[...,0],L[...,1]); F.d=F.d-(.004+.013*dn)*np.sin(an*15+2.0*wob(F.P,5,seed))-.005*wob(F.P,20,seed+1); F.d=np.maximum(F.d,base[2]-F.P[...,2]); F.d=smax(F.d,L[...,2]-.085,.02); out.append(('saree',)+F.mesh())
    # pallu: over the left shoulder, down the back
    def sheet(path,wid,n=46,m=22,thick=.0):
        path=np.array(path,float); t=np.linspace(0,len(path)-1,n); i=np.clip(t.astype(int),0,len(path)-2); f=(t-i)[:,None]; P=lambda k:path[np.clip(i+k,0,len(path)-1)]; c=.5*((2*P(0))+(-P(-1)+P(1))*f+(2*P(-1)-5*P(0)+4*P(1)-P(2))*f**2+(-P(-1)+3*P(0)-3*P(1)+P(2))*f**3); v=[];fa=[]
        for a in range(n):
            u=a/(n-1); wd=wid(u)
            for b in range(m): s_=b/(m-1)*2-1; fold=.011*math.sin(s_*17+1.5*math.sin(u*5))+.004*math.sin(s_*41+u*9); loc=np.array((c[a][0]+s_*wd,c[a][1]+fold*(1 if u>.35 else .5)+.03*(s_*s_)*(-1 if u>.35 else 0),c[a][2]-.035*s_*(1 if u<.45 else 0)*0)); v.append(hp+R@(T@loc if False else loc)*H)
        for a in range(n-1):
            for b in range(m-1): k=a*m+b; fa.append((k,k+1,k+m+1,k+m))
        return np.array(v),fa
    v,f=sheet([(-.10,-.150,.03),(-.02,-.150,.20),(.075,-.128,.36),(.120,-.02,.505),(.115,.110,.40),(.105,.150,.20),(.100,.185,-.05),(.100,.205,-.32)],lambda u:.085+.045*u); out.append(('pallu',v,f))
    for i,s in enumerate((-1,1)): f_=J['foot',s]; F=Field(f_-.18,f_+.18,.006); F.add(F.cone(f_+R@V(0,.04,.03),f_+R@V(0,-.13,.02),.034,.036,(R@V(1,0,0),.9))); F.d=np.maximum(F.d,f_[2]+.002-F.P[...,2]); out.append(('skin',)+F.mesh())
    return out,J
