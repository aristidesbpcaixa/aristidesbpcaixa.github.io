/* modelagem_3d — Opcoes.js: as peças da tela de opções (botão, grupo, cores com número, barra), iguais no criador e no personagem importado.
     opcoes(cx, { aviso, gotas }) -> { el, bt, grupo, cores, faixa, zerar, cx } */
import { CORES, CIMENTO } from "modelagem/novo"; import { numero, nomeCor, acharCor, letra } from "modelagem/cores";
/* o toque vale ao soltar o dedo no mesmo botão */
export function aoTocar(b, f) { b.addEventListener("click", () => { if (!b.disabled) f(); }); }
let espera = 0;
export function opcoes(cx, { aviso, gotas }) {
    const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, bt = (x, f, pai, on, c = "ficha") => { const b = el("button", c, x, pai); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", !!on); aoTocar(b, f); return b; }, grupo = t => { if (t) el("h3", "", t); return el("div", "amostras"); };
    const cores = (titulo, atual, muda, lista = CORES) => {
        const t = el("h3", "com-ref", titulo); el("b", "", nomeCor(atual), t); const g = el("div", "amostras"); for (const c of lista) { const b = bt(numero(c) || "", () => muda(c), g, atual === c, "amostra"); b.style.background = c; b.style.color = letra(c); b.setAttribute("aria-label", c === CIMENTO ? "Cinza cimento, " + nomeCor(c) : "Cor " + nomeCor(c)); }
        const l = el("div", "linha ref"), i = el("input", "", "", l), n = el("input", "", "", l); i.type = "color"; i.value = atual; i.setAttribute("aria-label", "Escolher outra cor"); i.oninput = () => { clearTimeout(espera); espera = setTimeout(() => muda(i.value), 250); }; Object.assign(n, { type: "text", placeholder: "Nº ou código", maxLength: 9, autocomplete: "off" }); n.setAttribute("aria-label", titulo + ": digite o número ou o código da cor"); n.onchange = () => { const c = acharCor(n.value); if (c) muda(c); else if (n.value.trim()) aviso("Não achei a cor " + n.value.trim() + ". Digite o número dela ou um código como #c98d62.", true); }; n.onkeydown = e => { if (e.key === "Enter") n.blur(); }; if (gotas) bt("Pegar do personagem", () => gotas.pegar(muda), l, undefined, "");
    };
    const faixa = (nome, v0, f, { min = -10, max = 10, passo = 1, mostra = x => min < 0 && x > 0 ? "+" + x : x } = {}) => { const d = el("div", "barra"), l = el("label", "", nome, d), n = el("b", "", "", d), r = document.createElement("input"), poe = x => { x = Math.max(min, Math.min(max, x)); r.value = x; n.textContent = mostra(x); return x; }, m = bt("−", () => f(poe(+r.value - passo)), d, undefined, ""); Object.assign(r, { type: "range", min, max, step: passo < 1 ? .1 : 1 }); r.setAttribute("aria-label", nome); l.append(n); r.addEventListener("input", () => f(poe(+r.value))); d.append(r); const p = bt("+", () => f(poe(+r.value + passo)), d, undefined, ""); m.setAttribute("aria-label", nome + ": menos"); p.setAttribute("aria-label", nome + ": mais"); poe(v0); };
    const zerar = (l, f) => { const g = el("div", "linha"); g.style.marginTop = "12px"; bt(l, f, g, undefined, ""); return g; };
    return { el, bt, grupo, cores, faixa, zerar, cx };
}
