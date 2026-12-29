/* =====================================================================
   abpvr — nucleo/armas.js
   A prateleira das armas. Cada arma é um arquivo em armas/, que não conhece as outras. Arma nova: o arquivo dela e o nome em LISTA; mais nada muda.
   Arquivo com defeito: só aquela arma fica de fora (EM_OBRAS).
   ===================================================================== */
import { CylinderGeometry } from "three"; import { Modelo, metal } from "abpvr/Modelar"; import { aliviarMateriais } from "abpvr/Leve";
const LISTA = ["pistola", "revolver", "escopeta", "metralhadora", "fuzil"];
export const ARMAS = {}, EM_OBRAS = [];
export async function carregarArmas() { const l = await Promise.all(LISTA.map(n => import("abpvr/armas/" + n).then(m => m.default).catch(e => { console.error("arma " + n + ":", e); EM_OBRAS.push(n); return null; }))); for (const a of l) if (a) ARMAS[a.id] = a; }
export const arma = id => { const g = ARMAS[id].montar(); g.userData.id = id; aliviarMateriais(g); return g; };
export const primeira = () => ARMAS.pistola ? "pistola" : Object.keys(ARMAS)[0];
/* cartucho vazio que salta */
export const capsula = () => new Modelo().peca(metal(0xc29a4e, .3), new CylinderGeometry(.0042, .0046, .02, 10).rotateX(Math.PI / 2)).pronto();
