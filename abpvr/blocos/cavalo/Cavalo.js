/* =====================================================================
   abpvr — blocos/cavalo/Cavalo.js
   Um cavalo de verdade, com o lugar dele: mourão, cocho, água e feno. A pessoa monta e passeia pelo mapa inteiro, entre os outros blocos.
   Quem desce tem ESPERA segundos para montar de novo; depois o cavalo volta sozinho para o mourão.
   Amigos: quem está montado manda o lugar do cavalo ({ k: "cv", l }), 10 vezes por segundo.
   ===================================================================== */
import { Group, Vector3, CylinderGeometry, TorusGeometry, CircleGeometry, IcosahedronGeometry, TubeGeometry, CatmullRomCurve3, MeshPhysicalMaterial, Mesh } from "three";
import { Partida } from "abpvr/Partida"; import { Modelo, madeira, metal, textura, sorte, liso } from "abpvr/Modelar"; import { Corpo, PELAGENS, prepararCavalo } from "abpvr/cavalo/corpo"; import { Montaria, lugarBom, seguir } from "abpvr/cavalo/montaria";
const ESPERA = 10, CASA = [-.1, -.6, Math.PI / 2], v = new Vector3(), CORES = Object.keys(PELAGENS);
export const palha = () => { const m = liso(0xffffff, 1, { map: textura(512, 512, (g, n) => { const r = sorte(3); g.fillStyle = "#8a6a2c"; g.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, a = (r() - .5) * 1.1 + (r() < .15 ? 1.5 : 0), l = 18 + r() * 40; g.strokeStyle = `hsl(${38 + r() * 12},${45 + r() * 20}%,${28 + r() * 36}%)`; g.lineWidth = 1 + r() * 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }) }); m.userData.m = .55; return m; };
/* fardo de feno amarrado com dois cordões */
export function fardo(m, x, y, z, ry = 0, mat = palha(), cor = liso(0x3a2c18, .9)) { m.caixa(mat, x, y + .2, z, .92, .4, .46, .05, 0, ry); for (const s of [-.24, .24]) m.caixa(cor, x + Math.cos(ry) * s, y + .2, z - Math.sin(ry) * s, .014, .412, .472, .004, 0, ry); return m; }

export class Cavalo extends Partida {
    static id = "cavalo"; static nome = "Cavalo"; static icone = "🐎"; static descricao = "Monte e passeie pelo mapa. Cinco pelagens."; static cor = 0x6a3a1c; static area = { x0: -1.7, x1: 2.4, z0: -2, z1: 1.2 }; static limite = 4; static livre = true;
    static mini() { const g = new Group(), m = new Modelo(), fe = metal(0x9aa0a8, .3), pr = liso(0x141414, .6); const p = []; for (let i = 0; i <= 24; i++) { const a = -2.35 + i / 24 * 4.7; p.push(new Vector3(Math.sin(a) * .062, Math.cos(a) * .078, 0)); } m.peca(fe, new TubeGeometry(new CatmullRomCurve3(p), 40, .013, 10).scale(1, 1, .7)); for (let i = 3; i < 22; i += 3) if (Math.abs(i - 12) > 1) m.peca(pr, new CylinderGeometry(.0035, .0035, .004, 10).rotateX(Math.PI / 2), p[i].x, p[i].y, .009); m.pronto(g); g.position.y = .06; const f = new Group(); f.add(g); g.rotation.set(-.35, .4, Math.PI); return f; }
    constructor(jogo) { super(jogo); this.cor = "baio"; this.solto = 0; this.de = null; this.te = 0; this.modo = "casa"; }
    convite() { return "Montar no cavalo"; }
    async montar() {
        const mad = madeira("#6a4a2c", "#2c1a0c", { verniz: .05, aspero: .85 }), m = new Modelo(), fe = metal(0x5a5e62, .5), pl = palha();
        for (const x of [-.75, .75]) m.torno(mad, [[0, 0], [.075, 0], [.07, 1.1], [.06, 1.17], [0, 1.19]], x, 0, -1.55, 14); m.peca(mad, new CylinderGeometry(.05, .055, 1.9, 12).rotateZ(Math.PI / 2), 0, .98, -1.55); m.peca(fe, new TorusGeometry(.05, .008, 8, 20), -.15, .9, -1.49);
        /* cocho de água e fardos */
m.caixa(mad, 1.6, .3, -1.74, 1.3, .46, .06, .01).caixa(mad, 1.6, .3, -1.36, 1.3, .46, .06, .01).caixa(mad, .98, .3, -1.55, .06, .46, .34, .01).caixa(mad, 2.22, .3, -1.55, .06, .46, .34, .01).caixa(mad, 1.6, .1, -1.55, 1.2, .05, .34, .01); for (const x of [1.15, 2.05]) m.caixa(fe, x, .4, -1.55, .035, .02, .45, .004); fardo(m, -1.25, 0, -1.5, .15, pl).peca(pl, new IcosahedronGeometry(.3, 2).scale(1, .32, .8), 1.5, .02, -.7);
        m.pronto(this.raiz); const a = new Mesh(new CircleGeometry(1, 4, Math.PI / 4).rotateX(-Math.PI / 2).scale(.84, 1, .235), new MeshPhysicalMaterial({ color: 0x1c3238, roughness: .04, metalness: .1, clearcoat: 1 })); a.position.set(1.6, .46, -1.55); this.raiz.add(a); this.obstaculos.push([-.85, .85, -1.65, -1.45], [.95, 2.25, -1.77, -1.33], [-1.7, -.8, -1.75, -1.25]);
        await prepararCavalo(this.jogo); this.criar();
    }
    criar() { const p = this.m; if (this.corpo) this.corpo.desmontar(); this.corpo = new Corpo(this.jogo, this.cor); this.jogo.cena.add(this.corpo); if (p) { p.corpo = this.corpo; p.por(); } }
    casa() { this.paraMundo(v.set(CASA[0], 0, CASA[1]), v); return [v.x, v.z, this.rumo + CASA[2]]; }
    desmontar() { if (this.corpo) this.corpo.desmontar(); super.desmontar(); }
    /* perto do cavalo, onde ele estiver */
    acoes() { const p = this.jogo.jogador.pos, m = this.m; return m && !this.de && Math.hypot(p.x - m.x, p.z - m.z) < 2.4 ? [{ texto: this.convite(), faz: () => this.jogar() }] : []; }
    opcoes() { return this.dentro ? [] : [{ texto: "Pelagem: " + PELAGENS[this.cor].nome, faz: () => { this.cor = CORES[(CORES.indexOf(this.cor) + 1) % CORES.length]; this.criar(); this.jogo.salvar(); this.mandar({ k: "cor", c: this.cor }); } }]; }
    acoesPartida() { return [{ texto: "Descer do cavalo", faz: () => this.sair() }]; }
    jogar() { const J = this.jogo; if (J.partida || J.mao || this.dentro || this.de) return false; J.partida = this; this.dentro = true; this.modo = "monta"; this.m.come = 0; this.m.subir(); J.som.pegar(); this.mandar({ k: "monta" }); J.aviso(J.emVR ? "Mão fechada: polegar no indicador, mire e toque de novo; o cavalo vai até lá. Ou guie com a alavanca esquerda." : J.controles.toque ? "O círculo guia. Empurre até o fim para trotar; Correr galopa." : "W A S D guia, Shift galopa, E desce."); return true; }
    sair() { if (!this.dentro) return; const J = this.jogo; this.dentro = false; J.partida = null; this.m.descer(); this.modo = "espera"; this.solto = ESPERA; J.placar(null); this.mandar({ k: "desce", l: this.m.lugar }); }
    pegar(h) { if (!this.jogo.emVR || this.dentro || this.de || this.jogo.partida || !this.m) return null; v.set(this.m.x, 1.5, this.m.z); if (h.pinca.distanceTo(v) < .75) this.jogar(); return null; }
    /* no VR a tela fica presa ao lado do pescoço, sem tampar a frente */
    telaAgora(p) { const m = this.m, s = Math.sin(m.a), c = Math.cos(m.a); p.set(m.x + c * 1 + s * .7, 2, m.z - s * 1 + c * .7); return .6; }
    receber(m, de) {
        if (m.k === "monta" && !this.dentro) { this.de = de; this.modo = "amigo"; this.alvo = null; this.m.come = 0; } else if (m.k === "cv" && lugarBom(m.l)) { if (this.de === de) this.alvo = m.l; else if (!this.dentro) { this.de = de; this.modo = "amigo"; this.alvo = m.l; } } else if (m.k === "desce" && this.de === de) { if (lugarBom(m.l)) { [this.m.x, this.m.z, this.m.a] = m.l; this.m.v = 0; } this.de = null; this.modo = "espera"; this.solto = ESPERA; } else if (m.k === "cor" && PELAGENS[m.c]) { this.cor = m.c; this.criar(); }
    }
    amigoSaiu(p) { if (this.de === p.id) { this.de = null; this.modo = "espera"; this.solto = 2; } }
    animar(dt) {
        if (!this.corpo) return; if (this.nasce !== undefined || !this.m) { const [x, z, a] = this.casa(); if (!this.m) this.m = new Montaria(this.jogo, this.corpo, x, z, a); Object.assign(this.m, { x, z, a }); this.corpo.scale.setScalar(this.nasce === undefined ? 1 : Math.max(.02, this.nasce)); return this.m.mover(dt); } this.corpo.scale.setScalar(1);
        const m = this.m; if (this.dentro) { m.guiar(dt); if (this.amigos.length && (this.te += dt) > .1) { this.te = 0; this.mandar({ k: "cv", l: m.lugar }); } return; } if (this.modo === "amigo") { if (this.alvo) seguir(m, this.alvo, dt); else m.mover(dt); return; }
        const [x, z, a] = this.casa(), dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (this.modo === "espera") { m.come = 0; m.guiar(dt, { pedido: null }); if ((this.solto -= dt) <= 0) this.modo = "volta"; return; }
        if (this.modo === "volta") { this.tv = (this.tv || 0) + dt; if (d < .9 || this.tv > 60) { this.modo = "casa"; this.tv = 0; } else { const antes = [m.x, m.z], desvio = this.preso > 0 ? 1.3 : 0; this.preso = Math.max(0, (this.preso || 0) - dt); m.guiar(dt, { pedido: [Math.atan2(dx, dz) + desvio, d > 6 ? 3.4 : 1.5] }); if (m.v > .8 && Math.hypot(m.x - antes[0], m.z - antes[1]) < m.v * dt * .4) this.preso = 1.6; return; } }
        /* em casa: ajeita o lugar e de vez em quando come */
        const k = 1 - Math.exp(-dt * 1.5); m.x += dx * k; m.z += dz * k; m.a += Math.atan2(Math.sin(a - m.a), Math.cos(a - m.a)) * k; m.v = d > .15 ? .5 : 0; m.giro = 0; this.fome = (this.fome || 0) + dt; m.come = this.fome % 19 > 11 ? 1 : 0; m.mover(dt);
    }
    guardar() { return { cor: this.cor }; }
    ler(d) { if (PELAGENS[d.cor] && d.cor !== this.cor) { this.cor = d.cor; if (this.corpo) this.criar(); } }
}
