import bpy,sys,numpy as np,pickle
bpy.ops.wm.open_mainfile(filepath='baixado/human_base_meshes_bundle.blend',use_scripts=False)
R={}
for s,n in (('h','GEO-body_male_realistic'),('m','GEO-body_female_realistic')):
    o=bpy.data.objects[n]; me=o.data; K=me.shape_keys; print(n,o.matrix_basis.to_euler(),o.matrix_basis.translation, K and [(k.name) for k in K.key_blocks])
    M=np.array(o.matrix_basis.to_3x3()); src=K.key_blocks[-1].data if K else me.vertices
    P=np.array([v.co[:] for v in src])@M.T
    F=[list(p.vertices) for p in me.polygons]; uv=me.uv_layers[0]; U=[[tuple(uv.uv[l].vector) for l in p.loop_indices] for p in me.polygons]
    ol=[]
    for q in o.children:
        if q.type=='MESH' and 'eye' in q.name:
            L=np.array([v.co[:] for v in q.data.vertices]); MM=np.array(q.matrix_parent_inverse@q.matrix_basis); L=L@MM[:3,:3].T+MM[:3,3]; ol.append((L@M.T,[list(p.vertices) for p in q.data.polygons]))
    # y para cima, frente +z (blender: frente -y, z para cima)
    c=lambda X:np.stack([X[:,0],X[:,2],-X[:,1]],1); P=c(P); z=P[:,1].min(); P[:,1]-=z; mx=(P[:,0].max()+P[:,0].min())/2; print('meio x',mx,'altura',P[:,1].max()); 
    ol=[(c(L)-[0,z,0],f) for L,f in ol]; R[s]=dict(P=P,F=F,U=U,olhos=ol)
    for L,_ in ol: print('olho',L.mean(0))
print('mesma malha:',R['h']['F']==R['m']['F'], 'mesmo uv',R['h']['U'][:3]==R['m']['U'][:3])
# simetria
for s in 'hm':
    P=R[s]['P']; from scipy.spatial import cKDTree; d,i=cKDTree(P).query(P*[-1,1,1]); print('simetria',s,d.max())
pickle.dump(R,open('base.pkl','wb'))
