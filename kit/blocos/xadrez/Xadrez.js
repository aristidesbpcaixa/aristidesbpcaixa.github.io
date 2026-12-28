/* =====================================================================
   kit — blocos/xadrez/Xadrez.js
   Xadrez contra o computador, com regras completas (roque, en passant, promoção em dama, empates). Mesa e jogadas: tabuleiro/Tabuleiro.js.
   Peças no estilo clássico de torneio: torneadas em madeira envernizada; o cavalo é esculpido.
   ===================================================================== */
import { Group, Mesh, ExtrudeGeometry, Shape, SphereGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, Vector3, mergeVertices } from "three";
import "kit/xadrez/regras"; import { Tabuleiro } from "kit/tabuleiro/Tabuleiro"; import { Modelo, madeira, suave, liso } from "kit/Modelar";
const R = globalThis.XadrezRegras;

/* [raio, altura, canto vivo] em centímetros */
const PE = (r, h) => [[0, 0, 1], [r, 0, 1], [r, .28, 1], [r * .97, .42], [r * .9, .62, 1], [r * .92, .72, 1], [r * .74, .98], [r * .56, h * .24, 1], [r * .6, h * .26, 1]];
const PERFIL = {
    1: [...PE(1.45, 4.9), [.62, 2.0], [.5, 2.9, 1], [.98, 3.02, 1], [1.0, 3.14, 1], [.56, 3.3, 1]],
    3: [...PE(1.7, 7.2), [.72, 2.9], [.52, 4.5, 1], [1.12, 4.66, 1], [1.14, 4.8, 1], [.72, 4.98, 1], [.74, 5.08, 1], [.6, 5.2, 1], [.94, 5.75], [.86, 6.35], [.42, 6.95], [.12, 7.12, 1]],
    4: [...PE(1.75, 5.4), [.98, 2.3], [.86, 3.7, 1], [1.24, 3.95, 1], [1.26, 4.1, 1], [1.2, 4.3, 1], [1.24, 4.62, 1], [.86, 4.62, 1], [.84, 4.36, 1], [0, 4.36, 1]],
    5: [...PE(1.9, 8.6), [.84, 3.4], [.6, 5.6, 1], [1.24, 5.76, 1], [1.26, 5.92, 1], [.8, 6.12, 1], [.84, 6.24, 1], [.64, 6.4], [.8, 7.2], [1.18, 7.95, 1], [.92, 7.95, 1], [.7, 8.14], [.3, 8.3, 1]],
    6: [...PE(1.95, 9.5), [.88, 3.8], [.64, 6.1, 1], [1.28, 6.28, 1], [1.3, 6.46, 1], [.84, 6.66, 1], [.88, 6.8, 1], [.7, 6.95], [.88, 7.8], [1.14, 8.3, 1], [1.04, 8.42, 1], [.5, 8.7, 1], [.2, 8.78, 1]]
};
/* cavalo: contorno de lado, com volume no pescoço, focinho fino, orelhas, olhos e crina */
function cavalo(mat, escuro) {
    const m = new Modelo(), k = .01, s = new Shape(); m.torno(mat, suave([...PE(1.75, 5.2), [.9, 1.5], [0, 1.5, 1]].map(p => [p[0] * k, p[1] * k, p[2]]), 3), 0, 0, 0, 28);
    s.moveTo(-1.02, 1.2); s.bezierCurveTo(-1.35, 2.6, -1.3, 4.3, -.35, 5.35); s.lineTo(-.02, 5.95); s.lineTo(.2, 5.42); s.bezierCurveTo(.75, 5.2, 1.0, 4.75, 1.3, 4.3); s.bezierCurveTo(1.6, 3.95, 1.78, 3.7, 1.7, 3.42); s.bezierCurveTo(1.62, 3.1, 1.3, 3.02, 1.08, 3.16); s.bezierCurveTo(.8, 3.36, .5, 3.4, .22, 3.42); s.bezierCurveTo(.5, 2.7, 1.05, 2.2, 1.05, 1.2); s.closePath();
    const g = new ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .42, bevelSize: .16, bevelOffset: -.14, bevelSegments: 4, curveSegments: 9, steps: 1 }).translate(0, 0, -.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), foc = Math.max(0, Math.min(1, (x - .1) / 1.5)) * (y > 2.7 ? 1 : 0), alto = Math.max(0, Math.min(1, (y - 1.2) / 4.6)); p.setZ(i, p.getZ(i) * (1.42 - .62 * alto) * (1 - .34 * foc) * (y > 5.3 ? .6 : 1)); }
    g.scale(k, k, k); g.deleteAttribute("normal"); const uv = g.attributes.uv; g.deleteAttribute("uv"); const u = mergeVertices(g, 1e-5); u.computeVertexNormals(); const f = u.toNonIndexed(); f.setAttribute("uv", uv.count === f.attributes.position.count ? uv : uv.clone()); m.peca(mat, f, 0, 0, 0, 0, Math.PI / 2, 0);
    for (const q of [-1, 1]) { m.peca(escuro, new SphereGeometry(.0011, 10, 8), q * .0052, .0462, -.0056); m.peca(escuro, new SphereGeometry(.0008, 8, 6), q * .0042, .0362, -.0163); m.peca(mat, new ConeGeometry(.0021, .0085, 8), q * .0032, .0572, .0005, .12, 0, -q * .12); }
    for (let i = 0; i < 8; i++) { const t = i / 7; m.caixa(mat, 0, (.018 + t * .036), (.0128 - t * t * .0092), .0044 - t * .001, .0062, .0052, .0014, -.5 - t * .5); } return m;
}
function esculpir(tipo, mat, escuro) {
    if (tipo === 2) return cavalo(mat, escuro); const m = new Modelo(), k = .01; m.torno(mat, suave(PERFIL[tipo].map(p => [p[0] * k, p[1] * k, p[2]]), 3), 0, 0, 0, 28); const bola = (r, y, x = 0, z = 0) => m.peca(mat, new SphereGeometry(r * k, 18, 12), x * k, y * k, z * k);
    if (tipo === 1) bola(.92, 3.98); if (tipo === 3) { bola(.24, 7.24); m.caixa(escuro, .0052, .0626, 0, .0012, .0088, .0142, 0, 0, 0, -.62); } if (tipo === 5) { bola(.34, 8.5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; bola(.17, 8.0, Math.cos(a) * 1.04, Math.sin(a) * 1.04); } }
    if (tipo === 4) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; m.caixa(mat, Math.cos(a) * .0104, .0486, Math.sin(a) * .0104, .0042, .006, .0072, .0006, 0, -a); } if (tipo === 6) { m.caixa(mat, 0, .0915, 0, .0029, .0125, .0029, .0007).caixa(mat, 0, .0925, 0, .009, .0029, .0029, .0007); } return m;
}
const clara = () => madeira("#d9b078", "#a5723c", { claro: "#f2d6a4", verniz: .8, aspero: .38, m: .16 }), negra = () => madeira("#2a1810", "#0a0503", { claro: "#55301c", s: 7, verniz: .9, aspero: .34, m: .16 });

export class Xadrez extends Tabuleiro {
    static id = "xadrez"; static nome = "Xadrez"; static icone = "♞"; static descricao = "Mesa com peças de madeira. Contra o computador, em três níveis."; static cor = 0x5a3a22;
    static mini() { const g = new Group(), m = esculpir(2, negra(), liso(0x050302, .2)).pronto(); m.rotation.y = -.9; const r = esculpir(6, clara(), liso(0x3a2010, .4)).pronto(); r.position.set(.037, 0, -.012); g.add(m, r); return g; }
    get R() { return R; }
    get enderecoRegras() { return import.meta.resolve("kit/xadrez/regras"); }
    mandar() { return { fen: R.paraFen(this.e) }; }
    mesmo(a, b) { return a === b; }
    /* a promoção em dama vem primeiro na lista das regras; as outras ficam de fora para a pessoa */
    lances() { const v = this.e.v; return R.legais(this.e).filter(l => v < 0 || !R.promo(l) || R.promo(l) === 5).map(l => { const a = R.de(l), b = R.para(l), t = R.tipo(l); return { l, cam: [a, b], com: t === 1 ? [b - 8 * v] : this.e.c[b] ? [b] : [], vira: !!R.promo(l), junto: t === 2 ? b > a ? [a + 3, a + 1] : [a - 4, a - 1] : null }; }); }
    esculpir(tipo, cor) { if (!this.ms) this.ms = { 1: clara(), "-1": negra(), o: liso(0x080503, .15) }; const g = esculpir(tipo, this.ms[cor], this.ms.o).pronto(); if (cor < 0) g.children.forEach(o => o.rotation.y = Math.PI); return g; }
    aviso() { return !this.acabou && R.xeque(this.e) ? "XEQUE!" : ""; }
    presa() { return R.xeque(this.e) ? "Seu rei está em xeque. Proteja o rei." : "Esta peça não tem jogada agora."; }
    textoFim(f) { if (f !== "mate") return { t: "Empate: " + f + ".", curto: "EMPATE" }; const eu = this.e.v < 0; return eu ? { t: "Xeque-mate! Você venceu!", curto: "VOCÊ VENCEU!", venceu: true } : { t: "Xeque-mate. O computador venceu.", curto: "XEQUE-MATE" }; }
}
