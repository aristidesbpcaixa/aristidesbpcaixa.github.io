/* caixa de jogos — inicio.js: liga tudo. A ordem é: motor, parque, casa, espelho, começar. Os jogos abrem depois, um a um, quando a pessoa chega perto (nucleo/Lugares.js). */
const gid = i => document.getElementById(i), anda = k => { gid("carga-barra").style.width = Math.round(k * 100) + "%"; };
/* quem já tem personagem no Kit de Blocos continua com ele aqui */
try { for (const k of ["eu", "amigos"]) if (!localStorage.getItem("caixadejogos_" + k) && localStorage.getItem("kitblocos_" + k)) localStorage.setItem("caixadejogos_" + k, localStorage.getItem("kitblocos_" + k)); } catch (e) { }
(async () => {
    try {
        const [{ Jogo }, { Parque }, { Casa }, { Cabine }, { CASA }] = await Promise.all(["cj/Jogo", "cj/Parque", "cj/Casa", "cj/cabine/Cabine", "cj/planta"].map(n => import(n)));
        const jogo = new Jogo(); await jogo.montar(k => anda(k * .7)); jogo.ajustes.aplicar(); await jogo.colocar(Parque); anda(.85); await jogo.colocar(Casa); await jogo.colocar(Cabine, { x: -8.4, z: 35.25 }); anda(1);
        const l = jogo.lugares.achar(new URLSearchParams(location.search).get("lugar")) || CASA; jogo.irPara(l); if (window.TESTE) window.JOGO = jogo; jogo.iniciar(); setTimeout(() => { gid("carga").hidden = true; }, 250); jogo.entrada();
    } catch (e) { console.error(e); gid("carga-texto").textContent = "Não deu para abrir o jogo: " + (e.message || e) + ". Recarregue a página."; }
})();
