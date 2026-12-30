/* =====================================================================
   abpvr — blocos/atelie/Criacoes.js
   Os cartões do que a IA criou, dentro da conversa: foto, nome e botões. Uma peça do ateliê.
     criou(texto)         chegou uma receita agora: o personagem já entra na pessoa; arma e roupa esperam ela escolher
     cartao(texto, lugar) desenha o cartão da receita em lugar. A conversa é redesenhada a toda hora: o que cada cartão sabe fica em this.l, pelo texto da receita
   ===================================================================== */
import { aoTocar } from "abpvr/Jogo"; import { lerReceita, pessoaDe } from "abpvr/receitas";
const DE = { camiseta: "Camiseta", calca: "Calça", short: "Short", vestido: "Vestido", tenis: "Tênis" };
export class Criacoes {
    constructor(atelie) { this.a = atelie; this.l = new Map(); this.agora = null; this.fila = Promise.resolve(); }
    de(t) { let c = this.l.get(t); if (!c) { c = { t }; try { c.r = lerReceita(t); } catch (e) { c.erro = e.message; } this.l.set(t, c); } return c; }
    criou(t) { const c = this.de(t); if (c.r && c.r.fazer === "personagem") this.faz(c, () => this.usar(c)); }
    /* um de cada vez, com o cartão avisando */
    faz(c, f) { c.ocupado = true; this.desenhar(c); this.fila = this.fila.then(async () => { try { await f(); } catch (e) { console.error("criação:", e); c.erro = "Não deu para montar: " + (e.message || e); } c.ocupado = false; for (const x of this.l.values()) this.desenhar(x); }); return this.fila; }
    async usar(c) {
        const A = this.a; if (!A.dentro) return; const o = A.o, n = pessoaDe(c.r, o), { ligado, veste, pano, ...v } = n; if (this.agora !== c) c.antes = { sexo: o.sexo, cabelo: o.cabelo, barba: o.barba, sobr: o.sobr, med: o.med, maq: o.maq, cor: o.cor, mexido: A.mexido }; A.antes = A.qual = A.tipo = null; await A.mudar(v, false); this.agora = c; c.fez = JSON.stringify(v); c.foto = A.jogo.elenco.foto(256) || c.foto;
    }
    async voltar(c) { const { mexido, ...v } = c.antes; await this.a.mudar(v, false); this.a.mexido = mexido; this.agora = null; }
    async npc(c) { if (this.agora !== c) await this.usar(c); await this.a.salvarNpc(false, c.r.nome); }
    async guardar(c) { return this.a.jogo.oficina.achar(c.r) || await this.a.jogo.oficina.somar(c.r); }
    async pegar(c) { const A = this.a, J = A.jogo, o = await this.guardar(c); if (!o || !await J.oficina.usar(o.id)) return; if (c.r.fazer === "roupa") { A.meu = { ...A.meu, ligado: true, veste: A.o.veste, pano: A.o.pano }; if (A.soFala) { A.soFala = false; A.mexido = true; } } }
    mapa(c) { const J = this.a.jogo; J.painel(null); setTimeout(() => { const o = J.oficina.achar(c.r), C = o && J.catalogo.find(x => x.criado === o.id); if (C && !J.partida) J.levar(C); }, 80); }
    cartao(t, lugar) { const c = this.de(t); c.lugar = lugar; this.desenhar(c); }
    desenhar(c) {
        const L = c.lugar; if (!L || !L.isConnected) return; L.textContent = ""; const el = (t, k, x, pai) => { const e = document.createElement(t); if (k) e.className = k; if (x) e.textContent = x; pai.append(e); return e; }, r = c.r, J = this.a.jogo; if (!r) { el("p", "ia-c-nota", c.erro + " Peça para ela fazer de novo.", L); return; }
        if (!c.foto && r.fazer !== "personagem" && !c.erro && !c.tirando) { c.tirando = true; this.fila = this.fila.then(async () => { try { c.foto = await J.oficina.previa(r); } catch (e) { console.error("prévia:", e); c.erro = "Não deu para montar."; } this.desenhar(c); }); }
        if (c.foto) { const f = el("img", "", "", L); f.src = c.foto; f.alt = r.nome; } const q = el("div", "ia-c-texto", "", L); el("b", "", r.nome, q); el("span", "", r.fazer === "personagem" ? "Personagem" : r.fazer === "arma" ? "Arma · dano " + r.dano + (r.chumbos > 1 ? " × " + r.chumbos : "") + " · " + r.tiros + " tiros" : DE[r.base], q);
        if (c.erro) { el("p", "ia-c-nota", c.erro + " Peça para ela mudar alguma coisa.", L); return; } if (c.ocupado) { el("p", "ia-c-nota", "Montando…", L); return; }
        const g = el("div", "ia-c-botoes", "", L), bt = (x, f, k) => { const b = el("button", k || "", x, g); b.type = "button"; aoTocar(b, f); }, nota = x => el("p", "ia-c-nota", x, L);
        if (r.fazer === "personagem") { if (this.agora === c) { bt("Ver de perto", () => { const A = this.a; A.aba = "corpo"; A.perto = false; A.desenhar(); }, "ok"); bt("Salvar como NPC", () => this.faz(c, () => this.npc(c))); bt("Voltar como estava", () => this.faz(c, () => this.voltar(c))); nota("Já está em você. Dá para ajustar nas outras abas."); } else { bt("Usar em mim", () => this.faz(c, () => this.usar(c)), "ok"); bt("Salvar como NPC", () => this.faz(c, () => this.npc(c))); } return; }
        const O = J.oficina, o = O.achar(r), arma = r.fazer === "arma", com = o && (arma ? J.arsenal.tem.includes(o.id) : J.vestiario.usa(o.id)); if (!com) bt(arma ? "Pegar" : "Vestir", () => this.faz(c, () => this.pegar(c)), "ok"); if (o) bt("Pôr no mapa", () => this.mapa(c), com ? "ok" : ""); else bt("Guardar no baú", () => this.faz(c, () => this.guardar(c))); if (o) nota(com ? (arma ? "Está com você" : "Você está vestindo") + " e tem um no baú. Feche esta tela para " + (arma ? "atirar." : "ver.") : "Guardada no baú.");
    }
}
