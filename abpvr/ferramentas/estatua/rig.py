import bpy,pickle,numpy as np,collections
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R=pickle.load(open('base2.pkl','rb'))
for s in 'hm':
    g=collections.Counter(collections.Counter(v for f in R[s]['F'] for v in f).values()); print(s,'valencias',sorted(g.items()))
D=['Thumb','Index','Middle','Ring','Pinky']
OSS=[('Hips',None,'Spine')]+[('Spine','Hips','Spine1'),('Spine1','Spine','Spine2'),('Spine2','Spine1','Neck'),('Neck','Spine2','Head'),('Head','Neck','Head_fim')]
for L in ('Left','Right'):
    OSS+=[(L+'Shoulder','Spine2',L+'Arm'),(L+'Arm',L+'Shoulder',L+'ForeArm'),(L+'ForeArm',L+'Arm',L+'Hand'),(L+'Hand',L+'ForeArm',L+'HandMiddle1'),(L+'UpLeg','Hips',L+'Leg'),(L+'Leg',L+'UpLeg',L+'Foot'),(L+'Foot',L+'Leg',L+'ToeBase'),(L+'ToeBase',L+'Foot',L+'Toe_fim')]
    for d in D: OSS+=[(L+'Hand'+d+'1',L+'Hand',L+'Hand'+d+'2'),(L+'Hand'+d+'2',L+'Hand'+d+'1',L+'Hand'+d+'3'),(L+'Hand'+d+'3',L+'Hand'+d+'2',L+'Hand'+d+'_fim')]
bpy.ops.wm.read_factory_settings(use_empty=True)
for s in 'hm':
    P=R[s]['P'].copy(); F=R[s]['F']; J=R[s]['J']; n=len(P)
    # simetria exata nao e preciso. alisa o peito e o meio das pernas: estatua, sem detalhe
    viz=[set() for _ in range(n)]
    for f in F:
        for i in range(len(f)): viz[f[i]].add(f[(i+1)%len(f)]); viz[f[(i+1)%len(f)]].add(f[i])
    H=P[:,1].max(); peito=(P[:,2]>.05)&(abs(P[:,0])>.03)&(abs(P[:,0])<.16)&(P[:,1]>.64*H)&(P[:,1]<.80*H); topo=[]
    for sg in (1,-1):
        q=np.where(peito&(P[:,0]*sg>0)&(P[:,1]>.68*H)&(P[:,1]<.77*H))[0]; topo.append(P[q[np.argmax(P[q,2])]]) if s=='m' else topo.append(P[q].mean(0))
    w=np.zeros(n)
    for t in topo: w=np.maximum(w,np.clip(1.6-np.linalg.norm(P-t,axis=1)/(.035 if s=='m' else .05),0,1))
    for _ in range(26):
        wt=np.zeros(n)
        for t in topo: wt=np.maximum(wt,np.clip(1.5-np.linalg.norm(P-t,axis=1)/.024,0,1))
        P+=(np.array([P[list(v)].mean(0) for v in viz])-P)*wt[:,None]*.7
    baixo=np.array([0,J['LeftUpLeg'][1]-.06,.03]); w=np.maximum(w,np.clip(1.5-np.linalg.norm((P-baixo)*[1,.8,.7],axis=1)/.075,0,1))
    for _ in range(14):
        M=np.array([P[list(v)].mean(0) for v in viz]); P+= (M-P)*w[:,None]*.6
        M=np.array([P[list(v)].mean(0) for v in viz]); P-= (M-P)*w[:,None]*.25
    R[s]['P']=P
    b=lambda p:Vector((p[0],-p[2],p[1]))
    me=bpy.data.meshes.new('c'+s); me.from_pydata([b(p) for p in P],[],F); ob=bpy.data.objects.new('c'+s,me); bpy.context.scene.collection.objects.link(ob)
    ar=bpy.data.armatures.new('a'+s); ao=bpy.data.objects.new('a'+s,ar); bpy.context.scene.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; ao.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for k,pai,fim in OSS:
        e=ar.edit_bones.new(k); e.head=b(J[k]); e.tail=b(J[fim]); 
        if pai: e.parent=ar.edit_bones[pai]
    bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ao; print(bpy.ops.object.parent_set(type='ARMATURE_AUTO'))
    nomes=[o[0] for o in OSS]; W=np.zeros((n,len(nomes)))
    for v in me.vertices:
        for g in v.groups: W[v.index,nomes.index(ob.vertex_groups[g.group].name)]=g.weight
    print(s,'sem peso',(W.sum(1)<.01).sum()); 
    # suaviza e deixa 4 por ponto
    for _ in range(3): W=.5*W+.5*np.array([W[list(v)].mean(0) for v in viz])
    # cabeca firme
    c=P[:,1]>J['Head'][1]+.03; q=(np.clip((P[:,1]-J['Head'][1]-.0)/.04,0,1)*(P[:,2]>-.2))[:,None]; hv=np.zeros(len(nomes)); hv[nomes.index('Head')]=1; W=W*(1-q)+hv*q
    ix=np.argsort(-W,axis=1)[:,:4]; ww=np.take_along_axis(W,ix,1); ww/=ww.sum(1,keepdims=True); R[s]['WI']=ix; R[s]['WW']=ww; R[s]['ossos']=nomes
    for o in (ob,ao): o.select_set(False)
R['OSS']=OSS; pickle.dump(R,open('rig.pkl','wb'))
