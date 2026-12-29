/* gtabp — inicio.js: liga tudo. A ordem é: jogo, baú, parque, o que estava salvo, começar. */
import { Jogo } from "gtabp/Jogo"; import { Bau } from "gtabp/bau/Bau"; import { Cabine } from "gtabp/cabine/Cabine"; import { CATALOGO } from "gtabp/catalogo"; import { Parque, PLANTA } from "gtabp/parque/Parque";
const gid = i => document.getElementById(i), anda = k => { gid("carga-barra").style.width = Math.round(k * 100) + "%"; };
(async () => {
    try { const jogo = new Jogo(CATALOGO, PLANTA); await jogo.montar(k => anda(k * .55)); await jogo.colocar(Bau, { x: 0, z: -3.2 }, false); await jogo.colocar(Cabine, { x: 0, z: 900 }, false); await jogo.colocar(Parque, { x: 0, z: 0 }, false); gid("carga-texto").textContent = "Montando o parque…"; await jogo.lerSalvo(k => anda(.55 + k * .43)); jogo.jogador.ir(jogo.jogador.pos.set(...Parque.chegada).clone(), 0); anda(1); if (window.TESTE) window.JOGO = jogo; jogo.iniciar(); setTimeout(() => { gid("carga").hidden = true; }, 250); jogo.entrada(); }
    catch (e) { console.error(e); gid("carga-texto").textContent = "Não deu para abrir o jogo: " + (e.message || e) + ". Recarregue a página."; }
})();
