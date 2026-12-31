/* abpvr — nucleo/BlocoNpc.js: transforma um NPC criado pela pessoa (Elenco.js) num bloco do baú, para pôr no mapa.
   n = { id, nome, novo, foto }. O corpo é um Boneco vestido por Aparencia, o mesmo caminho dos amigos.
   JEITOS: o que ele faz no mapa. Jeito novo = uma linha em JEITOS e o alvo dele em ir().
   Com amigos, um aparelho só decide por onde ele anda (guia: quem escolheu o jeito; sem escolha, o dono da sala) e manda o lugar aos outros: { p: [x, z, giro, velocidade] }. Também vão { j: jeito } e { r: { veste, pano } }. */
import { Group, Mesh, BoxGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from "three"; import { Bloco } from "abpvr/Bloco"; import { Boneco } from "abpvr/Boneco"; import { conferirNovo } from "abpvr/pessoa/novo"; import { aoTocar } from "abpvr/Jogo";
export const JEITOS = { parado: "Ficar parado", passeia: "Passear por perto", segue: "Seguir você" }; export const NO_MAPA = 6;
const v = new Vector3(), w = new Vector3(), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), num = (x, m) => Number.isFinite(x) && Math.abs(x) <= m;

export const blocoDeNpc = (n, jogo) => class extends Bloco {
    static id = n.id; static npc = n; static icone = "🧍"; static descricao = "NPC que você criou. No mapa, ele fica parado, passeia ou segue você."; static cor = 0x4a5560; static area = { x0: -.45, x1: .45, z0: -.45, z1: .45 }; static semPlaca = true;
    static get nome() { return n.nome; } static get foto() { return n.foto; }
    /* cada pessoa pesa uns 30 mil triângulos: no máximo seis no mapa, somando todos */
    static get limite() { return jogo && jogo.blocos ? Math.max(0, NO_MAPA - jogo.blocos.filter(b => b.classe.npc && b.classe !== this).length) : NO_MAPA; }
    static mini() { const g = new Group(), c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d"); x.fillStyle = "#39434f"; x.fillRect(0, 0, 160, 160); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; if (n.foto) { const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, 160, 160); t.needsUpdate = true; }; i.src = n.foto; } const m = new MeshBasicMaterial({ map: t, toneMapped: false }), a = new Mesh(new PlaneGeometry(.22, .22), m), b = new Mesh(new PlaneGeometry(.22, .22).rotateY(Math.PI), m); a.position.z = .011; b.position.z = -.011; g.add(new Mesh(new BoxGeometry(.25, .25, .02), new MeshStandardMaterial({ color: 0xc99a3a, roughness: .5 })), a, b); return g; }

    async montar() { this.jeito = "parado"; this.veste = {}; this.pano = {}; this.b = new Boneco(this.jogo); this.raiz.add(this.b); this.P = this.raiz.position.clone(); this.a = this.rumo; this.vel = 0; this.espera = 1; this.manda = 0; this.junta = 0; this.solido(); await this.trajar(); }
    /* o visual dele e a roupa que ganhou */
    trajar() { return this.jogo.aparencia.vestir(this.b, { v: 3, sexo: n.novo.sexo, novo: { ...n.novo, veste: this.veste, pano: this.pano } }); }
    solido() { this.paraLocal(v.set(this.P.x, 0, this.P.z), v); (this.obstaculos[0] = this.obstaculos[0] || []).splice(0, 5, v.x - .2, v.x + .2, v.z - .2, v.z + .2, 1.7); }
    guardar() { return { nome: n.nome, novo: n.novo, jeito: this.jeito, veste: this.veste, pano: this.pano }; }
    ler(d) { if (Object.hasOwn(JEITOS, d.jeito)) this.jeito = d.jeito; if (d.veste) this.porRoupa(d); }
    porRoupa(d) { const o = conferirNovo({ ...n.novo, veste: d.veste, pano: d.pano }); this.veste = o.veste; this.pano = o.pano; this.trajar().catch(e => console.warn("npc:", e)); }
    desmontar() { const b = this.b; if (b) { b.vezVestir = -1; const l = []; b.modelo.traverse(o => { if (o.isSkinnedMesh) l.push(o.skeleton); }); this.jogo.aparencia.despir(b); for (const s of l) s.dispose(); b.desmontar(); } super.desmontar(); }

    /* ---------------- com amigos ---------------- */
    get guiando() { return this.guia === undefined ? !this.jogo.amigos.visitante : this.guia === "eu"; }
    receber(m, de) { if (Object.hasOwn(JEITOS, m.j)) { this.assentar(); this.jeito = m.j; this.guia = de; this.meta = null; } if (m.r && typeof m.r === "object") this.porRoupa(m.r); if (Array.isArray(m.p) && m.p.length === 4 && num(m.p[0], 500) && num(m.p[1], 500) && num(m.p[2], 100) && num(m.p[3], 10) && !this.guiando) this.meta = m.p; }
    amigoSaiu(p) { if (this.guia === p.id) this.guia = undefined; }

    /* ---------------- andar ---------------- */
    ir(j, d) {
        if (this.jeito === "segue") { this.anda = d > (this.anda ? 1.6 : 2.3); return this.anda ? [j.x, j.z, d > 6 ? 4.2 : 1.7] : null; }
        if (this.jeito === "passeia") { if (this.alvo) { if (Math.hypot(this.alvo[0] - this.P.x, this.alvo[1] - this.P.z) > .25) return [...this.alvo, 1.1]; this.alvo = null; this.espera = 1 + Math.random() * 4; } return null; } return null;
    }
    animar(dt) {
        const J = this.jogo, j = J.jogador.pos, P = this.P, d = Math.hypot(j.x - P.x, j.z - P.z); let quer = this.a, vel = 0; if (this.jeito === "passeia" && !this.alvo && (this.espera -= dt) <= 0) { const g = Math.random() * 6.28, r = 1 + Math.random() * 3; this.alvo = [this.raiz.position.x + Math.sin(g) * r, this.raiz.position.z + Math.cos(g) * r]; this.preso = 0; }
        if (this.guiando) {
            const m = this.ir(j, d); if (m) { quer = Math.atan2(m[0] - P.x, m[1] - P.z); const falta = Math.hypot(m[0] - P.x, m[1] - P.z), passo = Math.min(falta, m[2] * dt) * Math.max(0, Math.cos(volta(quer - this.a))), x = P.x, z = P.z; P.x += Math.sin(quer) * passo; P.z += Math.cos(quer) * passo; if (Math.hypot(j.x - P.x, j.z - P.z) < .7) { P.x = x; P.z = z; } /* o próprio corpo não conta como parede */ const o = this.obstaculos; this.obstaculos = []; J.barrar(P, .25); this.obstaculos = o; const foi = Math.hypot(P.x - x, P.z - z); vel = dt > 0 ? foi / dt : 0; this.preso = foi < m[2] * dt * .25 ? (this.preso || 0) + dt : 0; if (this.preso > 1.2) { this.alvo = null; this.espera = .5; this.preso = 0; } if (this.jeito === "segue" && d > 35) { P.x = j.x + Math.sin(J.jogador.rumo) * 2; P.z = j.z + Math.cos(J.jogador.rumo) * 2; } }
            else if (d < 4.5 && !(this.jeito === "passeia" && d > 2.2)) quer = Math.atan2(j.x - P.x, j.z - P.z); else if (this.jeito === "parado") quer = this.rumo;
            if (this.amigos.length && (this.manda -= dt) <= 0) { const p = [+P.x.toFixed(2), +P.z.toFixed(2), +volta(this.a).toFixed(2), +this.vel.toFixed(1)], k = p.join(); this.manda = k === this.mandou ? 1 : .2; if (k !== this.mandou || (this.repete = !this.repete)) this.mandar({ p }); this.mandou = k; }
        } else if (this.meta) { const [x, z, g, s] = this.meta, k = 1 - Math.exp(-dt * 7); if (Math.hypot(x - P.x, z - P.z) > 5) { P.x = x; P.z = z; } P.x += (x - P.x) * k; P.z += (z - P.z) * k; quer = g; vel = s; }
        this.a += volta(quer - this.a) * (1 - Math.exp(-dt * 7)); this.vel += (vel - this.vel) * (1 - Math.exp(-dt * 9)); P.y += (J.piso(P) - P.y) * (1 - Math.exp(-dt * 14)); this.solido(); this.b.position.copy(this.paraLocal(w.copy(P), w)); this.b.rotation.y = this.a - this.rumo;
        /* de longe, mexe os ossos menos vezes por segundo */ this.junta += dt; if (d > 22 && this.junta < .1) return; this.b.animar(this.junta, this.vel < .05 ? 0 : this.vel); this.junta = 0;
    }

    /* ---------------- opções, para quem chega perto ---------------- */
    acoes() { const p = this.jogo.jogador.pos; return Math.hypot(p.x - this.P.x, p.z - this.P.z) < 1.9 ? [{ texto: n.nome, faz: () => this.abrir() }] : []; }
    /* o lugar dele no mapa passa a ser onde está agora */
    assentar() { const p = this.raiz.position; if (Math.hypot(p.x - this.P.x, p.z - this.P.z) < .3) return; p.set(this.P.x, 0, this.P.z); this.raiz.rotation.y = this.a; this.raiz.updateMatrixWorld(true); this.jogo.cenario.marcar(this.jogo.blocos); }
    escolher(k) { this.assentar(); this.jeito = k; this.guia = "eu"; this.alvo = null; this.espera = .3; this.mandar({ j: k }); this.jogo.salvar(); this.jogo.aviso(n.nome + ": " + { parado: "vai ficar aqui.", passeia: "vai passear por perto.", segue: "vai seguir você." }[k]); }
    dar(veste, pano) { this.porRoupa({ veste, pano }); this.mandar({ r: { veste: this.veste, pano: this.pano } }); this.jogo.salvar(); }
    abrir() {
        const J = this.jogo; J.painel({ nome: n.nome, faz: c => {
            const bt = (t, s, f, on) => { const b = document.createElement("button"); b.type = "button"; b.className = "opcao"; b.textContent = t; if (s) { const e = document.createElement("small"); e.textContent = s; b.append(e); } if (on !== undefined) b.setAttribute("aria-pressed", on); aoTocar(b, () => { J.painel(null); f(); }); c.append(b); };
            for (const k in JEITOS) bt(JEITOS[k], "", () => this.escolher(k), this.jeito === k); const eu = J.aparencia.eu.novo, tem = eu && eu.ligado && Object.keys(eu.veste).length; if (tem) bt("Dar uma roupa igual à minha", "Você continua com a sua", () => this.dar(eu.veste, eu.pano)); if (Object.keys(this.veste).length) bt("Tirar a roupa dele", "Fica só com a roupa de baixo", () => this.dar({}, {})); bt("Guardar no baú", "", () => J.recolher(this));
        } });
    }
};
