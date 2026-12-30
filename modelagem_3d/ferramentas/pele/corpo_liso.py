"""Junta a roupa de baixo ao corpo: os pontos da pele que ficam embaixo dela vão para a superfície dela, já lisa. O corpo vira uma peça só, de manequim, sem detalhe nenhum ali.
Uso, com bpy: python3 corpo_liso.py. Grava modelos/estatua/liso_h.bin e liso_m.bin: gzip de n (u32), pontos (u16 x n), quanto andam (i16 x 3n, em 0,01 mm)."""
import bpy,gzip,json,struct,sys,numpy as np
from mathutils import Vector
from pathlib import Path
M=str(Path(__file__).resolve().parents[2]/'modelos/estatua')+'/'
def ler(s):
    b=gzip.decompress(open(M+f'corpo_{s}.bin','rb').read()); k=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+k]); i=4+k; R={}
    for n,m in H['malhas'].items():
        p=np.frombuffer(b,'<u2',m['n']*3,i+m['pos']).reshape(-1,3)*np.array(m['esc'])+np.array(m['min']); f=np.frombuffer(b,'<u2',m['f'],i+m['faces']).reshape(-1,3)
        c=np.unpackbits(np.frombuffer(b,'u1',(R['corpo'][0].shape[0]>>3)+1 if n!='corpo' else 1,i+m['cobre']),bitorder='little') if 'cobre' in m and n!='corpo' else None
        R[n]=(p,f,c)
    return R
from mathutils.bvhtree import BVHTree
import math
OUT={}
for s in 'hm':
    R=ler(s); P,F,_=R['corpo']; P=P.astype(float); Q=P.copy(); n=len(P)
    V=[set() for _ in range(n)]
    for a,b,c in F: V[a]|={b,c};V[b]|={a,c};V[c]|={a,b}
    N=np.zeros((n,3)); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(N,F[:,k],fn) for k in range(3)]; N/=np.linalg.norm(N,axis=1)[:,None]
    todos=np.zeros(n,bool); TT={}; dono={}; W=np.zeros(n)
    for k in ('base','baseCima'):
        if k not in R: continue
        p,f,c=R[k]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; T=BVHTree.FromPolygons([tuple(x) for x in p],[tuple(int(i) for i in t) for t in f])
        # borda da peca, com pontos repetidos juntos
        u,inv=np.unique(np.round(p*5e3),axis=0,return_inverse=True); inv=inv.ravel(); E={}
        for t in f:
            for i in range(3): a,b=sorted((inv[t[i]],inv[t[(i+1)%3]])); E[(a,b)]=E.get((a,b),0)+1
        TT[k]=T
        bo=np.array(sorted({v for e,q in E.items() if q==1 for v in e})); bo=np.array([p[np.nonzero(inv==v)[0][0]] for v in bo]); print(s,k,'borda',len(bo))
        cob=set(np.nonzero(c[:n])[0].tolist())
        for i in range(n):
            co,no,_,d=T.find_nearest(Vector(P[i]),.035)
            if co is None: continue
            co=np.array(co); no=np.array(no)
            if i not in cob and (d>.006 or np.dot(co-P[i],N[i])<0): continue
            b=np.sqrt(((bo-P[i])**2).sum(1).min()) if len(bo) else 1
            w=min(1,max(0,(b-.001)/.012)); 
            if i in cob: w=max(w,.999 if b>.012 else w)
            Q[i]=P[i]*(1-w)+(co-no*.0013)*w; todos[i]=True; W[i]=w; dono[i]=k
    idx=np.nonzero(todos)[0]
    for _ in range(4):
        A=Q.copy()
        for i in idx: A[i]=Q[i]*(1-.45*W[i])+.45*W[i]*np.mean([Q[j] for j in V[i]],axis=0)
        for i in idx:
            co,no,_i,d=TT[dono[i]].find_nearest(Vector(A[i]),.08)
            if co is not None: A[i]=A[i]*(1-W[i])+(np.array(co)-np.array(no)*.0013)*W[i]
        Q=A
    print(s,'mexidos',len(idx),'max',np.linalg.norm(Q-P,axis=1).max().round(4)); OUT[s]=(Q,F,P,idx)

    i=idx; d=np.round((Q-P)[i]*1e5).astype('<i2'); open(M+f'liso_{s}.bin','wb').write(gzip.compress(struct.pack('<I',len(i))+i.astype('<u2').tobytes()+d.tobytes(),9,mtime=0))
