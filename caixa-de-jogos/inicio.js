/* caixa de jogos — inicio.js: liga o motor, o mapa e a casa. Os outros ambientes só são baixados quando a pessoa vai até eles (nucleo/Viagem.js). */
const gid = i => document.getElementById(i), anda = k => { gid("carga-barra").style.width = Math.round(k * 100) + "%"; };
/* quem já tem personagem no Kit de Blocos continua com ele aqui */
try { for (const k of ["eu", "amigos"]) if (!localStorage.getItem("caixadejogos_" + k) && localStorage.getItem("kitblocos_" + k)) localStorage.setItem("caixadejogos_" + k, localStorage.getItem("kitblocos_" + k)); } catch (e) { }
(async () => {
    try {
        const [{ Jogo }, { Mapa }, { achar }] = await Promise.all(["cj/Jogo", "cj/Mapa", "cj/destinos"].map(n => import(n))), q = new URLSearchParams(location.search).get("lugar");
        const jogo = new Jogo(); await jogo.montar(k => anda(k * .8)); jogo.ajustes.aplicar(); jogo.aliviarMaterial(jogo.cena); jogo.mapaNaParede = await jogo.colocar(Mapa); await jogo.viagem.ir(achar(q) ? q : "casa", true); anda(1); if (window.TESTE) window.JOGO = jogo; jogo.iniciar(); setTimeout(() => { gid("carga").hidden = true; }, 250); jogo.entrada();
    } catch (e) { console.error(e); gid("carga-texto").textContent = "Não deu para abrir o jogo: " + (e.message || e) + ". Recarregue a página."; }
})();
