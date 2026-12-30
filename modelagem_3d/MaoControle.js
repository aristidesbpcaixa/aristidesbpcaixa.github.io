/* =====================================================================
   modelagem_3d — MaoControle.js (cópia do abpvr: as luvas de quem segura o controle)
   Mão de verdade para quem segura o controle do Quest. É o mesmo modelo do rastreio de mão; os dedos dobram conforme os botões:
     gatilho = indicador · botão lateral = médio, anelar e mínimo · polegar encosta quando toca num botão ou na alavanca.
   O modelo já vem nas medidas do "grip" do WebXR (palma em volta do cabo), por isso não precisa de ajuste de lugar.
   ===================================================================== */
import { Group, Vector3, Quaternion, MeshStandardMaterial, MathUtils } from "three";
const DEDOS = ["thumb", "index-finger", "middle-finger", "ring-finger", "pinky-finger"], q = new Quaternion(), v = new Vector3();
/* a pele das mãos do jogador: uma só, a mesma nas mãos rastreadas e no controle */
export const MAOS = new MeshStandardMaterial({ color: 0x7a4c36, roughness: .62, envMapIntensity: .6 }); MAOS.userData.original = 0x7a4c36; export const pele = () => MAOS;

export class MaoControle extends Group {
    constructor(carregador, lado) { super(); this.dobra = [.3, .3, .5, .5, .5]; this.lado = ""; this.carregador = carregador; if (lado) this.trocar(lado); }
    /* o controle pode ser da outra mão: carrega o modelo certo */
    trocar(lado) { if (lado === this.lado) return; this.lado = lado; this.carregador.load(new URL("modelos/maos/" + lado + ".glb", import.meta.url).href, g => { if (this.lado !== lado) return; this.clear(); this.add(g.scene); this.ossos(g.scene); }); }
    ossos(s) {
        s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material = pele(); } }); const O = n => s.getObjectByName(n), P = n => O(n).position, frente = P("middle-finger-phalanx-proximal").clone().sub(P("wrist")).normalize(), lado = P("pinky-finger-phalanx-proximal").clone().sub(P("index-finger-phalanx-proximal"));
        /* palma = para onde o polegar aponta, tirando a parte que vai para a frente ou para o lado */
        lado.addScaledVector(frente, -lado.dot(frente)).normalize(); const palma = new Vector3().crossVectors(frente, lado); if (palma.dot(P("thumb-tip").clone().sub(P("wrist"))) < 0) palma.negate(); const eixo = new Vector3().crossVectors(frente, palma).normalize();
        /* o polegar fecha para dentro da palma, na direção do indicador */
        const pol = P("thumb-tip").clone().sub(P("thumb-metacarpal")).normalize(), eixoP = new Vector3().crossVectors(pol, palma.clone().multiplyScalar(.75).addScaledVector(lado, .65)).normalize();
        this.dedos = DEDOS.map((d, i) => { const l = [i ? "phalanx-proximal" : "phalanx-proximal", i ? "phalanx-intermediate" : "phalanx-distal", i ? "phalanx-distal" : "tip", i ? "tip" : null].filter(Boolean).map(n => O(d + "-" + n)); return { eixo: i ? eixo : eixoP, juntas: l.map(o => ({ o, p: o.position.clone(), q: o.quaternion.clone() })), max: i ? [1.15, 1.5, .95] : [.35, .5] }; });
    }
    /* k = quanto cada dedo dobra, de 0 a 1 */
    posar(k) { if (!this.dedos) return; this.dedos.forEach((d, i) => { let a = 0; const J = d.juntas; J.forEach((j, n) => { if (n) { v.copy(j.p).sub(J[n - 1].p).applyQuaternion(q.setFromAxisAngle(d.eixo, a)); j.o.position.copy(J[n - 1].o.position).add(v); } a += (d.max[n] || 0) * k[i]; j.o.quaternion.copy(q.setFromAxisAngle(d.eixo, a)).multiply(j.q); }); }); }
    animar(dt, gp) { const b = i => gp && gp.buttons[i] || {}, ax = gp ? gp.axes : [], tr = b(0).value || 0, gr = b(1).value || 0, tb = [3, 4, 5].some(i => b(i).touched || b(i).pressed) || Math.hypot(ax[2] || 0, ax[3] || 0) > .1, quer = [tb ? .9 : .25, .22 + .6 * tr, .5 + .4 * gr, .54 + .4 * gr, .58 + .38 * gr], k = 1 - Math.exp(-dt * 20); this.dobra = this.dobra.map((d, i) => MathUtils.lerp(d, quer[i], k)); this.posar(this.dobra); }
    /* ponta do dedo indicador, no mundo */
    ponta(s) { if (!this.dedos) return null; const J = this.dedos[1].juntas; return J[J.length - 1].o.getWorldPosition(s); }
}
