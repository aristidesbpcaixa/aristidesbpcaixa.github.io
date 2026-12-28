/* =====================================================================
   kit — blocos/boliche/Boliche.js
   O boliche inteiro num objeto: pista, pinos, bola, placar, partida e jeito de jogar. Veio da Sala de Magia; as regras e a física são as mesmas.
   Medidas do bloco: a linha de falta é z = 0, a pista vai para -z e a pessoa joga do lado +z.
   - Celular: arrastar para os lados mira; deslizar para cima lança (deslize curvo = efeito). PC: igual com o mouse, ou setas e Espaço.
   - VR: pegue a bola com a pinça, jogue a mão para a frente e solte.
   Para levar a outro jogo com este kit: copie a pasta blocos/boliche e some a classe no catalogo.js.
   ===================================================================== */
import { Mesh, Group, InstancedMesh, MeshStandardMaterial, MeshPhysicalMaterial, BoxGeometry, PlaneGeometry, LatheGeometry, SphereGeometry, CylinderGeometry, RoundedBoxGeometry, CanvasTexture, SRGBColorSpace, RepeatWrapping, PointLight, Vector2, Vector3, Quaternion, MathUtils, DoubleSide } from "three";
import { Bloco } from "kit/Bloco"; import { quadros, quantos } from "kit/boliche/regras"; import { PISTA as P, TODOS, H, RB, CM, LUGAR, novaJogada, passo, sobrou, limpo } from "kit/boliche/fisica"; import { qRot, sub } from "kit/boliche/vetor";

const v = new Vector3(), w = new Vector3(), { clamp } = MathUtils, FORA = -30;
/* contorno do pino, em metros */
const PINO = [[0, 0], [.025, 0], [.0285, .006], [.036, .03], [.046, .06], [.0545, .095], [.0575, .12], [.056, .145], [.049, .175], [.037, .205], [.0275, .23], [.0235, .252], [.0232, .268], [.0262, .29], [.0305, .315], [.0318, .335], [.029, .356], [.02, .372], [.008, .379], [0, .38]];
/* tábuas da pista */
function tabuas(cor, n = 20, claro = 0) { const W = 512, A = 2048, c = document.createElement("canvas"); c.width = W; c.height = A; const g = c.getContext("2d"); let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const x = i * W / n, L = W / n; let y = -r() * 500; while (y < A) { const h = 420 + r() * 700, l = cor[2] + (r() - .5) * 10 + claro; g.fillStyle = `hsl(${cor[0] + (r() - .5) * 6},${cor[1]}%,${l}%)`; g.fillRect(x, y, L, h); for (let k = 0; k < 16; k++) { g.strokeStyle = `hsla(${cor[0] - 6},${cor[1]}%,${l - 14}%,${.08 + r() * .16})`; g.lineWidth = .5 + r() * 1.2; const q = x + r() * L; g.beginPath(); g.moveTo(q, y); g.bezierCurveTo(q + (r() - .5) * 6, y + h * .3, q + (r() - .5) * 6, y + h * .6, q + (r() - .5) * 4, y + h); g.stroke(); } g.fillStyle = "#0003"; g.fillRect(x, y, L, 1.5); y += h; } g.fillStyle = "#0005"; g.fillRect(x, 0, 1.3, A); } const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 16; return t; }

export class Boliche extends Bloco {
    static id = "boliche"; static nome = "Boliche"; static icone = "🎳"; static descricao = "Uma pista completa, com dez rodadas, strike e spare."; static cor = 0x3b2f7a; static area = { x0: -1.45, x1: 1.45, z0: -11.5, z1: 3.1 }; static limite = 3;

    static mini() { const g = new Group(), P = Boliche.prototype, b = P.fazerBola.call(null, 0x4a2aa8), l = new LatheGeometry(PINO.map(p => new Vector2(...p)), 28), uv = l.attributes.uv, n = l.attributes.position; for (let i = 0; i < n.count; i++) uv.setY(i, n.getY(i) / .38); const m = new MeshPhysicalMaterial({ map: P.pintarPino.call(null), roughness: .3, clearcoat: .8 }); for (const [x, z] of [[-.07, -.05], [.09, -.07]]) { const o = new Mesh(l, m); o.castShadow = true; o.position.set(x, 0, z); g.add(o); } b.position.set(.03, .109, .12); b.rotation.set(.7, .3, 0); g.add(b); return g; }
    constructor(jogo) { super(jogo); this.bolas = []; this.empe = TODOS; this.dentro = false; this.sim = null; this.resto = 0; this.bolaX = 0; this.espera = 0; this.desce = 1; this.gesto = null; this.namao = null; this.recorde = 0; this.vistos = LUGAR.map(() => true); this.olha = { p: new Vector3(), alvo: new Vector3(), k: 4 }; }
    get ocupado() { return this.dentro; }
    get fim() { return quadros(this.bolas).atual === 10; }
    guardar() { return { recorde: this.recorde }; }
    ler(d) { this.recorde = clamp(+d.recorde | 0, 0, 300); this.pintarPlacar(); }

    /* ---------------- aparência ---------------- */
    async montar() {
        const R = this.raiz, poe = (g, m, x, y, z, som = true) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = som; o.receiveShadow = true; R.add(o); return o; }, caixa = (m, x, y, z, a, b, c, r = .012, som = true) => poe(r ? new RoundedBoxGeometry(a, b, c, 2, r) : new BoxGeometry(a, b, c), m, x, y, z, som);
        const tp = tabuas([31, 58, 50]); tp.repeat.set(1, 1); const pista = new MeshPhysicalMaterial({ map: tp, envMapIntensity: .6, roughness: .4, clearcoat: .6, clearcoatRoughness: .12 }), ta = tabuas([24, 50, 34], 30), chegada = new MeshPhysicalMaterial({ map: ta, envMapIntensity: .6, roughness: .5, clearcoat: .3, clearcoatRoughness: .2 }), escura = new MeshStandardMaterial({ map: tabuas([22, 38, 20], 6), roughness: .55 }), calha = new MeshStandardMaterial({ color: 0x2b2e33, metalness: .55, roughness: .4, side: DoubleSide }), metal = new MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: .3 }), preto = new MeshStandardMaterial({ color: 0x101216, roughness: .9 }), azul = new MeshStandardMaterial({ color: 0x24305e, roughness: .5 });
        const T = P.topo, fim = P.fundo, comp = -fim; /* base, pista, calhas e chegada */
        caixa(preto, 0, .025, fim / 2, 1.9, .05, comp, 0); const pl = poe(new PlaneGeometry(1.05, comp).rotateX(-Math.PI / 2), pista, 0, T, fim / 2, false); caixa(preto, 0, T / 2 + .02, fim / 2, 1.05, T - .045, comp - .01, 0, false);
        for (const s of [-1, 1]) { const m = new CylinderGeometry(.1, .1, comp, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2); const q = poe(m, calha, s * .628, T, fim / 2, false); q.rotation.z = 0; m.computeBoundingBox(); if (m.boundingBox.max.y > .05) m.rotateZ(Math.PI); caixa(escura, s * .84, .13, fim / 2 - .02, .22, .26, comp - .04, .02); caixa(metal, s * .84, .265, fim / 2 - .02, .05, .014, comp - .1, .004); }
        caixa(escura, 0, .05, 1.53, 2.9, .1, 3.06, .015); const ch = poe(new PlaneGeometry(2.84, 3.02).rotateX(-Math.PI / 2), chegada, 0, T, 1.53, false); caixa(escura, 0, T / 2, 1.53, 2.88, T - .004, 3.04, .01, false); caixa(new MeshStandardMaterial({ color: 0x15171b, roughness: .4 }), 0, T + .001, 0, 1.05, .006, .035, 0, false);
        /* setas e pontos da pista */
        const mar = new MeshStandardMaterial({ color: 0x4a2412, roughness: .5 }), tri = new CylinderGeometry(.03, .03, .002, 3); for (let i = -3; i <= 3; i++) { const o = poe(tri, mar, i * .13, T + .002, -3.6 + Math.abs(i) * .22, false); o.rotation.y = Math.PI; o.scale.set(.75, 1, 1.9); } for (let i = -3; i <= 3; i++) poe(new CylinderGeometry(.011, .011, .002, 12), mar, i * .13, T + .002, .9, false);
        /* casa dos pinos: laterais, fundo, painel com o nome e luz */
        for (const s of [-1, 1]) caixa(azul, s * .86, .92, fim + .8, .2, 1.62, 2.1, .02); caixa(preto, 0, .8, fim - .2, 1.75, 1.6, .1, .01); caixa(azul, 0, 1.78, fim + .72, 1.92, .12, 2.3, .02); const nome = this.painelNome(); const fr = caixa(azul, 0, 1.42, fim + 1.86, 1.92, .74, .1, .03); poe(new PlaneGeometry(1.8, .62), new MeshStandardMaterial({ map: nome, roughness: .45, emissive: 0xffffff, emissiveMap: nome, emissiveIntensity: .35 }), 0, 1.42, fim + 1.915, false);
        const lamp = new PointLight(0xffe0b0, 5, 3.2, 1.6); lamp.position.set(0, 1.02, fim + 1.55); R.add(lamp); const tubo = poe(new BoxGeometry(1.4, .03, .06), new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b8, emissiveIntensity: 2.5 }), 0, 1.03, fim + 1.72, false);
        /* placar em cima da casa */
        for (const s of [-1, 1]) poe(new CylinderGeometry(.03, .03, .5, 12), metal, s * .7, 2.05, fim + 1.7); caixa(preto, 0, 2.62, fim + 1.7, 2.5, .86, .08, .03); const c = this.tela = document.createElement("canvas"); c.width = 1536; c.height = 512; this.telaT = new CanvasTexture(c); this.telaT.colorSpace = SRGBColorSpace; this.telaT.anisotropy = 8; poe(new PlaneGeometry(2.4, .8), new MeshStandardMaterial({ map: this.telaT, emissive: 0xffffff, emissiveMap: this.telaT, emissiveIntensity: .75, roughness: .3 }), 0, 2.62, fim + 1.745, false);
        /* volta das bolas */
        caixa(escura, 1.14, .42, 1.45, .42, .6, 1.1, .04); caixa(metal, 1.14, .735, 1.45, .36, .03, 1.02, .012); for (const [i, cor] of [0x8a1420, 0x0e4a7a, 0x1c6a3a].entries()) { const b = this.fazerBola(cor); b.position.set(1.14, .85, 1.12 + i * .3); b.rotation.set(i, i * 2, .5); R.add(b); }
        /* pinos */
        const perfil = PINO.map(p => new Vector2(...p)), gp = new LatheGeometry(perfil, 28), n = gp.attributes.position, cor = new Float32Array(n.count * 3); this.pinoMat = new MeshPhysicalMaterial({ map: this.pintarPino(), roughness: .3, clearcoat: .8, clearcoatRoughness: .15 }); { const uv = gp.attributes.uv; for (let i = 0; i < n.count; i++) uv.setY(i, n.getY(i) / .38); }
        this.pinos = LUGAR.map(l => { const o = new Mesh(gp, this.pinoMat); o.castShadow = o.receiveShadow = true; o.position.set(l[0], T, l[2]); R.add(o); return o; }); this.bola = this.fazerBola(0x4a2aa8); this.bola.position.y = FORA; R.add(this.bola); this.seta = new Group(); const ms = new MeshStandardMaterial({ color: 0x4ac0ff, emissive: 0x2a90e0, emissiveIntensity: .8, transparent: true, opacity: .85 }); for (let i = 0; i < 4; i++) { const o = new Mesh(new CylinderGeometry(.05, .05, .003, 3), ms); o.rotation.y = Math.PI; o.scale.set(.9, 1, 1.4); o.position.z = -i * .32; this.seta.add(o); } this.seta.visible = false; R.add(this.seta);
        this.obstaculos = [[-.95, .95, fim - .3, -.02], [.93, 1.35, .9, 2]]; this.pisos = [[-1.45, 1.45, -.02, 3.08, T]]; this.pintarPlacar();
    }
    painelNome() { const c = document.createElement("canvas"); c.width = 1024; c.height = 352; const g = c.getContext("2d"), k = g.createLinearGradient(0, 0, 0, 352); k.addColorStop(0, "#1a2350"); k.addColorStop(1, "#0c1230"); g.fillStyle = k; g.fillRect(0, 0, 1024, 352); g.strokeStyle = "#e0a63c"; g.lineWidth = 8; g.strokeRect(14, 14, 996, 324); g.fillStyle = "#fff2d8"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 168px system-ui,sans-serif"; g.fillText("BOLICHE", 512, 184, 900); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
    pintarPino() { const c = document.createElement("canvas"); c.width = 16; c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#f4f0e6"; g.fillRect(0, 0, 16, 512); g.fillStyle = "#b5121e"; for (const y of [.225, .262]) g.fillRect(0, 512 * (1 - y / .38 - .02), 16, 11); g.fillStyle = "#d8d0bc"; g.fillRect(0, 500, 16, 12); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; }
    fazerBola(cor) { const g = new Group(), b = new Mesh(new SphereGeometry(RB, 40, 28), new MeshPhysicalMaterial({ color: cor, roughness: .22, clearcoat: 1, clearcoatRoughness: .05 })); b.castShadow = b.receiveShadow = true; g.add(b); const f = new MeshStandardMaterial({ color: 0x050507, roughness: 1 }); for (const [x, z] of [[-.02, -.012], [.02, -.012], [0, .034]]) { const o = new Mesh(new CylinderGeometry(.0125, .0125, .01, 14), f); v.set(x, Math.sqrt(RB * RB - x * x - z * z), z); o.position.copy(v).multiplyScalar(.965); o.quaternion.setFromUnitVectors(w.set(0, 1, 0), v.normalize()); g.add(o); } return g; }
    pintarPlacar() {
        const g = this.tela.getContext("2d"), q = quadros(this.bolas); g.fillStyle = "#0a1020"; g.fillRect(0, 0, 1536, 512); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffc860"; g.font = "bold 74px system-ui,sans-serif"; g.fillText(this.dentro ? this.fim ? "FIM: " + q.total + " PONTOS" : "RODADA " + (q.atual + 1) + "  ·  " + q.total + " PONTOS" : this.recorde ? "RECORDE: " + this.recorde : "PISTA LIVRE", 768, 78, 1480);
        q.q.forEach((x, i) => { const L = 148, X = 28 + i * L; g.fillStyle = i === q.atual && this.dentro ? "#28407a" : "#141c34"; g.fillRect(X + 3, 160, L - 6, 312); g.fillStyle = "#8fa4d8"; g.font = "bold 44px system-ui,sans-serif"; g.fillText(i + 1, X + L / 2, 194); g.fillStyle = "#fff"; g.font = "bold 62px system-ui,sans-serif"; g.fillText(x.m.join(" "), X + L / 2, 294, L - 14); g.fillStyle = "#ffe0a0"; g.font = "bold 70px system-ui,sans-serif"; g.fillText(x.t === null ? "" : x.t, X + L / 2, 408, L - 14); }); this.telaT.needsUpdate = true;
        if (this.dentro) this.jogo.placar({ titulo: this.fim ? "Fim: " + q.total + " pontos" : "Rodada " + (q.atual + 1) + " · " + q.total + " pontos", celas: q.q.map((x, i) => ({ m: x.m.join(" "), t: x.t, agora: i === q.atual })) });
    }

    /* ---------------- partida ---------------- */
    acoes(p) { return Math.abs(p.x) < 2.6 && p.z > -1.2 && p.z < 4.6 ? [{ texto: "Jogar boliche", faz: () => this.jogar() }] : []; }
    acoesPartida() { return this.fim && this.espera <= 0 ? [{ texto: "Jogar de novo", faz: () => this.dedoFim() }] : []; }
    jogar() { const J = this.jogo; if (J.partida || J.mao) return; J.partida = this; this.dentro = true; this.bolas = []; this.arrumar(TODOS, true); J.jogador.preso = !J.emVR; J.jogador.ir(this.paraMundo(v.set(J.emVR ? .1 : -.24, P.topo, J.emVR ? .95 : 1.25)), this.rumo); if (!J.emVR) { J.controles.dono = this.dedo(); J.jogador.olha = this.olha; J.jogador.pose = dt => this.poseJogar(dt); this.camera(0, true); } this.pintarPlacar(); this.dizer(); }
    dizer() { const J = this.jogo; J.aviso(J.emVR ? "Pegue a bola, jogue a mão para a frente e solte." : J.controles.toque ? "Arraste para os lados para mirar. Deslize para cima para lançar." : "Setas ou mouse para mirar. Espaço, ou deslize o mouse para cima, para lançar."); }
    sair() { if (!this.dentro) return; const J = this.jogo; this.dentro = false; this.sim = this.gesto = this.namao = null; J.som.rolar(0); J.partida = null; J.jogador.preso = false; J.jogador.olha = null; J.jogador.pose = null; J.jogador.passo = 0; J.controles.dono = null; J.placar(null); this.bolas = []; this.arrumar(TODOS, true); this.pintarPlacar(); }
    /* põe de pé os pinos da máscara; ja = na hora, senão os caídos somem e os novos descem */
    arrumar(m, ja) { this.empe = m; this.vistos = LUGAR.map((_, n) => !!(m >> n & 1)); this.espera = ja ? 0 : 1.1; this.desce = ja ? .999 : 0; this.sim = null; this.bolaX = 0; }
    get pronto() { return this.dentro && !this.fim && !this.sim && !this.gesto && this.espera <= 0 && this.desce >= 1; }
    lancar(l) { if (!this.pronto) return; this.sim = novaJogada(limpo(l), this.empe); this.resto = 0; this.seta.visible = false; this.namao = null; }
    acabouJogada(m) {
        const antes = quadros(this.bolas), n = quantos(this.empe & ~m); this.bolas.push(n); const q = quadros(this.bolas), f = q.q[antes.atual].m.slice(-1)[0], J = this.jogo; if (f === "X" || f === "/") J.som.festa();
        this.arrumar(q.atual === 10 ? 0 : q.atual === antes.atual && !q.cheio ? m : TODOS); this.pintarPlacar(); let t = f === "X" ? "STRIKE! Todos os pinos!" : f === "/" ? "SPARE! Derrubou o que faltava." : n ? n + (n > 1 ? " pinos." : " pino.") : "Nenhum pino.";
        if (q.atual === 10) { const r = q.total > this.recorde; if (r) { this.recorde = q.total; J.salvar(); } t = "Fim! Você fez " + q.total + " pontos." + (r ? " É o seu recorde!" : "") + (J.emVR ? "" : " Toque para jogar de novo."); } J.aviso(t);
    }

    /* ---------------- celular e PC ---------------- */
    dedo() {
        let pts = [], x0 = 0; return {
            baixo: e => { pts = [[e.timeStamp, e.clientX, e.clientY]]; x0 = this.bolaX; }, move: e => { if (!pts.length) return; pts.push([e.timeStamp, e.clientX, e.clientY]); if (!this.pronto) return; const dx = e.clientX - pts[0][1], sobe = pts[0][2] - e.clientY; if (sobe < 26) this.bolaX = clamp(x0 + dx / Math.min(innerWidth, 700) * 1.3, -.42, .42); },
            cima: e => { if (this.fim && this.espera <= 0) { this.bolas = []; this.arrumar(TODOS, false); this.espera = .1; this.pintarPlacar(); return; } if (!this.pronto || !pts.length) return; pts.push([e.timeStamp, e.clientX, e.clientY]); const l = this.deslize(pts, innerHeight); if (l) this.balancar(l); else if (Math.hypot(e.clientX - pts[0][1], e.clientY - pts[0][2]) < 10) this.dizer(); pts = []; },
            tecla: (k, rep) => { if (k === "ArrowLeft" || k === "ArrowRight" || k === "KeyA" || k === "KeyD") { if (this.pronto) this.bolaX = clamp(this.bolaX + (k === "ArrowLeft" || k === "KeyA" ? -.03 : .03), -.42, .42); return true; } if (k === "Space") { if (!rep) { if (this.fim) this.dedoFim(); else if (this.pronto) this.balancar({ x: this.bolaX, g: 0, v: 7.2, e: 0 }); } return true; } return false; }
        };
    }
    dedoFim() { this.bolas = []; this.arrumar(TODOS, false); this.espera = .1; this.pintarPlacar(); }
    /* pts = [ms, x, y]; devolve o lançamento, ou null se não foi um deslize para cima */
    deslize(pts, alt) {
        const solto = pts[pts.length - 1][0]; pts = pts.filter((p, i) => !i || p[1] !== pts[i - 1][1] || p[2] !== pts[i - 1][2]); const f = pts[pts.length - 1]; if (pts.length < 2 || solto - f[0] > 400) return null; const i = pts[Math.max(0, Math.min(pts.length - 4, pts.findIndex(p => f[0] - p[0] < 160)))], vel = (i[2] - f[2]) / alt / Math.max(.016, (f[0] - i[0]) / 1000); let k = pts.length - 1; while (k > 0 && pts[k - 1][2] >= pts[k][2]) k--; const total = (pts[k][2] - f[2]) / alt; if (total < .05 || total < .2 && vel < .35) return null;
        const s = pts.slice(k), a = s[0], m = s[s.length >> 1], ang = (p, q) => Math.atan2(q[1] - p[1], Math.max(1, p[2] - q[2])), curva = s.length > 4 ? ang(m, f) - ang(a, m) : 0; return { x: this.bolaX, g: clamp(ang(a, f) * .12, -.09, .09), v: clamp(3.6 + vel * 1.9, 4.5, 9.5), e: Math.abs(curva) < .12 ? 0 : clamp(curva * 1.1, -1, 1) };
    }
    /* o personagem balança o braço e solta a bola */
    balancar(l) { this.gesto = { l, t: 0, foi: false }; }
    poseJogar(dt) {
        const j = this.jogo.jogador, G = this.gesto; let braco = [.16, -.86, .42], ante = [-.12, .28, 1], x = -.24 + this.bolaX, z = 1.25; if (G) { G.t += dt; const t = G.t, a = t < .42 ? -1.05 * Math.sin(t / .42 * Math.PI / 2) : t < .72 ? -1.05 + 2.35 * ((t - .42) / .3) ** 1.4 : 1.3 - Math.min(1, (t - .72) / .8) * .9; braco = [.1, -Math.cos(a), Math.sin(a)]; ante = [.03, -Math.cos(a + .12), Math.sin(a + .12)]; z = 1.25 - .8 * MathUtils.smoothstep(t, .1, .68); j.passo = t > .08 && t < .66 ? 1.3 : 0; if (t >= .64 && !G.foi) { G.foi = true; const l = G.l; this.gestoFica = G; this.gesto = null; this.lancar(l); this.gesto = null; } }
        const F = this.gestoFica; if (F && !G) { F.t += dt; const t = F.t, a = t < .72 ? 1.0 : 1.3 - Math.min(1, (t - .72) / .9) * .7; if (this.sim || F.t < 1.6) { braco = [.1, -Math.cos(a), Math.sin(a)]; ante = [.03, -Math.cos(a + .1), Math.sin(a + .1)]; z = .45; } else this.gestoFica = null; }
        this.xj = MathUtils.lerp(this.xj === undefined ? x : this.xj, x, 1 - Math.exp(-dt * 10)); this.zj = MathUtils.lerp(this.zj === undefined ? z : this.zj, z, G ? 1 : 1 - Math.exp(-dt * 4)); j.pos.copy(this.paraMundo(v.set(this.xj, P.topo, this.zj), v)); j.corpo.position.copy(j.pos); j.corpo.rotation.y = this.rumo + Math.PI; j.corpo.updateMatrixWorld(true); j.apontar("d", 0, j.frente(...braco)); j.apontar("d", 1, j.frente(...ante)); if (!G && this.pronto) { j.apontar("e", 0, j.frente(-.2, -.85, .45)); j.apontar("e", 1, j.frente(.42, .22, 1)); }
        if (this.dentro && !this.sim && (this.pronto || G)) { this.paraLocal(j.maoDireita(w), w); this.bola.position.copy(w); this.bola.position.y += G ? -.06 : .09; this.bola.position.z -= G ? 0 : .02; }
    }
    /* câmera: atrás da pessoa; quando a bola rola, vai atrás dela até os pinos */
    camera(dt, ja) { const ret = this.jogo.camera.aspect < 1, z = this.sim ? this.sim.bola.p[2] : this.espera > 0 && !this.fim ? P.fundo : null, k = z === null ? 0 : clamp((-.9 - z) / 4, 0, 1), base = [.62, 1.98, ret ? 4.3 : 3.7], perto = [.1, 1.5, Math.max((z || 0) + 2.8, P.pino + 2.5)]; this.paraMundo(this.olha.p.set(...base.map((b, i) => b + (perto[i] - b) * k)), this.olha.p); this.paraMundo(this.olha.alvo.set(0, ret ? .75 - .35 * k : .8 - .45 * k, -4.5 - 5.2 * k), this.olha.alvo); this.olha.k = this.sim ? 6 : 3.5; if (ja) { this.jogo.jogador.vista.copy(this.olha.alvo); } }

    /* ---------------- VR ---------------- */
    pegar(h) { if (!this.pronto || !this.jogo.emVR) return null; this.paraMundo(v.copy(this.bola.position), v); if (h.pinca.distanceTo(v) > .3) return null; this.namao = h; this.jogo.som.pegar(); return { mexer: () => { this.paraLocal(h.pinca, this.bola.position); this.bola.position.y -= .05; }, soltar: () => this.daMao(h), perdeu: () => { this.namao = null; } }; }
    /* a velocidade da mão dá a força e a direção */
    daMao(h) { this.namao = null; const s = this.direcaoLocal(h.vel, new Vector3()), f = -s.z; if (f < .7) { this.jogo.aviso("Mais força: jogue a mão para a frente e solte."); return; } this.lancar({ x: clamp(this.bola.position.x, -.42, .42), g: clamp(Math.atan2(s.x, f) * .45, -.09, .09), v: clamp(3.8 + f * 1.45, 4.5, 9.5), e: 0 }); }

    /* ---------------- a cada quadro ---------------- */
    animar(dt, t) {
        const J = this.jogo; if (this.dentro && !J.emVR) this.camera(dt); if (this.dentro && J.emVR && this.paraLocal(J.jogador.pos, v) && (Math.abs(v.x) > 3.2 || v.z > 5 || v.z < -3)) return this.sair();
        if (this.sim) {
            const S = this.sim; this.resto = Math.min(.1, this.resto + dt); while (this.resto >= H && !S.acabou) { passo(S); this.resto -= H; } S.sons.slice(0, 3).forEach(([k, f]) => J.som.estalo(k === "pino" ? f : .4)); S.sons.length = 0; J.som.rolar(S.bola.fim ? 0 : Math.hypot(S.bola.v[0], S.bola.v[2]));
            for (const o of S.pinos) { const m = this.pinos[o.n]; m.visible = !o.fora; if (!o.fora) { m.position.fromArray(sub(o.p, qRot(o.q, [0, CM, 0]))); m.quaternion.fromArray(o.q); } } this.bola.visible = !S.bola.fim; this.bola.position.fromArray(S.bola.p); this.bola.quaternion.fromArray(S.bola.giro); if (S.acabou) { J.som.rolar(0); this.sim = null; this.acabouJogada(sobrou(S)); } return;
        }
        if (this.espera > 0) this.espera -= dt; else if (this.desce < 1) { const antes = this.desce; this.desce = Math.min(1, this.desce + dt / .7); LUGAR.forEach((l, n) => { const m = this.pinos[n], ja = m.dePe && this.vistos[n]; m.visible = this.vistos[n]; m.quaternion.identity(); m.position.set(l[0], P.topo + (ja ? 0 : (1 - this.desce) ** 2 * .95), l[2]); }); if (this.desce >= 1) this.pinos.forEach((m, n) => { m.dePe = this.vistos[n]; }); }
        const p = this.pronto; this.bola.visible = p || !!this.gesto; if (p && J.emVR && !this.namao) { this.bola.position.set(.32, 1.08 + Math.sin(t * 2.5) * .015, .55); this.bola.rotation.set(.3, t * .4, 0); } this.seta.visible = p && !J.emVR; this.seta.position.set(this.bolaX, P.topo + .004, -.35);
    }
}
