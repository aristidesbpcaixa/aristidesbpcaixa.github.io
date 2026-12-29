/* =====================================================================
   abpvr — blocos/atelie/Atelie.js
   O ateliê do personagem novo (nucleo/pessoa/Estatua.js): um pedestal no gramado. Só aparece enquanto a pessoa usa. Abas: corpo (medidas e cor), rosto, cabelo e roupa (o guarda-roupa).
   Celular e PC: a própria pessoa fica no pedestal; arrastar gira. VR: uma cópia dela fica no pedestal, na frente, e as opções na tela.
   "Voltar ao antigo" devolve o personagem de antes: o criador antigo (Cabine) não foi mexido.
   ===================================================================== */
import { Vector3, CylinderGeometry, MathUtils } from "three"; import { Partida } from "abpvr/Partida"; import { Modelo, concreto } from "abpvr/Modelar"; import { Boneco } from "abpvr/Boneco"; import { aoTocar } from "abpvr/Jogo"; import { CABELOS_NOVOS, LUGARES, CORES, CIMENTO, padraoNovo, vestir } from "abpvr/pessoa/novo"; import { MEDIDAS, GRUPOS_MEDIDA, sortearMedidas } from "abpvr/pessoa/medidas"; import { ROUPAS } from "abpvr/roupas";
const ALTO = .22, v = new Vector3();
export class Atelie extends Partida {
    static id = "atelie"; static nome = "Personagem novo"; static icone = "🗿"; static descricao = "Mude as medidas, o rosto, o cabelo, as cores e vista as roupas."; static cor = 0x9c9b97; static fixo = true; static soEmUso = true; static limite = 1; static area = { x0: -1, x1: 1, z0: -1, z1: 2.4 }; static noMenu = ["Personagem novo", "Medidas, rosto, cores e roupas"];
    static lugar = [0, 0, Math.PI]; static lugarVR = [0, 1.9, 0]; static mostraCorpo = true; static telaVR = [-.95, 1.3, .55];
    static lugares = [[-3.6, -3.2, .5], [3.8, -3.2, -.3], ...[6, 9, 13, 18, 24, 32].flatMap(r => Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * r, Math.cos(i * Math.PI / 6) * r, 0]))];
    get chao() { return this.jogo.emVR ? 0 : ALTO; }
    acoes() { return []; }
    async montar() { const m = new Modelo(), p = concreto("#8f8d86"); m.peca(p, new CylinderGeometry(.62, .66, ALTO - .05, 48), 0, (ALTO - .05) / 2, 0).peca(p, new CylinderGeometry(.56, .58, .05, 48), 0, ALTO - .025, 0); m.pronto(this.raiz); this.pisos = [[-.45, .45, -.45, .45, ALTO]]; this.obstaculos = [[-.6, .6, -.6, .6]]; this.aba = "corpo"; this.sub = "cabeca"; this.pinta = null; this.perto = false; }

    /* ---------------- aparecer e sumir ---------------- */
    aparecer() { const J = this.jogo, todos = J.blocos; J.blocos = todos.filter(b => b !== this); const l = Atelie.lugares.find(q => J.cabe(Atelie, ...q)); J.blocos = todos; if (!l) return false; this.raiz.position.set(l[0], 0, l[1]); this.raiz.rotation.y = l[2]; this.raiz.visible = true; this.raiz.updateMatrixWorld(true); J.cenario.marcar(J.blocos); return true; }
    sumir() { this.raiz.visible = false; this.raiz.position.set(0, -50, 940); this.raiz.updateMatrixWorld(true); this.jogo.cenario.marcar(this.jogo.blocos); }
    jogar() { if (this.dentro || this.jogo.partida) return false; if (!this.aparecer()) { this.jogo.aviso("Não há lugar livre perto do baú. Guarde um jogo e tente de novo."); return false; } const r = super.jogar(); if (!this.dentro) this.sumir(); return r; }
    aoComecar() { const J = this.jogo, A = J.aparencia, o = A.eu.novo; this.vira = this.viraQuer = 0; J.jogador.aoVestir = () => { if (J.emVR && this.dentro) this.copia(); }; this.mudar(o ? { ligado: true } : padraoNovo(A.eu.sexo)); this.abrir(); }
    aoSair() { const J = this.jogo; J.camera.clearViewOffset(); J.jogador.aoVestir = null; this.tirarCopia(); if (!J.emVR) J.jogador.ir(this.paraMundo(v.set(0, 0, 1.6), new Vector3()), this.rumo); if (J.painelAberto) J.painel(null); if (J.aparencia.mexeu) { J.aparencia.mexeu = false; J.amigos.mandarEu(); } this.sumir(); }
    tirarCopia() { const b = this.gemeo; if (!b) return; b.desmontar(); b.modelo.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.gemeo = null; }
    copia() { this.tirarCopia(); const b = this.gemeo = new Boneco(this.jogo, { igual: true }); b.position.y = ALTO; this.raiz.add(b); }
    dono() { let x = null; return { baixo: e => { x = e.clientX; }, move: e => { if (x === null) return; this.viraQuer += (e.clientX - x) * .011; x = e.clientX; }, cima: () => { x = null; }, tecla: () => false }; }
    /* a câmera enquadra na parte da tela que a lista deixa livre */
    olhar(dt) {
        const h = this.jogo.jogador.modelo.userData.olhos || 1.58, [y, alt] = this.perto ? [h - .03, .62] : [.86, 1.95], W = innerWidth, A = innerHeight; if (!dt || (this.tR = (this.tR || 0) - dt) < 0) { this.tR = .3; const s = document.querySelector("#painel section"), r = this.jogo.painelAberto && s && s.getBoundingClientRect(); this.livre = !r ? [W, A] : r.top > A * .25 ? [W, r.top] : [Math.max(W * .3, r.left), A]; }
        const [lw, la] = this.livre, d = Math.max(this.distancia(alt * .62, 0) * W / lw, this.distancia(0, alt) * A / la) + .12, c = this.jogo.camera; this.vy = MathUtils.lerp(this.vy || y, y, dt ? 1 - Math.exp(-dt * 6) : 1); c.setViewOffset(W, A, (W - lw) / 2, (A - la) / 2, W, A); this.camera([0, y + ALTO + .1, d], [0, y + ALTO, 0], 6);
    }
    animar(dt) { if (!this.dentro) return; this.vigiar(dt); if (!this.dentro) return; const J = this.jogo; if (!J.emVR) { this.vira += (this.viraQuer - this.vira) * (1 - Math.exp(-dt * 10)); J.jogador.corpo.rotation.y = this.rumo + this.vira; } else if (this.gemeo) { this.gemeo.rotation.y += dt * .35; this.gemeo.animar(dt, 0); } }

    /* ---------------- opções ---------------- */
    get o() { return this.jogo.aparencia.eu.novo || padraoNovo(this.jogo.aparencia.eu.sexo); }
    falhou(e) { console.warn(e); this.jogo.aviso("Não deu para mudar. Confira a internet."); }
    async mudar(m, redesenha = true) { const A = this.jogo.aparencia, n = this.o, p = A.mudar({ novo: { ...n, ...m, cor: { ...n.cor, ...m.cor }, pano: { ...n.pano, ...m.pano } } }); if (redesenha) this.desenhar(); try { await p; } catch (e) { this.falhou(e); } }
    /* arrastando a barra: uma conta de cada vez, sempre com o último valor */
    async arrastar(k, v) { this.quer = { ...this.quer, [k]: v }; if (this.indo) return; this.indo = true; while (this.quer) { const q = this.quer; this.quer = null; await this.mudar({ med: { ...this.o.med, ...q } }, false); await new Promise(r => setTimeout(r, 0)); } this.indo = false; }
    abrir() { this.jogo.painel({ nome: "Personagem novo", lateral: true, fechar: () => { if (this.dentro) this.sair(); }, faz: c => { this.abas = document.createElement("div"); this.abas.className = "abas"; this.cx = document.createElement("div"); c.append(this.abas, this.cx); this.desenhar(); } }); }
    desenhar() {
        const cx = this.cx, o = this.o; if (!cx || !cx.isConnected) return; const s = document.querySelector("#painel section"), onde = s.scrollTop; cx.textContent = this.abas.textContent = "";
        const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, pai, on, c = "ficha") => { const b = el("button", c, x, pai); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", !!on); aoTocar(b, f); return b; }, grupo = t => { if (t) el("h3", "", t); return el("div", "amostras"); };
        const cores = (titulo, atual, muda) => { const g = grupo(titulo); for (const c of CORES) { const b = bt("", () => muda(c), g, atual === c, "amostra"); b.style.background = c; b.setAttribute("aria-label", c === CIMENTO ? "Cinza cimento" : "Cor " + c); } if (!this.jogo.emVR) { const l = el("label", "linha"); l.style.alignItems = "center"; const i = el("input", "", "", l); i.type = "color"; i.value = atual; i.style.flex = "0 0 72px"; i.style.padding = "4px"; i.oninput = () => { clearTimeout(this.tc); this.tc = setTimeout(() => muda(i.value), 250); }; el("span", "", "Outra cor", l); } };
        const barra = k => { const [nome] = MEDIDAS[k], d = el("div", "barra"), l = el("label", "", nome, d), n = el("b", "", "", d), r = document.createElement("input"), poe = x => { x = Math.max(-10, Math.min(10, x)); r.value = x; n.textContent = x > 0 ? "+" + x : x; return x; }, m = bt("−", () => this.arrastar(k, poe(+r.value - 1)), d, undefined, ""); Object.assign(r, { type: "range", min: -10, max: 10, step: 1 }); r.setAttribute("aria-label", nome); l.append(n); r.addEventListener("input", () => this.arrastar(k, poe(+r.value))); d.append(r); const p = bt("+", () => this.arrastar(k, poe(+r.value + 1)), d, undefined, ""); m.setAttribute("aria-label", nome + ": menos"); p.setAttribute("aria-label", nome + ": mais"); poe(o.med[k] || 0); };
        const barras = g => { for (const k in MEDIDAS) if (MEDIDAS[k][1] === g) barra(k); }, zerar = (l, f) => { const g = el("div", "linha"); g.style.marginTop = "12px"; bt(l, f, g, undefined, ""); return g; }, sem = f => Object.fromEntries(Object.entries(o.med).filter(([k]) => f(MEDIDAS[k][1])));
        for (const [n, t] of [["corpo", "Corpo"], ["rosto", "Rosto"], ["cabelo", "Cabelo"], ["roupa", "Roupa"]]) bt(t, () => { this.aba = n; this.perto = n === "rosto" || n === "cabelo"; this.desenhar(); s.scrollTop = 0; }, this.abas, this.aba === n, "");
        if (this.aba === "corpo") {
            const g = grupo(""); for (const [k, t] of [["h", "Homem"], ["m", "Mulher"]]) bt(t, () => this.mudar({ sexo: k }), g, o.sexo === k); bt("Sortear", () => this.mudar({ med: sortearMedidas() }), g); el("h3", "", "Medidas"); barras("corpo"); cores("Cor do corpo", o.cor.corpo, c => this.mudar({ cor: { corpo: c } })); cores(o.sexo === "h" ? "Cor do calção" : "Cor da roupa de baixo", o.cor.base, c => this.mudar({ cor: { base: c } })); const z = zerar("Zerar as medidas", () => this.mudar({ med: sem(g => g !== "corpo") })); bt("Voltar ao personagem antigo", async () => { try { await this.jogo.aparencia.mudar({ novo: { ...this.o, ligado: false } }); } catch (e) { this.falhou(e); } this.sair(); }, z, undefined, "");
        } else if (this.aba === "rosto") { const g = grupo(""); for (const k in GRUPOS_MEDIDA) if (k !== "corpo") bt(GRUPOS_MEDIDA[k], () => { this.sub = k; this.desenhar(); }, g, this.sub === k); el("h3", "", GRUPOS_MEDIDA[this.sub]); barras(this.sub); zerar("Zerar o rosto", () => this.mudar({ med: sem(g => g === "corpo") })); }
        else if (this.aba === "cabelo") { const g = grupo("Corte"); for (const k in CABELOS_NOVOS) bt(CABELOS_NOVOS[k], () => this.mudar({ cabelo: k }), g, o.cabelo === k); if (o.cabelo !== "nenhum") cores("Cor", o.cor.cabelo, c => this.mudar({ cor: { cabelo: c } })); }
        else {
            /* o guarda-roupa: tudo o que existe em roupas/, por lugar do corpo */
            for (const l in LUGARES) { const t = Object.values(ROUPAS).filter(R => R.lugar === l); if (!t.length) continue; const g = grupo(LUGARES[l]); for (const R of t) { const usa = o.veste[l] === R.id; bt(R.nome, () => { this.pinta = usa ? null : R.id; this.mudar({ veste: usa ? Object.fromEntries(Object.entries(o.veste).filter(([k]) => k !== l)) : vestir(o.veste, l, R.id) }); }, g, usa); } }
            const usa = Object.values(o.veste).filter(id => ROUPAS[id]); if (!usa.includes(this.pinta)) this.pinta = usa[0]; if (usa.length) { const g = grupo("Pintar"); for (const id of usa) bt(ROUPAS[id].nome, () => { this.pinta = id; this.desenhar(); }, g, this.pinta === id); const R = ROUPAS[this.pinta]; cores("", o.pano[R.id] || R.cor, c => this.mudar({ pano: { [R.id]: c } })); zerar("Tirar tudo", () => this.mudar({ veste: {} })); } else el("p", "nota", "Toque numa roupa para vestir. Cada uma também está no baú, para pôr no mapa.");
        }
        s.scrollTop = onde;
    }
}
