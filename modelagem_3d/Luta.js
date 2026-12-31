/* =====================================================================
   modelagem_3d — Luta.js
   A vida do personagem e a da pessoa no modo JOGAR: 100 cada. Ninguém morre: quem chega a zero desmaia por 8 segundos e volta inteiro.
     const l = new Luta(jogo); l.comecar() · l.bater(dano, "tapa" | "tiro" | "queda", cabeca) nele · l.machucar(dano) na pessoa · l.duelo = lutando porque a pessoa pediu · l.animar(dt)
   Apanhou = fica bravo uns segundos e revida: anda até a pessoa e bate. Tapa nos óculos é a mão de verdade, rápida, encostando nele. Durante uma partida ninguém bate em ninguém.
   Sem sangue e sem piscar: só um tom vermelho que some devagar. Vendo a sala de verdade a tela não escurece toda, para a pessoa não tropeçar.
   ===================================================================== */
import { BackSide, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three"; import { Placa } from "modelagem/Placa";
const v = new Vector3(), w = new Vector3(), FORA = 8, { max, min, hypot } = Math, um = l => l[Math.floor(Math.random() * l.length)];
const DIZ = { ai: ["Ai!", "Ei! Isso doeu!", "Para com isso!", "Ah, é assim?"], volta: ["Ufa… voltei. Que tontura!", "Onde eu estou? Ah, com você!", "Tá bom, essa você ganhou."], ganhei: ["Opa! Você está bem?", "Descansa um pouco. Eu espero."], paz: ["Tá bom, paz!", "Chega, somos amigos."] };
export class Luta {
    constructor(jogo) { this.jogo = jogo; this.ele = { v: 100, fora: 0, t: 9 }; this.eu = { v: 100, fora: 0, t: 9 }; this.brava = 0; this.duelo = false; this.cd = 0; this.golpe = 0; this.verm = 0; this.fala = 0; }
    comecar() {
        for (const x of [this.ele, this.eu]) Object.assign(x, { v: 100, fora: 0, t: 9 }); this.brava = this.golpe = this.verm = 0; this.duelo = false; if (!this.veu) { this.veu = new Mesh(new SphereGeometry(.3, 16, 12), new MeshBasicMaterial({ color: 0, side: BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); this.veu.renderOrder = 98; this.veu.frustumCulled = false; this.aviso = new Placa(.7, .2, 700); this.aviso.material.depthTest = false; this.aviso.renderOrder = 99; this.aviso.position.set(0, 0, -.28); this.aviso.scale.setScalar(.27); this.placa = new Placa(.5, .13, 400); this.pulso = new Placa(.17, .055, 340); } this.jogo.palco.camera.add(this.veu, this.aviso); this.jogo.casa.cena.add(this.placa, this.pulso); this.veu.visible = this.aviso.visible = this.placa.visible = this.pulso.visible = false;
    }
    parar() { for (const x of [this.veu, this.aviso, this.placa, this.pulso]) if (x) x.removeFromParent(); this.jogo.vida.travado = false; }
    get apagado() { return this.eu.fora > 0; }
    /* já no chão (o desmaio leva uns 3 segundos para cair) */
    get caido() { return this.ele.fora > 0 && this.ele.fora < FORA - 2.2; }
    get lutando() { return (this.duelo || this.brava > 0) && !this.apagado && this.ele.fora <= 0; }
    diz(k) { if (this.fala > 0) return; this.fala = 2.6; this.jogo.diz(um(DIZ[k])); }
    bater(dano, como, cabeca) {
        const J = this.jogo, e = this.ele, V = J.vida; if (e.fora > 0 || J.emPartida || this.apagado) return false; e.v = max(0, e.v - dano); e.t = 0; const s = J.som; if (s && como !== "tiro") { s.sopro(1500, .09, .32); s.nota(170, 70, .1, "sine", .2); } if (como !== "queda") this.brava = 12; if (e.v <= 0) { this.desmaiar(); return true; } if (!J.naMao) V.gesto("apanhar"); this.golpe = 0; this.cd = max(this.cd, .7); /* o pré-programado usa a fala dele */ if (V.comIa || !V.prog.apanhar.length) this.diz("ai"); else if (V.t - (V.ta ?? -9) > 3) { V.ta = V.t; V.solta(V.prog.apanhar.map(f => ({ ...f, g: "" }))); } J.mudou(); return true;
    }
    desmaiar() { const J = this.jogo, V = J.vida; J.soltar(); this.ele.fora = FORA; this.golpe = this.brava = 0; this.duelo = false; V.lugar("fica"); V.gesto("desmaiar"); V.travado = true; if (J.som) J.som.nota(300, 70, .5, "sine", .16); J.recado(J.nome + " desmaiou. Volta em " + FORA + " segundos."); J.mudou(); }
    machucar(dano) {
        const J = this.jogo, e = this.eu; if (e.fora > 0) return; e.v = max(0, e.v - dano); e.t = 0; this.verm = 1; if (J.som) { J.som.sopro(900, .1, .3); J.som.nota(120, 50, .14, "sine", .25); } if (J.casa.oculos) for (const h of J.casa.maos) if (h.on) J.casa.vibra(h, .8); if (e.v <= 0) { e.fora = FORA; this.brava = 0; this.duelo = false; J.soltar(); J.arma.solta(); J.vida.lugar("fica"); J.vida.fim1(); J.vida.posar(); this.fala = 0; this.diz("ganhei"); } J.mudou();
    }
    /* começar ou parar de lutar a pedido */
    lutar(sim) { this.duelo = sim; this.brava = 0; this.cd = 1.2; if (!sim) { this.jogo.vida.lugar("fica"); this.fala = 0; this.diz("paz"); } this.jogo.mudou(); }
    /* a mão de verdade, rápida, encostando nele */
    tapas(dt) {
        const J = this.jogo, C = J.casa, e = J.palco.lugar.scale.x; if (!C.oculos || J.emPartida) return; for (const h of C.maos) { if (!h.on) { h.tp = null; continue; } const p = C.ponta(h); if (h.mexe && h.j("middle-finger-phalanx-proximal")) p.lerp(h.j("middle-finger-phalanx-proximal").p, .6); const a = C.apoio.position, r = v.copy(p).sub(a).clone(); if (!h.tp) { h.tp = r; h.vt = 0; h.ct = 0; continue; } h.vt += (r.distanceTo(h.tp) / max(dt, .004) - h.vt) * min(1, dt * 30); h.tp = r; h.ct -= dt; if (h.ct > 0 || h.usa || h.vt < 1.5 || h.vt > 25) continue; if (hypot(p.x, p.z) < .27 * e && p.y > .1 * e && p.y < 1.85 * e) { h.ct = .6; if (this.bater(min(14, 3 + h.vt * 2.6), "tapa")) C.vibra(h, .9); } }
    }
    /* chega perto e bate */
    brigar(dt) {
        const J = this.jogo, V = J.vida, C = J.casa, e = max(.6, J.palco.lugar.scale.x); if (!this.lutando || J.naMao || J.emPartida || C.altura > 0) { this.golpe = 0; return; } this.cd -= dt; const p = C.vista(), d = hypot(p.x, p.z); if (this.golpe > 0) { if ((this.golpe -= dt) <= 0 && d < 1.45 * e) this.machucar(7 + Math.random() * 6); return; }
        if (d > 1.1 * e && !C.fixado) { const F = C.fixo.position, k = (d - .85 * e) / d; this.tv = (this.tv || 0) - dt; if (!V.alvoAnda || this.tv <= 0) { this.tv = .25; V.ir(p.x * k - F.x, p.z * k - F.z, 1.5); } return; }
        if (V.alvoAnda) { V.alvoAnda = null; V.posar(); } const P = J.palco, g = Math.atan2(p.x, p.z) - P.giro; P.giroQuer = P.giro + Math.atan2(Math.sin(g), Math.cos(g)); if (this.cd > 0 || V.um || d > 1.45 * e) return; const chute = Math.random() < .25; V.gesto(chute ? "chute" : "soco"); this.golpe = chute ? .55 : .42; this.cd = 1.7 + Math.random() * .9;
    }
    animar(dt) {
        const J = this.jogo, V = J.vida, C = J.casa, cam = J.palco.camera, { ele, eu } = this; this.fala -= dt; if (this.brava > 0 && (this.brava -= dt) <= 0 && !this.duelo && ele.fora <= 0) V.lugar("fica");
        for (const x of [ele, eu]) { x.t += dt; if (x.fora > 0) { if ((x.fora -= dt) <= 0) { x.fora = 0; x.v = 100; if (x === ele) { V.travado = false; V.gesto("parado"); this.fala = 0; this.diz("volta"); } J.mudou(); } } else if (x.t > 6 && x.v < 100) { x.v = min(100, x.v + dt * 5); J.mudou(); } }
        this.tapas(dt); this.brigar(dt);
        /* o véu: vermelho que some, ou o escuro do desmaio */
        this.verm = max(0, this.verm - dt * 2.4); const f = eu.fora > 0 ? min(1, (FORA - eu.fora) / .7, eu.fora / .6) : 0, M = this.veu.material; this.veu.visible = f > 0 || this.verm > 0; M.color.setHex(f > 0 ? 0 : 0xc02818); M.opacity = f > 0 ? f * (C.real ? .82 : .97) : this.verm * .3; this.aviso.visible = f > .5; if (f > .5) this.aviso.barra("Você desmaiou", 100 * (1 - eu.fora / FORA), Math.ceil(eu.fora) + " s");
        const e = J.palco.lugar.scale.x, ver = ele.fora > 0 || C.oculos && (ele.v < 100 || this.lutando); this.placa.visible = ver; if (ver) { this.placa.barra(J.nome, ele.fora > 0 ? 100 * (1 - ele.fora / FORA) : ele.v, ele.fora > 0 ? Math.ceil(ele.fora) + " s" : ""); this.placa.position.set(0, this.caido ? .75 * e : J.alto * e + .14, 0); this.placa.olhar(cam); }
        /* no pulso: a vida da pessoa e as balas */ const h = C.oculos && (C.maos.find(h => h.on && h.lado === "left") || C.maos.find(h => h.on)), A = J.arma; this.pulso.visible = !!h && !J.emPartida && (eu.v < 100 || this.lutando || A.visivel); if (this.pulso.visible) { this.pulso.barra("Você", eu.v, A.visivel ? (A.rec > 0 ? "…" : A.balas + "/" + A.A.tiros) : ""); w.copy(C.ponta(h)); if (h.mexe && h.j("wrist")) w.copy(h.j("wrist").p); w.y += .1; this.pulso.position.copy(w); this.pulso.olhar(cam); }
    }
}
