/* modelagem_3d — Calar.js: liga e desliga os sons do jogo, sem mexer no motor. calar(true) · calado() · ligarEm(som) prende o Som.js do mundo a este botão. A voz da IA e o som dos filmes não passam por aqui. */
const CHAVE = "modelagem_3d_calado"; let on = false, porta = null; try { on = localStorage.getItem(CHAVE) === "1"; } catch (e) { /* com som */ }
export const calado = () => on;
export function calar(sim) { on = !!sim; if (porta) porta.gain.value = on ? 0 : 1; try { localStorage.setItem(CHAVE, on ? "1" : "0"); } catch (e) { /* vale até fechar */ } }
/* tudo o que o motor toca termina em a.destination: aqui ela vira um volume geral */
export function ligarEm(som) { const antes = som.acordar.bind(som); som.acordar = () => { const novo = !som.a, a = antes(); if (a && novo) { porta = a.createGain(); porta.gain.value = on ? 0 : 1; porta.connect(a.destination); Object.defineProperty(a, "destination", { value: porta }); } return a; }; }
