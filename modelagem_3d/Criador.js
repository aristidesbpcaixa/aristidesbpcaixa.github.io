/* =====================================================================
   modelagem_3d — Criador.js
   As opções: corpo, rosto, cabelo, maquiagem e efeitos; Roupas, Ferramentas e Movimento têm cada uma o seu arquivo e entram por this.extras = { aba: { desenhar(h), entrar(), sair() } }. Só muda this.o e pede ao corpo para se refazer; o que se pode escolher está em corpo/novo.js e corpo/medidas.js.
   O personagem fica guardado neste aparelho (localStorage.modelagem_3d) e volta quando a página abre.
   ===================================================================== */
import { SOBRANCELHAS_NOVAS } from "modelagem/pintura"; import { CABELOS_NOVOS, BARBAS_NOVAS, CORES_OLHO, MAQUIAGEM, SEM_MAQUIAGEM, CORES_MAQ, PRONTOS, CORES, padraoNovo, conferirNovo } from "modelagem/novo"; import { MEDIDAS, GRUPOS_MEDIDA, MODELOS, FORMATOS, sortearMedidas } from "modelagem/medidas";
import { conferirRoupas } from "modelagem/moldes"; import { opcoes } from "modelagem/Opcoes"; import { Historico } from "modelagem/Historico";
const GUARDA = "modelagem_3d", ABAS = [["corpo", "Corpo"], ["rosto", "Rosto"], ["cabelo", "Cabelo"], ["maquiagem", "Maquiagem"], ["efeitos", "Efeitos"], ["roupas", "Roupas"], ["ferramentas", "Ferramentas"], ["movimento", "Movimento"], ["ia", "IA"]], DE_CORPO = ["corpo", "roupas", "ferramentas", "movimento", "ia"];
/* grupo = corpo, cabelo e roupas são uma peça só para as ferramentas e no arquivo; fios = { comp, volume } do cabelo, de -10 a 10; roupas: ver moldes.js */
const dez = v => Number.isFinite(v) ? Math.round(Math.max(-10, Math.min(10, v))) : 0;
export function conferir(o) { const n = conferirNovo(o); if (n) { n.fios = { comp: dez(o.fios && o.fios.comp), volume: dez(o.fios && o.fios.volume) }; n.roupas = conferirRoupas(o.roupas); n.grupo = o.grupo === true; } return n; }
export class Criador {
    constructor(corpo, palco, aviso) { Object.assign(this, { corpo, palco, aviso, aba: "corpo", sub: "modelo", tipo: null, antes: null, qual: null }); this.abas = document.getElementById("abas"); this.cx = document.getElementById("opcoes"); this.rola = document.getElementById("rola"); let o = null; try { o = conferir(JSON.parse(localStorage.getItem(GUARDA))); } catch (e) { } this.o = o || conferir(padraoNovo("h")); this.extras = {}; this.hist = new Historico(); }
    ir(n) { if (this.gotas) this.gotas.some(); const a = this.extras[this.aba], b = this.extras[n]; if (n !== this.aba) { this.aba = n; if (a && a.sair) a.sair(); if (b && b.entrar) b.entrar(); } this.palco.enquadrar(DE_CORPO.includes(n) ? "corpo" : "rosto"); this.desenhar(); this.rola.scrollTop = 0; }
    /* só o último pedido vale; quem chega no meio espera a vez */
    async refazer() { const p = this.corpo.por(this.o); this.vestindo = p; if (await p) this.palco.olhos = this.corpo.modelo.userData.olhos; }
    async mudar(m, redesenha = true) { const n = this.o; this.o = conferir({ ...n, ...m, cor: { ...n.cor, ...m.cor }, maq: { ...n.maq, ...m.maq } }) || n; if (JSON.stringify(n) !== JSON.stringify(this.o)) this.hist.por(() => this.volta(n), Object.keys(m).map(k => k + (["med", "cor"].includes(k) ? Object.keys(m[k]).filter(j => m[k][j] !== n[k][j]) : "")).join()); this.salvar(); if (redesenha) this.desenhar(); try { await this.refazer(); } catch (e) { console.warn(e); this.aviso("Não deu para mudar. Confira a internet."); } }
    salvar() { try { localStorage.setItem(GUARDA, JSON.stringify(this.o)); } catch (e) { } }
    async volta(o) { this.o = o; this.salvar(); this.desenhar(); await this.refazer(); }
    /* começa do zero; quem chama já limpou o que foi modelado */
    async novo(sexo) { this.quer = null; this.antes = this.qual = this.tipo = null; this.sub = "modelo"; this.o = conferir(padraoNovo(sexo)); this.salvar(); this.hist.limpar(); await this.refazer(); this.ir("corpo"); }
    /* arrastando a barra: uma conta de cada vez, sempre com o último valor. m = o que muda, como em mudar() */
    async arrastar(m) { const q = this.quer || {}; this.quer = { ...q, ...m, ...m.med ? { med: { ...q.med, ...m.med } } : {} }; if (this.indo) return; this.indo = true; while (this.quer) { const q = this.quer; this.quer = null; await this.mudar(q.med ? { ...q, med: { ...this.o.med, ...q.med } } : q, false); await new Promise(r => setTimeout(r, 0)); } this.indo = false; }
    /* personagem pronto (zumbi, bruxa...): guarda como a pessoa estava, para poder voltar */
    pronto(k) { const [, cor, maq, med] = PRONTOS[k], a = this.antes || (this.antes = { med: this.o.med, maq: this.o.maq, cor: this.o.cor }); this.qual = this.tipo = k; return this.mudar({ med: { ...a.med, ...med }, maq: { ...SEM_MAQUIAGEM, ...maq }, cor: { ...a.cor, ...cor } }); }
    desenhar() {
        const cx = this.cx, o = this.o, s = this.rola, onde = s.scrollTop; cx.textContent = this.abas.textContent = "";
        const { el, bt, grupo, cores, faixa, zerar } = opcoes(cx, { aviso: this.aviso, gotas: this.gotas }), barra = k => faixa(MEDIDAS[k][0], o.med[k] || 0, v => this.arrastar({ med: { [k]: v } }));
        const barras = g => { for (const k in MEDIDAS) if (MEDIDAS[k][1] === g) barra(k); }, sem = f => Object.fromEntries(Object.entries(o.med).filter(([k]) => f(MEDIDAS[k][1])));
        for (const [n, t] of ABAS) { const b = bt(t, () => this.ir(n), this.abas, this.aba === n, ""); if (this.aba === n) { const a = this.abas; a.scrollLeft = Math.max(0, b.offsetLeft - a.offsetLeft - (a.clientWidth - b.offsetWidth) / 2); } }
        const extra = this.extras[this.aba]; if (extra) { extra.desenhar({ el, bt, grupo, cores, faixa, zerar, cx }); s.scrollTop = onde; return; }
        if (this.aba === "corpo") {
            const g = grupo(""); for (const [k, t] of [["h", "Homem"], ["m", "Mulher"]]) bt(t, () => this.mudar({ sexo: k }), g, o.sexo === k); bt("Sortear", () => this.mudar({ med: sortearMedidas() }), g); el("h3", "", "Medidas"); barras("corpo"); cores("Cor do corpo", o.cor.corpo, c => this.mudar({ cor: { corpo: c } })); cores("Cor da roupa de baixo", o.cor.base, c => this.mudar({ cor: { base: c } })); zerar("Zerar as medidas", () => this.mudar({ med: sem(g => g !== "corpo") }));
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
        else if (this.aba === "cabelo") { const g = grupo("Corte"); for (const k in CABELOS_NOVOS) bt(CABELOS_NOVOS[k], () => this.mudar({ cabelo: k }), g, o.cabelo === k); if (o.cabelo !== "nenhum") { faixa("Comprimento", o.fios.comp, v => this.arrastar({ fios: { ...this.o.fios, comp: v } })); faixa("Volume", o.fios.volume, v => this.arrastar({ fios: { ...this.o.fios, volume: v } })); el("p", "nota", "Para puxar só um pedaço, recortar ou mesclar, use a aba Ferramentas."); cores("Cor", o.cor.cabelo, c => this.mudar({ cor: { cabelo: c } })); } }
        else if (MAQUIAGEM[this.aba]) {
            const Q = MAQUIAGEM[this.aba], ef = this.aba === "efeitos";
            if (ef) { const h = grupo("Personagens prontos"); for (const k in PRONTOS) bt(PRONTOS[k][0], () => this.pronto(k), h, this.qual === k); if (this.antes) zerar("Voltar como estava", () => { const a = this.antes; this.antes = this.qual = this.tipo = null; this.mudar(a); }); }
            for (const k in Q) { const [t, op, cor] = Q[k], h = grupo(t); for (const x in op) bt(op[x], () => { this.qual = null; this.mudar({ maq: { [k]: x } }); }, h, o.maq[k] === x); if (cor && o.maq[k] !== "nenhum") cores("Cor: " + t.toLowerCase(), o.cor[cor], c => this.mudar({ cor: { [cor]: c } }), CORES_MAQ[cor]); }
            zerar(ef ? "Tirar os efeitos" : "Tirar a maquiagem", () => { this.qual = null; this.mudar({ maq: Object.fromEntries(Object.keys(Q).map(k => [k, SEM_MAQUIAGEM[k]])) }); });
        }
        s.scrollTop = onde;
    }
}
