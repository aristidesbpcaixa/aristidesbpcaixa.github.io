/* =====================================================================
   kit — blocos/cinema/Cinema.js
   Cinema ao ar livre: palco, telão com cortinas de veludo, poltronas de couro, caixas de som e projetor.
   Passa vídeo, música e imagem do aparelho (só enquanto o jogo está aberto; nada é enviado), de um endereço direto, e filmes livres da busca (filmes.js).
   No VR: botões no poste ao lado da poltrona. Sites (Netflix, YouTube) não aparecem num telão: o navegador não deixa.
   ===================================================================== */
import { Mesh, Group, PlaneGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ExtrudeGeometry, Shape, MeshBasicMaterial, CanvasTexture, VideoTexture, SRGBColorSpace, DoubleSide, MathUtils } from "three";
import { Partida } from "kit/Partida"; import { aoTocar } from "kit/Jogo"; import { Modelo, madeira, metal, liso, couro, veludo } from "kit/Modelar"; import { buscar, endereco, doEndereco, tipoDe } from "kit/cinema/filmes";
const { clamp } = MathUtils, { PI } = Math, TL = 4.8, TA = 2.7, TY = 2.2, TZ = -4.62, FILAS = [[-.55, 0], [.75, .2]], tempo = s => { s = Math.max(0, s | 0); const p = n => String(n).padStart(2, "0"), h = s / 3600 | 0; return (h ? h + ":" + p((s / 60 | 0) % 60) : (s / 60 | 0)) + ":" + p(s % 60); };

/* poltrona: assento e encosto estofados com gomos, braços de madeira com porta-copo e base de ferro. Virada para -z */
function poltrona(m, M, x, y, z) {
    const c = (mat, a, b, d, l, h, p, r, rx = 0) => m.caixa(mat, x + a, y + b, z + d, l, h, p, r, rx); c(M.cou, 0, .4, -.02, .5, .13, .52, .055, .05); c(M.cou, 0, .45, -.06, .44, .08, .42, .04, .05); for (let i = 0; i < 3; i++) c(M.cou, (i - 1) * .165, .76, .235, .172, .56, .13, .055, .17); c(M.cou, 0, 1.07, .285, .42, .16, .13, .06, .17); c(M.pre, 0, .74, .3, .52, .62, .045, .02, .17);
    for (const s of [-1, 1]) { c(M.pre, s * .3, .33, .03, .075, .5, .5, .02); c(M.mad, s * .3, .605, .0, .105, .04, .5, .018); m.peca(M.lat, new TorusGeometry(.036, .005, 8, 24), x + s * .3, y + .627, z - .17, PI / 2).peca(M.fun, new CylinderGeometry(.034, .034, .004, 20), x + s * .3, y + .6265, z - .17); c(M.fer, s * .3, .04, .03, .08, .08, .54, .01); }
}
/* pano com dobras, preso em cima; abre encolhendo para o lado */
function cortina(l, a, mat) { const g = new PlaneGeometry(l, a, 150, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = .5 - p.getY(i) / a; p.setZ(i, Math.sin(x * 26 + Math.sin(x * 5) * 1.6) * (.045 + k * .03) + Math.sin(x * 61) * .008); } g.computeVertexNormals(); const o = new Mesh(g, mat); o.castShadow = o.receiveShadow = true; return o; }
function projetor(M, s = 1) { const m = new Modelo(); m.caixa(M.fer, 0, 0, 0, .2, .3, .42, .03).caixa(M.lat, 0, .16, 0, .17, .02, .36, .006); m.torno(M.lat, [[.0, 0], [.055, 0], [.055, .05], [.045, .055], [.045, .1], [.052, .105], [.052, .13], [.04, .13]], 0, .02, -.2, 28, -PI / 2).peca(M.vid, new SphereGeometry(.04, 20, 10, 0, 7, 0, .8), 0, .02, -.29, -PI / 2); for (const [y, z] of [[.4, .16], [.36, -.17]]) { for (const x of [.04, .075]) m.peca(M.pre, new TorusGeometry(.155, .008, 8, 36), x, y, z, 0, PI / 2).peca(M.pre, new TorusGeometry(.045, .012, 8, 24), x, y, z, 0, PI / 2); m.peca(M.fun, new CylinderGeometry(.13, .13, .028, 32), .057, y, z, 0, 0, PI / 2); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; for (const x of [.04, .075]) m.caixa(M.pre, x, y + Math.cos(a) * .1, z + Math.sin(a) * .1, .006, .11, .02, .002, a); } } return m; }

export class Cinema extends Partida {
    static id = "cinema"; static nome = "Cinema"; static icone = "🎬"; static descricao = "Telão com cortinas e poltronas. Seus vídeos, músicas e filmes livres."; static cor = 0x7a1420; static area = { x0: -3.3, x1: 3.3, z0: -5.3, z1: 2.3 }; static limite = 1; static lugar = [.36, -.55]; static lugarVR = [0, -1.25];
    static mini() { const M = Cinema.mats(); return projetor(M).pronto(); }
    static mats() { return { fer: metal(0x34383e, .45), lat: metal(0xc79a4a, .28), pre: liso(0x15171a, .55), fun: liso(0x060607, .9), vid: liso(0x7fa8c8, .05, { metalness: .6 }) }; }
    constructor(jogo) {
        super(jogo); this.fila = []; this.n = -1; this.vol = .8; this.k = 0; this.id = 0; this.atual = null; this.estado = "Escolha o que passar."; this.achados = []; this.termo = ""; const V = this.video = document.createElement("video"); V.crossOrigin = "anonymous"; V.playsInline = true; V.preload = "auto";
        V.addEventListener("ended", () => { if (this.n < this.fila.length - 1) this.pular(1); else { this.dizer("Terminou: " + (this.atual ? this.atual.nome : "")); this.cartaz("Fim", "Escolha outro filme"); } }); V.addEventListener("loadedmetadata", () => { if (V.videoWidth) this.ajustar(V.videoWidth / V.videoHeight); });
    }
    get ocupado() { return this.dentro; }
    convite() { return "Sentar no cinema"; }
    async montar() {
        const M = { ...Cinema.mats(), mad: madeira("#4a2614", "#180a04", { verniz: .8 }), pis: madeira("#7a5230", "#3a200f", { claro: "#a87a4c", verniz: .25, aspero: .6 }), esc: madeira("#24120a", "#0c0503", { s: 19 }), cou: couro(0x5e1218) }, vel = veludo(0x6e0c16), m = new Modelo(); vel.side = DoubleSide;
        /* palco, degraus e moldura do telão */
        m.caixa(M.pis, 0, .15, -4.55, 6.4, .3, 1.3, .015).caixa(M.esc, 0, .15, -3.89, 6.44, .24, .03, .008); const h = 4.0; for (const s of [-1, 1]) { m.caixa(M.mad, s * 2.82, .3 + h / 2, -4.55, .34, h, .3, .03).caixa(M.lat, s * 2.82, .42, -4.55, .37, .03, .33, .008).caixa(M.lat, s * 2.82, 4.0, -4.55, .37, .03, .33, .008); m.caixa(M.mad, s * 2.95, 1.6, -5.05, .1, 3.2, .1, .01, .22); }
        m.caixa(M.mad, 0, 4.34, -4.55, 6.1, .34, .36, .03).caixa(M.lat, 0, 4.2, -4.36, 6.1, .025, .02, .006).caixa(M.lat, 0, 4.48, -4.36, 6.1, .025, .02, .006).caixa(M.pre, 0, TY, TZ - .05, TL + .24, TA + .24, .08, .02).caixa(M.esc, 0, 2.2, -4.78, 5.4, 3.9, .04, .01);
        const san = cortina(5.36, .46, vel); san.position.set(0, 3.98, -4.31); this.raiz.add(san); m.peca(M.lat, new CylinderGeometry(.018, .018, 5.4, 14), 0, 4.12, -4.42, 0, 0, PI / 2);
        /* caixas de som */
        for (const s of [-1, 1]) { const x = s * 2.75; m.caixa(M.esc, x, .75, -3.98 + .0, .46, .9, .02, .01); } for (const s of [-1, 1]) { const x = s * 3.02, z = -3.6; m.caixa(M.esc, x, .62, z, .42, 1.24, .4, .02); for (const [y, r] of [[.38, .15], [.76, .12], [1.04, .05]]) { m.peca(M.fer, new TorusGeometry(r, .012, 10, 36), x, y, z + .205).torno(M.pre, [[0, -.02], [r * .3, -.012], [r * .34, -.045], [r * .86, -.008], [r * .93, .006], [r, 0]], x, y, z + .2, 32, PI / 2); } }
        /* piso, fileira de trás mais alta e poltronas */
        m.caixa(M.pis, 0, .012, .1, 5.0, .024, 2.3, .008).caixa(M.pis, 0, .1, 1.0, 5.0, .2, 1.2, .015).caixa(M.lat, 0, .195, .405, 4.96, .014, .02, .004); for (const [z, y] of FILAS) for (const x of [-1.65, -.99, .99, 1.65].concat(z < 0 ? [-.33, .33] : [])) poltrona(m, M, x, y + .02, z);
        /* projetor no tripé, ao lado da fileira de trás: no corredor ele tapava o telão no celular */ const PX = -2.27, PZ = 1.1;
        const pr = projetor(M).pronto(); pr.position.set(PX, 1.42, PZ); pr.rotation.y = Math.atan2(PX, PZ - TZ); this.raiz.add(pr); m.peca(M.fer, new CylinderGeometry(.03, .03, .2, 14), PX, 1.17, PZ); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; m.peca(M.mad, new CylinderGeometry(.013, .018, 1.02, 10), PX + Math.sin(a) * .17, .66, PZ + Math.cos(a) * .17, .34 * Math.cos(a), 0, -.34 * Math.sin(a)); } m.pronto(this.raiz);
        /* telão: imagem com luz própria */
        this.tela = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); this.tela.position.set(0, TY, TZ); this.raiz.add(this.tela); const pr2 = new Mesh(new PlaneGeometry(TL, TA), new MeshBasicMaterial({ color: 0x050506 })); pr2.position.set(0, TY, TZ - .004); this.raiz.add(pr2); this.c = document.createElement("canvas"); this.c.width = 1280; this.c.height = 720; this.tc = new CanvasTexture(this.c); this.tc.colorSpace = SRGBColorSpace; this.tv = new VideoTexture(this.video); this.tv.colorSpace = SRGBColorSpace;
        this.panos = [-1, 1].map(s => { const o = cortina(2.7, 3.72, vel); o.geometry.translate(-s * 1.35, 0, 0); o.position.set(s * 2.68, 2.17, -4.44); this.raiz.add(o); return o; });
        const l = this.posteJogo(2.35, -1.45, [["TOCAR", () => this.pausar()], ["PRÓXIMO", () => this.pular(1)], ["FILMES LIVRES", () => this.livres()]], -.7); this.bTocar = l[0]; const w = this.poste(-2.35, -1.45, [["SOM +", () => this.volume(.1)], ["SOM −", () => this.volume(-.1)]], .7); this.bJogar.mudar("SENTAR");
        this.obstaculos.push([-3.25, 3.25, -5.2, -3.85], [-3.3, -2.8, -3.9, -3.35], [2.8, 3.3, -3.9, -3.35], [-2.0, -.64, -.85, -.2], [.64, 2.0, -.85, -.2], [-.64, .64, -.6, -.2], [-2.0, -.64, .5, 1.1], [.64, 2.0, .5, 1.1], [-2.5, -2.05, .9, 1.3]); this.pisos = [[-2.5, 2.5, .42, 1.6, .2], [-2.5, 2.5, -1.05, .42, .024]]; this.cartaz("Cinema", "Sente numa poltrona e escolha o filme");
    }
    cartaz(t, linha) { const g = this.c.getContext("2d"), d = g.createRadialGradient(640, 330, 40, 640, 360, 780); d.addColorStop(0, "#4a1420"); d.addColorStop(1, "#0b0508"); g.fillStyle = d; g.fillRect(0, 0, 1280, 720); g.textAlign = "center"; g.fillStyle = "#f0c86a"; g.font = "bold 84px Georgia,serif"; g.fillText(t, 640, 350, 1160); g.fillStyle = "#efe6d2"; g.font = "40px Georgia,serif"; g.fillText(linha, 640, 430, 1160); this.tc.needsUpdate = true; this.usar(this.tc, 16 / 9); }
    usar(t, prop) { const m = this.tela.material; if (m.map !== t) { m.map = t; m.needsUpdate = true; } this.ajustar(prop); }
    ajustar(p) { const w = Math.min(TL, TA * p); this.tela.scale.set(w, w / p, 1); }
    dizer(t) { this.estado = t; const e = this.elEstado; if (e && e.isConnected) e.textContent = t; if (this.dentro) this.jogo.placar({ titulo: t, celas: [] }); }

    /* ---------------- tocar ---------------- */
    soltar() { const V = this.video; V.pause(); V.removeAttribute("src"); V.load(); if (this.url) URL.revokeObjectURL(this.url); this.url = null; this.atual = null; }
    async passar(i) {
        const f = this.fila[i]; if (!f) return; const id = ++this.id; this.n = i; this.soltar(); this.atual = f; this.cartaz(f.nome, "Carregando…"); this.dizer("Carregando: " + f.nome); this.listar();
        try {
            const u = f.arquivo ? this.url = URL.createObjectURL(f.arquivo) : await endereco(f); if (id !== this.id) return;
            if (f.tipo === "imagem") { const im = new Image(); im.crossOrigin = "anonymous"; im.src = u; await im.decode(); if (id !== this.id) return; const g = this.c.getContext("2d"), k = Math.min(1280 / im.naturalWidth, 720 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.fillStyle = "#000"; g.fillRect(0, 0, 1280, 720); g.drawImage(im, 640 - w / 2, 360 - h / 2, w, h); this.tc.needsUpdate = true; this.usar(this.tc, 16 / 9); }
            else { this.video.src = u; if (f.tipo === "som") this.cartaz(f.nome, "Tocando música"); await this.video.play(); if (id !== this.id) return; if (f.tipo === "video") this.usar(this.tv, this.video.videoWidth / this.video.videoHeight || 16 / 9); } this.dizer("Na tela: " + f.nome);
        } catch (e) { if (id !== this.id || e.name === "AbortError") return; if (e.name === "NotAllowedError") return this.dizer("Toque em Tocar para começar: " + f.nome); console.warn("Cinema:", e.message); this.soltar(); const t = f.arquivo ? "O navegador não abre este formato. MP4 (H.264) e WebM funcionam." : f.acervo ? e.message : "O endereço não abriu, ou o site não deixa usar o vídeo aqui."; this.cartaz("Não deu para mostrar", f.nome); this.dizer(t); this.jogo.aviso(t); }
    }
    pausar() { const V = this.video; if (!this.atual || this.atual.tipo === "imagem") return this.fila.length ? this.passar(Math.max(0, this.n)) : this.livres(); if (!V.src) return this.passar(this.n); if (V.paused) V.play().then(() => { if (this.atual && this.atual.tipo === "video") this.usar(this.tv, V.videoWidth / V.videoHeight || 16 / 9); this.dizer("Na tela: " + this.atual.nome); }).catch(() => this.dizer("Não deu para tocar.")); else V.pause(); }
    pular(d) { const i = this.n + d; if (this.fila[i]) this.passar(i); else if (!this.fila.length) this.livres(); else this.jogo.aviso(d > 0 ? "Este é o último da lista." : "Este é o primeiro da lista."); }
    volume(d) { this.vol = clamp(Math.round((this.vol + d) * 10) / 10, 0, 1); this.jogo.aviso("Som em " + Math.round(this.vol * 100) + "%."); this.jogo.salvar(); }
    async procurar(q) { this.dizer("Procurando…"); const id = this.idB = (this.idB || 0) + 1; try { const l = await buscar(q); if (id !== this.idB) return []; this.achados = l; this.dizer(l.length ? l.length + (l.length > 1 ? " filmes encontrados." : " filme encontrado.") : "Nada encontrado. Tente outro nome, ou em inglês."); this.listar(); return l; } catch (e) { if (id === this.idB) this.dizer("Não deu para procurar: " + (e.name === "TimeoutError" ? "o site demorou demais." : e.message)); return []; } }
    /* sem precisar escrever nada: serve para o VR */
    async livres() { this.jogo.aviso("Procurando filmes livres…"); const l = await this.procurar("chaplin OR keaton OR cartoon"); if (!l.length) return this.jogo.aviso(this.estado); this.fila = l.slice(); this.passar(0); }

    /* ---------------- escolher (celular e PC) ---------------- */
    escolher() {
        this.jogo.painel({ nome: "Cinema", faz: cx => {
            const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, pai, c) => { const b = el("button", c, x, pai); b.type = "button"; aoTocar(b, f); return b; }; this.elEstado = el("p", "nota", this.estado); this.elEstado.setAttribute("role", "status");
            const p = this.elPonto = el("input"); p.type = "range"; p.min = 0; p.max = 1000; p.value = 0; p.setAttribute("aria-label", "Ponto do filme"); p.oninput = () => { const d = this.video.duration; if (isFinite(d)) this.video.currentTime = p.value / 1000 * d; }; const l = el("div", "linha"); bt("Anterior", () => this.pular(-1), l); this.elToca = bt("Tocar", () => this.pausar(), l); bt("Próximo", () => this.pular(1), l); const s = el("div", "linha"); bt("Som −", () => this.volume(-.1), s); bt("Som +", () => this.volume(.1), s);
            el("h3", "", "Do seu aparelho"); const arq = el("input"); arq.type = "file"; arq.multiple = true; arq.accept = "video/*,audio/*,image/*"; arq.hidden = true; arq.onchange = () => { const l = [...arq.files].map(f => ({ nome: f.name.replace(/\.\w+$/, ""), tipo: tipoDe(f.type, f.name), arquivo: f })).filter(f => f.tipo); arq.value = ""; if (!l.length) return this.dizer("Escolha vídeos, músicas ou imagens."); this.fila = l; this.passar(0); }; bt("Escolher vídeos, músicas ou imagens", () => arq.click(), cx, "opcao");
            el("h3", "", "Filmes livres ou endereço de um vídeo"); const f = el("form", "linha"), i = el("input", "", "", f); i.type = "text"; i.placeholder = "Chaplin, desenho, ou https://…"; i.value = this.termo; i.setAttribute("aria-label", "Nome do filme ou endereço"); const ir = el("button", "jogar", "Procurar", f); ir.type = "submit"; f.onsubmit = e => { e.preventDefault(); this.termo = i.value; const d = doEndereco(i.value); if (d) { this.fila = [d]; this.passar(0); } else if (i.value.trim()) this.procurar(i.value); }; this.elLista = el("div"); this.listar();
        } });
    }
    listar() { const cx = this.elLista; if (!cx || !cx.isConnected) return; cx.textContent = ""; const l = this.achados.length ? this.achados : this.fila; l.forEach((f, i) => { const b = document.createElement("button"), s = document.createElement("small"); b.type = "button"; b.className = "opcao"; b.textContent = f.nome; s.textContent = f.de || "Seu arquivo"; b.append(s); b.setAttribute("aria-pressed", f === this.atual); aoTocar(b, () => { this.fila = l.slice(); this.passar(i); this.jogo.painel(null); }); cx.append(b); }); }
    acoesPartida() { const toca = this.atual && !this.video.paused; return [{ texto: "Escolher filme", faz: () => this.escolher() }, ...(this.atual && this.atual.tipo !== "imagem" ? [{ texto: toca ? "Pausar" : "Tocar", faz: () => this.pausar() }] : [])]; }

    /* ---------------- partida = estar sentado ---------------- */
    aoComecar() { this.bJogar.mudar("SAIR"); this.dizer(this.estado); if (this.jogo.emVR) this.jogo.aviso("FILMES LIVRES procura e já começa. Para os seus vídeos, escolha antes de entrar no VR."); else if (!this.atual) this.escolher(); }
    aoSair() { this.bJogar.mudar("SENTAR"); }
    olhar() { const ret = this.jogo.camera.aspect < 1, d = Math.max(ret ? 5.2 : 4.6, this.distancia(TL * 1.12, TA * 1.35)); this.camera([ret ? 0 : .33, ret ? 1.9 : 1.5, Math.min(TZ + d, 6)], [0, TY - .1, TZ], 5); }
    dono() { return { baixo() { }, move() { }, cima() { }, tecla: k => { if (k !== "Space") return false; this.pausar(); return true; } }; }
    animar(dt) {
        this.vigiar(dt); const V = this.video, abre = this.dentro || !!this.atual; this.k += ((abre ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 1.8)); for (const p of this.panos) p.scale.x = 1 - .84 * this.k; const d = Math.max(0, this.jogo.jogador.pos.distanceTo(this.raiz.position) - 5), v = clamp(this.vol / (1 + d * d * .03), 0, 1); if (Math.abs(V.volume - v) > .01) V.volume = v;
        const toca = !!this.atual && !V.paused; if (toca !== this.tocava) { this.tocava = toca; this.bTocar.mudar(toca ? "PAUSAR" : "TOCAR"); if (this.elToca) this.elToca.textContent = toca ? "Pausar" : "Tocar"; } this.rel = (this.rel || 0) - dt; if (this.rel <= 0) { this.rel = .5; const p = this.elPonto; if (p && p.isConnected && isFinite(V.duration) && document.activeElement !== p) { p.value = Math.round(V.currentTime / V.duration * 1000); p.title = tempo(V.currentTime) + " / " + tempo(V.duration); } }
    }
    desmontar() { this.id++; this.soltar(); this.tc.dispose(); this.tv.dispose(); super.desmontar(); }
    guardar() { return { vol: this.vol }; }
    ler(d) { if (Number.isFinite(d.vol)) this.vol = clamp(d.vol, 0, 1); }
}
