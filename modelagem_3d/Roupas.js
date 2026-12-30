/* modelagem_3d — Roupas.js: a aba Roupas. Mexe só em criador.o.roupas; os moldes estão em roupas/moldes.js e o corte em roupas/tecido.js. */
import { COM_MANGA, COM_PEITO, CORTE, ESTAMPAS, LUGARES, MOLDES_ROUPA, NOME_ESTAMPA, chaveDe, conferirRoupa, vestir } from "modelagem/moldes"; import { edicao } from "modelagem/Edicao"; import { CORES } from "modelagem/novo";
const COR = { camiseta: "#f2efe8", blusa: "#5d5f62", calca: "#34507a", short: "#5d5f62", legging: "#232427", saia: "#b03a30", vestido: "#3b6184", maio: "#2f7f86", biquini_cima: "#d9772f", biquini_baixo: "#d9772f", tenis: "#f2efe8" };
export class Roupas {
    constructor(criador) { this.criador = criador; this.qual = null; }
    por(x) { this.qual = CORTE[x.base][0]; return this.criador.mudar({ roupas: vestir(this.criador.o.roupas, conferirRoupa(x)) }); }
    tirar(l) { const r = { ...this.criador.o.roupas }; delete r[l]; if (this.qual === l) this.qual = null; return this.criador.mudar({ roupas: r }); }
    desenhar({ el, bt, grupo, cores, faixa }) {
        const C = this.criador, R = C.o.roupas, tem = Object.keys(R); if (!R[this.qual]) this.qual = tem[0] || null;
        el("h3", "", "Vestindo"); if (!tem.length) el("p", "nota", "Só a roupa de baixo. Escolha uma peça aqui embaixo.");
        for (const l of tem) { const d = el("div", "vestida"); bt(MOLDES_ROUPA[R[l].base][0], () => { this.qual = l; C.desenhar(); }, d, this.qual === l); bt("Tirar", () => this.tirar(l), d); }
        for (const l in LUGARES) { const g = grupo(LUGARES[l]); for (const b in CORTE) if (CORTE[b][0] === l) bt(MOLDES_ROUPA[b][0], () => this.por(R[l] && R[l].base === b ? R[l] : this.rasc && !tem.length ? { ...this.rasc, base: b } : { base: b, cor: COR[b] }), g, !!R[l] && R[l].base === b); }
        const x = R[this.qual] || (this.rasc = this.rasc || conferirRoupa({ base: "camiseta", cor: COR.camiseta })), muda = (m, redesenha) => { if (!R[this.qual]) { this.rasc = conferirRoupa({ ...this.rasc, ...m }); if (redesenha) C.desenhar(); return; } const p = { roupas: { ...C.o.roupas, [this.qual]: conferirRoupa({ ...C.o.roupas[this.qual], ...m }) } }; return redesenha ? C.mudar(p) : C.arrastar(p); };
        el("h3", "", R[this.qual] ? "Ajustar: " + MOLDES_ROUPA[x.base][0].toLowerCase() : "Ajustar"); if (!R[this.qual]) el("p", "nota", "O que você escolher aqui vale para a próxima peça."); const longa = x.base === "saia" || x.base === "vestido";
        if (!["tenis", "biquini_cima"].includes(x.base)) faixa("Comprimento", x.comprimento, v => muda({ comprimento: v }), { min: 0, max: longa ? 200 : 100, passo: 10 }); if (COM_MANGA.includes(x.base)) faixa("Mangas", x.mangas, v => muda({ mangas: v }), { min: 0, max: 100, passo: 10 });
        if (edicao.malhas.has(chaveDe(x, C.o.sexo))) el("p", "nota", "Esta peça tem recortes seus. Eles valem para este comprimento e estas mangas.");
        const g = grupo("Estampa"); for (const e of ESTAMPAS) bt(NOME_ESTAMPA[e], () => muda({ estampa: e }, true), g, x.estampa === e); if (!["lisa", "degrade"].includes(x.estampa)) faixa("Tamanho da estampa", x.tamanho, v => muda({ tamanho: v }), { min: 1, max: 10 });
        cores("Cor do tecido", x.cor, c => muda({ cor: c }, true), CORES); cores(x.estampa === "lisa" ? "Cor da escrita" : "Cor da estampa", x.cor2, c => muda({ cor2: c }, true), CORES);
        if (COM_PEITO.includes(x.base)) { el("h3", "", "Escrita no peito"); const i = el("input"); Object.assign(i, { type: "text", maxLength: 12, value: x.texto, placeholder: "Até 12 letras" }); i.setAttribute("aria-label", "Escrita no peito"); i.onchange = () => muda({ texto: i.value }, true); }
    }
}
