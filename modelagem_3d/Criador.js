/* =====================================================================
   modelagem_3d — Criador.js
   As opções: corpo, rosto, cabelo, maquiagem e efeitos. Só muda this.o e pede ao corpo para se refazer; o que se pode escolher está em corpo/novo.js e corpo/medidas.js.
   O personagem fica guardado neste aparelho (localStorage.modelagem_3d) e volta quando a página abre.
   ===================================================================== */
import { SOBRANCELHAS_NOVAS } from "modelagem/pintura"; import { CABELOS_NOVOS, BARBAS_NOVAS, CORES_OLHO, MAQUIAGEM, SEM_MAQUIAGEM, CORES_MAQ, PRONTOS, CORES, CIMENTO, padraoNovo, conferirNovo } from "modelagem/novo"; import { MEDIDAS, GRUPOS_MEDIDA, MODELOS, FORMATOS, sortearMedidas } from "modelagem/medidas";
const GUARDA = "modelagem_3d";
/* o toque vale ao soltar o dedo no mesmo botão */
export function aoTocar(b, f) { b.addEventListener("click", () => { if (!b.disabled) f(); }); }
export class Criador {
    constructor(corpo, palco, aviso) { Object.assign(this, { corpo, palco, aviso, aba: "corpo", sub: "modelo", tipo: null, antes: null, qual: null }); this.abas = document.getElementById("abas"); this.cx = document.getElementById("opcoes"); this.rola = document.getElementById("rola"); let o = null; try { o = conferirNovo(JSON.parse(localStorage.getItem(GUARDA))); } catch (e) { } this.o = o || padraoNovo("h"); }
    /* só o último pedido vale; quem chega no meio espera a vez */
    async refazer() { const p = this.corpo.por(this.o); this.vestindo = p; if (await p) this.palco.olhos = this.corpo.modelo.userData.olhos; }
    async mudar(m, redesenha = true) { const n = this.o; this.o = conferirNovo({ ...n, ...m, cor: { ...n.cor, ...m.cor }, maq: { ...n.maq, ...m.maq } }) || n; try { localStorage.setItem(GUARDA, JSON.stringify(this.o)); } catch (e) { } if (redesenha) this.desenhar(); try { await this.refazer(); } catch (e) { console.warn(e); this.aviso("Não deu para mudar. Confira a internet."); } }
    /* arrastando a barra: uma conta de cada vez, sempre com o último valor */
    async arrastar(k, v) { this.quer = { ...this.quer, [k]: v }; if (this.indo) return; this.indo = true; while (this.quer) { const q = this.quer; this.quer = null; await this.mudar({ med: { ...this.o.med, ...q } }, false); await new Promise(r => setTimeout(r, 0)); } this.indo = false; }
    /* personagem pronto (zumbi, bruxa...): guarda como a pessoa estava, para poder voltar */
    pronto(k) { const [, cor, maq, med] = PRONTOS[k], a = this.antes || (this.antes = { med: this.o.med, maq: this.o.maq, cor: this.o.cor }); this.qual = this.tipo = k; return this.mudar({ med: { ...a.med, ...med }, maq: { ...SEM_MAQUIAGEM, ...maq }, cor: { ...a.cor, ...cor } }); }
    desenhar() {
        const cx = this.cx, o = this.o, s = this.rola, onde = s.scrollTop; cx.textContent = this.abas.textContent = "";
        const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, pai, on, c = "ficha") => { const b = el("button", c, x, pai); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", !!on); aoTocar(b, f); return b; }, grupo = t => { if (t) el("h3", "", t); return el("div", "amostras"); };
        const cores = (titulo, atual, muda, lista = CORES) => { const g = grupo(titulo); for (const c of lista) { const b = bt("", () => muda(c), g, atual === c, "amostra"); b.style.background = c; b.setAttribute("aria-label", c === CIMENTO ? "Cinza cimento" : "Cor " + c); } { const l = el("label", "linha"); l.style.alignItems = "center"; const i = el("input", "", "", l); i.type = "color"; i.value = atual; i.style.flex = "0 0 72px"; i.style.padding = "4px"; i.oninput = () => { clearTimeout(this.tc); this.tc = setTimeout(() => muda(i.value), 250); }; el("span", "", "Outra cor", l); } };
        const barra = k => { const [nome] = MEDIDAS[k], d = el("div", "barra"), l = el("label", "", nome, d), n = el("b", "", "", d), r = document.createElement("input"), poe = x => { x = Math.max(-10, Math.min(10, x)); r.value = x; n.textContent = x > 0 ? "+" + x : x; return x; }, m = bt("−", () => this.arrastar(k, poe(+r.value - 1)), d, undefined, ""); Object.assign(r, { type: "range", min: -10, max: 10, step: 1 }); r.setAttribute("aria-label", nome); l.append(n); r.addEventListener("input", () => this.arrastar(k, poe(+r.value))); d.append(r); const p = bt("+", () => this.arrastar(k, poe(+r.value + 1)), d, undefined, ""); m.setAttribute("aria-label", nome + ": menos"); p.setAttribute("aria-label", nome + ": mais"); poe(o.med[k] || 0); };
        const barras = g => { for (const k in MEDIDAS) if (MEDIDAS[k][1] === g) barra(k); }, zerar = (l, f) => { const g = el("div", "linha"); g.style.marginTop = "12px"; bt(l, f, g, undefined, ""); return g; }, sem = f => Object.fromEntries(Object.entries(o.med).filter(([k]) => f(MEDIDAS[k][1])));
        for (const [n, t] of [["corpo", "Corpo"], ["rosto", "Rosto"], ["cabelo", "Cabelo"], ["maquiagem", "Maquiagem"], ["efeitos", "Efeitos"]]) bt(t, () => { this.aba = n; this.palco.enquadrar(n === "corpo" ? "corpo" : "rosto"); this.desenhar(); s.scrollTop = 0; }, this.abas, this.aba === n, "");
        if (this.aba === "corpo") {
            const g = grupo(""); for (const [k, t] of [["h", "Homem"], ["m", "Mulher"]]) bt(t, () => this.mudar({ sexo: k }), g, o.sexo === k); bt("Sortear", () => this.mudar({ med: sortearMedidas() }), g); el("h3", "", "Medidas"); barras("corpo"); cores("Cor do corpo", o.cor.corpo, c => this.mudar({ cor: { corpo: c } })); cores(o.sexo === "h" ? "Cor do calção" : "Cor da roupa de baixo", o.cor.base, c => this.mudar({ cor: { base: c } })); zerar("Zerar as medidas", () => this.mudar({ med: sem(g => g !== "corpo") }));
        } else if (this.aba === "rosto") { const g = grupo(""); const T = { modelo: "Modelo", ...GRUPOS_MEDIDA, ...o.sexo === "h" ? { barba: "Barba" } : {} }; delete T.corpo; if (!T[this.sub]) this.sub = "modelo"; for (const k in T) bt(T[k], () => { this.sub = k; this.desenhar(); s.scrollTop = 0; }, g, this.sub === k);
            const pinta = (k, t, l) => cores(t, o.cor[k], c => this.mudar({ cor: { [k]: c } }), l);
            if (this.sub === "modelo") { const h = grupo("Rostos prontos"), so = m => JSON.stringify(Object.entries(m).filter(([k, v]) => v && MEDIDAS[k][1] !== "corpo").sort()); for (const [n, m] of MODELOS[o.sexo]) bt(n, () => this.mudar({ med: { ...sem(g => g === "corpo"), ...m } }), h, so(o.med) === so(m)); bt("Sortear", () => { const s = sortearMedidas(); this.mudar({ med: { ...sem(g => g === "corpo"), ...Object.fromEntries(Object.entries(s).filter(([k]) => MEDIDAS[k][1] !== "corpo")) } }); }, h); el("p", "nota", "Escolha um e ajuste nas outras partes."); }
            else if (this.sub === "barba") { const h = grupo("Barba"); for (const k in BARBAS_NOVAS) bt(BARBAS_NOVAS[k], () => this.mudar({ barba: k }), h, o.barba === k); if (o.barba !== "nenhuma") pinta("barba", "Cor da barba"); }
            else {
                const g = this.sub, F = FORMATOS[g], igual = m => JSON.stringify(Object.entries(m).filter(([k, v]) => v && MEDIDAS[k][1] === g).sort());
                if (g === "sobr") { const h = grupo("Formato"); for (const k in SOBRANCELHAS_NOVAS) bt(SOBRANCELHAS_NOVAS[k], () => this.mudar({ sobr: k }), h, o.sobr === k); if (o.sobr !== "nenhuma") pinta("sobr", "Cor"); }
                if (F) { const h = grupo("Formato"); for (const [n, m] of F) bt(n, () => this.mudar({ med: { ...sem(x => x !== g), ...m } }), h, igual(o.med) === igual(m)); }
                el("h3", "", "Medidas"); barras(g); if (g === "olhos") pinta("olhos", "Cor dos olhos", CORES_OLHO); if (g === "boca" && o.maq.batom === "nenhum") pinta("boca", "Cor da boca", ["#9a6f64", "#a8584f", "#c98a7a", "#8a5a50", "#7a4038", "#5f332c", ...CORES.slice(0, 1)]);
            }
            if (this.sub === "modelo") zerar("Zerar o rosto", () => this.mudar({ med: sem(g => g === "corpo") })); else if (GRUPOS_MEDIDA[this.sub]) zerar("Zerar esta parte", () => this.mudar({ med: sem(g => g !== this.sub) })); }
        else if (this.aba === "cabelo") { const g = grupo("Corte"); for (const k in CABELOS_NOVOS) bt(CABELOS_NOVOS[k], () => this.mudar({ cabelo: k }), g, o.cabelo === k); if (o.cabelo !== "nenhum") cores("Cor", o.cor.cabelo, c => this.mudar({ cor: { cabelo: c } })); }
        else if (MAQUIAGEM[this.aba]) {
            const Q = MAQUIAGEM[this.aba], ef = this.aba === "efeitos";
            if (ef) { const h = grupo("Personagens prontos"); for (const k in PRONTOS) bt(PRONTOS[k][0], () => this.pronto(k), h, this.qual === k); if (this.antes) zerar("Voltar como estava", () => { const a = this.antes; this.antes = this.qual = this.tipo = null; this.mudar(a); }); }
            for (const k in Q) { const [t, op, cor] = Q[k], h = grupo(t); for (const x in op) bt(op[x], () => { this.qual = null; this.mudar({ maq: { [k]: x } }); }, h, o.maq[k] === x); if (cor && o.maq[k] !== "nenhum") cores("Cor: " + t.toLowerCase(), o.cor[cor], c => this.mudar({ cor: { [cor]: c } }), CORES_MAQ[cor]); }
            zerar(ef ? "Tirar os efeitos" : "Tirar a maquiagem", () => { this.qual = null; this.mudar({ maq: Object.fromEntries(Object.keys(Q).map(k => [k, SEM_MAQUIAGEM[k]])) }); });
        }
        s.scrollTop = onde;
    }
}
