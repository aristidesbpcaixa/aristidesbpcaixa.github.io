/* =====================================================================
   caixa de jogos — jogos/roda/Roda.js
   Roda-gigante: a pessoa entra na cabine que está embaixo, dá uma volta devagar e desce. Celular e PC: arrastar olha em volta. VR: a pessoa vai em pé na cabine e olha para onde quiser; a cabine nunca balança.
   O giro sai do relógio, então é o mesmo para todos os amigos.
   ===================================================================== */
import { Group, InstancedMesh, CylinderGeometry, TorusGeometry, BoxGeometry, Matrix4, Vector3, Color, MeshStandardMaterial } from "three";
import { Partida } from "cj/Partida"; import { Modelo, metal, liso, laca, madeira } from "cj/Modelar";
const { PI, sin, cos } = Math, R = 6.6, H = 8.8, N = 10, VOLTA = 70, PISO = -1.95, v = new Vector3(), M = new Matrix4(), CORES = [0xb8402e, 0xd9a13a, 0x2f7a6a, 0x34588a, 0xd8cfb8];
export class Roda extends Partida {
    static id = "roda"; static nome = "Roda-gigante"; static icone = "🎡"; static descricao = "Suba e veja o parque inteiro lá de cima."; static cor = 0x9a2f26; static area = { x0: -4.6, x1: 4.6, z0: -2.2, z1: 2.6 }; static limite = 1; static lugar = [0, 0];
    static mini() { const g = new Group(), m = new Modelo(), f = metal(0xb8bcc2, .3); m.peca(f, new TorusGeometry(1, .05, 8, 40)); for (let i = 0; i < 5; i++) m.peca(f, new CylinderGeometry(.02, .02, 2, 6), 0, 0, 0, 0, 0, i * PI / 5); m.pronto(g); for (let i = 0; i < N; i++) { const q = new Modelo(); q.caixa(laca(CORES[i % 5]), sin(i * PI / 5), cos(i * PI / 5) - .14, 0, .26, .24, .3, .05); q.pronto(g); } const p = new Modelo(), a = laca(0x9a2f26); for (const s of [-1, 1]) for (const z of [-.2, .2]) p.caixa(a, s * .34, -.62, z, .06, 1.35, .06, .01, 0, 0, s * .5); p.pronto(g); return g; }
    convite() { return "Subir na roda-gigante"; }
    get ang() { return (Date.now() / 1000 % VOLTA) / VOLTA * PI * 2; }
    lugarDe(i, a = this.ang) { const t = i * PI * 2 / N + a; return [sin(t) * R, H + cos(t) * R]; }
    async montar() {
        const m = new Modelo(), g = new Modelo(), br = laca(0xe2dccb, { roughness: .4 }), verm = laca(0x9a2f26, { roughness: .4 }), fe = metal(0x6a6f76, .4), our = metal(0xb58b45, .34), mad = madeira("#6a4426", "#24120a", { verniz: .3 });
        /* cavaletes e eixo */
        for (const z of [-1.25, 1.25]) { for (const s of [-1, 1]) { const l = Math.hypot(3.6, H), a = Math.atan2(3.6, H); m.caixa(br, s * 1.8, H / 2, z, .24, l, .2, .02, 0, 0, s * a); m.caixa(fe, s * 3.6, .08, z, .9, .16, .7, .02); } m.caixa(br, 0, H * .42, z, 4.1, .16, .14, .02); m.peca(verm, new CylinderGeometry(.42, .42, .22, 28).rotateX(PI / 2), 0, H, z); } m.peca(fe, new CylinderGeometry(.16, .16, 3, 20).rotateX(PI / 2), 0, H, 0);
        /* plataforma */
        m.caixa(mad, 0, .1, 1.5, 3, .2, 1.5, .02).caixa(mad, 0, .05, 2.4, 2, .1, .4, .02); for (const s of [-1, 1]) for (const z of [.85, 2.2]) m.caixa(our, s * 1.45, .65, z, .05, .9, .05, .01); for (const s of [-1, 1]) m.caixa(our, s * 1.45, 1.1, 1.52, .05, .05, 1.4, .01); m.pronto(this.raiz);
        for (const z of [-.86, .86]) { g.peca(br, new TorusGeometry(R, .06, 8, 90), 0, 0, z).peca(verm, new TorusGeometry(R * .55, .045, 8, 60), 0, 0, z); for (let i = 0; i < N; i++) { const a = i * PI * 2 / N; g.peca(br, new CylinderGeometry(.03, .03, R, 8).translate(0, R / 2, 0), 0, 0, z, 0, 0, -a); g.peca(fe, new CylinderGeometry(.012, .012, R * .72, 5).translate(0, R * .36, 0).rotateZ(.32).translate(0, 0, 0), sin(a + PI / N) * R * .55 * .5, cos(a + PI / N) * R * .55 * .5, z, 0, 0, -a - PI / N); } } for (let i = 0; i < N; i++) { const a = i * PI * 2 / N; g.peca(fe, new CylinderGeometry(.035, .035, 1.9, 10).rotateX(PI / 2), sin(a) * R, cos(a) * R, 0); } this.giro = g.pronto(); this.giro.position.set(0, H, 0); this.raiz.add(this.giro); this.luzes = new InstancedMesh(new BoxGeometry(.09, .09, .05), this.ml = new MeshStandardMaterial({ color: 0xffe6bc, emissive: 0xffc27a, emissiveIntensity: .3 }), 60); for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; this.luzes.setMatrixAt(i, M.makeTranslation(sin(a) * R, cos(a) * R, .94)); } this.giro.add(this.luzes);
        /* cabine: feita uma vez, desenhada dez. O ponto de cima (0, 0) é o eixo dela */
        const c = new Modelo(), cor = laca(0xffffff, { roughness: .4 }), Y = PISO; c.caixa(cor, 0, Y - .05, 0, 1.5, .1, 1.36, .03); for (const s of [-1, 1]) { c.caixa(cor, s * .73, Y + .45, 0, .05, .9, 1.36, .02).caixa(cor, 0, Y + .45, s * .66, 1.5, .9, .05, .02).caixa(our, s * .74, Y + .93, 0, .07, .05, 1.42, .015).caixa(our, 0, Y + .93, s * .67, 1.55, .05, .07, .015); for (const e of [-1, 1]) c.caixa(our, s * .72, Y + 1.3, e * .65, .045, .8, .045, .01); } c.torno(cor, [[1.12, Y + 2.02], [1.13, Y + 2.06], [.7, Y + 2.24], [.1, Y + 2.36], [0, Y + 2.36]], 0, 0, 0, 24).torno(cor, [[0, Y + 2.0], [1.1, Y + 2.0], [1.12, Y + 2.02]], 0, 0, 0, 24); for (const s of [-1, 1]) c.caixa(mad, s * .52, Y + .4, 0, .34, .05, 1.2, .01); const cab = c.pronto(); this.cabs = cab.children.map(o => { const x = new InstancedMesh(o.geometry, o.material, N); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; if (o.material === cor) for (let i = 0; i < N; i++) x.setColorAt(i, new Color(CORES[i % 5])); this.raiz.add(x); return x; });
        this.obstaculos = [[-4.1, -3, -1.7, 1.6], [3, 4.1, -1.7, 1.6], [-3, 3, -1.6, .75]]; this.pisos = [[-1.5, 1.5, .75, 2.25, .2], [-1, 1, 2.25, 2.6, .1]]; this.yaw = this.incl = 0; this.gira();
    }
    gira() { const a = this.ang; this.giro.rotation.z = -a; for (let i = 0; i < N; i++) { const [x, y] = this.lugarDe(i, a); M.makeTranslation(x, y, 0); for (const c of this.cabs) c.setMatrixAt(i, M); } for (const c of this.cabs) c.instanceMatrix.needsUpdate = true; }
    /* a cabine mais baixa que ainda está chegando */
    assento() { let m = 0, b = 9; for (let i = 0; i < N; i++) { const t = (i * PI * 2 / N + this.ang) % (PI * 2), d = Math.abs(t - PI); if (d < b) { b = d; m = i; } } if (!this.dentro || this.cab === undefined) { this.cab = m; } const [x] = this.lugarDe(this.cab); return [x, 0, PI]; }
    get chao() { return this.cab === undefined ? 0 : this.lugarDe(this.cab)[1] + PISO; }
    jogar() { this.cab = undefined; this.dentro = false; const J = this.jogo; if (J.partida || J.mao) return false; this.assento(); return super.jogar(); }
    aoComecar() { const J = this.jogo; J.jogador.preso = true; this.andou = 0; this.yaw = 0; this.incl = -.06; this.pousa = false; this.ant = null; this.leva(); J.aviso(J.emVR ? "Olhe em volta. Uma volta dura pouco mais de um minuto." : "Arraste para olhar em volta."); }
    aoSair() { const J = this.jogo; J.jogador.ir(this.paraMundo(v.set(0, .2, 1.7)), this.rumo + PI); }
    /* no VR a tela vai dentro da cabine, num canto, menor */
    telaAgora(p) { if (this.cab === undefined) return null; const [x, y] = this.lugarDe(this.cab); this.paraMundo(p.set(x + .5, y + PISO + 1.12, -.48), p); return .5; }
    acoesPartida() { return [{ texto: "Descer", faz: () => this.sair() }]; }
    dono() { let p = null; return { baixo: e => { p = [e.clientX, e.clientY]; }, move: e => { if (!p) return; this.yaw += (e.clientX - p[0]) * .005; this.incl = Math.max(-1, Math.min(.7, this.incl + (e.clientY - p[1]) * .004)); p = [e.clientX, e.clientY]; }, cima: () => { p = null; }, tecla: c => { const k = { ArrowLeft: .12, KeyA: .12, ArrowRight: -.12, KeyD: -.12 }[c]; if (k) this.yaw += k; return !!k; } }; }
    olhar() { if (this.cab === undefined) return; const [x, y] = this.lugarDe(this.cab), a = this.yaw, p = [x, y + PISO + 1.5, 0]; this.camera(p, [x + sin(a) * 4, p[1] + Math.tan(this.incl) * 4, cos(a) * 4], 40); }
    /* leva a pessoa junto com a cabine */
    leva() { const J = this.jogo, j = J.jogador, [x, y] = this.lugarDe(this.cab), p = this.paraMundo(v.set(x, y + PISO, 0)); if (J.emVR) { if (this.ant) { j.rig.position.x += p.x - this.ant.x; j.rig.position.z += p.z - this.ant.z; } j.rig.position.y = p.y; j.rig.updateMatrixWorld(true); this.ant = p.clone(); j.pos.y = p.y; } else { j.pos.copy(p); j.corpo.position.copy(p); } }
    animar(dt) {
        if (!this.cabs) return; this.gira(); this.ml.emissiveIntensity = .3 + this.jogo.cenario.k * 1.1; if (!this.dentro) return; this.leva(); this.andou += dt; if (!this.jogo.emVR) this.olhar(dt); if (this.andou > VOLTA - .5) { this.jogo.som.festa(); this.sair(); this.jogo.aviso("Fim do passeio."); }
    }
}
