/* =====================================================================
   salamagia — mod_16_mods.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Mods: pequenos programas que põem coisas novas na sala SEM recarregar a página e sem sair do VR.
   Um mod é um texto .js que começa com "// @mod Nome do mod" e usa só o objeto "sala" (ver GUIA, no BLOCO 1).
   Segurança: roda no mods_sandbox.html (iframe isolado + Worker). Não enxerga senha, chaves de IA, conversa, banco nem internet.
   O mod só manda pedidos; este arquivo confere cada um, com limites, e desenha.
   Uso: JM.mods.testar(codigo) · JM.mods.parar(chave) · JM.mods.pararTodos() · JM.mods.vivos · evento "jogo:mods" quando algo muda
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl) return;
    const { M, T, gl } = JM, { sin, cos, PI, min, max, abs, add, sub, mul, dot, len, clamp, qAxis, qMul, qInv, qRot, trs, X, Y, Z } = M;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: LIMITES, GUIA PARA A IA E EXEMPLO     */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const MAX_MODS = 4, MAX_OBJ = 200, MAX_PELE = 12, TRAVOU = 5000, MARCA = /^\s*(?:\/\/|\/\*)\s*@mod\s+([^\n*]{1,60})/;
    const GUIA = "\n=== MODS DA SALA ===\nO usuário pode criar mods: programas que põem coisas na sala na hora, sem recarregar. Cada mod fica no cenário em que foi ligado. Quando ele pedir um mod (ou mudar o último), responda com UM bloco ```js completo, com o código inteiro, e uma ou duas frases antes. Não prometa que testou.\n" +
        "A primeira linha é obrigatória: // @mod Nome curto\n" +
        "Só existe o objeto `sala` e o JavaScript puro. NÃO existem: document, window, fetch, import, THREE, imagens, arquivos, internet.\n" +
        "Medidas em metros. Origem no chão, no centro da sala. x: esquerda negativo, direita positivo. y: altura. z: o quadro-negro fica em z=-4.6 e o jogador começa em z=3.9 olhando para -z. Espaço livre: x de -3 a 3, z de -3.5 a 4. @LIVRE@ Bom lugar para objetos: perto de [0, 1.2, 2.5].\n" +
        "Criar: sala.caixa({pos:[x,y,z], tam:[larg,alt,prof], cor:\"#hex\"}), sala.esfera({raio}), sala.cilindro({raio,altura}), sala.cone({raio,altura}), sala.anel({raio,grossura}), sala.texto({texto,altura:0.12,cor,fundo:\"#hex\"}). Todos aceitam pos (centro), giro:[grausX,grausY,grausZ], escala, brilho (0 a 2), material (\"liso\",\"metal\",\"madeira\",\"pedra\",\"veludo\"), pegavel:true (o jogador pega e carrega).\n" +
        "Mudar depois, a qualquer hora: o.pos (pode ser o.pos[1]+=0.1), o.giro, o.escala, o.visivel, o.cor, o.brilho, o.texto. o.remover(), o.distancia(outro).\n" +
        "Eventos: o.aoTocar(()=>{}), o.aoSoltar(()=>{}), sala.quadro((dt,t)=>{}) cerca de 40 vezes por segundo, sala.depois(segundos,fn), sala.repetir(segundos,fn), sala.cancelar(ref).\n" +
        "Mais: sala.jogador.pos, .olhar, .maoEsquerda, .maoDireita (null se não aparecem), sala.falar(\"a professora fala\"), sala.escrever(\"título\",\"texto no quadro\"), sala.aviso(\"texto\"), sala.som(frequencia,segundos), sala.sorteio(a,b), sala.limpar().\n" +
        "Limites: 200 objetos; prefira mover a recriar; não mude cor ou texto a cada quadro. Texto fica virado para +z (para o jogador).";
    const EXEMPLO = `// @mod Estoure as bolhas
// Exemplo: toque nas bolhas antes que elas cheguem ao teto.
let pontos = 0;
const placar = sala.texto({ texto: "Pontos: 0", pos: [0, 2.1, 1.2], altura: 0.16, cor: "#ffe08a", fundo: "#14251f" });
const cores = ["#7fd1ff", "#ff9ecb", "#a8e88f", "#ffd97a"];

function bolha() {
    const b = sala.esfera({ pos: [sala.sorteio(-1.2, 1.2), 0.9, sala.sorteio(1.6, 2.6)], raio: sala.sorteio(0.06, 0.11), cor: cores[Math.floor(sala.sorteio(0, 4))], brilho: 0.5 });
    b.sobe = sala.sorteio(0.12, 0.3);
    b.aoTocar(() => { pontos++; placar.texto = "Pontos: " + pontos; sala.som(500 + pontos * 20, 0.12); b.remover(); });
}
sala.repetir(1.2, () => { if (sala.objetos.length < 12) bolha(); });
sala.quadro((dt, t) => {
    for (const b of sala.objetos) if (b.sobe) {
        b.pos[1] += b.sobe * dt;
        b.pos[0] += Math.sin(t * 2 + b.id) * 0.05 * dt;
        if (b.pos[1] > 2.8) b.remover();
    }
});
sala.aviso("Toque nas bolhas!");
`;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: OBJETOS NA SALA                       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const num = (x, d, a, b) => { x = Number(x); return Number.isFinite(x) ? clamp(x, a, b) : d; }, ponto = (p, d) => [0, 1, 2].map(i => num(p && p[i], d[i], -20, 20));
    const hex = (c, d) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return d; const s = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return parseInt(s, 16); };
    const MAT = { liso: [.5, 0, T.liso], metal: [.3, .85, T.liso], madeira: [.6, 0, T.madeira], pedra: [.9, 0, T.pedra], veludo: [1, 0, T.veludo] };
    const vivos = new Map();
    const avisa = () => document.dispatchEvent(new CustomEvent("jogo:mods"));
    /* medidas conferidas; m = metade do tamanho em cada eixo (para tocar e pegar) */
    function medidas(tipo, o) {
        const r = num(o.raio, .1, .005, 3), h = num(o.altura, tipo === "texto" ? .12 : .2, .005, 4);
        if (tipo === "caixa") { const t = Array.isArray(o.tam) ? o.tam : [o.tam, o.tam, o.tam], w = t.map(x => num(x, .2, .002, 6)); return { w, m: w.map(x => x / 2) }; }
        if (tipo === "esfera") return { r, m: [r, r, r] };
        if (tipo === "anel") { const g = num(o.grossura, r * .2, .002, 1); return { r, g, m: [r + g / 2, r + g / 2, g / 2] }; }
        return { r, h, m: [r, h / 2, r] };
    }
    function forma(it) {
        const { tipo, d } = it, em = clamp(it.brilho, 0, 2), [ru, me, tx] = MAT[it.material] || MAT.liso;
        return JM.mesh(b => {
            b.mat(it.cor, ru, me, tx, em);
            if (tipo === "caixa") b.box(0, 0, 0, ...d.w, min(.006, ...d.w.map(x => x * .2)));
            else if (tipo === "esfera") b.ball([0, 0, 0], d.r, 20);
            else if (tipo === "anel") { const ps = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * 2 * PI; ps.push([cos(a) * d.r, sin(a) * d.r, 0]); } b.tube(ps, d.g / 2, 8); }
            else b.cyl([0, -d.h / 2, 0], [0, d.h / 2, 0], d.r, tipo === "cone" ? 0 : d.r, 24);
        });
    }
    /* placa com texto: um desenho 2D colado num retângulo */
    function placa(it) {
        const l = String(it.texto || " ").slice(0, 300).split("\n").slice(0, 8), cv = document.createElement("canvas"), c = cv.getContext("2d"), F = "600 64px Georgia, serif"; c.font = F;
        const w = clamp(Math.ceil(max(...l.map(x => c.measureText(x).width))) + 48, 64, 1600), h = l.length * 80 + 24; cv.width = w; cv.height = h; const e = "#" + it.fundo.toString(16).padStart(6, "0");
        c.fillStyle = e; c.fillRect(0, 0, w, h); c.font = F; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#" + it.cor.toString(16).padStart(6, "0"); l.forEach((x, i) => c.fillText(x, w / 2, 12 + 80 * (i + .5), w - 24));
        const H = it.alt * l.length, W = H * w / h; it.d = { m: [W / 2, H / 2, .02] };
        const mesh = JM.mesh(b => { b.mat(0xffffff, 1, 0, T.quadro); b.poly([[-W / 2, -H / 2, 0], [W / 2, -H / 2, 0], [W / 2, H / 2, 0], [-W / 2, H / 2, 0]], Z, [[0, 1], [1, 1], [1, 0], [0, 0]]); });
        return { mesh, tex: JM.canvasTex(cv) };
    }
    const solta3D = c => { if (!c) return; if (c.mesh) JM.soltarMalha(c.mesh); if (c.tex) gl.deleteTexture(c.tex.tex); };
    function vestir(it) {   /* (re)constrói a aparência */
        const velho = it.cena && { mesh: it.cena.mesh, tex: it.cena.tex }, n = it.tipo === "texto" ? placa(it) : { mesh: forma(it) };
        if (!it.cena) it.cena = JM.adicionar(n.mesh, null, { nome: "mod", cen: it.m.cen }); else it.cena.mesh = n.mesh;
        if (n.tex) { it.cena.tex = n.tex; it.cena.brilho = 1.1; } solta3D(velho);
    }
    function lugar(it) { const g = it.giro.map(x => x * PI / 180); it.q = qMul(qMul(qAxis(Y, g[1]), qAxis(X, g[0])), qAxis(Z, g[2])); it.cena.M = trs(it.pos, it.q, [it.escala, it.escala, it.escala]); it.cena.oculto = !it.visivel; }
    function estado(it, e) { if (!e) return; if (!it.preso) it.pos = ponto(e[0], it.pos); it.giro = [0, 1, 2].map(i => num(e[1] && e[1][i], 0, -1e6, 1e6) % 360); it.escala = num(e[2], 1, .01, 20); it.visivel = !!e[3]; }
    function pele(it, k) { it.cor = hex(k && k[0], it.cor); it.brilho = num(k && k[1], 0, 0, 2); it.texto = String(k && k[2] || ""); }
    function tirar(m, id) { const it = m.itens.get(id); if (!it) return; m.itens.delete(id); if (it.preso) { it.preso.h.mod = null; it.preso = null; } const i = JM.cena.indexOf(it.cena); if (i >= 0) JM.cena.splice(i, 1); solta3D({ mesh: it.cena.mesh, tex: it.cena.tex }); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: LIGAR, OUVIR E DESLIGAR UM MOD        */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* tudo o que o usuário cria leva este prefixo, para não se confundir com os cenários padrão */
    const PREFIXO = "personalizados_", rotulo = n => "Personalizados: " + n, arquivo = t => { t = String(t || "mod.js"); return t.toLowerCase().startsWith(PREFIXO) ? t : PREFIXO + t.replace(/^mod_/i, ""); };
    const ehMod = t => { const m = MARCA.exec(String(t || "").replace(/^\uFEFF/, "")); return m ? m[1].trim() : ""; };
    function limpar(m) { if (m.frame) { m.frame.remove(); m.frame = null; } for (const id of [...m.itens.keys()]) tirar(m, id); }
    function falhou(m, texto, linha) { m.erro = texto + (linha > 0 ? " (linha " + linha + ")" : ""); limpar(m); mostrarAlerta("“" + rotulo(m.nome) + "” parou: " + m.erro, "erro"); avisa(); }
    function testar(codigo) {
        codigo = String(codigo || "").replace(/^\uFEFF/, ""); const nome = ehMod(codigo); if (!nome) { mostrarAlerta("Isto não é um mod da sala: a primeira linha precisa ser  // @mod Nome", "erro"); return null; }
        if (codigo.length > 200000) { mostrarAlerta("Este mod é grande demais.", "erro"); return null; }
        const chave = nome.toLowerCase(); if (vivos.has(chave)) limpar(vivos.get(chave));
        else if ([...vivos.values()].filter(m => m.frame).length >= MAX_MODS) { mostrarAlerta("Já há " + MAX_MODS + " mods ligados. Pare um deles antes.", "erro"); return null; }
        const m = { chave, nome, codigo, cen: JM.cenario, itens: new Map(), erro: "", frame: null, foi: performance.now(), vivo: false, acc: 0, falou: 0, som: 0 }; vivos.set(chave, m);
        const f = m.frame = document.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts"); f.setAttribute("aria-hidden", "true"); f.title = "mod"; f.style.cssText = "position:absolute;width:1px;height:1px;left:-9px;top:0;border:0;visibility:hidden"; f.src = "jogo/mods_sandbox.html"; document.body.appendChild(f); avisa(); return m;
    }
    addEventListener("message", ev => {
        if (ev.origin !== "null" || !ev.data) return; const m = [...vivos.values()].find(x => x.frame && x.frame.contentWindow === ev.source); if (!m) return; const d = ev.data;
        if (d.pronto) { if (!m.mandou) { m.mandou = true; m.foi = performance.now(); ev.source.postMessage({ codigo: m.codigo }, "*"); } }
        else if (d.erro) falhou(m, String(d.erro).replace(/^Uncaught\s+/, "").slice(0, 300), Number(d.linha) || 0);
        else if (d.mod) { try { receber(m, d.mod); } catch (e) { console.error(e); falhou(m, e.message, 0); } }
    });
    function receber(m, d) {
        const l = k => Array.isArray(d[k]) ? d[k].slice(0, 500) : []; if (!m.vivo) { m.vivo = true; avisa(); } m.foi = 0;
        for (const id of l("fora")) tirar(m, id);
        for (const [id, tipo, o, e, k] of l("novos")) {
            if (m.itens.size >= MAX_OBJ) throw new Error("passou do limite de " + MAX_OBJ + " objetos"); if (!["caixa", "esfera", "cilindro", "cone", "anel", "texto"].includes(tipo) || m.itens.has(id)) continue;
            const q = o || {}, it = { id, m, tipo, d: medidas(tipo, q), alt: num(q.altura, .12, .02, 1.5), fundo: hex(q.fundo, 0x14251f), material: String(q.material || "liso"), cor: 0xc9a24a, pos: [0, 1, 0], tocavel: !!q.tocavel, pegavel: !!q.pegavel, dedos: 0 };
            pele(it, k); estado(it, e); vestir(it); lugar(it); m.itens.set(id, it);
        }
        for (const [id, e] of l("mudou")) { const it = m.itens.get(id); if (it) { estado(it, e); lugar(it); } }
        for (const [id, k] of l("pele")) { const it = m.itens.get(id); if (it) { pele(it, k); it.trocar = true; } }
        for (const p of l("fazer").slice(0, 20)) {
            const t = String(p[1] || "").slice(0, 300), ja = performance.now(); if (p[0] !== "tocavel" && m.cen !== JM.cenario) continue;   /* em outro cenário fica calado */
            if (p[0] === "tocavel") { const it = m.itens.get(p[1]); if (it) it.tocavel = true; }
            else if (p[0] === "falar") { if (t && ja - m.falou > 1500) { m.falou = ja; JM.aula.comentar(m.nome, t); } }
            else if (p[0] === "escrever") JM.quadro.mostrar(t.slice(0, 60), String(p[2] || "").slice(0, 1200), { ritmo: 30 });
            else if (p[0] === "aviso") mostrarAlerta(rotulo(m.nome) + ": " + t);
            else if (p[0] === "som" && ja - m.som > 40) { m.som = ja; tocar(num(p[1], 440, 60, 3000), num(p[2], .15, .02, 2)); }
        }
    }
    let ac = null;
    function tocar(f, s) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + s + .02); } catch (e) { } }
    const para = (m, x) => { if (m.frame && m.frame.contentWindow) m.frame.contentWindow.postMessage({ para: x }, "*"); };
    function parar(chave) { const m = vivos.get(chave); if (!m) return; limpar(m); vivos.delete(chave); avisa(); }
    const pararDe = id => { for (const m of [...vivos.values()]) if (m.cen === id) parar(m.chave); };   /* restaurar um cenário (mod_18) */
    function pararTodos() { for (const k of [...vivos.keys()]) parar(k); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: TOCAR, PEGAR E CADA QUADRO            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* h = mão ou controle (mod_08) ou o mouse: rp/rd = raio; dedo/pol = pontas dos dedos */
    const todos = function* () { for (const m of vivos.values()) if (m.vivo && m.frame && m.cen === JM.cenario) for (const it of m.itens.values()) if (it.visivel && (it.tocavel || it.pegavel)) yield it; };
    const dentro = (it, p, folga) => { const l = qRot(qInv(it.q), sub(p, it.pos)); return l.every((x, i) => abs(x) <= it.d.m[i] * it.escala + folga); };
    function acerta(it, h) {   /* raio contra a caixa que envolve o objeto; devolve a distância */
        const i = qInv(it.q), o = qRot(i, sub(h.rp, it.pos)), d = qRot(i, h.rd); let a = 0, b = 6;
        for (let k = 0; k < 3; k++) { const m = it.d.m[k] * it.escala + .01; if (abs(d[k]) < 1e-6) { if (abs(o[k]) > m) return null; continue; } let u = (-m - o[k]) / d[k], v = (m - o[k]) / d[k]; if (u > v) [u, v] = [v, u]; a = max(a, u); b = min(b, v); if (a > b) return null; }
        return a;
    }
    const pontoMao = h => h.dedo && h.pol ? mul(add(h.dedo, h.pol), .5) : null;
    function mirar(h) {
        const q = pontoMao(h); if (q) for (const it of todos()) if (dentro(it, q, .025)) return { it, t: 0, q };
        if (!h.rp) return null; let m = null; for (const it of todos()) { const t = acerta(it, h); if (t !== null && (!m || t < m.t)) m = { it, t }; } return m;
    }
    function toca(it, pega) { para(it.m, { id: it.id, ev: "toca", p: it.pos, pega }); it.pisca = .25; }
    function pegar(h) {
        if (h.mod) return true; if (h.ponto && !(pontoMao(h) && mirar(h) && mirar(h).q)) return false; const a = mirar(h); if (!a) return false; const it = a.it;
        if (it.pegavel && !it.preso) { const base = a.q || add(h.rp, mul(h.rd, a.t)); it.preso = { h, t: a.q ? null : a.t, o: sub(it.pos, base) }; h.mod = it; }
        toca(it, !!it.preso); return true;
    }
    function soltar(h) { const it = h.mod; if (!it) return; h.mod = null; it.preso = null; para(it.m, { id: it.id, ev: "solta", p: it.pos }); }
    /* chamado pelo mod_08 em cada quadro do VR: realce, toque com a ponta do dedo e comprimento do raio */
    function apontar(h) {
        h.sobreMod = null; if (h.mod) { const p = h.mod.preso; h.sobreMod = h.mod; return p && p.t !== null ? p.t : null; }
        if (h.dedo && h.ponta) for (const it of todos()) if (it.tocavel) { const d = dentro(it, h.dedo, .004); if (d && !it.dedos) { it.dedos = .5; toca(it, false); } }
        const a = mirar(h); if (!a) return null; h.sobreMod = a.it; return a.q ? null : a.t || null;
    }
    const jog = () => { const c = JM.emVR && JM.cabeca ? { pos: JM.cabeca.p, olhar: JM.cabeca.olhar } : { pos: JM.cam.p, olhar: qRot(qMul(qAxis(Y, JM.cam.yaw), qAxis(X, JM.cam.pit)), [0, 0, -1]) }, j = { pos: [...c.pos], olhar: [...c.olhar], maoEsquerda: null, maoDireita: null }; if (JM.emVR && JM.maos) for (const h of JM.maos.values()) { const p = h.dedo || h.rp; if (p) j[h.lado === "left" ? "maoEsquerda" : "maoDireita"] = [...p]; } return j; };
    const mouse = { mouse: true };
    function animar(dt) {
        if (!vivos.size) return; const ja = performance.now(), sobre = new Set(), maos = JM.emVR && JM.maos ? [...JM.maos.values()] : [mouse]; for (const h of maos) if (h.sobreMod) sobre.add(h.sobreMod); let j = null;
        for (const m of vivos.values()) {
            if (!m.frame) continue;
            /* o jogador está em outro cenário: o mod espera, parado, e continua quando ele voltar */
            if (m.vivo && m.cen !== JM.cenario) { if (m.foi) m.foi = ja; for (const it of m.itens.values()) if (it.preso) soltar(it.preso.h); continue; }
            /* foi = hora do último pedido ainda sem resposta; 0 = respondeu */
            m.acc += dt; if (m.foi && ja - m.foi > TRAVOU + (m.vivo ? 0 : 5000)) { falhou(m, m.vivo ? "travou (parou de responder). Pode ser um laço sem fim" : "não abriu", 0); continue; }
            let trocas = 0;
            for (const it of m.itens.values()) {
                if (it.trocar && trocas < MAX_PELE) { trocas++; it.trocar = false; vestir(it); lugar(it); }
                if (it.dedos) it.dedos = max(0, it.dedos - dt); if (it.pisca) it.pisca = max(0, it.pisca - dt); it.cena.hi = it.pisca ? 1.2 : sobre.has(it) ? .45 : 0;
                const p = it.preso; if (p) { const b = p.t === null ? pontoMao(p.h) : p.h.rp && add(p.h.rp, mul(p.h.rd, p.t)); if (b) { it.pos = ponto(add(b, p.o), it.pos); lugar(it); if (!m.foi) para(m, { id: it.id, p: it.pos }); } }
            }
            if (m.vivo && !m.foi && m.acc >= .022) { para(m, { q: min(.1, m.acc), j: j = j || jog() }); m.acc = 0; m.foi = ja; }
        }
    }
    function ligarMouse() {   /* fora do VR: clicar toca e arrastar carrega */
        const cv = JM.cv, raio = e => Object.assign(mouse, JM.raioTela(e.clientX, e.clientY)); let id = null;
        cv.addEventListener("pointerdown", e => { if (JM.emVR || id !== null || !vivos.size) return; raio(e); if (pegar(mouse)) { id = e.pointerId; cv.setPointerCapture(id); e.stopImmediatePropagation(); } }, true);
        cv.addEventListener("pointermove", e => { if (JM.emVR || !vivos.size) return; raio(e); if (id === null) { if (e.pointerType === "mouse" && !e.buttons) { const a = mirar(mouse); mouse.sobreMod = a && a.it; } } else if (e.pointerId === id) e.stopImmediatePropagation(); }, true);
        const s = e => { if (e.pointerId !== id) return; id = null; e.stopImmediatePropagation(); soltar(mouse); }; cv.addEventListener("pointerup", s, true); cv.addEventListener("pointercancel", s, true);
    }
    /* o guia só vai para a IA quando o assunto é mod (e continua indo enquanto durar) */
    let assunto = false;
    JM.mods = {
        testar, parar, pararTodos, pararDe, rotulo, arquivo, vivos, ehMod, EXEMPLO, pegar, soltar, apontar,
        contexto(pergunta) { if (/\bmods?\b/i.test(String(pergunta || ""))) assunto = true; return assunto || vivos.size ? GUIA.replace("@LIVRE@", "O jogador está em: " + JM.cenarios.nome(JM.cenario) + ". " + JM.cenarios.livre()) : ""; }
    };
    JM.registrar("mods", 58, async function () { JM.ganchos.push(animar); ligarMouse(); document.addEventListener("erp:bloqueado", () => { pararTodos(); assunto = false; }); });
})();
