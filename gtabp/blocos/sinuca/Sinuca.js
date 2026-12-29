/* =====================================================================
   gtabp — blocos/sinuca/Sinuca.js
   Sinuca de lisas e listradas contra o computador. Física e regras: fisica.js e regras.js.
   - Celular: arrastar gira o taco; puxar a barra da esquerda e soltar bate. PC: igual com o mouse, ou setas (esquerda e direita miram, baixo puxa) e Espaço.
   - VR: ande em volta da mesa e o taco acompanha; segure o cabo com a pinça, puxe e solte.
   A mesa fica num grupo virado (this.mesa): nele valem as medidas da física.
   ===================================================================== */
import { Mesh, Group, Shape, Path, ExtrudeGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, PlaneGeometry, RingGeometry, MeshPhysicalMaterial, MeshBasicMaterial, SRGBColorSpace, Vector3, Quaternion, MathUtils } from "three";
import { Mesa } from "gtabp/Mesa"; import { Modelo, Quadro, madeira, metal, liso, couro, pano, textura, suave } from "gtabp/Modelar"; import { LX, LZ, R, H, VMAX, SAIDA, CACAPAS, BC, BM, nova, passo, posicoes, evento } from "gtabp/sinuca/fisica"; import { mesaNova, julgar, tipo, NOME, livreEm, norm2, limpoEntre, alvosDe, escolher } from "gtabp/sinuca/regras";
const { clamp } = MathUtils, { sqrt, abs, PI, min, max } = Math, v = new Vector3(), q = new Quaternion(), Z = new Vector3(0, 0, 1), TAMPO = .81, ALT = TAMPO + R, PUXO = .32, EFEITO = ["normal", "puxar", "seguir"];
const CORES = ["#f4efe2", "#e8b818", "#1d4aa8", "#bf2622", "#542783", "#de6a1a", "#1b7038", "#74161f", "#121215"], cor = n => CORES[n > 8 ? n - 8 : n];

/* bola: cor, faixa e número pintados numa figura que envolve a esfera */
function pele(n) { return textura(512, 256, (g, L, A) => { g.fillStyle = n > 8 || !n ? CORES[0] : cor(n); g.fillRect(0, 0, L, A); if (n > 8) { g.fillStyle = cor(n); g.fillRect(0, A * .29, L, A * .42); } if (n) for (const x of [.25, .75]) { g.fillStyle = CORES[0]; g.beginPath(); g.arc(L * x, A / 2, 33, 0, 7); g.fill(); g.fillStyle = "#15151a"; g.font = "bold " + (n > 9 ? 36 : 44) + "px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, L * x, A / 2 + 2); } else { g.fillStyle = "#b8302a"; for (const x of [.25, .75]) { g.beginPath(); g.arc(L * x, A / 2, 4, 0, 7); g.fill(); } } }); }
const fazerBola = (n, geo) => { const m = new Mesh(geo, new MeshPhysicalMaterial({ map: pele(n), roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .9 })); m.castShadow = m.receiveShadow = true; return m; };
/* contorno visto do centro: retângulo (hx, hz) com as caçapas somadas (fora = 1) ou recortadas (fora = -1) */
function contorno(hx, hz, fora, folga = 0) { const l = []; for (let i = 0; i < 1440; i++) { const a = i / 1440 * 2 * PI, x = Math.cos(a), z = Math.sin(a); let t = min(abs(x) > 1e-9 ? hx / abs(x) : 1e9, abs(z) > 1e-9 ? hz / abs(z) : 1e9); for (const [cx, cz, r] of CACAPAS) { const p = x * cx + z * cz, d = (r + folga) ** 2 - (cx * cx + cz * cz - p * p); if (p > 0 && d > 0) t = fora > 0 ? max(t, p + sqrt(d)) : min(t, p - sqrt(d)); } l.push([x * t, z * t]); } return l; }
const forma = (l, C = Shape) => { const s = new C(); l.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); s.closePath(); return s; };
/* chapa deitada, com a face de cima na altura y */
const chapa = (s, y, alt, chanfro = 0) => new ExtrudeGeometry(s, { depth: alt - chanfro, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelOffset: -chanfro, bevelSegments: 3, curveSegments: 10 }).rotateX(-PI / 2).translate(0, y - alt, 0);
function arred(hx, hz, r) { const s = new Shape(); s.moveTo(-hx + r, -hz); s.lineTo(hx - r, -hz); s.absarc(hx - r, -hz + r, r, -PI / 2, 0); s.lineTo(hx, hz - r); s.absarc(hx - r, hz - r, r, 0, PI / 2); s.lineTo(-hx + r, hz); s.absarc(-hx + r, hz - r, r, PI / 2, PI); s.lineTo(-hx, -hz + r); s.absarc(-hx + r, -hz + r, r, PI, PI * 1.5); return s; }

export class Sinuca extends Mesa {
    static id = "sinuca"; static nome = "Sinuca"; static icone = "🎱"; static descricao = "Mesa de madeira com feltro verde. Lisas e listradas, em três níveis."; static cor = 0x1b6038; static area = { x0: -1.55, x1: 1.75, z0: -2.1, z1: 2.3 }; static limite = 2; static lugar = [0, 1.95]; static lugarVR = [0, 1.75];
    static mini() { const g = new Group(), s = new SphereGeometry(R, 40, 28); for (const [n, x, z] of [[8, 0, .02], [3, -.031, -.03], [11, .031, -.03]]) { const b = fazerBola(n, s); b.position.set(x, 0, z); b.rotation.set(.25, -PI / 2 + .2, 0); g.add(b); } return g; }
    constructor(jogo) { super(jogo); this.J = mesaNova(0); this.sim = null; this.resto = 0; this.dir = [0, 1]; this.puxa = 0; this.efeito = 0; this.decima = false; this.vez = 0; this.dela = null; this.depois = null; this.seg = null; this.some = {}; }

    /* ---------------- aparência ---------------- */
    async montar() {
        const M = this.mesa = new Group(); M.rotation.y = PI; this.raiz.add(M); const m = new Modelo(), mog = madeira("#5a2a16", "#1e0a05", { claro: "#a35a30", verniz: .9, aspero: .36 }), esc = madeira("#331709", "#100502", { s: 41, verniz: .8 }), feltro = pano(0x14693c), tab = pano(0x105a32), cou = couro(0x24140c), lat = metal(0xc79a4a, .28), mad = liso(0xeae4d4, .25, { metalness: .1 }), preto = liso(0x08080a, .95);
        const E = .052, F = .185; /* pano com os furos, tabelas e moldura */
        m.peca(feltro, chapa(forma(contorno(LX + E, LZ + E, -1)), TAMPO, .022)); const qp = (l, a = TAMPO + .036) => m.peca(tab, chapa(forma(l), a, .036, .007));
        for (const s of [-1, 1]) { for (const t of [-1, 1]) { const l = [[s * LX, t * BM], [s * LX, t * (LZ - BC)], [s * (LX + E), t * (LZ - BC + E)], [s * (LX + E), t * (BM - .012)]]; qp(l); } qp([[-(LX - BC), s * LZ], [LX - BC, s * LZ], [LX - BC + E, s * (LZ + E)], [-(LX - BC + E), s * (LZ + E)]]); }
        const mold = arred(LX + F, LZ + F, .07); mold.holes.push(forma(contorno(LX + E - .004, LZ + E - .004, 1, .002).reverse(), Path)); m.peca(mog, chapa(mold, TAMPO + .044, .06, .008)); const saia = arred(LX + F - .02, LZ + F - .02, .06); saia.holes.push(forma(contorno(LX + E, LZ + E, 1, .006).reverse(), Path)); m.peca(esc, chapa(saia, TAMPO - .016, .15, .006)); m.caixa(esc, 0, TAMPO - .2, 0, LX * 2 + .12, .1, LZ * 2 + .12, .015);
        /* caçapas de couro com aro de latão */
        for (const [x, z, r] of CACAPAS) { m.peca(cou, new CylinderGeometry(r + .001, r * .82, .15, 32, 1, true).scale(-1, 1, 1), x, TAMPO - .078, z).peca(preto, new CylinderGeometry(r * .82, r * .82, .004, 24), x, TAMPO - .152, z); const a = Math.atan2(-z, x), arco = abs(z) < .1 ? PI * .98 : PI * 1.12; m.peca(lat, new TorusGeometry(r + .004, .0055, 10, 40, arco).rotateX(-PI / 2).rotateY(a - arco / 2 + (abs(z) < .1 ? 0 : 0)), x, TAMPO + .045, z); }
        /* marcas de madrepérola */
        for (const s of [-1, 1]) { for (const k of [-3, -2, -1, 1, 2, 3]) m.peca(mad, new CylinderGeometry(.0075, .0075, .002, 4), s * (LX + .125), TAMPO + .0445, k * LZ / 4); for (const k of [-1, 0, 1]) m.peca(mad, new CylinderGeometry(.0075, .0075, .002, 4), k * LX / 2, TAMPO + .0445, s * (LZ + .125)); } const ponto = new CylinderGeometry(.005, .005, .0006, 16); m.peca(mad, ponto, 0, TAMPO + .0004, .5).peca(mad, ponto, 0, TAMPO + .0004, SAIDA).caixa(mad, 0, TAMPO + .0002, SAIDA, LX * 2 - .01, .0006, .0022, 0);
        /* pés torneados */
        const perna = suave([[.03, 0, 1], [.045, .012, 1], [.05, .04], [.034, .075, 1], [.044, .095, 1], [.044, .11, 1], [.032, .15], [.056, .33], [.066, .44], [.05, .5, 1], [.07, .52, 1], [.07, .55, 1], [.052, .57, 1]], 5); for (const x of [-1, 1]) for (const z of [-1, 0, 1]) { m.torno(mog, perna, x * .56, 0, z * .98, 28).caixa(mog, x * .56, .61, z * .98, .15, .12, .15, .01).torno(lat, [[0, 0], [.046, 0], [.048, .012], [.044, .02]], x * .56, 0, z * .98, 24); }
        m.pronto(M);
        /* bolas, taco e guias da mira */
        const gb = new SphereGeometry(R, 36, 24); this.bolas = Array.from({ length: 16 }, (_, i) => { const b = fazerBola(i, gb); b.rotation.set(0, 0, 0); if (i) b.quaternion.setFromAxisAngle(v.set(.6, .3, .74).normalize(), i * 2.1); M.add(b); return b; });
        const taco = m2 => { const freixo = madeira("#cfa368", "#8a5c2c", { claro: "#ecd09a", verniz: .7, m: .5 }), cabo = madeira("#1d0d08", "#050201", { claro: "#5a2414", s: 5, verniz: 1, m: .3 }); m2.torno(liso(0x2f6fb0, .9), [[0, 0], [.0052, .0006], [.0061, .003], [.0061, .006]], 0, 0, 0, 16, PI / 2).torno(liso(0xf2ecdc, .3), [[.0062, .006], [.0064, .03]], 0, 0, 0, 16, PI / 2).torno(freixo, [[.0064, .03], [.0078, .4], [.0108, .82]], 0, 0, 0, 18, PI / 2).torno(lat, [[.0109, .82], [.0115, .822], [.0115, .836], [.0109, .838]], 0, 0, 0, 18, PI / 2).torno(cabo, [[.0109, .838], [.0142, 1.38]], 0, 0, 0, 18, PI / 2).torno(liso(0x101010, .8), [[.0143, 1.38], [.0148, 1.4], [.012, 1.42], [0, 1.422]], 0, 0, 0, 18, PI / 2); for (let i = 0; i < 4; i++) m2.caixa(lat, 0, 0, .9 + i * .012, .0232, .0232, .0015, 0, 0, 0, i * .4); return m2; };
        this.taco = taco(new Modelo()).pronto(); M.add(this.taco); const luz = (c, o = .8) => new MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), fita = (l, mat) => { const o = new Mesh(new PlaneGeometry(l, 1).rotateX(-PI / 2).translate(0, 0, .5), mat); o.visible = false; M.add(o); return o; };
        this.linha = fita(.0036, luz(0xffffff, .75)); this.mBoa = luz(0x58d08a, .95); this.mRuim = luz(0xff5a48, .95); this.linha2 = fita(.0056, this.mBoa); this.fant = new Mesh(new RingGeometry(R * .86, R, 32).rotateX(-PI / 2), luz(0xffffff)); this.mao = new Mesh(new RingGeometry(.05, .056, 40).rotateX(-PI / 2), luz(0xffd060)); M.add(this.fant, this.mao);
        /* placar e estante com tacos */
        const s = new Modelo(); s.caixa(esc, 1.45, .035, -.9, .3, .07, .56, .015).caixa(esc, 1.52, .95, -.9, .05, 1.85, .5, .012).caixa(mog, 1.44, .84, -.9, .13, .04, .5, .008).caixa(mog, 1.44, 1.22, -.9, .1, .04, .5, .008); s.pronto(this.raiz); for (let i = 0; i < 4; i++) { const t = taco(new Modelo()).pronto(); t.rotation.set(PI / 2, 0, 0); t.position.set(1.43, 1.49, -1.08 + i * .12); this.raiz.add(t); }
        this.quadro = new Quadro(.86, .3); this.quadro.position.set(1.49, 1.62, -.9); this.quadro.rotation.y = -PI / 2; this.raiz.add(this.quadro); new Modelo().caixa(mog, 0, 0, -.012, .92, .36, .02, .006).pronto(this.quadro);
        this.obstaculos.push([-LX - F, LX + F, -LZ - F, LZ + F], [1.28, 1.6, -1.2, -.6]); this.pintar();
    }
    pintar() {
        const J = this.J, on = J.b.map((p, i) => i && p ? i : 0).filter(Boolean), conta = i => { const g = J.g[i]; if (!g) return ""; const n = on.filter(b => tipo(b) === g).length; return NOME[g] + ", " + (n ? "faltam " + n : "falta a 8"); }, L = this.lado, n = i => this.nomeDo(i), alguem = this.dentro || this.cadeiras.some(Boolean), nome = i => n(i) === "Computador" ? "o computador" : n(i), vez = J.fim !== null ? n(J.fim) === "Você" ? "Você venceu!" : n(J.fim) + " venceu" : n(J.vez) === "Você" ? "Sua vez" : ("Vez de " + nome(J.vez)).replace("de o ", "do ");
        this.quadro.escrever(alguem ? [[vez, "#ffc860", 1.4], ...[L, 1 - L].map(i => n(i) + ": " + (conta(i) || "—"))] : [["SINUCA", "#ffc860", 1.5], J.n && J.fim === null ? "Partida guardada" : "Mesa livre"]); if (this.dentro) this.jogo.placar({ titulo: vez, celas: [L, 1 - L].map(i => ({ m: n(i), t: conta(i) || "—", agora: J.vez === i })) });
    }
    trocarEfeito() { this.efeito = (this.efeito + 1) % 3; }

    /* ---------------- partida ---------------- */
    get minha() { return this.dentro && this.J.fim === null && this.J.vez === this.lado && !this.sim && !this.depois; }
    aoComecar() { const J = this.J; if ((J.fim !== null || !J.n) && !this.rival) this.iniciar(this.lado); else { this.pintar(); this.chamar(); } if (!this.jogo.emVR) this.decima = false; }
    aoSair() { if (this.sim) { while (!this.sim.acabou) passo(this.sim); const S = this.sim; this.sim = null; this.J = julgar(this.J, posicoes(S), evento(S)).N; } this.vez++; this.dela = this.depois = this.seg = null; this.puxa = 0; this.jogo.forca(null); this.pintar(); }
    iniciar(quem) { this.vez++; this.J = mesaNova(quem); this.quem = quem; this.mandar({ k: "tudo", d: this.situacao() }); this.sim = this.dela = this.depois = null; this.puxa = 0; this.dir = [0, 1]; this.pintar(); this.chamar(); }
    chamar() {
        const J = this.J, V = this.jogo; if (!this.dentro || J.fim !== null) return; this.mirarPerto(); this.pintar(); if (J.vez !== this.lado) { V.aviso(this.rival ? "Vez de " + this.nomeRival + "." : "Vez do computador."); return this.rival ? null : this.vezDele(); }
        V.aviso(V.emVR ? (J.livre && !J.quebra ? "Bola na mão: pegue a branca e ponha onde quiser. " : "Sua vez. ") + "Segure o taco com a pinça, puxe para trás e solte." : J.quebra ? "Arraste para mirar. Puxe a barra e solte para bater." : J.livre ? "Bola na mão: arraste a branca para onde quiser." : "Sua vez.");
    }
    mirarPerto() { const J = this.J, b = J.b[0]; let m = null, md = 1e9; for (const i of alvosDe(J)) { const p = J.b[i], d = (p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 + (limpoEntre(J.b, b, p, [0, i]) ? 0 : 9); if (d < md) { md = d; m = p; } } this.dir = J.quebra || !m ? [0, 1] : norm2(m[0] - b[0], m[1] - b[1]); }
    async vezDele() { const id = ++this.vez, vale = () => id === this.vez && this.comanda, [t] = await Promise.all([escolher(this.J, this.nivel, vale), new Promise(ok => setTimeout(ok, 1200))]); if (!vale() || !t) return; this.J.b[0] = t.p; this.dela = { t, de: this.dir, k: 0 }; }
    bater(f) { if (!this.minha) return; this.tacar({ d: this.dir.slice(), v: .25 + f * f * (VMAX - .25) * .55 + f * (VMAX - .25) * .45, e: [0, -.85, 1][this.efeito] }); }
    tacar(t, deFora) { if (!deFora) this.mandar({ k: "taca", t, b: this.J.b, J: this.situacao() }); this.minhaTacada = !deFora; this.certo = null; this.vendo = 0; this.dir = t.d; this.jogo.som.nota(900, 500, .05, "triangle", min(.25, .05 + t.v * .04)); this.sim = nova(this.J.b, t); this.sim.de = this.J.b[0].slice(); this.resto = 0; this.puxa = 0; this.dela = null; }
    concluir(S) {
        const J = this.J, q0 = this.nomeDo(J.vez), eu = q0 === "Você", r = julgar(J, posicoes(S), evento(S)), nome = q0 === "Computador" ? "O computador" : q0, quem = eu ? "" : q0 + ": ", V = this.jogo; if (!this.minhaTacada && this.certo) r.N = this.certo; this.certo = null; this.J = r.N; if (this.minhaTacada) this.mandar({ k: "tudo", d: this.situacao() }); this.pintar(); V.salvar(); if (!this.dentro) return;
        if (r.N.fim !== null) { const g = r.N.fim === this.lado, w = this.nomeDo(r.N.fim); V.aviso((r.oito && r.N.fim !== J.vez ? nome + " derrubou a 8 antes da hora. " : "A 8 caiu. ") + (g ? "Você venceu!" : (w === "Computador" ? "O computador" : w) + " venceu.")); if (g) V.som.festa(); return; }
        const n = r.caiu.length, tx = r.falta ? quem + "Falta: " + r.falta + "." : r.ganhou ? nome + " ficou" + " com as " + NOME[r.ganhou] + "." : n ? quem + n + (n > 1 ? " bolas na caçapa." : " bola na caçapa.") + (r.segue && eu ? " Jogue de novo." : "") : ""; if (tx) V.aviso(tx); this.depois = tx ? 1.6 : .25;
    }
    acoesPartida() { if (this.J.fim !== null) return [{ texto: "Jogar de novo", faz: () => this.iniciar(this.J.fim) }]; const e = { texto: "Efeito: " + EFEITO[this.efeito], faz: () => this.trocarEfeito() }; return this.jogo.emVR ? [e] : [{ texto: this.decima ? "Ver de trás" : "Ver de cima", faz: () => { this.decima = !this.decima; } }, e]; }
    opcoes() { return [{ texto: this.textoNivel(), faz: () => this.trocarNivel() }, { texto: "Partida nova", faz: () => { if (this.dentro) this.iniciar(this.lado); else { this.J = mesaNova(0); this.jogar(); } } }]; }

    /* ---------------- amigos ---------------- */
    situacao() { return this.guardar(); }
    porSituacao(d) { if (this.sim) { const antes = this.J; this.ler({ J: d.J }); this.certo = this.J; this.J = antes; return; } const n = this.J.n, v0 = this.J.vez; this.vez++; this.dela = null; this.ler({ J: d.J }); if (this.dentro && (this.J.vez !== v0 || this.J.n !== n)) this.chamar(); }
    mudouRival() { this.vez++; this.dela = null; this.pintar(); if (this.dentro && !this.sim && this.J.fim === null) this.chamar(); }
    jogada(m) {
        const par = p => Array.isArray(p) && p.length === 2 && p.every(x => Number.isFinite(x) && abs(x) < 3); if (m.k === "mira" && par(m.d) && par(m.b) && !this.sim && !this.minha && this.J.b[0]) { this.dir = norm2(...m.d); this.J.b[0] = m.b; this.puxa = clamp(+m.p || 0, 0, 1); this.vendo = 1.2; }
        else if (m.k === "taca" && m.t && par(m.t.d) && m.t.v > 0 && m.t.v <= VMAX + .01 && Number.isFinite(m.t.e) && m.J) { this.sim = null; this.depois = null; this.dela = null; this.ler({ J: m.J.J }); this.tacar({ d: m.t.d, v: m.t.v, e: clamp(m.t.e, -1, 1) }, true); }
    }

    /* ---------------- tela, teclado e câmera ---------------- */
    gira(a) { const c = Math.cos(a), s = Math.sin(a), d = this.dir; this.dir = norm2(d[0] * c - d[1] * s, d[0] * s + d[1] * c); }
    dono() {
        let x = null, pega = false; const pt = e => { const p = this.noPlano(e, ALT); return p && [-p.x, -p.z]; }, aponta = p => { const b = this.J.b[0], a = p[0] - b[0], c = p[1] - b[1]; if (a * a + c * c > .002) this.dir = norm2(a, c); };
        return {
            baixo: e => { x = e.clientX; const p = pt(e), b = this.J.b[0]; pega = !!(this.minha && this.J.livre && p && (p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 < .0125); if (this.decima && this.minha && !pega && p) aponta(p); },
            move: e => { if (x === null || !this.minha) return; const dx = e.clientX - x; x = e.clientX; const p = pt(e); if (pega) { if (p) this.porBranca(p[0], p[1]); } else if (this.decima) { if (p) aponta(p); } else this.gira(-dx * (abs(dx) < 3 ? .0014 : .0042)); }, cima: () => { x = null; pega = false; },
            tecla: (k, rep) => { if (k === "ArrowLeft" || k === "ArrowRight" || k === "KeyA" || k === "KeyD") { if (this.minha) this.gira((k === "ArrowLeft" || k === "KeyA" ? -1 : 1) * (rep ? .02 : .005)); return true; } if (k === "ArrowDown" || k === "ArrowUp" || k === "KeyS" || k === "KeyW") { if (this.minha) this.puxa = clamp(this.puxa + (k === "ArrowDown" || k === "KeyS" ? .05 : -.05), 0, 1); return true; } if (k === "Space") { if (!rep) this.bater(this.puxa || .4); return true; } return false; }
        };
    }
    porBranca(x, z) { const nx = clamp(x, -LX + R, LX - R), nz = this.J.livre === 2 ? SAIDA : clamp(z, -LZ + R, LZ - R); if (livreEm(this.J.b, nx, nz, 0)) this.J.b[0] = [nx, nz]; }
    olhar() {
        const d = this.dir, S = this.sim, b = S ? S.de : this.J.b[0] || [0, 0]; if (this.decima) { const ret = this.jogo.camera.aspect < 1, h = (ret ? this.distancia(1.75, 2.75) : this.distancia(3.2, 1.75)) * 1.04; return this.camera(ret ? [0, TAMPO + h, .3] : [.3, TAMPO + h, 0], [0, TAMPO, 0], 5); }
        const ret = this.jogo.camera.aspect < 1, a = (S ? 1.35 : 1.02) * (ret ? 1.2 : 1), y = S ? 1.66 : 1.36; this.camera([-(b[0] - d[0] * a), y, -(b[1] - d[1] * a)], [-(b[0] + d[0] * .75), TAMPO - .02, -(b[1] + d[1] * .75)], S ? 3.5 : 9);
    }

    /* ---------------- VR ---------------- */
    naMesa(p) { this.paraLocal(p, v); return [-v.x, -v.z, v.y]; }
    pegar(h) {
        if (!this.jogo.emVR || !this.minha) return null; const J = this.J, [x, z, y] = this.naMesa(h.pinca), b = J.b[0], d = sqrt((x - b[0]) ** 2 + (z - b[1]) ** 2); if (d > 2.2) return null;
        if (J.livre && d < .13 && abs(y - ALT) < .25) return { mexer: () => { const [a, c] = this.naMesa(h.pinca); this.porBranca(a, c); }, soltar() { }, perdeu() { } };
        if (d < .15 || y < .5 || y > 1.7) return null; const s = this.seg = { r0: d, f: 0, l: [] }, fim = () => { this.seg = null; this.puxa = 0; };
        return { perdeu: fim, mexer: (_, dt) => { const [x, z] = this.naMesa(h.pinca), d = sqrt((x - b[0]) ** 2 + (z - b[1]) ** 2); if (d < .05) return; const u = [(b[0] - x) / d, (b[1] - z) / d], D = this.dir, k = D[0] * u[0] + D[1] * u[1] < -.6 ? 1 : 1 - Math.exp(-dt * (d < .25 ? 5 : 9)); this.dir = norm2(D[0] + (u[0] - D[0]) * k, D[1] + (u[1] - D[1]) * k); s.r0 = min(s.r0, d); this.puxa = s.f = clamp((d - s.r0 - .015) / PUXO, 0, 1); s.l.push([this.dir, s.f]); if (s.l.length > 8) s.l.shift(); },
            /* vale a mira de um instante antes: abrir os dedos sempre mexe um pouco a mão */
            soltar: () => { fim(); if (!this.minha || !s.l.length) return; const [d, f] = s.l[max(0, s.l.length - 6)]; if (f < .05) return this.jogo.aviso("Puxe a mão para trás, para longe da branca, antes de soltar."); this.dir = d; h.vibrar(.3 + f * .7, 50); this.bater(f); } };
    }
    /* sem segurar, o taco aponta da pessoa para a branca */
    seguirCorpo(dt) { if (this.seg || !this.minha) return; const b = this.J.b[0], [x, z] = this.naMesa(this.jogo.jogador.pos), dx = b[0] - x, dz = b[1] - z, d = sqrt(dx * dx + dz * dz); if (d < .25) return; const k = 1 - Math.exp(-dt * 10), u = [dx / d, dz / d], D = this.dir; this.dir = D[0] * u[0] + D[1] * u[1] < -.6 ? u : norm2(D[0] + (u[0] - D[0]) * k, D[1] + (u[1] - D[1]) * k); }

    /* ---------------- a cada quadro ---------------- */
    mira() { const b = this.J.b[0], D = this.dir; let m = { t: 9, i: null }; this.J.b.forEach((p, i) => { if (!i || !p) return; const x = p[0] - b[0], z = p[1] - b[1], a = x * D[0] + z * D[1], c = x * x + z * z - a * a; if (a <= 0 || c >= 4 * R * R) return; const t = a - sqrt(4 * R * R - c); if (t < m.t) m = { t, i }; }); for (const [k, L] of [[0, LX - R], [1, LZ - R]]) if (D[k]) { const t = ((D[k] > 0 ? L : -L) - b[k]) / D[k]; if (t < m.t) m = { t, i: null }; } return m; }
    animar(dt) {
        const V = this.jogo; if (this.dentro) { if (V.emVR) this.seguirCorpo(dt); this.vigiar(dt); } if (this.dentro && !V.emVR) V.forca(this.minha ? this.barra || (this.barra = { muda: k => { this.puxa = k; }, solta: k => this.bater(k) }) : null);
        if (this.vendo > 0) this.vendo -= dt; if (this.minha && this.amigos.length && (this.tm = (this.tm || 0) + dt) > .15) { this.tm = 0; const b = this.J.b[0], c = [...this.dir, ...b, this.puxa].map(x => x.toFixed(3)).join(); if (c !== this.cm) { this.cm = c; this.mandar({ k: "mira", d: this.dir, b, p: this.puxa }); } }
        if (this.depois !== null && (this.depois -= dt) <= 0) { this.depois = null; this.chamar(); }
        if (this.dela) { const o = this.dela, k = o.k = min(1, o.k + dt / 1.1), s = k * k * (3 - 2 * k); this.dir = norm2(o.de[0] + (o.t.d[0] - o.de[0]) * s + (s < 1 ? 1e-6 : 0), o.de[1] + (o.t.d[1] - o.de[1]) * s); this.puxa = max(0, k - .5) * 2 * o.t.v / VMAX; if (k >= 1) this.tacar(o.t); }
        const S = this.sim; if (S) {
            this.resto = min(.08, this.resto + dt); while (this.resto >= H && !S.acabou) { passo(S); this.resto -= H; } S.sons.slice(0, 4).forEach(([t, f]) => t === 0 ? V.som.nota(2200, 1500, .04, "triangle", min(.25, .02 + f * .07)) : t === 1 ? V.som.nota(150, 70, .1, "sine", min(.3, f * .12)) : V.som.nota(240, 60, .25, "sine", .35)); S.sons.length = 0;
            S.b.forEach((o, i) => { const m = this.bolas[i]; if (!o.on) return; const w = sqrt(o.sx * o.sx + o.sz * o.sz); if (w > .002) m.quaternion.premultiply(q.setFromAxisAngle(v.set(o.sz / w, 0, -o.sx / w), w * dt / R)); m.position.set(o.x, ALT, o.z); }); if (S.acabou) { this.sim = null; this.concluir(S); }
        }
        const J = this.J; this.bolas.forEach((m, i) => { const tem = this.sim ? this.sim.b[i].on : J.b[i]; if (tem) { m.visible = true; this.some[i] = 0; if (!this.sim) m.position.set(J.b[i][0], ALT, J.b[i][1]); } else { this.some[i] = (this.some[i] || 0) + dt; m.position.y -= dt * .9; m.visible = this.some[i] < .15; } });
        const eu = this.minha, vejo = !this.sim && J.fim === null && (eu || this.dentro && !!this.dela || this.vendo > 0), b = J.b[0] || [0, 0], D = this.dir; this.taco.visible = vejo; if (vejo) { const a = R + .012 + this.puxa * .24; this.taco.position.set(b[0] - D[0] * a, ALT + .008, b[1] - D[1] * a); this.taco.quaternion.setFromUnitVectors(Z, v.set(-D[0], .09, -D[1]).normalize()); }
        const m = eu ? this.mira() : null; this.linha.visible = this.fant.visible = !!m; this.linha2.visible = !!(m && m.i); this.mao.visible = eu && !!J.livre; if (m) { const g = [b[0] + D[0] * m.t, b[1] + D[1] * m.t], deita = (o, x, z, u, l) => { o.position.set(x, TAMPO + .0035, z); o.rotation.y = Math.atan2(u[0], u[1]); o.scale.z = max(.001, l); }; deita(this.linha, b[0] + D[0] * R, b[1] + D[1] * R, D, m.t - R); this.fant.position.set(g[0], ALT, g[1]); if (m.i) { const p = J.b[m.i], u = norm2(p[0] - g[0], p[1] - g[1]); this.linha2.material = alvosDe(J).includes(m.i) || J.quebra ? this.mBoa : this.mRuim; deita(this.linha2, p[0], p[1], u, .1 + .22 * max(0, u[0] * D[0] + u[1] * D[1])); } } if (this.mao.visible) this.mao.position.set(b[0], TAMPO + .003, b[1]);
    }
    desmontar() { this.vez++; super.desmontar(); this.mRuim.dispose(); }
    guardar() { const J = this.J; return { nivel: this.nivel, J: { ...J, b: J.b.map(p => p && p.map(x => +x.toFixed(4))) } }; }
    ler(d) { this.lerNivel(d); const J = d.J; if (J && Array.isArray(J.b) && J.b.length === 16 && J.b[0] && J.b.every(p => p === null || Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) && Array.isArray(J.g) && (J.vez === 0 || J.vez === 1)) this.J = { ...mesaNova(0), ...J }; this.pintar(); }
}
