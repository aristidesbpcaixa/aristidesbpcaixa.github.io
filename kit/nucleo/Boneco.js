/* =====================================================================
   kit — nucleo/Boneco.js
   Outras pessoas e personagens, com o mesmo corpo e as mesmas animações do jogador (modelos/pessoa.glb). Serve para os amigos e para os adversários.
     const b = new Boneco(jogo); b.position…; b.animar(dt, velocidade); b.apontar("d", 0, direção); b.vestir("Bip01_Head", objeto)
   vestir() prende uma peça (armadura, chapéu) num osso; a peça é feita nas medidas do corpo em pé, de frente para +z.
   ===================================================================== */
import { Group, AnimationMixer, Skeleton, Vector3 } from "three";
import { virarOsso, misturar, acharBracos } from "kit/Jogador";
const v = new Vector3(), Y = new Vector3(0, 1, 0);

/* cópia com esqueleto próprio */
function copiar(orig) { const c = orig.clone(true), de = [], para = []; orig.traverse(o => de.push(o)); c.traverse(o => para.push(o)); const mapa = new Map(de.map((o, i) => [o, para[i]])); de.forEach((o, i) => { if (!o.isSkinnedMesh) return; const n = para[i]; n.skeleton = new Skeleton(o.skeleton.bones.map(b => mapa.get(b)), o.skeleton.boneInverses); n.bindMatrix.copy(o.bindMatrix); }); return c; }

/* sentado no cavalo: pernas abertas nos estribos e mãos nas rédeas. j = Jogador ou Boneco */
export function cavalgar(j, balanco = 0) { const O = n => j.modelo.getObjectByName("Bip01_" + n); for (const [l, s, a] of [["R", 1, "d"], ["L", -1, "e"]]) { const c = O(l + "_Thigh"), k = O(l + "_Calf"), p = O(l + "_Foot"), t = O(l + "_Toe0"); if (!c || !k || !p) return; virarOsso(c, k, j.frente(s * .62, -.5 + balanco, .62)); virarOsso(k, p, j.frente(s * .12, -1, -.3)); if (t) virarOsso(p, t, j.frente(s * .2, -.12, 1)); j.apontar(a, 0, j.frente(s * .2, -.9, .32)); j.apontar(a, 1, j.frente(-s * .3, .02 - balanco, 1)); } }
/* altura do corpo sobre a sela, e recuo */
export const NA_SELA = { y: .7, z: -.1 };

export class Boneco extends Group {
    constructor(jogo, { corpo = true } = {}) {
        super(); const j = jogo.jogador; this.modelo = copiar(j.modelo); this.add(this.modelo); this.modelo.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.visible = corpo; } }); this.mixer = new AnimationMixer(this.modelo); this.anim = {}; for (const c of j.animacoes) { const k = this.mixer.clipAction(c); k.play(); k.setEffectiveWeight(c.name === "parado" ? 1 : 0); k.time = Math.random() * c.duration; this.anim[c.name] = k; } this.braco = acharBracos(this.modelo);
    }
    osso(n) { return this.modelo.getObjectByName(n); }
    /* cor da roupa e da pele, sem mexer no modelo dos outros */
    pintar(cor) { this.modelo.traverse(o => { if (o.isMesh && o.isSkinnedMesh) { o.material = o.material.clone(); o.material.color.set(cor); } }); return this; }
    /* põe todos os ossos na posição de descanso do modelo e prende a peça no osso, sem mudar o tamanho */
    vestir(nome, peca) {
        const o = this.osso(nome); if (!o) return peca; if (!this.pe) { this.pe = new Map(); let pele = null; this.modelo.traverse(x => { if (!x.isSkinnedMesh) return; pele = pele || x; x.skeleton.bones.forEach((b, i) => this.pe.set(b, x.skeleton.boneInverses[i].clone().multiply(x.bindMatrix))); }); this.updateMatrixWorld(true); this.volta = pele.matrixWorld.clone().invert().multiply(this.matrixWorld); }
        const m = this.pe.get(o); if (!m) return peca; const g = new Group(); g.matrixAutoUpdate = false; g.matrix.copy(m).multiply(this.volta); g.add(peca); o.add(g); return peca;
    }
    animar(dt, vel = 0) { misturar(this.anim, vel, dt); this.mixer.update(dt); this.updateMatrixWorld(true); }
    frente(x, y, z, s = new Vector3()) { return s.set(-x, y, z).normalize().applyAxisAngle(Y, this.rotation.y + this.giroPai()); }
    giroPai() { if (!this.parent) return 0; const e = this.parent.matrixWorld.elements; return Math.atan2(e[8], e[10]); }
    apontar(lado, i, dir, forca = 1) { const o = this.braco && this.braco[lado]; if (o && o[i + 1]) virarOsso(o[i], o[i + 1], dir, forca); }
    /* leva a mão até um ponto do mundo, dobrando o cotovelo */
    alcancar(lado, alvo) { const o = this.braco && this.braco[lado]; if (!o) return; const P = i => new Vector3().setFromMatrixPosition(o[i].matrixWorld), s = P(0), a = P(1).distanceTo(s), b = P(2).distanceTo(P(1)), d = v.copy(alvo).sub(s), n = Math.min(d.length(), (a + b) * .995), dir = d.clone().normalize(), c = Math.max(-1, Math.min(1, (a * a + n * n - b * b) / (2 * a * n))), h = Math.acos(c), p = this.frente(lado === "d" ? .5 : -.5, -1, -.25), e = p.addScaledVector(dir, -p.dot(dir)).normalize(), cot = s.clone().addScaledVector(dir, Math.cos(h) * a).addScaledVector(e, Math.sin(h) * a); virarOsso(o[0], o[1], cot.sub(s).normalize()); const q = P(1); virarOsso(o[1], o[2], s.addScaledVector(dir, n).sub(q).normalize()); }
    mao(lado, s = new Vector3()) { const o = this.braco[lado]; s.setFromMatrixPosition(o[2].matrixWorld); return s.lerp(v.setFromMatrixPosition(o[3].matrixWorld), .75); }
    desmontar() { this.removeFromParent(); this.mixer.stopAllAction(); }
}
