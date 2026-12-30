/* =====================================================================
   modelagem_3d — Atalhos.js
   Os gestos das mãos no VR e o código que cada um faz (1E a 9E e 1D a 9D = botões dos controles do Quest; S1 a S14 = funções daqui). Quem escolhe é a pessoa, na TelaGestos.js; fica guardado neste aparelho.
     atalhos.codigo(id) · atalhos.guardar({ id: código }) · PADRAO · CODIGOS (o que cada código faz) · GRUPOS (a lista da tela) · normal(texto) -> código certo, "" ou null
     new Leitor((id, ligou) => …).ler(maos, vista, dt): h.j(junta) = { p, q, r } no mundo, ou null; h.sel = a pinça do próprio Quest; h.loc, h.tq e h.fech vêm de AndarVr.js
   Prioridade é o que já se usa nos jogos: pinça do Quest = apertar; palma esquerda e pinça = menu; mão fechada = andar. Medidas de pinça iguais às do abpvr (Maos.js).
   ===================================================================== */
import { Vector3 } from "three";
export const CODIGOS = {
    "1E": ["Botão menu", "Traz a telinha"], "2E": ["Botão Y", "Traz a telinha"], "3E": ["Botão X", "Desfazer"], "4E": ["Gatilho de tiro", "Aperta (mão esquerda)"], "5E": ["Gatilho de agarrar", "Leva o personagem (mão esquerda)"], "6E": ["Analógico para a frente", "Passo para a frente"], "7E": ["Analógico para trás", "Passo para trás"], "8E": ["Analógico para a direita", "Vira para a direita"], "9E": ["Analógico para a esquerda", "Vira para a esquerda"],
    "1D": ["Botão Meta", "Menu do Quest"], "2D": ["Botão B", "Traz a telinha"], "3D": ["Botão A", "Troca entre Ferramenta, Girar ele e Andar com ele"], "4D": ["Gatilho de tiro", "Aperta (mão direita)"], "5D": ["Gatilho de agarrar", "Leva o personagem (mão direita)"], "6D": ["Analógico para a frente", "Passo para a frente"], "7D": ["Analógico para trás", "Passo para trás"], "8D": ["Analógico para a direita", "Vira para a direita"], "9D": ["Analógico para a esquerda", "Vira para a esquerda"],
    S1: ["Sistema", "Esconde ou mostra o menu"], S2: ["Sistema", "Minha sala ou sala virtual"], S3: ["Sistema", "Tamanho real"], S4: ["Sistema", "Personagem perto de mim"], S5: ["Sistema", "Personagem na mesa"], S6: ["Sistema", "Abre a IA"], S7: ["Sistema", "Salva nas Fontes"], S8: ["Sistema", "Abre esta tela de gestos"], S9: ["Sistema", "Troca de personagem aberto"], S10: ["Sistema", "Abre o microfone da IA"], S11: ["Sistema", "Dá vida ao personagem"], S12: ["Sistema", "Abre a caixa de jogos"], S13: ["Sistema", "Fixa ou solta o personagem"], S14: ["Sistema", "Abre Meu espaço"]
};
const DEDO = ["indicador", "médio", "anelar", "mínimo"], K = ["i", "m", "a", "n"], par = (t, id) => [t, id + "_e", id + "_d"];
/* colunas = [nome do gesto, id da esquerda, id da direita] ou [nome, id] */
export const GRUPOS = [
    ["Palma virada para o rosto", "Encoste o dedão no dedo.", DEDO.map((d, i) => par("Dedão + " + d, "p" + K[i]))],
    ["Dorso virado para você", "Encoste o dedão no dedo.", DEDO.map((d, i) => par("Dedão + " + d, "d" + K[i]))],
    ["As duas mãos", "Encoste e segure um instante.", [["Dorso direito + indicador esquerdo", "dorso_d"], ["Dorso esquerdo + indicador direito", "dorso_e"], ["Palma direita + indicador esquerdo", "palma_d"], ["Palma esquerda + indicador direito", "palma_e"], ["Pulso direito + indicador esquerdo", "pulso_d"], ["Pulso esquerdo + indicador direito", "pulso_e"], ["Os dois dedões + os dois mínimos", "minimos"], ["Ponta dos dois indicadores", "pontas"], ["As duas palmas juntas", "palmas"]]],
    ["Mão fechada, com a mira no chão", "Toque o polegar no lado do indicador para abrir a mira; outro toque vai até lá. Deslizar o polegar:", [par("Para a frente", "frente"), par("Para trás", "tras"), par("Para a direita", "dir"), par("Para a esquerda", "esq")]]
];
export const PRESO = "pi_d"; /* o próprio Quest usa: nenhum site pode ler nem trocar */
export const PADRAO = { pi_e: "1E", pm_e: "2E", pa_e: "3E", pn_e: "S1", pi_d: "1D", pm_d: "2D", pa_d: "3D", pn_d: "S2", di_e: "4E", dm_e: "5E", da_e: "", dn_e: "", di_d: "4D", dm_d: "5D", da_d: "", dn_d: "", dorso_d: "S5", dorso_e: "S3", palma_d: "S9", palma_e: "S6", pulso_d: "S8", pulso_e: "S4", minimos: "S10", pontas: "S11", palmas: "S12", frente_e: "6E", tras_e: "7E", dir_e: "8E", esq_e: "9E", frente_d: "6D", tras_d: "7D", dir_d: "8D", esq_d: "9D" };
export const normal = t => { let s = String(t || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); if (/^[ED]\d$/.test(s) ) s = s[1] + s[0]; return !s ? "" : s !== "1D" && CODIGOS[s] ? s : null; };
const CHAVE = "modelagem_3d_gestos";
export const atalhos = {
    v: { ...PADRAO }, ler() { try { const o = JSON.parse(localStorage.getItem(CHAVE) || "{}"); for (const k in PADRAO) if (k !== PRESO && typeof o[k] === "string" && normal(o[k]) !== null) this.v[k] = normal(o[k]); } catch (e) { /* fica o padrão */ } },
    codigo(id) { return this.v[id] || ""; }, guardar(o) { Object.assign(this.v, o, { [PRESO]: "1D" }); try { localStorage.setItem(CHAVE, JSON.stringify(this.v)); return true; } catch (e) { return false; } }
};
atalhos.ler();

const M = { junta: .02, solta: .042, espera: .07, dupla: .25, larga: .15 }, PONTAS = ["index-finger-tip", "middle-finger-tip", "ring-finger-tip", "pinky-finger-tip"], V = () => new Vector3();
export class Leitor {
    constructor(avisa) { this.avisa = avisa; this.d = null; this.cand = null; }
    /* para onde a palma aponta */
    static palma(h) { const w = h.j("wrist"), a = h.j("index-finger-phalanx-proximal"), b = h.j("pinky-finger-phalanx-proximal"); if (!w || !a || !b) return null; const n = V().subVectors(b.p, w.p).cross(V().subVectors(a.p, w.p)).normalize(); return h.lado === "left" ? n : n.negate(); }
    larga(h) { const g = h.g; h.g = null; h.pk = null; h.virada = false; h.sel = h.pulso = false; if (g) this.avisa(g.id, false); }
    ler(maos, vista, dt) { const l = maos.filter(h => h.on && h.mexe); for (const h of maos) if (!l.includes(h) && (h.g || h.pk)) this.larga(h); for (const h of l) this.mao(h, vista, dt); this.duas(l.find(h => h.lado === "left"), l.find(h => h.lado === "right"), dt); }
    mao(h, vista, dt) {
        const w = h.j("wrist"), t = h.j("thumb-tip"), n = Leitor.palma(h); if (!w || !t || !n) return this.larga(h); const D = PONTAS.map(k => { const q = h.j(k); return q ? q.p.distanceTo(t.p) : 1; }); h.virada = n.dot(V().subVectors(vista, w.p).normalize()) > (h.virada ? .5 : .65);
        if (h.g) { const g = h.g; if (g.nativo ? !h.sel : D[g.k] > M.solta && !(g.menu && this.menu(h))) { h.g = null; this.avisa(g.id, false); } return; }
        const pulso = h.pulso, menu = this.menu(h); h.pulso = false; if (h.usa || h.loc || h.tq || h.toque || this.d) { h.pk = null; return; }
        let k = D.indexOf(Math.min(...D)); if (h.sel || pulso) { /* a pinça do Quest manda, a não ser que outro dedo esteja bem mais encostado */ if (!(k && D[k] < M.junta && D[k] < D[0] - .004)) k = 0; } else if (menu) k = 0; else if (D[k] > M.junta || h.fech > .1 || !k && !h.virada) { h.pk = null; return; }
        if (k || !(h.sel || pulso)) { if (!h.pk || h.pk.k !== k) { h.pk = { k, t: 0 }; return; } if ((h.pk.t += dt) < (k === 3 ? M.dupla + .15 : M.espera) || k === 3 && this.cand && this.cand.id === "minimos") return; } h.pk = null; const lado = h.lado === "left" ? "e" : "d"; h.g = { k, menu, nativo: !k && (h.sel || pulso), id: (h.virada || menu ? "p" : "d") + K[k] + "_" + lado }; this.avisa(h.g.id, true);
    }
    /* o Quest também conta o gesto de menu dele (palma esquerda e pinça) no botão 4 da mão */
    menu(h) { const g = h.lado === "left" && h.fonte && h.fonte.gamepad; return !!(g && g.buttons[4] && g.buttons[4].pressed); }
    qual(e, d) {
        const f = h => { const w = h.j("wrist"), m = h.j("middle-finger-phalanx-proximal"), i = h.j("index-finger-tip"), a = h.j("index-finger-phalanx-proximal"), n = Leitor.palma(h), t = h.j("thumb-tip"), k = h.j("pinky-finger-tip"); return w && m && i && a && n && t && k ? { w: w.p, c: w.p.clone().lerp(m.p, .6), i: i.p, n, t: t.p, m: k.p, reto: i.p.distanceTo(w.p) / a.p.distanceTo(w.p) > 1.55 } : null; }, A = f(e), B = f(d); if (!A || !B) return null;
        /* dedão com dedão e mínimo com mínimo; ou o dedão no mínimo, nas duas mãos ao mesmo tempo */ const m = this.d && this.d.id === "minimos" ? .045 : .024; if (A.t.distanceTo(B.t) < m && A.m.distanceTo(B.m) < m && A.c.distanceTo(B.c) > .075 || A.t.distanceTo(A.m) < m && B.t.distanceTo(B.m) < m) return "minimos"; if (A.c.distanceTo(B.c) < .075 && A.n.dot(B.n) < -.7 && V().subVectors(B.c, A.c).dot(A.n) > 0) return "palmas"; if (A.reto && B.reto && A.i.distanceTo(B.i) < .02) return "pontas";
        for (const [a, b, l] of [[A, B, "d"], [B, A, "e"]]) { if (!a.reto) continue; if (a.i.distanceTo(b.w) < .035) return "pulso_" + l; const r = V().subVectors(a.i, b.c), s = r.dot(b.n), lado = r.addScaledVector(b.n, -s).length(); if (lado < .034 && s > -.032 && s < .04) return (s > 0 ? "palma_" : "dorso_") + l; } return null;
    }
    duas(e, d, dt) {
        const livre = h => h && !h.g && !h.usa && !h.loc && !h.tq && !h.toque, q = livre(e) && livre(d) ? this.qual(e, d) : null;
        if (this.d) { if (q === this.d.id) this.d.t = 0; else if ((this.d.t += dt) > M.larga) { const i = this.d.id; this.d = null; this.avisa(i, false); } return; }
        if (!q) { this.cand = null; return; } if (!this.cand || this.cand.id !== q) { this.cand = { id: q, t: 0 }; return; } if ((this.cand.t += dt) < M.dupla) return; this.d = { id: q, t: 0 }; this.cand = null; this.avisa(q, true);
    }
}
