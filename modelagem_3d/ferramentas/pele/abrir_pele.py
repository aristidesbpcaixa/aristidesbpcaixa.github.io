"""Abre a pele do corpo num plano, para o spray (modelos/estatua/pele_h.bin e pele_m.bin). Uso, com bpy: python3 abrir_pele.py
Arquivo gzip: n (u32), origem (u16 x n), uv (u16 x 2n), faces (u16 x 3f)."""
import bpy,sys,gzip,json,struct,math,numpy as np
from pathlib import Path
M=Path(__file__).resolve().parents[2]/'modelos/estatua'
def ler(s):
    b=gzip.decompress((M/f'corpo_{s}.bin').read_bytes()); k=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+k]); m=H['malhas']['corpo']; i=4+k
    p=np.frombuffer(b,'<u2',m['n']*3,i+m['pos']).reshape(-1,3)*np.array(m['esc'])+np.array(m['min']); return p,np.frombuffer(b,'<u2',m['f'],i+m['faces']).reshape(-1,3)
ANG=float(sys.argv[1]) if len(sys.argv)>1 else 70
for s in 'hm':
    P,F=ler(s)
    bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('c'); me.from_pydata(P.tolist(),[],F.tolist()); o=bpy.data.objects.new('c',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); assert len(me.polygons)==len(F)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ANG),island_margin=.006,area_weight=.2,correct_aspect=True); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004,shape_method='CONCAVE',rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    uv=np.zeros(len(me.loops)*2); me.uv_layers.active.data.foreach_get('uv',uv); uv=np.round(np.clip(uv.reshape(-1,2),0,1)*65535).astype('<u2'); L=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',L); assert np.array_equal(L.reshape(-1,3),F)
    u,inv=np.unique(np.column_stack([L,uv]),axis=0,return_inverse=True); inv=inv.ravel(); n=len(u); print('pontos',len(P),'->',n); a=uv.reshape(-1,3,2)/65535.; ar=abs((a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,2,0]-a[:,0,0])*(a[:,1,1]-a[:,0,1])).sum()/2; print('aproveitamento',round(ar,2))
    z=gzip.compress(struct.pack('<I',n)+u[:,0].astype('<u2').tobytes()+u[:,1:].astype('<u2').tobytes()+inv.astype('<u2').tobytes(),9,mtime=0); (M/f'pele_{s}.bin').write_bytes(z); print('KB',len(z)//1024)
