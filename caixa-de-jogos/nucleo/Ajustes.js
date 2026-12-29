/* =====================================================================
   caixa de jogos — nucleo/Ajustes.js
   Os ajustes da pessoa e os atalhos das mãos. Muda-se tudo na bancada, dentro de casa; fica guardado neste aparelho.
   REGRA DO DONO: andar é sempre com a mão fechada e o polegar na lateral do indicador (Gestos.js). Aqui só se escolhe a mão, o ângulo e o tamanho do passo.
   Atalhos: palma para o rosto e pinça com o médio ou o anelar. Com o indicador é sempre o menu.
   ===================================================================== */
import { aoTocar } from "cj/Jogo";
const GUARDA = "caixadejogos_ajustes", PADRAO = { andar: "duas", giro: 45, passo: .5, menu: "esq", medio: "mapa", anelar: "mic", bordas: true, volume: 1, sens: 1 };
const ACOES = { mapa: ["Mapa", J => J.mapa()], casa: ["Ir para casa", J => J.viagem.ir("casa")], mic: ["Microfone", J => J.amigos.rede ? J.voz() : J.aviso("O microfone funciona numa sala com amigos.")], amigos: ["Amigos", J => J.amigos.painel()], sair: ["Sair do jogo", J => J.voltar()], nada: ["Nada", () => { }] };
const LISTA = [["Andar", "maos"], ["andar", "Mão que anda", [["duas", "As duas"], ["esq", "Esquerda"], ["dir", "Direita"]]], ["giro", "Cada virada", [[30, "30°"], [45, "45°"], [90, "90°"]]], ["passo", "Tamanho do passo", [[.3, "Curto"], [.5, "Normal"], [.8, "Longo"]]], ["bordas", "Escurecer as bordas ao andar", [[true, "Sim"], [false, "Não"]]],
    ["Atalhos: palma da mão para o rosto", "maos"], ["menu", "Mão dos atalhos", [["esq", "Esquerda"], ["dir", "Direita"]]], ["medio", "Pinça com o dedo médio", Object.entries(ACOES).map(([k, a]) => [k, a[0]])], ["anelar", "Pinça com o dedo anelar", Object.entries(ACOES).map(([k, a]) => [k, a[0]])],
    ["Jogo", ""], ["volume", "Volume", [[0, "Mudo"], [.4, "Baixo"], [.7, "Médio"], [1, "Alto"]]], ["sens", "Velocidade da vista (celular e PC)", [[.6, "Lenta"], [1, "Normal"], [1.6, "Rápida"]]]];
export class Ajustes {
    constructor(jogo) { this.jogo = jogo; this.v = { ...PADRAO }; try { const d = JSON.parse(localStorage.getItem(GUARDA)) || {}; for (const [k, , o] of LISTA) if (o && o.some(x => x[0] === d[k])) this.v[k] = d[k]; } catch (e) { } }
    get giro() { return this.v.giro * Math.PI / 180; }
    get ladoMenu() { return this.v.menu === "dir" ? "right" : "left"; }
    aplicar() { const J = this.jogo; J.controles.sens = this.v.sens; J.som.volume = this.v.volume; if (J.som.geral) J.som.geral.gain.value = this.v.volume; }
    mudar(k, x) { this.v[k] = x; try { localStorage.setItem(GUARDA, JSON.stringify(this.v)); } catch (e) { } this.aplicar(); }
    /* um atalho foi feito com a mão */
    atalho(dedo) { const a = ACOES[this.v[dedo]]; this.feito((dedo === "medio" ? "Dedo médio" : "Dedo anelar") + ": " + a[0]); if (this.jogo.partida && !["mic", "sair", "nada", "mapa"].includes(this.v[dedo])) return; if (this.v[dedo] !== "nada") { if (["mapa", "amigos"].includes(this.v[dedo])) this.jogo.tela.chamar(); a[1](this.jogo); } }
    /* o quadro da bancada mostra o último gesto reconhecido, para a pessoa treinar */
    feito(t) { this.ultimo = t; this.vez = (this.vez || 0) + 1; }
    abrir() { this.jogo.painel({ nome: "Bancada das mãos", faz: c => { this.cx = document.createElement("div"); c.append(this.cx); this.desenhar(); } }); }
    desenhar() {
        const cx = this.cx, el = (t, c, x, pai = cx) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; pai.append(e); return e; }, rolo = document.querySelector("#painel section"), onde = rolo ? rolo.scrollTop : 0; cx.textContent = ""; el("p", "nota", "No Quest, o quadro da parede mostra cada gesto que o jogo reconheceu.");
        for (const [k, nome, op] of LISTA) { if (!op) { el("h3", "", k); continue; } el("p", "nota", nome); const d = el("div", "amostras"); for (const [x, t] of op) { const b = el("button", "ficha", t, d); b.type = "button"; b.setAttribute("aria-label", nome + ": " + t); b.setAttribute("aria-pressed", this.v[k] === x); aoTocar(b, () => { this.mudar(k, x); this.desenhar(); }); } }
        const p = el("button", "opcao", "Voltar tudo ao padrão"); p.type = "button"; aoTocar(p, () => { for (const k in PADRAO) this.mudar(k, PADRAO[k]); this.desenhar(); this.jogo.aviso("Ajustes de volta ao padrão."); }); if (rolo) rolo.scrollTop = onde;
    }
}
