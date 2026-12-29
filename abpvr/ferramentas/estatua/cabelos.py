# cabelos e barbas esculpidos: um volume em volta da cabeca. Cada um vira um arquivo. Rodar depois de pecas.py
import bpy,pickle,numpy as np,trimesh,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from skimage import measure
R,_=pickle.load(open('pecas.pkl','rb')); rng=np.random.default_rng(3); CAB={}
bpy.ops.wm.read_factory_settings(use_empty=True)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); rad=np.radians; gau=lambda x,c,l:np.exp(-((x-c)/l)**2)
def tri(F): return np.array([t for f in F for t in [[f[0],f[i],f[i+1]] for i in range(1,len(f)-1)]])
def dizima(P,F,n):
    me=bpy.data.meshes.new('d'); me.from_pydata([tuple(p) for p in P],[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/len(F)); D=bpy.context.evaluated_depsgraph_get(); D.update(); e=o.evaluated_get(D).to_mesh(); P2=np.array([v.co[:] for v in e.vertices]); F2=tri([list(p.vertices) for p in e.polygons]); bpy.data.objects.remove(o); return P2,F2
une=lambda a,b,k=.005:-np.log(np.exp(-np.clip(a,-.2,.3)/k)+np.exp(-np.clip(b,-.2,.3)/k))*k
for s in 'hm':
    B=R[s]; P,F,J,N=B['P'],tri(B['F']),B['J'],B['ossos']; T=BVHTree.FromPolygons([Vector(p) for p in P],[list(map(int,f)) for f in F]); ID={k:i for i,k in enumerate(N)}; ol=B['olhos'][0][0].mean(0)[1]; top=P[:,1].max(); zc=.045; out={}
    AA=P[F]; m=(AA[:,:,1].min(1)>ol-.42)&(np.abs(AA[:,:,0]).max(1)<.35); AA=AA[m]; bx=rng.dirichlet([1,1,1],(len(AA),10)); pts=(bx[...,None]*AA[:,None]).sum(2).reshape(-1,3); no=np.repeat(np.cross(AA[:,1]-AA[:,0],AA[:,2]-AA[:,0]),10,0); no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-12; kd=cKDTree(pts)
    class G_:
        def __init__(g,lo,hi,h=.0032):
            g.lo=np.array([lo[0],ol+lo[1],lo[2]]); g.h=h; hi=np.array([hi[0],ol+hi[1],hi[2]]); g.n=np.ceil((hi-g.lo)/h).astype(int); G=np.stack(np.meshgrid(*[g.lo[i]+h*np.arange(g.n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3); d,i=kd.query(G,distance_upper_bound=.16); longe=~np.isfinite(d)|((np.abs(G[:,0])>.0912)&(G[:,1]>ol-.10)); i=np.minimum(i,len(pts)-1); d=np.minimum(d,.16); g.sd=d*np.where(longe|(((G-pts[i])*no[i]).sum(1)>=0),1,-1); g.x,g.y,g.z=G[:,0],G[:,1]-ol,G[:,2]; g.th=np.abs(np.arctan2(g.x,g.z-zc)); g.G=G
            _t=np.linspace(-rad(30),rad(210),481); _l=nd.gaussian_filter1d(np.interp(np.where(_t<0,-_t,np.where(_t>np.pi,2*np.pi-_t,_t)),rad([0,28,48,62,74,84,104,122,150,180]),[.066,.063,.046,.022,-.012,.018,.016,-.03,-.068,-.078]),9); g.linha=np.interp(g.th,_t,_l); g.dl=g.y-g.linha; cr=-.02; g.az=np.arctan2(g.x,g.z-cr); q=np.sin(g.az*3+1)*.5+np.sin(G[:,1]*40+g.az)*.35; g.fio=np.abs(np.sin(g.az*21+q*1.6))**.7*.6+np.sin(g.az*47+q*3)*.25; g.alto=ss(-.02,.09,g.y); g.frente=ss(rad(75),rad(35),g.th)
        def fecha(g,campo,alvo,lim=-.0035,menor=420):
            c=nd.gaussian_filter(campo.reshape(g.n),.7); c[0]=c[-1]=.05; c[:,0]=c[:,-1]=.05; c[:,:,0]=c[:,:,-1]=.05; v,f,_,_=measure.marching_cubes(c,0); v=v*g.h+g.lo; f=f[:,::-1]; tm=trimesh.Trimesh(v,f,process=True); d=[]
            for p in tm.vertices:
                q,nn,_i,dd=T.find_nearest(Vector(p),.4); d.append(dd*(1 if (Vector(p)-q).dot(nn)>=0 else -1) if q else 9)
            k=(np.array(d)[tm.faces]>lim).any(1); tm.update_faces(k); tm.remove_unreferenced_vertices(); tm=trimesh.util.concatenate([q for q in tm.split(only_watertight=False) if len(q.faces)>menor]); v,f=dizima(tm.vertices,tm.faces,alvo); vol=trimesh.Trimesh(v,f,process=False); c0=np.array([0,ol+.02,zc]); 
            if ((vol.triangles_center-c0)*vol.face_normals).sum(1).mean()<0: f=f[:,::-1]
            return v,f
    def pesos(v,solto=False):
        w=np.zeros((len(v),len(N))); k=ss(J['Neck'][1]+.02,J['Head'][1]-.02,v[:,1]) if not solto else ss(J['LeftShoulder'][1]-.06,J['Head'][1]-.01,v[:,1]); w[:,ID['Head']]=(.35+.65*k) if not solto else k
        if solto: w[:,ID['Spine2']]=(1-k)*.8; w[:,ID['Neck']]=(1-k)*.2
        else: w[:,ID['Neck']]=.65*(1-k)
        return w
    g=G_((-.15,-.24,-.20),(.15,.20,.19)); en=ss(-.002,.012+.014*ss(rad(80),rad(40),g.th),g.dl); justo=-.010+en*(.0145+.005*g.alto+g.fio*.0026)
    def poe(nome,campo,alvo,gr=g,solto=False,**k): v,f=gr.fecha(campo,alvo,**k); out[nome]=(v,f,pesos(v,solto)); print(s,nome,len(f),flush=True)
    # ---- de antes
    e2=ss(-.002,.010+.034*g.frente,g.dl); poe('curto',g.sd-(-.010+e2*(.0105+.004*ss(.0,.012+.02*g.frente,g.dl)+.015*g.alto*(1+.35*np.cos(np.minimum(g.th,1.6)))*(1-.52*ss(.044,.080,np.abs(g.x)))+g.fio*(.0015+.004*g.alto))),5200)
    def tubo(g,cam,ra,estria=9):
        c=9*np.ones(len(g.G)); cam=np.array(cam); cam=cam+[0,ol,0]
        for a,b,r1,r2 in zip(cam[:-1],cam[1:],ra[:-1],ra[1:]): k=np.clip(((g.G-a)@(b-a))/((b-a)@(b-a)),0,1); e=(g.G-(a+k[:,None]*(b-a)))*[.85,1,1.15]; an=np.arctan2(e[:,0],e[:,2]); c=np.minimum(c,np.linalg.norm(e,axis=1)-(r1+(r2-r1)*k)-.002*np.sin(an*estria+g.G[:,1]*22))
        return c
    poe('rabo',une(g.sd-justo,tubo(g,[[0,.045,-.075],[0,.05,-.112],[0,0,-.145],[0,-.07,-.150],[0,-.14,-.140],[0,-.20,-.128]],[.018,.026,.034,.034,.026,.006]),.004),6400)
    ry=np.sqrt((g.x/.101)**2+((g.z-.024)/.121)**2+np.where(g.y>.01,((g.y-.01)/(top-ol+.012))**2,0))-1; r=ry*.105+.010*ss(-.03,-.12,g.y)*(1 if s=='m' else .6)-g.fio*.0024; casca=np.maximum(np.maximum(r,-(g.y+.112)),-np.maximum((g.th-rad(60))*.10,g.y-(.050-.012*np.cos(g.th*2)))); poe('chanel',casca,6400,lim=-.004)
    # ---- novos
    poe('raspado',g.sd-(-.008+ss(-.001,.008,g.dl)*.0118),3000)
    pf=gau(g.z,.115,.055)*gau(g.x,0,.062)*ss(.055,.085,g.y); tras=np.sin(g.x*235+np.sin(g.z*30)*.8)*.5+.5; poe('topete',g.sd-(-.010+ss(-.002,.012,g.dl)*(.0135+.012*g.alto+.030*pf+tras*(.0008+.0038*g.alto))),5600)
    ris=gau(g.x,.036,.0045)*ss(.035,.06,g.y)*ss(-.03,.03,g.z); lad=np.sin((g.z*.75+g.y*.5-g.x*.25)*230+np.sin(g.x*40))*.5+.5; poe('lado',g.sd-(-.010+ss(-.002,.012+.012*g.frente,g.dl)*(.0135+.014*g.alto*(1-.35*ss(.02,.07,g.x))+lad*(.0008+.003*g.alto))-ris*.013),5600)
    bol=(np.sin(g.x*330+1)*np.sin(g.y*330)*np.sin(g.z*330+2)+.6*np.sin(g.x*190)*np.sin(g.y*210+1)*np.sin(g.z*200)); poe('afro',g.sd-(-.010+ss(-.002,.030+.030*g.frente,g.dl)*(.036+.026*g.alto+bol*.0048)),7000)
    cac=np.sin(g.az*13+np.sin(g.y*95)*1.5)*np.sin(g.y*150+np.sin(g.az*6)*1.4); poe('cacheado',g.sd-(-.010+ss(-.002,.016,g.dl)*(.019+.017*g.alto+cac*.0052)),7000)
    cri=ss(.027,.017,np.abs(g.x))*ss(-.02,.03,g.y+np.where(g.z<0,.03,0)); poe('moicano',une(g.sd-(-.008+ss(-.001,.008,g.dl)*.0112),np.where(g.dl>0,g.sd-(cri*(.030+.024*gau(g.z,.05,.09))+np.abs(np.sin(g.z*105+g.y*45))*.0045*cri-(1-cri)*.014),.05),.0025),5200)
    b0=np.array([0,ol+.088,-.092]); e=g.G-b0; rr=np.linalg.norm(e*[1,1.05,1.1],axis=1); an=np.arctan2(e[:,0],e[:,1]); poe('coque',une(g.sd-justo,rr-.040-.0028*np.sin(an*2+rr*0+np.arccos(np.clip(e[:,2]/(np.linalg.norm(e,axis=1)+1e-6),-1,1))*9),.004),6400)
    q=G_((-.21,-.36,-.24),(.21,.20,.19),.0036); en=ss(-.002,.012+.014*ss(rad(80),rad(40),q.th),q.dl); jq=-.010+en*(.0165+.007*q.alto+q.fio*.0026)
    ab=ss(.0,-.22,q.y); ell=np.sqrt((q.x/(.1005+.034*ab))**2+((q.z-.022+.028*ab)/(.121+.002*ab))**2+np.where(q.y>.01,((q.y-.01)/(top-ol+.013))**2,0))-1; cor=ell*.105-(np.abs(np.sin(q.az*17+np.sin(q.y*30)*.8))*.0036)*ss(.09,.02,q.y); risca=gau(q.x,0,.004)*ss(.03,.07,q.y); cor=cor+risca*.006; abre=np.minimum((rad(66)+rad(46)*ab-q.th)*.10,(.074-.030*ss(rad(20),rad(66),q.th)-q.y)); cor=np.maximum(cor,abre); cor=np.maximum(cor,-(q.y+.27+.012*np.sin(q.az*5))); lon=cor; lon=np.maximum(lon,.0045*ss(-.06,-.12,q.y)-q.sd-.002); poe('longo',lon,8600,q,True,lim=.0005 if False else -.0035)
    tr=9*np.ones(len(q.G))
    for sg in (1,-1):
        cam=np.array([[sg*.064,-.028,-.034],[sg*.080,-.052,-.014],[sg*.092,-.09,.004],[sg*.098,-.14,.03],[sg*.092,-.20,.075],[sg*.086,-.27,.105]]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cam,axis=0),axis=1))]
        for i,l in enumerate(np.arange(0,L[-1],.0135)):
            c=np.array([np.interp(l,L,cam[:,j]) for j in range(3)])+[0,ol,0]; c[0]+=sg*0+(.006 if i%2 else -.006); k=1-.45*l/L[-1]; tr=np.minimum(tr,np.linalg.norm((q.G-c)/[.0175*k,.0125*k,.0165*k],axis=1)*.0145*k-.0145*k)
    par=gau(q.x,0,.0035)*ss(.0,.05,q.y); poe('trancas',une(q.sd-(jq-par*.008),np.maximum(tr,.004-q.sd),.0022),8600,q,True)
    # ---- barbas (só homem)
    if s=='h':
        b=G_((-.12,-.19,-.02),(.12,.03,.20),.0026); a=.1*b.th; bo=-.0725; cima=np.interp(b.th,rad([0,20,26,40,55,68,78,86]),[-.060,-.060,-.058,-.046,-.032,-.012,.006,.010]); baixo=np.interp(b.th,rad([0,30,60,80]),[-.128,-.122,-.098,-.055]); boca=(np.sqrt((a/.0385)**2+((b.y-bo)/.0125)**2)-1)*.0125; vert=np.abs(np.sin(b.th*46+np.sin(b.y*70)*.9)); tras=ss(rad(86),rad(80),b.th)
        nariz=-.0475; big=np.minimum(np.minimum(nariz-.40*np.maximum(0,a-.010)-b.y,b.y+.0665+.20*np.maximum(0,a-.018)),(.038-a)); fz=lambda d,l:ss(-.001,l,d)
        ch=np.minimum(np.minimum(cima-b.y,b.y-baixo),boca)
        poe('cheia',b.sd-(-.008+np.maximum(fz(ch,.009)*(.0115+.010*ss(-.07,-.11,b.y)*ss(rad(70),rad(30),b.th)+vert*.0022),fz(big,.005)*(.0115+vert*.0015))*tras),5200,b)
        cav=np.minimum(np.minimum(-.058-b.y,b.y-baixo),np.minimum(boca,.047-a)); poe('cavanhaque',b.sd-(-.008+np.maximum(fz(cav,.007)*(.0110+.009*ss(-.08,-.11,b.y)+vert*.002),fz(big,.005)*(.0112+vert*.0015))),3600,b)
        poe('bigode',b.sd-(-.008+fz(big,.0055)*(.0128+.0025*gau(a,.016,.012)+vert*.0018)),1600,b)
    CAB[s]=out
pickle.dump(CAB,open('cabelos.pkl','wb'))
