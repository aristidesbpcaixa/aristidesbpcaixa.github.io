/* =====================================================================
   salamagia — mod_40_espelho.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   O espelho de verdade do salão e o canto da aparência: capuz, rosto, roupa e cor das luzes, vendo o resultado no reflexo.
   - O reflexo é desenhado pelo mod_03 (refletir) com o que lista() devolve. Fora do VR aparece a sala inteira; no Quest, e na qualidade "Leve",
     só as paredes e as pessoas, para não pesar. Só é desenhado com o vidro à vista e a pessoa por perto.
   - Fora do VR: "Mudar a aparência" prende a vista no espelho e abre as opções embaixo (#apa); arrastar o dedo gira o personagem.
   - No VR: a pessoa se vê inteira, com as mãos de verdade; as opções abrem na telinha.
   Lugar e tamanho: JM.ESPELHO (mod_22). Moldura, arara e balcão: aparencia, no mod_23. Opções: PAGINAS.personagem, no mod_27.
   Uso: JM.espelho.usar()   .aberto   .sair()
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, max, hypot, abs, add, qAxis, qMul, qRot, trs, X, Y, Z } = M, gid = i => document.getElementById(i), E = JM.ESPELHO;
    let aberto = false, corpo = null, giro = 0, L = [], gesto = null, marcaG = "", ult = 0;
    const PERTO = 5, leve = () => JM.emVR || JM.opcoes.qualidade === "baixa", eu = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p;
    const cantos = []; for (const i of [-1, 1]) for (const y of [E.y0, E.y0 + E.h]) cantos.push([E.x + i * E.w / 2, y, E.z]);
    /* o corpo de quem joga, que fora do espelho não aparece */
    function euMesmo(dt) {
        const meu = JM.modelos && JM.modelos.eu; if (meu) return JM.emVR ? meu.concat((JM.extras || []).map(e => [e[0], e[1]])) : meu;   /* modelo .glb escolhido em Meus modelos (mod_50) */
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
        if (aberto && (JM.emVR || JM.cenario !== "salao" || JM.batalha.lutando)) sair();
    }
    function camera() { if (!aberto || JM.emVR) return null; const d = innerWidth > innerHeight; return { p: [E.x, 1.62, E.z - (d ? 1.35 : 1.25)], q: qMul(qAxis(Y, PI), qAxis(X, d ? -.2 : -.2)), desvio: d ? [.5, 0] : [0, .5] }; }
    function usar() {
        if (JM.emVR) return JM.tela.jogo("personagem"); if (aberto) return; aberto = true; JM.preso = true; JM.camera = camera; JM.cam.fixa = null; JM.cam.p = [E.x, JM.cam.p[1], E.z - 1.3]; JM.cam.yaw = PI; JM.cam.pit = 0; document.body.classList.add("bolando", "espelhando"); JM.tela.esconder(true); JM.menu.aparencia(gid("apa-linhas")); gid("apa").hidden = false; gid("apa-linhas").scrollTop = 0;
    }
    function sair() { if (!aberto) return; aberto = false; JM.preso = false; JM.camera = null; JM.cam.yaw = PI; JM.cam.pit = 0; JM.cam.p = [E.x, JM.cam.p[1], E.z - 1.9]; document.body.classList.remove("bolando", "espelhando"); gid("apa").hidden = true; }
    function sortear() { const s = l => l[Math.random() * l.length | 0], cor = () => s([0x2f6fb0, 0x24406e, 0xa82a30, 0x3c8a4a, 0x7a3c90, 0xd08a2a, 0xe6dfcf, 0x1d1b22, 0x146a64, 0x5c1f3a]); JM.opcao("chapeu", cor()); JM.opcao("camisa", cor()); JM.opcao("baixo", cor()); JM.opcao("rosto", s(["nada", "oculos", "visor", "mascara"])); JM.opcao("luz", s([0x20c0f0, 0xff2aa0, 0x5aff9a, 0xffa030, 0x8fa0b4])); JM.menu.aparencia(gid("apa-linhas")); }
    JM.espelho = { z: E.z, cantos, item: null, apagado: null, ve: o => L.length > 0 && o[2] < E.z - .02, lista: () => L, escala: () => JM.emVR ? .6 : aberto && !leve() ? 1.25 : JM.opcoes.qualidade === "alta" ? 1 : .8, usar, sair, sortear, get aberto() { return aberto; } };
    JM.registrar("espelho", 97, async function () {
        JM.espelho.item = JM.adicionar(JM.mesh(b => { const x = E.x, w = E.w / 2, a = E.y0, c = E.y0 + E.h; b.mat(0xffffff, .5, 0, T.espelho).poly([[x + w, a, E.z], [x - w, a, E.z], [x - w, c, E.z], [x + w, c, E.z]], [0, 0, -1]); }), null, { nome: "vidro", cen: "salao" });
        /* de longe, o vidro fica só com um reflexo escuro */ const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createLinearGradient(0, 0, 64, 64); f.addColorStop(0, "#211d1f"); f.addColorStop(.5, "#3a3536"); f.addColorStop(1, "#171416"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); JM.espelho.apagado = JM.canvasTex(c);
        gid("apa-pronto").onclick = () => JM.menu.sairDoJogo(); gid("apa-sorte").onclick = sortear; JM.ganchos.push(animar);
    });
})();
