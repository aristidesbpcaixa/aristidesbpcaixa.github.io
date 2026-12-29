/* =====================================================================
   kit — nucleo/Cenario.js
   Mundo plano e vazio: céu, sol com sombra e um piso verde liso, sem grama, mato nem árvores (pedido do dono, 29/12/2026). Tudo feito por código, sem arquivos.
   noite = 1 escurece devagar e traz neblina (0 volta ao dia); k = quanto já escureceu.
   Trocar o cenário = outra classe com os mesmos nomes: montar(), animar(dt, foco), limite.
   ===================================================================== */
import { SphereGeometry, MeshBasicMaterial, BackSide, Group, Mesh, CircleGeometry, MeshStandardMaterial, MeshLambertMaterial, DirectionalLight, HemisphereLight, Fog, Vector3, Color, PMREMGenerator, Scene, Sky, MathUtils } from "three";

const VERDE = 0x4f9a3c;
const cor = new Color();
export class Cenario {
    constructor(jogo) { this.jogo = jogo; this.raiz = new Group(); this.limite = 52; this.noite = 0; this.k = 0; }
    montar() {
        const { cena, renderizador } = this.jogo, sol = new Vector3().setFromSphericalCoords(1, MathUtils.degToRad(52), MathUtils.degToRad(38)); this.sol = sol;
        /* céu: também vira o reflexo de tudo que brilha */
        const ceu = new Sky(); ceu.scale.setScalar(900); const u = ceu.material.uniforms; u.rayleigh.value = 1.1; u.mieCoefficient.value = .006; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(sol); if (u.showSunDisc) u.showSunDisc.value = 0;
        const s2 = new Scene(); s2.add(ceu); const chaoR = new Mesh(new CircleGeometry(400, 24).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: 0x3c4a24, emissive: 0x2a3418 })); chaoR.position.y = -2; s2.add(chaoR); const pm = new PMREMGenerator(renderizador); cena.environment = pm.fromScene(s2, .03, .1, 1000).texture; cena.environmentIntensity = .55; pm.dispose(); cena.add(ceu); this.ceu = ceu;
        cena.fog = new Fog(0xa9bcc6, 70, 420); cena.add(new HemisphereLight(0xcfe2f2, 0x55602f, .7));
        const luz = new DirectionalLight(0xfff0d8, 3.1); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); luz.shadow.bias = -.0004; luz.shadow.normalBias = .03; cena.add(luz, luz.target); this.luz = luz; this.fumo = new Mesh(new SphereGeometry(800, 24, 12), new MeshBasicMaterial({ color: 0x3c4a48, side: BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false })); this.fumo.renderOrder = -1; this.fumo.visible = false; cena.add(this.fumo); this.exp = renderizador.toneMappingExposure;
        /* piso liso, de uma cor só */
        const ch = new Mesh(new CircleGeometry(600, 64).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: VERDE, roughness: 1, envMapIntensity: .3 })); ch.receiveShadow = true; this.chao = ch; this.raiz.add(ch); cena.add(this.raiz);
    }
    /* no VR desenha menos: são duas imagens por quadro */
    leve(sim) { const n = sim ? 1024 : 2048; if (this.luz.shadow.mapSize.x !== n) { this.luz.shadow.mapSize.set(n, n); if (this.luz.shadow.map) { this.luz.shadow.map.dispose(); this.luz.shadow.map = null; } } }
    animar(dt, t, foco) { const p = this.luz.target.position; p.set(Math.round(foco.x * 4) / 4, 0, Math.round(foco.z * 4) / 4); this.luz.position.copy(p).addScaledVector(this.sol, 30);
        const d = this.noite - this.k; if (d) { this.k = Math.abs(d) < .002 ? this.noite : this.k + d * (1 - Math.exp(-dt * .9)); const k = this.k, C = this.jogo.cena, L = MathUtils.lerp; this.jogo.renderizador.toneMappingExposure = L(this.exp, .4, k); C.fog.color.set(0xa9bcc6).lerp(cor.set(0x3c4a48), k); C.fog.near = L(70, 9, k); C.fog.far = L(420, 78, k); this.luz.intensity = L(3.1, 1.15, k); this.luz.color.set(0xfff0d8).lerp(cor.set(0xb8ccd8), k); this.fumo.visible = k > .01; this.fumo.material.opacity = k * .94; }
    }
}
