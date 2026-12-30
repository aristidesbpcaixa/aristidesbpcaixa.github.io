/* =====================================================================
   modelagem_3d — AbaIa.js
   A aba IA: Chat, Configurações e Fontes, as mesmas do mod_03 (pasta ia/, só baixada quando a aba abre; se falhar, o criador continua). Aqui fica o que a IA sabe do personagem e os cartões do que ela cria (roupas/receitas.js).
   O que ela cria já entra no personagem; "Voltar como estava" desfaz.
   ===================================================================== */
import { CABELOS_NOVOS, BARBAS_NOVAS, MAQUIAGEM, SEM_MAQUIAGEM, PRONTOS } from "modelagem/novo"; import { MOLDES_ROUPA, vestir } from "modelagem/moldes"; import { guia, lerReceita, pessoaDe } from "modelagem/receitas"; import { nomeCor } from "modelagem/cores"; import { traduzir } from "modelagem/Movimento";
export class AbaIa {
    constructor(criador, palco, movimento) { Object.assign(this, { criador, palco, movimento, ia: null, l: new Map(), agora: null, fila: Promise.resolve() }); this.lugar = document.createElement("div"); this.lugar.className = "lugar-ia"; this.lugar.hidden = true; this.painel = document.getElementById("painel"); this.painel.append(this.lugar); }
    desenhar() { }
    entrar() { this.liga(true); this.abrir(); }
    sair() { this.liga(false); if (this.ia) this.ia.guardar(); }
    /* celular: com o teclado aberto, a tela encolhe para o que sobrou */
    liga(sim) {
        this.on = sim; document.body.classList.toggle("com-ia", sim); this.lugar.hidden = !sim; const V = window.visualViewport, p = this.painel; if (!V) return;
        if (!this.teclado) this.teclado = () => { const s = this.on && V.scale < 1.05 && innerHeight - V.height > 120; p.style.height = s ? V.height + "px" : ""; p.style.top = s ? V.offsetTop + "px" : ""; p.style.bottom = s ? "auto" : ""; document.body.classList.toggle("teclando", s); };
        for (const e of ["resize", "scroll"]) V[sim ? "addEventListener" : "removeEventListener"](e, this.teclado); this.teclado();
    }
    async abrir() {
        const l = this.lugar; if (!this.ia) l.textContent = "Abrindo a IA…"; try { if (!this.ia) { const m = await import("modelagem/ia/Ia"); m.preparar({ contexto: () => this.contexto(), guia, criou: t => this.criou(t), cartao: (t, e) => this.cartao(t, e) }); this.ia = m; } if (!this.on) return; if (!l.querySelector("#ia-raiz")) l.textContent = ""; await this.ia.abrir(l); if (!this.on) this.ia.guardar(); }
        catch (e) { console.error("IA:", e); this.ia = null; if (this.on) l.textContent = "A IA não abriu: " + (e.message || e) + ". O resto continua funcionando. Confira a internet e recarregue a página."; }
    }
    /* o que a IA fica sabendo. Nada que identifique a pessoa */
    contexto() {
        const o = this.criador.o, nome = (l, k) => l[k] && (Array.isArray(l[k]) ? l[k][0] : l[k]), maq = Object.values(MAQUIAGEM).flatMap(g => Object.entries(g)).filter(([k]) => o.maq[k] !== SEM_MAQUIAGEM[k]).map(([k, [t, op]]) => t + ": " + op[o.maq[k]]), R = Object.values(o.roupas);
        return ["Personagem agora: " + (o.sexo === "h" ? "homem" : "mulher") + ", cabelo " + nome(CABELOS_NOVOS, o.cabelo) + " cor " + nomeCor(o.cor.cabelo) + (o.sexo === "h" ? ", barba: " + nome(BARBAS_NOVAS, o.barba) : "") + ", corpo cor " + nomeCor(o.cor.corpo) + (maq.length ? ", " + maq.join(", ") : "") + ". Veste: " + (R.map(r => MOLDES_ROUPA[r.base][0] + " " + nomeCor(r.cor)).join(", ") || "nada por cima") + ".",
            "Abas: Corpo (medidas e cor), Rosto, Cabelo (corte, comprimento, volume), Maquiagem, Efeitos (prontos: " + Object.values(PRONTOS).map(p => p[0]).join(", ") + "), Roupas (" + Object.values(MOLDES_ROUPA).map(x => x[0]).join(", ") + "), Ferramentas, Movimento e IA.",
            "Aba Ferramentas: Spray, Apagar tinta, Puxar, Encher, Afinar, Mesclar, Recortar, Tesoura e Ver cor (toca no personagem e mostra o número da cor). O botão Agrupar tudo faz corpo, cabelo e roupas virarem uma peça só: as ferramentas mexem em tudo junto, e o arquivo sai com uma malha só. Desfazer volta.",
            "Cada cor tem um número de referência; a pessoa pode digitar o número ou o código em qualquer escolha de cor.", "Aba Movimento: toca e traz movimentos do cavaleiro de exemplo ou de outro GLB. Agora tem: " + this.movimento.todos().map(c => traduzir(c.name)).join(", ") + ".", "Exportar salva o GLB nos Downloads. Abrir GLB abre um personagem de fora para mudar partes, cores e tamanho."].join("\n");
    }
    /* ---------------- o que ela cria ---------------- */
    de(t) { let c = this.l.get(t); if (!c) { c = { t }; try { c.r = lerReceita(t); } catch (e) { c.erro = e.message; } this.l.set(t, c); } return c; }
    criou(t) { const c = this.de(t); if (c.r) this.faz(c, () => this.usar(c)); }
    faz(c, f) { c.ocupado = true; this.cartoes(); this.fila = this.fila.then(async () => { try { await f(); } catch (e) { console.error("criação:", e); c.erro = "Não deu para montar: " + (e.message || e); } c.ocupado = false; this.cartoes(); }); return this.fila; }
    async usar(c) { const C = this.criador; c.antes = C.o; const m = c.r.fazer === "roupa" ? { roupas: vestir(C.o.roupas, c.r) } : (({ ligado, veste, pano, ...v }) => v)(pessoaDe(c.r, C.o)); await C.mudar(m, false); this.agora = c; try { c.foto = this.palco.foto(c.r.fazer === "personagem"); } catch (e) { console.warn("foto:", e); } }
    async voltar(c) { await this.criador.mudar(c.antes, false); this.agora = null; }
    cartao(t, lugar) { const c = this.de(t); c.lugar = lugar; this.desenhaCartao(c); }
    cartoes() { for (const c of this.l.values()) this.desenhaCartao(c); }
    desenhaCartao(c) {
        const L = c.lugar; if (!L || !L.isConnected) return; L.textContent = ""; const el = (t, k, x, pai) => { const e = document.createElement(t); if (k) e.className = k; if (x) e.textContent = x; pai.append(e); return e; }, r = c.r; if (!r) { el("p", "ia-c-nota", c.erro + " Peça para ela fazer de novo.", L); return; }
        if (c.foto) { const f = el("img", "", "", L); f.src = c.foto; f.alt = r.nome; } const q = el("div", "ia-c-texto", "", L); if (!c.foto) q.style.gridColumn = "1/-1"; el("b", "", r.nome, q); el("span", "", r.fazer === "personagem" ? "Personagem" : MOLDES_ROUPA[r.base][0] + " · " + nomeCor(r.cor), q);
        if (c.erro) { el("p", "ia-c-nota", c.erro + " Peça para ela mudar alguma coisa.", L); return; } if (c.ocupado) { el("p", "ia-c-nota", "Montando…", L); return; }
        const g = el("div", "ia-c-botoes", "", L), bt = (x, f, k) => { const b = el("button", k || "", x, g); b.type = "button"; b.onclick = f; }; if (this.agora === c) { bt("Ver de perto", () => this.criador.ir(r.fazer === "roupa" ? "roupas" : "corpo"), "ok"); bt("Voltar como estava", () => this.faz(c, () => this.voltar(c))); } else bt(r.fazer === "roupa" ? "Vestir" : "Usar", () => this.faz(c, () => this.usar(c)), "ok");
    }
}
