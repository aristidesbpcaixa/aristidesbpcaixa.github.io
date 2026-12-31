/* =====================================================================
   modelagem_3d — Cel.js
   A "casa" do modo JOGAR fora dos óculos: no celular (ou PC) a pessoa anda pelo espaço em primeira pessoa; na câmera de RA (Ra.js) ela anda de verdade.
   Tem as mesmas portas que Vr.js, que é a casa dos óculos, e Jogar.js, Vida.js, Luta.js e Caixa.js não precisam saber qual das duas é:
     cena, fixo (o chão), apoio, maos, espaco, caixa, andar.P.rumo, real, altura, fixado, oculos · vista() · agora(h) · ponta(h) · meu() · onde(x, z) · desloca() · levantar(m) · leva(x, z) · virar(g) · chamar(d) · trazer() · vibra()
   O personagem fica no zero da cena; quem muda de lugar é o apoio, com a câmera. Numa partida, quem manda na câmera é o jogo (J.jogador.olha).
   ===================================================================== */
import { Group, Quaternion, Vector3 } from "three"; import { Espaco } from "modelagem/Espaco"; import { Caixa } from "modelagem/Caixa"; import { ajustes } from "modelagem/Ajustes";
const gid = i => document.getElementById(i), v = new Vector3(), w = new Vector3(), q = new Quaternion(), OLHOS = 1.6, { sin, cos, max, min, hypot, exp } = Math;
export class Cel {
    constructor(palco, ra, vr, aviso) { Object.assign(this, { palco, ra, aviso, oculos: false, semPedestal: true, real: false, altura: 0, fixado: false, naMesa: false, maos: [], rumo: 0, sobe: 0, andar: { P: { rumo: 0, vista: new Vector3() } }, passo: [0, 0], teclas: new Set() }); this.dedo = { on: true, lado: "right", r: null }; this.fixo = new Group(); this.espaco = new Espaco(this, aviso); this.espaco.c = vr.espaco.c; this.espaco.montar(this.fixo); this.caixa = new Caixa(this, aviso, "jogo-faixa"); this.sala = new Group(); this.meuApoio = new Group(); this.sala.add(this.meuApoio); this.ligar(); }
    get ativa() { return this.palco.cel === this; }
    get cena() { return this.real ? this.ra.cena : this.sala; }
    get apoio() { return this.real ? this.ra.apoio : this.meuApoio; }
    entrar() {
        const P = this.palco, c = P.camera; this.real = !!P.ra; P.cel = this; P.toma = (t, e) => this.toque(t, e); P.ferramenta = null; this.altura = 0; this.naMesa = false; this.passo = [0, 0]; if (this.real) { const R = this.ra; this.apoio.position.y += R.altura; R.altura = 0; R.fixado = false; R.marca(); this.fixo.position.set(0, 0, 0); } else { P.cena.add(this.sala); this.apoio.position.set(0, 0, Math.min(2.9, this.espaco.raio)); this.apoio.add(c); this.fixo.position.set(0, 0, .75); this.rumo = this.sobe = 0; P.giroQuer = Math.round(P.giroQuer / (Math.PI * 2)) * Math.PI * 2; c.clearViewOffset(); c.position.set(0, OLHOS, 0); } this.cena.add(this.fixo); this.apoio.updateMatrixWorld(true); this.espaco.ver(); this.vista();
    }
    sair() { const P = this.palco, c = P.camera; P.cel = null; P.toma = null; this.fixo.removeFromParent(); this.altura = 0; if (this.real) { this.ra.altura = 0; this.ra.sombra.position.y = .002; return; } this.sala.removeFromParent(); c.removeFromParent(); c.rotation.set(0, 0, 0); c.fov = 30; P.medir(); }
    /* some com o que é daqui na hora do retrato */
    some(sim) { if (sim) this.vis = this.sala.visible; this.sala.visible = sim ? false : this.vis; if (this.real) this.ra.some(sim); }

    /* ---------------- lugares ---------------- */
    vista() { const A = this.andar.P, c = this.palco.camera; if (this.real) { c.getWorldPosition(A.vista); c.getWorldDirection(w); if (hypot(w.x, w.z) > .05) A.rumo = Math.atan2(-w.x, -w.z); } else { A.vista.copy(this.apoio.position); A.vista.y += OLHOS; A.rumo = this.rumo; } return A.vista; }
    meu() { return [-this.apoio.position.x, -this.apoio.position.z]; }
    onde(x, z) { const a = this.apoio.position; this.desloca(-x - a.x, 0, -z - a.z); }
    desloca(x, y, z) { for (const o of [this.apoio, this.fixo]) { o.position.x += x; o.position.z += z; } const d = -this.altura - this.fixo.position.y; this.fixo.position.y += d; this.apoio.position.y += d; if (this.real) this.ra.sombra.position.y = .002 - this.altura; this.apoio.updateMatrixWorld(true); }
    levantar(m) { this.altura = m < .02 ? 0 : min(2.4, m); this.onde(...this.meu()); }
    leva(x, z) { this.apoio.position.x += x; this.apoio.position.z += z; this.apoio.updateMatrixWorld(true); }
    virar(g) { this.rumo += g; this.andar.P.rumo = this.rumo; }
    preso() { return false; }
    /* põe ele a d metros, na frente da pessoa */
    chamar(d) { const c = this.vista(), r = this.andar.P.rumo, a = this.apoio.position, p = this.espaco.dentro({ x: c.x - sin(r) * d, z: c.z - cos(r) * d }), g = r - this.palco.giroQuer; this.onde(p.x - a.x, p.z - a.z); this.palco.giroQuer += Math.atan2(sin(g), cos(g)); }
    trazer() { } marca() { } vibra() { if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) { /* sem vibrar */ } }
    coice(k) { this.sobe = min(1.3, this.sobe + k); }
    agora(h) { return h && h.r || this.meio(); }
    ponta(h) { return this.agora(h).o.clone(); }
    /* o centro da tela */
    meio() { const c = this.palco.camera; c.getWorldQuaternion(q); return { o: c.getWorldPosition(new Vector3()), d: new Vector3(0, 0, -1).applyQuaternion(q) }; }

    /* ---------------- dedo, alavanca e teclas ---------------- */
    toque(t, e) {
        if (t === "baixo") { if (this.g) return; const J = this.caixa.J; this.g = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), dono: J.partida && J.controles.dono }; if (this.g.dono) this.g.dono.baixo(e); return; } const g = this.g; if (!g || g.id !== e.pointerId) return; if (t === "move") { if (g.dono) return g.dono.move(e); if (this.real || this.jogo.luta.apagado) return; const k = 3.4 / min(innerWidth, innerHeight); const s = ajustes.sens / 100 * k; /* o mesmo lado do kit; Ajustes.js inverte */ this.rumo -= (e.clientX - g.x) * s * (ajustes.invX ? -1 : 1); this.sobe = max(-1.3, min(1.3, this.sobe - (e.clientY - g.y) * s * .8 * (ajustes.invY ? -1 : 1))); g.x = e.clientX; g.y = e.clientY; return; }
        this.g = null; if (g.dono) return g.dono.cima(e); if (e.type === "pointerup" && performance.now() - g.t < 400 && hypot(e.clientX - g.x0, e.clientY - g.y0) < 12) { this.dedo.r = this.palco.raioMundo(e.clientX, e.clientY); this.jogo.toque(this.dedo); this.dedo.r = null; }
    }
    ligar() {
        const al = gid("jogo-alavanca"), pino = al.firstElementChild; let id = null; const mexe = e => { const r = al.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .75), y = (e.clientY - r.top - R) / (R * .75); const n = max(1, hypot(x, y)); x /= n; y /= n; this.passo = [x, y]; pino.style.transform = `translate(${x * R * .5}px,${y * R * .5}px)`; }, larga = () => { id = null; this.passo = [0, 0]; pino.style.transform = ""; };
        al.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; try { al.setPointerCapture(id); } catch (x) { /* sem captura */ } mexe(e); }); al.addEventListener("pointermove", e => { if (e.pointerId === id) mexe(e); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) al.addEventListener(n, e => { if (e.pointerId === id) larga(); });
        addEventListener("keydown", e => { if (!this.ativa || this.palco.ra || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const d = this.caixa.J.partida && this.caixa.J.controles.dono; if (d && d.tecla(e.code, e.repeat)) { e.preventDefault(); return; } this.teclas.add(e.code); }); addEventListener("keyup", e => this.teclas.delete(e.code)); addEventListener("blur", () => { this.teclas.clear(); larga(); });
        /* a barra de força da sinuca: puxar para baixo e soltar */
        const b = gid("jogo-forca"); let f = null, y0 = 0, k = 0; const por = x => { k = x; b.style.setProperty("--k", x * 100 + "%"); if (this.dono) this.dono.muda(x); }; b.addEventListener("pointerdown", e => { e.preventDefault(); if (f !== null) return; f = e.pointerId; y0 = e.clientY; try { b.setPointerCapture(f); } catch (x) { /* sem captura */ } por(0); }); b.addEventListener("pointermove", e => { if (e.pointerId === f) por(max(0, min(1, (e.clientY - y0) / (b.clientHeight * .82)))); }); for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, e => { if (e.pointerId !== f) return; f = null; const x = k, d = this.dono; por(0); if (d && n === "pointerup" && x > .04) d.solta(x); });
    }
    forca(d) { this.dono = d; gid("jogo-forca").hidden = !d; }
    /* não atravessa o personagem, o baú nem os jogos, e não passa da linha */
    barrado(x, z) { const e = this.palco.lugar.scale.x; if (!this.altura && !this.jogo.naMao && hypot(x, z) < .42 * e) return true; const F = this.fixo.position, B = this.jogo.bau.raiz; if (B && B.parent && hypot(x - F.x - B.position.x, z - F.z - B.position.z) < .55) return true; for (const b of this.caixa.l) { b.paraLocal(v.set(x, F.y, z), v); for (const o of b.obstaculos) if (v.x > o[0] - .2 && v.x < o[1] + .2 && v.z > o[2] - .2 && v.z < o[3] + .2) return true; } return false; }
    caminhar(dt) {
        const T = this.teclas, k = (a, b) => (T.has(a) || T.has(b) ? 1 : 0); let x = this.passo[0] + k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"), z = this.passo[1] + k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp"); const n = hypot(x, z); if (n < .12 || this.jogo.luta.apagado) return; if (n > 1) { x /= n; z /= n; } const r = this.rumo, a = this.apoio.position, m = dt * 1.9, dx = (x * cos(r) + z * sin(r)) * m, dz = (-x * sin(r) + z * cos(r)) * m, preso = this.barrado(a.x, a.z); for (const [i, j] of [[dx, dz], [dx, 0], [0, dz]]) { const p = this.espaco.dentro({ x: a.x + i, z: a.z + j }); if (!preso && this.barrado(p.x, p.z)) continue; a.x = p.x; a.z = p.z; break; } this.apoio.updateMatrixWorld(true);
    }
    quadro(dt) {
        const P = this.palco, c = P.camera, J = this.caixa.J, O = J.partida && J.jogador.olha; if (!this.real) {
            if (!O) this.caminhar(dt); const ret = innerWidth < innerHeight, fov = O ? 60 : ret ? 72 : 60; c.aspect = innerWidth / innerHeight; c.fov = fov; c.updateProjectionMatrix(); this.vista(); if (O) { const k = this.vendo ? 1 - exp(-dt * O.k) : 1; v.copy(O.p).sub(this.apoio.position); c.position.lerp(v, k); this.mira = (this.mira || new Vector3()).lerp(O.alvo, this.vendo ? k : 1); this.vendo = true; c.updateMatrixWorld(true); c.lookAt(this.mira); } else { this.vendo = false; c.position.set(0, OLHOS, 0); c.rotation.set(this.sobe, this.rumo, 0, "YXZ"); } c.updateMatrixWorld(true);
        } else this.vista(); this.caixa.animar(dt); if (J.jogador.pose) J.jogador.pose(dt); this.jogo.animar(dt);
    }
}
