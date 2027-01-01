/* =====================================================================
   salamagia — mod_25_teleporte.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Círculos mágicos no chão que levam de uma sala para outra (JM.CIRCULOS, no mod_22_castelo.js: lugar, raio e destino).
   Sem destino (para), ele é só enfeite: hoje só existe o do duelo, na área externa. Com some: true, nem aparece (no salão, ali agora é a porta do castelo).
   É no lugar do círculo do salão que todo jogador nasce. Por isso um círculo com destino só funciona depois que a pessoa SAI dele uma vez e pisa de novo:
   ficar parado no lugar onde nasceu não leva ninguém embora. Parou em cima por ESPERA segundos, a luz sobe e a viagem acontece.
   Não funciona durante o Desafio nem, fora do VR, com a telinha ou o menu aberto.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M } = JM, { PI, sin, cos, min, max, hypot, clamp, qAxis, trs, X, Y, Q0 } = M;
    const ESPERA = 1.6, COR = { salao: 0x4ac0ff, fora: 0xa878e0 }, FAISCAS = 18;
    let armado = false, carga = 0, brilho = 1.2, viajou = 0, aneis = {}, luzes = [];

    /* desenho no chão, dois anéis e a estrela de seis pontas; e = brilho próprio */
    const desenho = (b, r, cor) => b.at([0, .012, 0], qAxis(X, -PI / 2), b => {
        b.mat(cor, .5, 0, 0, .95).ring([0, 0, 0], r * .955, r, .008, 56).ring([0, 0, 0], r * .8, r * .825, .008, 48).ring([0, 0, 0], r * .36, r * .385, .008, 36);
        for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, c = a + PI * 2 / 3; b.cyl([cos(a) * r * .81, sin(a) * r * .81, 0], [cos(c) * r * .81, sin(c) * r * .81, 0], .009, .009, 6); }
        for (let i = 0; i < 24; i++) { const a = i * PI / 12, k = i % 3 ? .87 : .845; b.cyl([cos(a) * r * k, sin(a) * r * k, 0], [cos(a) * r * .94, sin(a) * r * .94, 0], .006, .006, 4, 0); }
    });
    const som = (f, v) => { try { JM.loco.som(f, v); } catch (e) { } };

    function animar(dt, t) {
        const c = JM.CIRCULOS[JM.cenario]; if (!c || c.some) { for (const l of luzes) l.oculto = true; return; } for (const l of luzes) l.oculto = false; const eu = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p; if (viajou !== JM.cenario) { viajou = JM.cenario; armado = false; carga = 0; brilho = 1.2; }
        const d = hypot(eu[0] - c.p[0], eu[2] - c.p[1]); if (d > c.r + .15) armado = true;
        const pode = c.para && armado && d < c.r * .85 && !(JM.batalha && JM.batalha.lutando) && (JM.emVR || document.getElementById("tela").classList.contains("mini") && !(JM.menu && JM.menu.aberto));
        if (pode) { if (!carga) { som(330, .1); JM.aviso("Viajando para: " + JM.cenarios.nome(c.para) + "…"); } carga += dt; if (carga >= ESPERA) { carga = 0; armado = false; som(880, .14); JM.cenarios.ir(c.para); return; } } else if (carga) { carga = max(0, carga - dt * 3); if (!carga) JM.aviso("Viagem cancelada."); }
        brilho = max(0, brilho - dt); const k = clamp(carga / ESPERA, 0, 1), forca = max(k, min(1, brilho)), it = aneis[JM.cenario]; it.hi = 0;
        it.M = trs([c.p[0], .002 + .01 * k, c.p[1]], qAxis(Y, t * (.12 + k * .9)), [1, 1, 1]);
        for (const [i, l] of luzes.entries()) { const f = (i / FAISCAS + t * (.18 + .5 * forca)) % 1, a = i * 2.4 + t * .5, r = c.r * (.45 + .5 * ((i * 7) % 10) / 10), s = (.006 + .012 * forca) * sin(f * PI); l.M = trs([c.p[0] + cos(a) * r, .05 + f * (.5 + 1.7 * forca), c.p[1] + sin(a) * r], Q0, [s, s * (1 + 5 * forca), s]); l.cen = JM.cenario; }
    }
    JM.registrar("teleporte", 88, async function () {
        for (const id in JM.CIRCULOS) if (!JM.CIRCULOS[id].some) aneis[id] = JM.adicionar(JM.mesh(b => desenho(b, JM.CIRCULOS[id].r, COR[id])), null, { nome: "circulo", cen: id });
        const m = JM.mesh(b => b.mat(0x9ae0ff, .5, 0, 0, 1.6).ball([0, 0, 0], 1, 6)); luzes = Array.from({ length: FAISCAS }, () => JM.adicionar(m, null, { nome: "circulo luz", cen: "salao" }));
        JM.ganchos.push(animar);
    });
    JM.teleporte = { /* para os testes */ get estado() { return { armado, carga }; } };
})();
