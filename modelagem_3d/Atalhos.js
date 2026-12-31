/* =====================================================================
   modelagem_3d — Atalhos.js
   Os botões dos controles (1C a 20C), os gestos de mão (1M a 36M) e as ações dos óculos (1 a 41). Cada ação guarda até 6 códigos; quem escolhe é a pessoa, na TelaGestos.js; fica neste aparelho.
   O mesmo número é o mesmo comando nas duas listas, do 1 ao 20. Um código faz uma ação só. NÃO mudar a numeração: é a que o dono usa.
     atalhos.acao("5M") -> número da ação ou 0 · atalhos.guardar({ ação: [códigos] }) · SO_ANDAR e COMPLETO (os dois jeitos prontos) · normal(texto) -> código certo, "" ou null
     new Leitor((id, ligou) => …).ler(maos, vista, dt): h.j(junta) = { p, q, r } no mundo, ou null; h.sel = a pinça do próprio Quest; h.loc, h.tq e h.fech vêm de AndarVr.js. GESTO[id] = código
   Medidas de pinça iguais às do abpvr (Maos.js).
   ===================================================================== */
import { Vector3 } from "three";
const LADOS = ["para a frente", "para trás", "para a direita", "para a esquerda"];
export const CONTROLES = ["Botão menu do controle esquerdo", "Botão A do controle direito", "Botão B do controle direito", "Botão X do controle esquerdo", "Botão Y do controle esquerdo", "Gatilho do controle direito", "Gatilho do controle esquerdo", "Botão lateral do controle direito", "Botão lateral do controle esquerdo", "Os dois gatilhos juntos", ...LADOS.map(l => "Analógico direito " + l), "Apertar o analógico direito", ...LADOS.map(l => "Analógico esquerdo " + l), "Apertar o analógico esquerdo"];
/* [id que o Leitor e o AndarVr avisam, nome] */
const G = [["pi_e", "Palma esquerda + dedão + indicador"], ["pa_d", "Palma direita + dedão + anelar"], ["pm_d", "Palma direita + dedão + médio"], ["pa_e", "Palma esquerda + dedão + anelar"], ["pm_e", "Palma esquerda + dedão + médio"], ["di_d", "Dorso direito + dedão + indicador"], ["di_e", "Dorso esquerdo + dedão + indicador"], ["dm_d", "Dorso direito + dedão + médio"], ["dm_e", "Dorso esquerdo + dedão + médio"], ["pincas", "Pinça das duas mãos juntas"],
    ...[["d", "direita"], ["e", "esquerda"]].flatMap(([l, n]) => [...["frente", "tras", "dir", "esq"].map((k, i) => [k + "_" + l, "Mão " + n + " fechada + polegar " + LADOS[i]]), ["toque_" + l, "Mão " + n + " fechada + toque do polegar no indicador"]]),
    ["pn_d", "Palma direita + dedão + mínimo"], ["pn_e", "Palma esquerda + dedão + mínimo"], ["da_d", "Dorso direito + dedão + anelar"], ["dn_d", "Dorso direito + dedão + mínimo"], ["da_e", "Dorso esquerdo + dedão + anelar"], ["dn_e", "Dorso esquerdo + dedão + mínimo"], ["palma_d", "Palma direita + indicador esquerdo"], ["palma_e", "Palma esquerda + indicador direito"], ["dorso_d", "Dorso direito + indicador esquerdo"], ["dorso_e", "Dorso esquerdo + indicador direito"], ["pulso_d", "Pulso direito + indicador esquerdo"], ["pulso_e", "Pulso esquerdo + indicador direito"], ["minimos", "Dedão com dedão + mínimo com mínimo"], ["minimos2", "Dedão no mínimo, nas duas mãos juntas"], ["pontas", "Pontas dos dois indicadores juntas"], ["palmas", "As duas palmas juntas"]];
export const GESTOS = G.map(g => g[1]), GESTO = Object.fromEntries(G.map((g, i) => [g[0], i + 1 + "M"]));
const ANDAR = ["Passo para a frente", "Passo para trás", "Virar para a direita", "Virar para a esquerda", "Abrir a mira no chão e ir até ela"];
export const ACOES = ["Abrir a telinha", "Trocar entre Ferramenta, Girar ele e Andar com ele", "Abrir a telinha", "Desfazer", "Abrir a telinha", "Apertar / selecionar", "Apertar / selecionar", "Pegar e levar o personagem ou o jogo", "Pegar e levar o personagem ou o jogo", "Mudar o tamanho e girar o personagem", ...ANDAR, ...ANDAR, "Trocar entre minha sala e sala virtual", "Esconder ou mostrar o menu", "Aumentar o personagem", "Diminuir o personagem", "Girar o personagem para a direita", "Girar o personagem para a esquerda", "Trocar de personagem aberto", "Abrir a IA", "Personagem na mesa", "Personagem em tamanho real", "Abrir esta tela de controles", "Trazer o personagem para perto de mim", "Microfone da IA", "Microfone da IA", "Jogar ou parar de jogar", "Abrir o baú de jogos", "Fixar o personagem no lugar", "Abrir Meu espaço (domo e altura)", "Salvar nas Fontes", "Recarregar a arma", "Guardar a arma"];
export const CAMPOS = 6, nomeDe = c => (c.endsWith("C") ? CONTROLES : GESTOS)[parseInt(c) - 1], aperta = n => n === 6 || n === 7, anda = n => n >= 11 && n <= 20, aosPoucos = n => n >= 23 && n <= 26;
const os2 = (...l) => Object.fromEntries(l.map(n => [n, [n + "C", n + "M"]]));
/* só andar, mais o mínimo para não ficar preso: chamar a telinha e apertar */
export const SO_ANDAR = os2(1, 6, 7, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20);
export const COMPLETO = { ...SO_ANDAR, ...os2(2, 3, 4, 5, 8, 9, 10), 21: ["21M"], 22: ["22M"], 27: ["27M"], 28: ["28M"], 29: ["29M"], 30: ["30M"], 31: ["31M"], 32: ["32M"], 33: ["33M"], 34: ["34M"], 35: ["35M"], 36: ["36M"] };
export const normal = t => { const s = String(t || "").toUpperCase().replace(/[^0-9A-Z]/g, ""), m = /^(\d+)([CM])$/.exec(s) || /^([CM])(\d+)$/.exec(s); if (!s) return ""; if (!m) return null; const c = /\d/.test(m[1]) ? [+m[1], m[2]] : [+m[2], m[1]]; return c[0] >= 1 && c[0] <= (c[1] === "C" ? CONTROLES : GESTOS).length ? c.join("") : null; };
const CHAVE = "modelagem_3d_controles";
export const atalhos = {
    v: {}, mapa: {},
    por(o) { this.v = {}; this.mapa = {}; ACOES.forEach((_, i) => { const n = i + 1; this.v[n] = []; for (const t of Array.isArray(o[n]) ? o[n] : []) { const c = normal(t); if (c && !this.mapa[c] && this.v[n].length < CAMPOS) { this.mapa[c] = n; this.v[n].push(c); } } }); },
    ler() { let o = null; try { o = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { /* fica o padrão */ } this.por(o && typeof o === "object" ? o : SO_ANDAR); },
    acao(c) { return this.mapa[c] || 0; }, guardar(o) { this.por(o); try { localStorage.setItem(CHAVE, JSON.stringify(this.v)); return true; } catch (e) { return false; } },
    /* algum gesto da mão fechada faz outra coisa que não andar? Aí ele também vale vendo a sala */
    punho() { for (let n = 11; n <= 20; n++) { const a = this.acao(n + "M"); if (a && !anda(a)) return true; } return false; }
};
atalhos.ler();

const K = ["i", "m", "a", "n"], M = { junta: .02, solta: .042, espera: .07, dupla: .25, larga: .15 }, PONTAS = ["index-finger-tip", "middle-finger-tip", "ring-finger-tip", "pinky-finger-tip"], V = () => new Vector3();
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
        if (k || !(h.sel || pulso)) { if (!h.pk || h.pk.k !== k) { h.pk = { k, t: 0 }; return; } if ((h.pk.t += dt) < (k === 3 ? M.dupla + .15 : M.espera) || k === 3 && this.cand && this.cand.id.startsWith("minimos")) return; } h.pk = null; const lado = h.lado === "left" ? "e" : "d"; h.g = { k, menu, nativo: !k && (h.sel || pulso), id: (h.virada || menu ? "p" : "d") + K[k] + "_" + lado }; this.avisa(h.g.id, true);
    }
    /* o Quest também conta o gesto de menu dele (palma esquerda e pinça) no botão 4 da mão */
    menu(h) { const g = h.lado === "left" && h.fonte && h.fonte.gamepad; return !!(g && g.buttons[4] && g.buttons[4].pressed); }
    qual(e, d) {
        const f = h => { const w = h.j("wrist"), m = h.j("middle-finger-phalanx-proximal"), i = h.j("index-finger-tip"), a = h.j("index-finger-phalanx-proximal"), n = Leitor.palma(h), t = h.j("thumb-tip"), k = h.j("pinky-finger-tip"); return w && m && i && a && n && t && k ? { w: w.p, c: w.p.clone().lerp(m.p, .6), i: i.p, n, t: t.p, m: k.p, reto: i.p.distanceTo(w.p) / a.p.distanceTo(w.p) > 1.55 } : null; }, A = f(e), B = f(d); if (!A || !B) return null;
        /* dedão com dedão e mínimo com mínimo; ou o dedão no mínimo, nas duas mãos ao mesmo tempo */ const m = this.d && this.d.id.startsWith("minimos") ? .045 : .024; if (A.t.distanceTo(B.t) < m && A.m.distanceTo(B.m) < m && A.c.distanceTo(B.c) > .075) return "minimos"; if (A.t.distanceTo(A.m) < m && B.t.distanceTo(B.m) < m) return "minimos2"; if (A.c.distanceTo(B.c) < .075 && A.n.dot(B.n) < -.7 && V().subVectors(B.c, A.c).dot(A.n) > 0) return "palmas"; if (A.reto && B.reto && A.i.distanceTo(B.i) < .02) return "pontas";
        for (const [a, b, l] of [[A, B, "d"], [B, A, "e"]]) { if (!a.reto) continue; if (a.i.distanceTo(b.w) < .035) return "pulso_" + l; const r = V().subVectors(a.i, b.c), s = r.dot(b.n), lado = r.addScaledVector(b.n, -s).length(); if (lado < .034 && s > -.032 && s < .04) return (s > 0 ? "palma_" : "dorso_") + l; } return null;
    }
    duas(e, d, dt) {
        const livre = h => h && !h.g && !h.usa && !h.loc && !h.tq && !h.toque, q = livre(e) && livre(d) ? this.qual(e, d) : null;
        if (this.d) { if (q === this.d.id) this.d.t = 0; else if ((this.d.t += dt) > M.larga) { const i = this.d.id; this.d = null; this.avisa(i, false); } return; }
        if (!q) { this.cand = null; return; } if (!this.cand || this.cand.id !== q) { this.cand = { id: q, t: 0 }; return; } if ((this.cand.t += dt) < M.dupla) return; this.d = { id: q, t: 0 }; this.cand = null; this.avisa(q, true);
    }
}
