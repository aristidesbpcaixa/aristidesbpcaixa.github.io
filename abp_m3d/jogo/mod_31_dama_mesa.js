/* =====================================================================
   salamagia — mod_31_dama_mesa.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Mesa de dama do salão (lugar em JM.MESA_DAMA, mod_22; a mesa em si é do mod_23): o jogador fica com as claras e a Flora com as vermelhas.
   - Tocar na peça e depois na casa, ou arrastar. No VR: pinça perto da peça, ou apontar de longe e arrastar.
   - Numa captura de várias peças dá para ir de casa em casa (parcial) ou direto para a última. Sem escolha, o resto anda sozinho.
   - As regras e o raciocínio estão no mod_30_dama_regras.js. A partida fica no registro 17 do banco do jogo { nivel, lances: [caminhos] }.
   - Contra um amigo (mod_21, mensagens t: "da"): { cam, n } lance · { nova } revanche · { sai }.
   Uso: JM.dama.irParaMesa()  .nova()  .voltar()  .dica()  .nivel("facil"|"medio"|"dificil")
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !window.DamaRegras) return;
    const D = DamaRegras, { M } = JM, { PI, sin, min, max, abs, hypot, add, sub, mul, len, mix3, clamp, trs, Y } = M, gid = i => document.getElementById(i);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: MEDIDAS                               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const [OX, OZ] = JM.MESA_DAMA, TOPO = .774, CASA = .068, ALTO = .0145;   /* metros; ALTO = altura de uma pedra */
    const centro = s => [OX + ((s & 7) - 3.5) * CASA, TOPO, OZ + (3.5 - (s >> 3)) * CASA], casaEm = (x, z) => { const f = Math.floor((x - OX) / CASA + 4), r = Math.floor(4 - (z - OZ) / CASA); return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1; };
    const N = D.nome, NOMES = ["", "pedra", "dama"], ultima = l => l.cam[l.cam.length - 1], igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: A PARTIDA                             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* EU = 1 joga com as claras, -1 com as vermelhas; rival = id do amigo; parc = casas já andadas de uma captura que ainda não terminou */
    let jogo = D.novo(), hist = [D.chave(jogo)], feitos = [], legais = D.legais(jogo), acabou = null, nivel = "medio", ativa = false, pensando = 0, vez = 0, EU = 1, rival = null, nomeRival = "", semGuardar = false;
    let pecas = [], malha = {}, sel = null, parc = null, segura = null, dicaL = null, dicaAte = 0, marcas = null, refaz = true;
    const viva = s => pecas.find(p => p.casa === s), naSala = () => JM.cenario === "salao", dizer = t => { if (naSala()) JM.aviso(t); const e = gid("da-estado"); if (e && e.textContent !== t) e.textContent = t; };
    /* capturadas: em pilhas de quatro, ao lado do tabuleiro */
    const fora = p => { const l = p.cor < 0 ? 1 : -1; return [OX + l * .4, TOPO - .012 + (p.ordem % 4) * ALTO, OZ + l * (.2 - (p.ordem >> 2) * .075)]; }, casaDe = p => p.casa < 0 ? fora(p) : centro(p.casa);
    /* leva a peça pelos pontos da rota, um por vez */
    const voa = (p, rota, seg, arco, espera) => { p.rota = rota.slice(); p.ini = p.pos; p.t = -(espera || 0) / seg; p.seg = seg; p.arco = arco; };
    function toc(f, g) { const a = JM.ia.som(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .06); v.gain.setValueAtTime(g || .16, t); v.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(v).connect(a.destination); o.start(t); o.stop(t + .1); }
    function montar() { for (const p of pecas) JM.cena.splice(JM.cena.indexOf(p.it), 1); pecas = []; const e = D.novo(); for (let s = 0; s < 64; s++) if (e.c[s]) { const p = { casa: s, cor: e.c[s], tipo: 1, pos: centro(s), ordem: 0, rota: null }; p.it = JM.adicionar(malha[e.c[s]], trs(p.pos), { nome: "dama", cen: "salao" }); pecas.push(p); } }
    const vestir = p => { p.it.mesh = malha[p.tipo * p.cor]; };
    /* jeito: "ela" (devagar), "rival", "mao" (a peça já está na casa) ou "ja" (sem animação); ate = quantas casas do caminho já foram andadas */
    function aplicar(l, jeito, ate) {
        const p = viva(l.cam[0]) || viva(l.cam[(ate || 1) - 1]), foto = pecas.map(q => [q, q.casa, q.tipo, q.ordem]), seg = jeito === "ela" ? .7 : jeito === "rival" ? .5 : .2, resta = l.cam.slice(ate || 1);
        const ord = pecas.filter(q => q.casa < 0 && q.cor === -p.cor).length; l.com.forEach((s, i) => { const x = viva(s); x.casa = -1; x.ordem = ord + i; if (jeito === "ja") x.pos = casaDe(x); else voa(x, [casaDe(x)], .5, .1, seg * min(i + 1, resta.length || 1) + (jeito === "ela" ? .1 : 0)); });
        p.casa = ultima(l); if (l.vira) p.tipo = 2; if (jeito === "ja") { p.pos = casaDe(p); vestir(p); } else if (jeito === "mao") voa(p, [casaDe(p)], .12, 0); else voa(p, resta.map(centro), seg, l.com.length || jeito === "ela" ? .06 : .012);
        const g = { l, tipo: l.vira ? 1 : p.tipo, foto, u: D.fazer(jogo, l) }; feitos.push(g); hist.push(D.chave(jogo)); legais = D.legais(jogo); acabou = D.fim(jogo, hist, legais); sel = parc = dicaL = null; refaz = true; return g;
    }
    function desfazer1() { const g = feitos.pop(); D.desfazer(jogo, g.u); hist.pop(); for (const [q, casa, tipo, ordem] of g.foto) { const mudou = q.casa !== casa; q.casa = casa; q.ordem = ordem; q.tipo = tipo; vestir(q); if (mudou) voa(q, [casaDe(q)], .4, .06); } legais = D.legais(jogo); acabou = null; sel = parc = dicaL = null; refaz = true; }
    const descrever = g => { const l = g.l, n = l.com.length; return N(l.cam[0]) + " para " + N(ultima(l)) + (n ? ", tomou " + n + (n > 1 ? " peças" : " peça") : "") + (l.vira ? " e virou dama" : ""); };
    const obriga = () => legais.length && legais[0].com.length;
    function anunciar(g, ela) {
        const quem = ela ? (rival ? nomeRival : "Flora") + ": " : "Você: ", fala = (t, e) => { if (!rival) JM.aula.comentar("Dama", e || t, t); };
        if (acabou === "ganhou") { dizer(quem + descrever(g) + ". " + (ela ? (rival ? nomeRival : "A Flora") + " venceu." : "Você venceu!")); fala(ela ? "Fim de jogo! Foi uma bela partida. Vamos jogar de novo?" : "Você me venceu na dama! Que jogada brilhante!"); }
        else if (acabou) { dizer(quem + descrever(g) + ". Empate: " + acabou + "."); fala("Empatamos! Uma partida muito equilibrada."); }
        else dizer(quem + descrever(g) + "." + (ela ? obriga() ? " Sua vez: você precisa capturar." : " Sua vez." : rival ? " Vez de " + nomeRival + "." : " A Flora está pensando…"));
    }
    const guardar = () => { if (JM.banco.aberto && !rival && !semGuardar) regGravar(17, { nivel, lances: feitos.map(g => g.l.cam) }).catch(e => console.warn("Dama não guardada:", e.message)); };
    function comecar() { if (ativa) return; ativa = true; if (!feitos.length && !rival) JM.aula.comentar("Dama", "Você joga com as claras e começa. Capturar é obrigatório!", "Vamos jogar dama! Você tem as claras e começa. Lembre: capturar é obrigatório."); }
    function jogar(l, jeito, ate) { comecar(); const g = aplicar(l, jeito, ate); toc(l.com.length ? 210 : 300); anunciar(g, false); guardar(); if (rival) { JM.amigos.enviar({ t: "da", cam: l.cam, n: feitos.length }, rival); if (acabou) JM.amigos.mostrar(); return; } if (!acabou) vezDela(); }

    /* a Flora pensa numa linha à parte (Worker); sem ele, na própria página */
    let trab = null, pedidos = new Map(), nPed = 0, arquivo = "jogo/mod_30_dama_regras.js";
    function pensar(nv) {
        const d = { id: ++nPed, e: D.copia(jogo), nivel: nv, hist: hist.slice() }, aqui = () => new Promise(ok => setTimeout(() => ok(D.pensar(d.e, nv === "dificil" ? "medio" : nv, d.hist)), 30));
        if (trab === null) try { trab = new Worker(arquivo); trab.onmessage = m => { const f = pedidos.get(m.data.id); pedidos.delete(m.data.id); if (f) f.ok(m.data.r); }; trab.onerror = () => { trab = false; for (const f of pedidos.values()) f.aqui().then(f.ok); pedidos.clear(); }; } catch (e) { trab = false; }
        if (!trab) return aqui(); return new Promise(ok => { pedidos.set(d.id, { ok, aqui }); trab.postMessage(d); });
    }
    async function vezDela() {
        const id = ++vez; pensando = id;
        try { const [r] = await Promise.all([pensar(nivel), new Promise(ok => setTimeout(ok, 1100))]); if (id !== vez || !r) return; pensando = 0; const l = legais.find(x => igual(x.cam, r.lance.cam)); if (!l) return; const g = aplicar(l, "ela"); JM.prof.varinha = viva(ultima(l)).pos; anunciar(g, true); guardar(); }
        catch (e) { console.error(e); if (id === vez) dizer("⚠️ A Flora não conseguiu jogar. Use Voltar jogada."); } finally { if (pensando === id) pensando = 0; }
    }
    /* devolve à casa de saída a peça que estava na mão ou no meio de uma captura */
    function largar() { const p = segura ? segura.p : parc && viva(parc[0]); if (segura) { segura.h.peca = null; segura = null; } parc = null; if (p) voa(p, [casaDe(p)], .2, 0); refaz = true; }
    function zerar() { largar(); vez++; pensando = 0; if (JM.prof) JM.prof.varinha = null; jogo = D.novo(); hist = [D.chave(jogo)]; feitos = []; legais = D.legais(jogo); acabou = null; sel = dicaL = null; refaz = true; montar(); }
    function voltar() { if (rival) return dizer("Contra um amigo não dá para voltar jogada."); largar(); if (!feitos.length) return dizer("Ainda não há jogada para voltar."); vez++; pensando = 0; JM.prof.varinha = null; do desfazer1(); while (jogo.v < 0 && feitos.length); dizer("Jogada desfeita. Sua vez."); guardar(); }
    /* ---- contra um amigo: só vale o lance que existe, na vez dele ---- */
    const corEu = () => EU > 0 ? "claras" : "vermelhas";
    function comRival(id, nome, lado) { zerar(); rival = id; nomeRival = nome; EU = lado; ativa = true; irParaMesa(); }
    function doRival(id, m) {
        if (id !== rival) return; if (m.sai) return semRival(nomeRival + " saiu da partida."); if (m.nova && acabou) return revanche();
        if (!Array.isArray(m.cam) || jogo.v * EU > 0 || acabou || m.n !== feitos.length + 1) return; const l = legais.find(x => igual(x.cam, m.cam)); if (!l) return; const g = aplicar(l, "rival"); toc(l.com.length ? 210 : 300); anunciar(g, true);
    }
    function semRival(t) { if (!rival) return; rival = null; EU = 1; semGuardar = true; zerar(); ativa = false; semGuardar = false; botoes(); carregar().catch(e => console.warn(e)).then(() => { if (t) { dizer(t); mostrarAlerta(t); } }); JM.amigos.mostrar(); }
    function revanche() { EU = -EU; zerar(); ativa = true; irParaMesa(); }
    const botoes = () => { gid("da-nova").textContent = rival ? "Revanche" : "Nova partida"; gid("da-voltar").textContent = rival ? "Sair da partida" : "Voltar jogada"; gid("da-dica").disabled = !!rival; };
    function nova() { if (rival) { if (!acabou) return dizer("Termine a partida ou toque em Sair da partida."); JM.amigos.enviar({ t: "da", nova: 1 }, rival); return revanche(); } zerar(); ativa = false; comecar(); dizer("Nova partida. Você joga com as claras: comece."); guardar(); }
    async function dica() { if (rival) return; if (acabou || jogo.v < 0) return dizer(acabou ? "A partida acabou. Toque em Nova partida." : "Espere a Flora jogar."); const n = feitos.length; dizer("Procurando uma boa jogada…"); const r = await pensar("dificil"); if (!r || n !== feitos.length) return; largar(); dicaL = r.lance; dicaAte = 9; sel = null; refaz = true; dizer("Dica: " + r.lance.cam.map(N).join(" para ") + "."); }
    function mudarNivel(n, calado) { if (!D.NIVEIS[n]) return; nivel = n; for (const b of document.querySelectorAll("[data-da-nivel]")) { b.classList.toggle("on", b.dataset.daNivel === n); b.setAttribute("aria-pressed", b.dataset.daNivel === n); } if (!calado) { dizer("Nível: " + { facil: "fácil", medio: "médio", dificil: "difícil" }[n] + "."); guardar(); } }
    async function carregar() {
        if (rival) return; if (feitos.length) return guardar(); const d = await regLer(17); if (!d || feitos.length || rival) return; mudarNivel(d.nivel, true); for (const cam of d.lances || []) { const l = !acabou && Array.isArray(cam) && legais.find(x => igual(x.cam, cam)); if (!l) break; aplicar(l, "ja"); }
        if (!feitos.length) return; ativa = !acabou; const e = gid("da-estado"); e.textContent = acabou ? "A última partida acabou. Toque em Nova partida." : jogo.v > 0 ? "Partida retomada. Sua vez." : "Partida retomada. A Flora está pensando…"; if (!acabou && jogo.v < 0) vezDela();
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: PEGAR, ARRASTAR E SOLTAR               */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const pontoMao = h => h.mouse ? null : h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : h.dedo ? null : h.rp, perto = p => p && abs(p[0] - OX) < .46 && abs(p[2] - OZ) < .36 && p[1] > TOPO - .04 && p[1] < TOPO + .14;
    function noTampo(h, y) { if (!h.rp || h.rd[1] > -.02) return null; const t = (y - h.rp[1]) / h.rd[1]; return t > 0 ? add(h.rp, mul(h.rd, t)) : null; }
    function mirar(h) { const q = noTampo(h, TOPO + ALTO * .7); if (!q) return null; const s = casaEm(q[0], q[2]); return s < 0 ? null : { s, t: len(sub(q, h.rp)) }; }
    /* lances que ainda cabem: os que começam pelo caminho já andado, ou pela casa escolhida */
    const cabem = () => parc ? legais.filter(l => parc.every((s, i) => l.cam[i] === s)) : sel === null ? [] : legais.filter(l => l.cam[0] === sel);
    const nPasso = () => parc ? parc.length : 1, alvos = () => { const n = nPasso(), a = new Set(); for (const l of cabem()) { a.add(l.cam[n]); a.add(ultima(l)); } return a; };
    /* tenta ir para a casa s; naMao = a peça foi arrastada até lá. true = andou */
    function irPara(s, naMao) {
        const ls = cabem(), n = nPasso(), diretos = ls.filter(l => ultima(l) === s), um = l => l.com.length && diretos.every(x => igual([...x.com].sort(), [...l.com].sort()));
        if (diretos.length && (diretos.length === 1 || um(diretos[0])) && !ls.some(l => l.cam[n] === s && ultima(l) !== s)) { const l = diretos[0]; jogar(l, naMao || l.cam.length === n ? "mao" : "", naMao ? l.cam.length : n); return true; }
        const segue = ls.filter(l => l.cam[n] === s); if (!segue.length) return false; if (segue.length === 1) { jogar(segue[0], segue[0].cam.length === n + 1 && naMao ? "mao" : "", naMao && segue[0].cam.length > n + 1 ? n + 1 : segue[0].cam.length === n + 1 && naMao ? n + 1 : n); return true; }
        const p = viva(ls[0].cam[0]); parc = segue[0].cam.slice(0, n + 1); sel = ls[0].cam[0]; voa(p, [centro(s)], .2, naMao ? 0 : .05); toc(300); refaz = true; dizer("Continue a captura: escolha a próxima casa."); return true;
    }
    function porque(p) { return obriga() ? "Capturar é obrigatório" + (legais[0].com.length > 1 ? ", e vale a jogada que toma mais peças" : "") + ". Use uma peça acesa." : p.tipo === 2 ? "Essa dama está sem saída." : "Essa peça não tem jogada agora."; }
    function pegar(h) {
        if (!naSala()) return false; if (segura) return segura.h === h; const q = pontoMao(h), mao = perto(q); if (!mao && h.ponto) return false; const m = mao ? null : mirar(h); if (!mao && (!m || m.t > (h.mouse ? 2.4 : 3))) return false;
        const s = mao ? casaEm(q[0], q[2]) : m.s, dela = parc ? parc[parc.length - 1] : -1, p = s === dela ? viva(parc[0]) : parc && s === parc[0] ? null : viva(s);
        if (acabou) { dizer("A partida acabou. Toque em Nova partida."); return true; } if (jogo.v * EU < 0) { if (p) dizer(rival ? "Espere: é a vez de " + nomeRival + "." : "Espere: a Flora está pensando."); return true; }
        if ((sel !== null || parc) && !(p && p.cor === EU) && irPara(s)) return true; if (!p || p.cor !== EU) { if (parc) dizer("Continue a captura nas casas verdes."); else if (sel !== null) { sel = null; refaz = true; } return true; }
        if (parc && s !== dela) { dizer("Termine a captura com a peça que já está andando."); return true; } comecar(); if (!parc && !legais.some(l => l.cam[0] === s)) { sel = null; refaz = true; dizer(porque(p)); return true; }
        segura = { p, h, mao, antes: sel === p.casa, y: mao ? clamp(q[1] - p.pos[1], 0, ALTO * 2) : 0, casa: s }; h.peca = p; sel = p.casa; dicaL = null; refaz = true; toc(420, .06); return true;
    }
    function soltar(h) {
        if (!segura || segura.h !== h) return; const { p, antes, casa } = segura, s = segura.sobre; h.peca = null; segura = null; refaz = true; if (s >= 0 && s !== casa && irPara(s, true)) return;
        voa(p, [centro(parc ? parc[parc.length - 1] : p.casa)], .2, 0); if (s === casa || s === undefined) { if (antes && !parc) sel = null; toc(300, .05); return; } if (!parc) sel = null; toc(130, .1); dizer(obriga() ? "Capturar é obrigatório. As luzes verdes mostram para onde ir." : "Essa jogada não vale. As luzes verdes mostram as casas permitidas.");
    }
    /* chamado pelo mod_08 em cada quadro do VR: realce e comprimento do raio */
    function apontar(h) { h.da = null; if (!naSala()) return null; if (segura && segura.h === h) return !segura.mao && segura.ponto ? len(sub(segura.ponto, h.rp)) : null; if (h.peca) return null; const q = pontoMao(h), mao = perto(q); if (!mao && h.ponto) return null; const m = mao ? { s: casaEm(q[0], q[2]), t: 0 } : mirar(h); if (!m || m.t > 3) return null; const p = viva(m.s); h.da = p && p.cor === EU ? p : null; return mao ? null : m.t; }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: ANIMAÇÃO E LUZES DAS CASAS             */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function luzes() {
        for (const g of Object.values(marcas)) for (const it of g) it.oculto = true; const n = {}, poe = (k, s) => { const it = marcas[k][n[k] = (n[k] === undefined ? -1 : n[k]) + 1]; if (it) { const c = centro(s); it.oculto = false; it.M = trs([c[0], TOPO + .0012, c[2]]); } };
        const u = feitos[feitos.length - 1]; if (u) { poe("ultimo", u.l.cam[0]); poe("ultimo", ultima(u.l)); } if (dicaL) for (const s of dicaL.cam) poe("sel", s);
        if (jogo.v * EU > 0 && !acabou && ativa) { if (sel !== null) { poe("sel", parc ? parc[parc.length - 1] : sel); for (const s of alvos()) poe("livre", s); } else if (obriga()) for (const s of new Set(legais.map(l => l.cam[0]))) poe("obriga", s); }
    }
    function animar(dt) {
        if (segura && !naSala()) largar();
        if (segura) {
            const { p, h, mao } = segura; if (!h.mouse && !(JM.maos && [...JM.maos.values()].includes(h))) largar();
            else { const q = mao ? pontoMao(h) : noTampo(h, TOPO + .025); if (q) { const a = mao ? [q[0], max(TOPO, q[1] - segura.y), q[2]] : [clamp(q[0], OX - .44, OX + .44), TOPO + .025, clamp(q[2], OZ - .36, OZ + .36)]; segura.ponto = a; p.rota = null; p.pos = mix3(p.pos, a, 1 - Math.exp(-dt * 32)); const s = casaEm(a[0], a[2]); if (s !== segura.sobre) segura.sobre = s; } }
        }
        const tocadas = JM.maos ? [...JM.maos.values()].map(h => h.da) : [], minha = jogo.v * EU > 0;
        for (const p of pecas) {
            if (p.rota && !(segura && segura.p === p)) { p.t = min(1, p.t + dt / p.seg); if (p.t >= 0) { const k = p.t * p.t * (3 - 2 * p.t), c = p.rota[0]; p.pos = add(mix3(p.ini, c, k), [0, sin(PI * k) * p.arco, 0]); if (p.t >= 1) { if (p.arco) toc(260, .13); p.rota.shift(); if (p.rota.length) { p.ini = c; p.t = 0; } else { p.rota = null; vestir(p); if (JM.prof.varinha && jogo.v > 0 && !rival && p.cor < 0 && p.casa >= 0) JM.prof.varinha = null; } } } if (p.rota && p.seg > .6) JM.prof.varinha = add(p.pos, [0, .05, 0]); }
            p.it.M = trs(p.pos); p.it.hi = minha && (tocadas.includes(p) || segura && segura.p === p) ? .5 : 0;
        }
        if (dicaL && (dicaAte -= dt) < 0) { dicaL = null; refaz = true; } if (refaz) { refaz = false; luzes(); }
        const al = JM.emVR && JM.cabeca ? JM.cabeca.p : JM.cam.p, d = hypot(al[0] - OX, al[2] - OZ), m = JM.prof.mesas; m.dama = ativa && !rival && naSala() && d < (m.dama ? 2.6 : 1.9); if (pensando && d < 5) JM.prof.olhar = [OX, TOPO, OZ]; JM.dama.alunoNaMesa = naSala() && d < 1.15;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: MOUSE E TOQUE (fora do VR), BOTÕES E REGISTRO */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function ligarMouse() {
        const h = { mouse: true }, cv = JM.cv, raio = e => Object.assign(h, JM.raioTela(e.clientX, e.clientY)); let id = null;
        cv.addEventListener("pointerdown", e => { if (JM.emVR || JM.preso || id !== null) return; raio(e); if (pegar(h)) { JM.ia.som(); id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { } e.stopImmediatePropagation(); } }, true);
        cv.addEventListener("pointermove", e => { if (e.pointerId === id) { raio(e); e.stopImmediatePropagation(); } }, true);
        const solta = e => { if (e.pointerId !== id) return; id = null; e.stopImmediatePropagation(); if (e.type === "pointercancel") largar(); else soltar(h); }; cv.addEventListener("pointerup", solta, true); cv.addEventListener("pointercancel", solta, true);
    }
    function irParaMesa() {
        JM.cenarios.ir("dama", { lugar: [OX, OZ + .86 * EU, EU > 0 ? 0 : PI] }); botoes(); comecar(); refaz = true; if (!JM.emVR) { Object.assign(JM.cam, { yaw: EU > 0 ? 0 : PI, pit: -.68, fixa: 1.55 }); JM.cam.p = [OX, 1.55, OZ + .86 * EU]; } JM.tela.esconder(true);
        const c = " Você joga com as " + corEu() + "."; dizer(acabou ? "A partida acabou. Toque em Nova partida." : jogo.v * EU > 0 ? "Sua vez: toque numa peça." + (feitos.length ? "" : c) : (rival ? "Vez de " + nomeRival + "." + c : "A Flora está pensando…"));
    }
    /* levanta da mesa. Com amigo, a partida acaba; com a Flora ela fica guardada e continua ao voltar */
    function sair() { largar(); if (rival) { JM.amigos.enviar({ t: "da", sai: 1 }, rival); semRival("Você saiu da partida."); } ativa = false; const s = JM.cam.p[2] < OZ ? -1 : 1; if (!JM.emVR && sentado()) { JM.cam.fixa = null; JM.cam.p = [OX, JM.cam.p[1], OZ + 1.5 * s]; JM.cam.pit = -.12; } }
    const sentado = () => !!JM.cam.fixa && naSala() && hypot(JM.cam.p[0] - OX, JM.cam.p[2] - OZ) < 1.1;
    JM.dama = {
        sair, get sentado() { return sentado() || !!rival; },
        pegar, soltar, apontar, irParaMesa, nova, voltar, dica, nivel: mudarNivel, arrumar() { largar(); for (const p of pecas) { p.pos = casaDe(p); p.rota = null; vestir(p); } refaz = true; }, alunoNaMesa: false, comRival, doRival, semRival, get rival() { return rival; },
        contexto() { if (!feitos.length) return ""; const t = pecas.filter(p => p.casa >= 0).map(p => (p.cor > 0 ? "clara " : "vermelha ") + NOMES[p.tipo] + " " + N(p.casa)).join(", "); return (rival ? " O usuário está jogando dama com um amigo, não com você." : " Você e o aluno têm uma partida de dama brasileira no salão: ele joga com as claras e você com as vermelhas.") + " Peças: " + t + "." + (acabou ? " A partida acabou." : "") + " Só fale da partida se ele perguntar."; },
        /* para os testes */ get estado() { return { lances: feitos.length, vez: jogo.v, acabou, sel, parc, pensando, nivel, ativa, legais: legais.map(l => l.cam), EU }; }, centro, get pecas() { return pecas; }, por(e) { zerar(); jogo = D.copia(e); hist = [D.chave(jogo)]; legais = D.legais(jogo); for (const p of [...pecas]) JM.cena.splice(JM.cena.indexOf(p.it), 1); pecas = []; for (let s = 0; s < 64; s++) if (jogo.c[s]) { const v = jogo.c[s], p = { casa: s, cor: Math.sign(v), tipo: abs(v), pos: centro(s), ordem: 0, rota: null }; p.it = JM.adicionar(malha[v], trs(p.pos), { nome: "dama", cen: "salao" }); pecas.push(p); } ativa = true; refaz = true; }
    };
    JM.registrar("dama", 87, async function () {
        const s = document.querySelector('script[src^="jogo/mod_30_dama"]'); if (s) arquivo = s.getAttribute("src");
        const disco = (b, y, c) => b.mat(c[0], c[1]).lathe([0, y, 0], Y, [[0, .0245], [.0015, .0265], [.0115, .0265], [.013, .0245]], 24).cyl([0, y + .012, 0], [0, y + .013, 0], .0245, .0245, 24, 2).mat(...c.slice(2)).at([0, y + .0131, 0], M.qAxis(M.X, -PI / 2), b => b.ring([0, 0, 0], .0125, .0165, .0008, 24)), COR = { 1: [0xeadfc4, .4, 0xa89468, .5], [-1]: [0xb02a2a, .35, 0x5e1010, .5] };
        for (const q of [1, -1]) { malha[q] = JM.mesh(b => disco(b, 0, COR[q])); malha[2 * q] = JM.mesh(b => { disco(b, 0, COR[q]); disco(b, .0135, COR[q]); b.mat(0xe0b040, .3, .8, 0, .15).cyl([0, .0065, 0], [0, .0085, 0], .0269, .0269, 24).cyl([0, .02, 0], [0, .022, 0], .0269, .0269, 24); for (let i = 0; i < 5; i++) { const a = i * PI * .4; b.cyl([sin(a) * .0105, .025, Math.cos(a) * .0105], [sin(a) * .0125, .0335, Math.cos(a) * .0125], .0032, .0006, 8); } b.cyl([0, .025, 0], [0, .0275, 0], .0135, .0135, 20); }); }
        const quadro = (cor, e, w) => JM.mesh(b => { b.mat(cor, .6, 0, 0, e); const m = CASA / 2 - w / 2 - .001; for (const k of [-1, 1]) { b.box(k * m, 0, 0, w, .0008, CASA - .002, .0001); b.box(0, 0, k * m, CASA - .002, .0008, w, .0001); } }), alvo = JM.mesh(b => b.mat(0x22c04a, .6, 0, 0, .45).cyl([0, -.0004, 0], [0, .0008, 0], .016, .016, 24)), varias = (m, n) => Array.from({ length: n }, () => JM.adicionar(m, null, { nome: "dama luz", oculto: true, cen: "salao" }));
        marcas = { ultimo: varias(quadro(0xd98a2b, .3, .004), 2), sel: varias(quadro(0xffe08a, .8, .005), 9), livre: varias(alvo, 14), obriga: varias(quadro(0x4ac0ff, .8, .005), 12) };
        montar(); JM.ganchos.push(animar); ligarMouse(); mudarNivel(nivel, true); gid("da-ir").onclick = irParaMesa; gid("da-nova").onclick = nova; gid("da-voltar").onclick = () => { if (!rival) return voltar(); JM.amigos.enviar({ t: "da", sai: 1 }, rival); semRival("Você saiu da partida."); }; gid("da-dica").onclick = dica; for (const b of document.querySelectorAll("[data-da-nivel]")) b.onclick = () => mudarNivel(b.dataset.daNivel);
        document.addEventListener("erp:liberado", () => carregar().catch(e => console.warn("Dama guardada ilegível:", e.message))); document.addEventListener("jogo:restaurado", () => { if (!feitos.length) carregar().catch(e => console.warn(e)); }); document.addEventListener("erp:bloqueado", () => { if (rival) return; zerar(); ativa = false; });
    });
})();
