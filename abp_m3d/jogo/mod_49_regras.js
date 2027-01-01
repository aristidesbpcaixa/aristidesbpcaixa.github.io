/* =====================================================================
   abp_m3d — jogo/mod_49_regras.js
   O PERSONAGEM PROGRAMADO EM PORTUGUÊS, sem inteligência artificial e sem internet. Uma regra por linha:
     Ao chegar: Olá, viajante! [acenar]
     Ao tocar: Pois não?
     Pergunta Onde fica o baú?: Logo ali. [apontar]
     Às vezes: Que dia bonito…
   Linha repetida = sorteia uma. O que vem entre colchetes é o nome de um movimento do modelo, e é opcional.
   "Ao apanhar" é do modelagem_3d: aqui a linha é lida e guardada, mas ninguém bate nos personagens do castelo.
   Linha que começa com # é só um bilhete para quem lê.
   Veio do modelagem_3d (Programa.js).
   Uso: const p = JM.regras.ler(texto)   devolve { chegar, tocar, vezes, perguntas, total }
        JM.regras.sortear(lista, ultima)
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM) {
        return;
    }

    const QUANDO = [
        ["chegar", /^ao (chegar|come[cç]ar|entrar)$/i],
        ["tocar", /^(ao (tocar|falar|clicar)|sempre)$/i],
        ["vezes", /^([aà]s vezes|de vez em quando)$/i],
        ["apanhar", /^ao apanhar$/i]
    ];
    const PERGUNTA = /^(?:pergunta|se perguntar(?:em)?)\s+(.+)$/i;
    const MAIS_LINHAS = 120;
    const MAIS_PERGUNTAS = 10;

    const EXEMPLO = [
        "Ao chegar: Seja bem-vindo ao castelo!",
        "Ao tocar: Precisa de alguma coisa?",
        "Ao tocar: Estou ocupado, mas pode falar.",
        "Pergunta Quem é você?: Sou o guarda deste salão.",
        "Pergunta Qual jogo eu jogo?: Comece pelo boliche, é o mais fácil.",
        "Às vezes: Que silêncio…"
    ].join("\n");

    /* separa o que é fala do que é movimento */
    function fala(texto) {
        const achou = /\[([^\]]{1,40})\]/.exec(texto);
        const dito = texto.replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim().slice(0, 240);
        const gesto = achou ? achou[1].trim() : "";
        return dito || gesto ? { dito, gesto } : null;
    }

    function ler(texto) {
        const p = { chegar: [], tocar: [], vezes: [], apanhar: [], perguntas: [], total: 0 };
        for (const linha of String(texto || "").split("\n").slice(0, MAIS_LINHAS)) {
            const l = linha.trim();
            if (!l || l.startsWith("#")) {
                continue;
            }
            const i = l.search(/:(\s|$)/);
            const comeco = i > 0 ? l.slice(0, i).trim() : "";
            const regra = QUANDO.find(([, jeito]) => jeito.test(comeco));
            const pergunta = PERGUNTA.exec(comeco);
            /* sem regra conhecida no começo, a linha toda vale como fala ao tocar */
            const f = fala(regra || pergunta ? l.slice(i + 1) : l);
            if (!f) {
                continue;
            }
            if (pergunta) {
                if (p.perguntas.length < MAIS_PERGUNTAS) {
                    p.perguntas.push({ ...f, pergunta: pergunta[1].trim().slice(0, 80) });
                }
            } else {
                p[regra ? regra[0] : "tocar"].push(f);
            }
            p.total++;
        }
        return p;
    }

    /* não repete a última, se houver outra */
    function sortear(lista, ultima) {
        const outras = lista.length > 1 ? lista.filter(f => f !== ultima) : lista;
        return outras[Math.floor(Math.random() * outras.length)] || null;
    }

    JM.regras = { ler, sortear, EXEMPLO };
})();
