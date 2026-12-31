/* =====================================================================
   modelagem_3d — Bau.js
   O baú de madeira que fica no chão no modo JOGAR, com os jogos e as armas dentro. A forma é a do baú do abpvr (blocos/bau/Bau.js).
     const b = new Bau(jogo); b.montar(casa) põe no espaço · b.abrir(sim) · b.mira(o, d) = distância até ele, ou null · b.mini(o, d, perto) = a miniatura apontada · b.animar(dt)
   Nos óculos as miniaturas flutuam em cima, uma para cada coisa de ITENS; no celular ele abre a lista (Caixa.js). Coisa nova no baú = uma linha em ITENS.
   ===================================================================== */
import { Box3, BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, RepeatWrapping, RoundedBoxGeometry, SRGBColorSpace, Vector3 } from "three";
const v = new Vector3(), w = new Vector3(), POR = 5;
export const ITENS = { dama: ["Dama", "⛀", "abpvr/dama/Dama"], xadrez: ["Xadrez", "♞", "abpvr/xadrez/Xadrez"], sinuca: ["Sinuca", "🎱", "abpvr/sinuca/Sinuca"], basquete: ["Basquete", "🏀", "abpvr/basquete/Basquete"], boliche: ["Boliche", "🎳", "abpvr/boliche/Boliche"],
    pistola: ["Pistola", "🔫", "abpvr/armas/pistola", 1], revolver: ["Revólver", "🔫", "abpvr/armas/revolver", 1], escopeta: ["Escopeta", "🔫", "abpvr/armas/escopeta", 1], metralhadora: ["Submetralhadora", "🔫", "abpvr/armas/metralhadora", 1], fuzil: ["Fuzil", "🔫", "abpvr/armas/fuzil", 1] };
export const ehArma = id => !!ITENS[id][3];
/* o jogo (uma classe) ou a arma (um objeto com montar()) */
export async function coisa(id) { const m = await import(ITENS[id][2]); return ehArma(id) ? m.default : Object.values(m).find(x => typeof x === "function" && x.id === id); }
function madeira() { const n = 512, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.fillStyle = "#6b4526"; g.fillRect(0, 0, n, n); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const y = r() * n, a = 1 + r() * 5, k = r() * 6; g.strokeStyle = "#2a1608"; g.globalAlpha = .04 + r() * .16; g.lineWidth = .6 + r() * 2.2; g.beginPath(); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / n * 6.283 + k) * a); g.stroke(); } const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; return t; }
export class Bau {
    constructor(jogo) { this.jogo = jogo; this.aberto = false; this.k = 0; this.t = 0; this.minis = null; this.raiz = null; }
    montar(casa) { this.casa = casa; if (!this.raiz) this.fazer(); casa.fixo.add(this.raiz); this.abrir(false); }
    fazer() {
        this.raiz = new Group(); const mad = new MeshStandardMaterial({ map: madeira(), roughness: .7 }), fer = new MeshStandardMaterial({ color: 0x3a3d42, metalness: .9, roughness: .42 }), our = new MeshStandardMaterial({ color: 0xc99a3a, metalness: 1, roughness: .32 }), dentro = new MeshStandardMaterial({ color: 0x1a0f08, roughness: 1 }), poe = (g, m, x, y, z, pai = this.raiz) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
        const L = .82, P = .5, A = .36; poe(new RoundedBoxGeometry(L, .05, P, 2, .015), mad, 0, .025, 0); for (const s of [-1, 1]) { poe(new RoundedBoxGeometry(L, A, .045, 2, .012), mad, 0, A / 2, s * (P / 2 - .022)); poe(new RoundedBoxGeometry(.045, A, P, 2, .012), mad, s * (L / 2 - .022), A / 2, 0); } poe(new BoxGeometry(L - .08, .02, P - .08), dentro, 0, .06, 0); for (const x of [-.27, 0, .27]) for (const s of [-1, 1]) poe(new BoxGeometry(.055, A + .01, .012), fer, x, A / 2, s * (P / 2 + .004)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) poe(new RoundedBoxGeometry(.05, A + .02, .05, 2, .01), fer, sx * (L / 2 - .012), A / 2, sz * (P / 2 - .012));
        const T = this.tampa = new Group(); T.position.set(0, A, -P / 2); this.raiz.add(T); const meio = (r, l) => new CylinderGeometry(r, r, l, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2); poe(meio(P / 2, L), mad, 0, .01, P / 2, T); poe(new BoxGeometry(L - .02, .02, P - .02), dentro, 0, .005, P / 2, T); for (const x of [-.27, 0, .27]) poe(meio(P / 2 + .008, .055), fer, x, .01, P / 2, T); poe(new RoundedBoxGeometry(.11, .12, .03, 2, .01), our, 0, -.02, P + .012, T);
    }
    /* as miniaturas só são feitas na primeira vez que ele abre nos óculos */
    async encher() {
        if (this.minis) return; this.minis = []; const n = Object.keys(ITENS).length; Object.keys(ITENS).forEach(async (id, i) => { try { const C = await coisa(id), o = ehArma(id) ? C.montar() : C.mini(), b = new Box3().setFromObject(o), t = b.getSize(new Vector3()), k = .2 / Math.max(t.x, t.y, t.z), g = new Group(), f = Math.floor(i / POR), nf = Math.min(POR, n - f * POR); b.getCenter(t); o.scale.multiplyScalar(k); o.position.sub(t).multiplyScalar(k); g.add(o); g.userData.y = .74 + (Math.ceil(n / POR) - 1 - f) * .3; g.position.set((i % POR - (nf - 1) / 2) * .27, .3, .05); g.visible = false; this.raiz.add(g); this.minis.push({ id, m: g }); } catch (e) { console.warn("baú " + id + ":", e); } });
    }
    abrir(sim = !this.aberto) { this.aberto = sim; if (sim && this.casa.oculos) this.encher(); }
    /* uma bola em volta da caixa */
    raio(o, d, p, r) { v.copy(p).sub(o); const t = v.dot(d); return t > 0 && t < 5 && v.lengthSq() - t * t < r * r ? t : null; }
    mira(o, d) { return this.raiz && this.raiz.visible ? this.raio(o, d, this.raiz.localToWorld(w.set(0, .26, 0)), .4) : null; }
    mini(o, d, perto) { if (!this.aberto || !this.minis) return null; let r = null, n = 9; for (const x of this.minis) { if (!x.m.visible) continue; x.m.getWorldPosition(w); const e = perto.distanceTo(w) < .13 ? .01 : this.raio(o, d, w, .12); if (e !== null && e < n) { n = e; r = { ...x, t: e }; } } return r; }
    animar(dt) { this.t += dt; this.k += ((this.aberto ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 7)); this.tampa.rotation.x = -1.75 * this.k; for (const { m, id } of this.minis || []) { m.visible = this.casa.oculos && this.k > .35 && id !== this.fora; m.position.y = .3 + (m.userData.y - .3) * this.k + Math.sin(this.t * 2) * .012; m.rotation.y = this.t * .7; m.scale.setScalar(id === this.acesa ? 1.25 : 1); } }
}
