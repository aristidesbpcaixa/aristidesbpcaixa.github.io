/* abpvr — inicio.js: liga tudo, uma parte de cada vez: armas, catálogo, parques, o motor, os parques no mapa, o que estava salvo. Só o motor pode impedir o jogo de abrir.
   ?parque=tiro abre só aquele parque, para consertar com calma; nesse modo nada é salvo. */
import { Jogo } from "abpvr/Jogo"; import { carregarArmas } from "abpvr/armas"; import { carregarRoupas } from "abpvr/roupas"; import { carregarParques, planta, blocoDoParque, Placas } from "abpvr/Parque"; import { carregarCatalogo, EM_OBRAS } from "abpvr/catalogo";
const gid = i => document.getElementById(i), anda = k => { gid("carga-barra").style.width = Math.round(k * 100) + "%"; }, so = new URLSearchParams(location.search).get("parque");
(async () => {
    try {
        await Promise.all([carregarArmas(), carregarRoupas()]); const [cat, parques] = await Promise.all([carregarCatalogo(), carregarParques(so)]), jogo = new Jogo(cat, planta(parques)); jogo.parques = parques; jogo.teste = !!so; jogo.foraDoAr = EM_OBRAS; await jogo.montar(k => anda(k * .55)); gid("carga-texto").textContent = "Montando o parque…";
        const poe = async (nome, f, onde) => { try { await jogo.colocar(await f(), onde, false); } catch (e) { console.error(nome + ":", e); jogo.emObras(nome); } };
        await poe("Baú", async () => (await import("abpvr/bau/Bau")).Bau, { x: 0, z: -3.2 }); await poe("Cabine", async () => (await import("abpvr/cabine/Cabine")).Cabine, { x: 0, z: 900 }); await poe("Ateliê", async () => (await import("abpvr/atelie/Atelie")).Atelie, { x: 0, z: 940 }); for (const p of parques) await poe(p.nome, () => blocoDoParque(p), { x: 0, z: 0 }); if (parques.some(p => p.construcoes.length)) await poe("Placas", () => Placas, { x: 0, z: 0 });
        await jogo.lerSalvo(k => anda(.55 + k * .43)); const [x, z, rumo] = (parques.find(p => p.id === (so || "campo")) || { chegada: [0, 7, 0] }).chegada; jogo.jogador.ir(jogo.jogador.pos.set(x, 0, z).clone(), rumo); anda(1); if (window.TESTE) window.JOGO = jogo; jogo.iniciar(); setTimeout(() => { gid("carga").hidden = true; }, 250); jogo.entrada();
    } catch (e) { console.error(e); gid("carga-texto").textContent = "Não deu para abrir o jogo: " + (e.message || e) + ". Recarregue a página."; }
})();
