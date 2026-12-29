/* =====================================================================
   salamagia — mod_40_espelho.js
   O espelho de verdade do salão. As opções da aparência ficam só na telinha (página Personagem), dentro e fora do VR.
   - O reflexo é desenhado pelo mod_03 (refletir) com o que lista() devolve. Fora do VR aparece a sala inteira; no Quest, e na qualidade "Leve",
     só as paredes e as pessoas, para não pesar. Só é desenhado com o vidro à vista e a pessoa por perto.
   Lugar e tamanho: JM.ESPELHO (mod_22). Moldura, arara e balcão: aparencia, no mod_23. Opções: PAGINAS.personagem, no mod_27.
   Uso: JM.espelho.sortear()
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, max, hypot, abs, add, qAxis, qMul, qRot, trs, X, Y, Z } = M, E = JM.ESPELHO;
    let giro = 0, L = [], gesto = null, marcaG = "", ult = 0;
    const PERTO = 5, leve = () => JM.emVR || JM.opcoes.qualidade === "baixa", eu = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p;
    const cantos = []; for (const i of [-1, 1]) for (const y of [E.y0, E.y0 + E.h]) cantos.push([E.x + i * E.w / 2, y, E.z]);
    /* o corpo de quem joga, que fora do espelho não aparece */
    function euMesmo(dt) {
        const l = [], q = JM.emVR ? JM.cabeca.q : qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), p = eu(), y = JM.emVR ? 0 : JM.cam.y; if (JM.emVR) { const f = JM.cabeca.fh; let d = Math.atan2(-f[0], -f[2]) - giro; d -= 2 * PI * Math.round(d / (2 * PI)); giro += d * (1 - Math.exp(-dt * 5)); } else giro = JM.cam.yaw;
        const c = JM.menu.corpo, tras = qRot(qAxis(Y, giro), [0, 0, .04]), alto = max(.45, p[1] - y - .13), Mc = trs([p[0] + tras[0], y, p[2] + tras[2]], qAxis(Y, giro), [1, alto / 1.4, 1]); if (!c.length) return l; l.push([c[0].mesh, trs(add(p, qRot(q, [0, 0, .06])), q)], [c[1].mesh, Mc]); const maos = JM.emVR && JM.maos && JM.maos.size; if (!maos) l.push([c[2].mesh, Mc]);
        if (JM.emVR) for (const e of JM.extras || []) l.push([e[0], e[1]]);
        else { const R = JM.armas.resumo(), k = JSON.stringify(R); if (k !== marcaG) { marcaG = k; gesto = JM.armas.certoResumo(R); } if (gesto) { const a = []; JM.armas.noAmigo(a, gesto, { p, giro, ato: JM.armas.gestoAtual, armasVR: null, cen: "salao" }, alto / 1.4, dt); for (const [m, x] of a) l.push([m, x]); } }
        return l;
    }
    function animar(dt, t) {
        const p = eu(); L = []; if (JM.cenario === "salao" && p && p[2] < E.z && hypot(p[0] - E.x, p[2] - E.z) < PERTO) {
            const so = leve(); for (const it of JM.cena) if (!it.oculto && it !== JM.espelho.item && it.nome !== "jogador" && (it.cen ? it.cen.includes("salao") : true) && (!so || it.nome === "castelo" || it.nome === "amigo" || it.nome === "letreiros")) L.push([it.mesh, it.M, it.tex]);
            for (const [m, x] of JM.visitas || []) L.push([m, x]); L.push(...euMesmo(dt));
        }
    }
    function sortear() { const s = l => l[Math.random() * l.length | 0], cor = () => s([0x2f6fb0, 0x24406e, 0xa82a30, 0x3c8a4a, 0x7a3c90, 0xd08a2a, 0xe6dfcf, 0x1d1b22, 0x146a64, 0x5c1f3a]); JM.opcao("chapeu", cor()); JM.opcao("camisa", cor()); JM.opcao("baixo", cor()); JM.opcao("rosto", s(["nada", "oculos", "visor", "mascara"])); JM.opcao("luz", s([0x20c0f0, 0xff2aa0, 0x5aff9a, 0xffa030, 0x8fa0b4])); }
    JM.espelho = { z: E.z, cantos, item: null, apagado: null, ve: o => L.length > 0 && o[2] < E.z - .02, lista: () => L, escala: () => JM.emVR ? .6 : JM.opcoes.qualidade === "alta" ? 1 : .8, sortear };
    JM.registrar("espelho", 97, async function () {
        JM.espelho.item = JM.adicionar(JM.mesh(b => { const x = E.x, w = E.w / 2, a = E.y0, c = E.y0 + E.h; b.mat(0xffffff, .5, 0, T.espelho).poly([[x + w, a, E.z], [x - w, a, E.z], [x - w, c, E.z], [x + w, c, E.z]], [0, 0, -1]); }), null, { nome: "vidro", cen: "salao" });
        /* de longe, o vidro fica só com um reflexo escuro */ const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 64, 64); f.addColorStop(0, "#211d1f"); f.addColorStop(.5, "#3a3536"); f.addColorStop(1, "#171416"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); JM.espelho.apagado = JM.canvasTex(c);
        JM.ganchos.push(animar);
    });
})();
