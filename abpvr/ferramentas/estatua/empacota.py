import bpy
import pickle,numpy as np,json,gzip,struct,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import importlib.util
R,S=pickle.load(open('pecas.pkl','rb')); CAB=pickle.load(open('cabelos.pkl','rb')); AC=pickle.load(open('academia.pkl','rb')); [(S[s].pop('base',None),S[s].update({k:v[:3] for k,v in AC[s].items()})) for s in 'hm']; rng=np.random.default_rng(5); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def tri(F): return np.array([t for f in F for t in ([f] if len(f)==3 else [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)])])
def normais(P,F): n=np.zeros_like(P); c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,F[:,k],c) for k in range(3)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
RA=rng.normal(size=(56,3)); RA/=np.linalg.norm(RA,axis=1,keepdims=True)
def bv(P,F): return BVHTree.FromPolygons([Vector(p) for p in P],[list(map(int,f)) for f in F])
def ao(P,N,Ts,mx=.4):
    o=np.zeros(len(P))
    for i,(p,n) in enumerate(zip(P,N)):
        c=RA@n; a=0;b=0; q=Vector(p+n*.0025)
        for r,k in zip(RA,c):
            if k<.08: continue
            b+=k; d=min([h[3] if (h:=T.ray_cast(q,Vector(r),mx))[0] else mx for T in Ts]); a+=k*min(1,d/mx)**.6
        o[i]=a/b
    return o
BIT={'camiseta':1,'calca':2,'short':4,'vestido':8,'tenis':16}; saida=sys.argv[1]
for s in 'hm':
    B=R[s]; P=B['P']; F=tri(B['F']); J=B['J']; n=len(P); N=normais(P,F); T=bv(P,F); W=np.zeros((n,len(B['ossos']))); np.put_along_axis(W,B['WI'],B['WW'],1)
    viz=[set() for _ in range(n)]; [viz[a].update(f) for f in F for a in f]
    cob={}; braco=W[:,[i for i,k in enumerate(B['ossos']) if k[-3:]=='Arm' or 'Hand' in k]].sum(1)>.5; hem=J['LeftLeg'][1]+.035; cin=J['Spine'][1]
    for k in [*AC[s],'camiseta','calca','short','vestido','tenis']:
        p=S[s][k]; Tp=bv(p[0],p[1]); d=np.array([Tp.ray_cast(Vector(x-m*.004),Vector(m),.07)[0] is not None for x,m in zip(P,N)])
        if k=='vestido': d|=(~braco)&(P[:,1]>hem+.09)&(P[:,1]<cin)
        if k=='tenis': d|=P[:,1]<J['LeftFoot'][1]-.01
        if k in AC[s]: d=AC[s][k][3]
        d=d if k in AC[s] else np.array([all(d[j] for j in viz[i]) for i in range(n)]); cob[k]=d; print(s,k,'escondidos',d.sum())
    a=ao(P,N,[T]); a=np.clip((a-.25)/.62,0,1)**.8*.62+.38
    e=B['olhos'][0][0].mean(0)
    # o lado de dentro da boca e do nariz fica quase preto: pontos tapados por outra parte do rosto, olhando de fora
    dentro=np.zeros(n,bool)
    for i in np.where((P[:,1]>e[1]-.115)&(P[:,1]<e[1]-.030)&(P[:,2]>.045)&(abs(P[:,0])<.045))[0]:
        r=np.array([P[i,0],0,P[i,2]-.0]); r/=np.linalg.norm(r); dentro[i]=T.ray_cast(Vector(P[i]+r*.0008+N[i]*.0002),Vector(r),.3)[0] is not None
    a=np.where(dentro,.04,a); print(s,'dentro da boca e do nariz',dentro.sum())
    V=[];I=[];A=[];WW=[]; o=0
    for E,ef in B['olhos']:
        ef=tri(ef); t=np.ones(len(E)); w=np.zeros((len(E),W.shape[1])); w[:,B['ossos'].index('Head')]=1; V.append(E);I.append(ef+o);A.append(t);WW.append(w); o+=len(E)
    # quanto cada ponto e orelha: olhando para dentro da cabeca, ela tem outra pele logo atras; o couro cabeludo nao
    ore=np.zeros(n)
    for i in np.where((abs(P[:,0])>.060)&(P[:,1]>e[1]-.075)&(P[:,1]<e[1]+.045)&(P[:,2]>-.035)&(P[:,2]<.075))[0]:
        g=np.sign(P[i,0]); q=P[i].copy(); q[0]-=g*.0008; h=T.ray_cast(Vector(q),Vector((-g,0,0)),.034); q2=P[i].copy(); q2[0]+=g*.0008; h2=T.ray_cast(Vector(q2),Vector((g,0,0)),.034); ore[i]=(h[0] is not None) or (h2[0] is not None)
    for _ in range(3): ore=.5*ore+.5*np.array([ore[list(v)].mean() for v in viz])
    print(s,'pontos de orelha',(ore>.5).sum()); ore8=np.round(np.clip(ore*1.25-.12,0,1)*255).astype('u1')
    malhas={'corpo':(P,F,W,a),'olhos':(np.vstack(V),np.vstack(I),np.vstack(WW),np.concatenate(A))}
    pc={k:v for k,v in S[s].items() if k[:4]!='cab_'}; pc.update({'cab_'+k:v for k,v in CAB[s].items()})
    for k,p in pc.items():
        q,f,w=p[0],np.array(p[1]),p[2]; m=normais(q,f); t=ao(q,m,[bv(q,f),T] if k[:3]!='cab' else [bv(q,f)],.25); t=np.clip((t-.2)/.65,0,1)**.8*.6+.4
        if k[:4]=='base': t=np.maximum(t,.62)
        elif len(p)>3: t=np.where(p[3]>.5,np.minimum(1,t*1.0),t*.86)
        malhas[k]=(q,f,w,t)
    def grava(nome,H,ks):
        buf=b''; H['malhas']={}
        def poe(a):
            nonlocal buf
            while len(buf)%4: buf+=b'\0'
            i=len(buf); buf+=a.tobytes(); return i
        for k in ks:
            q,f,w,t=malhas[k]; lo=q.min(0); es=(q.max(0)-lo)/65535; ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww=ww/ww.sum(1,keepdims=True); wq=np.round(ww*255).astype(int); wq[:,0]+=255-wq.sum(1)
            H['malhas'][k]={'n':len(q),'f':len(f)*3,'min':lo.tolist(),'esc':es.tolist(),'pos':poe(np.round((q-lo)/es).astype('<u2')),'osso':poe(ix.astype('u1')),'peso':poe(wq.astype('u1')),'luz':poe(np.round(np.clip(t,0,1)*255).astype('u1')),'faces':poe(f.astype('<u2'))}
            if k=='corpo': H['malhas'][k]['orelha']=poe(ore8)
            if k in cob: H['malhas'][k]['cobre']=poe(np.packbits(cob[k],bitorder='little'))
        h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); z=gzip.compress(struct.pack('<I',len(h))+h+buf,9,mtime=0); open(f'{saida}/{nome}_{s}.bin','wb').write(z); print(nome,s,'KB',len(z)//1024)
    grava('estatua/corpo',{'altura':float(P[:,1].max()),'olhos':[round(float(x),5) for x in e],'ossos':[{'n':k,'p':[round(float(x),5) for x in J[k]]} for k in B['ossos']]},['corpo','olhos',*AC[s]])
    for k in malhas:
        if k[:4]=='cab_': grava('cabeca/'+k[4:],{},[k])
    for k in ['camiseta','calca','short','vestido','tenis']: grava('roupas/'+k,{},[k])
