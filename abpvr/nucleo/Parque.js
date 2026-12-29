/* =====================================================================
   abpvr — nucleo/Parque.js
   Monta um parque a partir do arquivo dele em parques/ (só lugares) e das construções em construcoes/ (só aparência). O motor não conhece nenhum dos dois pelo nome.
   Uma construção é uma função: export default (p, lista) => { … }. Ela recebe em p:
     m (Modelo, onde soma as peças) · mad, ferro, pe, our, verm, creme, folha, terra, luz (materiais do parque) · raiz (para o que não é peça parada) · Modelo, somar(modelo, x, z)
     bate(x0, x1, z0, z1) e obs(x, z, raio) = onde não se anda
   Construção com defeito fica de fora, e o resto do parque aparece.
   ===================================================================== */
import { MeshStandardMaterial } from "three"; import { Bloco } from "abpvr/Bloco"; import { Modelo, madeira, metal, liso, laca, concreto } from "abpvr/Modelar"; import { fazer as placa } from "abpvr/construcoes/placa";
/* o que aparece ao abrir. Os outros parques continuam na pasta, desligados: abrem com ?parque=<id>, ou pondo o nome aqui */
const LISTA = ["campo"];
let mats = null; const materiais = () => mats || (mats = { mad: madeira("#5e3820", "#1e0e06", { verniz: .4 }), ferro: liso(0x1f2a28, .5, { metalness: .5 }), pe: concreto("#8c8478"), our: metal(0xb58b45, .34), verm: laca(0x9a2f26, { roughness: .42 }), creme: liso(0xe6dcc4, .6), folha: liso(0x3d5426, .95), terra: liso(0x3a2a1c, 1), luz: new MeshStandardMaterial({ color: 0xffe6bc, emissive: 0xffc27a, emissiveIntensity: .25, roughness: .4 }) });
/* so = id de um parque, para testar só ele (a praça vem junto) */
export async function carregarParques(so) { const l = await Promise.all((so ? [...new Set([so, "praca"])] : LISTA).map(n => import("abpvr/parques/" + n).then(m => m.default).catch(e => { console.error("parque " + n + ":", e); return null; }))); return l.filter(Boolean); }
/* onde cada jogo começa: { id: [x, z, giro] } */
export const planta = l => Object.assign({}, ...l.map(p => p.jogos));

export const blocoDoParque = P => class extends Bloco {
    static id = "parque_" + P.id; static nome = P.nome; static fixo = true; static parque = true; static limite = 1; static area = { x0: -.01, x1: .01, z0: 90, z1: 90.02 };
    async montar() {
        const C = this.jogo.cenario; C.caminhos = [...C.caminhos, ...P.ruas]; const total = new Modelo(), M = materiais(); this.luz = M.luz;
        for (const [nome, lista] of P.construcoes) try {
            const f = (await import("abpvr/construcoes/" + nome)).default, m = new Modelo(), bate = [], soltos = []; f({ ...M, m, Modelo, jogo: this.jogo, raiz: { add: (...o) => soltos.push(...o) }, bate: (...r) => bate.push(r), obs: (x, z, r = .2) => bate.push([x - r, x + r, z - r, z + r]), somar: (n, x, z) => { for (const [k, g] of n.l) { for (const q of g) q.translate(x, 0, z); m.l.set(k, [...(m.l.get(k) || []), ...g]); } } }, lista);
            /* só entra no parque depois de pronta inteira */ for (const [k, g] of m.l) total.l.set(k, [...(total.l.get(k) || []), ...g]); this.obstaculos.push(...bate); if (soltos.length) this.raiz.add(...soltos);
        } catch (e) { console.error("construção " + nome + ":", e); this.jogo.emObras(nome); }
        total.pronto(this.raiz); for (const o of this.raiz.children) { o.matrixAutoUpdate = false; o.updateMatrix(); if (o.isInstancedMesh) o.computeBoundingSphere(); }
    }
    animar() { this.luz.emissiveIntensity = .25 + this.jogo.cenario.k * 1.15; }
};

/* uma placa na frente de cada jogo; se ele muda de lugar, ela vai junto */
export class Placas extends Bloco {
    static id = "placas"; static nome = "Placas"; static fixo = true; static parque = true; static limite = 1; static area = { x0: -.01, x1: .01, z0: 90, z1: 90.02 };
    constructor(jogo) { super(jogo); this.placas = new Map(); this.t = 1; }
    tirar(b, p) { p.removeFromParent(); p.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.t) { o.t.dispose(); o.material.dispose(); } }); this.placas.delete(b); }
    animar(dt) {
        if ((this.t += dt) < .5) return; this.t = 0; const vivos = new Set(); for (const b of this.jogo.blocos) { if (b.classe.fixo || b.classe.semPlaca || b.nasce !== undefined) continue; vivos.add(b); let p = this.placas.get(b); if (!p) { p = placa(b.classe.nome); this.jogo.aliviarTudo(p); this.raiz.add(p); this.placas.set(b, p); } const a = b.classe.area; b.paraMundo(p.position.set(a.x0 + .1, 0, a.z1 + .32), p.position); p.rotation.y = b.rumo; p.visible = b.raiz.visible; }
        for (const [b, p] of this.placas) if (!vivos.has(b)) this.tirar(b, p);
    }
}
