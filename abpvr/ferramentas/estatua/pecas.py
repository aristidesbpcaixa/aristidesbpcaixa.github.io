import bpy,bmesh,pickle,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from skimage import measure
R=pickle.load(open('rig.pkl','rb')); rng=np.random.default_rng(3); SAI={}
bpy.ops.wm.read_factory_settings(use_empty=True)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def tri(F): return np.array([t for f in F for t in ([f] if len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]] if len(f)==4 else [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)])])
def bvh(P,F): return BVHTree.FromPolygons([Vector(p) for p in P],[list(map(int,f)) for f in F])
def sinal(T,p,mx=1.0):
    q,nn,i,d=T.find_nearest(Vector(p),mx); return (np.array(q),np.array(nn),d*(1 if (Vector(p)-q).dot(nn)>=0 else -1)) if q else (None,None,9)
def dizima(P,F,n):
    me=bpy.data.meshes.new('d'); me.from_pydata([tuple(p) for p in P],[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/len(F)); D=bpy.context.evaluated_depsgraph_get(); D.update(); e=o.evaluated_get(D).to_mesh(); P2=np.array([v.co[:] for v in e.vertices]); F2=tri([list(p.vertices) for p in e.polygons]); bpy.data.objects.remove(o); return P2,F2
def vizinhos(n,F):
    v=[set() for _ in range(n)]
    for f in F:
        for i in range(len(f)): v[f[i]].add(f[(i+1)%len(f)]); v[f[(i+1)%len(f)]].add(f[i])
    return [np.array(sorted(x)) for x in v]
def beira(F):
    c={}
    for f in F:
        for i in range(len(f)): e=(f[i],f[(i+1)%len(f)]); c[tuple(sorted(e))]=c.get(tuple(sorted(e)),0)+1
    b=[e for e,k in c.items() if k==1]; V={}
    for a,d in b: V.setdefault(a,[]).append(d); V.setdefault(d,[]).append(a)
    return b,V
for s in 'hm':
    B=R[s]; P,F,J,WI,WW,N=B['P'],B['F'],B['J'],B['WI'],B['WW'],B['ossos']; H=P[:,1].max(); T=bvh(P,F); W=np.zeros((len(P),len(N))); np.put_along_axis(W,WI,WW,1); ID={k:i for i,k in enumerate(N)}; pecas={}
    grupo=lambda W,l:W[:,[ID[x+k] for x in ('Left','Right') for k in l]].sum(1)
    om,pu=J['LeftArm'],J['LeftHand']; db=(pu-om)/np.linalg.norm(pu-om); L=np.linalg.norm(pu-om)
    def molde(cortes,fica):
        """corta o corpo em planos e fica so com a regiao; os pesos vao junto"""
        bm=bmesh.new(); dl=bm.verts.layers.deform.verify(); vs=[bm.verts.new(p) for p in P]
        for i,v in enumerate(vs):
            for a,b in zip(WI[i],WW[i]):
                if b>0: v[dl][int(a)]=float(b)
        for f in F: bm.faces.new([vs[i] for i in f])
        for p,n,quais in cortes:
            g=[f for f in bm.faces if quais(np.array(f.calc_center_median()))]; e={x for f in g for x in f.edges}; v={x for f in g for x in f.verts}; bmesh.ops.bisect_plane(bm,geom=g+list(e)+list(v),plane_co=p,plane_no=n,dist=1e-4)
        bm.normal_update(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if not fica(np.array(f.calc_center_median()))],context='FACES')
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.verts.index_update(); Q=np.array([v.co[:] for v in bm.verts]); K=[[v.index for v in f.verts] for f in bm.faces]; w=np.zeros((len(Q),len(N)))
        for v in bm.verts:
            for a,b in v[dl].items(): w[v.index,a]=b
        return Q,K,w/w.sum(1,keepdims=True)
    def pano(Q,K,w,folga,it=26,rugas=None,dobra=.012):
        """solta o pano do corpo: alisa e empurra para fora ate a folga pedida em cada ponto"""
        V=vizinhos(len(Q),K); _,bv=beira(K); fo=np.array([folga(p) for p in Q]); Q0=Q.copy()
        for k in range(it):
            M=np.array([Q[bv[i]].mean(0) if i in bv else Q[V[i]].mean(0) for i in range(len(Q))]); Q=Q+(M-Q)*.5
            for i in range(len(Q)):
                q,nn,d=sinal(T,Q[i],.3)
                if d<fo[i]: Q[i]=q+nn*fo[i]
        # a borda volta para o plano do corte
        for i in bv: Q[i,1]=Q0[i,1]+(Q[i,1]-Q0[i,1])*.25
        if rugas is not None: Q=Q+rugas(Q)
        # bainha: dobra para dentro
        b,_=beira(K); K=[list(f) for f in K]; novo={}; D={}
        for f in K:
            for i in range(len(f)): D[(f[i],f[(i+1)%len(f)])]=1
        ex=[];ew=[]
        for a,_x in list(bv.items()):
            q,nn,d=sinal(T,Q[a],.3); inner=Q[V[a]].mean(0)-Q[a]; ex.append(Q[a]-nn*max(.002,min(dobra,d-.002))+inner/ (np.linalg.norm(inner)+1e-9)*.004); ew.append(w[a]); novo[a]=len(Q)+len(ex)-1
        for a,d_ in b:
            if (a,d_) in D: K.append([d_,a,novo[a],novo[d_]])
            else: K.append([a,d_,novo[d_],novo[a]])
        return np.vstack([Q,ex]),tri(K),np.vstack([w,ew])
    nx=lambda p:abs(p[0])
    tb=lambda p:(np.array([nx(p),p[1],p[2]])-om)@db/L   # posicao no braco 0..1
    kb=cKDTree(P); wb=W[:,[i for i,k in enumerate(N) if k[-3:]=='Arm' or 'Hand' in k]].sum(1)
    ebraco=lambda p:(lambda d,i:(wb[i]/(d+1e-4)).sum()/(1/(d+1e-4)).sum()>.5)(*kb.query(p,k=3))
    # ruido macio para as dobras
    fase=rng.uniform(0,6.28,(6,)); 
    # --- camiseta
    pesc=J['Neck']; g0=np.array([0,pesc[1]+.02,pesc[2]-.055]); g1=np.array([0,J['LeftShoulder'][1]+(.0 if s=='h' else .004),pesc[2]+.075]); dg=g1-g0; ng=np.cross([1,0,0],dg); ng=ng/np.linalg.norm(ng); ng=ng*np.sign(ng[1])
    barra=J['LeftUpLeg'][1]+(.0 if s=='h' else .045); mg=.36 if s=='h' else .27
    cort_br=lambda t:[((om+db*L*t),db,lambda p:p[0]>0 and ebraco(p)),((om+db*L*t)*[-1,1,1],db*[-1,1,1],lambda p:p[0]<0 and ebraco(p))]
    gola=(g0,ng,lambda p:p[1]>om[1]-.12 and nx(p)<.2)
    tronco=lambda p,b:(p[1]>b) and (p-g0)@ng<0
    Q,K,w=molde([gola,(np.array([0,barra,0]),np.array([0,1,0]),lambda p:not ebraco(p) and nx(p)<.25)]+cort_br(mg),lambda p:(ebraco(p) and tb(p)<mg and (p-g0)@ng<0) or (not ebraco(p) and tronco(p,barra)))
    cint=J['Spine'][1]
    def f_cam(p):
        if ebraco(p): return .007+.013*ss(0,mg,tb(p))
        return .006+(.020 if s=='h' else .012)*ss(om[1]-.05,barra,p[1])
    def r_cam(Q):
        d=np.zeros_like(Q); a=np.arctan2(Q[:,0],Q[:,2]); k=ss(om[1]-.12,barra,Q[:,1])*.0035; o=np.sin(a*7+Q[:,1]*18+fase[0])*.6+np.sin(a*13-Q[:,1]*26+fase[1])*.4; ro=np.stack([np.sin(a),0*a,np.cos(a)],1); br=np.array([ebraco(p) for p in Q]); return ro*(k*(o+.4)*(~br))[:,None]
    pecas['camiseta']=pano(Q,K,w,f_cam,30,r_cam)
    # --- calca e short
    cos=J['LeftUpLeg'][1]+(.075 if s=='h' else .095); ank=J['LeftFoot'][1]
    perna=lambda p:not ebraco(p) and nx(p)<.30
    def calca(fim,larg):
        Q,K,w=molde([(np.array([0,cos,0]),np.array([0,1,0]),perna),(np.array([0,fim,0]),np.array([0,1,0]),perna)],lambda p:perna(p) and fim<p[1]<cos)
        xx=J['LeftUpLeg'][1]
        def f(p): return .005+larg*ss(xx-.02,fim,p[1])+.003*ss(cos,xx,p[1])
        def r(Q):
            c=np.stack([np.interp(Q[:,1],[ank,J['LeftLeg'][1],xx],[J['LeftFoot'][0],J['LeftLeg'][0],J['LeftUpLeg'][0]])*np.sign(Q[:,0]),np.interp(Q[:,1],[ank,J['LeftLeg'][1],xx],[J['LeftFoot'][2],J['LeftLeg'][2],J['LeftUpLeg'][2]])],1); v=Q[:,[0,2]]-c; a=np.arctan2(v[:,0],v[:,1]); jo=np.exp(-((Q[:,1]-J['LeftLeg'][1])/.07)**2)+.9*np.exp(-((Q[:,1]-ank-.05)/.06)**2)+.5*np.exp(-((Q[:,1]-xx+.04)/.05)**2); o=np.sin(Q[:,1]*95+np.sin(a*2+fase[2])*2.2+fase[3]); u=v/(np.linalg.norm(v,axis=1,keepdims=True)+1e-6); k=(jo*(o*.5+.5)*.005*(Q[:,1]<xx)); return np.stack([u[:,0]*k,0*k,u[:,1]*k],1)
        return pano(Q,K,w,f,26,r)
    pecas['calca']=calca(ank-.035,.016 if s=='h' else .010); pecas['short']=calca(J['LeftLeg'][1]+(.045 if s=='h' else .17),.018)
    # --- roupa de baixo, colada: calcao no homem, macaquinho sem alca na mulher
    barra_b=J['LeftUpLeg'][1]-(.125 if s=='h' else .10)
    if s=='h': topo_p,topo_n=np.array([0,cos,0]),np.array([0,1,0])
    else:
        a_,b_=np.array([0,.768*H,.12]),np.array([0,.733*H,-.06]); topo_p=a_; topo_n=np.cross([1,0,0],a_-b_); topo_n=topo_n/np.linalg.norm(topo_n)*np.sign(topo_n[1])
    qb=lambda p:not ebraco(p) and nx(p)<.30
    Q,K,w=molde([(topo_p,topo_n,qb),(np.array([0,barra_b,0]),np.array([0,1,0]),qb)],lambda p:qb(p) and p[1]>barra_b and (p-topo_p)@topo_n<0)
    pecas['base']=pano(Q,K,w,lambda p:.003,6 if s=='h' else 12,None,.0025); R[s]['base']=(barra_b,topo_p,topo_n)
    # --- vestido: corpo da camiseta ate a cintura e a saia rodada
    cin=J['Spine'][1]+.045; cb=cin-.022; Q,K,w=molde([gola,(np.array([0,cb,0]),np.array([0,1,0]),lambda p:not ebraco(p) and nx(p)<.25)]+cort_br(.17),lambda p:(ebraco(p) and tb(p)<.17 and (p-g0)@ng<0) or (not ebraco(p) and tronco(p,cb)))
    a1=pano(Q,K,w,lambda p:.007,34,None,.004); hem=J['LeftLeg'][1]+.035; na=72; nr=26; ys=np.linspace(cin+.004,hem,nr); an=np.linspace(0,2*np.pi,na,endpoint=False); raio=np.zeros((nr,na)); cz=np.zeros(nr); corpo=~np.array([ebraco(p) for p in P])&(abs(P[:,0])<.3)
    c0=P[corpo&(abs(P[:,1]-cin)<.015)]; z0=(c0[:,2].min()+c0[:,2].max())/2
    for i,y in enumerate(ys):
        X=P[corpo&(abs(P[:,1]-y)<.016)]; 
        for j,t in enumerate(an): raio[i,j]=max(((X[:,0])*np.sin(t)+(X[:,2]-z0)*np.cos(t)).max()+.0105,raio[i-1,j]*1.0 if i else 0)
    raio=nd.gaussian_filter(raio,(1.2,1.5),mode=('nearest','wrap')); k=ss(0,1,(cin-ys)/(cin-hem)); raio+= (k**1.2*.075)[:,None]; onda=np.sin(an*11+.7*np.sin(an*3+fase[4]))*.6+np.sin(an*17+fase[5])*.4; raio+=(k**1.4)[:,None]*onda[None]*.016
    # suporte -> contorno
    S=np.array([[r*np.sin(t),y,z0+r*np.cos(t)] for y,l in zip(ys,raio) for t,r in zip(an,l)]); SF=[[i*na+j,(i+1)*na+j,(i+1)*na+(j+1)%na,i*na+(j+1)%na] for i in range(nr-1) for j in range(na)]; sw=np.zeros((len(S),len(N))); lado=np.clip(S[:,0]/.14,-1,1); kk=np.repeat(ss(0,.55,(cin-ys)/(cin-hem)),na); sw[:,ID['LeftUpLeg']]=kk*.62*np.clip(.5+lado*.62,0,1); sw[:,ID['RightUpLeg']]=kk*.62*np.clip(.5-lado*.62,0,1); sp=np.repeat(ss(J['Hips'][1],cin+.01,ys),na); re=1-sw.sum(1); sw[:,ID['Spine']]=re*sp; sw[:,ID['Hips']]=re*(1-sp)
    dentro=S[-na:]*[.985,1,1]+[0,.006,0]; o=len(S); S=np.vstack([S,(S[-na:]-[0,0,z0])*[.97,1,.97]+[0,.004,z0],(S[-6*na:-5*na]-[0,0,z0])*[.955,1,.955]+[0,0,z0]]); sw=np.vstack([sw,sw[-na:],sw[-6*na:-5*na]]); SF+=[[(nr-1)*na+j,o+j,o+(j+1)%na,(nr-1)*na+(j+1)%na] for j in range(na)]+[[o+j,o+na+j,o+na+(j+1)%na,o+(j+1)%na] for j in range(na)]
    SF=[f for f in SF]; pecas['vestido']=(np.vstack([a1[0],S]),np.vstack([a1[1],tri(SF)+len(a1[0])]),np.vstack([a1[2],sw]))
    # --- tenis: o pe fechado (dedos juntos) e a sola
    pe=(P[:,0]>0)&(P[:,1]<ank+.03); X=P[pe]; lo=X.min(0)-.03; hi=X.max(0)+.03; h=.0028; n=np.ceil((hi-lo)/h).astype(int); gr=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1)
    TF=tri(F); AA=P[TF]; m=(AA[:,:,0].min(1)>0)&(AA[:,:,1].min(1)<ank+.06); AA=AA[m]; bx=rng.dirichlet([1,1,1],(len(AA),40)); pts=(bx[...,None]*AA[:,None]).sum(2).reshape(-1,3); no=np.repeat(np.cross(AA[:,1]-AA[:,0],AA[:,2]-AA[:,0]),40,0); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-12; dd,ii=cKDTree(pts).query(gr.reshape(-1,3)); sd=(dd*np.where(((gr.reshape(-1,3)-pts[ii])*no[ii]).sum(1)>=0,1,-1)).reshape(n); dent=sd<0; dent[:,int((ank+.028-lo[1])/h):]=False
    fora=nd.distance_transform_edt(~dent)*h; dil=fora<.016; fech=nd.distance_transform_edt(dil)*h; sf=nd.gaussian_filter(np.where(dil,-fech,nd.distance_transform_edt(~dil)*h)+.0095,1.6) ; Y=gr[...,1]; topo=ank+.012; sf=np.maximum(sf,Y-topo)
    planta=(sf<.002)&(Y<.05); pl=planta.any(1); dp=np.where(pl,-nd.distance_transform_edt(pl)*h,nd.distance_transform_edt(~pl)*h); dp=nd.gaussian_filter(dp,2); sola=np.maximum(dp[:,None,:]-.0045,np.abs(Y-.002)-.0155); sola=nd.gaussian_filter(sola,.8); su=np.minimum(sf,sola); v,f,_,_=measure.marching_cubes(su,0); v=v*h+lo; f=f[:,::-1]; tm=__import__('trimesh').Trimesh(v,f,process=True); tm=max(tm.split(only_watertight=False),key=lambda q:len(q.faces)); __import__('trimesh').smoothing.filter_taubin(tm,iterations=8); v,f=dizima(tm.vertices,tm.faces,2600)
    if __import__('trimesh').Trimesh(v,f).volume<0: f=f[:,::-1]
    kd=cKDTree(P[pe]); wt=W[pe]; _,i=kd.query(v,k=6); w1=wt[i].mean(1); cor=np.where(v[:,1]<.0165,1.,0.); v[:,1]=np.maximum(v[:,1],-.0135); f2=f[:,::-1]+len(v); mir=lambda w:np.stack([w[:,ID[k.replace('Left','#').replace('Right','Left').replace('#','Right')]] for k in N],1); pecas['tenis']=(np.vstack([v,v*[-1,1,1]]),np.vstack([f,f2]),np.vstack([w1,mir(w1)]),np.r_[cor,cor])
    # --- cabelos: volume em volta da cabeca
    ol=R[s]['olhos'][0][0].mean(0)[1]; top=H; lo=np.array([-.135,ol-.24,-.20]); hi=np.array([.135,top+.05,.19]); h=.0032; n=np.ceil((hi-lo)/h).astype(int); gr=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1); G=gr.reshape(-1,3)
    # cabeca sem as orelhas para medir a distancia
    AA=P[TF]; m=AA[:,:,1].min(1)>ol-.27; AA=AA[m]; m=np.abs(AA[:,:,0]).max(1)<.35; AA=AA[m]; bx=rng.dirichlet([1,1,1],(len(AA),10)); pts=(bx[...,None]*AA[:,None]).sum(2).reshape(-1,3); no=np.repeat(np.cross(AA[:,1]-AA[:,0],AA[:,2]-AA[:,0]),10,0); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-12; dd,ii=cKDTree(pts).query(G); sd=dd*np.where(((G-pts[ii])*no[ii]).sum(1)>=0,1,-1)
    # elipsoide do cranio: ignora orelha
    zc=.045; th=np.abs(np.arctan2(G[:,0],G[:,2]-zc)); y=G[:,1]-ol
    linha=np.interp(th,np.radians([0,28,48,62,74,84,104,122,150,180]),[.066,.063,.046,.022,-.012,.018,.016,-.03,-.068,-.078])
    dl=y-linha; crista=np.array([0,top-.012,-.02]); az=np.arctan2(G[:,0]-0,G[:,2]-crista[2]); q3=np.sin(az*3+1)*.5+np.sin(G[:,1]*40+az)*.35; fio=np.abs(np.sin(az*21+q3*1.6))**.7*.6+np.sin(az*47+q3*3)*.25
    def fecha(campo,alvo,lim=-.0035):
        c=nd.gaussian_filter(campo.reshape(n),.7); v,f,_,_=measure.marching_cubes(c,0); v=v*h+lo; f=f[:,::-1]; tm=__import__('trimesh').Trimesh(v,f,process=True); 
        d=np.array([sinal(T,p,.3)[2] for p in tm.vertices]); k=(d[tm.faces]>lim).any(1); tm.update_faces(k); tm.remove_unreferenced_vertices(); tm=__import__('trimesh').util.concatenate([q for q in tm.split(only_watertight=False) if len(q.faces)>400]); v,f=dizima(tm.vertices,tm.faces,alvo); Tm=__import__('trimesh').Trimesh(v,f,process=False)
        c0=np.array([0,ol+.02,zc]); nn=Tm.face_normals; 
        if ((Tm.triangles_center-c0)*nn).sum(1).mean()<0: f=f[:,::-1]
        return v,f
    def pesos(v):
        w=np.zeros((len(v),len(N))); k=ss(J['Neck'][1]+.02,J['Head'][1]-.02,v[:,1]); w[:,ID['Head']]=.35+.65*k; w[:,ID['Neck']]=.65*(1-k); return w
    entra=ss(-.002,.012,dl); alto=ss(-.02,.09,y)
    # curto: lados baixos, topo penteado para a frente e para cima
    frente=ss(np.radians(75),np.radians(35),th); en=ss(-.002,.010+.034*frente,dl); t=(-.010+en*(.0105+.004*ss(.0,.012+.02*frente,dl)+.017*alto*(1+.35*np.cos(np.minimum(th,1.6)))+fio*(.0015+.004*alto))); v,f=fecha(sd-t,5200); pecas['cab_curto']=(v,f,pesos(v))
    # preso, com rabo de cavalo
    en=ss(-.002,.012+.014*ss(np.radians(80),np.radians(40),th),dl); t=-.010+en*(.0145+.005*alto+fio*.0026); no_=np.array([0,ol+.045,-.085]); cam=np.array([[0,ol+.045,-.075],[0,ol+.05,-.112],[0,ol+.0,-.145],[0,ol-.07,-.150],[0,ol-.14,-.140],[0,ol-.20,-.128]]); ra=np.array([.018,.026,.034,.034,.026,.006]); f0=sd-t
    c=9*np.ones(len(G))
    for a,b,r1,r2 in zip(cam[:-1],cam[1:],ra[:-1],ra[1:]):
        k=np.clip(((G-a)@(b-a))/((b-a)@(b-a)),0,1); q=a+k[:,None]*(b-a); e=(G-q)*[.85,1,1.15]; an_=np.arctan2(e[:,0],e[:,2]); c=np.minimum(c,np.linalg.norm(e,axis=1)-(r1+(r2-r1)*k)-.002*np.sin(an_*9+G[:,1]*22))
    f0=-np.log(np.exp(-f0/.004)+np.exp(-c/.004))*.004; v,f=fecha(f0,6400); pecas['cab_rabo']=(v,f,pesos(v))
    # chanel: cobre as orelhas e vai ate o queixo
    ry=np.sqrt((G[:,0]/.101)**2+((G[:,2]-.024)/.121)**2+np.where(y>.01,((y-.01)/(top-ol+.012))**2,0))-1; r=ry*.105+.010*ss(-.03,-.12,y)*(1 if s=='m' else .6)-fio*.0024; casca=np.maximum(r,-(y+.112)); corte=np.maximum((th-np.radians(60)-.12*ss(.06,-.02,y)*0)*.10,y-(.050-.012*np.cos(th*2))); casca=np.maximum(casca,-corte); f0=casca; v,f=fecha(f0,6400,-.004); pecas['cab_chanel']=(v,f,pesos(v))
    SAI[s]=pecas; print(s,{k:(len(p[0]),len(p[1])) for k,p in pecas.items()})
pickle.dump((R,SAI),open('pecas.pkl','wb'))
