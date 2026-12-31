/* =====================================================================
   modelagem_3d — Arma.js
   A arma que a pessoa tirou do baú, no modo JOGAR. As armas são as do abpvr, uma por arquivo (jogos/armas), com os números e os sons delas.
     const a = new Arma(jogo); await a.dar(id, h) · a.guardar() · a.sacar() · a.aperta() / a.solta() (gatilho) · a.recarregar() · a.animar(dt)
   Nos óculos fica na mão h; no celular, à frente da câmera, e o tiro vai no centro da tela. Quem diz o que o tiro acertou é jogo.alvo(o, d).
   ===================================================================== */
import { CylinderGeometry, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from "three"; import { coisa } from "modelagem/Bau";
const v = new Vector3(), w = new Vector3(), q = new Quaternion(), M = new Matrix4(), Z = new Vector3(0, 0, 1), X = new Vector3(1, 0, 0);
export class Arma {
    constructor(jogo) { this.jogo = jogo; this.A = null; this.m = null; this.mao = null; this.on = false; this.feitas = new Map(); this.balas = 0; this.cd = this.rec = this.k = 0; this.atira = false; }
    async dar(id, h = null) {
        const A = await coisa(id); if (!this.jogo.on) return; this.tirar(); this.A = A; this.mao = h; this.balas = A.tiros; this.cd = .4; this.rec = 0; if (!this.feitas.has(id)) { const m = A.montar(); m.traverse(o => { o.frustumCulled = false; }); this.feitas.set(id, m); } this.m = this.feitas.get(id); this.jogo.casa.cena.add(this.m); this.on = true; const s = this.jogo.som; if (s) { s.acordar(); s.gravados(); } this.mec("ferrolho", .3); this.jogo.aviso(A.nome + " na mão. " + (this.jogo.casa.oculos ? "Aperte para atirar." : "Toque em Atirar.")); this.jogo.mudou();
    }
    tirar() { if (this.m) this.m.removeFromParent(); this.m = null; this.A = null; this.on = this.atira = false; if (this.risco) this.risco.visible = this.po.visible = false; }
    guardar() { if (!this.A) return; const n = this.A.nome; this.tirar(); this.jogo.aviso(n + " de volta no baú."); this.jogo.mudou(); }
    get visivel() { return !!this.m && this.on && !this.jogo.emPartida; }
    mec(n, vol, espera = 0, r = 1) { const s = this.jogo.som; if (s && !s.gravado(n, vol, espera, 1, r)) s.ferro(1900, vol * .2, espera); }
    recarregar() { if (!this.A || this.rec > 0 || this.balas >= this.A.tiros) return; this.rec = this.A.recarga; for (const [n, k, r] of this.A.barulhos || []) this.mec(n, .4, this.rec * k, r); this.jogo.mudou(); }
    aperta() { this.atira = this.pede = true; } solta() { this.atira = false; }
    /* no lugar certo: na mão (óculos) ou embaixo, à direita da vista (celular) */
    segurar() {
        const J = this.jogo, m = this.m, k = this.k * this.A.coice; let o, d, c; if (J.casa.oculos) { const h = this.mao && this.mao.on ? this.mao : J.casa.maos.find(h => h.on && h.lado === "right") || J.casa.maos.find(h => h.on); if (!h) { m.visible = false; return; } this.mao = h; const r = J.casa.agora(h); o = h.mexe && h.j("index-finger-phalanx-proximal") ? h.j("index-finger-phalanx-proximal").p : r.o; d = r.d; c = v.set(0, 1, 0).applyQuaternion(h.o.getWorldQuaternion(q)).clone(); } else { const K = J.palco.camera; K.getWorldQuaternion(q); d = new Vector3(0, 0, -1).applyQuaternion(q); c = new Vector3(0, 1, 0).applyQuaternion(q); K.getWorldPosition(o = new Vector3()); this.olho = { o: o.clone(), d: d.clone() }; const retrato = K.aspect < 1; o.addScaledVector(d, this.A.longa ? .42 : .5).addScaledVector(c, -.17).addScaledVector(v.crossVectors(d, c), retrato ? .1 : .17); }
        const x = d.clone().cross(c).normalize(), y = x.clone().cross(d); m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, w.copy(d).negate())).multiply(q.setFromAxisAngle(X, k * .1)); m.position.copy(o).addScaledVector(d, -.03 - k * .025); if (this.rec > 0) { const u = Math.sin(Math.PI * Math.min(1, 1 - this.rec / this.A.recarga)); m.quaternion.multiply(q.setFromAxisAngle(Z, u * .5)).multiply(q.setFromAxisAngle(X, u * .25)); } this.d = d; m.visible = true; m.updateMatrixWorld(true);
    }
    disparar() {
        const J = this.jogo, A = this.A; if (this.balas <= 0) { this.mec("seco", .4); this.cd = .3; return this.recarregar(); } this.balas--; this.cd = A.cd; this.k = 1; J.som.tiro(A.voz || A.id, A.som, 1, A.forte); const boca = this.m.localToWorld(new Vector3().copy(this.m.userData.boca)), de = this.olho && !J.casa.oculos ? this.olho : { o: boca, d: this.d }; let soma = 0, cabeca = false, fim = null;
        for (let i = 0; i < A.n; i++) { const d = de.d.clone().add(v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(A.abre * 2)).normalize(), r = J.alvo(de.o, d, A.alc); if (r.ela) { soma += A.dano * (A.n > 1 ? Math.max(.45, 1 - r.d / A.alc * .7) : 1) * (r.cabeca ? 1.5 : 1); cabeca = cabeca || r.cabeca; } if (!fim || r.ela) fim = de.o.clone().addScaledVector(d, r.d); } this.rastro(boca, fim); if (soma) J.luta.bater(soma, "tiro", cabeca); if (J.casa.oculos) J.casa.vibra(this.mao, Math.min(1, .35 + A.coice * .5)); else J.casa.coice(.02 * A.coice); if (this.balas <= 0) this.vazia = .35; J.mudou();
    }
    /* um risco claro até onde bateu e uma poeirinha */
    rastro(a, b) { if (!this.risco) { const m = c => new MeshBasicMaterial({ color: c, transparent: true, opacity: .6, depthWrite: false }); this.risco = new Mesh(new CylinderGeometry(.004, .004, 1, 5).rotateX(Math.PI / 2), m(0xffe0a8)); this.po = new Mesh(new SphereGeometry(1, 10, 8), m(0xf4efe2)); } this.jogo.casa.cena.add(this.risco, this.po); const l = a.distanceTo(b); this.risco.position.copy(a).lerp(b, .5); this.risco.lookAt(b); this.risco.scale.set(1, 1, l); this.po.position.copy(b); this.risco.visible = this.po.visible = true; this.tr = .12; }
    animar(dt) {
        if (this.risco && this.risco.visible | this.po.visible) { this.tr -= dt; this.risco.visible = this.tr > .06; this.po.visible = this.tr > -.12; this.po.scale.setScalar(.02 + (.12 - this.tr) * .22); this.po.material.opacity = Math.max(0, .55 * (this.tr + .12) / .24); } if (!this.m) return; if (!this.visivel) { this.m.visible = this.atira = false; return; }
        this.cd = Math.max(0, this.cd - dt); this.k *= Math.exp(-dt * 13); if (this.rec > 0) { if ((this.rec -= dt) <= 0) { this.rec = 0; this.balas = this.A.tiros; this.jogo.mudou(); } } else if (this.vazia > 0 && (this.vazia -= dt) <= 0) this.recarregar(); this.segurar(); if ((this.atira || this.pede) && !this.cd && !this.rec && !this.jogo.luta.apagado) { this.pede = false; if (this.m.visible) this.disparar(); if (!this.A.auto) this.atira = false; }
    }
}
