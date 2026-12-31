/* =====================================================================
   modelagem_3d — Modo.js
   O botão "Modo", no canto de cima à direita da tela principal, do editor e dos jogos: Celular, PC ou VR (e realidade aumentada, no criador). A mesma janela nos três lugares.
     const m = new Modo({ vr, ra, aviso, dupla: () => dupla, jogo: () => jogo, recolhe }); m.abrir() · await m.escolher("cel" | "pc" | "vr" | "ra") · m.qual = "cel", "pc" ou "" (nunca escolheu)
   Celular e PC ficam guardados neste aparelho e valem para a próxima vez. VR e RA são só para agora: precisam de um toque da pessoa para abrir.
   Trocar entre Celular e PC no meio de uma partida não atrapalha a partida; entrar no VR sai dela.
   ===================================================================== */
import { aoTocar } from "modelagem/Opcoes"; import { Vr } from "modelagem/Vr";
const gid = i => document.getElementById(i), CHAVE = "modelagem_3d_modo", NOMES = { cel: "Celular", pc: "PC" };
const DESENHO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="13" height="10" rx="1.500"/><path d="M6 18h5M8.500 14v4"/><rect x="16" y="9" width="6" height="11" rx="1.300"/></svg>';
export const quest = () => /OculusBrowser|Quest|Pico|VR Safari/i.test(navigator.userAgent);
export class Modo {
    constructor(o) { Object.assign(this, o); this.falta = { ra: "", vr: "" }; for (const i of ["topo-modo", "modo"]) aoTocar(gid(i), () => this.abrir()); aoTocar(gid("modo-nao"), () => this.fechar()); for (const b of document.querySelectorAll("#modo-painel [data-modo]")) aoTocar(b, () => this.escolher(b.dataset.modo)); document.body.classList.toggle("modo-pc", this.agora === "pc"); }
    get qual() { try { const m = localStorage.getItem(CHAVE); return NOMES[m] ? m : ""; } catch (e) { return ""; } }
    /* o que este aparelho é, quando ninguém escolheu */
    get meu() { return quest() ? "vr" : matchMedia("(pointer:coarse)").matches ? "cel" : "pc"; }
    get agora() { return this.qual || (this.meu === "vr" ? "cel" : this.meu); }
    get mundo() { const J = this.jogo(); return J && J.on && J.casa.mundo ? J.mundo : null; }
    /* o botão dentro dos jogos, ao lado do Tela */
    noJogo() { if (gid("j-bt-modo")) return; const b = document.createElement("button"), t = gid("j-bt-cheia") || gid("j-bt-menu"); b.id = "j-bt-modo"; b.type = "button"; b.innerHTML = DESENHO + "<span>Modo</span>"; if (gid("j-bt-cheia")) t.after(b); else t.before(b); aoTocar(b, () => this.abrir()); }
    fechar() { gid("modo-painel").hidden = true; }
    async abrir() {
        const M = this.mundo; if (M) { if (M.painelAberto) M.painel(null); M.controles.soltarMouse(); M.controles.teclas.clear(); } const p = gid("modo-painel"), e = this.falta; gid("modo-aviso").textContent = ""; this.marca(); p.hidden = false; /* o toque que abriu não vale também no que apareceu embaixo do dedo */ p.inert = true; setTimeout(() => { p.inert = false; }, 300);
        const temVr = await Vr.tem(), temRa = await Vr.tem("immersive-ar"), q = Vr.oculos(); e.vr = temVr || q && temRa ? "" : "Abra esta página no navegador do Meta Quest"; e.ra = M ? "Volte para o criador para usar" : temRa ? "" : q ? "Este aparelho não tem" : "Precisa do Chrome no Android, com o Google Play Services para RA"; this.marca();
    }
    marca() { for (const b of document.querySelectorAll("#modo-painel [data-modo]")) { const k = b.dataset.modo, s = b.querySelector("small"); s.dataset.t = s.dataset.t || s.textContent; const f = this.falta[k]; s.textContent = f || s.dataset.t; b.classList.toggle("apagado", !!f); b.setAttribute("aria-disabled", !!f); b.setAttribute("aria-pressed", k === this.agora); b.querySelector("em").textContent = [k === this.agora ? "Em uso" : "", k === this.meu ? "Seu aparelho" : ""].filter(Boolean).join(" · "); } }
    async escolher(k) {
        if (this.falta[k]) { gid("modo-aviso").textContent = this.falta[k] + "."; return; } if (this.indo) return; this.indo = true; const M = this.mundo; try {
            if (NOMES[k]) { try { localStorage.setItem(CHAVE, k); } catch (e) { /* vale até fechar */ } this.usar(k); this.fechar(); (M || { aviso: this.aviso }).aviso("Modo " + NOMES[k] + ": " + (k === "pc" ? "teclado e mouse." : "toque na tela.")); return; }
            this.fechar(); if (M) { if (M.partida) M.partida.sair(); M.largar(); const erro = await M.entrarVR(); if (erro) M.aviso(erro); return; } await this.noCriador(k);
        } catch (e) { console.warn("modo:", e); this.recolhe(false); this.aviso("Não deu para entrar: " + (e.message || e), true); } finally { this.indo = false; }
    }
    /* celular: tela cheia e deitada, quando o navegador deixa. PC: teclado e mouse */
    usar(k) { document.body.classList.toggle("modo-pc", k === "pc"); const M = this.mundo; if (M) { M.som.acordar(); M.controles.usar(k); M.tam(); } if (k !== "cel") return; const d = document.documentElement, t = () => { const o = screen.orientation; if (o && o.lock) o.lock("landscape").catch(() => { }); }; if (document.fullscreenElement) t(); else if (d.requestFullscreen) d.requestFullscreen({ navigationUI: "hide" }).then(t).catch(() => { }); }
    /* nos óculos (ou na câmera) aparece um personagem só: vindo da tela principal, é o NPC, e ao sair volta para ela */
    async noCriador(k) { const D = this.dupla(), lobby = D.on, q = Vr.oculos(); if (lobby) { if (D.quem !== "ia") await D.trocar("ia"); D.sozinho(true); } try { if (q || k === "vr") { this.recolhe(false); await this.vr.entrar(k === "ra"); } else { this.recolhe(true); await this.ra.entrar(); } D.doVr = lobby; } catch (e) { if (lobby) D.mostrar(); throw e; } }
}
