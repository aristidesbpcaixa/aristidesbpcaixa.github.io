/* =====================================================================
   modelagem_3d — Ra.js
   Realidade aumentada no celular (Chrome no Android): a câmera mostra a casa e o personagem fica no chão, em tamanho real. As opções são as mesmas, por cima da câmera.
     const r = new Ra(palco, aviso); await r.entrar();     palco.ra = r enquanto está aberta; r.quadro(dt) a cada quadro
   Apontar para o chão mostra um anel; "Pôr aqui" (ou um toque) põe o personagem nele. Depois: um dedo gira ou usa a ferramenta, dois dedos aumentam, diminuem e levam ele pelo chão.
   Como em Vr.js, o personagem fica no zero da cena e quem muda de lugar é o "apoio" da câmera. Nos óculos quem cuida é Vr.js.
   ===================================================================== */
import { CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, ShadowMaterial, Vector3 } from "three";
const gid = i => document.getElementById(i), v = new Vector3(), w = new Vector3();
export class Ra {
    constructor(palco, aviso) { Object.assign(this, { palco, aviso, semPedestal: true }); }
    async entrar() {
        const s = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test", "dom-overlay"], domOverlay: { root: document.body } }), P = this.palco, r = P.r; if (!this.cena) this.montar(); this.sessao = s; r.xr.enabled = true; r.xr.setReferenceSpaceType("local"); s.addEventListener("end", () => this.saiu()); P.ra = this; document.documentElement.classList.add("na-ra"); P.cena.add(this.cena); this.apoio.add(P.camera); P.camera.clearViewOffset(); this.apoio.position.set(0, 0, 0); gid("ra-barra").hidden = false; this.procurar(); await r.xr.setSession(s); this.fonte = await s.requestHitTestSource({ space: await s.requestReferenceSpace("viewer") });
    }
    montar() {
        this.apoio = new Group(); this.cena = new Group(); const s = new Mesh(new CircleGeometry(2.6, 48).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: .42 })); s.position.y = .002; s.receiveShadow = true; this.sombra = s; this.anel = new Mesh(new RingGeometry(.2, .25, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xf0bc5a, toneMapped: false })); this.anel.visible = false; this.apoio.add(this.anel); this.cena.add(this.apoio, s);
        gid("ra-por").onclick = () => { if (this.procura) this.por(); else if (!this.preso()) this.procurar(); }; const nivel = d => { if (this.preso() || this.procura) return; const n = Math.max(0, Math.min(2.4, this.altura + d)); this.apoio.position.y -= n - this.altura; this.sombra.position.y = .002 - n; this.altura = n; }; for (const [b, d] of [["ra-sobe", .05], ["ra-desce", -.05]]) { let r = 0; const e = gid(b), fim = () => clearInterval(r); e.onpointerdown = () => { nivel(d); clearInterval(r); r = setInterval(() => nivel(d), 110); }; for (const n of ["pointerup", "pointercancel", "pointerleave"]) e.addEventListener(n, fim); } gid("ra-fixar").onclick = () => { if (this.procura) return this.aviso("Primeiro toque em Pôr aqui."); this.fixado = !this.fixado; this.marca(); this.aviso(this.fixado ? "Fixado neste lugar." : "Solto."); }; gid("ra-real").onclick = () => { if (this.preso()) return; this.palco.lugar.scale.setScalar(1); this.aviso("Tamanho real."); }; gid("ra-sair").onclick = () => this.sessao && this.sessao.end();
    }
    preso() { if (this.fixado) this.aviso("Ele está fixado. Toque em Soltar primeiro."); return this.fixado; }
    marca() { const b = gid("ra-fixar"); b.textContent = this.fixado ? "Soltar" : "Fixar"; b.setAttribute("aria-pressed", this.fixado); }
    procurar() { this.fixado = false; this.altura = 0; this.marca(); this.sombra.position.y = .002; this.procura = true; this.achou = null; this.palco.lugar.visible = this.sombra.visible = false; gid("ra-por").textContent = "Pôr aqui"; this.aviso("Aponte para o chão e mexa o celular devagar até aparecer o anel."); }
    por() {
        if (!this.achou) return this.aviso("Ainda não achei o chão. Mexa o celular devagar, com luz.", true); const P = this.palco; this.procura = false; this.anel.visible = false; this.apoio.position.copy(this.achou).negate(); this.apoio.updateMatrixWorld(true); P.lugar.visible = this.sombra.visible = true; gid("ra-por").textContent = "Mudar lugar"; P.camera.getWorldPosition(v); /* de frente para quem segura o celular */ P.giro = P.giroQuer = Math.atan2(v.x, v.z); this.aviso("Um dedo gira. Dois dedos mudam o tamanho e levam ele. Mostrar abre o menu."); if (this.jogo && this.jogo.quer) this.jogo.comecar();
    }
    some(sim) { if (sim) this.vis = this.cena.visible; this.cena.visible = sim ? false : this.vis; }
    /* dois dedos: tamanho e lugar no chão */
    dois(x, y, k) { if (this.fixado) return; const P = this.palco, l = P.lugar, e = 1 / this.escala(), c = P.camera, a = this.apoio.position; l.scale.setScalar(Math.max(.1, Math.min(3, l.scale.x * k))); c.getWorldDirection(w); w.y = 0; if (w.lengthSq() < 1e-4) return; w.normalize(); a.x -= (-w.z * x - w.x * y * 2) * e / 2; a.z -= (w.x * x - w.z * y * 2) * e / 2; }
    escala() { const c = this.palco.camera; c.getWorldPosition(v); v.y -= .9 * this.palco.lugar.scale.x; return innerHeight / 2 * c.projectionMatrix.elements[5] / Math.max(.2, v.length()); }
    quadro(dt) { this.procurando(); if (this.palco.cel) this.palco.cel.quadro(dt); }
    procurando() {
        const P = this.palco, r = P.r, f = r.xr.getFrame(), q = r.xr.getReferenceSpace(); P.W = innerWidth; P.A = innerHeight; if (!this.procura || !this.fonte || !f || !q) return; const l = f.getHitTestResults(this.fonte), p = l.length && l[0].getPose(q); this.anel.visible = !!p; if (!p) return; const { x, y, z } = p.transform.position; this.achou = (this.achou || new Vector3()).set(x, y, z); this.anel.position.copy(this.achou);
    }
    saiu() {
        if (this.jogo) { this.jogo.quer = false; this.jogo.parar(); }
        const P = this.palco, c = P.camera; P.ra = null; P.r.xr.enabled = false; this.sessao = this.fonte = null; document.documentElement.classList.remove("na-ra"); gid("ra-barra").hidden = true; this.cena.removeFromParent(); c.removeFromParent(); c.fov = 30; c.zoom = 1; c.scale.setScalar(1); P.lugar.visible = true; P.lugar.scale.setScalar(1); setTimeout(() => { P.medir(); if (this.aoSair) this.aoSair(); }, 0);
    }
}
