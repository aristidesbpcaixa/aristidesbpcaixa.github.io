/* modelagem_3d — IaMundo.js: a aba IA do criador de personagem que mora dentro do jogo (jogos/blocos/atelie). É a mesma IA daqui (ia/Ia.js): enquanto ela está aberta lá, quem responde é o guia dele; ao fechar, volta tudo (deixar.devolve, dado por Mundo.js). */
import * as Ia from "modelagem/ia/Ia";
let pedido = null; export const deixar = { devolve: null };
export const preparar = o => { pedido = o; };
export async function abrir(lugar, tela) { Ia.vida(null); Ia.preparar(pedido); return Ia.abrir(lugar, tela); }
export function guardar() { Ia.guardar(); if (deixar.devolve) deixar.devolve(Ia); }
export const trancar = () => Ia.trancar();
