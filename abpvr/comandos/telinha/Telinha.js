/* =====================================================================
   abpvr — comandos/telinha/Telinha.js
   BLOCO DE COMANDO: a telinha flutuante, o menu do jogo. Mesma cara da telinha da Sala de Magia: título e Fechar em cima; Config, Chat, Fontes e ☰ embaixo; o ☰ abre a lista ao lado.
   Ela veste o #painel do jogo: toda lista que um bloco abre com jogo.painel(…) já sai dentro dela, sem o bloco saber. No VR, o nucleo/Tela.js desenha o mesmo HTML a 1 metro.
   A IA (ia/) é outro bloco: só é baixada ao tocar em Chat, Config ou Fontes. Se ela falhar, o menu e o jogo continuam. Se este arquivo falhar, vale o menu simples do Jogo.js.
   ===================================================================== */
import { Vector3 } from "three"; import { aoTocar } from "abpvr/Jogo";
const gid = i => document.getElementById(i), NOMES = { chat: "Chat", config: "Configurações", fontes: "Fontes e Skills", senha: "Inteligência artificial" };
const cria = (tag, o = {}, ...f) => { const e = Object.assign(document.createElement(tag), o); e.append(...f); return e; };
const estilo = () => new Promise(ok => { const l = cria("link", { rel: "stylesheet", href: new URL("telinha.css" + new URL(import.meta.url).search, import.meta.url).href }); l.onload = () => ok(true); l.onerror = () => ok(false); document.head.append(l); });

export async function montar(jogo) { if (!await estilo()) throw new Error("telinha.css não carregou"); return new Telinha(jogo); }

class Telinha {
    constructor(jogo) {
        this.jogo = jogo; this.ia = null; const s = gid("painel").querySelector("section"), topo = s.querySelector("header"); s.id = "telinha"; topo.id = "telinha-topo";
        this.cxIA = cria("div", { id: "telinha-ia", hidden: true }); const meio = cria("div", { id: "telinha-meio" }); topo.after(meio); meio.append(gid("painel-corpo"), this.cxIA);
        const bt = (id, ic, t, f) => { const i = cria("span", { textContent: ic }); i.setAttribute("aria-hidden", "true"); const b = cria("button", { type: "button", id, className: "barra-btn" }, i, t); aoTocar(b, f); return b; };
        const mais = cria("button", { type: "button", id: "bar-mais", textContent: "☰" }); mais.setAttribute("aria-label", "Abrir a lista do menu"); aoTocar(mais, () => this.gaveta(gid("telinha-menu").hidden)); s.append(cria("div", { id: "telinha-barra" }, bt("bar-config", "⚙️", "Config", () => this.abrirIA("config")), bt("bar-chat", "💬", "Chat", () => this.abrirIA("chat")), bt("bar-fontes", "📚", "Fontes", () => this.abrirIA("fontes")), mais));
        const fundo = cria("div", { id: "telinha-fundo", className: "por-cima", hidden: true }), lista = cria("nav", { id: "telinha-menu", className: "por-cima", hidden: true }); lista.setAttribute("aria-label", "Menu"); aoTocar(fundo, () => this.gaveta(false)); s.append(fundo, lista);
        document.body.classList.add("com-telinha"); document.addEventListener("abpvr:painel", e => this.mudou(e.detail)); this.teclado();
    }
    /* celular: com o teclado aberto, a telinha encolhe para o que sobrou da tela */
    teclado() { const V = window.visualViewport, p = gid("painel"); if (!V) return; const ver = () => { const sobe = !this.jogo.emVR && this.jogo.painelAberto && V.scale < 1.05 && innerHeight - V.height > 120; p.style.height = sobe ? V.height + "px" : ""; p.style.top = sobe ? V.offsetTop + "px" : ""; p.style.bottom = sobe ? "auto" : ""; document.body.classList.toggle("teclando", sobe); }; V.addEventListener("resize", ver); V.addEventListener("scroll", ver); this.ver = ver; }

    /* ---------------- páginas ---------------- */
    /* o jogo abriu ou fechou uma lista (qualquer bloco) */
    mudou(m) { this.gaveta(false); const ia = !!(m && m.ia); this.cxIA.hidden = !ia; gid("painel-corpo").hidden = ia; if (!ia) { for (const b of gid("telinha-barra").querySelectorAll(".ativo")) b.classList.remove("ativo"); if (this.ia) this.ia.fechar(); } if (this.ver) this.ver(); }
    menu() { const J = this.jogo; J.painel({ nome: J.partida ? J.partida.classe.nome : "Início", faz: c => { const g = cria("div", { className: "grade" }); for (const [t, d, f] of J.opcoesMenu()) { const b = cria("button", { type: "button" }, t); if (d) b.append(cria("small", { textContent: d })); aoTocar(b, f); g.append(b); } c.append(g); } }); }
    async abrirIA(tela) {
        const J = this.jogo, vez = this.vez = (this.vez || 0) + 1; if (this.cxIA.hidden || !J.painelAberto) J.painel({ nome: NOMES[tela], ia: true, faz: () => { } }); else this.gaveta(false); gid("painel-nome").textContent = NOMES[tela];
        if (!this.ia) { this.cxIA.replaceChildren(cria("p", { className: "espera", textContent: "Abrindo a IA…" })); }
        try { if (!this.ia) { const m = await import("abpvr/ia/Ia"); m.preparar({ contexto: () => this.contexto(), mudou: t => { gid("painel-nome").textContent = NOMES[t] || NOMES.senha; } }); this.ia = m; } if (vez === this.vez) await this.ia.abrir(tela); if (!J.painelAberto || this.cxIA.hidden) this.mudou(null); }
        catch (e) { console.error("IA:", e); this.ia = null; if (!this.cxIA.hidden) this.cxIA.replaceChildren(cria("p", { className: "espera", textContent: "A IA não abriu: " + (e.message || e) + ". O jogo continua funcionando. Confira a internet e toque de novo; se não resolver, recarregue a página." })); }
    }

    /* ---------------- ☰ ---------------- */
    gaveta(abre) {
        const l = gid("telinha-menu"); l.hidden = gid("telinha-fundo").hidden = !abre; if (!abre) return; const J = this.jogo; l.textContent = ""; l.scrollTop = 0;
        const bt = (t, f, classe = "") => { const b = cria("button", { type: "button", textContent: t, className: classe }); aoTocar(b, f); l.append(b); }, tit = t => l.append(cria("p", { textContent: t })), vai = f => () => { if (J.partida) J.partida.sair(); J.painel(null); f(); };
        bt("Início", () => this.menu()); for (const [t, , f] of J.opcoesMenu()) bt(t, f); tit("JOGOS"); for (const b of J.soltos()) bt(b.classe.nome, vai(() => J.irPara(b)), J.partida === b ? "ativo" : ""); tit("PARQUES"); for (const P of J.parques) if (P.chegada) bt(P.nome, vai(() => J.jogador.ir(new Vector3(P.chegada[0], 0, P.chegada[1]), P.chegada[2] || 0)), "cinza");
        if (this.ia && this.ia.aberta()) { tit("IA"); bt("🔒 Trancar a IA", () => { this.ia.trancar(); this.menu(); }, "cinza"); }
    }
    /* o que a IA fica sabendo do jogo. Nada que identifique a pessoa ou os amigos */
    contexto() {
        const J = this.jogo, p = J.jogador.pos, perto = J.parques.filter(P => P.chegada).sort((a, b) => Math.hypot(a.chegada[0] - p.x, a.chegada[1] - p.z) - Math.hypot(b.chegada[0] - p.x, b.chegada[1] - p.z))[0], n = J.amigos.lista ? J.amigos.lista.length : 0;
        return ["Aparelho: " + (J.emVR ? "óculos VR" : document.body.classList.contains("pc") ? "PC" : "celular") + ".", J.partida ? "A pessoa está jogando: " + J.partida.classe.nome + "." : perto ? "A pessoa está passeando perto de: " + perto.nome + "." : "", n ? "Há " + n + " amigo(s) na sala." : "", "Jogos no mapa:\n" + J.soltos().map(b => "- " + b.classe.nome + ": " + b.classe.descricao).join("\n"), "Parques: " + J.parques.map(P => P.nome).join(", ") + ".", "Para ir a um jogo: Menu, ☰ e o nome dele. O menu inicial tem: " + J.opcoesMenu().map(o => o[0]).join("; ") + ".", "Controles deste aparelho:\n" + J.comandos().map(([a, b]) => "- " + (typeof a === "string" ? a : "botão redondo com desenho") + ": " + b).join("\n")].filter(Boolean).join("\n");
    }
}
