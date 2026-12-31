/* =====================================================================
   abpvr — nucleo/Maos.js
   As mãos no VR, com rastreio de mão ou com controle. Cada mão tem:
     O raio de escolher (origem e aponta) é o do próprio Quest (targetRaySpace), igual ao dos menus da Meta; não calcular pela mão. eixo = para onde a mão está virada: só para armas, varinha e espadas.
     cabo e lamina = para segurar espada: o meio do punho fechado e a direção da lâmina. A lâmina sai pelo lado do polegar e segue a mão para qualquer lado, até para baixo (a mesma conta da Sala de Magia); não misturar com o "para cima" do mundo.
     lado · ponta (do dedo indicador) · pinca (entre o dedão e o indicador) · aponta e raio · segura (apertando agora) · vel (m/s) · vibrar()
   Com o controle na mão aparece a mão da pessoa, com os dedos seguindo os botões (MaoControle.js). Botão B ou Y chama o menu; com as mãos, palma esquerda para o rosto e pinça.
   Pinça (dedão + indicador) ou gatilho = pegar e apertar.
   Toda a movimentação com as mãos, a pé e a cavalo, é a do Gestos.js: mão fechada com o polegar no indicador.
   ===================================================================== */
import { Vector3, Quaternion, Line, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, Mesh, SphereGeometry, MeshBasicMaterial, XRHandModelFactory } from "three";
import { Gestos } from "abpvr/Gestos"; import { MaoControle, pele } from "abpvr/MaoControle";
const v = new Vector3(), w = new Vector3(), q = new Quaternion();

class Mao {
    constructor(i, jogo) { this.i = i; this.jogo = jogo; this.lado = i ? "right" : "left"; this.ponta = new Vector3(0, -9, 0); this.pinca = new Vector3(0, -9, 0); this.origem = new Vector3(); this.aponta = new Vector3(0, 0, -1); this.eixo = new Vector3(0, 0, -1); this.cabo = new Vector3(0, -9, 0); this.lamina = new Vector3(0, 1, 0); this.semRaio = false; this.aperto = 1; this.vel = new Vector3(); this.hist = []; this.segura = false; this.loc = false; this.ativa = false; this.leva = null; this.gatilho = false; this.alavanca = null; }
    vibrar(f, ms) { try { const h = this.fonte && this.fonte.gamepad && this.fonte.gamepad.hapticActuators; if (h && h[0]) h[0].pulse(f, ms); } catch (e) { } }
}
export class Maos {
    constructor(jogo) { this.jogo = jogo; this.lista = [new Mao(0, jogo), new Mao(1, jogo)]; this.gestos = new Gestos(jogo); }
    montar(carregador) {
        const xr = this.jogo.renderizador.xr, rig = this.jogo.jogador.rig, fab = new XRHandModelFactory(null, o => o.traverse(m => { if (m.isMesh) m.material = pele(); })); fab.setPath("jogos/modelos/maos/"); this.gestos.montar();
        for (const h of this.lista) {
            h.junta = xr.getHand(h.i); h.punho = xr.getControllerGrip(h.i); h.mira = xr.getController(h.i); rig.add(h.junta, h.punho, h.mira); h.junta.add(h.luva = fab.createHandModel(h.junta, "mesh")); h.virtual = new MaoControle(carregador); h.punho.add(h.virtual);
            h.mira.addEventListener("connected", e => { h.fonte = e.data; h.lado = e.data.handedness === "none" ? h.lado : e.data.handedness; if (!e.data.hand) h.virtual.trocar(h.lado); }); h.mira.addEventListener("disconnected", () => { h.fonte = null; h.gatilho = false; });
            for (const [n, x] of [["selectstart", true], ["selectend", false], ["squeezestart", true], ["squeezeend", false]]) h.mira.addEventListener(n, () => { if (h.fonte && !h.fonte.hand) h.gatilho = x; });
            h.linha = new Line(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, -1], 3)), new LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .7 })); h.bolinha = new Mesh(new SphereGeometry(.012, 10, 8), new MeshBasicMaterial({ color: 0xffe2a0 })); for (const o of [h.linha, h.bolinha]) { o.visible = false; o.frustumCulled = false; this.jogo.cena.add(o); }
        }
    }
    animar(dt) {
        for (const h of this.lista) {
            const f = h.fonte, J = h.junta.joints || {}, comMao = !!(f && f.hand), jp = (n, s) => J[n] && J[n].visible !== false ? s.setFromMatrixPosition(J[n].matrixWorld) : null; h.ativa = false; h.alavanca = null; h.virtual.visible = !!f && !comMao; h.pertoTela = false; let segura = false;
            if (!this.jogo.emVR || !f) { this.fim(h); continue; }
            if (comMao) {
                const I = jp("index-finger-tip", h.ponta), D = jp("thumb-tip", v); if (!I || !D || !J["index-finger-tip"].visible) { this.fim(h); continue; } h.ativa = true; const di = I.distanceTo(D); h.pinca.copy(I).lerp(D, .5); const m = jp("middle-finger-tip", w), dm = m ? m.distanceTo(D) : 1;
                segura = h.segura ? di < .042 : di < .02 && di < dm && !h.loc && !h.tq;
                const p = jp("wrist", v), k = jp("middle-finger-phalanx-proximal", w); if (p && k) h.eixo.copy(k).sub(p).normalize(); this.empunhar(h, jp); h.aperto = Math.max(0, Math.min(1, (di - .012) / .05));
                /* o raio do Quest; some com a mão fechada (gesto de andar), com a palma esquerda para o rosto (menu) ou quando o Quest não dá a direção */
                const some = !h.mira.visible || h.fech && di > .03 || h.lado === "left" && this.palma(J); if (!some) { h.semRaio = false; h.mira.getWorldPosition(h.origem); h.aponta.set(0, 0, -1).applyQuaternion(h.mira.getWorldQuaternion(q)).normalize(); } else if (!h.leva) { h.semRaio = true; h.origem.set(0, -9, 0); h.aponta.set(0, 1, 0); }
            } else {
                h.ativa = true; h.semRaio = false; h.aperto = h.gatilho ? 0 : 1; h.mira.getWorldPosition(h.origem); h.aponta.set(0, 0, -1).applyQuaternion(h.mira.getWorldQuaternion(q)); h.eixo.copy(h.aponta); h.punho.getWorldPosition(h.cabo); h.lamina.set(0, 0, -1).applyQuaternion(h.punho.getWorldQuaternion(q)).multiplyScalar(.85).addScaledVector(h.aponta, .5).normalize(); h.pinca.copy(h.cabo).addScaledVector(h.aponta, .06); const g = f.gamepad; h.virtual.animar(dt, g); if (!h.virtual.ponta(h.ponta)) h.ponta.copy(h.pinca); segura = h.gatilho; const by = !!(g && g.buttons[5] && g.buttons[5].pressed); if (by && !h.by) this.jogo.tela.alternar(); h.by = by;  if (g && g.axes.length >= 4) h.alavanca = { x: g.axes[2], y: g.axes[3] };
            }
            /* velocidade da mão nos últimos 90 ms, descontando o andar */
            const r = this.jogo.jogador.rig.position; h.hist.push([this.jogo.t, h.pinca.clone().sub(r)]); while (h.hist.length > 2 && this.jogo.t - h.hist[0][0] > .09) h.hist.shift(); const a = h.hist[0], z = h.hist[h.hist.length - 1]; if (z[0] > a[0]) h.vel.copy(z[1]).sub(a[1]).divideScalar(z[0] - a[0]);
            const antes = h.segura; h.segura = segura; if (comMao) this.gestos.ler(h, n => { const o = J[n]; return o && o.visible !== false ? { p: new Vector3().setFromMatrixPosition(o.matrixWorld), q: o.getWorldQuaternion(new Quaternion()), r: o.jointRadius || .008 } : null; }, dt); else this.gestos.desligar(h); this.jogo.mirar(h); if (segura && !antes && comMao && h.lado === "left" && this.palma(J)) this.jogo.tela.alternar(); else if (segura && !antes) { h.leva = this.jogo.pegar(h); if (h.leva) h.vibrar(.4, 40); } else if (!segura && antes && h.leva) { const l = h.leva; h.leva = null; l.soltar(h); } if (h.leva) h.leva.mexer(h, dt);
        }
        this.gestos.fimDoQuadro(); this.jogo.tela.fimDoQuadro();
    }
    empunhar(h, jp) { const p = jp("wrist", new Vector3()), a = jp("index-finger-phalanx-proximal", new Vector3()), k = jp("pinky-finger-phalanx-proximal", new Vector3()); if (!p || !a || !k) return; h.cabo.copy(p).lerp(a, .8); h.lamina.copy(a).sub(k).normalize().multiplyScalar(.85).addScaledVector(p.subVectors(a, p).normalize(), .5).normalize(); }
    /* palma da mão esquerda virada para o rosto? */
    palma(J) { const P = n => J[n] && new Vector3().setFromMatrixPosition(J[n].matrixWorld), a = P("wrist"), b = P("index-finger-phalanx-proximal"), c = P("pinky-finger-phalanx-proximal"); if (!a || !b || !c) return false; const n = c.sub(a).cross(b.sub(a)).normalize(); return n.dot(this.jogo.camera.getWorldPosition(v).sub(a).normalize()) > .75; }
    fim(h) { this.gestos.desligar(h); h.ativa = h.segura = false; h.hist.length = 0; h.linha.visible = h.bolinha.visible = false; h.ponta.y = h.pinca.y = -9; if (h.leva) { const l = h.leva; h.leva = null; if (l.perdeu) l.perdeu(h); else l.soltar(h); } }
    /* mostra o raio até a distância d; null esconde. Com as mãos, a linha sai de entre o dedão e o indicador, e o ponto diminui ao fechar a pinça */
    raio(h, d) { h.linha.visible = h.bolinha.visible = d !== null; if (d === null) return; const fim = h.bolinha.position.copy(h.origem).addScaledVector(h.aponta, d); h.linha.position.copy(h.fonte && h.fonte.hand ? h.pinca : h.origem); w.copy(fim).sub(h.linha.position); const c = Math.max(.001, w.length()); h.linha.quaternion.setFromUnitVectors(v.set(0, 0, -1), w.divideScalar(c)); h.linha.scale.set(1, 1, c); h.bolinha.scale.setScalar(.55 + .75 * h.aperto); }
}
