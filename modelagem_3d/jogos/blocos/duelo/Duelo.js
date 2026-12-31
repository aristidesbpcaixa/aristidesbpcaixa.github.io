/* =====================================================================
   abpvr — blocos/duelo/Duelo.js
   Duelo de feitiços num círculo de pedra, contra um mago do computador ou contra um amigo. A pessoa desenha no ar:
     risco reto = Faísca · círculo = Escudo · triângulo = Fogo · zigue-zague = Gelo (tracos.js reconhece)
   - Celular: desenhar com o dedo; setas para desviar. PC: desenhar com o mouse, ou teclas 1 a 4; A e D desviam. VR: pinça ou gatilho e desenhar no ar; desviar com o corpo.
   Fases: "conta" (3, 2, 1) -> "duelo" -> "fim". lado 0 fica em +z, lado 1 em -z.
   Amigos: cada aparelho decide se o PRÓPRIO jogador foi atingido, assim quem desvia, desvia de verdade. { k: "f", t, p, d } feitiço · { k: "v", v, q } vida · { k: "tr", p } traço · { k: "nova" }
   ===================================================================== */
import { Group, Mesh, Vector3, CircleGeometry, PlaneGeometry, CylinderGeometry, MathUtils } from "three";
import { Mesa } from "abpvr/Mesa"; import { Modelo, Quadro, madeira, metal } from "abpvr/Modelar"; import { reconhecer, FORMA } from "abpvr/combate/tracos"; import { Magia, Escudo, Traco, FEITICOS, SONS, seg } from "abpvr/combate/magia"; import { mago, soltar } from "abpvr/combate/personagens"; import { varinha } from "abpvr/combate/armas"; import { pedra, lajes } from "abpvr/combate/pedra";
const { sin, cos, PI, max, min, abs } = Math, clamp = MathUtils.clamp, entre = (a, b) => a + Math.random() * (b - a), v = new Vector3(), w = new Vector3(), Y = new Vector3(0, 1, 0), LONGE = 2.7, FORA = 1.75, ORDEM = ["faisca", "escudo", "fogo", "gelo"];
/* tele = segundos que ele leva desenhando; pausa = entre feitiços; defende = chance de se proteger; forca = multiplica o dano em você */
const NV = { facil: { usa: ["faisca", "faisca", "fogo"], tele: 1.5, pausa: [2.2, 3.4], defende: .2, anda: .45, forca: .6 }, medio: { usa: ["faisca", "fogo", "fogo", "gelo"], tele: 1.15, pausa: [1.5, 2.6], defende: .36, anda: .75, forca: .68 }, dificil: { usa: ["faisca", "fogo", "gelo"], tele: .95, pausa: [1.3, 2.3], defende: .48, anda: 1.05, forca: .78 } };
const novo = () => ({ vida: 100, preso: 0, espera: {} }), v3 = l => Array.isArray(l) && l.length === 3 && l.every(n => Number.isFinite(n) && abs(n) < 14), curto = p => p.toArray().map(n => +n.toFixed(3));

export class Duelo extends Mesa {
    static id = "duelo"; static nome = "Duelo"; static icone = "🪄"; static descricao = "Duelo de feitiços: desenhe no ar para atacar e se defender."; static cor = 0x3a2f5a; static area = { x0: -4.6, x1: 4.6, z0: -5.3, z1: 5.3 }; static limite = 1; static lugar = [0, LONGE]; static mostraCorpo = true; static telaVR = [-1.15, 1.25, 1.7];
    static mini() { const g = new Group(), o = varinha(); o.scale.setScalar(.62); o.rotation.z = -.7; o.position.set(-.05, .05, 0); g.add(o); return g; }
    constructor(jogo) { super(jogo); this.fase = "fora"; this.eu = novo(); this.ele = novo(); this.x = 0; this.vit = 0; this.der = 0; this.puxao = 0; this.recado = "Desenhe um feitiço no ar"; this.pontos = null; }
    get s() { return this.lado ? -1 : 1; }
    assento() { return [0, LONGE * this.s, this.lado ? PI : 0]; }
    convite() { return this.cadeiras.some(Boolean) ? super.convite() : "Duelar com o mago"; }
    async montar() {
        const p = pedra(), m = new Modelo(), fe = metal(0x4a4640, .5), mad = madeira("#4a2c1a", "#1c0e06", { verniz: .3 }); const ch = new Mesh(new CircleGeometry(4.3, 72).rotateX(-PI / 2), lajes(true)); ch.position.y = .035; ch.receiveShadow = true; this.raiz.add(ch); m.torno(p, [[4.28, .034], [4.42, .034], [4.45, 0]], 0, 0, 0, 72);
        for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; if (abs(cos(a)) > .92) continue; const x = sin(a) * 4.5, z = cos(a) * 4.5; m.torno(p, [[.17, 0], [.17, .1], [.12, .14], [.1, .62], [.15, .68], [.15, .76], [0, .78]], x, 0, z, 8); m.torno(fe, [[.05, .78], [.09, .84], [.1, .9], [.06, .97], [0, .99]], x, 0, z, 14); this.obstaculos.push([x - .15, x + .15, z - .15, z + .15]); }
        /* um placar em cada ponta, atrás de cada duelista */
        this.placas = [-1, 1].map(l => { const G = new Group(), n = new Modelo(), q = new Quadro(3.3, 1.25, { px: 1320, fundo: "#17121f" }); q.position.set(0, 3.1, l * 5.1); q.rotation.y = l > 0 ? PI : 0; this.raiz.add(G); G.add(q); for (const s of [-1, 1]) { n.torno(mad, [[.09, 0], [.09, .12], [.06, .18], [.055, 3.85], [.08, 3.9], [0, 3.96]], s * 1.75, 0, l * 5.14, 12); this.obstaculos.push([s * 1.75 - .08, s * 1.75 + .08, l * 5.14 - .08, l * 5.14 + .08]); n.caixa(mad, 0, 3.1 + s * .67, l * 5.15, 3.5, .08, .07, .015); } n.caixa(mad, 0, 3.1, l * 5.17, 3.4, 1.3, .03, .01); n.pronto(G); return q; }); m.pronto(this.raiz);
        this.magia = new Magia(this.raiz); this.escEu = new Escudo(this.raiz); this.escEle = new Escudo(this.raiz, 0x9a6ad0); this.trEu = new Traco(this.raiz); this.trEle = new Traco(this.raiz, 0xd0a0f0); this.muro = [-4.3, 4.3, -.12, .12];
        this.mg = mago(this.jogo); this.raiz.add(this.mg); this.minhaV = varinha(); this.delaV = varinha("#1e1a2c"); this.jogo.cena.add(this.minhaV, this.delaV); this.minhaV.visible = false; this.mx = 0; this.arma = 0; this.pintar();
    }
    desmontar() { this.minhaV.removeFromParent(); this.delaV.removeFromParent(); soltar(this.mg); super.desmontar(); }

    /* ---------------- partida ---------------- */
    aoComecar() { const J = this.jogo; this.x = 0; this.obstaculos.push(this.muro); J.gatilhos(J.emVR ? null : [{ texto: "Ir para a esquerda", icone: "esquerda", esq: true, aperta: () => this.puxao = -1, solta: () => this.puxao = 0 }, { texto: "Ir para a direita", icone: "direita", esq: true, aperta: () => this.puxao = 1, solta: () => this.puxao = 0 }]); if (!J.emVR) J.jogador.pose = dt => this.pose(dt); this.iniciar(); this.ajuda(); }
    aoSair() { this.fase = "fora"; this.jogo.jogador.passo = 0; this.largar(); this.magia.limpar(); this.escEu.baixar(); this.escEle.baixar(); this.minhaV.visible = false; this.jogo.gatilhos(null); this.obstaculos = this.obstaculos.filter(o => o !== this.muro); this.eu = novo(); this.ele = novo(); this.puxao = 0; this.pintar(); }
    ajuda() { this.jogo.aviso("Risco reto: Faísca. Círculo: Escudo. Triângulo: Fogo. Zigue-zague: Gelo." + (this.jogo.emVR ? " Pinça ou gatilho para desenhar." : this.jogo.controles.toque ? "" : " Ou teclas 1 a 4.")); }
    iniciar() { this.eu = novo(); this.ele = novo(); this.fase = "conta"; this.t = 3.9; this.mente = null; this.magia.limpar(); this.escEu.baixar(); this.escEle.baixar(); this.largar(); this.trEle.tirar(); this.recado = "Prepare-se"; this.pintar(); }
    mudouRival() { this.trEle.tirar(); if (this.dentro) this.iniciar(); else this.pintar(); }
    acoesPartida() { return this.fase === "fim" ? [{ texto: this.rival ? "Revanche" : "Duelar de novo", faz: () => this.outra() }] : []; }
    outra() { if (this.rival) this.mandar({ k: "nova" }); this.iniciar(); }
    opcoes() { return [{ texto: this.textoNivel(), faz: () => this.trocarNivel() }, { texto: "Ver os desenhos", faz: () => this.ajuda() }]; }
    get parado() { return !this.rival && !this.jogo.emVR && this.jogo.painelAberto; }
    pintar() {
        const E = this.eu, O = this.ele, on = this.dentro, nome = this.dentro ? this.nomeRival === "Computador" ? "Mago" : this.nomeRival : "Mago", k = [this.fase, Math.ceil(E.vida), Math.ceil(O.vida), nome, this.recado, this.lado, on].join("|"); if (k === this.marca || !this.placas) return; this.marca = k;
        for (const q of this.placas) { const g = q.c.getContext("2d"), L = q.c.width, A = q.c.height; q.antes = null; g.fillStyle = "#17121f"; g.fillRect(0, 0, L, A); g.textBaseline = "middle"; const F = "px Georgia,serif"; if (on) for (const [x, n, vd, c, d] of [[50, "VOCÊ", E.vida, "#5aa86e", 0], [L - 590, nome.toUpperCase(), O.vida, "#b8566a", 1]]) { g.fillStyle = "#f3ead2"; g.font = "bold 46" + F; g.textAlign = d ? "right" : "left"; g.fillText(n, d ? x + 540 : x, 50, 530); g.fillStyle = "#362a42"; g.fillRect(x, 84, 540, 38); g.fillStyle = c; const l = 540 * clamp(vd / 100, 0, 1); g.fillRect(d ? x + 540 - l : x, 84, l, 38); } else { g.fillStyle = "#e8c070"; g.font = "bold 74" + F; g.textAlign = "center"; g.fillText("Círculo de duelo", L / 2, 84); }
            g.textAlign = "center"; g.fillStyle = "#e8c070"; g.font = "bold 48" + F; g.fillText(this.recado, L / 2, 188, L * .94); ORDEM.forEach((n, i) => { const f = FEITICOS[n], x = L * (.125 + i * .25); g.strokeStyle = "#" + f.cor.toString(16).padStart(6, "0"); g.lineWidth = 9; g.lineJoin = g.lineCap = "round"; g.beginPath(); FORMA[n].forEach(([a, b], j) => g[j ? "lineTo" : "moveTo"](x + a * 48, 330 - b * 48)); g.stroke(); g.fillStyle = "#f3ead2"; g.font = "40" + F; g.fillText(f.nome, x, 440); }); q.t.needsUpdate = true; }
        if (on) this.jogo.placar({ titulo: this.recado, celas: [{ m: "Você", t: Math.ceil(E.vida), barra: E.vida / 100, cor: "#5aa86e", agora: E.preso > 0 }, { m: nome, t: Math.ceil(O.vida), barra: O.vida / 100, cor: "#b8566a" }] });
    }

    /* ---------------- lugares (medidas do bloco) ---------------- */
    cabecaMinha(s = new Vector3()) { const J = this.jogo; if (J.emVR) return this.paraLocal(J.camera.getWorldPosition(s), s); return s.set(this.x, 1.62, LONGE * this.s); }
    cabecaDele(s = new Vector3()) { if (this.rival) { const c = this.jogo.amigos.cabeca(this.rival); if (c) return this.paraLocal(c, s); } return s.set(this.mx, 1.66, -LONGE * this.s); }
    ponta(h, s = new Vector3()) { return this.paraLocal(s.copy(h.pinca).addScaledVector(this.rumoV(h), .27), s); }
    rumoV(h) { return new Vector3(0, .5, 0).add(h.eixo).normalize(); }

    /* ---------------- desenhar e lançar ---------------- */
    largar() { this.pontos = null; if (this.trEu) this.trEu.tirar(); if (this.mandouTr) { this.mandouTr = false; this.mandar({ k: "tr" }); } }
    traco(p3, p2) { const P = this.pontos; if (!P) return; const u = P.d3[P.d3.length - 1]; if (u && Math.hypot(...u.map((x, i) => x - p3[i])) < .006) return; if (P.d3.length > 400) return; P.d3.push(p3); P.d2.push(p2); this.trEu.por(P.d3, this.jogo.emVR ? .0045 : .011, this.eu.preso > 0 ? 0x8cd0e8 : 0xf0d890); if (this.rival && P.d3.length % 2) { this.mandouTr = true; this.mandar({ k: "tr", p: p3.map(n => +n.toFixed(3)) }); } }
    fechar() { const P = this.pontos; if (!P) return; const fim = P.d3[P.d3.length - 1], de = fim ? new Vector3(...fim) : null; let L = 0; for (let i = 1; i < P.d3.length; i++) L += Math.hypot(...P.d3[i].map((x, j) => x - P.d3[i - 1][j])); this.largar(); if (!de || L < .12) return; const t = reconhecer(P.d2); if (!t) { SONS.erro(this.jogo.som); this.dizer("Não entendi o desenho"); return; } this.feitico(t, de); }
    feitico(t, de) {
        const E = this.eu, f = FEITICOS[t], J = this.jogo; if (this.fase !== "duelo" || this.parado) return; if (E.preso > 0) return this.dizer("Congelado!"); if (E.espera[t] > 0) { SONS.erro(J.som); return this.dizer(f.nome + " ainda não está pronto"); } E.espera[t] = f.espera; this.gesto = .35; this.dizer(f.nome + "!");
        if (t === "escudo") { this.escEu.erguer(f.dura); SONS.escudo(J.som); if (this.rival) this.mandar({ k: "f", t }); return; } if (!de) de = this.cabecaMinha().add(v.set(.25 * this.s, -.2, -.6 * this.s)); const d = this.cabecaDele(new Vector3()).setY(1.22).sub(de).normalize(); this.voa("eu", t, de, d); if (this.rival) this.mandar({ k: "f", t, p: curto(de), d: curto(d) }); else this.ameaca();
    }
    voa(quem, t, p, d) { const f = FEITICOS[t]; this.magia.lancar({ tipo: t, cor: f.cor, raio: f.raio, v: f.v, p, d, quem }); this.magia.explodir(p, f.cor, 4); SONS[t](this.jogo.som); }
    dizer(t) { this.recado = t; this.tr = 2.2; this.pintar(); }
    /* tela e mouse: o dedo desenha num plano à frente da pessoa */
    dono() {
        const pt = e => { const p = this.noAr(e); if (p) this.traco(p, [e.clientX, -e.clientY]); };
        return { baixo: e => { if (this.fase === "fim" || this.parado) return; this.pontos = { d3: [], d2: [] }; pt(e); }, move: pt, cima: () => this.fechar(), tecla: c => { const i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(c); if (i < 0) return false; this.feitico(ORDEM[i]); return true; } };
    }
    noAr(e) { const c = this.jogo.camera, o = this.paraLocal(c.position, new Vector3()), d = this.direcaoLocal(v.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(c).sub(c.position), w).normalize(), zp = (LONGE - .75) * this.s, k = (zp - o.z) / d.z; return k > 0 && k < 30 ? [o.x + d.x * k, clamp(o.y + d.y * k, .1, 4), zp] : null; }
    pegar(h) {
        if (!this.jogo.emVR || !this.dentro || this.fase === "fim" || this.pontos) return null; this.pontos = { d3: [], d2: [] }; this.maoV = h; const c = this.jogo.camera, dir = new Vector3(1, 0, 0).transformDirection(c.matrixWorld).setY(0).normalize(), P = new Vector3();
        return { mexer: () => { P.copy(h.pinca).addScaledVector(this.rumoV(h), .27); this.traco(this.paraLocal(P, v).toArray(), [P.dot(dir), P.y]); }, soltar: () => { h.vibrar(.3, 30); this.fechar(); }, perdeu: () => this.largar() };
    }

    /* ---------------- o mago do computador ---------------- */
    ameaca() { const q = this.mente, N = NV[this.nivel]; if (!q || this.ele.preso > 0 || Math.random() > N.defende) return; q.reage = { t: entre(.08, .22), escudo: !this.escEle.vivo && !(this.ele.espera.escudo > 0) && Math.random() < .6 }; }
    pensar(dt) {
        const N = NV[this.nivel], E = this.ele, q = this.mente || (this.mente = { t: entre(...N.pausa), tipo: null, x: 0, tx: 0, foge: 0 }), s = -this.s; for (const k in E.espera) E.espera[k] -= dt; if (E.preso > 0) { this.mv = 0; return; }
        if (q.reage && (q.reage.t -= dt) <= 0) { if (q.reage.escudo) { this.escEle.erguer(FEITICOS.escudo.dura); E.espera.escudo = FEITICOS.escudo.espera; SONS.escudo(this.jogo.som); } else { q.foge = .7; q.x = clamp(this.mx + (Math.random() < .5 ? -1 : 1) * 1.1, -1.5, 1.5); if (abs(q.x - this.mx) < .5) q.x = this.mx > 0 ? this.mx - 1.1 : this.mx + 1.1; q.tx = 1; } q.reage = null; }
        if ((q.tx -= dt) < 0) { q.x = entre(-1.5, 1.5); q.tx = entre(1.4, 3); } q.foge -= dt; const d = q.x - this.mx, p = (q.foge > 0 ? 2.6 : N.anda) * dt; this.mv = abs(d) > .03 ? min(abs(d), p) / dt : 0; this.mx += clamp(d, -p, p);
        q.t -= dt; if (!q.tipo) { if (q.t <= 0) { q.tipo = N.usa[Math.random() * N.usa.length | 0]; q.t = N.tele; } return; }
        /* desenha no ar antes de lançar: dá tempo de se defender */
        const k = clamp(1 - q.t / N.tele, 0, 1), F = FORMA[q.tipo], n = F.length - 1, c = [this.mx - .32 * s * -1, 1.45, (LONGE - .62) * s], pt = (a, b) => [c[0] + a * .24 * -s, c[1] + b * .24, c[2]], P = []; for (let i = 0; i <= n; i++) { const f = i / n; if (f <= k) P.push(pt(...F[i])); else { const g = (k - (i - 1) / n) * n; P.push(pt(F[i - 1][0] + (F[i][0] - F[i - 1][0]) * g, F[i - 1][1] + (F[i][1] - F[i - 1][1]) * g)); break; } } this.trEle.por(P, .011, FEITICOS[q.tipo].cor); q.p = P[P.length - 1];
        if (q.t <= 0) { const de = new Vector3(...q.p); this.trEle.tirar(); this.voa("ele", q.tipo, de, this.cabecaMinha(new Vector3()).add(v.set(0, -.36, 0)).sub(de).normalize()); q.tipo = null; q.p = null; q.t = entre(...N.pausa); this.solta = .4; }
    }

    /* ---------------- golpes ---------------- */
    ferir(quem, t) {
        const f = FEITICOS[t], A = this[quem], J = this.jogo; SONS.bate(J.som); if (this.fase !== "duelo" || this.rival && quem === "ele") return; A.vida = max(0, A.vida - f.dano * (this.rival ? .8 : quem === "eu" ? NV[this.nivel].forca : 1)); if (this.rival) this.mandar({ k: "v", v: +A.vida.toFixed(1), q: t }); if (quem === "eu") for (const h of J.maos.lista) if (h.ativa) h.vibrar(.7, 90);
        if (f.prende) { A.preso = f.prende * (quem === "eu" ? .7 : 1); if (quem === "ele" && this.mente) { this.mente.tipo = null; this.mente.t = f.prende + .4; this.trEle.tirar(); } if (quem === "eu") { this.largar(); this.dizer("Congelado!"); } } else this.dizer(quem === "eu" ? f.nome + " em você" : "Acertou!"); this.pintar(); if (A.vida <= 0) this.acabar(quem === "ele");
    }
    acabar(ganhei) { this.fase = "fim"; this.largar(); this.trEle.tirar(); this.magia.limpar(); const n = this.rival ? this.nomeRival : "O mago"; this.tr = 0; this.recado = ganhei ? "Você venceu!" : n + " venceu"; ganhei ? this.vit++ : this.der++; if (ganhei) this.jogo.som.festa(); this.jogo.aviso(this.recado); this.jogo.salvar(); this.pintar(); }
    jogada(m, de) {
        const daMesa = this.cadeiras.includes(de), rival = de === this.rival; if (!daMesa) return; if (m.k === "tr") { if (!v3(m.p)) { this.trDele = null; this.trEle.tirar(); } else if (rival || !this.dentro) { (this.trDele || (this.trDele = [])).push(m.p); if (this.trDele.length > 300) this.trDele.shift(); this.trEle.por(this.trDele, .009); } return; }
        if (m.k === "nova") { if (rival) { this.iniciar(); this.jogo.aviso(this.nomeRival + " quer a revanche!"); } return; } if (m.k === "f" && Object.hasOwn(FEITICOS, m.t)) { const f = FEITICOS[m.t]; if (m.t === "escudo") { if (rival) { this.escEle.erguer(f.dura); SONS.escudo(this.jogo.som); } return; } if (!v3(m.p) || !v3(m.d) || Math.hypot(...m.d) < .5) return; const ja = this.jogo.t, u = this.ult || (this.ult = {}); if (ja - (u[de + m.t] ?? -9) < f.espera * .7) return; u[de + m.t] = ja; this.voa(rival ? "ele" : "outro", m.t, new Vector3(...m.p), new Vector3(...m.d)); }
        else if (m.k === "v" && rival && Number.isFinite(m.v) && this.fase === "duelo") { this.ele.vida = clamp(m.v, 0, this.ele.vida); if (Object.hasOwn(FEITICOS, m.q)) { if (m.q === "gelo") this.ele.preso = 2; this.magia.explodir(this.cabecaDele(new Vector3()).add(v.set(0, -.35, 0)), FEITICOS[m.q].cor, 12); SONS.bate(this.jogo.som); this.dizer("Acertou!"); } this.pintar(); if (this.ele.vida <= 0) this.acabar(true); }
    }

    /* ---------------- a cada quadro ---------------- */
    animar(dt, t) {
        if (!this.mg) return; this.vigiar(dt); if (this.parado && this.dentro) return; const J = this.jogo, E = this.eu, O = this.ele, s = this.s; this.mg.visible = this.delaV.visible = this.dentro ? !this.rival : !this.cadeiras.some(Boolean) || this.cadeiras.filter(Boolean).length === 1; if (this.nasce !== undefined) this.delaV.visible = false; this.mv = 0; this.placas.forEach((q, i) => q.parent.visible = J.emVR || !this.dentro || i !== (s > 0 ? 1 : 0));
        if (this.dentro) {
            if (!J.emVR) { const m = clamp(J.controles.mover.x + this.puxao, -1, 1), q = E.preso > 0 || this.fase === "fim" ? 0 : m; this.x = clamp(this.x + q * s * 2.1 * dt, -FORA, FORA); this.paraMundo(v.set(this.x, .035, LONGE * s), v); J.jogador.pos.copy(v); J.jogador.passo = abs(q) * 1.6; }
            for (const k in E.espera) E.espera[k] -= dt; E.preso = max(0, E.preso - dt); O.preso = max(0, O.preso - dt); if (this.tr > 0 && (this.tr -= dt) <= 0 && this.fase === "duelo") { this.recado = "Desenhe um feitiço"; this.pintar(); }
            if (this.fase === "conta") { const a = Math.ceil(this.t); this.t -= dt; if (this.t <= 0) { this.fase = "duelo"; this.recado = "Desenhe um feitiço"; J.som.nota(780, 780, .3, "sine", .12); this.pintar(); } else if (Math.ceil(this.t) !== a) { this.recado = "Começa em " + Math.ceil(this.t); J.som.nota(520, 520, .12, "sine", .1); this.pintar(); } } else if (this.fase === "duelo" && !this.rival) this.pensar(dt);
            const c = this.cabecaMinha(new Vector3()), d = this.cabecaDele(new Vector3()); this.escEu.por(v.copy(c).add(w.set(0, -.35, -.72 * s)), w.set(0, 0, -s), dt); this.escEle.por(v.copy(d).add(w.set(0, -.35, .72 * s)), w.set(0, 0, s), dt);
            this.magia.animar(dt, (o, a, b) => { if (o.quem === "outro") return false; const eu = o.quem === "ele", alvo = eu ? c : d, es = eu ? this.escEu : this.escEle; if (es.para(a, b, o.tipo)) { SONS.para(J.som); return true; } const gente = eu || this.rival; if (seg(b, alvo.x, alvo.z, gente ? alvo.y - 1 : .2, alvo.y + .08) < (gente ? .22 : .3) + o.raio) { this.ferir(eu ? "eu" : "ele", o.tipo); return true; } return abs(b.z) > 5.6 || abs(b.x) > 6; });
        } else { this.mx *= 1 - min(1, dt * 2); this.magia.animar(dt, (o, a, b) => abs(b.z) > 4 || abs(b.x) > 6); }
        /* corpo do mago, varinhas */
        const g = this.mg; if (g.visible) { g.position.set(this.mx, .035, -LONGE * s); g.rotation.y = this.s > 0 ? 0 : PI; g.animar(dt, this.mv); const q = this.mente, des = q && q.p, mao = new Vector3(), dir = new Vector3(); this.solta = max(0, (this.solta || 0) - dt); if (des) { this.paraMundo(v.set(...q.p), v); g.alcancar("d", w.copy(v).add(g.frente(0, -.1, -.26, new Vector3()).multiplyScalar(.27))); dir.copy(v).sub(g.mao("d", mao)).normalize(); } else if (this.solta) { g.apontar("d", 0, g.frente(.1, .05, 1)); g.apontar("d", 1, g.frente(0, .08, 1)); g.mao("d", mao); dir.copy(g.frente(0, .1, 1)); } else { g.apontar("d", 0, g.frente(.3, -1, .18)); g.apontar("d", 1, g.frente(-.05, -.12, 1)); g.mao("d", mao); dir.copy(g.frente(-.15, .55, .8)); } this.empunhar(this.delaV, mao, dir); }
        else if (this.dentro && this.rival) { const p = J.amigos.pessoas.get(this.rival); this.delaV.visible = !!(p && p.b && p.b.visible); if (this.delaV.visible) this.empunhar(this.delaV, p.b.mao("d", new Vector3()), p.b.frente(-.1, .5, .8)); }
        if (this.dentro && J.emVR) { const h = this.pontos && this.maoV || J.maos.lista.find(h => h.ativa && h.lado === "right") || J.maos.lista.find(h => h.ativa); this.minhaV.visible = !!h; if (h) this.empunhar(this.minhaV, h.pinca, this.rumoV(h)); } this.gesto = max(0, (this.gesto || 0) - dt);
    }
    empunhar(o, p, d) { o.position.copy(p); o.quaternion.setFromUnitVectors(Y, d); }
    /* corpo da pessoa no celular e no PC: a varinha segue o desenho */
    pose() { const j = this.jogo.jogador, P = this.pontos && this.pontos.d3[this.pontos.d3.length - 1], m = new Vector3(), d = new Vector3(); if (P) { this.paraMundo(v.set(...P), v); d.copy(v).sub(j.maoDireita(m)).normalize(); j.apontar("d", 0, d); j.apontar("d", 1, d); j.maoDireita(m); } else if (this.gesto > 0) { j.apontar("d", 0, j.frente(.05, .02, 1)); j.apontar("d", 1, j.frente(0, .05, 1)); j.maoDireita(m); j.frente(0, .08, 1, d); } else { j.apontar("d", 0, j.frente(.35, -1, .2)); j.apontar("d", 1, j.frente(0, -.1, 1)); j.maoDireita(m); j.frente(-.1, .5, .85, d); } this.minhaV.visible = true; this.empunhar(this.minhaV, m, d); }
    olhar() { const s = this.s, ret = this.jogo.camera.aspect < 1; this.camera([this.x * .8 + (ret ? .35 : .75) * s, ret ? 2.15 : 1.95, (LONGE + (ret ? 3.1 : 2.5)) * s], [this.x * .35, 1.45, -1.2 * s], 7); }
    guardar() { return { nivel: this.nivel, vit: this.vit, der: this.der }; }
    ler(d) { this.lerNivel(d); this.vit = +d.vit | 0; this.der = +d.der | 0; }
}
