/* =====================================================================
   salamagia — mod_26_opcoes.js
   CÓPIA da Sala de Magia (pasta VR/) para o Bloco Aberto. O que mudou está no LEIA-ME.md.
   Opções do jogador (controles, câmera, personagem, vídeo), guardadas neste aparelho (localStorage), sem senha: valem já na tela inicial.
   Carregar logo depois do mod_01_nucleo.js, porque a câmera (mod_03) lê daqui a cada quadro.
   Uso: JM.opcoes.sens   JM.opcao("sens", 120)   aviso "jogo:opcao" a cada mudança.   A tela das opções é do mod_27_menu.js.
   ===================================================================== */
(function () {
    "use strict";
    if (!window.JM) return;
    const CHAVE = "blocoaberto_opcoes";
    /* lista = valores aceitos; min e max = limites */
    const REGRAS = {
        controle: { v: "alavanca", lista: ["alavanca", "setas"] }, sens: { v: 100, min: 20, max: 250 }, inverter: { v: false }, canhoto: { v: false }, tamanho: { v: 100, min: 70, max: 150 }, opac: { v: 85, min: 25, max: 100 }, vibrar: { v: true },
        visao: { v: 1, lista: [1, 2, 3] }, fov: { v: 60, min: 45, max: 90 }, balanco: { v: false },
        nome: { v: "", texto: 20 }, chave: { v: "", texto: 20 }, salas: { v: {}, salas: true },   /* chave = a da minha sala; salas = as dos amigos: { CHAVE: nome do dono } */
        altura: { v: 174, min: 100, max: 210 }, alturaVR: { v: 0, min: -60, max: 60 }, conforto: { v: true }, chapeu: { v: 0x2f6fb0, cor: true }, pele: { v: 0xd9b48f, cor: true }, camisa: { v: 0x2f6fb0, cor: true }, baixo: { v: 0x24406e, cor: true }, luz: { v: 0x8fa0b4, cor: true }, rosto: { v: "nada", lista: ["nada", "oculos", "visor", "mascara"] },
        qualidade: { v: "media", lista: ["baixa", "media", "alta"] }, brilho: { v: 100, min: 60, max: 180 }, cheia: { v: true }, fps: { v: false }, sinuca: { v: "medio", lista: ["facil", "medio", "dificil"] }, recorde: { v: 0, min: 0, max: 300 }, cesta: { v: 0, min: 0, max: 499 }, recordeRitmo: { v: 0, min: 0, max: 10000 }, nivelRitmo: { v: "facil", lista: ["facil", "medio", "dificil"] }, atrasoRitmo: { v: 0, min: -200, max: 400 }, flora: { v: 0, min: 0, max: 3 }, arena: { v: 0, min: 0, max: 3 }, nivelFlora: { v: 1, min: 1, max: 3 }, armas: { v: {}, armas: true },   /* alturaVR = centímetros a mais ou a menos no VR; sinuca = nível da Flora; recorde = boliche; cesta = basquete; atrasoRitmo = ms que o som deste aparelho atrasa; flora = nível vencido no Desafio; armas = as que leva e o baú (mod_35) */
        corrida: { v: {}, mochila: true, teto: 9999 },   /* corrida de cavalos (mod_45): tempo = melhor, em décimos de segundo; vitorias */
        pocoes: { v: {}, mochila: true }, emcasa: { v: {}, mochila: true },   /* laboratório (mod_46): quantas poções; as que não vão para a luta */
        campos: { v: {}, mochila: true },   /* vitórias em cada acampamento (mod_44) */
        mochila: { v: {}, mochila: true },   /* o que foi colhido lá fora (mod_42): { cogumelo: 3, ferro: 1 } */
        lugares: { v: {}, lugares: true }   /* botões que a pessoa arrastou: { retrato: { pular: [x, y] }, paisagem: {…} }, de 0 a 1 */
    };
    const novo = r => typeof r.v === "object" ? {} : r.v;
    function certo(k, x) {
        const r = REGRAS[k]; if (r.cor) return Number.isInteger(x) && x >= 0 && x <= 0xffffff ? x : r.v; if (r.lista) return r.lista.includes(x) ? x : r.v; if (r.min !== undefined) return Number.isFinite(x) ? Math.max(r.min, Math.min(r.max, x)) : r.v; if (r.texto) return typeof x === "string" ? x.slice(0, r.texto) : r.v;
        if (r.lugares) { const o = {}; for (const m of ["retrato", "paisagem"]) { o[m] = {}; const d = x && x[m]; if (d && typeof d === "object") for (const i of ["andar", "pular", "agachar", "correr", "usar", "mic", "atacar", "defender", "trocar"]) if (Array.isArray(d[i]) && d[i].length === 2 && d[i].every(n => n >= 0 && n <= 1)) o[m][i] = d[i]; } return o; }
        if (r.mochila) { const o = {}; if (x && typeof x === "object") for (const c of Object.keys(x).slice(0, 40)) if (/^[a-z]{3,14}$/.test(c) && Number.isInteger(x[c]) && x[c] > 0) o[c] = Math.min(r.teto || 999, x[c]); return o; }
        if (r.salas) { const o = {}; if (x && typeof x === "object") for (const c of Object.keys(x).slice(0, 6)) if (/^[A-Z0-9]{6,20}$/.test(c) && typeof x[c] === "string") o[c] = x[c].slice(0, 20); return o; }
        if (r.armas) { const o = { mao: [], bau: [] }, id = i => typeof i === "string" && /^(?:p:[a-z]{3,8}2?|m[a-z0-9]{1,12})$/.test(i); if (x && Array.isArray(x.bau)) for (const a of x.bau.slice(0, 60)) if (a && id(a.id) && /^[a-z]{4,8}$/.test(a.t) && Number.isInteger(a.r) && a.r > 0 && a.r < 4 && Number.isFinite(a.b) && a.b >= 0 && a.b <= 60 && Array.isArray(a.e) && a.e.length === a.r && a.e.every(k => /^[a-z]{3,10}$/.test(k))) o.bau.push({ id: a.id, t: a.t, r: a.r, b: a.b, e: a.e.slice() }); if (x && Array.isArray(x.mao)) o.mao = x.mao.filter(id).slice(0, 2); return o; }
        return typeof x === "boolean" ? x : r.v;
    }
    let g = {}; try { g = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { }
    const O = JM.opcoes = {}; for (const k in REGRAS) O[k] = certo(k, k in g ? g[k] : novo(REGRAS[k]));
    JM.opcao = (k, x) => { if (!REGRAS[k]) return; if (typeof x === "number" && !Number.isFinite(x)) return; O[k] = certo(k, x); try { localStorage.setItem(CHAVE, JSON.stringify(O)); } catch (e) { } document.dispatchEvent(new CustomEvent("jogo:opcao", { detail: k })); };
    JM.opcaoPadrao = ks => { for (const k of ks) JM.opcao(k, novo(REGRAS[k])); };
    JM.opcaoRegra = k => REGRAS[k];
})();
