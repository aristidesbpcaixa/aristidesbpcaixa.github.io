/* abpvr — blocos/catalogo.js: a lista do baú. Bloco novo = uma linha [id, endereço]; as armas entram sozinhas.
   Cada um é aberto separado: arquivo com defeito deixa só aquele bloco de fora (EM_OBRAS), e os outros funcionam. */
import { ARMAS } from "abpvr/armas"; import { blocoDeArma } from "abpvr/BlocoArma"; import { ROUPAS } from "abpvr/roupas"; import { blocoDeRoupa } from "abpvr/BlocoRoupa";
const LISTA = [["boliche", "abpvr/boliche/Boliche"], ["xadrez", "abpvr/xadrez/Xadrez"], ["dama", "abpvr/dama/Dama"], ["sinuca", "abpvr/sinuca/Sinuca"], ["basquete", "abpvr/basquete/Basquete"], ["cinema", "abpvr/cinema/Cinema"], ["ritmo", "abpvr/ritmo/Ritmo"], ["cavalo", "abpvr/cavalo/Cavalo"], ["corrida", "abpvr/corrida/Corrida"], ["duelo", "abpvr/duelo/Duelo"], ["batalha", "abpvr/batalha/Batalha"], ["estande", "abpvr/estande/Estande"], ["roda", "abpvr/roda/Roda"], /* comando */ ["invasao", "abpvr/invasao/Invasao"]];
export const EM_OBRAS = [];
export async function carregarCatalogo() {
    const l = await Promise.all(LISTA.map(async ([id, de]) => { try { const C = Object.values(await import(de)).find(x => typeof x === "function" && x.id === id); if (!C) throw new Error("falta a classe com id " + id); return C; } catch (e) { console.error("bloco " + id + ":", e); EM_OBRAS.push(id); return null; } })); return [...l.filter(Boolean), ...Object.values(ARMAS).map(blocoDeArma), ...Object.values(ROUPAS).map(blocoDeRoupa)];
}
