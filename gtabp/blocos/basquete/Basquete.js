/* =====================================================================
   gtabp — blocos/basquete/Basquete.js
   Meia quadra com cesta de vidro: 60 segundos para fazer o máximo de pontos. De perto vale 2, de longe vale 3; sem encostar em nada, +1.
   - Celular: deslizar para cima arremessa. PC: igual com o mouse, ou Espaço. VR: pegue a bola com a pinça, arremesse com a mão e solte.
   ===================================================================== */
import { Mesh, Group, SphereGeometry, TorusGeometry, CylinderGeometry, PlaneGeometry, MeshStandardMaterial, MeshPhysicalMaterial, DoubleSide, Vector3, MathUtils } from "three";
import { Partida } from "gtabp/Partida"; import { Modelo, Quadro, metal, liso, laca, concreto, textura, madeira } from "gtabp/Modelar"; import { ARO, RA, R, TAB, H, TEMPO, PONTOS, longe, vale, frente, naMao, arremessoDe, novaBola, passo, doDeslize, daMao } from "gtabp/basquete/fisica";
const v = new Vector3(), PISO = .04, { PI } = Math;

/* couro laranja granulado com os gomos pretos */
let figuras = null; function pele() {
    if (figuras) return figuras; const W = 1024, A = 512, gomo = (u, t) => { const p = t * PI, a = u * 2 * PI, x = Math.sin(p) * Math.cos(a), y = Math.cos(p), z = Math.sin(p) * Math.sin(a); return Math.min(Math.abs(y), Math.abs(x), Math.abs(Math.abs(z) - (.5 + .32 * y * y)) * 1.1); };
    const faz = f => textura(W, A, g => { const d = g.createImageData(W, A); for (let y = 0; y < A; y++) for (let x = 0; x < W; x++) { const c = f(gomo(x / W, y / A), x, y), i = (y * W + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
    const ponto = (x, y) => { const s = Math.max(.12, Math.sin(y / A * PI)), a = x * s; const l = Math.floor(y / 7), dx = (a + (l % 2) * 3.5) % 7 - 3.5, dy = y % 7 - 3.5; return Math.max(0, 1 - Math.hypot(dx, dy) / 3.2); }; const cor = faz((g, x, y) => { if (g < .017) return [22, 17, 15]; const k = .86 + .16 * ponto(x, y) + Math.sin(x * .013) * Math.sin(y * .02) * .04; return [196 * k, 88 * k, 34 * k]; }), rel = faz((g, x, y) => { const k = g < .02 ? 30 : 120 + 120 * ponto(x, y); return [k, k, k]; }); rel.colorSpace = ""; return figuras = { cor, rel };
}
/* a figura é uma só para todas as bolas: cópias, para apagar um bloco não estragar o outro */
function fazerBola() { const f = pele(), m = new Mesh(new SphereGeometry(R, 40, 28), new MeshStandardMaterial({ map: f.cor.clone(), bumpMap: f.rel.clone(), bumpScale: 1.6, roughness: .72 })); m.castShadow = m.receiveShadow = true; return m; }
const rede = () => { const t = textura(512, 256, (g, L, A) => { g.clearRect(0, 0, L, A); g.lineCap = "round"; const n = 12, c = L / n, fio = (cor, w) => { g.strokeStyle = cor; g.lineWidth = w; for (let i = -1; i <= n; i++) for (let j = 0; j < 4; j++) { const y = j * A / 4, x = i * c + (j % 2) * c / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c / 2, y + A / 4); g.moveTo(x + c, y); g.lineTo(x + c / 2, y + A / 4); g.stroke(); } }; fio("#8a8a88", 9); fio("#f6f4ee", 6); }, true, false); t.wrapS = 1000; return t; };
/* quadra pintada em cima do concreto */
const quadra = () => textura(1024, 1024, (g, L) => { const e = L / 5.6, X = x => (x + 2.8) * e, Z = z => (z + 3.3) * e; g.fillStyle = "#2f5f7e"; g.fillRect(0, 0, L, L); g.fillStyle = "#a8472e"; g.fillRect(X(-1.1), 0, e * 2.2, Z(.4)); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26000; i++) { g.globalAlpha = .05 + r() * .13; g.fillStyle = r() < .6 ? "#000" : "#fff"; g.fillRect(r() * L, r() * L, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 70; i++) { g.globalAlpha = .05; g.fillStyle = "#e9dcc4"; g.beginPath(); g.ellipse(r() * L, r() * L, 20 + r() * 90, 8 + r() * 30, r() * 3, 0, 7); g.fill(); } g.globalAlpha = .92; g.strokeStyle = "#f3efe4"; g.lineWidth = .05 * e; g.strokeRect(X(-1.1), -9, e * 2.2, Z(.4) + 9); g.beginPath(); g.arc(X(0), Z(.4), .85 * e, 0, PI); g.stroke(); g.beginPath(); g.arc(X(0), Z(ARO[2]), 3 * e, 0, 7); g.stroke(); g.strokeRect(.05 * e, .05 * e, L - .1 * e, L - .1 * e); g.globalAlpha = 1; }, true, false);

export class Basquete extends Partida {
    static id = "basquete"; static nome = "Basquete"; static icone = "🏀"; static descricao = "Meia quadra com tabela de vidro. 60 segundos de arremessos."; static cor = 0xb8602a; static area = { x0: -2.8, x1: 2.8, z0: -3.6, z1: 2.3 }; static limite = 2; static lugar = PONTOS[0]; static lugarVR = [0, .4]; static mostraCorpo = true;
    static mini() { const b = fazerBola(); b.rotation.set(.35, .5, .25); return b; }
    constructor(jogo) { super(jogo); this.fase = "fora"; this.t = 0; this.pontos = 0; this.seguidas = 0; this.lugar = 0; this.recorde = 0; this.espera = 0; this.resto = 0; this.balanco = 0; this.gesto = 0; this.namao = null; this.dica = ""; }
    get chao() { return PISO; }

    async montar() {
        const m = new Modelo(), con = concreto(), aco = metal(0x6d737b, .4), tinta = laca(0x1f2a36, { roughness: .45, clearcoat: .4 }), verm = laca(0xc8401c, { metalness: .3 }), alm = liso(0x22303f, .75), pret = liso(0x141619, .6), par = metal(0xc8ccd2, .3);
        m.caixa(con, 0, PISO / 2 - .002, -.5, 5.6, PISO, 5.6, .012); const ch = new Mesh(new PlaneGeometry(5.56, 5.56).rotateX(-PI / 2), new MeshStandardMaterial({ map: quadra(), roughness: .82 })); ch.position.set(0, PISO + .001, -.5); ch.receiveShadow = true; this.raiz.add(ch);
        /* poste acolchoado, braços e tabela */
        m.caixa(tinta, 0, PISO + .012, -3.22, .5, .024, .3, .008); for (const x of [-.2, .2]) for (const z of [-3.32, -3.12]) m.peca(par, new CylinderGeometry(.014, .014, .02, 6), x, PISO + .03, z); m.caixa(tinta, 0, 1.6, -3.24, .16, 3.12, .16, .02).caixa(alm, 0, 1.0, -3.22, .3, 1.8, .28, .06); for (const y of [.35, 1.0, 1.65]) m.caixa(pret, 0, y, -3.22, .304, .035, .284, .06);
        const braco = (y0, y1, x) => { const a = [0, y0, -3.2], b = [x, y1, TAB.z - .06], d = Math.hypot(b[1] - a[1], b[2] - a[2]); m.caixa(tinta, x / 2 + (x ? Math.sign(x) * .02 : 0), (y0 + y1) / 2, (a[2] + b[2]) / 2, .05, .05, d, .01, -Math.atan2(b[1] - a[1], b[2] - a[2]), 0, 0); }; for (const x of [-.09, .09]) { braco(3.1, 3.1, x); braco(2.72, 2.78, x); }
        const cy = (TAB.y0 + TAB.y1) / 2, zt = TAB.z - .02; for (const x of [-1, 1]) m.caixa(aco, x * (TAB.x - .02), cy, zt, .045, 1.09, .05, .01); for (const y of [TAB.y0 - .02, TAB.y1 + .02]) m.caixa(aco, 0, y, zt, TAB.x * 2, .045, .05, .01); m.caixa(alm, 0, TAB.y0 - .045, zt, TAB.x * 2 + .03, .05, .07, .02); m.caixa(aco, 0, cy + .1, zt - .035, .05, 1.1, .03, .008); for (const y of [2.78, 3.1]) m.caixa(aco, 0, y, zt - .04, .3, .05, .04, .008);
        const vid = new Mesh(new PlaneGeometry(TAB.x * 2 - .06, 1.05), new MeshPhysicalMaterial({ color: 0xdfeef2, roughness: .04, transparent: true, opacity: .26, side: DoubleSide, envMapIntensity: 1.6, depthWrite: false })); vid.position.set(0, cy, TAB.z - .012); this.raiz.add(vid);
        const br = liso(0xf6f4ee, .6); for (const [x, y, a, b] of [[0, 2.76, .61, .05], [0, 3.21, .61, .05], [-.28, 2.985, .05, .5], [.28, 2.985, .05, .5]]) m.caixa(br, x, y, TAB.z - .008, a, b, .004, 0);
        /* aro, ganchos e rede */
        m.peca(verm, new TorusGeometry(RA, .0105, 12, 56), ARO[0], ARO[1], ARO[2], PI / 2).caixa(verm, 0, ARO[1] - .005, TAB.z + .008, .2, .16, .016, .004).caixa(verm, 0, ARO[1] - .006, TAB.z + .02, .16, .012, .06, .003); for (const x of [-1, 1]) m.caixa(verm, x * .055, ARO[1] - .055, TAB.z + .025, .012, .1, .03, .003, .5); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; m.peca(par, new TorusGeometry(.008, .002, 6, 10), Math.cos(a) * RA, ARO[1] - .015, ARO[2] + Math.sin(a) * RA, 0, -a, 0); }
        const g = new CylinderGeometry(RA - .004, .145, .42, 36, 8, true).translate(0, -.21, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = -p.getY(i) / .42, r = (RA - .004) * (1 - k) ** 1.5 + .15 * (1 - (1 - k) ** 1.5), a = Math.atan2(p.getZ(i), p.getX(i)); p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); } g.computeVertexNormals(); this.rede = new Mesh(g, new MeshStandardMaterial({ map: rede(), alphaTest: .4, side: DoubleSide, roughness: .9 })); this.rede.castShadow = true; this.rede.position.set(ARO[0], ARO[1] - .02, ARO[2]); this.raiz.add(this.rede);
        /* carrinho de bolas */
        for (const x of [2.1, 2.62]) for (const z of [-2.9, -1.7]) m.peca(aco, new CylinderGeometry(.014, .014, .92, 12), x, PISO + .5, z).peca(pret, new CylinderGeometry(.035, .035, .025, 16), x, PISO + .035, z, 0, 0, PI / 2); for (const y of [.3, .78]) { for (const x of [2.24, 2.48]) m.peca(aco, new CylinderGeometry(.011, .011, 1.22, 10), x, y, -2.3, PI / 2); for (const z of [-2.9, -1.7]) m.peca(aco, new CylinderGeometry(.011, .011, .54, 10), 2.36, y, z, 0, 0, PI / 2); for (let i = 0; i < 4; i++) { const b = fazerBola(); b.position.set(2.36, y + .055, -2.74 + i * .29); b.rotation.set(i * 1.3 + y, i, 1); this.raiz.add(b); } }
        /* placar no alto do poste */
        m.caixa(pret, 0, 4.02, -3.2, 1.7, .72, .1, .03).caixa(tinta, 0, 3.45, -3.24, .12, .7, .12, .01); m.pronto(this.raiz); this.quadro = new Quadro(1.6, .62, { px: 1024, brilho: .8, fundo: "#0a0d10" }); this.quadro.position.set(0, 4.02, -3.145); this.raiz.add(this.quadro);
        this.obstaculos.push([-.25, .25, -3.4, -3.05], [2.05, 2.68, -2.95, -1.65]); this.pisos = [[-2.8, 2.8, -3.3, 2.3, PISO]];
        this.bolas = Array.from({ length: 4 }, () => { const m = fazerBola(); m.visible = false; this.raiz.add(m); return { m, b: null, feito: true }; }); this.bola = fazerBola(); this.bola.position.set(.7, PISO + R, -1.2); this.raiz.add(this.bola); this.marca = new Mesh(new TorusGeometry(.32, .012, 8, 48).rotateX(PI / 2), liso(0xffd060, .4, { emissive: 0xc07818, emissiveIntensity: .6 })); this.marca.visible = false; this.raiz.add(this.marca); this.pintar();
    }
    get falta() { return Math.max(0, Math.ceil(this.fase === "espera" ? this.t : this.t)); }
    pintar() { const f = this.fase, t = f === "fora" ? "BASQUETE" : f === "espera" ? "COMEÇA EM " + this.falta : f === "fim" ? "FIM" : this.falta + " s"; this.quadro.escrever([[t, f === "vale" && this.falta <= 10 ? "#ff6a4a" : "#ffc860", 1.1], [f === "fora" ? "RECORDE: " + this.recorde : this.pontos + " PONTOS", "#ffffff", 1.5]]); if (this.dentro) { const k = t + this.pontos + this.lugar; if (k !== this.kP) { this.kP = k; this.jogo.placar({ titulo: f === "vale" ? t + " · daqui vale " + vale(PONTOS[this.lugar]) : t, celas: [{ m: "Pontos", t: this.pontos, agora: true }, { m: "Recorde", t: this.recorde }, ...this.celasAmigos()] }); this.contar(String(this.pontos)); } } }

    /* ---------------- partida ---------------- */
    aoComecar() { this.kP = ""; this.comecar(); }
    comecar() { this.fase = "espera"; this.t = 3.4; this.pontos = this.seguidas = this.lugar = 0; this.espera = 0; this.dica = ""; this.noLugar(); this.pintar(); this.jogo.aviso(this.jogo.emVR ? "Pegue a bola, arremesse com a mão e solte." : this.jogo.controles.toque ? "Deslize o dedo para cima para arremessar." : "Deslize o mouse para cima, ou aperte Espaço, para arremessar."); }
    aoSair() { this.fase = "fora"; this.namao = null; this.gesto = 0; this.marca.visible = false; this.bola.visible = true; this.bola.position.set(.7, PISO + R, -1.2); this.pintar(); }
    noLugar() { if (this.jogo.emVR) return; const s = PONTOS[this.lugar], f = frente(s), j = this.jogo.jogador; j.ir(this.paraMundo(v.set(s[0], PISO, s[1])), this.rumo + Math.atan2(-f[0], -f[2])); j.primeira = false; j.corpo.position.copy(j.pos); }
    acoesPartida() { return this.fase === "fim" ? [{ texto: "Jogar de novo", faz: () => this.comecar() }] : []; }
    get pronto() { return this.fase === "vale" && this.espera <= 0; }
    vaga() { return this.bolas.find(b => !b.b) || this.bolas.reduce((a, c) => c.b.t > a.b.t ? c : a); }
    /* a bola do amigo aparece aqui também, mas só conta para ele */
    receber(m, de) { super.receber(m, de); const t = x => Array.isArray(x) && x.length === 3 && x.every(n => Number.isFinite(n) && Math.abs(n) < 60); if (m.k === "bola" && t(m.p) && t(m.v)) { const o = this.vaga(), l = { p: m.p, v: m.v }; if (t(m.g)) l.g = m.g; o.b = novaBola(l); o.feito = true; } else if (m.k === "vai" && this.dentro) { this.comecar(); this.jogo.aviso(this.jogo.amigos.nomeDe(de) + " começou para todos."); } }
    mudouPontos() { this.kP = ""; this.pintar(); }
    opcoes() { return this.dentro && this.juntos.size ? [{ texto: "Começar todos juntos", faz: () => { this.mandar({ k: "vai" }); this.comecar(); } }] : []; }
    lancarBola(l, valor) { this.mandar({ k: "bola", p: l.p, v: l.v, g: l.g }); const o = this.vaga(); o.b = novaBola(l); o.b.vale = valor; o.feito = false; this.dica = l.dica || ""; }
    lancar(d) { if (!this.pronto || this.gesto) return; this.gesto = .001; this.jogada = d; }
    solta() { const d = this.jogada, s = PONTOS[this.lugar]; this.lancarBola({ ...arremessoDe(this.bola.position.toArray(), this.rumoDe(this.bola.position), d.f, d.a), dica: d.r > 1.45 ? "Forte demais." : d.r < .6 ? "Mais força!" : Math.abs(d.a) > .06 ? "Mire reto para a cesta." : "" }, vale(s)); this.espera = .85; }
    rumoDe(p) { const d = Math.hypot(ARO[0] - p.x, ARO[2] - p.z); return [(ARO[0] - p.x) / d, 0, (ARO[2] - p.z) / d]; }
    pontuar(b) { const n = b.vale + (b.tocou ? 0 : 1); this.pontos += n; this.seguidas++; this.jogo.aviso((b.tocou ? "" : "Sem tocar em nada! ") + "+" + n + " pontos." + (this.seguidas > 2 ? " " + this.seguidas + " seguidas!" : "")); this.lugar = (this.lugar + 1) % PONTOS.length; this.trocar = .45; this.pintar(); }
    acabou() { this.fase = "fim"; const r = this.pontos > this.recorde; if (r) this.recorde = this.pontos; this.jogo.som.nota(310, 300, .7, "square", .08); this.jogo.aviso("Fim! Você fez " + this.pontos + " pontos." + (r ? " É o seu recorde!" : "")); this.jogo.salvar(); this.pintar(); }

    /* ---------------- tela, corpo e câmera ---------------- */
    dono() { let pts = []; const p = e => [e.timeStamp, e.clientX, e.clientY]; return { baixo: e => { pts = [p(e)]; }, move: e => { if (pts.length) pts.push(p(e)); }, cima: e => { if (e.type === "pointerup" && pts.length) { pts.push(p(e)); const d = doDeslize(pts, innerHeight); if (d) this.lancar(d); } pts = []; }, tecla: (k, rep) => { if (k !== "Space") return false; if (!rep) this.lancar({ r: 1, f: 1 + (Math.random() - .5) * .07, a: (Math.random() - .5) * .07 }); return true; } }; }
    olhar(dt) { const s = PONTOS[this.lugar], f = frente(s), ret = this.jogo.camera.aspect < 1, a = ret ? 2.3 : 1.75, l = ret ? .32 : .55; this.camera([s[0] - f[0] * a - f[2] * l, 1.95, s[1] - f[2] * a + f[0] * l], [ARO[0] * .7 + s[0] * .3, 2.3, ARO[2] * .7 + s[1] * .3], 4); }
    /* braços: segura a bola na frente do peito, sobe e solta por cima da cabeça */
    pose(dt) {
        const j = this.jogo.jogador; if (this.trocar > 0 && (this.trocar -= dt) <= 0) this.noLugar(); if (this.gesto) { this.gesto += dt; if (this.gesto > .27 && this.jogada) { this.solta(); this.jogada = null; } if (this.gesto > .8) this.gesto = 0; }
        const g = this.gesto, k = g ? g < .28 ? MathUtils.smoothstep(g, 0, .26) : 1 - MathUtils.smoothstep(g, .5, .8) : 0, mix = (a, b) => a + (b - a) * k; for (const [l, s] of [["d", 1], ["e", -1]]) { j.apontar(l, 0, j.frente(s * mix(.34, .2), mix(-.62, .55), mix(.6, .7))); j.apontar(l, 1, j.frente(-s * mix(.3, .12), mix(.42, 1), mix(.9, .3))); }
        if (this.jogo.emVR) return; j.maoDireita(v); const d = v.clone(), e = j.braco && j.braco.e; if (e) { e[2].getWorldPosition(v); d.lerp(v, .5); } d.addScaledVector(j.frente(0, .35, 1), .1); const solto = this.fase === "vale" && this.espera > 0 && !this.jogada; this.bola.visible = !solto && this.fase !== "fim"; if (!solto) { this.paraLocal(d, this.bola.position); this.bola.rotation.y += dt * .3; }
    }

    /* ---------------- VR ---------------- */
    pegar(h) { if (!this.jogo.emVR || !this.pronto || this.namao) return null; this.paraMundo(v.copy(this.bola.position), v); if (h.pinca.distanceTo(v) > .32) return null; this.namao = h; this.jogo.som.pegar(); return { mexer: () => { this.paraLocal(h.pinca, this.bola.position); }, perdeu: () => { this.namao = null; }, soltar: () => { this.namao = null; if (!this.pronto) return; const p = this.bola.position.toArray(), l = daMao(p, this.direcaoLocal(h.vel, new Vector3()).toArray()); if (!l) return this.jogo.aviso("Jogue a mão para a frente e solte."); this.lancarBola(l, vale([p[0], p[2]])); this.espera = .6; } }; }

    animar(dt) {
        this.vigiar(dt); const J = this.jogo; if (this.dentro) {
            const antes = this.falta; if (this.fase === "espera" || this.fase === "vale") this.t -= dt; if (this.fase === "espera" && this.t <= 0) { this.fase = "vale"; this.t = TEMPO; J.aviso("Valendo!"); J.som.nota(620, 600, .3, "square", .06); this.pintar(); } else if (this.fase === "vale" && this.t <= 0 && (!this.bolas.some(o => o.b && !o.feito && o.b.t < 1.6) || this.t < -1.8)) this.acabou(); if (this.falta !== antes) this.pintar();
            if (this.espera > 0) this.espera -= dt; if (J.emVR && !this.namao) { this.bola.visible = this.fase === "espera" || this.pronto; const j = J.jogador; J.camera.getWorldPosition(v); v.x -= Math.sin(j.rumo) * .46; v.z -= Math.cos(j.rumo) * .46; v.y -= .5; this.paraLocal(v, this.bola.position); }
            this.marca.visible = !J.emVR && this.fase !== "fim"; const s = PONTOS[this.lugar]; this.marca.position.set(s[0], PISO + .006, s[1]);
        }
        this.resto = Math.min(.05, this.resto + dt); let n = 0; while (this.resto >= H) { this.resto -= H; n++; }
        for (const o of this.bolas) { const b = o.b; if (!b) continue; for (let i = 0; i < n; i++) passo(b); for (const [t, f] of b.sons.slice(0, 2)) { const x = Math.min(.3, f * .05); if (t === 0) J.som.nota(150, 60, .13, "sine", x); else if (t === 1) J.som.nota(220, 110, .13, "sine", x); else if (t === 2) J.som.nota(620, 560, .2, "square", x * .25); else { J.som.nota(2600, 900, .22, "sawtooth", .03); this.balanco = 1; } } b.sons.length = 0; if (!o.feito) { if (b.fez) { o.feito = true; if (this.fase === "vale") this.pontuar(b); } else if (b.p[1] < 1 && b.v[1] < 0 || b.t > 3) { o.feito = true; this.seguidas = 0; if (this.fase === "vale" && this.dica) J.aviso(this.dica); } } o.m.visible = b.t < 4.5; o.m.position.fromArray(b.p); o.m.quaternion.fromArray(b.q); o.m.scale.setScalar(b.t > 4 ? Math.max(.01, (4.5 - b.t) * 2) : 1); if (b.t > 4.5) o.b = null; }
        if (this.balanco > 0) { this.balanco = Math.max(0, this.balanco - dt * 1.4); const k = this.balanco, s = Math.sin((1 - k) * 16) * k; this.rede.scale.set(1 + s * .1, 1 - s * .22, 1 + s * .1); }
    }
    guardar() { return { recorde: this.recorde }; }
    ler(d) { this.recorde = MathUtils.clamp(+d.recorde | 0, 0, 999); this.pintar(); }
}
