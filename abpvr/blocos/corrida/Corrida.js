/* =====================================================================
   abpvr — blocos/corrida/Corrida.js
   Pista oval de terra com cerca branca. VOLTAS voltas, contra dois cavaleiros do computador ou contra os amigos da sala.
   Fases: fora -> conta (3, 2, 1) -> corre -> fim. Todos têm a mesma velocidade máxima. Cenoura dá impulso, lama atrasa, sair da terra deixa lento.
   Lugar na pista: s = metros ao longo do meio da pista; prog = metros desde a largada (só conta o que foi andado: cortar caminho não vale).
   Amigos: { k: "cr", l: lugar, s: prog, f: tempo final } 10 vezes por segundo; { k: "vai" } larga todos juntos. Cada aparelho mede o próprio tempo.
   ===================================================================== */
import { Group, Mesh, Vector3, RingGeometry, PlaneGeometry, ShapeGeometry, Shape, Path, CylinderGeometry, ConeGeometry, TubeGeometry, CatmullRomCurve3, CircleGeometry, TorusGeometry, SphereGeometry, MeshStandardMaterial, MeshPhysicalMaterial, DoubleSide, MathUtils } from "three";
import { Partida } from "abpvr/Partida"; import { Modelo, Quadro, madeira, metal, textura, sorte, liso, laca } from "abpvr/Modelar"; import { Boneco, cavalgar, NA_SELA } from "abpvr/Boneco"; import { Corpo, prepararCavalo } from "abpvr/cavalo/corpo"; import { Montaria, TOPO, lugarBom, seguir } from "abpvr/cavalo/montaria"; import { fardo, palha } from "abpvr/cavalo/Cavalo";
const { sin, cos, PI, hypot, max, min, abs } = Math, clamp = MathUtils.clamp, H = 9, R = 7.4, LARG = 2.75, L = 4 * H + 2 * PI * R, VOLTAS = 3, GRADE = -2.4, S0 = H * .55, FAIXA = [0, -1.6, 1.6, .8], NOMES = ["Bento", "Rosa"], v = new Vector3(), w = new Vector3();
const volta = s => ((s % L) + L) % L, curta = d => d - L * Math.round(d / L);
/* a pista em metros: reta da frente (z = R, para +x), curva, reta de trás, curva. lado > 0 = para fora */
function ponto(s, lado = 0) { s = volta(s); const r = R + lado; if (s < 2 * H) return [-H + s, r, PI / 2]; s -= 2 * H; if (s < PI * R) { const a = s / R; return [H + sin(a) * r, cos(a) * r, PI / 2 + a]; } s -= PI * R; if (s < 2 * H) return [H - s, -r, -PI / 2]; s -= 2 * H; const a = s / R; return [-H - sin(a) * r, -cos(a) * r, a - PI / 2]; }
function acha(x, z) { if (x > H) { const a = Math.atan2(x - H, z); return { s: 2 * H + a * R, d: hypot(x - H, z) - R }; } if (x < -H) { const a = Math.atan2(-x - H, -z); return { s: 4 * H + PI * R + a * R, d: hypot(x + H, z) - R }; } return z >= 0 ? { s: x + H, d: z - R } : { s: 2 * H + PI * R + H - x, d: -z - R }; }
/* metros depois da largada, lado: iguais em todos os aparelhos */
const CENOURAS = [[14, 1.4], [27, -1.3], [40, .4], [54, 1.6], [67, -1.4]], LAMA = [[20, -.9], [34, 1.3], [48, -1], [61, .9], [74, -.4]], relogio = t => Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0").replace(".", ",");
const oval = (g, r, sentido) => { g.moveTo(-H, r); g.lineTo(H, r); g.absarc(H, 0, r, PI / 2, -PI / 2, true); g.lineTo(-H, -r); g.absarc(-H, 0, r, -PI / 2, PI / 2, true); };
const terra = () => { const m = new MeshStandardMaterial({ roughness: 1, envMapIntensity: .3, map: textura(1024, 1024, (g, n) => { const r = sorte(17); g.fillStyle = "#7a5636"; g.fillRect(0, 0, n, n); for (let i = 0; i < 7000; i++) { const x = r() * n, y = r() * n, t = 1 + r() * r() * 9; g.fillStyle = `hsla(${24 + r() * 10},${28 + r() * 16}%,${18 + r() * 34}%,.5)`; g.beginPath(); g.ellipse(x, y, t, t * .7, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 170; i++) { const x = r() * n, y = r() * n, a = r() * 6.3; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = "#3c2614aa"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 13, .7, 5.6); g.stroke(); g.strokeStyle = "#a47c5455"; g.lineWidth = 3; g.beginPath(); g.arc(1.5, 1.5, 18, .7, 5.6); g.stroke(); g.restore(); } }) }); m.map.repeat.set(.32, .32); return m; };
function cenoura() { const m = new Modelo(); m.torno(new MeshPhysicalMaterial({ color: 0xd8601c, roughness: .55, clearcoat: .2 }), [[0, 0], [.012, .02], [.03, .12], [.046, .25], [.052, .31], [.044, .335], [0, .345]], 0, 0, 0, 18); const f = liso(0x3f7a2a, .8); for (let i = 0; i < 6; i++) m.peca(f, new ConeGeometry(.011, .19, 6), cos(i * 1.05) * .02, .43, sin(i * 1.05) * .02, sin(i * 1.05) * .3, 0, -cos(i * 1.05) * .3); return m.pronto(); }

export class Corrida extends Partida {
    static id = "corrida"; static nome = "Corrida"; static icone = "🏇"; static descricao = "Pista oval de cavalos, três voltas. Contra dois cavaleiros ou contra os amigos."; static cor = 0x7a5636; static area = { x0: -H - R - 3.7, x1: H + R + 3.7, z0: -R - 3.7, z1: R + 4.6 }; static limite = 1; static livre = true;
    static mini() { const g = new Group(), c = cenoura(); c.scale.setScalar(.42); c.rotation.z = .5; c.position.x = .04; g.add(c); return g; }
    constructor(jogo) { super(jogo); this.fase = "fora"; this.t = 0; this.prog = 0; this.tempo = 0; this.melhor = 0; this.vitorias = 0; this.rivais = []; this.outros = new Map(); this.impulso = 0; this.lama = 0; this.peguei = new Map(); }
    async montar() {
        const br = liso(0xe8e6e0, .55), pl = palha(), m = new Modelo(), s = new Shape(), b = new Path(); oval(s, R + LARG); oval(b, R - LARG); s.holes.push(b); const pista = new Mesh(new ShapeGeometry(s, 40).rotateX(-PI / 2), terra()); pista.position.y = .022; pista.receiveShadow = true; this.raiz.add(pista);
        /* cerca dos dois lados: mourões e duas tábuas que acompanham a curva */
        for (const [lado, n] of [[LARG + .35, 44], [-LARG - .25, 30]]) { const pts = Array.from({ length: n * 2 }, (_, i) => { const [x, z] = ponto(i / n / 2 * L, lado); return new Vector3(x, 0, z); }); for (let i = 0; i < n; i++) { const p = pts[i * 2]; m.torno(br, [[0, 0], [.05, 0], [.045, 1.02], [.03, 1.07], [0, 1.08]], p.x, 0, p.z, 10); } const c = new CatmullRomCurve3(pts, true); for (const y of [.52, .96]) m.peca(br, new TubeGeometry(c, 220, .034, 7, true), 0, y, 0); }
        /* pórtico da largada, faixa quadriculada, fardos e lama */
        const [gx, gz] = ponto(S0), mad = madeira("#5a3a20", "#24140a", { verniz: .1, aspero: .7 }), alt = 4; for (const d of [-LARG - .7, LARG + .8]) m.torno(mad, [[0, 0], [.14, 0], [.12, .3], [.1, alt], [0, alt + .02]], gx, 0, gz + d, 18); m.caixa(mad, gx, alt - .1, gz + .05, .18, .2, LARG * 2 + 2, .03).caixa(mad, gx, alt - .85, gz + .05, .1, .1, LARG * 2 + 1.7, .02);
        this.quadro = new Quadro(3.6, .56, { px: 1280 }); this.quadro.position.set(gx - .07, alt - .47, gz + .05); this.quadro.rotation.y = -PI / 2; this.raiz.add(this.quadro); const q2 = new Mesh(this.quadro.geometry, this.quadro.material); q2.position.set(gx + .07, alt - .47, gz + .05); q2.rotation.y = PI / 2; this.raiz.add(q2);
        const xad = new Mesh(new PlaneGeometry(.8, LARG * 2).rotateX(-PI / 2), new MeshStandardMaterial({ roughness: .95, map: textura(128, 880, (g, l, a) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 27; j++) { g.fillStyle = (i + j) % 2 ? "#d8d2c4" : "#1c1814"; g.fillRect(i * 32, j * 32.6, 32, 33); } }) })); xad.position.set(gx, .03, gz); xad.receiveShadow = true; this.raiz.add(xad); const bar = new MeshPhysicalMaterial({ color: 0x2c1a0e, roughness: .35, clearcoat: .45, clearcoatRoughness: .15 });
        for (const [d, l] of LAMA) { const [x, z] = ponto(S0 + d, l), o = new Mesh(new CircleGeometry(1, 26).rotateX(-PI / 2), bar), p = o.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = i * .85, k = 1 + .16 * sin(a * 2) + .1 * sin(a * 3 + d); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * .75); } o.position.set(x, .032, z); o.rotation.y = d; o.receiveShadow = true; this.raiz.add(o); }
        for (const [x, z, a] of [[-H - 1, 1.5, .4], [-H + .4, .6, 1.9], [H - .5, -1.2, .8], [2, 1.4, 0], [2.9, 1.5, .1], [2.45, 1.45, .05]]) fardo(m, x, x === 2.45 ? .4 : 0, z, a, pl); m.pronto(this.raiz);
        this.cen = CENOURAS.map(([d, l]) => { const o = cenoura(), [x, z] = ponto(S0 + d, l); o.position.set(x, .95, z); o.scale.setScalar(1.5); this.raiz.add(o); return o; }); await prepararCavalo(this.jogo); this.pintar();
    }
    noMundo(s, lado) { const [x, z, a] = ponto(S0 + s, lado); this.paraMundo(v.set(x, 0, z), v); return [v.x, v.z, a + this.rumo]; }
    pintar() {
        if (this.quadro) this.quadro.escrever([[this.fase === "corre" ? "VOLTA " + this.voltaAgora + " DE " + VOLTAS : this.melhor ? "RECORDE " + relogio(this.melhor) : "LARGADA", "#ffc860"]]); if (!this.dentro) return; const l = this.ordem(), meu = l.findIndex(o => o.eu) + 1, f = this.fase;
        this.jogo.placar({ titulo: f === "conta" ? "Larga em " + max(1, Math.ceil(this.t)) : f === "fim" ? "Você chegou em " + meu + "º · " + relogio(this.meuFim) : meu + "º lugar · volta " + this.voltaAgora + " de " + VOLTAS + " · " + relogio(this.tempo), celas: l.map((o, i) => ({ m: (i + 1) + "º " + o.nome, t: o.f ? relogio(o.f) : Math.max(0, Math.round(o.s)) + " m", agora: o.eu })) });
    }
    get voltaAgora() { return clamp(Math.floor(this.prog / L) + 1, 1, VOLTAS); }
    ordem() { return [{ nome: "Você", s: this.prog, f: this.meuFim, eu: true }, ...this.rivais.map(r => ({ nome: r.nome, s: r.prog, f: r.fim })), ...[...this.outros].map(([id, o]) => ({ nome: this.jogo.amigos.nomeDe(id), s: o.s, f: o.f }))].sort((a, b) => a.f && b.f ? a.f - b.f : a.f ? -1 : b.f ? 1 : b.s - a.s); }

    /* ---------------- partida ---------------- */
    convite() { return "Correr a cavalo"; }
    jogar() { const J = this.jogo; if (J.partida || J.mao || this.dentro) return false; J.partida = this; this.dentro = true; const vaga = min(3, this.outros.size); this.vaga = vaga; this.corpo = new Corpo(J, ["baio", "tordilho", "alazao", "preto"][vaga], { manta: [0x6a2030, 0x24407a, 0x2c6a3a, 0x7a5a1c][vaga] }); J.cena.add(this.corpo); this.m = new Montaria(J, this.corpo); this.m.corrida = true; this.comecar(); return true; }
    comecar() {
        const J = this.jogo, m = this.m; this.fase = "conta"; this.t = 3.9; this.prog = GRADE; this.rel = this.tempo = this.meuFim = this.impulso = this.lama = 0; this.peguei.clear(); const [x, z, a] = this.noMundo(GRADE, FAIXA[this.vaga]); Object.assign(m, { x, z, a, v: 0, ant: null }); m.por(); m.subir(); this.tirarRivais();
        if (!this.outros.size) for (const i of [0, 1]) { const c = new Corpo(J, ["tordilho", "alazao"][i], { manta: [0x24407a, 0x2c6a3a][i] }), b = new Boneco(J); J.aparencia.vestir(b, J.aparencia.outro(i, "hm"[i])); J.cena.add(c, b); const r = { nome: NOMES[i], b, m: new Montaria(J, c), prog: GRADE, lado: FAIXA[i + 1], quer: FAIXA[i + 1], fim: 0, k: { facil: [.84, .78], medio: [.94, .9], dificil: [1.03, 1] }[this.nivel][i], onda: i * 3 }; [r.m.x, r.m.z, r.m.a] = this.noMundo(GRADE, r.lado); this.rivais.push(r); }
        J.aviso(J.emVR ? "Mão fechada: polegar no indicador, e o cavalo segue a mira. Ou guie com a alavanca esquerda. Cenoura dá impulso." : "Guie pela pista. Cenoura dá impulso; lama atrasa."); this.avisar(true); this.pintar();
    }
    tirarRivais() { for (const r of this.rivais) { r.m.corpo.desmontar(); r.b.vezVestir = -1; this.jogo.aparencia.despir(r.b, true); r.b.desmontar(); } this.rivais = []; }
    sair() { if (!this.dentro) return; const J = this.jogo; this.dentro = false; J.partida = null; this.fase = "fora"; this.m.descer(); this.corpo.desmontar(); this.corpo = this.m = null; this.tirarRivais(); this.paraMundo(v.set(ponto(S0)[0] - 1.2, 0, R + LARG + 1.2), v); J.jogador.ir(v, this.rumo); J.placar(null); this.mandar({ k: "sai" }); this.pintar(); J.salvar(); }
    desmontar() { this.tirarRivais(); for (const id of [...this.outros.keys()]) this.tirarOutro(id); if (this.corpo) this.corpo.desmontar(); super.desmontar(); }
    acoesPartida() { return this.fase === "fim" ? [{ texto: "Correr de novo", faz: () => this.outra() }] : []; }
    outra() { if (this.outros.size) this.mandar({ k: "vai" }); this.comecar(); }
    opcoes() { return [{ texto: this.textoNivel(), faz: () => this.trocarNivel() }, ...(this.dentro && this.outros.size ? [{ texto: "Largar todos juntos", faz: () => this.outra() }] : this.dentro ? [{ texto: "Começar de novo", faz: () => this.comecar() }] : [])]; }
    telaAgora(p) { const m = this.m, s = sin(m.a), c = cos(m.a); p.set(m.x + c * 1 + s * .7, 2, m.z - s * 1 + c * .7); return .6; }

    /* ---------------- amigos ---------------- */
    avisar(ja) { if (!this.amigos.length || !ja && (this.te = (this.te || 0) + this.dt) < .1) return; this.te = 0; this.mandar({ k: "cr", l: this.m.lugar, s: +this.prog.toFixed(1), f: this.meuFim, v: this.vaga }); }
    tirarOutro(id) { const o = this.outros.get(id); if (o) { o.m.corpo.desmontar(); this.outros.delete(id); this.pintar(); } }
    amigoSaiu(p) { this.tirarOutro(p.id); }
    receber(m, de) {
        if (m.k === "cr" && lugarBom(m.l) && Number.isFinite(m.s) && Number.isFinite(m.f)) { let o = this.outros.get(de); if (!o) { const i = clamp(m.v | 0, 0, 3), c = new Corpo(this.jogo, ["baio", "tordilho", "alazao", "preto"][i], { manta: [0x6a2030, 0x24407a, 0x2c6a3a, 0x7a5a1c][i] }); this.jogo.cena.add(c); o = { m: new Montaria(this.jogo, c, m.l[0], m.l[1], m.l[2]) }; this.outros.set(de, o); if (this.dentro) { if (i === this.vaga && this.jogo.amigos.eu > de) this.vaga = (this.vaga + 1) % 4; this.jogo.aviso(this.jogo.amigos.nomeDe(de) + " entrou na corrida. Largue todos juntos nas opções."); this.tirarRivais(); } } o.l = m.l; o.s = m.s; o.f = m.f; }
        else if (m.k === "sai") this.tirarOutro(de); else if (m.k === "vai" && this.dentro) { this.comecar(); this.jogo.aviso(this.jogo.amigos.nomeDe(de) + " chamou a largada!"); }
    }

    /* ---------------- a cada quadro ---------------- */
    animar(dt, t) {
        this.dt = dt; if (!this.cen) return; for (const o of this.outros.values()) seguir(o.m, o.l, dt); this.cen.forEach((c, i) => { const [d] = CENOURAS[i], tem = !this.dentro || this.peguei.get(i) !== this.voltaDe(d); c.visible = tem; c.rotation.y = t * 1.3 + i; c.position.y = .95 + sin(t * 1.7 + i) * .06; }); if (!this.dentro) return; const J = this.jogo, m = this.m;
        if (this.fase === "conta") { const a = Math.ceil(this.t); this.t -= dt; if (Math.ceil(this.t) !== a && this.t > 0) { J.som.nota(440, 430, .16, "triangle", .12); this.pintar(); } m.v = 0; m.mover(dt); if (this.t <= 0) { this.fase = "corre"; J.som.nota(880, 870, .4, "triangle", .14); J.aviso("Já!"); this.pintar(); } }
        else {
            this.rel += dt; this.impulso = max(0, this.impulso - dt); this.lama = max(0, this.lama - dt); const l0 = this.paraLocal(v.set(m.x, 0, m.z), w), p0 = acha(l0.x, l0.z), fora = abs(p0.d) > LARG, fim = this.fase === "fim"; m.guiar(dt, { topo: TOPO * (this.impulso ? 1.28 : 1), freio: (fora ? .5 : 1) * (this.lama ? .5 : 1) * (fim ? .5 : 1), pode: q => this.cercar(q) });
            const l = this.paraLocal(v.set(m.x, 0, m.z), w), p = acha(l.x, l.z), ds = curta(p.s - p0.s); if (this.fase === "corre") { this.prog += ds; this.tempo += dt; this.pegar1(p); if (ds < -.01) this.errado = (this.errado || 0) + dt; else this.errado = 0; if (this.errado > 1.5) { this.errado = 0; J.aviso("Sentido errado. Vire o cavalo."); } if (this.prog >= VOLTAS * L) this.chegar(); } if ((this.tp = (this.tp || 0) + dt) > .2) { this.tp = 0; this.pintar(); }
        }
        this.avisar(); for (const r of this.rivais) this.rival(r, dt);
    }
    voltaDe(d) { return Math.floor((this.prog - d + L * .5) / L); }
    cercar(q) { const l = this.paraLocal(v.set(q.x, 0, q.z), w), p = acha(l.x, l.z), m = LARG - .15; if (abs(p.d) > m) { const [x, z] = ponto(p.s, clamp(p.d, -m, m)); this.paraMundo(v.set(x, 0, z), v); q.x = v.x; q.z = v.z; q.v = max(2.4, q.v - 7 * this.dt); } }
    pegar1(p) { const s = this.prog; CENOURAS.forEach(([d, l], i) => { const n = this.voltaDe(d); if (this.peguei.get(i) !== n && abs(curta(s - d)) < .8 && abs(p.d - l) < 1.15 && s > 0) { this.peguei.set(i, n); this.impulso = 2.2; this.jogo.som.nota(520, 1040, .25, "triangle", .12); } }); if (!this.lama) for (const [d, l] of LAMA) if (abs(curta(s - d)) < .7 && abs(p.d - l) < .95) { this.lama = .9; this.impulso = 0; this.jogo.som.nota(160, 60, .3, "sawtooth", .05); } }
    chegar() { this.fase = "fim"; this.meuFim = this.tempo; const l = this.ordem(), meu = l.findIndex(o => o.eu) + 1, r = !this.melhor || this.tempo < this.melhor; if (r) this.melhor = this.tempo; if (meu === 1) this.vitorias++; this.jogo.som.festa(); this.jogo.aviso("Você chegou em " + meu + "º, em " + relogio(this.tempo) + "." + (r ? " É o seu recorde!" : "")); this.avisar(true); this.jogo.salvar(); this.pintar(); }
    rival(r, dt) {
        const m = r.m; if (this.fase === "conta") { m.v = 0; m.mover(dt); } else {
            const l0 = this.paraLocal(v.set(m.x, 0, m.z), w), p0 = acha(l0.x, l0.z); r.onda += dt; const frente = LAMA.find(([d]) => { const k = curta(d - r.prog); return k > 0 && k < 7; }); if (frente) r.quer = frente[1] > 0 ? -1.1 : 1.1; const atras = clamp((this.prog - r.prog) * .012, -.07, .07), [ax, az] = ponto(p0.s + 3.4, r.quer), dx = ax - l0.x, dz = az - l0.z; m.guiar(dt, { pedido: [Math.atan2(dx, dz) + this.rumo, TOPO * (r.k + atras + .03 * sin(r.onda * .7)) * (r.fim ? .45 : 1)], pode: q => this.cercar(q) });
            const l = this.paraLocal(v.set(m.x, 0, m.z), w); r.prog += curta(acha(l.x, l.z).s - p0.s); if (!r.fim && r.prog >= VOLTAS * L) r.fim = this.rel;
        }
        r.b.position.set(m.x + sin(m.a) * NA_SELA.z, NA_SELA.y, m.z + cos(m.a) * NA_SELA.z); r.b.rotation.y = m.a; r.b.animar(dt, 0); cavalgar(r.b, sin(m.corpo.fase * 12.57) * .02);
    }
    guardar() { return { nivel: this.nivel, melhor: +this.melhor.toFixed(1), vitorias: this.vitorias }; }
    ler(d) { this.lerNivel(d); this.melhor = clamp(+d.melhor || 0, 0, 3600); this.vitorias = +d.vitorias | 0; this.pintar(); }
}
