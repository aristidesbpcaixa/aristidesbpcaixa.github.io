/* modelagem_3d — Exportar.js: grava o personagem num arquivo .glb (abre no Blender, Unity, Unreal, Godot e em visualizadores 3D).
     await exportar(corpo, animacoes, junta) -> Blob     junta = tudo numa malha só (cada material é uma parte dela)
   Vai: corpo, rosto pintado, olhos, cabelo, barba, roupas e roupa de baixo, em malhas separadas; esqueleto com os pesos; as animações da aba Movimento. Medida em metros, pés em y = 0, de frente para +z, na pose de descanso.
   O personagem da tela não é tocado: tudo é feito numa cópia. */
import { Bone, BufferAttribute, BufferGeometry, Group, Matrix4, mergeGeometries, Skeleton, SkinnedMesh } from "three"; import { GLTFExporter } from "modelagem/GLTFExporter";
const PRIMEIRO = ["corpo", "rosto", "olhos"];
/* só os pontos que alguma face usa */
function enxuta(g) { const I = g.index.array, novo = new Map(), idx = new Uint32Array(I.length); I.forEach((v, i) => { let n = novo.get(v); if (n === undefined) novo.set(v, n = novo.size); idx[i] = n; }); const r = new BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, d = new a.array.constructor(novo.size * s); for (const [v, n] of novo) for (let j = 0; j < s; j++) d[n * s + j] = a.array[v * s + j]; r.setAttribute(k, new BufferAttribute(d, s, a.normalized)); } r.setIndex(new BufferAttribute(novo.size > 65535 ? idx : Uint16Array.from(idx), 1)); return r; }
export async function exportar(corpo, animacoes, junta = false) {
    /* esqueleto novo, em metros e só com os ossos que mexem na malha: Personagem > Bip01 > Bip01_Pelvis... */
    const M0 = corpo.malhas[0].skeleton.bones, usa = new Set(["Bip01"]), ossos = new Map(), raiz = new Group(), pai = corpo.modelo.getObjectByName("Bip01").parent, K = pai.scale.x, sobe = v => v * K; for (const b of M0) for (let o = b; o && !usa.has(o.name); o = o.parent) usa.add(o.name); raiz.name = "Personagem";
    const faz = (o, em) => { if (!usa.has(o.name)) return; const d = corpo.descanso.get(o.name), n = new Bone(); n.name = o.name; n.position.copy(d.p).multiplyScalar(K); n.quaternion.copy(d.q); em.add(n); ossos.set(o.name, n); for (const f of o.children) faz(f, n); }; faz(corpo.modelo.getObjectByName("Bip01"), raiz); const B = ossos.get("Bip01"); B.position.y += corpo.alt; raiz.updateMatrixWorld(true);
    /* a malha foi feita nesta pose: a posição dos ossos agora é a de descanso. Bip01 vai no fim da lista, para não mudar o número dos outros */
    const S = new Skeleton([...M0.map(b => ossos.get(b.name)), B]), feitas = [], soltas = []; for (const m of [...corpo.malhas].sort((a, b) => (PRIMEIRO.indexOf(a.name) + 9) % 9 - (PRIMEIRO.indexOf(b.name) + 9) % 9)) { if (junta) { soltas.push([enxuta(m.geometry), m.material]); continue; } const n = new SkinnedMesh(enxuta(m.geometry), m.material); n.name = m.name; raiz.add(n); n.bind(S, new Matrix4()); feitas.push(n); }
    if (junta) { const g = mergeGeometries(soltas.map(x => x[0]), true); soltas.forEach(x => x[0].dispose()); if (!g) throw new Error("as peças não se juntaram"); const n = new SkinnedMesh(g, soltas.map(x => x[1])); n.name = "personagem"; raiz.add(n); n.bind(S, new Matrix4()); feitas.push(n); }
    /* as animações também em metros; os pés ficam no chão: a diferença entra no quadril */
    const clips = animacoes.map(c => { const n = c.clone(); n.tracks = n.tracks.filter(t => ossos.has(t.name.split(".")[0]) && !t.name.endsWith(".scale")); for (const t of n.tracks) if (t.name.endsWith(".position")) { t.values = t.values.map(sobe); if (t.name === "Bip01.position") for (let i = 1; i < t.values.length; i += 3) t.values[i] += corpo.alt + corpo.falta; } return n; });
    try { return new Blob([await new GLTFExporter().parseAsync(raiz, { binary: true, animations: clips, onlyVisible: false })], { type: "model/gltf-binary" }); } finally { for (const n of feitas) n.geometry.dispose(); S.dispose(); }
}
/* nome_vDDMMAAHHMM.tipo */
export function carimbo(d = new Date()) { const p = n => String(n).padStart(2, "0"); return p(d.getDate()) + p(d.getMonth() + 1) + p(d.getFullYear() % 100) + p(d.getHours()) + p(d.getMinutes()); }
export function baixar(blob, nome) { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
