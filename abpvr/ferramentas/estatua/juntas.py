import pickle,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
R=pickle.load(open('base.pkl','rb'))
print('uv iguais como conjunto:',len({tuple(np.round(t,4)) for f in R['h']['U'] for t in f}&{tuple(np.round(t,4)) for f in R['m']['U'] for t in f}),len({tuple(np.round(t,4)) for f in R['h']['U'] for t in f}))
G={'h':dict(quadril=.93,coxa=(.092,.875),joelho=.475,torn=.088,coluna=[.985,1.10,1.22],pesc=1.425,cab=1.495,clav=(.022,1.385),ombro=(.183,1.345,-.03),punho=(.372,.885)),
   'm':dict(quadril=.885,coxa=(.082,.83),joelho=.455,torn=.082,coluna=[.94,1.055,1.175],pesc=1.378,cab=1.45,clav=(.02,1.335),ombro=(.152,1.312,-.02),punho=(.352,.835))}
for s,g in G.items():
    P=R[s]['P']; F=R[s]['F']; n=len(P); E={tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in F for i in range(len(f))}; E=np.array(list(E)); w=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1); A=coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr()
    J={}; esq=P[:,0]>0
    def fatia(m,y,dy=.02): q=m&(abs(P[:,1]-y)<dy); X=P[q]; return np.array([(X[:,0].min()+X[:,0].max())/2,y,(X[:,2].min()+X[:,2].max())/2])
    braco=(P[:,0]>np.interp(P[:,1],[.6,1.1,1.25],[.2,.2,.19]))&(P[:,1]>.6) ; tronco=~braco&(abs(P[:,0])<.19)
    J['Hips']=np.array([0,g['quadril'],fatia(tronco,g['quadril'])[2]*.6-.005])
    for k,y in zip(['Spine','Spine1','Spine2'],g['coluna']): c=fatia(tronco&(abs(P[:,0])<.08),y); J[k]=np.array([0,y,c[2]-.025])
    c=fatia(abs(P[:,0])<.07,g['pesc'],.012); J['Neck']=np.array([0,g['pesc'],c[2]-.012]); c=fatia(abs(P[:,0])<.07,g['cab'],.012); J['Head']=np.array([0,g['cab'],.022]); J['Head_fim']=np.array([0,P[:,1].max(),.04])
    J['LeftUpLeg']=np.array([*g['coxa'],J['Hips'][2]]); perna=esq&~braco&(P[:,1]<g['quadril'])
    J['LeftLeg']=fatia(perna,g['joelho']); J['LeftFoot']=fatia(perna,g['torn'],.012); 
    pe=P[perna&(P[:,1]<.07)]; zf=pe[:,2].max(); q=pe[abs(pe[:,2]-(zf-.068))<.012]; J['LeftToeBase']=np.array([q[:,0].mean(),.022,zf-.068]); q=pe[pe[:,2]>zf-.015]; J['LeftToe_fim']=np.array([q[:,0].mean(),.015,zf])
    J['LeftShoulder']=np.array([*g['clav'],J['Neck'][2]+.02]); om=np.array(g['ombro']); 
    # punho e cotovelo pelo centro da fatia perpendicular
    pu=np.array([*g['punho'],0.]); bm=esq&(P[:,0]>.2)&(P[:,1]>.6); q=P[bm&(np.linalg.norm(P[:,:2]-pu[:2],axis=1)<.035)]; pu[2]=(q[:,2].min()+q[:,2].max())/2; pu[:2]=(q[:,:2].min(0)+q[:,:2].max(0))/2
    d=(pu-om)/np.linalg.norm(pu-om); co=om+(pu-om)*.535
    for _ in range(3): q=P[bm&(abs((P-co)@d)<.012)&(np.linalg.norm(P-co,axis=1)<.09)]; co=(q.min(0)+q.max(0))/2
    J['LeftArm'],J['LeftForeArm'],J['LeftHand']=om,co,pu
    # dedos
    mao=np.where(esq&((P-pu)@d>-.005)&(P[:,0]>.28)&(P[:,1]<pu[1]+.03))[0]; sub=A[mao][:,mao]; ini=mao[np.argsort(abs((P[mao]-pu)@d))[:30]]; pos={v:i for i,v in enumerate(mao)}; D=dijkstra(sub,indices=[pos[v] for v in ini],min_only=True); D[~np.isfinite(D)]=0
    viz=cKDTree(P[mao]).query_ball_point(P[mao],.013); tips=[i for i in range(len(mao)) if D[i]>.055 and D[i]>=max(D[j] for j in viz[i])-1e-9]; 
    # junta picos do mesmo dedo
    DT=dijkstra(sub,indices=tips); ok=[]
    for a in sorted(range(len(tips)),key=lambda a:-D[tips[a]]):
        if all(DT[a][tips[b]]>.05 for b in ok): ok.append(a)
    ok=ok[:5]; pt=np.array([P[mao[tips[a]]] for a in ok]); pol=max(range(len(ok)),key=lambda k:pt[k][1]); 
    resto=sorted([k for k in range(len(ok)) if k!=pol],key=lambda k:-pt[k][2]); print(s,'pontas',np.round(pt,3).tolist(),'n',len(tips))
    def anel(a,r): q=P[mao[abs(DT[ok[a]]-r)<.0035]]; return (q.min(0)+q.max(0))/2
    ordem=[pol]+resto
    for nome,k in zip(['Thumb','Index','Middle','Ring','Pinky'],ordem):
        tip=pt[k]
        if nome=='Thumb':
            b1,b2=anel(k,.029),anel(k,.058); J['LeftHandThumb3'],J['LeftHandThumb2']=b1,b2; J['LeftHandThumb1']=pu+(b2-pu)*.42
        else:
            viz2=[x for x in resto if x!=k]; Lw=min(DT[ok[k]][tips[ok[x]]] for x in viz2)/2; T=Lw*1.28; a,b=anel(k,.55*Lw),anel(k,.88*Lw); u=(b-a)/np.linalg.norm(b-a)
            J[f'LeftHand{nome}3'],J[f'LeftHand{nome}2']=anel(k,.27*T),anel(k,.55*T); J[f'LeftHand{nome}1']=b+u*(T-.88*Lw)*1.0; print('  ',nome,'web',round(Lw,3))
        J[f'LeftHand{nome}_fim']=tip
    for k in list(J):
        if k.startswith('Left'): J['Right'+k[4:]]=J[k]*[-1,1,1]
    R[s]['J']=J
pickle.dump(R,open('base2.pkl','wb'))
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig,ax=plt.subplots(2,3,figsize=(21,21)); 
for r,s in enumerate('hm'):
    P,J=R[s]['P'],R[s]['J']
    for a,(i,j,box) in enumerate([(0,1,(-.1,.5,0,1.7)),(2,1,(-.3,.3,0,1.7)),(2,1,(-.02,.2,.68,.92))]):
        A=ax[r,a]; m=P[:,0]>(.3 if a==2 else -9); A.scatter(P[m,i],P[m,j],s=1 if a<2 else 6,c='#999'); 
        for k,p in J.items():
            if k.startswith('Right') or a==2 and 'Hand' not in k: continue
            A.plot(p[i],p[j],'r.' if 'fim' not in k else 'b.'); A.text(p[i],p[j],k.replace('Left','').replace('Hand',''),fontsize=7)
        A.set_xlim(box[:2]); A.set_ylim(box[2:]); A.set_aspect('equal')
plt.tight_layout(); plt.savefig('juntas.png',dpi=62)
