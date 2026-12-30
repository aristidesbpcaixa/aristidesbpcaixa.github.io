/* =====================================================================
   modelagem_3d — Projeto.js
   O personagem aberto visto pela IA: a ficha dele em palavras e o que ela pode fazer nele, por receita (JSON conferido; nada do que ela escreve é executado).
     ficha(imp) -> texto · guiaFora() -> o que ensinar à IA quando há um importado aberto · GUIA_MOVIMENTO vale também no criador
     lerFora(texto) -> receita conferida, ou Error · aplicar(imp, r) faz (cada mudança já entra no Desfazer dele)
     clipeDe(alvo, r, fonte) -> o movimento pedido, para qualquer alvo de Movimento.js
   ===================================================================== */
import { Color } from "three"; import { conferirReceita, guiaRoupa } from "modelagem/receitas"; import { MOLDES_ROUPA } from "modelagem/moldes"; import { PARTES, conferirGesto, fazerGesto } from "modelagem/Gestos"; import { reconhecer, traduzir } from "modelagem/Movimento"; import { MOVIMENTOS, acharMovimento, receitaDe } from "modelagem/movimentos"; import { nomeCor } from "modelagem/cores";
const limpo = (t, n) => String(t ?? "").replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n), num = v => (Math.round(v * 100) / 100).toString().replace(".", ","), hexa = c => { c = String(c || "").trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) c = "#" + [...c.slice(1)].map(x => x + x).join(""); return /^#[0-9a-f]{6}$/.test(c) ? c : ""; };
/* ---------------- a ficha ---------------- */
let tela = null; function corMedia(o) {
    const m = [].concat(o.material)[0], c = m.color ? m.color.clone() : new Color("#fff"), i = m.map && m.map.image, uv = o.geometry.attributes.uv; if (i && uv && (i.width || i.naturalWidth)) try { const L = 128; if (!tela) { tela = document.createElement("canvas"); tela.width = tela.height = L; } const g = tela.getContext("2d", { willReadFrequently: true }); g.clearRect(0, 0, L, L); g.drawImage(i, 0, 0, L, L); const d = g.getImageData(0, 0, L, L).data, s = [0, 0, 0], f = v => v - Math.floor(v); let n = 0; for (let k = 0; k < uv.count; k += Math.max(1, uv.count >> 8)) { const v = f(uv.getY(k)), q = (Math.min(L - 1, Math.floor((m.map.flipY ? 1 - v : v) * L)) * L + Math.min(L - 1, Math.floor(f(uv.getX(k)) * L))) * 4; if (d[q + 3] < 40) continue; for (let j = 0; j < 3; j++) s[j] += d[q + j]; n++; } if (n) c.multiply(new Color().setRGB(...s.map(v => v / n / 255), "srgb")); } catch (e) { /* imagem que o navegador não deixa ler */ } return "#" + c.getHexString();
}
const nomeDe = p => limpo(String(p.o.name || "Parte").replace(/[_.]+/g, " "), 40);
export function esqueletoDe(imp) { const S = new Set(); for (const p of imp.partes) if (p.o.skeleton) p.o.skeleton.bones.forEach(b => S.add(b)); return S.size ? reconhecer([...S]) : new Map(); }
export const temEsqueleto = imp => { if (imp.mod) return imp.mod.temEsqueleto; const m = esqueletoDe(imp); return m.has("Bip01") && m.has("Bip01_L_Thigh") && m.has("Bip01_L_UpperArm"); };
export function ficha(imp) {
    const D = imp.dados, h = imp.altura; return ["Nome: " + imp.titulo + ". Veio de um arquivo " + imp.tipo.toUpperCase() + ". Altura " + num(h) + " m, largura " + Math.round(imp.largo * 100) + "%. " + D.tri + " triângulos.",
        "Esqueleto: " + (temEsqueleto(imp) ? "tem, pronto para movimentos e roupas." : D.ossos ? "tem " + D.ossos + " ossos, mas com nomes que o site não reconhece; dá para criar um novo com a receita esqueleto." : "NÃO tem. Dá para criar com a receita esqueleto."),
        "Movimentos: " + (imp.clips.map(c => c.name).slice(0, 90).join(", ") || "nenhum") + (imp.clip ? ". Tocando: " + imp.clip.name : "") + ".",
        "Partes (" + imp.partes.length + "): " + imp.partes.slice(0, 60).map(p => { let c = ""; try { const x = p.cor || corMedia(p.o); c = x + " " + nomeCor(x); } catch (e) { /* sem cor */ } return "\"" + nomeDe(p) + "\" (" + [p.roupa ? "roupa feita aqui" : "", c, p.o.visible ? "" : "ESCONDIDA"].filter(Boolean).join(", ") + ")"; }).join("; ") + "."].join("\n");
}

/* ---------------- o que a IA recebe ---------------- */
const ex = o => "```jogo\n" + JSON.stringify(o) + "\n```", faixas = o => Object.entries(o).map(([k, [a, b]]) => k + " " + a + " a " + b).join(", ");
/* a aula de movimento. Vão sempre as regras e a lista; as receitas inteiras só as que têm a ver com o pedido, para a pergunta não ficar grande */
const semAcento = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), raizes = t => semAcento(t).split(/[^a-z]+/).filter(w => w.length > 3 && !["ficar", "chao", "reto", "para", "mesmo", "pessoa", "costas"].includes(w)).map(w => w.slice(0, w.length > 5 ? 5 : 4));
function aulas(pergunta) {
    const p = raizes(pergunta), l = Object.keys(MOVIMENTOS).filter(k => raizes(MOVIMENTOS[k].nome + " " + MOVIMENTOS[k].outros).some(r => p.some(q => q.startsWith(r) || r.startsWith(q)))).slice(0, 5); if (l.length < 3 && /mov|anim|danc|gest|pose|faz|faca|cri[ae]/.test(semAcento(pergunta))) for (const k of ["agachar", "soco", "vomitar"]) if (l.length < 3 && !l.includes(k)) l.push(k); return l.length ? l : ["agachar"];
}
export const guiaMovimento = pergunta => ["--- movimento ---\nVocê já sabe estes " + Object.keys(MOVIMENTOS).length + ". Para usar um deles como está: {\"fazer\":\"movimento\",\"qual\":\"vomitar\"}. qual:\n" + Object.entries(MOVIMENTOS).map(([k, m]) => k + ": " + m.outros + ". Como é feito: " + m.dica).join("\n"),
    "Se pedirem outro movimento, ou um destes de outro jeito (mancando, bravo, mais rápido, com a outra mão), CRIE as poses em graus, partindo da receita mais parecida. A pessoa parte em pé, de frente, braços caídos; o que você não disser vale 0. O corpo desce até encostar no chão sozinho e o pé apoiado não escorrega. Partes e limites:\n" + Object.entries(PARTES).filter(([k]) => !k.endsWith("_d")).map(([k, o]) => (k.endsWith("_e") ? k + " e " + k.slice(0, -1) + "d" : k) + ": " + faixas(o)).join("\n"),
    "bracos, pernas e maos (sem _e nem _d) valem para os dois lados. _e = esquerdo dela, _d = direito. corpo = a pessoa inteira inclina, com as pernas (-90 deitada de costas, 90 de bruços); quadril = só do quadril para cima (para dobrar o corpo sem mexer as pernas); tronco = a coluna. frente = inclinar ou levantar para a frente; frente negativo = para trás; giro positivo = virar para a esquerda dela. mao_e e mao_d (ou maos): fechar 0 = aberta, 100 = punho. Braço: frente 90 = esticado para a frente, 180 = para cima; lado 90 = aberto na altura do ombro; torcer 0 = o cotovelo dobra para a frente, 90 = com o braço aberto a mão aponta para cima, negativo = a mão vem para a barriga ou o rosto. Joelho e cotovelo = quanto dobra. Perna em pé com o quadril descendo: joelho um pouco maior que frente. pe negativo = ponta do pé para baixo (sem dizer, fica reto no chão). pulo = metros do chão. em = segundo da pose.",
    "\"fica\":true segura a última pose (sentar, deitar, cair); sem ele o movimento repete e volta à primeira. \"solto\":true só em passos no mesmo lugar (andar, correr, dançar andando). Use de 4 a 10 poses: preparação, ação, volta. Golpe rápido = poses a 0.1 ou 0.2 segundo; parte lenta = 0.5 ou mais. Cabeça compensa o tronco para continuar olhando para a frente.",
    "Receitas que você aprendeu, para copiar o jeito:\n" + aulas(pergunta).map(k => ex(receitaDe(k))).join("\n"),
    "Para tirar um movimento: {\"fazer\":\"tirar_movimento\",\"qual\":\"nome dele na lista\"}."].join("\n");
export const guiaFora = pergunta => ["=== OFICINA: O QUE VOCÊ PODE FAZER NO PERSONAGEM ABERTO ===", "A pessoa abriu um personagem de um arquivo (a ficha está acima). Quando ela pedir uma mudança, faça de verdade: diga em uma ou duas frases o que fez e termine com um bloco ```jogo contendo só um JSON (uma receita) para cada coisa, na ordem em que devem acontecer. O site confere, faz e mostra um botão para voltar. Não explique o JSON nem peça para copiar. Fora desses pedidos, não mande bloco. Só existem as receitas abaixo; se pedirem outra coisa (mudar o rosto, criar arma, trocar cabelo), diga que a IA ainda não faz isso num arquivo importado e, se servir, ensine a usar a aba Modelar.", "Cores sempre em #rrggbb.",
    "--- esqueleto ---\n" + ex({ fazer: "esqueleto" }) + "\nCria os ossos e prende o corpo neles, para poder se mexer. Só para gente em pé, de braços abertos ou caídos. Roupa e movimento já criam o esqueleto sozinhos se faltar. \"refazer\":true troca o que existe (os movimentos antigos saem).",
    guiaMovimento(pergunta), "--- roupa ---\nO pano sai do corpo dele, no tamanho dele, e já se mexe junto. Vira uma parte nova. Camiseta, calça e short ficam mais justos que no criador. Peça do mesmo lugar troca a anterior.\n" + guiaRoupa(),
    "--- ajustar ---\nMuda o tamanho e as partes; mande só o que muda. altura em metros, largura em % (100 = normal). Em partes, use o nome exato da ficha. cor \"\" volta à original; mostrar false esconde (não vai no arquivo).\n" + ex({ fazer: "ajustar", altura: 1.8, largura: 105, partes: [{ parte: "nome da ficha", cor: "#3d74a8", mostrar: true }] }),
    "--- tirar roupa feita aqui ---\n{\"fazer\":\"tirar_roupa\",\"lugar\":\"cima\"} (cima, baixo, corpo ou pes)."].join("\n\n");

/* ---------------- conferir ---------------- */
const CONFERE = {
    esqueleto: o => ({ fazer: "esqueleto", nome: "Esqueleto", refazer: o.refazer === true }),
    movimento(o) { const nome = limpo(o.nome, 30).replace(/[.:/[\]]/g, "") || "Movimento"; if (Array.isArray(o.poses) && o.poses.length) return { fazer: "movimento", nome, gesto: conferirGesto(o) }; const k = acharMovimento(o.qual) || acharMovimento(o.nome); if (!k) throw new Error("Ainda não sei o movimento " + limpo(o.qual || o.nome, 40) + ". Peça para eu criar as poses dele."); return { fazer: "movimento", nome: MOVIMENTOS[k].nome, qual: k, gesto: conferirGesto(MOVIMENTOS[k]) }; },
    tirar_movimento: o => ({ fazer: "tirar_movimento", nome: "Tirar movimento", qual: limpo(o.qual || o.nome, 80) }),
    tirar_roupa(o) { const lugar = limpo(o.lugar, 20); if (!["cima", "baixo", "corpo", "pes"].includes(lugar)) throw new Error("Não entendi qual roupa tirar."); return { fazer: "tirar_roupa", nome: "Tirar roupa", lugar }; },
    ajustar(o) { const n = (v, a, b) => { v = parseFloat(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null; }, r = { fazer: "ajustar", nome: limpo(o.nome, 24) || "Ajuste", altura: n(o.altura, .3, 3.5), largura: n(o.largura, 60, 160), partes: [] }; for (const p of Array.isArray(o.partes) ? o.partes.slice(0, 60) : []) if (p && p.parte) r.partes.push({ parte: limpo(p.parte, 60), cor: p.cor === "" ? "" : hexa(p.cor) || null, mostrar: typeof p.mostrar === "boolean" ? p.mostrar : null }); if (r.altura === null && r.largura === null && !r.partes.length) throw new Error("O ajuste veio vazio."); return r; }
};
export const comum = o => o && Object.hasOwn(CONFERE, o.fazer) ? CONFERE[o.fazer](o) : null;
export function conferirFora(o) { if (o && o.fazer === "personagem") throw new Error("Esta receita é do personagem do criador, e agora está aberto um arquivo importado. Toque em Fechar para voltar ao seu."); return comum(o) || conferirReceita(o); }
export const NOME_TIPO = { personagem: "Personagem", esqueleto: "Ossos para se mexer", movimento: "Movimento", tirar_movimento: "Movimento", tirar_roupa: "Roupa", ajustar: "Tamanho e partes" };

/* ---------------- fazer ---------------- */
export const clipeDe = (alvo, r) => fazerGesto(alvo, r.nome, r.gesto);
const igual = (a, b) => a.toLowerCase().replace(/[^a-z0-9à-ú]/g, "") === b.toLowerCase().replace(/[^a-z0-9à-ú]/g, "");
export async function aplicar(imp, r) {
    if (r.fazer === "ajustar") {
        if (r.altura !== null || r.largura !== null) { const a = imp.alto, l = imp.largo; imp.hist.por(() => { imp.alto = a; imp.largo = l; imp.medir(); }); if (r.altura !== null) imp.alto = Math.max(.3, Math.min(2.5, r.altura / imp.t)); if (r.largura !== null) imp.largo = r.largura / 100; imp.medir(); }
        const faltou = []; for (const x of r.partes) { const l = imp.partes.filter(p => igual(nomeDe(p), x.parte) || igual(p.o.name || "", x.parte)); if (!l.length) { faltou.push(x.parte); continue; } for (const p of l) { if (x.cor !== null) imp.pintar(p, x.cor); if (x.mostrar !== null && p.o.visible !== x.mostrar) { const v = p.o.visible; p.o.visible = x.mostrar; imp.hist.por(() => { p.o.visible = v; }); } } } if (faltou.length) throw new Error("Não achei a parte " + faltou.join(", ") + "."); return;
    }
    if (r.fazer === "tirar_movimento") { const c = imp.clips.find(c => igual(c.name, r.qual) || igual(traduzir(c.name), r.qual)); if (!c) throw new Error("Ele não tem o movimento " + r.qual + "."); imp.tirarClip(c); return; }
    const m = imp.modelavel(); if (r.fazer === "tirar_roupa") { const l = m.roupas.filter(t => t.lugar === r.lugar); if (!l.length) throw new Error("Ele não está com roupa feita aqui nesse lugar."); for (const t of l) m.tirar(t); return; }
    if (r.fazer === "esqueleto") { if (m.temEsqueleto && !r.refazer) throw new Error("Este personagem já tem esqueleto. Se ele estiver torto, peça para refazer."); m.esqueletar(); return imp.voltarATocar(); }
    if (!m.temEsqueleto) { imp.parar(); m.esqueletar(); } if (r.fazer === "movimento") { imp.parar(); const c = clipeDe(m.alvo, r); imp.por(c); return; }
    imp.parar(); m.descansar(); try { m.vestir(r, r.nome); } finally { imp.voltarATocar(); }
}
export const descreve = r => r.fazer === "roupa" ? MOLDES_ROUPA[r.base][0] + " · " + nomeCor(r.cor) : r.fazer === "movimento" ? (r.qual ? "Movimento padrão, " : "Movimento criado, ") + num(r.gesto.segundos) + " s" : NOME_TIPO[r.fazer];
