/* =====================================================================
   salamagia — mod_46_oficinas.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Oficinas do salão, que usam o que foi colhido lá fora (opção "mochila", mod_42).
   - Forja: melhora uma arma mágica, troca os encantos dela ou faz uma nova.
   - Laboratório: poções. Quem tem uma poção marcada como "Levar" usa sozinho, na luta contra a Flora ou nos acampamentos:
     Força e Escudo no começo da luta; Vida quando a vida fica baixa; Fênix quando a pessoa ia cair.
   - A tela é a página "lugar" da telinha (mod_37), igual no celular e no VR. A bigorna e o caldeirão mostram o que ficou pronto.
   Guardado: opções "pocoes" (quantas) e "emcasa" (as que não vão para a luta).
   Coisa nova: linha em POCOES, PRECO ou NOVA. Tipos de material: JM.coleta.TIPOS.
   Uso: JM.oficinas.abrir("forja" | "laboratorio")   .comecou() -> escudo   .leva(vida, dano) -> vida   .forca
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM || !JM.gl || !JM.coleta || !JM.armas) return;
    const { M, T } = JM, { sin, min, max, qAxis, trs, X, Y } = M, gid = i => document.getElementById(i), A = JM.armas, MAT = JM.coleta.TIPOS;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: RECEITAS (ajuste fino aqui)            */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const POCOES = {
        vida: { nome: "Poção de Vida", cor: 0xe04a5a, p: { cogumelo: 2, erva: 1 }, diz: "Devolve 50 de vida quando a sua fica abaixo de 30. Até duas por luta." },
        forca: { nome: "Poção de Força", cor: 0xe8902a, p: { roxo: 1, azulado: 1, peixe: 1 }, diz: "Seus golpes tiram 30% a mais durante uma luta inteira." },
        escudo: { nome: "Poção de Escudo", cor: 0x4a9ae8, p: { azulado: 1, ninfeia: 1, safira: 1 }, diz: "Você começa a luta com uma proteção de 40." },
        fenix: { nome: "Poção da Fênix", cor: 0xf0c040, p: { dourado: 1, ninfeia: 1, peixe: 1, ouro: 1 }, diz: "Se você for cair, levanta na hora com 50 de vida. Uma por luta." }
    };
    const TETO = 60, PASSO = 5, melhora = a => { const p = { ferro: 1 + a.r, prata: a.r }; if (a.b >= 30) p.ouro = a.b >= 45 ? 2 : 1; return p; }, TROCA = a => ({ ametista: a.r, safira: 1 });
    const NOVA = [null, { ferro: 5, prata: 3, ametista: 1 }, { ferro: 7, prata: 5, ouro: 3, ametista: 2, safira: 1 }, { ferro: 10, prata: 8, ouro: 6, ametista: 4, safira: 4 }];

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: GASTAR E FAZER                         */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let fazendo = 0, depois = null, onde = "", dito = "", tipoNova = "espada", mostra = null, tMostra = 0, itM = null, garrafas = {}, vez = 0;
    const tem = t => JM.opcoes.mochila[t] || 0, da = p => Object.keys(p).every(t => tem(t) >= p[t]), lutando = () => JM.batalha.lutando || JM.campo.lutando;
    function gastar(p) { const m = Object.assign({}, JM.opcoes.mochila); for (const t in p) { m[t] = (m[t] || 0) - p[t]; if (m[t] <= 0) delete m[t]; } JM.opcao("mochila", m); }
    /* cobra, trabalha um instante e entrega. fim() devolve { texto, malha } */
    function fazer(lugar, p, fim) {
        if (fazendo > 0) return; if (lutando()) return JM.aviso("Termine a luta primeiro."); if (!da(p)) { dito = "Falta material."; vez++; return; }
        gastar(p); onde = lugar; fazendo = 1.5; depois = fim; dito = lugar === "forja" ? "Forjando…" : "Misturando…"; vez++; const s = lugar === "forja" ? i => A.som(1500 - i * 90, 500, .16, "square", .05) : i => A.som(180 + i * 60, 420 + i * 60, .3, "sine", .1); for (let i = 0; i < 3; i++) setTimeout(() => s(i), i * 430);
    }
    function pronto() {
        const r = depois(); depois = null; dito = r.texto; vez++; mostra = onde; tMostra = 7; itM.mesh = r.malha; A.som(660, 1320, .35, "triangle", .1); JM.aviso(r.texto); for (const l of ["left", "right"]) if (JM.emVR) JM.pulso(l, .5, 90);
    }
    const noBau = id => A.bau.find(a => a.id === id), malhaDe = a => A.malha(A.visual(a), A.corDe(a));
    function melhorar(id) { const a = noBau(id); if (!a || a.b >= TETO) return; fazer("forja", melhora(a), () => { const b = noBau(id) || a; A.mudar(id, { b: min(TETO, b.b + PASSO) }); return { texto: A.nome(b) + " agora tem " + b.b + "% a mais de força.", malha: malhaDe(b) }; }); }
    async function trocar(id) { const a = noBau(id); if (!a || !da(TROCA(a)) || !await JM.tela.perguntar({ texto: "Trocar os encantos da " + A.nome(a) + "?\n\nOs novos são sorteados e os de agora se perdem.", ok: "Trocar" })) return; if (!noBau(id)) return; fazer("forja", TROCA(a), () => { const velho = a.e.join(); let e; do e = A.sortear(1, a.t, a.r).e; while (e.join() === velho); A.mudar(id, { e }); return { texto: "Novos encantos: " + A.nome(a) + ".", malha: malhaDe(a) }; }); }
    function nova(r) { if (A.bau.length >= A.CHEIO) { dito = "O baú está cheio. Jogue fora uma arma no Inventário."; vez++; return; } const t = tipoNova; fazer("forja", NOVA[r], () => { const a = A.sortear(1, t, r); A.guardar(a); return { texto: "Você forjou: " + A.nome(a) + ". Está no seu Inventário.", malha: malhaDe(a) }; }); }
    const quantas = k => JM.opcoes.pocoes[k] || 0, conta = (k, n) => JM.opcao("pocoes", Object.assign({}, JM.opcoes.pocoes, { [k]: max(0, min(99, quantas(k) + n)) })), vai = k => !JM.opcoes.emcasa[k];
    function pocao(k) { if (quantas(k) >= 99) return; fazer("laboratorio", POCOES[k].p, () => { conta(k, 1); return { texto: POCOES[k].nome + " pronta! Você tem " + quantas(k) + ".", malha: garrafas[k] }; }); }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: POÇÕES NA LUTA (mod_36 e mod_44 chamam) */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let forte = false, usadas = {};
    const bebe = k => { if (!quantas(k) || !vai(k)) return false; conta(k, -1); usadas[k] = (usadas[k] || 0) + 1; return true; };
    /* começou uma luta: devolve o tamanho da proteção */
    function comecou() { usadas = {}; forte = bebe("forca"); const e = bebe("escudo"), l = [forte && "Força", e && "Escudo"].filter(Boolean); if (l.length) setTimeout(() => { if (lutando()) JM.aviso("Você bebeu a Poção de " + l.join(" e a de ") + "."); }, 2200); return e ? 40 : 0; }
    function leva(v, d) {
        v -= d; if (d <= 0) return v; if (v > 0 && v < 30 && (usadas.vida || 0) < 2 && bebe("vida")) { v += 50; A.som(520, 1040, .3, "sine", .12); JM.aviso("Você bebeu uma Poção de Vida."); } else if (v <= 0 && !usadas.fenix && bebe("fenix")) { v = 50; A.som(440, 1320, .5, "triangle", .12); JM.aviso("A Poção da Fênix levantou você!"); } return v;
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: TELINHA E O QUE APARECE NO SALÃO       */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const custo = p => { const d = el("p", "custo"); for (const t in p) { const s = el("span", tem(t) >= p[t] ? "" : "falta", p[t] + " " + MAT[t][1] + " " + MAT[t][0] + " (tem " + tem(t) + ")"); d.append(s); } return d; };
    const botao = (t, pode, f, c = "ok") => { const b = el("button", c, t); b.type = "button"; b.disabled = !pode || fazendo > 0; b.onclick = f; return b; }, fila = (...b) => { const f = el("div", "fila"); f.append(...b); return f; };
    function cartao(titulo, cor, classe, ...resto) { const d = el("div", "arma " + classe), n = el("p", "arma-n", titulo); if (cor) n.style.color = cor; d.append(n, ...resto); return d; }
    const sim = (b, v) => { b.setAttribute("aria-pressed", v); b.classList.toggle("on", v); return b; };
    function listar(id) {
        const cx = gid("lug-oficina"); cx.hidden = id !== "forja" && id !== "laboratorio"; if (cx.hidden) return; cx.textContent = ""; const p = el("p", "dito", dito); p.setAttribute("role", "status"); cx.append(p);
        if (id === "forja") {
            cx.append(el("p", "rot", "Fazer uma arma mágica")); const niveis = el("div", "niveis"); for (const [t, n] of [["espada", "Espada"], ["laser", "Laser"]]) niveis.append(sim(botao(n, true, () => { tipoNova = t; vez++; }, ""), tipoNova === t)); cx.append(niveis); const l = el("div", "armas");
            for (const r of [1, 2, 3]) l.append(cartao(A.RARO[r].nome, A.RARO[r].cor, "r" + r, el("p", "arma-e", r === 1 ? "1 encanto sorteado." : r + " encantos sorteados."), custo(NOVA[r]), fila(botao("Forjar", da(NOVA[r]), () => nova(r))))); cx.append(l, el("p", "rot", "Melhorar as que você tem")); const m = el("div", "armas");
            for (const a of A.bau) { const cheia = a.b >= TETO; m.append(cartao(A.nome(a), A.RARO[a.r].cor, "r" + a.r, el("p", "arma-d", "Força a mais: " + a.b + "%" + (cheia ? " (máximo)" : "")), ...(cheia ? [] : [custo(melhora(a)), fila(botao("Melhorar +" + PASSO + "%", da(melhora(a)), () => melhorar(a.id)))]), custo(TROCA(a)), fila(botao("Trocar encantos", da(TROCA(a)), () => trocar(a.id), "")))); }
            if (!A.bau.length) m.append(el("p", "aj", "Você ainda não tem armas mágicas. Faça uma aqui, ou vença a Flora ou um acampamento.")); cx.append(m);
        } else { const l = el("div", "armas"); for (const k in POCOES) { const P = POCOES[k], b = botao(vai(k) ? "Levar: sim" : "Levar: não", true, () => { JM.opcao("emcasa", Object.assign({}, JM.opcoes.emcasa, { [k]: vai(k) ? 1 : 0 })); vez++; }, ""); l.append(cartao(P.nome + " (" + quantas(k) + ")", "", "", el("p", "arma-e", P.diz), custo(P.p), fila(botao("Preparar", da(P.p) && quantas(k) < 99, () => pocao(k)), sim(b, vai(k))))); l.lastChild.style.borderLeftColor = "#" + P.cor.toString(16).padStart(6, "0"); } cx.append(l); }
    }
    /* muda quando a página precisa ser refeita (mod_37 pergunta) */
    const marca = () => vez + "|" + (fazendo > 0) + JSON.stringify([JM.opcoes.mochila, JM.opcoes.pocoes, JM.opcoes.emcasa]) + A.bau.map(a => a.id + a.b + a.e).join();
    function abrir(id) { if (lutando()) return JM.aviso("Termine a luta primeiro."); dito = ""; vez++; JM.tela.jogo("lugar"); JM.vr.pagina(id); }
    const LUGAR = { forja: [-7.6, 1.02, 8.05], laboratorio: [-2.75, 1.05, 8.4] };
    function animar(dt, t) {
        if (fazendo > 0 && (fazendo -= dt) <= 0) { fazendo = 0; pronto(); } if (tMostra > 0) tMostra -= dt; itM.oculto = !(tMostra > 0 && mostra); if (itM.oculto) return;
        const p = LUGAR[mostra], k = min(1, (7 - tMostra) * 2, tMostra * 2), f = mostra === "forja"; itM.M = trs([p[0], p[1] + .3 * k + .03 * sin(t * 2), p[2]], qAxis(Y, t * .9), [k, k, k].map(n => max(.01, n * (f ? .8 : 1.5))));
    }
    const resumo = () => Object.keys(POCOES).filter(quantas).map(k => POCOES[k].nome + ": " + quantas(k));
    JM.oficinas = { abrir, listar, marca, comecou, leva, resumo, get forca() { return forte && lutando() ? 1.3 : 1; }, /* para os testes */ POCOES, NOVA, melhora, TROCA, pocao, nova, melhorar, trocar, get fazendo() { return fazendo > 0; }, get dito() { return dito; }, get usadas() { return usadas; } };
    JM.registrar("oficinas", 98, async function () {
        for (const k in POCOES) garrafas[k] = JM.mesh(b => { const c = POCOES[k].cor; b.mat(0xd8e8ee, .1, .1, T.vidro, .15).lathe([0, 0, 0], Y, [[0, .02], [.005, .05], [.05, .07], [.09, .05], [.13, .02], [.17, .02], [.175, .026]], 16); b.mat(c, .25, 0, 0, .35).lathe([0, .008, 0], Y, [[0, .02], [.004, .051], [.045, .0715], [.075, .06], [.078, .002]], 16); b.mat(0x8a5a30, .9).cyl([0, .165, 0], [0, .205, 0], .018, .02, 10); });
        itM = JM.adicionar(garrafas.vida, null, { nome: "oficina", cen: "salao", oculto: true }); JM.ganchos.push(animar);
    });
})();
