/* modelagem_3d — TelaGestos.js: o formulário dos gestos. Cada gesto tem uma caixa, e a pessoa escreve o código do botão (Atalhos.js). Abre no celular e dentro dos óculos.
     const t = new TelaGestos(aviso); t.abrir(); t.viu(id, ligou) = o gesto foi feito agora: acende a linha. t.testando = só mostra, sem executar */
import { atalhos, CODIGOS, GRUPOS, normal, PADRAO, PRESO } from "modelagem/Atalhos"; import { aoTocar } from "modelagem/Opcoes";
const gid = i => document.getElementById(i);
export class TelaGestos {
    constructor(aviso) { this.aviso = aviso; this.testando = false; this.caixas = {}; this.J = gid("gestos-painel"); this.montar(); }
    get aberta() { return !this.J.hidden; }
    montar() {
        const el = (t, c, x, pai) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, lista = gid("gestos-lista");
        for (const [nome, nota, linhas] of GRUPOS) {
            el("h3", "", nome, lista); el("p", "nota", nota, lista); if (linhas[0].length === 3) { const d = el("div", "gesto cabeca", "", lista); el("span", "", "", d); el("b", "", "Esquerda", d); el("b", "", "Direita", d); }
            for (const [t, ...ids] of linhas) { const d = el("div", "gesto" + (ids.length === 1 ? " so" : ""), "", lista); el("span", "", t, d); for (const id of ids) { const c = el("label", "caixa", "", d), i = el("input", "", "", c), f = el("small", "", "", c); Object.assign(i, { type: "text", maxLength: 2, autocomplete: "off", autocapitalize: "characters", spellcheck: false, placeholder: "—" }); i.dataset.troca = "1"; i.setAttribute("aria-label", nome + ", " + t + (ids.length > 1 ? id.endsWith("_e") ? ", mão esquerda" : ", mão direita" : "")); if (id === PRESO) { i.readOnly = true; c.classList.add("preso"); } i.onfocus = () => i.select(); i.oninput = () => { const g = i.value.toUpperCase(); if (g !== i.value) i.value = g; this.mudou = true; this.ver(id); }; i.onchange = () => { const n = normal(i.value); if (n) i.value = n; this.ver(id); }; this.caixas[id] = { i, f, c }; } }
        }
        el("h3", "", "O que cada código faz", lista); for (const [t, re] of [["Controle esquerdo", /E$/], ["Controle direito", /D$/], ["Funções do sistema", /^S/]]) { el("h4", "", t, lista); for (const k in CODIGOS) if (re.test(k)) { const d = el("div", "codigo", "", lista); el("b", "", k, d); el("span", "", re.source === "^S" ? CODIGOS[k][1] : CODIGOS[k][0] + ": " + CODIGOS[k][1].toLowerCase(), d); } }
        aoTocar(gid("gestos-testar"), () => { this.testando = !this.testando; gid("gestos-testar").setAttribute("aria-pressed", this.testando); this.diz(this.testando ? "Testando: faça um gesto e a caixa dele acende. A pinça continua apertando." : ""); }); aoTocar(gid("gestos-padrao"), () => { this.encher(PADRAO); this.mudou = true; this.diz("Padrão de volta nas caixas. Toque em Salvar para valer."); }); aoTocar(gid("gestos-salvar"), () => this.salvar()); aoTocar(gid("gestos-fechar"), () => { if (this.mudou && !this.avisou) { this.avisou = true; return this.diz("Você mudou e não salvou. Toque em Salvar, ou em Fechar de novo para perder a mudança."); } this.fechar(); });
    }
    diz(t) { gid("gestos-diz").textContent = t || "Escreva um código em cada caixa. Vazia, o gesto não faz nada."; }
    ver(id) { const { i, f, c } = this.caixas[id], n = id === PRESO ? "1D" : normal(i.value); c.classList.toggle("ruim", n === null); f.textContent = n === null ? "Não existe" : n ? (id === PRESO ? "Só o Quest usa" : CODIGOS[n][1]) : ""; this.avisou = false; return n; }
    encher(o) { for (const id in this.caixas) { this.caixas[id].i.value = o[id] || ""; this.ver(id); } }
    abrir() { this.encher(atalhos.v); this.mudou = this.avisou = false; this.J.hidden = false; gid("gestos-lista").scrollTop = 0; this.diz(); }
    fechar() { this.J.hidden = true; this.testando = false; gid("gestos-testar").setAttribute("aria-pressed", false); }
    salvar() {
        const o = {}; for (const id in this.caixas) { const n = this.ver(id); if (n === null) { this.caixas[id].c.scrollIntoView({ block: "center" }); return this.diz("O código " + this.caixas[id].i.value + " não existe. Veja a lista no fim desta tela."); } o[id] = n; this.caixas[id].i.value = n; }
        if (!Object.keys(o).some(k => /^4/.test(o[k]))) return this.diz("Falta 4E ou 4D em algum gesto: sem eles a mão não aperta nada nos óculos."); this.mudou = false; this.diz(atalhos.guardar(o) ? "Salvo neste aparelho." : "Vale até fechar a página: o navegador não deixou guardar.");
    }
    viu(id, on) { const q = this.caixas[id]; if (!q || !this.aberta) return; q.c.classList.toggle("feito", on); if (on && this.testando && !/^4/.test(atalhos.codigo(id))) q.c.scrollIntoView({ block: "center" }); }
}
