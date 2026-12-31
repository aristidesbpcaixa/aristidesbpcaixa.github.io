/* =====================================================================
   modelagem_3d — ia/Ia.js
   A porta da IA: quem quer a IA usa só este arquivo, e ele só é baixado quando a pessoa abre a aba IA do criador. O criador funciona inteiro sem ele.
     preparar({ contexto, guia, criou, cartao }) uma vez (guia = o que ela pode criar; retrato() = foto do personagem aberto; lerModelo(arquivo) e abrirModelo(blob, nome) = personagem 3D das Fontes; criou(receita) = chegou uma; cartao(receita, lugar) = desenhar na conversa) · abrir(lugar, "config" | "chat" | "fontes") mostra dentro de lugar · guardar() tira da vista sem perder nada (a resposta que está chegando continua) · trancar()
   Tudo mora em #ia-raiz: as três telas, a entrada com senha, os avisos e as perguntas. Fora da vista, #ia-raiz espera escondido no fim da página.
   Na primeira vez a pessoa cria uma senha: ela cifra as chaves de IA neste aparelho. Para modelar não precisa de senha.
   ===================================================================== */
import { IA, banco, gid, regLer, trocarAba, mostrarAlerta, baixar, nomeVersao } from "modelagem/ia/banco"; import "modelagem/ia/agente"; import { MIC } from "modelagem/ia/microfone"; import { temLa, trazer } from "modelagem/ia/trazer";
const TELAS = { chat: "Chat", config: "Configurações", fontes: "Fontes" }, ABERTOS = ["ia-card-conexao", "ia-card-nova-conn", "ia-card-fontes"];
let raiz = null, casa = null, pronta = null, novo = false, tela = "chat", desenhada = false;
const el = (tag, id, html = "", classe = "") => { const e = document.createElement(tag); if (id) e.id = id; e.innerHTML = html; e.className = classe; return e; };

/* ---------------- montar (uma vez) ---------------- */
const estilo = () => new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("ia.css" + new URL(import.meta.url).search, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
async function montar() {
    const telas = el("div", "ia-telas"), nav = el("div", "ia-nav"), al = el("div", "ia-alerta"), m = el("div", "ia-modal", '<form><p id="modal-t"></p><input class="campo" id="modal-campo" autocomplete="off"><div class="bt"><button type="button" id="modal-nao">Cancelar</button><button type="submit" class="ok">OK</button></div></form>', "por-cima"); al.hidden = m.hidden = true; al.setAttribute("role", "status");
    for (const k in TELAS) { const b = el("button", "bar-" + k); b.type = "button"; b.textContent = TELAS[k]; b.onclick = () => mostrar(k); nav.append(b); }
    telas.append(el("div", "ia-login", '<form id="ia-f"><h3 id="ia-l-t"></h3><p id="ia-l-info"></p><input class="campo" id="ia-senha" type="password" placeholder="Senha" aria-label="Senha" required><input class="campo" id="ia-senha2" type="password" placeholder="Repita a senha" aria-label="Repita a senha" autocomplete="new-password"><p id="ia-l-erro" role="alert"></p><button id="ia-l-ok" class="ok" type="submit"></button><button id="ia-l-traz" type="button" hidden>Trazer a IA do abpvr</button><button id="ia-l-esq" class="link" type="button">Esqueci a senha</button></form>', "ia-pag"), el("div", "ia-config", '<div id="palco"></div><div id="ia-fim"><button id="ia-trancar" type="button">Trancar a IA com a senha</button></div>', "ia-pag")); telas.firstChild.hidden = telas.lastChild.hidden = nav.hidden = true; raiz.append(nav, telas, al, m);
    await estilo(); gid("ia-f").onsubmit = entrar; gid("ia-l-esq").onclick = esqueci; gid("ia-trancar").onclick = trancar; gid("ia-l-traz").onclick = traz; await banco.abrir(); modo(await banco.novo());
}
function modo(n) {
    novo = n; gid("ia-l-t").textContent = n ? "Crie a senha da IA" : "Entrar na IA"; gid("ia-l-info").textContent = n ? "Ela protege as suas chaves de IA neste aparelho. Use pelo menos 8 caracteres e guarde bem: não dá para recuperar." : "Digite a senha que você criou.";
    gid("ia-senha").value = gid("ia-senha2").value = ""; gid("ia-senha").autocomplete = n ? "new-password" : "current-password"; gid("ia-senha2").hidden = !n; gid("ia-l-ok").textContent = n ? "Criar senha e entrar" : "Entrar"; gid("ia-l-esq").hidden = n; gid("ia-l-erro").textContent = "";
    const b = gid("ia-l-traz"); b.hidden = true; if (n) temLa().then(s => { if (novo && s) { b.hidden = false; gid("ia-l-info").textContent = "Achei a IA que você já configurou no abpvr, neste aparelho. Dá para trazer tudo de lá (conexões, Fontes e conversa) e entrar com a mesma senha. Ou crie uma senha nova e comece do zero."; } }).catch(() => { });
}
async function traz() { const b = gid("ia-l-traz"), erro = gid("ia-l-erro"); b.disabled = true; erro.textContent = "Trazendo…"; try { await trazer(); modo(false); gid("ia-l-info").textContent = "Pronto. Digite a senha que você usa na IA do abpvr."; } catch (e) { console.warn("trazer:", e); erro.textContent = "Não deu para trazer: " + (e.message || e); } b.disabled = false; }
async function entrar(e) {
    e.preventDefault(); const s = gid("ia-senha").value, erro = gid("ia-l-erro"), b = gid("ia-l-ok"); if (b.disabled) return; if (novo && s !== gid("ia-senha2").value) { erro.textContent = "As senhas não são iguais."; return; }
    b.disabled = true; erro.textContent = "Abrindo…"; try { await (novo ? banco.criar(s) : banco.entrar(s)); modo(false); const h = await regLer(11), tem = h && h.conexoes && h.conexoes.length; await mostrar(tem ? "chat" : "config"); if (!tem) mostrarAlerta("Agora ligue uma IA: escolha o provedor, toque em Gerar chave e cole a chave aqui."); } catch (x) { erro.textContent = x.message || "Não deu certo."; } b.disabled = false;
}
async function esqueci() { if (!await IA.confirmar("Sem a senha, a única saída é apagar os dados da IA neste aparelho (chaves, Fontes e conversa) e criar outra. O seu personagem não muda.\n\nApagar agora?")) return; await banco.apagarTudo(); limpar(); modo(true); }
function limpar() { desenhada = false; gid("palco").textContent = ""; const c = gid("chat-flut-painel"); if (c) c.remove(); }

/* ---------------- telas ---------------- */
async function mostrar(t) {
    tela = t; const fora = !banco.aberto; gid("ia-nav").hidden = fora; gid("ia-login").hidden = !fora; gid("ia-config").hidden = fora || t === "chat"; if (fora) { trocarAba(""); return; }
    trocarAba(t === "chat" ? "chat" : "agente"); if (t !== "chat") gid("ia-config").scrollTop = 0; gid("ia-fim").hidden = t !== "config"; IA.agenteIr(t);
}
/* cartões que abrem e fecham: a página fica curta, e tudo continua lá */
function dobrar() {
    const p = gid("palco"), a = gid("ia-card-conexao"), b = gid("ia-card-nova-conn"); if (a && b) a.after(b); const abre = (c, sim) => { c.classList.toggle("fechada", !sim); c.firstElementChild.setAttribute("aria-expanded", sim); };
    for (const c of p.querySelectorAll(".bg-white.rounded.shadow")) { const h = c.firstElementChild; if (!h || h.tagName !== "H3") continue; h.textContent = h.textContent.replace(/^[^\p{L}]+/u, ""); c.classList.add("ia-dobra"); h.tabIndex = 0; h.setAttribute("role", "button"); abre(c, ABERTOS.includes(c.id)); h.onclick = () => abre(c, c.classList.contains("fechada")); h.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); h.onclick(); } }; }
    /* editar uma conexão leva ao formulário dela: ele precisa estar aberto */
    p.addEventListener("click", e => { if (e.target.closest("[data-ed-conn]")) abre(b, true); }, true);
}
/* o agente pede "agente" quando a Config ainda não foi desenhada */
IA.mostrar = () => { if (desenhada) return; desenhada = true; const p = gid("palco"); p.textContent = "Abrindo…"; Promise.resolve().then(() => IA.agente.desenhar(p)).then(dobrar).catch(e => { desenhada = false; console.error(e); p.textContent = "Não abriu: " + e.message; }); };
IA.aba = t => mostrar(t);

/* ---------------- perguntas ---------------- no lugar de confirm() e prompt(): valem no VR e não tiram a página da tela cheia */
let resposta = null;
function perguntar(texto, valor, senha) {
    if (resposta) resposta(null); const m = gid("ia-modal"), c = gid("modal-campo"), escreve = valor !== undefined; gid("modal-t").textContent = texto; c.hidden = !escreve; c.type = senha ? "password" : "text"; c.value = valor || ""; m.hidden = false; if (escreve && !matchMedia("(pointer:coarse)").matches) c.select();
    return new Promise(ok => { const fim = v => { resposta = null; m.hidden = true; ok(v); }; resposta = fim; m.firstChild.onsubmit = e => { e.preventDefault(); fim(escreve ? c.value : true); }; gid("modal-nao").onclick = () => fim(null); });
}
IA.confirmar = async t => !!await perguntar(t); IA.escrever = (t, v = "") => perguntar(t, v);

/* ---------------- backup num arquivo ---------------- */
IA.salvarArquivo = async () => { try { baixar(nomeVersao("modelagem_ia_backup", "json"), await banco.salvarBackup(false)); mostrarAlerta("Backup salvo."); } catch (e) { mostrarAlerta(e.message, "erro"); } };
IA.abrirArquivo = async f => { try { await banco.abrirBackup(await f.text(), () => perguntar("Senha de quem salvou este backup:", "", true)); } catch (e) { mostrarAlerta(e.message, "erro"); } };

/* ---------------- para fora ---------------- */
export function preparar(o) { IA.contexto = o.contexto; const { contexto, ...resto } = o; IA.oficina = resto.cartao ? resto : null; }
/* o personagem vivo responde no lugar da ajudante. null = volta ao normal */
export const vida = v => { IA.vida = v; };
/* a conversa pronta para usar sem aparecer */
export async function oculta() { if (raiz && raiz.isConnected && !raiz.closest("[hidden]")) return; if (!casa) { casa = el("div"); casa.hidden = true; document.body.append(casa); } await abrir(casa, "chat"); }
/* liga o microfone (ou, se já está ouvindo, termina e envia); a resposta sai em voz alta. Devolve o que falta: "senha", "conexao" ou "" */
export async function falar() { if (!banco.aberto) return "senha"; const h = await regLer(11); if (!h || !(h.conexoes || []).length) return "conexao"; if (tela !== "chat") await mostrar("chat"); IA.falaUma = true; gid("ia-chat-mic").click(); return ""; }
/* guarda um personagem 3D nas Fontes (precisa estar com a senha posta) */
/* textos das Fontes e uma pergunta só (Cerebro.js) */
export const textos = () => IA.agente.textos(), guardarTexto = (t, c) => IA.agente.guardarTexto(t, c), umaPergunta = (s, t) => IA.agente.perguntar(s, t);
export const guardarModelo = (nome, ficha, foto, blob) => IA.agente.guardarModelo(nome, ficha, foto, blob);
export async function abrir(lugar, t) {
    if (!raiz) raiz = el("div", "ia-raiz"); if (!casa) { casa = el("div"); casa.hidden = true; document.body.append(casa); } lugar.append(raiz); if (!pronta) { raiz.textContent = ""; pronta = montar().catch(e => { pronta = null; throw e; }); } await pronta; await mostrar(t || "chat");
}
export function guardar() { if (!raiz) return; if (resposta) resposta(null); MIC.parar(false); casa.append(raiz); }
export const aberta = () => banco.aberto;
export function trancar() { banco.sair(); limpar(); modo(false); mostrar(tela); }
