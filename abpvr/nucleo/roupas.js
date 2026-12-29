/* =====================================================================
   abpvr — nucleo/roupas.js
   O guarda-roupa: igual à prateleira das armas (armas.js). Cada roupa é um arquivo em roupas/, que não conhece as outras, com a própria malha em modelos/roupas/. Roupa nova: o arquivo dela e o nome em LISTA; mais nada muda.
   Arquivo com defeito: só aquela roupa fica de fora (EM_OBRAS).
     roupa = { id, nome, lugar: "cima" | "baixo" | "corpo" | "pes", cobre: [lugares], cor, sola }
   ===================================================================== */
import { Mesh, MeshStandardMaterial, DoubleSide, Color } from "three"; import { ler, geometria } from "abpvr/pessoa/malha"; import { aliviarMateriais } from "abpvr/Leve";
const LISTA = ["camiseta", "calca", "short", "vestido", "tenis"], prontas = new Map();
export const ROUPAS = {}, EM_OBRAS = [];
/* a malha para homem já vem na abertura: é a que aparece no baú */
export async function carregarRoupas() { const l = await Promise.all(LISTA.map(async n => { try { const r = (await import("abpvr/roupas/" + n)).default; await malhaDe(r.id, "h"); return r; } catch (e) { console.error("roupa " + n + ":", e); EM_OBRAS.push(n); return null; } })); for (const r of l) if (r) ROUPAS[r.id] = r; }
export async function malhaDe(id, sexo) { const m = Object.values((await ler("roupas/" + id + "_" + sexo)).malhas)[0]; prontas.set(id + sexo, m); return m; }
/* a roupa sozinha, parada: baú, caixote e chão. Com o meio em x e z = 0 e o pé em y = 0. deitada = jogada no chão */
export function peca(id, cor = ROUPAS[id].cor, sexo = "h", deitada = false) {
    const g = geometria(prontas.get(id + sexo) || prontas.get(id + "h")).clone(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); if (deitada) { g.computeBoundingBox(); g.rotateX(-Math.PI / 2).scale(1, ROUPAS[id].lugar === "pes" ? 1 : .16, 1); } g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new Mesh(g, new MeshStandardMaterial({ color: new Color(cor), vertexColors: true, roughness: .92, envMapIntensity: .55, side: DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.alto = b.max.y - b.min.y; aliviarMateriais(m); return m;
}
