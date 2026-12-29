/* =====================================================================
   caixa de jogos — jogos/tabuleiro/Tabuleiro.js
   Mesa e tabuleiro de 64 casas, iguais para xadrez e dama: mover com o dedo, o mouse ou a mão, jogadas animadas, computador pensando à parte, partida guardada.
   Sozinha, a pessoa joga de brancas, do lado +z; com um amigo, o segundo a sentar joga de pretas, do outro lado. As jogadas vão por mandar({ k: "lance" }). Casa s: coluna s & 7, fileira s >> 3 (0 = a1, perto da pessoa, à esquerda).
   Quem herda define:
     R (regras), enderecoRegras (para o Worker), lances() -> [{ l, cam: [casas], com: [casas tomadas], vira, junto: [de, para] ou null }], esculpir(tipo, cor), posicao() (para o Worker), textoFim(f)
   ===================================================================== */
import { Mesh, Group, PlaneGeometry, CylinderGeometry, RingGeometry, CircleGeometry, MeshBasicMaterial, MeshPhysicalMaterial, Vector3 } from "three";
import { Mesa } from "cj/Mesa"; import { Modelo, Quadro, madeira, metal, liso, textura, suave, sorte } from "cj/Modelar";
const v = new Vector3(), TOPO = .78, L = .057, Y = TOPO + .024;

/* tabuleiro marchetado: cada casa é um pedaço de madeira com o próprio veio */
const pintar = (clara, escura) => textura(1024, 1024, (g, n) => {
    const r = sorte(40), C = n / 9, B = C / 2; g.fillStyle = "#2a1409"; g.fillRect(0, 0, n, n); g.strokeStyle = "#c9a25a"; g.lineWidth = 4; g.strokeRect(B - 10, B - 10, C * 8 + 20, C * 8 + 20);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = (x + y) % 2 ? escura : clara, X = B + x * C, Z = B + y * C; g.save(); g.beginPath(); g.rect(X, Z, C, C); g.clip(); g.fillStyle = `hsl(${c[0] + r() * 4 - 2},${c[1]}%,${c[2] + r() * 5 - 2.5}%)`; g.fillRect(X, Z, C, C); for (let i = 0; i < 46; i++) { const k = X + r() * C, a = r() * 6; g.strokeStyle = `hsl(${c[0] - 5},${c[1]}%,${c[2] - 13}%)`; g.globalAlpha = .08 + r() * .22; g.lineWidth = .6 + r() * 1.8; g.beginPath(); for (let j = 0; j <= C; j += 14) g.lineTo(k + Math.sin(j / C * 3 + a) * 5, Z + j); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = "#0006"; g.lineWidth = 1.5; g.strokeRect(X, Z, C, C); g.restore(); }
    g.fillStyle = "#e6c98a"; g.font = "bold 28px Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i < 8; i++) { const k = B + (i + .5) * C; g.fillText("abcdefgh"[i], k, n - B / 2 + 4); g.fillText(8 - i, B / 2 - 2, k); }
}, true, false);

export class Tabuleiro extends Mesa {
    static area = { x0: -.75, x1: .75, z0: -.75, z1: 1.1 }; static limite = 2; static lugar = [0, .78]; static lugarVR = [0, .62];
    constructor(jogo) { super(jogo); this.pecas = new Map(); this.mortas = []; this.voos = []; this.pre = []; this.marcas = []; this.pensando = false; this.vez = 0; this.acabou = null; this.e = this.R.novo(); this.hist = [this.R.chave(this.e)]; this.legais = this.lances(); }
    get cor() { return this.lado ? -1 : 1; }
    get s() { return this.dentro && this.lado ? -1 : 1; }
    assento() { const l = super.assento(); return this.lado ? [-l[0], -l[1], Math.PI] : l; }
    /* ---------------- aparência ---------------- */
    async montar() {
        const m = new Modelo(), nog = madeira("#5b341c", "#1f0e06", { verniz: .7 }), esc = madeira("#38200f", "#120803", { s: 31, verniz: .7 }), lat = metal(0xc79a4a, .3);
        /* mesa: tampo com moldura, saia, coluna torneada e quatro pés curvos */
        m.caixa(nog, 0, TOPO - .018, 0, 1.0, .036, .78, .012).caixa(esc, 0, TOPO - .044, 0, .95, .02, .73, .008).caixa(nog, 0, TOPO - .09, 0, .8, .08, .58, .01);
        m.torno(nog, suave([[.1, .16], [.12, .19, 1], [.075, .23], [.055, .3], [.085, .4], [.06, .5], [.05, .56], [.09, .62, 1], [.1, .64, 1], [.13, .7, 1]], 6), 0, 0, 0, 40); m.torno(lat, [[.102, .2], [.108, .205], [.108, .215], [.102, .22]], 0, -.02, 0, 40);
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); m.caixa(nog, c * .2, .155, s * .2, .34, .07, .06, .02, 0, -a, -.42).caixa(nog, c * .39, .05, s * .39, .16, .055, .062, .02, 0, -a, -.12).torno(lat, [[0, 0], [.026, .002], [.03, .012], [.022, .026], [0, .03]], c * .45, 0, s * .45, 16); }
        /* tabuleiro */
        m.caixa(esc, 0, TOPO + .011, 0, L * 9 + .03, .022, L * 9 + .03, .006).pronto(this.raiz); const t = new Mesh(new PlaneGeometry(L * 9, L * 9).rotateX(-Math.PI / 2), new MeshPhysicalMaterial({ map: pintar([34, 48, 62], [20, 48, 24]), roughness: .42, clearcoat: .7, clearcoatRoughness: .14, envMapIntensity: .7 })); t.position.y = Y - .0015; t.receiveShadow = true; this.raiz.add(t);
        this.quadro = new Quadro(.42, .1, { px: 840 }); this.quadro.position.set(0, TOPO + .06, -.345); this.quadro.rotation.x = -.3; new Modelo().caixa(esc, 0, 0, -.008, .45, .13, .014, .005).pronto(this.quadro); this.raiz.add(this.quadro);
        this.obstaculos.push([-.5, .5, -.39, .39]);
        const luz = (c, o) => new MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); this.mSel = luz(0xffd060, .55); this.mVai = luz(0x46c878, .85); this.mUlt = luz(0x5aa8f0, .32); this.gCasa = new PlaneGeometry(L * .97, L * .97).rotateX(-Math.PI / 2); this.gPonto = new CircleGeometry(L * .17, 24).rotateX(-Math.PI / 2); this.gAro = new RingGeometry(L * .36, L * .46, 32).rotateX(-Math.PI / 2);
        this.malhas = {}; this.arrumar(); this.escrever();
    }
    lugar(s, y = Y) { return new Vector3(((s & 7) - 3.5) * L, y, (3.5 - (s >> 3)) * L); }
    casaEm(x, z, folga = .5) { const c = x / L + 3.5, f = 3.5 - z / L, a = Math.round(c), b = Math.round(f); return a < 0 || a > 7 || b < 0 || b > 7 || Math.abs(c - a) > folga || Math.abs(f - b) > folga ? -1 : b * 8 + a; }
    peca(tipo, cor) { const k = tipo * cor; return (this.malhas[k] || (this.malhas[k] = this.esculpir(tipo, cor))).clone(); }
    /* coloca as peças conforme a posição atual; as que faltam vão para o lado da mesa */
    arrumar() {
        for (const o of [...this.pecas.values(), ...this.mortas]) o.m.removeFromParent(); this.pecas.clear(); this.mortas = []; this.voos = []; const falta = new Map(); for (const p of this.R.novo().c) if (p) falta.set(p, (falta.get(p) || 0) + 1);
        this.e.c.forEach((p, s) => { if (!p) return; falta.set(p, (falta.get(p) || 0) - 1); this.por(p, s); }); for (const [p, n] of falta) for (let i = 0; i < n; i++) { const o = { p, m: this.peca(Math.abs(p), Math.sign(p)) }; this.raiz.add(o.m); o.m.position.copy(this.fora(o)); }
    }
    por(p, s) { const o = { p, m: this.peca(Math.abs(p), Math.sign(p)) }; o.m.position.copy(this.lugar(s)); this.raiz.add(o.m); this.pecas.set(s, o); return o; }
    fora(o) { const n = this.mortas.filter(x => Math.sign(x.p) === Math.sign(o.p)).length, q = o.p > 0 ? -1 : 1; this.mortas.push(o); return new Vector3(q * (.325 + n % 3 * .05), TOPO, q * (.24 - Math.floor(n / 3) * .075)); }
    marcar() {
        for (const m of this.marcas) m.removeFromParent(); this.marcas = []; const poe = (g, mat, s, y) => { const o = new Mesh(g, mat); o.position.copy(this.lugar(s, Y + y)); o.renderOrder = 1; this.raiz.add(o); this.marcas.push(o); }; if (this.ultimo) for (const s of this.ultimo) poe(this.gCasa, this.mUlt, s, .0006); if (!this.pre.length || !this.dentro) return;
        poe(this.gCasa, this.mSel, this.pre[this.pre.length - 1], .001); const vi = new Set(); for (const l of this.cabem()) for (const s of new Set([l.cam[this.pre.length], l.cam[l.cam.length - 1]])) if (!vi.has(s)) { vi.add(s); poe(this.pecas.has(s) ? this.gAro : this.gPonto, this.mVai, s, .0014); }
    }
    escrever() {
        const J = this.jogo, meu = this.dentro && this.e.v === this.cor, l = this.e.v > 0 ? 0 : 1, quem = this.nomeDo(l), alguem = this.dentro || this.cadeiras.some(Boolean); this.quadro.visible = this.s > 0; this.quadro.escrever([this.acabou ? this.acabou.curto : !alguem ? this.hist.length > 1 ? "PARTIDA GUARDADA" : this.classe.nome.toUpperCase() : meu ? this.aviso() || "SUA VEZ" : quem === "Computador" ? "COMPUTADOR PENSANDO" : "VEZ DE " + quem.toUpperCase()]);
        if (this.dentro) J.placar({ titulo: this.acabou ? this.acabou.t : (meu ? "Sua vez, de " + (l ? "pretas" : "brancas") : "Vez de " + (quem === "Computador" ? "computador" : quem)).replace("Vez de computador", "Vez do computador") + (this.aviso() ? " · " + this.aviso().toLowerCase() : ""), celas: this.rival ? [0, 1].map(i => ({ m: i ? "Pretas" : "Brancas", t: this.nomeDo(i), agora: i === l && !this.acabou })) : [] });
    }
    /* o lado que acabou de jogar venceu: [texto, curto, venceu] */
    vitoria(como) { const l = this.e.v < 0 ? 0 : 1, n = this.nomeDo(l); return n === "Você" ? { t: como + "Você venceu!", curto: "VOCÊ VENCEU!", venceu: true } : { t: como + (n === "Computador" ? "O computador" : n) + " venceu.", curto: "FIM DE JOGO" }; }
    aviso() { return ""; }

    /* ---------------- partida ---------------- */
    aoComecar() { if (this.acabou && !this.rival) this.zerar(); this.jogo.aviso(this.jogo.emVR ? "Pegue uma peça sua com a pinça e solte na casa. Também dá para apontar." : "Toque na peça e depois na casa. Você joga de " + (this.lado ? "pretas." : "brancas.")); this.escrever(); this.marcar(); this.computador(); }
    aoSair() { this.vez++; this.pensando = false; this.pre = []; this.seg = null; this.acabarVoos(); this.arrumar(); this.marcar(); this.escrever(); }
    zerar() { this.vez++; this.pensando = false; this.e = this.R.novo(); this.hist = [this.R.chave(this.e)]; this.legais = this.lances(); this.acabou = this.ultimo = null; this.pre = []; this.seg = null; this.arrumar(); this.marcar(); this.escrever(); this.jogo.salvar(); }
    nova() { this.zerar(); this.mandar({ k: "nova" }); this.jogo.aviso("Partida nova."); this.computador(); if (!this.dentro) this.jogar(); }
    acoesPartida() { return this.acabou ? [{ texto: "Jogar de novo", faz: () => this.nova() }] : []; }
    opcoes() { return [{ texto: this.textoNivel(), faz: () => this.trocarNivel() }, { texto: "Partida nova", faz: () => this.nova() }]; }
    get minha() { return this.dentro && this.e.v === this.cor && !this.acabou && !this.voos.length; }
    /* lances que combinam com o caminho já escolhido */
    cabem() { const k = this.pre; return this.legais.filter(l => k.every((s, i) => l.cam[i] === s)); }
    /* tocou na casa s; devolve true se virou jogada ou seleção */
    tocar(s) {
        if (!this.minha || s < 0) return false; if (this.pre.length) {
            const n = this.pre.length, c = this.cabem(), fim = c.filter(l => l.cam[l.cam.length - 1] === s), prox = c.filter(l => l.cam[n] === s); if (fim.length === 1 || fim.length && fim.every(l => l.cam.length === n + 1)) { this.fazer(fim[0]); return true; }
            if (prox.length) { this.pre.push(s); if (prox.length === 1) { this.pre.pop(); this.fazer(prox[0]); } else { const o = this.pecas.get(this.pre[0]); if (o) o.m.position.copy(this.lugar(s)); this.marcar(); } return true; } if (fim.length) { this.fazer(fim[0]); return true; }
        }
        const antes = this.pre[0], o = this.pecas.get(antes); if (o) o.m.position.copy(this.lugar(antes)); this.pre = []; if (s !== antes && this.e.c[s] * this.cor > 0) { if (this.legais.some(l => l.cam[0] === s)) { this.pre = [s]; this.jogo.som.clique(); } else this.jogo.aviso(this.presa()); } this.marcar(); return !!this.pre.length;
    }
    presa() { return "Esta peça não tem jogada agora."; }
    fazer(l, deFora) {
        if (!deFora) this.mandar({ k: "lance", l: l.l, antes: this.R.chave(this.e), v: this.e.v });
        const n = Math.max(1, this.pre.length), eu = this.dentro && !deFora && this.e.v === this.cor, a = l.cam[0], b = l.cam[l.cam.length - 1], o = this.pecas.get(a), J = this.jogo; this.pre = []; this.seg = null; this.pecas.delete(a); const alvo = l.com.map(s => { const x = this.pecas.get(s); this.pecas.delete(s); return x; }).filter(Boolean); this.pecas.set(b, o); this.R.fazer(this.e, l.l); o.p = this.e.c[b];
        const pts = [o.m.position.clone(), ...l.cam.slice(eu ? n : 1).map(s => this.lugar(s))]; this.voar(o.m, pts, () => { J.som.estalo(1.2); if (l.vira) { const p = o.m.position.clone(); o.m.removeFromParent(); o.m = this.peca(Math.abs(o.p), Math.sign(o.p)); o.m.position.copy(p); this.raiz.add(o.m); J.som.nota(520, 1040, .3, "triangle", .1); } });
        alvo.forEach((x, i) => this.voar(x.m, [x.m.position.clone(), this.fora(x)], null, .22 + i * .08)); if (l.junto) { const t = this.pecas.get(l.junto[0]); this.pecas.delete(l.junto[0]); this.pecas.set(l.junto[1], t); this.voar(t.m, [t.m.position.clone(), this.lugar(l.junto[1])], null, .2); }
        this.ultimo = [a, b]; this.hist.push(this.R.chave(this.e)); this.legais = this.lances(); const f = this.R.fim(this.e, this.hist); if (f) { this.acabou = this.textoFim(f); J.aviso(this.acabou.t); if (this.acabou.venceu) J.som.festa(); }
        J.salvar(); this.marcar(); this.escrever(); this.computador();
    }
    /* amigos: a mesma jogada em todos os aparelhos; se a posição não bate, pede a do outro */
    jogada(m, de) {
        if (m.k === "nova") { this.zerar(); return this.jogo.aviso("Partida nova."); } if (m.k !== "lance") return; this.acabarVoos(); const l = m.antes === this.R.chave(this.e) && this.lances(true).find(l => this.mesmo(l.l, m.l)); if (!l) return this.mandar({ k: "quero" }, de); if (this.seg || this.pre.length) { this.pre = []; this.seg = null; } this.fazer(l, true);
    }
    situacao() { return this.guardar(); }
    porSituacao(d) { this.vez++; this.pensando = false; this.pronta = null; this.pre = []; const n = this.nivel; this.ler(d); this.nivel = n; this.ultimo = null; this.marcar(); }
    mudouRival() { this.vez++; this.pensando = false; this.pronta = null; this.escrever(); this.computador(); }
    voar(m, pts, fim, espera = 0) { this.voos.push({ m, pts, t: -espera, dur: .32 * (pts.length - 1) + .06, fim }); }
    acabarVoos() { const l = this.voos; this.voos = []; for (const o of l) { o.m.position.copy(o.pts[o.pts.length - 1]); if (o.fim) o.fim(); } }
    /* o computador pensa num Worker, para o jogo não travar */
    async computador() {
        if (!this.comanda || this.acabou || this.e.v === this.cor || this.pensando) return; const id = ++this.vez; this.pensando = true; const [r] = await Promise.all([this.pensar(), new Promise(ok => setTimeout(ok, 900))]); if (id !== this.vez || !this.comanda) return; this.pensando = false; if (r) this.pronta = r;
    }
    pensar() {
        const d = this.posicao(); return new Promise(ok => {
            const aqui = () => ok(this.R.pensar(this.e, this.nivel, this.hist)); try { if (!this.wk) this.wk = new Worker(this.enderecoRegras); const id = this.pid = (this.pid || 0) + 1, w = this.wk; w.onmessage = e => { if (e.data.id === id) ok(e.data.r); }; w.onerror = () => { w.terminate(); this.wk = null; aqui(); }; w.postMessage({ id, ...d, nivel: this.nivel, hist: this.hist }); } catch (e) { aqui(); }
        });
    }
    desmontar() { this.vez++; if (this.wk) this.wk.terminate(); super.desmontar(); for (const k in this.malhas) this.malhas[k].traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }

    /* ---------------- tela, teclado e mão ---------------- */
    dono() { let g = null; return { baixo: e => { g = [e.clientX, e.clientY]; }, move() { }, cima: e => { if (!g || e.type !== "pointerup" || Math.hypot(e.clientX - g[0], e.clientY - g[1]) > 24) return; const p = this.noPlano(e, Y + .012); if (p) this.tocar(this.casaEm(p.x, p.z)); }, tecla: () => false }; }
    olhar() { const d = Math.max(.72, this.distancia(.62, .5) * 1.06); this.camera([0, TOPO + d * .83, this.s * (d * .56 + .02)], [0, TOPO, .0], 6); }
    maoNaMesa(h) { const p = this.paraLocal(h.pinca, new Vector3()); return Math.abs(p.x) < .34 && Math.abs(p.z) < .34 && p.y > TOPO - .05 && p.y < TOPO + .2 ? p : null; }
    raioMao(h) { if (!this.minha || this.maoNaMesa(h)) return null; const p = this.raioNoPlano(h.origem, h.aponta, Y); return p && p.d < 1.6 && this.casaEm(p.x, p.z) >= 0 ? p : null; }
    apontado(h) { const p = this.jogo.emVR && this.raioMao(h); return p ? p.d : null; }
    pegar(h) {
        if (!this.minha || !this.jogo.emVR) return null; const p = this.maoNaMesa(h); if (!p) { const r = this.raioMao(h); if (r) this.tocar(this.casaEm(r.x, r.z)); return null; }
        let m = null, d = .045; for (const [s, o] of this.pecas) { if (o.p * this.cor < 0) continue; const k = Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z); if (k < d) { d = k; m = s; } } if (m === null) return null; const meio = this.pre.length > 1 && this.pre[0] === m; if (!meio) { this.pre = []; if (!this.tocar(m)) return null; }
        const o = this.pecas.get(m), volta = o.m.position.clone(); this.seg = o; return { mexer: () => { this.paraLocal(h.pinca, o.m.position); o.m.position.y -= .045; }, perdeu: () => { this.seg = null; o.m.position.copy(volta); }, soltar: () => { this.seg = null; const s = this.casaEm(o.m.position.x, o.m.position.z, .6); if (s === m && !meio) { o.m.position.copy(volta); return; } const n = this.pre.slice(); if (!this.tocar(s) || this.pre[0] !== undefined && this.pre[0] !== m) { this.pre = n; o.m.position.copy(volta); this.marcar(); this.jogo.aviso("Não dá para ir para aí."); } } };
    }
    animar(dt) {
        this.vigiar(dt); if (this.pronta && !this.voos.length) { const r = this.pronta; this.pronta = null; const l = this.comanda && this.e.v !== this.cor && this.lances(true).find(l => this.mesmo(l.l, r.lance)); if (l) this.fazer(l); }
        for (const o of this.voos.slice()) { o.t += dt; if (o.t < 0) continue; const n = o.pts.length - 1, k = Math.min(1, o.t / o.dur) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i, s = f * f * (3 - 2 * f); o.m.position.lerpVectors(o.pts[i], o.pts[i + 1], s); o.m.position.y += Math.sin(f * Math.PI) * .055; if (o.t >= o.dur) { this.voos.splice(this.voos.indexOf(o), 1); o.m.position.copy(o.pts[n]); if (o.fim) o.fim(); } }
    }
    guardar() { return { nivel: this.nivel, e: { c: [...this.e.c], ...Object.fromEntries(Object.entries(this.e).filter(([k]) => k !== "c")) }, hist: this.hist.slice(-120) }; }
    ler(d) { this.lerNivel(d); if (!d.e || !Array.isArray(d.e.c) || d.e.c.length !== 64) return; try { const e = { ...d.e, c: Int8Array.from(d.e.c) }, antes = this.e; this.e = e; try { this.legais = this.lances(); this.hist = Array.isArray(d.hist) && d.hist.length ? d.hist.map(String) : [this.R.chave(e)]; const f = this.R.fim(e, this.hist); this.acabou = f ? this.textoFim(f) : null; } catch (x) { this.e = antes; this.legais = this.lances(); } } finally { this.arrumar(); this.escrever(); } }
}
export { L as CASA };
