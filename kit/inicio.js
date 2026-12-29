/* kit — inicio.js: liga tudo. A ordem é: jogo, baú, cabine (escondida), níveis guardados, começar. O mundo abre vazio: só o baú. */
import { Jogo } from "kit/Jogo"; import { Bau } from "kit/bau/Bau"; import { Cabine } from "kit/cabine/Cabine"; import { CATALOGO } from "kit/catalogo";
const gid = i => document.getElementById(i), anda = k => { gid("carga-barra").style.width = Math.round(k * 100) + "%"; };
(async () => {
    try { const jogo = new Jogo(CATALOGO); await jogo.montar(k => anda(k * .9)); await jogo.colocar(Bau, { x: 0, z: -3.2 }, false); await jogo.colocar(Cabine, { x: 0, z: 900 }, false); jogo.esconderProvador(); jogo.comecarVazio(); jogo.irPara(null); anda(1); if (window.TESTE) window.JOGO = jogo; jogo.iniciar(); setTimeout(() => { gid("carga").hidden = true; }, 250); jogo.entrada(); }
    catch (e) { console.error(e); gid("carga-texto").textContent = "Não deu para abrir o jogo: " + (e.message || e) + ". Recarregue a página."; }
})();
