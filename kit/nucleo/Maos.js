/* =====================================================================
   kit — nucleo/Maos.js
   As mãos no VR, com rastreio de mão ou com controle. Cada mão tem:
     lado · ponta (do dedo indicador) · pinca (entre o dedão e o indicador) · aponta e raio · segura (apertando agora) · andando · vel (m/s) · vibrar()
   Com o controle na mão aparece a mão da pessoa, com os dedos seguindo os botões (MaoControle.js). Botão B ou Y chama o menu; com as mãos, palma esquerda para o rosto e pinça.
   Pinça (dedão + indicador) ou gatilho = pegar e apertar. Dedão + dedo médio = andar para onde a mão aponta; dedão + anelar = andar para trás.
   andando: 1 = para a frente, -1 = para trás, 0 = parado. Mão fechada com o polegar no indicador: Gestos.js.
   ===================================================================== */
import { Vector3, Quaternion, Line, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, Mesh, SphereGeometry, MeshBasicMaterial, XRHandModelFactory } from "three";
import { Gestos } from "kit/Gestos"; import { MaoControle, pele } from "kit/MaoControle";
const v = new Vector3(), w = new Vector3(), q = new Quaternion();

class Mao {
    constructor(i, jogo) { this.i = i; this.jogo = jogo; this.lado = i ? "right" : "left"; this.ponta = new Vector3(0, -9, 0); this.pinca = new Vector3(0, -9, 0); this.origem = new Vector3(); this.aponta = new Vector3(0, 0, -1); this.vel = new Vector3(); this.hist = []; this.segura = false; this.andando = 0; this.loc = false; this.ativa = false; this.leva = null; this.gatilho = false; this.alavanca = null; }
    vibrar(f, ms) { try { const h = this.fonte && this.fonte.gamepad && this.fonte.gamepad.hapticActuators; if (h && h[0]) h[0].pulse(f, ms); } catch (e) { } }
}
export class Maos {
    constructor(jogo) { this.jogo = jogo; this.lista = [new Mao(0, jogo), new Mao(1, jogo)]; this.gestos = new Gestos(jogo); }
    montar(carregador) {
        const xr = this.jogo.renderizador.xr, rig = this.jogo.jogador.rig, fab = new XRHandModelFactory(null, o => o.traverse(m => { if (m.isMesh) m.material = pele(); })); fab.setPath("modelos/maos/"); this.gestos.montar();
        for (const h of this.lista) {
            h.junta = xr.getHand(h.i); h.punho = xr.getControllerGrip(h.i); h.mira = xr.getController(h.i); rig.add(h.junta, h.punho, h.mira); h.junta.add(fab.createHandModel(h.junta, "mesh")); h.virtual = new MaoControle(carregador); h.punho.add(h.virtual);
            h.mira.addEventListener("connected", e => { h.fonte = e.data; h.lado = e.data.handedness === "none" ? h.lado : e.data.handedness; if (!e.data.hand) h.virtual.trocar(h.lado); }); h.mira.addEventListener("disconnected", () => { h.fonte = null; h.gatilho = false; });
            for (const [n, x] of [["selectstart", true], ["selectend", false], ["squeezestart", true], ["squeezeend", false]]) h.mira.addEventListener(n, () => { if (h.fonte && !h.fonte.hand) h.gatilho = x; });
            h.linha = new Line(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, -1], 3)), new LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .7 })); h.bolinha = new Mesh(new SphereGeometry(.012, 10, 8), new MeshBasicMaterial({ color: 0xffe2a0 })); for (const o of [h.linha, h.bolinha]) { o.visible = false; o.frustumCulled = false; this.jogo.cena.add(o); }
        }
    }
    animar(dt) {
        for (const h of this.lista) {
            const f = h.fonte, J = h.junta.joints || {}, comMao = !!(f && f.hand), jp = (n, s) => J[n] && J[n].visible !== false ? s.setFromMatrixPosition(J[n].matrixWorld) : null; h.ativa = false; h.alavanca = null; h.virtual.visible = !!f && !comMao; h.pertoTela = false; let segura = false, anda = 0;
            if (!this.jogo.emVR || !f) { this.fim(h); continue; }
            if (comMao) {
                const I = jp("index-finger-tip", h.ponta), D = jp("thumb-tip", v); if (!I || !D || !J["index-finger-tip"].visible) { this.fim(h); continue; } h.ativa = true; const di = I.distanceTo(D); h.pinca.copy(I).lerp(D, .5); const m = jp("middle-finger-tip", w), dm = m ? m.distanceTo(D) : 1, r = jp("ring-finger-tip", w), da = r ? r.distanceTo(D) : 1;
                segura = h.segura ? di < .042 : di < .02 && di < dm && !h.andando && !h.loc && !h.tq;
                /* depois de encostar, vale o mesmo dedo até afastar; com a mão fechada é o outro gesto */
                if (h.segura) anda = 0; else if (h.andando) anda = (h.andando > 0 ? dm : da) < .045 ? h.andando : 0; else if (!h.fech && !h.loc) anda = dm < .022 && dm < di - .008 && dm < da - .005 ? 1 : da < .022 && da < di - .008 && da < dm - .005 ? -1 : 0; const p = jp("wrist", v), k = jp("middle-finger-phalanx-proximal", w); if (p && k) { h.origem.copy(k); h.aponta.copy(k).sub(p).normalize(); }
            } else {
                h.ativa = true; h.mira.getWorldPosition(h.origem); h.aponta.set(0, 0, -1).applyQuaternion(h.mira.getWorldQuaternion(q)); h.punho.getWorldPosition(h.pinca).addScaledVector(h.aponta, .06); const g = f.gamepad; h.virtual.animar(dt, g); if (!h.virtual.ponta(h.ponta)) h.ponta.copy(h.pinca); segura = h.gatilho; const by = !!(g && g.buttons[5] && g.buttons[5].pressed); if (by && !h.by) this.jogo.tela.alternar(); h.by = by;  if (g && g.axes.length >= 4) h.alavanca = { x: g.axes[2], y: g.axes[3] };
            }
            /* velocidade da mão nos últimos 90 ms, descontando o andar */
            const r = this.jogo.jogador.rig.position; h.hist.push([this.jogo.t, h.pinca.clone().sub(r)]); while (h.hist.length > 2 && this.jogo.t - h.hist[0][0] > .09) h.hist.shift(); const a = h.hist[0], z = h.hist[h.hist.length - 1]; if (z[0] > a[0]) h.vel.copy(z[1]).sub(a[1]).divideScalar(z[0] - a[0]);
            h.andando = anda; const antes = h.segura; h.segura = segura; if (comMao) this.gestos.ler(h, n => { const o = J[n]; return o && o.visible !== false ? { p: new Vector3().setFromMatrixPosition(o.matrixWorld), q: o.getWorldQuaternion(new Quaternion()), r: o.jointRadius || .008 } : null; }, dt); else this.gestos.desligar(h); this.jogo.mirar(h); if (segura && !antes && comMao && h.lado === "left" && this.palma(J)) this.jogo.tela.alternar(); else if (segura && !antes) { h.leva = this.jogo.pegar(h); if (h.leva) h.vibrar(.4, 40); } else if (!segura && antes && h.leva) { const l = h.leva; h.leva = null; l.soltar(h); } if (h.leva) h.leva.mexer(h, dt);
        }
        this.gestos.fimDoQuadro(); this.jogo.tela.fimDoQuadro();
    }
    /* palma da mão esquerda virada para o rosto? */
    palma(J) { const P = n => J[n] && new Vector3().setFromMatrixPosition(J[n].matrixWorld), a = P("wrist"), b = P("index-finger-phalanx-proximal"), c = P("pinky-finger-phalanx-proximal"); if (!a || !b || !c) return false; const n = c.sub(a).cross(b.sub(a)).normalize(); return n.dot(this.jogo.camera.getWorldPosition(v).sub(a).normalize()) > .75; }
    fim(h) { this.gestos.desligar(h); h.ativa = h.segura = false; h.andando = 0; h.hist.length = 0; h.linha.visible = h.bolinha.visible = false; h.ponta.y = h.pinca.y = -9; if (h.leva) { const l = h.leva; h.leva = null; if (l.perdeu) l.perdeu(h); else l.soltar(h); } }
    /* mostra o raio até a distância d; null esconde */
    raio(h, d) { h.linha.visible = h.bolinha.visible = d !== null; if (d === null) return; h.linha.position.copy(h.origem); h.linha.quaternion.setFromUnitVectors(v.set(0, 0, -1), h.aponta); h.linha.scale.set(1, 1, d); h.bolinha.position.copy(h.origem).addScaledVector(h.aponta, d); }
}
