# cloth, skin and hair for people.py, and the function that puts a person in the scene
import people as PP, numpy as np
P3=lambda *a:PP.nrm(np.array(a,float))
def _skin(n,a,b): m=mat(n,a,.46,0,Subsurface_Weight=.12); P(m).inputs['Subsurface Radius'].default_value=(.012,.005,.003); link(m,ramp(m,noise(m,9,6),[(.35,b),(.65,a)]),P(m).inputs['Base Color']); bump(m,noise(m,220,3),.12,.0006); return m
SK={'helper':_skin('sk1','#9a6440','#7d4d30'),'loader':_skin('sk2','#74472c','#5b3621'),'owner':_skin('sk3','#a8734c','#8c5a3a'),'lady':_skin('sk4','#a06a45','#875537'),'boy':_skin('sk5','#8f5d3b','#75482d')}
hairm=mat('hair','#0e0b0a',.42); bump(hairm,noise(hairm,190,4,.7,stretch=(1,1,.2)),.5,.002); greym=mat('hairg','#4b4744',.5); bump(greym,noise(greym,190,4,.7),.5,.002); eyem=mat('eyem','#0d0907',.12); solem=mat('sole','#2a1c14',.7); goldm=mat('goldb','#d9a43a',.22,1)
def weave(m,sc=420,st=.18): bump(m,noise(m,sc,2,.5),st,.0008); P(m).inputs['Sheen Weight'].default_value=.25; return m
def cloth(n,c,c2,r=.85): m=mat(n,c,r); link(m,ramp(m,noise(m,3.5,7,.6),[(.3,c2),(.6,c)]),P(m).inputs['Base Color']); return weave(m)
def check(n,base,l1,l2,s1=17,s2=17):     # woven checks from two sets of bands
    m=mat(n,base,.85); tc=N(m,'ShaderNodeTexCoord'); sp=N(m,'ShaderNodeSeparateXYZ'); link(m,tc.outputs['Generated'] if False else tc.outputs['Object'],sp.inputs[0]); mx=None; prev=None
    for ax,sc,col in((2,s1,l1),(0,s2,l2)):
        mul=N(m,'ShaderNodeMath',operation='MULTIPLY'); mul.inputs[1].default_value=sc; link(m,sp.outputs[ax],mul.inputs[0]); fr=N(m,'ShaderNodeMath',operation='FRACT'); link(m,mul.outputs[0],fr.inputs[0]); lt=N(m,'ShaderNodeMath',operation='LESS_THAN'); lt.inputs[1].default_value=.26; link(m,fr.outputs[0],lt.inputs[0]); f=N(m,'ShaderNodeMath',operation='MULTIPLY'); f.inputs[1].default_value=.55; link(m,lt.outputs[0],f.inputs[0])
        mx=N(m,'ShaderNodeMix',data_type='RGBA'); mx.inputs[7].default_value=hexc(col); mx.inputs[6].default_value=hexc(base); link(m,f.outputs[0],mx.inputs[0])
        if prev: link(m,prev,mx.inputs[6])
        prev=mx.outputs[2]
    link(m,prev,P(m).inputs['Base Color']); return weave(m)
CL={'check':check('ck','#e9e4d6','#2f6fa3','#2f6fa3'),'vest':cloth('vest','#e8e3d6','#c9c1ae'),'kurta':cloth('kurta','#f1ead9','#dccfb4'),'blue':cloth('blue','#3b6f9c','#2c577d'),'khaki':cloth('khaki','#9a8760','#7f6d49'),'grey':cloth('greyp','#4d5257','#3a3e43'),'lungi':check('lg','#2b5a86','#e9dfc6','#a5302a',9,9),'white':cloth('pyj','#ece6d8','#d3cab6'),'saree':cloth('saree','#a81f4b','#8a1238',.5),'pallu':cloth('pallu','#b3224f','#8a1238',.45),'blouse':cloth('blouse','#d99a1c','#b97e10',.55)}
def border(m,lo):                          # gold zari along the lower edge
    b=P(m).inputs['Base Color']; src=b.links[0].from_socket; tc=N(m,'ShaderNodeTexCoord'); sp=N(m,'ShaderNodeSeparateXYZ'); link(m,tc.outputs['Generated'],sp.inputs[0]); lt=N(m,'ShaderNodeMath',operation='LESS_THAN'); lt.inputs[1].default_value=lo; link(m,sp.outputs[2],lt.inputs[0]); mx=N(m,'ShaderNodeMix',data_type='RGBA'); mx.inputs[7].default_value=hexc('#d9a12c'); link(m,lt.outputs[0],mx.inputs[0]); link(m,src,mx.inputs[6]); link(m,mx.outputs[2],b)
border(CL['saree'],.075); border(CL['pallu'],.09)
PANT={'helper':'grey','loader':'lungi','owner':'white','boy':'khaki'}; PEOPLE={}
def person(name,pose,sex='man',cloth=('check',),parent=None,off=(0,0,0),**k):
    for o in PEOPLE.get(name,[]):
        me=o.data; D.objects.remove(o); D.meshes.remove(me)
    parts,J=(PP.man(pose,**k) if sex=='man' else PP.woman(pose,**k)); M={'skin':SK[name],'hair':greym if name=='owner' else hairm,'eye':eyem,'sole':solem,'gold':goldm,'shirt':CL[cloth[0]],'pants':CL[PANT.get(name,'grey')],'saree':CL['saree'],'pallu':CL['pallu'],'blouse':CL['blouse']}; out=[]; at=np.asarray(pose['at'],float)
    for n_,v,f in parts:
        me=D.meshes.new(name+n_); me.from_pydata([tuple(x) for x in (v-at)],[],[tuple(int(i) for i in t) for t in f]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=add(D.objects.new(name+n_,me),M[n_]); o.location=tuple(at)
        if n_=='pallu': md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.004
        if n_ in('shirt','pants','saree','skin','blouse'): sm=o.modifiers.new('sm','SMOOTH'); sm.factor=.5; sm.iterations=1
        if parent: o.parent=parent
        out.append(o)
    PEOPLE[name]=out; return J
