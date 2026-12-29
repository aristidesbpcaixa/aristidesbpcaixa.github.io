# roupa de baixo estilo academia: corte reto, liso, sem elastico, rente a pele (1,3 mm). Short no homem; top e short na mulher, em malhas separadas (cada uma some quando ha roupa por cima). Rodar depois de pecas.py
import bpy,pickle,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
bpy.ops.wm.read_factory_settings(use_empty=True)
R,PE=pickle.load(open('pecas.pkl','rb')); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); SAI={}
tri=lambda F:np.array([t for f in F for t in [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)]])
def normais(P,F): n=np.zeros_like(P); c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,F[:,k],c) for k in range(3)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def divide(A,F):
    m={}; A=list(A); G=[]
    def meio(a,b):
        k=(min(a,b),max(a,b))
        if k not in m: m[k]=len(A); A.append((A[a]+A[b])/2)
        return m[k]
    for a,b,c in F: x,y,z=meio(a,b),meio(b,c),meio(c,a); G+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    return np.array(A),np.array(G)
def corta(A,F,c):
    """fica com a parte em que c>0; a beira passa exatamente no zero"""
    c=np.where(np.abs(c)<2e-4,-2e-4,c); m={}; A=list(A); G=[]
    def corte(a,b):
        k=(min(a,b),max(a,b))
        if k not in m: t=c[a]/(c[a]-c[b]); m[k]=len(A); A.append(A[a]*(1-t)+A[b]*t)
        return m[k]
    for f in F:
        q=[c[i]>0 for i in f]; n=sum(q)
        if n==3: G.append(list(f))
        elif n==1: i=q.index(True); a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; G.append([a,corte(a,b),corte(a,d)])
        elif n==2: i=q.index(False); a,b,d=f[i],f[(i+1)%3],f[(i+2)%3]; x,y=corte(a,b),corte(a,d); G+=[[x,b,d],[x,d,y]]
    G=np.array(G); u,i=np.unique(G,return_inverse=True); return np.array(A)[u],i.reshape(-1,3)
def beira(F):
    k={(f[i],f[(i+1)%3]) for f in F for i in range(3)}; return [e for e in k if (e[1],e[0]) not in k]
def alivia(P,F,w,r):
    me=bpy.data.meshes.new('d'); me.from_pydata([tuple(p) for p in P],[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=r; D=bpy.context.evaluated_depsgraph_get(); D.update(); e=o.evaluated_get(D).to_mesh(); Q=np.array([v.co[:] for v in e.vertices]); G=np.array([t for p in e.polygons for t in [[p.vertices[0],p.vertices[i],p.vertices[i+1]] for i in range(1,len(p.vertices)-1)]]); bpy.data.objects.remove(o); d,i=cKDTree(P).query(Q,k=3); k=1/(d+1e-5); k/=k.sum(1,keepdims=True); return Q,G,(w[i]*k[...,None]).sum(1)
for s in 'hm':
    B=R[s]; P,J,N=B['P'],B['J'],B['ossos']; F=tri(B['F']); n=len(N); W=np.zeros((len(P),n)); np.put_along_axis(W,B['WI'],B['WW'],1); T=BVHTree.FromPolygons([Vector(p) for p in P],[list(map(int,f)) for f in F]); br=W[:,[i for i,k in enumerate(N) if k[-3:]=='Arm' or 'Hand' in k]].sum(1)
    yq=J['LeftUpLeg'][1]; za=J['Spine1'][2]; H=P[:,1].max(); no=J['Neck'][1]
    if s=='m': pe=np.where((P[:,2]>.05)&(P[:,0]>.03)&(P[:,0]<.16)&(P[:,1]>.68*H)&(P[:,1]<.77*H))[0]; by=P[pe[np.argmax(P[pe,2]+.35*P[pe,0])],1]
    def campos(X,BR):
        """para cada peca: quanto o ponto esta para dentro do corte"""
        x,y,z=np.abs(X[:,0]),X[:,1],X[:,2]; fr=ss(za-.035,za+.045,z); L=[]; lim=(.5-BR)*.2
        cos,hem=(yq+.078,yq-.185) if s=='h' else (yq+.118,yq-.150); L.append(np.minimum(np.minimum(np.minimum(cos-y,y-hem),lim),no-y))
        if s=='m':
            yb=by-.092; frente=np.minimum(by+.030+.030*ss(.035,.085,x),9); tras=by-.030-.012*ss(.06,.11,x)+.03*ss(.02,.0,x); topo=fr*frente+(1-fr)*tras
            ya=np.clip((y-by)/(no-.02-by),0,1); xf=.086-.004*ya; xt=.020+.062*ss(.10,.95,ya); alca=.0185-np.abs(x-(fr*xf+(1-fr)*xt)); alca=np.minimum(alca,y-by+.05)
            k_=.011; c=np.logaddexp((topo-y)/k_,alca/k_)*k_-.0035; c=np.minimum(np.minimum(c,y-yb),lim); L.append(np.minimum(c,no+.05-y))
        return L
    A0=np.hstack([P,W,br[:,None],normais(P,F)]); y=P[:,1]; k=(y>yq-.25)&(y<no+.06)&(br<.8); G=F[k[F].all(1)]; u,i=np.unique(G,return_inverse=True); A1,F1=divide(A0[u],i.reshape(-1,3))
    def casca(A,f,fo,it):
        q=A[:,-3:]; q=q/np.linalg.norm(q,axis=1,keepdims=True); X=A[:,:3]+q*fo; b=beira(f); bs=sorted({q_ for e in b for q_ in e}); viz=[set() for _ in X]
        for t in f:
            for a in t: viz[a].update(t)
        viz=[list(v) for v in viz]; livre=np.ones(len(X)); livre[bs]=0
        def falta():
            e=np.zeros(len(X))
            for j in range(len(X)):
                p,nn,_i,d=T.find_nearest(Vector(X[j]),.2); d*=1 if (Vector(X[j])-p).dot(nn)>=0 else -1; e[j]=max(0,fo-d)
            return e
        for _ in range(it): M=np.array([X[v].mean(0) for v in viz]); X=X+(M-X)*.5*livre[:,None]
        # o que ficou justo demais sai junto com os vizinhos, para nao marcar
        for _ in range(5):
            e=falta()
            for _k in range(10): e=np.maximum(e,np.array([e[v].mean() for v in viz])*.985)
            X=X+q*e[:,None]
        r={a:len(X)+i for i,a in enumerate(bs)}; X=np.vstack([X,A[bs,:3]+q[bs]*.0001]); w=A[:,3:3+n]; w=np.vstack([w,w[bs]]); f=np.vstack([f]+[[[e[1],e[0],r[e[0]]],[e[1],r[e[0]],r[e[1]]]] for e in b]); return X,f,w
    SAI[s]={}
    for qual,(c,cp) in enumerate(zip(campos(A1[:,:3],A1[:,3+n]),campos(P,br))):
        A,f=corta(A1,F1,c); x,g,w=casca(A,f,.0013,40 if qual else 3); x,g,w=alivia(x,g,w,.45 if s=='m' else .85); m=cp>.004; perto=np.where(cp>-.002)[0]
        # depois de aliviar, nenhum ponto do corpo pode ficar acima do tecido
        for volta in range(12):
            Tb=BVHTree.FromPolygons([Vector(p) for p in x],[list(map(int,f)) for f in g]); emp=np.zeros((len(x),3)); ruim=0
            for k in perto:
                p,nn,fi,d=Tb.find_nearest(Vector(P[k]),.02)
                if p is None: continue
                d=(Vector(P[k])-p).dot(nn)
                if d>-.0011 and cp[k]>.001:
                    ruim+=1
                    for v in g[fi]: e=np.array(nn)*(d+.0014); emp[v]=np.where(np.linalg.norm(e)>np.linalg.norm(emp[v]),e,emp[v])
            if not ruim: break
            x=x+emp
        print('   sobrou acima do tecido:',ruim,'voltas',volta)
        SAI[s]['baseCima' if qual else 'base']=(x,g,w,m); print(s,qual,len(x),len(g),'esconde',m.sum(),'ate a altura',P[m,1].max().round(3),'cabeca comeca em',round(J['Head'][1],3))
pickle.dump(SAI,open('academia.pkl','wb'))
