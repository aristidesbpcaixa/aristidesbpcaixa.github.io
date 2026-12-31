/* =====================================================================
   modelagem_3d — Ajustes.js
   As configurações do jogo (câmera, botões, altura), que vieram da Sala de Magia. Ficam neste aparelho e valem no mundo dos jogos (Mundo.js) e na câmera de RA (Cel.js).
     ajustes.sens · ajustar("sens", 120) · pagina(cx, vr) escreve a tela
   Ajuste novo = uma linha em REGRAS; quem usa lê ajustes.nome.
   ===================================================================== */
const CHAVE = "modelagem_jogo_ajustes", pc = v => v + "%", graus = v => (v > 0 ? "+" : "") + v + "°";
/* so: "vr" ou "fora" = só aparece num deles */
const REGRAS = {
    invX: { t: "Inverter olhar para os lados", v: false, so: "fora", g: "Câmera" }, invY: { t: "Inverter olhar para cima e para baixo", v: false, so: "fora", g: "Câmera" }, sens: { t: "Sensibilidade da câmera", v: 100, min: 20, max: 250, passo: 10, diz: pc, so: "fora", g: "Câmera" }, dist: { t: "Distância da câmera", v: 31, min: 16, max: 60, passo: 1, diz: v => (v / 10).toFixed(1).replace(".", ",") + " m", so: "fora", g: "Câmera" }, fov: { t: "Campo de visão", v: 0, min: -15, max: 30, passo: 1, diz: graus, so: "fora", g: "Câmera" },
    altura: { t: "Altura da vista (para jogar sentado ou deitado)", v: 0, min: -60, max: 150, passo: 5, diz: v => v ? (v > 0 ? "+" : "−") + Math.abs(v) + " cm" : "a sua de verdade", so: "vr", g: "Altura" },
    tam: { t: "Tamanho dos botões", v: 100, min: 70, max: 140, passo: 5, diz: pc, so: "fora", g: "Botões" }, opac: { t: "Visibilidade dos botões", v: 100, min: 25, max: 100, passo: 5, diz: pc, so: "fora", g: "Botões" }, canhoto: { t: "Canhoto (troca os lados)", v: false, so: "fora", g: "Botões" }, vibrar: { t: "Vibrar", v: true, g: "Botões" }
};
const certo = (k, x) => { const r = REGRAS[k]; return r.min === undefined ? typeof x === "boolean" ? x : r.v : Number.isFinite(x) ? Math.max(r.min, Math.min(r.max, x)) : r.v; };
let g = {}; try { g = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { /* fica o padrão */ }
/* vale ao soltar o dedo, como os botões do jogo */
function aoTocar(b, f) { let id = null; b.addEventListener("pointerdown", e => { id = e.pointerId; }); b.addEventListener("pointercancel", () => { id = null; }); b.addEventListener("pointerup", e => { if (e.pointerId === id) f(); id = null; }); b.addEventListener("click", e => { if (!e.detail) f(); }); }
export const ajustes = Object.fromEntries(Object.keys(REGRAS).map(k => [k, certo(k, g[k])])), ouvintes = [];
export function ajustar(k, x) { ajustes[k] = certo(k, x); try { localStorage.setItem(CHAVE, JSON.stringify(ajustes)); } catch (e) { /* vale até fechar */ } for (const f of ouvintes) f(k); }
export function pagina(cx, vr) {
    cx.textContent = ""; const el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }; let grupo = "";
    for (const k in REGRAS) {
        const r = REGRAS[k]; if (r.so && r.so !== (vr ? "vr" : "fora")) continue; if (r.g !== grupo) el("h3", "", grupo = r.g); if (r.min === undefined) { const b = el("button", "opcao", r.t), s = el("small", "", "", b), ver = () => { b.setAttribute("aria-pressed", ajustes[k]); s.textContent = ajustes[k] ? "Ligado" : "Desligado"; }; b.type = "button"; aoTocar(b, () => { ajustar(k, !ajustes[k]); ver(); }); ver(); continue; }
        const d = el("div", "barra"), l = el("label", "", r.t + " ", d), n = el("b", "", "", l), me = el("button", "", "−", d), i = el("input", "", "", d), ma = el("button", "", "+", d); Object.assign(i, { type: "range", min: r.min, max: r.max, step: r.passo, id: "aj-" + k }); l.htmlFor = i.id; const ver = () => { i.value = ajustes[k]; n.textContent = r.diz(ajustes[k]); i.setAttribute("aria-valuetext", n.textContent); }; for (const [b, s, t] of [[me, -1, ": menos"], [ma, 1, ": mais"]]) { b.type = "button"; b.setAttribute("aria-label", r.t + t); aoTocar(b, () => { ajustar(k, ajustes[k] + s * r.passo); ver(); }); } i.oninput = () => { ajustar(k, +i.value); ver(); }; ver();
    }
    const p = el("button", "opcao", "Voltar ao padrão"); p.type = "button"; aoTocar(p, () => { for (const k in REGRAS) if (!REGRAS[k].so || REGRAS[k].so === (vr ? "vr" : "fora")) ajustar(k, REGRAS[k].v); pagina(cx, vr); });
}
