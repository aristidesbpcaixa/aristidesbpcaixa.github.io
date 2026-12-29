/* =====================================================================
   caixa de jogos — nucleo/Porta.js
   A saída de todos os ambientes: porta na parede das salas, portão a céu aberto. Abrir a porta abre o mapa (Jogo.mapa), que leva a outro lugar (Viagem.js).
   É o mesmo objeto o tempo todo: ele vai junto com a pessoa e se arruma em cada ambiente (static porta = [x, z, giro]; giro = para onde a frente olha).
   VR: apontar e fazer a pinça, ou encostar a mão. Celular e PC: tocar na porta, ou chegar perto e usar o botão.
   ===================================================================== */
import { Mesh, Group, BoxGeometry, PlaneGeometry, MeshBasicMaterial, SphereGeometry, Vector3, MathUtils } from "three";
import { Bloco } from "cj/Bloco"; import { Modelo, Quadro, madeira, liso, metal, concreto, textura } from "cj/Modelar";
const v = new Vector3(), w = new Vector3();
/* a vista de fora: céu, morros e grama. Serve à porta e às janelas da casa */
export const vista = () => textura(512, 512, (g, L, A) => { const c = g.createLinearGradient(0, 0, 0, A * .7); c.addColorStop(0, "#5fa8e0"); c.addColorStop(1, "#d8eef8"); g.fillStyle = c; g.fillRect(0, 0, L, A); g.fillStyle = "#ffffffd0"; for (const [x, y, r] of [[110, 110, 30], [145, 100, 40], [185, 114, 28], [370, 170, 24], [400, 162, 32], [432, 174, 22]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } for (const [cor, y, a, f] of [["#7fae8a", 330, 34, 1.3], ["#5f9a5c", 375, 24, 2.1], ["#74b04e", 425, 10, 3]]) { g.fillStyle = cor; g.beginPath(); g.moveTo(0, A); for (let x = 0; x <= L; x += 8) g.lineTo(x, y + Math.sin(x / L * 6.28 * f + y) * a); g.lineTo(L, A); g.fill(); } }, true, false);
export class Porta extends Bloco {
    static fixo = true; static id = "porta"; static nome = "Porta"; static area = { x0: -2.8, x1: 2.8, z0: -.4, z1: .4 };
    async montar() {
        this.k = 0; this.dedo = new Map(); const mad = madeira("#6a3d20", "#2a140a", { verniz: .3 }), our = metal(0xc79a4a, .3), creme = liso(0xf0e8d6, .6), pedra = concreto("#8c8478"), folha = liso(0x3a5a2a, 1); this.brilho = [mad];
        const eixo = (pai, x, faz) => { const g = new Group(), m = new Modelo(); faz(m); m.pronto(g); g.position.x = x; pai.add(g); return g; };
        /* porta de dentro de casa: batente, folha com almofadas e a claridade de fora atrás dela */
        const P = this.interna = new Group(), m = new Modelo(); for (const s of [-1, 1]) m.caixa(creme, s * .62, 1.12, .03, .12, 2.24, .1, .01); m.caixa(creme, 0, 2.26, .03, 1.36, .12, .1, .01).caixa(creme, 0, .015, .05, 1.12, .03, .14, .005); m.pronto(P); const luz = new Mesh(new PlaneGeometry(1.12, 2.2), new MeshBasicMaterial({ map: vista(), toneMapped: false })); luz.position.set(0, 1.1, .008); P.add(luz);
        const fi = eixo(P, -.55, m => { m.caixa(mad, .55, 1.11, .035, 1.08, 2.16, .045, .008); for (const [y, a] of [[.58, .8], [1.62, .84]]) for (const x of [.31, .79]) m.caixa(mad, x, y, .062, .36, a, .02, .012); m.caixa(our, .99, 1.06, .062, .06, .2, .012, .004).peca(our, new SphereGeometry(.036, 16, 12), .99, 1.06, .1); });
        /* portão: dois pilares, duas folhas de ripas e um pedaço de cerca de cada lado */
        const G = this.portao = new Group(), n = new Modelo(); for (const s of [-1, 1]) n.caixa(pedra, s * 1.42, 1, 0, .4, 2, .4, .02).caixa(pedra, s * 1.42, 2.06, 0, .54, .12, .54, .02).torno(our, [[.05, 2.12], [.13, 2.2], [.15, 2.32], [.09, 2.44], [0, 2.48]], s * 1.42, 0, 0, 16).caixa(folha, s * 2.2, .48, 0, 1.16, .96, .5, .05); n.caixa(mad, 0, 2.42, 0, 2.5, .1, .1, .01); n.pronto(G);
        const lado = s => eixo(G, s * 1.2, m => { for (const y of [.35, 1.35]) m.caixa(mad, -s * .59, y, 0, 1.14, .12, .05, .008); for (let i = 0; i < 7; i++) m.caixa(mad, -s * (.1 + i * .163), .88 + Math.sin(i / 6 * Math.PI / 2) * .09, .035, .13, 1.6 + Math.sin(i / 6 * Math.PI / 2) * .18, .03, .008); m.peca(our, new SphereGeometry(.04, 14, 10), -s * 1.06, 1, .08); });
        this.folhas = [[fi, -1.25], [lado(-1), -1.2], [lado(1), 1.2]]; this.placa = new Quadro(.86, .19, { px: 512, fundo: "#1e4a34", tinta: "#f4f8ec", brilho: .55 }); this.raiz.add(P, G, this.placa);
    }
    por(x, z, giro) { const J = this.jogo, f = this.fechado = J.viagem.agora.classe.fechado; this.raiz.position.set(x, 0, z); this.raiz.rotation.y = giro; this.interna.visible = f; this.portao.visible = !f; this.placa.position.set(0, f ? 2.46 : 2.42, f ? .05 : .07); this.placa.escrever([J.viagem.id === "casa" ? "SAIR DE CASA" : "SAÍDA"]); this.obstaculos = f ? [] : [[-2.78, 2.78, -.22, .22]]; this.aberta = false; this.k = 0; this.virar(); this.raiz.updateMatrixWorld(true); J.cenario.marcar(J.blocos); }
    virar() { for (const [g, a] of this.folhas) g.rotation.y = a * this.k; }
    get meia() { return this.fechado ? .62 : 1.3; }
    abrir() { const J = this.jogo; if (J.partida || J.painelAberto || J.viagem.indo) return false; this.aberta = true; J.som.nota(180, 120, .22, "triangle", .1); J.som.nota(520, 780, .18, "sine", .06, .12); if (J.emVR) J.tela.chamar(); J.mapa(); return true; }
    tocado(r) { const o = this.raiz.worldToLocal(v.copy(r.ray.origin)), d = this.direcaoLocal(r.ray.direction, w), t = this.noVao(o, d); return t !== null && t < 9 && this.abrir(); }
    /* distância até o vão da porta, ou null. O portão vale dos dois lados */
    noVao(o, d) { if (Math.abs(d.z) < .05 || this.fechado && (d.z > 0 || o.z < .05)) return null; const t = -o.z / d.z, x = o.x + d.x * t, y = o.y + d.y * t; return t > 0 && Math.abs(x) < this.meia && y > 0 && y < 2.3 ? t : null; }
    apontado(h) { h.naPorta = false; if (this.jogo.partida) return null; const t = this.noVao(this.raiz.worldToLocal(v.copy(h.origem)), this.direcaoLocal(h.aponta, w)); if (t === null || t > 7) return null; h.naPorta = true; this.quando = this.jogo.t; return t; }
    pegar(h) { return h.naPorta && this.abrir() ? { mexer() { }, soltar() { }, perdeu() { } } : null; }
    acoes(p) { return Math.hypot(p.x, p.z) < 2.3 ? [{ texto: this.fechado ? "Abrir a porta" : "Abrir o portão", faz: () => this.abrir() }] : []; }
    animar(dt) {
        const J = this.jogo; if (!J.painelAberto) this.aberta = false; const q = this.aberta ? 1 : 0; if (this.k !== q) { this.k = MathUtils.lerp(this.k, q, 1 - Math.exp(-dt * 7)); if (Math.abs(this.k - q) < .004) this.k = q; this.virar(); }
        const s = J.emVR && this.quando !== undefined && J.t - this.quando < .1; if (s !== this.aceso) { this.aceso = s; for (const m of this.brilho) { m.emissive.setHex(0xffc060); m.emissiveIntensity = s ? .16 : 0; } }
        if (J.emVR && !J.partida) for (const h of J.maos.lista) { if (!h.ativa) { this.dedo.delete(h); continue; } const o = this.raiz.worldToLocal(v.copy(h.ponta)), a = this.dedo.get(h); if (Math.abs(o.x) < this.meia && o.y > .4 && o.y < 2.2 && Math.abs(o.z) < .5) { const z = Math.abs(o.z); if (a > .1 && z <= .1) { h.vibrar(.5, 30); this.abrir(); } this.dedo.set(h, z); } else this.dedo.delete(h); }
    }
}
