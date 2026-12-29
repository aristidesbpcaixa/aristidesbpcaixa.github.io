/* =====================================================================
   abpvr — ia/Ia.js
   A porta da IA: quem quer a IA usa só este arquivo, e ele só é baixado quando a pessoa abre Chat, Config ou Fontes. O jogo funciona inteiro sem ele.
   preparar({ contexto, mudou }) uma vez; abrir("chat" | "config" | "fontes"); fechar(); trancar(). Desenha dentro de #telinha-ia; perguntas e avisos, dentro de #telinha.
   Na primeira vez a pessoa cria uma senha: ela cifra as chaves de IA neste aparelho. Para jogar não precisa de senha.
   ===================================================================== */
import { IA, banco, gid, regLer, trocarAba, mostrarAlerta, baixar, nomeVersao } from "abpvr/ia/banco"; import "abpvr/ia/agente";

let pronta = null, novo = false, depois = "chat", desenhada = false;
const el = (tag, id, html = "", classe = "") => { const e = document.createElement(tag); if (id) e.id = id; e.innerHTML = html; e.className = classe; return e; };

/* ---------------- montar (uma vez) ---------------- */
const estilo = () => new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("ia.css" + new URL(import.meta.url).search, import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
async function montar() {
    await estilo(); const cx = gid("telinha-ia"); cx.textContent = "";
    cx.append(el("div", "ia-login", '<form id="ia-f"><h3 id="ia-l-t"></h3><p id="ia-l-info"></p><input class="campo" id="ia-senha" type="password" placeholder="Senha" aria-label="Senha" required><input class="campo" id="ia-senha2" type="password" placeholder="Repita a senha" aria-label="Repita a senha" autocomplete="new-password"><p id="ia-l-erro" role="alert"></p><button id="ia-l-ok" class="ok" type="submit"></button><button id="ia-l-esq" class="link" type="button">Esqueci a senha</button></form>', "ia-pag"), el("div", "ia-config", '<div id="palco"></div>', "ia-pag")); gid("ia-config").hidden = true;
    const t = gid("telinha"), al = el("div", "telinha-alerta"); al.hidden = true; al.setAttribute("role", "status"); t.insertBefore(al, gid("telinha-barra")); const m = el("div", "telinha-modal", '<form><p id="modal-t"></p><input class="campo" id="modal-campo" autocomplete="off"><div class="bt"><button type="button" id="modal-nao">Cancelar</button><button type="submit" class="ok">OK</button></div></form>', "por-cima"); m.hidden = true; t.append(m);
    gid("ia-f").onsubmit = entrar; gid("ia-l-esq").onclick = esqueci; await banco.abrir(); modo(await banco.novo());
}
function modo(n) {
    novo = n; gid("ia-l-t").textContent = n ? "Crie a senha da IA" : "Entrar na IA"; gid("ia-l-info").textContent = n ? "Ela protege as suas chaves de IA neste aparelho. Use pelo menos 8 caracteres e guarde bem: não dá para recuperar." : "Digite a senha que você criou.";
    gid("ia-senha").value = gid("ia-senha2").value = ""; gid("ia-senha").autocomplete = n ? "new-password" : "current-password"; gid("ia-senha2").hidden = !n; gid("ia-l-ok").textContent = n ? "Criar senha e entrar" : "Entrar"; gid("ia-l-esq").hidden = n; gid("ia-l-erro").textContent = "";
}
async function entrar(e) {
    e.preventDefault(); const s = gid("ia-senha").value, erro = gid("ia-l-erro"), b = gid("ia-l-ok"); if (b.disabled) return; if (novo && s !== gid("ia-senha2").value) { erro.textContent = "As senhas não são iguais."; return; }
    b.disabled = true; erro.textContent = "Abrindo…"; try { await (novo ? banco.criar(s) : banco.entrar(s)); modo(false); const h = await regLer(11); await mostrar(h && h.conexoes && h.conexoes.length ? depois : "config"); if (!(h && h.conexoes && h.conexoes.length)) mostrarAlerta("Agora ligue uma IA: em Nova Conexão, escolha o provedor e cole a sua chave."); } catch (x) { erro.textContent = x.message || "Não deu certo."; } b.disabled = false;
}
async function esqueci() { if (!await IA.confirmar("Sem a senha, a única saída é apagar os dados da IA neste aparelho (chaves, Fontes e conversa) e criar outra. O parque e os seus recordes não mudam.\n\nApagar agora?")) return; await banco.apagarTudo(); limpar(); modo(true); }
function limpar() { desenhada = false; gid("palco").textContent = ""; const c = gid("chat-flut-painel"); if (c) c.remove(); }

/* ---------------- telas ---------------- */
async function mostrar(tela) {
    if (!banco.aberto) { depois = tela; trocarAba(""); gid("ia-login").hidden = false; gid("ia-config").hidden = true; if (IA.mudou) IA.mudou("senha"); return; }
    gid("ia-login").hidden = true; gid("ia-config").hidden = tela === "chat"; trocarAba(tela === "chat" ? "chat" : "agente"); if (tela !== "chat") gid("ia-config").scrollTop = 0; IA.agenteIr(tela);
}
/* o agente pede "agente" quando a Config ainda não foi desenhada */
IA.mostrar = () => { if (desenhada) return; desenhada = true; const p = gid("palco"); p.textContent = "Abrindo…"; Promise.resolve().then(() => IA.agente.desenhar(p)).catch(e => { desenhada = false; console.error(e); p.textContent = "Não abriu: " + e.message; }); };
IA.aba = tela => mostrar(tela);

/* ---------------- perguntas ---------------- no lugar de confirm() e prompt(): valem no VR e não tiram o jogo da tela cheia */
let resposta = null;
function perguntar(texto, valor, senha) {
    if (resposta) resposta(null); const m = gid("telinha-modal"), c = gid("modal-campo"), escreve = valor !== undefined; gid("modal-t").textContent = texto; c.hidden = !escreve; c.type = senha ? "password" : "text"; c.value = valor || ""; m.hidden = false; if (escreve && !matchMedia("(pointer:coarse)").matches) c.select();
    return new Promise(ok => { const fim = v => { resposta = null; m.hidden = true; ok(v); }; resposta = fim; m.firstChild.onsubmit = e => { e.preventDefault(); fim(escreve ? c.value : true); }; gid("modal-nao").onclick = () => fim(null); });
}
IA.confirmar = async t => !!await perguntar(t); IA.escrever = (t, v = "") => perguntar(t, v);

/* ---------------- backup num arquivo ---------------- */
IA.salvarArquivo = async () => { try { baixar(nomeVersao("abpvr_ia_backup", "json"), await banco.salvarBackup(false)); mostrarAlerta("Backup salvo."); } catch (e) { mostrarAlerta(e.message, "erro"); } };
IA.abrirArquivo = async f => { try { await banco.abrirBackup(await f.text(), () => perguntar("Senha de quem salvou este backup:", "", true)); } catch (e) { mostrarAlerta(e.message, "erro"); } };

/* ---------------- para fora ---------------- */
export function preparar(o) { IA.contexto = o.contexto; IA.mudou = o.mudou; }
export async function abrir(tela) { if (!pronta) pronta = montar().catch(e => { pronta = null; throw e; }); await pronta; await mostrar(tela); }
export function fechar() { if (resposta) resposta(null); }
export const aberta = () => banco.aberto;
export function trancar() { banco.sair(); limpar(); modo(false); }
