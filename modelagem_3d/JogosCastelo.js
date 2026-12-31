/* =====================================================================
   modelagem_3d — JogosCastelo.js
   O melhor dos dois mundos: os jogos são os do abpvr (modelos, amigos e VR mais novos), no lugar que tinham na Sala de Magia e com o que só ela tinha.
     PLANTA = [id, x, z, giro, dados]: onde cada jogo começa. Os que a Sala não tinha (tiro ao alvo, batalha, invasão, roda-gigante) ficam na área de fora
     melhorar(catalogo) troca as classes que ganharam algo: corrida (na pista em volta do castelo), xadrez e dama (voltar jogada e dica), baú (só mostra o que está guardado)
     arrumarSalvo() monta o parque guardado deste aparelho no castelo, uma vez só: níveis, recordes e NPCs de antes continuam
   ===================================================================== */
import { CircleGeometry, Mesh, MeshPhysicalMaterial, Vector3 } from "three"; import { Corrida, cenoura } from "abpvr/corrida/Corrida"; import { Bau } from "abpvr/bau/Bau"; import { Quadro } from "abpvr/Modelar"; import { prepararCavalo } from "abpvr/cavalo/corpo"; import { CENOURAS, LAMA, ponto, S0 } from "modelagem/Pista";
const { PI, sin, max } = Math, L = PI / 2, CHAVE = "modelagem_jogo_parque", VERSAO = 1;
export const PLANTA = [
    /* no salão, nos lugares da Sala de Magia */ ["boliche", -8.36, .62, 0], ["cinema", -3.35, -5.45, 0], ["basquete", 6.25, -7.7, -L], ["sinuca", 3.85, -2.1, 0], ["xadrez", 1.5, 1.75, 0], ["dama", 5.3, 1.75, 0], ["ritmo", 3.2, 5.02, PI],
    /* as armas junto da forja; as roupas entre o baú e o espelho */ ["arma_pistola", -9.38, 4.45, L], ["arma_revolver", -9.38, 5.6, L], ["arma_fuzil", -9.38, 6.75, L], ["arma_escopeta", -9.38, 7.9, L], ["arma_metralhadora", -5.6, 4.7, 0],
    /* lá fora */ ["corrida", 0, 0, 0], ["cavalo", 43.4, -5.4, -L, { cor: "baio" }], ["cavalo", 43.4, -1, -L, { cor: "tordilho" }], ["cavalo", 43.4, 3.4, -L, { cor: "alazao" }], ["duelo", 0, 25.7, 0],
    /* o que a Sala não tinha */ ["estande", -25.2, 8, 0], ["roda", 22.6, 22.6, -PI * .75], ["batalha", 44, 44, 0], ["invasao", -38.2, 41.4, PI * .75]
];
const ROUPAS_EM = [[9.42, 4.45, -L], [9.42, 5.75, -L], [9.42, 7.0, -L], [-4.2, 4.85, 0], [-2.8, 4.85, 0], [-1.4, 4.85, 0], [6.1, 7.4, L]];
/* a lista inteira, com as roupas que existirem */
export function plantaDe(catalogo) { let r = 0; return [...PLANTA.filter(p => catalogo.some(C => C.id === p[0])), ...catalogo.filter(C => C.id.startsWith("roupa_")).slice(0, ROUPAS_EM.length).map(C => [C.id, ...ROUPAS_EM[r++]])]; }

class CorridaCastelo extends Corrida {
    static descricao = "Duas voltas na pista do castelo. Contra dois cavaleiros ou contra os amigos.";
    async montar() {
        this.quadro = new Quadro(3.4, .5, { px: 1280 }); this.quadro.position.set(35.75, 4.29, -5.53); this.raiz.add(this.quadro); const q = new Mesh(this.quadro.geometry, this.quadro.material); q.position.set(35.75, 4.29, -5.87); q.rotation.y = PI; this.raiz.add(q); const barro = new MeshPhysicalMaterial({ color: 0x2c1a0e, roughness: .55, clearcoat: .15, clearcoatRoughness: .4, envMapIntensity: .4 });
        for (const [d, l] of LAMA) { const [x, z] = ponto(S0 + d, l), o = new Mesh(new CircleGeometry(1, 26).rotateX(-L), barro), p = o.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = i * .85, k = 1 + .16 * sin(a * 2) + .1 * sin(a * 3 + d); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * .75); } o.position.set(x, .032, z); o.rotation.y = d; o.receiveShadow = true; this.raiz.add(o); }
        this.cen = CENOURAS.map(([d, l]) => { const o = cenoura(), [x, z] = ponto(S0 + d, l); o.position.set(x, .95, z); o.scale.setScalar(1.5); this.raiz.add(o); return o; }); await prepararCavalo(this.jogo); this.pintar();
    }
    static chegada = 30.9;
}
/* voltar jogada e dica, que as mesas da Sala tinham. Só contra ela: com um amigo do outro lado, não */
const mesa = Classe => class extends Classe {
    static descricao = Classe.descricao + " Com dica e voltar jogada.";
    fazer(l, deFora) { if (this.dentro && !deFora && this.e.v === this.cor && this.comanda) { (this.antes = this.antes || []).push(this.guardar()); if (this.antes.length > 80) this.antes.shift(); } super.fazer(l, deFora); }
    zerar() { this.antes = []; super.zerar(); }
    voltar() { const d = (this.antes || []).pop(); if (!d) return this.jogo.aviso("Não há jogada para voltar."); this.vez++; this.pensando = false; this.pronta = null; this.pre = []; this.seg = null; this.acabarVoos(); const n = this.nivel; this.ler(d); this.nivel = n; this.ultimo = null; this.marcar(); this.escrever(); this.jogo.salvar(); this.jogo.som.clique(); }
    async dica() { if (!this.minha || this.pedindo) return; this.pedindo = true; this.jogo.aviso("Pensando numa boa jogada…"); const id = this.vez, n = this.nivel, h = this.hist.length; this.nivel = "medio"; const p = this.pensar(); this.nivel = n; const r = await p; this.pedindo = false; if (id !== this.vez || !this.minha || h !== this.hist.length || !r) return; const l = this.lances(true).find(l => this.mesmo(l.l, r.lance)); if (!l) return; const nome = s => "abcdefgh"[s & 7] + ((s >> 3) + 1), a = l.cam[0], b = l.cam[l.cam.length - 1]; this.ultimo = [a, b]; this.marcar(); this.jogo.aviso("Dica: de " + nome(a) + " para " + nome(b) + "."); }
    opcoes() { return [...(this.dentro && this.comanda ? [{ texto: "Dica", faz: () => this.dica() }, { texto: "Voltar jogada", faz: () => this.voltar() }] : []), ...super.opcoes()]; }
};
/* o baú guarda só o que saiu do mapa. Com tudo no lugar, está vazio */
export class BauCastelo extends Bau {
    guardado(C) { const J = this.jogo, n = J.quantos(C); return C.npc || C.criado ? n < C.limite : n < max(1, plantaDe(J.catalogo).filter(p => p[0] === C.id).length); }
    encher(id) { const J = this.jogo, c = J.catalogo; /* antes de o mapa abrir, nada foi guardado ainda */ if (!J.casa || J.montando) { J.catalogo = []; try { super.encher(); } finally { J.catalogo = c; } this.conta = "?"; return; } J.catalogo = c.filter(C => this.guardado(C)); try { super.encher(id); } finally { J.catalogo = c; } this.conta = this.marca(); }
    marca() { const J = this.jogo; return J.catalogo.map(C => this.guardado(C) ? C.id : "").join(); }
    confere() { if (!this.jogo.montando && this.marca() !== this.conta) this.encher(); }
    abrir(lista = true) { this.confere(); super.abrir(lista); if (!lista || this.minis.length) return; const c = document.getElementById("j-painel-corpo"); if (!c) return; const p = document.createElement("p"); p.textContent = "O baú está vazio: tudo já está no castelo. Para guardar um jogo, chegue perto dele e escolha Guardar no baú."; c.append(p); }
    animar(dt, t) { if ((this.tc = (this.tc || 0) + dt) > 1) { this.tc = 0; this.confere(); } super.animar(dt, t); }
}
export function melhorar(cat) { const t = (id, f) => { const i = cat.findIndex(C => C.id === id); if (i >= 0) cat[i] = f(cat[i]); }; t("corrida", () => CorridaCastelo); t("xadrez", mesa); t("dama", mesa); return cat; }

export function arrumarSalvo(cat) {
    let d = null; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { } if (d && d.castelo >= VERSAO) return; const velhos = d && Array.isArray(d.blocos) ? d.blocos : [], usados = new Map(), dados = id => { const n = usados.get(id) || 0; usados.set(id, n + 1); const o = velhos.filter(b => b && b.id === id)[n]; return o ? o.dados : n ? null : d && d.guardados && d.guardados[id] || null; }, lista = plantaDe(cat);
    const novo = lista.map(([id, x, z, giro, padrao]) => ({ id, x, z, giro, dados: { ...dados(id), ...padrao } })), nomes = new Set(lista.map(p => p[0])); /* NPCs e criações que a pessoa pôs no campo ficam no pátio, na frente do castelo */ velhos.filter(b => b && typeof b.id === "string" && !nomes.has(b.id)).slice(0, 12).forEach((b, i) => novo.push({ ...b, x: 22 + i % 4 * 2, z: 5 + Math.floor(i / 4) * 2.2, giro: PI }));
    try { localStorage.setItem(CHAVE, JSON.stringify({ v: 3, castelo: VERSAO, guardados: d && d.guardados || {}, vistos: d && d.vistos || [], blocos: novo })); } catch (e) { }
    return novo;
}
