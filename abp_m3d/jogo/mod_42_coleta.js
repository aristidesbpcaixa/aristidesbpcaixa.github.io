/* =====================================================================
   salamagia — mod_42_coleta.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Coleta na área externa: minério na mina, cogumelos no bosque, ervas no jardim, plantas de água e peixes no lago. Tudo vai para a mochila
   (opção "mochila", neste aparelho, sem senha), que aparece em ☰ > Inventário. A forja e o laboratório (mod_46) usam isto.
   - Fora do VR: chegar perto e tocar no botão. No VR: tocar com a mão, ou apontar e fazer a pinça / apertar o gatilho.
   - Minério pede três golpes. O que foi colhido volta depois de VOLTA segundos. Cada jogador colhe o seu: nada é mandado aos amigos.
   - Pesca: na ponta do píer. Lança, espera a boia afundar e puxa enquanto ela está no fundo.
   Coisa nova: linha em TIPOS e em ONDE, desenho em FAZ.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.fora) return;
    const { M, T } = JM, { PI, sin, cos, max, min, hypot, add, sub, mul, dot, len, qAxis, qMul, trs, X, Y, Z, Q0 } = M, gid = i => document.getElementById(i), VOLTA = 90;
    const TIPOS = { ferro: ["Ferro", "🪨", 0xb0643a], prata: ["Prata", "⚪", 0xd8dce4], ouro: ["Ouro", "🟡", 0xe8b030], safira: ["Safira", "🔷", 0x4a9ae8], ametista: ["Ametista", "🟣", 0x9a5ae0], cogumelo: ["Cogumelo vermelho", "🍄", 0xc03a34], azulado: ["Cogumelo azul", "🔵", 0x48b8cc], dourado: ["Cogumelo dourado", "🟠", 0xe0a030], roxo: ["Cogumelo roxo", "🟪", 0x9a5ad0], erva: ["Erva do jardim", "🌿", 0x5a9a40], ninfeia: ["Planta de água", "🪷", 0xe8a0c0], peixe: ["Peixe", "🐟", 0x8ab0c8] };
    const MINERIO = ["ferro", "prata", "ouro", "safira", "ametista"], COGUMELO = ["cogumelo", "azulado", "dourado", "roxo"];
    const ONDE = [["ferro", -9.6, -47.2], ["prata", -4, -47.6], ["ouro", -6.8, -50], ["safira", 8, -49.4], ["ametista", 11, -47.2], ["roxo", -46.6, -7.6], ["cogumelo", -48, -4.8], ["azulado", -52, -1.8], ["dourado", -53, 1.6], ["roxo", -50, 4], ["cogumelo", -53.6, 6], ["azulado", -46, 6.2], ["erva", -20.8, -21.6], ["erva", 21.2, -21.4], ["erva", -21, 21.6], ["erva", 21.4, 21.4], ["ninfeia", -8, 47.4], ["ninfeia", 8.4, 48], ["ninfeia", -1.9, 48.6], ["ninfeia", 1.9, 47.6]].map(([t, x, z]) => ({ t, x, z, y: MINERIO.includes(t) ? .45 : t === "ninfeia" ? .08 : .2, falta: 0, golpes: 0, it: null, bate: 0 }));
    const FAZ = t => b => { const c = TIPOS[t][2];
        if (MINERIO.includes(t)) { const o = b.M; b.M = M.mm(o, trs([0, .3, 0], qAxis(Y, 1), [.62, .52, .56])); b.mat(0x7c776f, .95, 0, T.pedra).ball([0, 0, 0], 1, 8); b.M = o; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .34 + .12 * (i % 2); b.at([cos(a) * r, .38 + .2 * sin(i * 1.7), sin(a) * r], qMul(qAxis(Y, -a), qAxis(Z, -.9)), b => b.mat(c, .25, .3, 0, .12).cyl([0, -.06, 0], [0, .1, 0], .07, .06, 6, 0).cyl([0, .1, 0], [0, .2, 0], .06, .004, 6, 0)); } }
        else if (COGUMELO.includes(t)) for (const [x, z, s] of [[0, 0, 1], [.2, .1, .6], [-.14, .18, .5]]) { b.mat(0xe4dac4, .8).cyl([x, 0, z], [x, .24 * s, z], .05 * s, .035 * s, 8, 0); b.mat(c, .5, 0, 0, .05).lathe([x, .2 * s, z], Y, [[0, .17 * s], [.05 * s, .16 * s], [.13 * s, .09 * s], [.16 * s, .01]], 14); b.mat(0xf0ece0, .7); for (let i = 0; i < 4; i++) { const a = i * 1.57 + s; b.ball([x + cos(a) * .1 * s, .305 * s, z + sin(a) * .1 * s], .018 * s, 5); } }
        else if (t === "erva") { for (let i = 0; i < 9; i++) { const a = i * 2.4; b.at([0, 0, 0], qMul(qAxis(Y, a), qAxis(Z, -.35 - .05 * i)), b => b.mat(i % 2 ? c : 0x74b050, .8).ext([[0, 0], [.05, .14], [.03, .34], [0, .44], [-.03, .34], [-.05, .14]], .008)); } b.mat(0xc8a0e8, .7).ball([0, .42, 0], .04, 7).ball([.08, .36, .05], .03, 6); }
        else { b.mat(0x4a8a3c, .6); b.cyl([0, 0, 0], [0, .02, 0], .34, .36, 18, 2).cyl([.42, 0, .2], [.42, .02, .2], .2, .21, 14, 2); for (const [n, r, h] of [[8, .15, .5], [6, .1, .2]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; b.at([0, .04, 0], qMul(qAxis(Y, a), qAxis(Z, -h - .4)), b => b.mat(c, .7).ext([[0, 0], [.04, .08], [0, r + .04], [-.04, .08]], .01)); } b.mat(0xf0c040, .6).ball([0, .08, 0], .035, 7); }
    };
    /* ---- mochila ---- */
    const tem = () => JM.opcoes.mochila, guardar = (t, n = 1) => { const m = Object.assign({}, tem()); m[t] = min(999, (m[t] || 0) + n); JM.opcao("mochila", m); JM.aviso(TIPOS[t][1] + " " + TIPOS[t][0] + " na mochila (" + m[t] + ")."); };
    function listar() { const cx = gid("arm-mochila"); if (!cx) return; cx.textContent = ""; const l = Object.keys(TIPOS).filter(t => tem()[t]); if (!l.length) { const p = document.createElement("p"); p.className = "aj"; p.textContent = "Vazia. Colha cogumelos, minério, ervas e peixes na área externa."; cx.append(p); } for (const x of JM.oficinas ? JM.oficinas.resumo() : []) { const s = document.createElement("span"); s.textContent = "🧪 " + x; cx.append(s); } for (const t of l) { const s = document.createElement("span"); s.textContent = TIPOS[t][1] + " " + TIPOS[t][0] + ": " + tem()[t]; cx.append(s); } }
    function som(f, ate, d, tipo, g) { const a = JM.ia.som(); if (!a || a.state !== "running") return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + .02); }
    function colher(o) {
        if (!o || o.falta > 0) return; o.bate = .25; if (MINERIO.includes(o.t) && ++o.golpes < 3) { som(900 + 160 * o.golpes, 300, .16, "square", .06); JM.aviso("Mais " + (3 - o.golpes) + (3 - o.golpes > 1 ? " golpes." : " golpe.")); return; }
        o.golpes = 0; o.falta = VOLTA; som(520, 1040, .22, "triangle", .1); guardar(o.t);
    }
    /* ---- pesca ---- */
    const PONTA = [0, 49.2], BOIA = [.4, .08, 52.2]; let pesca = null, boia = null, fio = null;   /* pesca = { t: quanto falta, fase: "espera" ou "puxa" } */
    function pescar() {
        if (!pesca) { pesca = { fase: "espera", t: 2.5 + Math.random() * 4 }; som(300, 140, .3, "sine", .1); JM.aviso("Espere a boia afundar…"); return; } if (pesca.fase === "espera") { pesca = null; JM.aviso("Puxou cedo demais. Lance de novo."); return; } pesca = null; som(400, 900, .3, "triangle", .12); guardar("peixe");
    }
    const noPier = p => hypot(p[0] - PONTA[0], p[2] - PONTA[1]) < 1.9;
    const eu = () => JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, botaoDe = o => ({ t: () => (MINERIO.includes(o.t) ? "Minerar " : o.t === "erva" ? "Colher " : "Pegar ") + TIPOS[o.t][0].toLowerCase(), faz: () => colher(o), coleta: o });
    /* o que dá para colher daqui: vira o botão de usar (mod_28) */
    function perto() { if (JM.cenario !== "fora") return null; const p = eu(); let b = null, bd = 2.1; for (const o of ONDE) { if (o.falta > 0) continue; const d = hypot(p[0] - o.x, p[2] - o.z) - (o.t === "ninfeia" ? 1.4 : 0); if (d < bd) { bd = d; b = o; } } if (noPier(p) && (pesca || !b || bd > .4)) return { t: () => pesca ? pesca.fase === "puxa" ? "Puxe!" : "Recolher a linha" : "Pescar", faz: pescar }; return b ? botaoDe(b) : null; }
    /* VR: a mão encostada ou o raio até 3 m */
    function alvo(h) { if (JM.cenario !== "fora") return null; const m = JM.vr.mao(h); let b = null, bd = 9; for (const o of ONDE) { if (o.falta > 0) continue; const c = [o.x, o.y, o.z]; if (m && len(sub(m, c)) < .5) return o; if (!h.rp) continue; const v = sub(c, h.rp), t = dot(v, h.rd); if (t < .1 || t > 3.4 || len(sub(v, mul(h.rd, t))) > .32) continue; if (t < bd) { bd = t; b = o; } } return b; }
    function pegar(h) { const o = alvo(h); if (o) { colher(o); JM.pulso(h, .6, 40); return true; } if (JM.cenario === "fora" && noPier(eu())) { pescar(); JM.pulso(h, .5, 40); return true; } return false; }
    function animar(dt, t) {
        for (const o of ONDE) if (o.falta > 0) o.falta -= dt; if (JM.cenario !== "fora") { pesca = null; return; } const sobre = new Set(); if (JM.emVR && JM.maos) for (const h of JM.maos.values()) if (!h.ponto && !h.loc) { const o = alvo(h); if (o) sobre.add(o); }
        for (const o of ONDE) { o.bate = max(0, o.bate - dt); const some = o.falta > 0, k = o.falta > 0 && o.falta < 1 ? 1 - o.falta : 1; o.it.oculto = some && o.falta >= 1; if (o.it.oculto) continue; const s = k * (1 + .12 * sin(o.bate * 40) * o.bate * 4); o.it.M = trs([o.x, o.t === "ninfeia" ? .05 + .012 * sin(t * 1.2 + o.x) : 0, o.z], Q0, [s, s, s]); o.it.hi = sobre.has(o) ? .35 : 0; }
        if (pesca) { pesca.t -= dt; if (!noPier(eu())) { pesca = null; JM.aviso("Você saiu do píer e recolheu a linha."); } else if (pesca.t <= 0) { if (pesca.fase === "espera") { pesca = { fase: "puxa", t: 1.8 }; som(220, 110, .2, "sine", .16); JM.aviso("Puxe!"); for (const l of ["left", "right"]) JM.pulso(l, .8, 160); } else { pesca = null; JM.aviso("O peixe escapou. Lance de novo."); } } }
        boia.oculto = fio.oculto = !pesca; if (pesca) { const y = pesca.fase === "puxa" ? -.1 : .06 + .02 * sin(t * 2.4), B = [BOIA[0], y, BOIA[2]], A = [.5, 1.5, 49.9], d = sub(B, A); boia.M = trs(B); fio.M = trs(A, M.qFromTo([0, 0, -1], M.norm(d)), [1, 1, len(d)]); }
    }
    JM.coleta = { perto, pegar, listar, TIPOS, ONDE, colher, get pesca() { return pesca; } };
    JM.registrar("coleta", 94, async function () {
        const m = {}; for (const o of ONDE) o.it = JM.adicionar(m[o.t] || (m[o.t] = JM.mesh(FAZ(o.t))), trs([o.x, 0, o.z]), { nome: "coleta", cen: "fora" });
        boia = JM.adicionar(JM.mesh(b => { b.mat(0xc83a30, .5).ball([0, 0, 0], .09, 10); b.mat(0xf0ece0, .5).cyl([0, .05, 0], [0, .2, 0], .02, .015, 6); }), null, { nome: "boia", cen: "fora", oculto: true }); fio = JM.adicionar(JM.mesh(b => b.mat(0xe8e4d8, .6).cyl([0, 0, 0], [0, 0, -1], .004, .004, 4, 0)), null, { nome: "boia", cen: "fora", oculto: true });
        document.addEventListener("jogo:opcao", e => { if (e.detail === "mochila" || e.detail === "pocoes") listar(); }); listar(); JM.ganchos.push(animar);
    });
})();
