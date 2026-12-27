/* =====================================================================
   salamagia — mod_37_vr.js
   O que o jogador do Quest vê e toca além da telinha: avisos no ar, plaquinhas de botão (usar o que está perto, sair do jogo, sacar a arma) e o placar do minijogo.
   Também é daqui o "pegar, mexer e soltar" dos minijogos no VR, igual com controle (gatilho) e sem controle (pinça).
   - Plaquinhas: tocar com a ponta do dedo, ou apontar e fazer a pinça / apertar o gatilho. Ficam à esquerda; somem com a telinha aberta e na luta.
   - Minijogo no VR: o módulo dele chama JM.vr.entrar(jogo, [x, z], rumo) e JM.vr.sair(jogo). jogo = {
       pegar(h) -> true se pegou · mexer(h, p, dt) a cada quadro · soltar(h, v, p) v = velocidade da mão, em m/s; h = null se a mão sumiu
       placar() -> { p: [x, y, z], giro: rumo ou null (vira para quem olha), t: título, l: [linhas] } · avisoY = altura do aviso em relação aos olhos (opcional) · botoes() -> [{ t, faz }] · centro: [x, z], raio · limpo() -> true quando as plaquinhas atrapalham (opcional) }
   Uso: JM.vr.mao(h) = ponto de pegar   JM.vr.fora(jogo) = a pessoa foi embora do lugar do jogo   JM.vr.aviso(texto)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T } = JM, { PI, min, max, abs, hypot, add, sub, mul, dot, len, norm, mix3, clamp, qAxis, qMul, qRot, qInv, qFromTo, trs, X, Y, Z } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MÃOS (ponto de pegar, velocidade)      */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const mao = h => h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.p ? add(h.p, mul(h.rd || [0, 0, -1], .05)) : null, ponta = h => h.dedo ? h.ponta ? h.dedo : null : h.pontaDedo || null;
    const historia = new Map(); let relogio = 0, rigA = null;   /* h -> [[tempo, ponto], …] dos últimos 0,25 s */
    function lembrar() {
        const r = JM.rig, pulou = rigA && (hypot(r.p[0] - rigA[0], r.p[2] - rigA[1]) > .25 || abs(r.yaw - rigA[2]) > .1); rigA = [r.p[0], r.p[2], r.yaw]; if (pulou) historia.clear();   /* teleporte ou giro não é movimento da mão */
        const vivas = new Set(JM.maos.values()); for (const h of historia.keys()) if (!vivas.has(h) && h !== (preso && preso.h)) historia.delete(h);
        for (const h of vivas) { const p = mao(h); if (!p) continue; let l = historia.get(h); if (!l) historia.set(h, l = []); l.push([relogio, p]); while (l[0][0] < relogio - .25) l.shift(); }
    }
    /* a maior velocidade média de 60 ms nos últimos 100 ms (antes disso é o recuo): ao abrir os dedos a mão já está freando */
    function velocidade(h) { const l = historia.get(h) || []; let v = [0, 0, 0], m = 0; for (let j = l.length - 1; j > 0 && l[j][0] > l[l.length - 1][0] - .1; j--) { let i = j; while (i > 0 && l[j][0] - l[i][0] < .055) i--; const dt = l[j][0] - l[i][0]; if (dt < .02) continue; const u = mul(sub(l[j][1], l[i][1]), 1 / dt), k = len(u); if (k > m && k < 14) { m = k; v = u; } } return v; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: MINIJOGO E PEGAR                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let jogo = null, desde = 0, preso = null;   /* preso = { h, p }: a mão que segura a bola ou o taco */
    function entrar(j, l, rumo) { jogo = j; desde = relogio; preso = null; JM.tela.esconder(true); JM.loco.ir(l[0], l[1], rumo); }
    function sair(j) { if (jogo !== j) return; jogo = null; if (preso) { preso.h.vr = false; preso = null; } }
    const fora = j => jogo !== j || !JM.emVR || !JM.cabeca || JM.cenario !== "salao" || relogio - desde > 1.5 && hypot(JM.cabeca.p[0] - j.centro[0], JM.cabeca.p[2] - j.centro[1]) > j.raio;
    /* começou a pinça ou o gatilho (mod_08) */
    function pegar(h) {
        if (h.placa >= 0 && placas[h.placa]) { h.vr = true; acionar(h.placa); return true; } if (h.ponto || h.alca || !jogo || preso) return false; const p = mao(h); if (!p || !jogo.pegar(h, p)) return false; preso = { h, p }; h.vr = true; JM.pulso(h, .4, 30); return true;
    }
    function soltar(h) { h.vr = false; if (!preso || preso.h !== h) return; const p = mao(h) || preso.p, v = velocidade(h); preso = null; if (jogo) jogo.soltar(h, v, p); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: PLAQUINHAS                             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const PW = .34, PH = .078, VAO = .014, MAXIMO = 4; let placas = [], itens = [], cx = null, tex = null, raio = null, marca = "", lugar = null, giro = 0, apertou = 0;
    function quais() {
        if (!gid("tela").classList.contains("mini") || JM.batalha.lutando || jogo && jogo.limpo && jogo.limpo() || preso || relogio - apertou < .35) return []; const l = [], a = JM.menu.jogoAtual();
        if (jogo) l.push(...jogo.botoes()); else { const c = JM.painel.perto(); if (c) l.push({ t: typeof c.t === "function" ? c.t() : c.t, faz: c.faz }); if (JM.batalha.convite && !(c && c.t && l[0].t === "Entrar na luta")) l.push({ t: "Entrar na luta", faz: JM.batalha.usar }); if (JM.armas.levando.length && !a) l.push({ t: JM.armas.sacada ? "Guardar a arma" : "Sacar a arma", faz: () => JM.armas.sacar(!JM.armas.sacada) }); if (JM.armas.sacada && JM.armas.ativa.t === "laser" && !a) l.push({ t: "Cartucho: " + JM.armas.CARTUCHOS[JM.armas.cartucho].nome, faz: JM.armas.trocarCartucho }); }
        if (a) l.push({ t: "Sair " + a.nome, faz: () => JM.menu.sairDoJogo(), sai: true }); return l.slice(0, MAXIMO);
    }
    function pintar(on) {
        cx.clearRect(0, 0, 640, 640); placas.forEach((b, i) => { const y = i * 160; cx.fillStyle = b.sai ? "#7a1a24" : "#1f4f70"; cx.fillRect(0, y, 640, 147); cx.strokeStyle = i === on ? "#ffffff" : b.sai ? "#ff8a7a" : "#4ac0ff"; cx.lineWidth = i === on ? 14 : 8; cx.strokeRect(6, y + 6, 628, 135); cx.fillStyle = "#f7f2e0"; cx.font = "700 56px Georgia,serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(b.t, 320, y + 76, 590); }); tex.atualizar();
    }
    function acionar(i) { const b = placas[i]; if (!b) return; apertou = relogio; JM.armas.som(620, 620, .07, "sine", .06); JM.ia.som(); b.faz(); }
    function animarPlacas(dt) {
        placas = quais(); const c = JM.cabeca; if (!placas.length) { for (const it of itens) it.oculto = true; for (const h of JM.maos.values()) { h.placa = -1; h.pz = undefined; } marca = ""; return; }
        /* à esquerda, na altura do peito; só muda de lugar quando a pessoa sai de perto ou vira, para dar tempo de tocar */
        const f = qRot(qAxis(Y, .62), c.fh), quer = add(c.p, add(mul(f, .56), [0, -.3, 0])); if (!lugar || len(sub(quer, lugar.q)) > .38) lugar = { q: quer, p: lugar && len(sub(lugar.p, quer)) < 1.5 ? lugar.p : quer }; lugar.p = mix3(lugar.p, lugar.q, 1 - Math.exp(-dt * 9)); const v = sub(c.p, lugar.p), Q = qMul(qAxis(Y, Math.atan2(v[0], v[2])), qAxis(X, -Math.asin(clamp(v[1] / len(v), -1, 1)))); let on = -1;
        const onde = i => add(lugar.p, qRot(Q, [0, -i * (PH + VAO), 0])), em = l => { if (abs(l[0]) > PW / 2 + .008) return -1; for (let i = 0; i < placas.length; i++) if (abs(l[1] + i * (PH + VAO)) < PH / 2 + .005) return i; return -1; };
        for (const h of JM.maos.values()) {
            h.placa = -1; const d = ponta(h); if (d) { const l = qRot(qInv(Q), sub(d, lugar.p)), i = em(l); if (i >= 0 && abs(l[2]) < .07) { on = i; if (h.pz !== undefined && h.pz > .006 && l[2] <= .006 && len(velocidade(h)) < 1.6) { JM.pulso(h, .6, 40); h.pz = undefined; acionar(i); break; } h.pz = l[2]; continue; } } h.pz = undefined;
            if (h.loc || h.palma || !h.rp || h.ponto || h.peca) continue; const o = qRot(qInv(Q), sub(h.rp, lugar.p)), u = qRot(qInv(Q), h.rd); if (u[2] > -.05 || o[2] < .05) continue; const t = -o[2] / u[2], i = t < 2 ? em([o[0] + u[0] * t, o[1] + u[1] * t]) : -1; if (i < 0) continue; h.placa = i; on = i; JM.extras.push([raio, trs(h.rp, qFromTo([0, 0, -1], h.rd), [1, 1, t])]);
        }
        const k = placas.map(b => b.t).join("|") + on; if (k !== marca) { marca = k; pintar(on); } itens.forEach((it, i) => { it.oculto = i >= placas.length; if (!it.oculto) it.M = trs(onde(i), Q); });
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: AVISO NO AR E PLACAR                   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let avT = 0, avI = null, avX = null, avTex = null, avP = null, plI = null, plX = null, plTex = null, plK = "";
    function quebrar(g, t, larg) { const ls = [""]; for (const p of t.split(/\s+/)) { const l = ls[ls.length - 1], n = l ? l + " " + p : p; if (g.measureText(n).width > larg && l) ls.push(p); else ls[ls.length - 1] = n; } return ls.slice(0, 3); }
    function aviso(t) {
        if (!t || !avX) return; const g = avX; g.fillStyle = "#130e18"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(5, 5, 1014, 246); g.fillStyle = "#f7f2e0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 52px Georgia,serif"; const l = quebrar(g, String(t), 950); l.forEach((x, i) => g.fillText(x, 512, 128 + (i - (l.length - 1) / 2) * 66, 980)); avTex.atualizar(); avT = 2.6 + String(t).length * .045;
    }
    function animarAviso(dt) {
        avT -= dt; avI.oculto = avT <= 0; if (avI.oculto) { avP = null; return; } const c = JM.cabeca, q = add(c.p, add(mul(c.fh, 1.35), [0, jogo && jogo.avisoY || .46, 0])); avP = avP && len(sub(avP, q)) < 2 ? mix3(avP, q, 1 - Math.exp(-dt * 5)) : q; const v = sub(c.p, avP), s = min(1, avT * 4); avI.M = trs(avP, qAxis(Y, Math.atan2(v[0], v[2])), [s, s, s]);
    }
    function animarPlacar() {
        const o = jogo && jogo.placar(); plI.oculto = !o; if (!o) return; const v = sub(JM.cabeca.p, o.p); const e = o.esc || 1; plI.M = trs(o.p, qAxis(Y, o.giro === null ? Math.atan2(v[0], v[2]) : o.giro), [e, e, e]); const k = o.t + "|" + o.l.join("|"); if (k === plK) return; plK = k; const g = plX; g.fillStyle = "#130e18"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#4ac0ff"; g.lineWidth = 10; g.strokeRect(6, 6, 1012, 500); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f5d27a"; g.font = "700 84px Georgia,serif"; g.fillText(o.t, 512, 84, 960); g.fillStyle = "#f7f2e0"; g.font = "600 66px Georgia,serif"; o.l.slice(0, 5).forEach((x, i) => g.fillText(x, 512, 190 + i * 74, 960)); plTex.atualizar();
    }

    function animar(dt) {
        relogio += dt; if (!JM.emVR || !JM.cabeca || !JM.maos) { for (const it of [...itens, avI, plI]) it.oculto = true; preso = null; return; } lembrar();
        if (preso) { if (![...JM.maos.values()].includes(preso.h)) { const h = preso.h, v = velocidade(h), p = preso.p; preso = null; if (jogo) jogo.soltar(null, v, p); } else { preso.p = mao(preso.h) || preso.p; if (jogo) jogo.mexer(preso.h, preso.p, dt); } }   /* no arremesso rápido o Quest perde a mão de vista: vale como soltar */
        animarPlacas(dt); animarAviso(dt); animarPlacar();
    }
    JM.vr = { entrar, sair, fora, pegar, soltar, mao, aviso, get jogo() { return jogo; }, get preso() { return preso; }, /* para os testes */ get placas() { return placas.map(b => b.t); }, acionar, get lugar() { return lugar; } };
    JM.registrar("vr", 96, async function () {
        const folha = (w, h, u0, v0, u1, v1) => JM.mesh(b => b.mat(0xffffff, .5, 0, T.cinema).poly([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], Z, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]])), tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); return [x, JM.canvasTex(c)]; };
        [cx, tex] = tela(640, 640); for (let i = 0; i < MAXIMO; i++) itens.push(JM.adicionar(folha(PW, PH, 0, i * .25, 1, i * .25 + 147 / 640), null, { nome: "vr", oculto: true, tex })); [avX, avTex] = tela(1024, 256); avI = JM.adicionar(folha(.8, .2, 0, 0, 1, 1), null, { nome: "vr", oculto: true, tex: avTex }); [plX, plTex] = tela(1024, 512); plI = JM.adicionar(folha(1.5, .75, 0, 0, 1, 1), null, { nome: "vr", oculto: true, tex: plTex });
        raio = JM.mesh(b => b.mat(0x4ac0ff, .5, 0, 0, .9).cyl([0, 0, 0], [0, 0, -1], .0016, .0008, 6)); JM.ganchos.push(animar);
        /* os avisos curtos do jogo (mod_27) e os alertas da telinha fechada também aparecem no ar */
        const antes = JM.aviso, erro = JM.erro, alerta = window.mostrarAlerta; JM.aviso = t => { antes(t); if (JM.emVR) aviso(t); }; JM.erro = t => { erro(t); if (JM.emVR) aviso(t); }; window.mostrarAlerta = function (t, tipo) { alerta(t, tipo); if (t && JM.emVR && gid("tela").classList.contains("mini")) aviso(t); };
    });
})();
