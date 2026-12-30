/* modelagem_3d — TelaGestos.js: a página de configuração dos controles. Em cima a lista (controles e gestos de mão, só para consultar); embaixo o formulário: cada ação com 6 campos, e a pessoa escreve 5C ou 5M (Atalhos.js). Abre no celular e dentro dos óculos.
     const t = new TelaGestos(aviso); t.abrir(); t.viu("5M", ligou) = foi feito agora: acende a linha e o campo. t.testando = só mostra, sem executar */
import { ACOES, aperta, atalhos, CAMPOS, COMPLETO, CONTROLES, GESTOS, nomeDe, normal, SO_ANDAR } from "modelagem/Atalhos"; import { aoTocar } from "modelagem/Opcoes";
const gid = i => document.getElementById(i);
export class TelaGestos {
    constructor(aviso) { this.aviso = aviso; this.testando = false; this.campos = {}; this.linhas = {}; this.J = gid("gestos-painel"); this.montar(); }
    get aberta() { return !this.J.hidden; }
    montar() {
        const el = (t, c, x, pai) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, R = this.rolo = gid("gestos-lista");
        const lista = el("h3", "", "Lista", R); for (const [nome, l, letra] of [["Controles", CONTROLES, "C"], ["Gestos de mão", GESTOS, "M"]]) { el("h4", "", nome, R); l.forEach((t, i) => { const c = i + 1 + letra, d = this.linhas[c] = el("div", "codigo", "", R); el("b", "", c, d); el("span", "", t, d); }); }
        const form = el("h3", "", "Formulário", R); ACOES.forEach((t, i) => { const n = i + 1, d = el("div", "acao", "", R); el("b", "", n + ". " + t, d); const f = el("div", "campos", "", d); this.campos[n] = []; for (let k = 0; k < CAMPOS; k++) { const q = el("input", "", "", f); Object.assign(q, { type: "text", maxLength: 3, autocomplete: "off", autocapitalize: "characters", spellcheck: false }); q.dataset.troca = "1"; q.setAttribute("aria-label", n + ". " + t + ", campo " + (k + 1)); q.onfocus = () => q.select(); q.oninput = () => { const g = q.value.toUpperCase(); if (g !== q.value) q.value = g; this.mudou = true; this.avisou = false; q.classList.remove("ruim"); if (/^(\d+[A-Z]|[A-Z]\d+)$/.test(g) && normal(g)) this.unico(q, n); }; q.onchange = () => { const c = normal(q.value); q.classList.toggle("ruim", c === null); if (c) { q.value = c; this.unico(q, n); } else if (c === null) this.diz(this.erro(q.value)); }; this.campos[n].push(q); } });
        const vai = (id, e) => aoTocar(gid(id), () => { R.scrollTop += e.getBoundingClientRect().top - R.getBoundingClientRect().top; }); vai("gestos-ir-lista", lista); vai("gestos-ir-form", form);
        aoTocar(gid("gestos-testar"), () => { this.testando = !this.testando; gid("gestos-testar").setAttribute("aria-pressed", this.testando); this.diz(this.testando ? "Testando: aperte um botão ou faça um gesto, e o número dele aparece aqui." : ""); }); for (const [id, o, t] of [["gestos-padrao", SO_ANDAR, "Ficou só o andar, chamar a telinha e apertar."], ["gestos-tudo", COMPLETO, "Tudo preenchido com a sugestão."]]) aoTocar(gid(id), () => { this.encher(o); this.mudou = true; this.avisou = false; this.diz(t + " Toque em Salvar para valer."); });
        aoTocar(gid("gestos-salvar"), () => this.salvar()); aoTocar(gid("gestos-fechar"), () => { if (this.mudou && !this.avisou) { this.avisou = true; return this.diz("Você mudou e não salvou. Toque em Salvar, ou em Fechar de novo para perder a mudança."); } this.fechar(); });
    }
    diz(t) { gid("gestos-diz").textContent = t || "Escreva o número com a letra: 5C é do controle, 5M é da mão. Campo vazio não faz nada."; }
    erro(t) { return /^\d+$/.test(t) ? "Falta a letra em " + t + ": " + t + "C é do controle, " + t + "M é da mão." : t + " não existe. Os controles vão de 1C a " + CONTROLES.length + "C e as mãos de 1M a " + GESTOS.length + "M."; }
    todos(f) { for (const n in this.campos) for (const q of this.campos[n]) f(q, +n); }
    /* um botão faz uma coisa só: escrito em outra ação, sai de onde estava */
    unico(q, n) { const c = normal(q.value); let de = 0; this.todos((o, m) => { if (o !== q && normal(o.value) === c) { o.value = ""; de = m; } }); if (de && de !== n) this.diz(c + " saiu da ação " + de + " e veio para a " + n + "."); else if (!this.testando) this.diz(c + " = " + nomeDe(c) + "."); }
    encher(o) { this.todos((q, n) => { q.value = (o[n] || [])[this.campos[n].indexOf(q)] || ""; q.classList.remove("ruim"); }); }
    abrir() { this.encher(atalhos.v); this.mudou = this.avisou = false; this.J.hidden = false; this.rolo.scrollTop = 0; this.diz(); }
    fechar() { this.J.hidden = true; this.testando = false; gid("gestos-testar").setAttribute("aria-pressed", false); }
    salvar() {
        const o = {}; let ruim = null; this.todos((q, n) => { const c = normal(q.value); q.classList.toggle("ruim", c === null); if (c === null) ruim = ruim || q; else if (c) (o[n] = o[n] || []).push(c); }); if (ruim) { ruim.scrollIntoView({ block: "center" }); return this.diz(this.erro(ruim.value)); }
        const tem = l => Object.keys(o).some(n => aperta(+n) && o[n].some(c => c.endsWith(l))); for (const [l, t] of [["C", "do controle"], ["M", "da mão"]]) if (!tem(l)) { this.campos[6][0].scrollIntoView({ block: "center" }); return this.diz("Falta um número " + t + " na ação 6 ou 7 (Apertar): sem ele você não toca em nada nos óculos."); }
        this.mudou = false; const ok = atalhos.guardar(o); this.encher(atalhos.v); this.diz(ok ? "Salvo neste aparelho." : "Vale até fechar a página: o navegador não deixou guardar.");
    }
    viu(c, on) { if (!this.aberta) return; const L = this.linhas[c]; if (!L) return; L.classList.toggle("feito", on); let q = null; this.todos(o => { if (normal(o.value) === c) q = o; }); if (q) q.classList.toggle("feito", on); if (!on || !this.testando) return; const n = q ? Object.keys(this.campos).find(k => this.campos[k].includes(q)) : 0; this.diz("Você fez " + c + ": " + nomeDe(c) + ". " + (n ? "Ação " + n + ": " + ACOES[n - 1] + "." : "Está sem ação.")); if (!aperta(atalhos.acao(c))) (q || L).scrollIntoView({ block: "center" }); }
}
