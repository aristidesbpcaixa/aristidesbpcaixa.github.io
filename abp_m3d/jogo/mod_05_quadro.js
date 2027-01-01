/* =====================================================================
   salamagia — mod_05_quadro.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Quadro-negro mágico: as letras aparecem em giz, uma a uma, com faíscas na ponta.
   Uso: JM.quadro.mostrar(titulo, texto, {instantaneo, ritmo}) -> Promise (termina quando acaba de escrever)
        JM.quadro.limpar()   JM.quadro.parar()   JM.quadro.ponto (posição no mundo onde está escrevendo)
   Texto maior que o quadro vira páginas, trocadas sozinhas.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM, { sin, min, max, trs, Q0 } = M;
    const LX = 2048, LY = 1024, MARG = 110, TOPO = 225, LINHA = 98, FONTE = '"Segoe Print","Bradley Hand","Comic Sans MS","Marker Felt",cursive';
    const GIZ = "rgba(243,240,226,.95)", GIZ_AMARELO = "rgba(255,221,130,.95)", MAXL = Math.floor((LY - TOPO - 40) / LINHA) + 1;
    let fundo = null, c = null, tar = null, faiscas = [], sujo = null, espera = 0;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: TEXTO, QUEBRA DE LINHA E PÁGINAS       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function quebrar(texto, largura) {
        const out = [];
        for (const par of String(texto || "").split(/\n+/)) {
            let l = "";
            for (let w of par.trim().split(/\s+/)) {
                while (c.measureText(w).width > largura) { const g = letras(w); if (g.length < 2) break; let k = g.length - 1; while (k > 1 && c.measureText(g.slice(0, k).join("")).width > largura) k--; if (l) { out.push(l); l = ""; } out.push(g.slice(0, k).join("")); w = g.slice(k).join(""); }   /* palavra gigante */
                const t = l ? l + " " + w : w; if (c.measureText(t).width > largura) { out.push(l); l = w; } else l = t;
            }
            if (l) out.push(l);
        }
        return out;
    }
    /* separa em letras de verdade: um emoji ocupa duas ou mais posições no texto e não pode ser cortado */
    const corta = window.Intl && Intl.Segmenter ? new Intl.Segmenter("pt", { granularity: "grapheme" }) : null, letras = l => corta ? Array.from(corta.segment(l), x => x.segment) : Array.from(l);
    function sujar(y, h) { sujo = sujo ? [min(sujo[0], y), max(sujo[1], y + h)] : [y, y + h]; }
    function base(titulo) {
        c.drawImage(fundo, 0, 0);
        if (titulo) {
            c.textAlign = "center"; c.fillStyle = GIZ_AMARELO; let px = 74; do { c.font = px + "px " + FONTE; px -= 4; } while (c.measureText(titulo).width > LX - 240 && px > 40);
            let t = titulo; while (c.measureText(t).width > LX - 240) t = t.slice(0, -4) + "…";
            c.fillText(t, LX / 2, 108); c.strokeStyle = GIZ_AMARELO; c.lineWidth = 4; c.lineCap = "round"; const w = min(LX - 260, c.measureText(t).width + 80); c.beginPath(); for (let i = 0; i <= 40; i++) { const x = LX / 2 - w / 2 + w * i / 40, y = 138 + sin(i * .8) * 2.5; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        }
        c.textAlign = "left"; c.fillStyle = GIZ; c.font = "74px " + FONTE;
    }
    const mundo = (x, y) => { const q = JM.QUADRO; return [q.cx + q.w / 2 - x / LX * q.w, q.cy + q.h / 2 - y / LY * q.h, q.z - .02]; };   /* o quadro olha para -z */

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: API DO QUADRO                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const quadro = JM.quadro = {
        ponto: null, texto: "",
        parar() { if (!tar) return; const t = tar; tar = null; quadro.ponto = null; t.fim(); },
        limpar() { quadro.parar(); if (!c) return; base(""); quadro.texto = ""; sujo = [0, LY]; espera = 0; },
        mostrar(titulo, texto, o) {
            quadro.parar(); if (!c) return Promise.resolve();
            o = o || {}; base(titulo); quadro.texto = texto || ""; sujo = [0, LY]; espera = 0;
            const ls = quebrar(texto, LX - MARG * 2), pags = []; for (let i = 0; i < ls.length; i += MAXL) pags.push(ls.slice(i, i + MAXL));
            if (o.instantaneo) { (pags[0] || []).forEach((l, i) => c.fillText(l, MARG, TOPO + 40 + i * LINHA)); return Promise.resolve(); }
            if (!pags.length) return Promise.resolve();
            return new Promise(ok => { tar = { titulo, pags: pags.map(p => p.map(letras)), pg: 0, li: 0, ch: 0, ac: 0, pausa: .25, ritmo: o.ritmo || 17, fim: ok }; });
        }
    };
    function avancar(dt) {
        const t = tar; if (!t) return;
        if (t.pausa > 0) { t.pausa -= dt; return; }
        if (t.virar) { t.virar = false; base(t.titulo); sujo = [0, LY]; }
        t.ac += dt * t.ritmo;
        while (t.ac >= 1 && tar === t) {
            t.ac--; const pag = t.pags[t.pg], l = pag[t.li], y = TOPO + 40 + t.li * LINHA;
            const x0 = MARG + c.measureText(l.slice(0, t.ch).join("")).width; c.fillText(l[t.ch], x0, y + sin(t.ch * 1.7 + t.li) * 1.6); sujar(y - 70, 100);
            t.ch++; quadro.ponto = mundo(MARG + c.measureText(l.slice(0, t.ch).join("")).width, y - 18);
            if (/[.!?:]/.test(l[t.ch - 1]) && t.ch === l.length) t.pausa = .25;
            if (t.ch >= l.length) { t.ch = 0; t.li++; if (t.li >= pag.length) { t.li = 0; t.pg++; if (t.pg >= t.pags.length) { tar = null; quadro.ponto = null; t.fim(); } else { t.virar = true; t.pausa = 3.5; } } }
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: FAÍSCAS E LIGAÇÃO COM A CENA           */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function quadroAQuadro(dt) {
        avancar(dt);
        if (JM.prof && quadro.ponto) JM.prof.apontar = quadro.ponto;
        espera -= dt;
        if (sujo && espera <= 0) { if (sujo[1] - sujo[0] >= LY * .9) JM.quadroTex.atualizar(); else JM.quadroTex.faixa(sujo[0], sujo[1] - sujo[0]); sujo = null; espera = .12; }   /* no máximo ~8 envios por segundo */
        for (const f of faiscas) {
            f.t -= dt;
            if (f.t <= 0 && quadro.ponto) { const o = Math.random() < .3 && JM.prof ? JM.prof.ponta : quadro.ponto; f.p = [o[0], o[1], o[2]]; f.v = [(Math.random() - .5) * .35, .1 + Math.random() * .25, -Math.random() * .25]; f.t = f.d = .5 + Math.random() * .5; }
            f.it.oculto = f.t <= 0; if (f.it.oculto) continue;
            f.v[1] -= dt * .6; f.p = f.p.map((x, i) => x + f.v[i] * dt); const s = .009 * f.t / f.d; f.it.M = trs(f.p, Q0, [s, s, s]);
        }
    }
    JM.registrar("quadro", 50, async function () {
        const cnv = JM.quadroCanvas; c = cnv.getContext("2d");
        fundo = document.createElement("canvas"); fundo.width = LX; fundo.height = LY; fundo.getContext("2d").drawImage(cnv, 0, 0);
        const m = JM.mesh(b => b.mat(0xffd97a, .5, 0, 0, 1.4).ball([0, 0, 0], 1, 6));
        for (let i = 0; i < 14; i++) faiscas.push({ it: JM.adicionar(m, null, { nome: "faisca", oculto: true, cen: "salao" }), t: 0, d: 1, p: [0, 0, 0], v: [0, 0, 0] });
        JM.ganchos.push(quadroAQuadro); quadro.limpar();
    });
})();
