/* =====================================================================
   modelagem_3d — Espaco.js
   O espaço da pessoa no VR: a cúpula (raio que ela escolhe, e ninguém sai dela), a altura dos olhos e a vista inclinada, para usar sentado ou deitado. Guardado neste aparelho.
     const e = new Espaco(vr, aviso); e.montar(grupo) · e.dentro(p, folga) traz o ponto para dentro · e.aplicar() põe altura e inclinação · e.sy = quanto a pessoa sobe
   Deitado: a pessoa olha para o teto e o mundo inteiro gira até o teto virar "a frente". O giro é em volta da orelha a orelha, sem tirar a cabeça do lugar.
   Vendo a sala de verdade nada disso vale: o chão é o de casa.
   ===================================================================== */
import { BackSide, BufferGeometry, CircleGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RingGeometry, SphereGeometry, Vector3 } from "three"; import { aoTocar, opcoes } from "modelagem/Opcoes";
const gid = i => document.getElementById(i), CHAVE = "modelagem_3d_espaco", PADRAO = { raio: 6, sobe: 0, deita: 0 }, Y = new Vector3(0, 1, 0), v = new Vector3();
export class Espaco {
    constructor(vr, aviso) { this.vr = vr; this.aviso = aviso; this.c = { ...PADRAO }; this.sy = 0; this.T = new Quaternion(); try { const o = JSON.parse(localStorage.getItem(CHAVE)); for (const k in PADRAO) if (o && Number.isFinite(o[k])) this.c[k] = o[k]; } catch (e) { /* fica o padrão */ } this.J = gid("espaco-painel"); }
    get raio() { return this.c.raio; }
    guardar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.c)); } catch (e) { /* sem guardar */ } }
    montar(G) {
        this.ceu = new Mesh(new SphereGeometry(1, 48, 28), new MeshBasicMaterial({ color: 0x3b454f, side: BackSide, toneMapped: false, depthWrite: false })); this.ceu.renderOrder = -9; this.chao = new Mesh(new CircleGeometry(1, 72).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x59626c, roughness: 1 })); this.chao.position.y = -.002; this.chao.receiveShadow = true;
        this.borda = new Mesh(new RingGeometry(.985, 1, 96).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xf0bc5a, transparent: true, opacity: .8, toneMapped: false })); this.borda.position.y = .004; this.linhas = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .1 })); this.linhas.position.y = .003; G.add(this.ceu, this.chao, this.borda, this.linhas); this.medir();
    }
    medir() { const r = this.c.raio, p = []; this.ceu.scale.set(r, Math.max(3.6, r), r); this.chao.scale.setScalar(r); this.borda.scale.setScalar(r); for (let k = 1; k < r; k++) for (let i = 0; i < 64; i++) for (const a of [i, i + 1]) p.push(Math.sin(a / 32 * Math.PI) * k, 0, Math.cos(a / 32 * Math.PI) * k); this.linhas.geometry.dispose(); this.linhas.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(p, 3)); }
    ver() { const r = this.vr.real; this.ceu.visible = this.chao.visible = this.linhas.visible = !r; this.borda.visible = !r || this.aberta; }
    dentro(p, folga = .35) { const f = this.vr.fixo.position, x = p.x - f.x, z = p.z - f.z, d = Math.hypot(x, z), m = Math.max(.3, this.c.raio - folga); if (d > m) { p.x = f.x + x * m / d; p.z = f.z + z * m / d; } return p; }
    aplicar() {
        const V = this.vr, a = V.apoio, c = V.palco.camera, real = V.real, ang = real ? 0 : this.c.deita * Math.PI / 180; c.getWorldPosition(v); const x = v.x, z = v.z, eixo = new Vector3(1, 0, 0).applyQuaternion(c.quaternion); eixo.y = 0; if (eixo.lengthSq() < .01) eixo.set(1, 0, 0); this.T.setFromAxisAngle(eixo.normalize(), -ang); V.voltar(); const l = c.position.clone().applyQuaternion(a.quaternion); this.sy = real ? 0 : this.c.sobe / 100 + c.position.y - l.y; a.position.set(x - l.x, -V.altura + this.sy, z - l.z); a.updateMatrixWorld(true);
    }
    /* a pessoa se ajeitou: a vista de agora vira a de quem está em pé */
    ajustar() { const c = this.vr.palco.camera, f = new Vector3(0, 0, -1).applyQuaternion(c.quaternion); this.c.deita = Math.round(Math.max(0, Math.min(90, Math.asin(Math.max(-1, Math.min(1, f.y))) * 180 / Math.PI))); if (this.c.deita < 12) this.c.deita = 0; this.c.sobe = Math.round(Math.max(-100, Math.min(150, 160 - c.position.y * 100))); this.pronto(); this.aviso("Ajustado: você está na altura de quem está em pé."); }
    pronto() { this.guardar(); this.aplicar(); this.vr.trazer(); this.desenhar(); }
    get aberta() { return !this.J.hidden; }
    abrir() { this.J.hidden = false; this.desenhar(); this.ver(); }
    fechar() { this.J.hidden = true; this.ver(); }
    desenhar() {
        const cx = gid("espaco-lista"), V = this.vr, pos = cx.scrollTop; cx.textContent = ""; const o = opcoes(cx, { aviso: this.aviso }), m = x => (x / 100).toFixed(2).replace(".", ",") + " m"; o.el("h3", "", "Tamanho do espaço"); o.faixa("Do meio até a borda", this.c.raio, x => { this.c.raio = x; this.guardar(); this.medir(); }, { min: 2, max: 15, mostra: x => x + " m" }); o.el("p", "nota", "Você, o personagem e os jogos não passam da linha amarela.");
        o.el("h3", "", "Minha altura"); if (V.real) o.el("p", "nota", "Vendo a sua sala, vale a altura de verdade. Isto funciona na sala virtual."); const g = o.grupo(""); o.bt("Ajustar para como estou agora", () => V.real ? this.aviso("Isto é da sala virtual. Toque em Sala virtual primeiro.", true) : this.ajustar(), g); o.bt("Voltar ao normal", () => { this.c.sobe = this.c.deita = 0; this.pronto(); }, g); o.el("p", "nota", "Vai usar sentado ou deitado? Fique na posição, olhe para a frente (deitado, para o teto) e toque em Ajustar."); const muda = k => x => { this.c[k] = x; clearTimeout(this.esp); this.esp = setTimeout(() => { this.guardar(); this.aplicar(); }, 250); };
        o.faixa("Subir ou descer", this.c.sobe, muda("sobe"), { min: -100, max: 150, passo: 5, mostra: x => (x > 0 ? "+" : "") + x + " cm" }); o.faixa("Inclinar a vista", this.c.deita, muda("deita"), { min: 0, max: 90, passo: 5, mostra: x => x + "°" });
        o.el("h3", "", "O personagem"); o.faixa("Altura do chão", Math.round(V.altura * 100), x => { if (V.preso()) return; V.levantar(x / 100); }, { min: 0, max: 240, passo: 5, mostra: m }); cx.scrollTop = pos;
    }
    /* giro que a inclinação soma ao da pessoa */
    com(giroY) { return new Quaternion().setFromAxisAngle(Y, giroY).multiply(this.T); }
    ligar() { aoTocar(gid("espaco-fechar"), () => this.fechar()); }
}
