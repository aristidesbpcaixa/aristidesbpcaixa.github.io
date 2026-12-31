/* =====================================================================
   modelagem_3d — MundoControles.js
   A tela "Controles e gestos" (Atalhos.js, TelaGestos.js) valendo dentro do mundo dos jogos, nos óculos.
   Quem manda é o que a pessoa escreveu. Botão ou gesto sem ação, ou com ação que só existe no criador, faz o de sempre no jogo: gatilho e pinça apertam, alavanca esquerda anda, a direita vira, B e Y abrem o menu, A recarrega.
   Como: antes de cada quadro o jogo recebe um controle "de mentira", já sem os botões que a pessoa trocou. O que vem das mãos passa por passaGesto().
     const c = new MundoControles(mundo); c.antes() e c.depois(dt) em volta do quadro do jogo · c.agir(n, h) faz a ação n
   ===================================================================== */
import { Quaternion, Vector3 } from "three"; import { anda, atalhos, GESTO, Leitor } from "modelagem/Atalhos";
const SO_CRIADOR = [2, 4, 10, 23, 24, 25, 26, 27, 29, 30, 39], MENU = [1, 3, 5], APERTA = [0, 6, 7, 8, 9], DELE = new Set(["1M", "6M", "7M", ...Array.from({ length: 10 }, (_, i) => i + 11 + "M")]), VAZIO = { pressed: false, touched: false, value: 0 };
export class MundoControles {
    constructor(m) {
        this.m = m; const J = m.jogador, T = m.tela, M = m.maos, g = M.gestos; this.g = m.jogar.vr.gestos;
        this.w = M.lista.map(h => { h.bt = {}; return { h, get on() { return h.ativa; }, get mexe() { return !!(h.ativa && h.fonte && h.fonte.hand); }, get lado() { return h.lado; }, get fonte() { return h.real; }, get usa() { return h.leva; }, get loc() { return h.loc; }, get tq() { return h.tq; }, get fech() { return h.fech; }, get toque() { return h.pertoTela; }, get sel() { return h.segura; }, set sel(x) { }, pulso: false, j: n => { const o = h.junta.joints && h.junta.joints[n]; return o && o.visible !== false ? { p: new Vector3().setFromMatrixPosition(o.matrixWorld), q: o.getWorldQuaternion(new Quaternion()), r: o.jointRadius || .008 } : null; } }; });
        this.leitor = new Leitor((id, on) => { const c = GESTO[id]; if (!c) return; this.g.viu(c, on); if (on && !DELE.has(c) && !this.g.testando) this.agir(this.acao(c), M.lista.find(h => h.ativa && h.lado === (/_e$/.test(id) ? "left" : "right"))); });
        /* mão fechada: o gesto é lido pelo jogo; aqui só se decide se ele anda ou faz outra coisa */
        const ler = g.ler.bind(g); g.ler = (h, j, dt) => { this.mao = h; ler(h, j, dt); this.mao = null; };
        for (const [f, id] of [["girarVR", k => k > 0 ? "esq" : "dir"], ["darPasso", k => k > 0 ? "frente" : "tras"], ["teleportar", () => "toque"]]) { const antes = J[f].bind(J); J[f] = k => { const h = this.mao; if (!h) return antes(k); this.passaGesto(GESTO[id(k) + (h.lado === "left" ? "_e" : "_d")], h, () => antes(k)); }; }
        const animar = M.animar.bind(M), troca = T.alternar.bind(T); M.animar = dt => { this.lendo = true; try { animar(dt); } finally { this.lendo = false; } }; T.alternar = () => { const h = M.lista.find(h => h.lado === "left"); if (this.lendo && h && h.fonte && h.fonte.hand) { this.g.viu("1M", true); setTimeout(() => this.g.viu("1M", false), 350); const n = this.acao("1M"); if (n && !MENU.includes(n)) return this.agir(n, h); } troca(); };
    }
    acao(c) { const n = atalhos.acao(c); return SO_CRIADOR.includes(n) ? 0 : n; }
    passaGesto(c, h, faz) { this.g.viu(c, true); setTimeout(() => this.g.viu(c, false), 350); if (this.g.testando) return; const n = this.acao(c); if (!n || anda(n)) faz(); else this.agir(n, h); }
    /* o controle como o jogo deve ver */
    antes() {
        for (const h of this.m.maos.lista) {
            if (!h.fonte) { h.real = null; h.bt = {}; continue; } if (!h.fonte.falsa) { h.real = h.fonte; h.fonte = { falsa: true, hand: h.real.hand, handedness: h.real.handedness, gamepad: h.real.gamepad }; } const R = h.real, g = R.gamepad; if (R.hand || !g) continue;
            const D = h.lado !== "left", b = [...g.buttons].map(x => ({ pressed: x.pressed, touched: x.touched, value: x.value })), on = i => !!(b[i] && b[i].pressed), T = this.g.testando, ed = (k, c, sim, nativo) => { const n = this.acao(c), dele = !T && (!n || nativo(n)); if (sim !== !!h.bt[k]) { h.bt[k] = sim; this.g.viu(c, sim); if (sim && !dele && !T) this.agir(n, h); } return dele; }, aperta = n => APERTA.includes(n);
            const gat = ed("t", D ? "6C" : "7C", on(0), aperta) || T, lado = ed("g", D ? "8C" : "9C", on(1), aperta); h.gatilho = gat && on(0) || lado && on(1); if (!lado) b[1] = VAZIO; if (!ed("a", D ? "2C" : "4C", on(4), n => D && n === 40)) b[4] = VAZIO; if (!ed("b", D ? "3C" : "5C", on(5), n => MENU.includes(n))) b[5] = VAZIO; ed("p", D ? "15C" : "20C", on(3), () => false); if (!D) ed("m", "1C", b.some((x, i) => i > 6 && x.pressed), () => false);
            const x = g.axes[2] || 0, y = g.axes[3] || 0, e = [0, 0, x, y]; [-y, y, x, -x].forEach((q, i) => { const forte = q >= Math.max(Math.abs(x), Math.abs(y)); if (!ed("s" + i, (D ? 11 : 16) + i + "C", h.bt["s" + i] ? q > .35 : q > .6 && forte, anda) && q > 0) e[i < 2 ? 3 : 2] = 0; }); h.fonte.gamepad = { buttons: b, axes: e, hapticActuators: g.hapticActuators };
        }
    }
    depois(dt) { if (this.m.emVR) this.leitor.ler(this.w, this.m.camera.getWorldPosition(new Vector3()), dt); }
    /* mirar com o controle e ir até lá */
    ate(h) { const M = this.m; if (!h || M.jogador.monta || !(h.aponta.y < -.06)) return; const t = Math.min(14, (h.origem.y - M.jogador.pos.y) / -h.aponta.y), p = h.origem.clone().addScaledVector(h.aponta, t); M.barrar(p, .3); p.y = M.piso(p); M.jogador.teleportar(p); }
    agir(n, h) {
        const M = this.m, J = M.jogar, Y = M.jogador, no = () => this.g.aberta, faz = { 11: () => Y.darPasso(.5), 12: () => Y.darPasso(-.5), 13: () => Y.girarVR(-Math.PI / 4), 14: () => Y.girarVR(Math.PI / 4), 15: () => this.ate(h), 21: () => M.verSala(!M.real), 28: () => M.falarIA(), 31: () => no() || M.controlesTela(), 32: () => M.casa.chamar(1.4), 33: () => J.falar(), 35: () => J.parar(), 36: () => J.abrirBau(), 37: () => { J.vida.lugar("fica"); M.aviso(J.nome + " fica aqui."); }, 38: () => M.ajustesTela(), 40: () => M.arsenal.recarregar(), 41: () => M.arsenal.atual && M.arsenal.sacar(), 8: () => J.segurar() }; Object.assign(faz, { 9: faz[8], 16: faz[11], 17: faz[12], 18: faz[13], 19: faz[14], 20: faz[15], 34: faz[33] }); for (const k of [...MENU, 22]) faz[k] = () => M.tela.alternar(); if (faz[n]) M.tenta(faz[n]);
    }
}
