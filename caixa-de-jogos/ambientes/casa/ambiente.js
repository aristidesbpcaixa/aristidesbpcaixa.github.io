/* =====================================================================
   caixa de jogos — ambientes/casa/ambiente.js
   A casa da pessoa, onde o jogo começa. O espelho (Cabine.js) faz o personagem; aqui ficam a bancada das mãos (atalhos e ajustes), o telefone dos amigos e, ao lado da porta, o mapa.
   As peças foram desenhadas em volta do ponto O; desloca() leva tudo para o centro do ambiente.
   ===================================================================== */
import { Mesh, BoxGeometry, BufferGeometry, Float32BufferAttribute, CylinderGeometry, SphereGeometry, MeshStandardMaterial, Box3, Vector3 } from "three";
import { Ambiente } from "cj/Ambiente"; import { Modelo, Quadro, madeira, liso, metal, pano, laca, textura, sorte } from "cj/Modelar"; import { pele } from "cj/MaoControle"; import { predio } from "cj/obra";
const PI = Math.PI, B = [-8.4, 42.35], T = [-4.75, 42.2], P = [-4.2, 39.6], O = [-8.4, 37.5], CASA = { x0: -12.8, x1: -4, z0: 32, z1: 43, em: 39.7 };
export default class Casa extends Ambiente {
    static nome = "Sua casa"; static fechado = true; static limite = { x0: -4.4, x1: 4.4, z0: -5.5, z1: 5.5 };
    static jogos = [["casa/Cabine", 0, -2.25, 0]]; static chegada = [-.4, .5, -PI / 2]; static mapa = [4.13, -.05, -PI / 2];
    async montar() {
        const { x0, x1, z0, z1, em } = CASA, m = new Modelo(), mad = madeira("#6b4526", "#28140a", { verniz: .3 }), clara = madeira("#a87b4c", "#5a3a1c", { claro: "#d8ae78", s: 7 }), par = this.par = liso(0xe8dfcc, .85, { emissive: 0xffc890, emissiveIntensity: 0 }), forro = this.forro = liso(0xf4f2ee, .9, { emissive: 0xf0ecff, emissiveIntensity: .42 }), verm = liso(0x8f3c2c, .8), azul = laca(0x2f5f8f), tec = pano(0x3a5a6a), creme = pano(0xd8ccb4), folha = liso(0x3f6a34, .9), barro = liso(0x9a5636, .8), ferro = metal(0x3a3d40, .5); this.raiz.position.set(-O[0], 0, -O[1]); this.clara = clara; clara.emissive.set(0xffb070); clara.emissiveIntensity = 0; this.jan = new MeshStandardMaterial({ color: 0xa9c4d0, roughness: .15, emissive: 0xffc27a, emissiveIntensity: 0 }); this.lamp = new MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffc98a, emissiveIntensity: .6 });
        predio(m, this, { x0, x1, z0, z1, alto: 2.95, porta: "L", em, larg: 1.3, altoPorta: 2.2, dentro: true, fechada: mad, parede: par, faixa: azul, chao: clara, teto: par, forro, janelas: this.jan, todas: true });
        /* cama, criado-mudo e abajur */
        m.caixa(mad, -5.35, .22, 34.1, 1.7, .3, 2.3, .03).caixa(creme, -5.35, .46, 34.1, 1.6, .24, 2.2, .08).caixa(tec, -5.35, .53, 34.6, 1.66, .2, 1.3, .08).caixa(creme, -5.35, .66, 33.3, 1.1, .16, .42, .07).caixa(mad, -5.35, .7, 32.95, 1.7, 1, .08, .03); this.obstaculos.push([-6.25, -4.4, 32.9, 35.3]);
        /* sofá e mesa de centro */
        m.caixa(tec, -12.05, .28, 38.8, .9, .36, 2.4, .08).caixa(tec, -12.4, .7, 38.8, .26, .7, 2.4, .1); for (const s of [-1, 1]) m.caixa(tec, -12.05, .48, 38.8 + s * 1.12, .9, .4, .22, .08).caixa(creme, -12.1, .62, 38.8 + s * .6, .16, .42, .42, .07); m.caixa(mad, -10.75, .38, 38.8, .6, .05, 1.1, .015); for (const s of [-1, 1]) m.caixa(mad, -10.75, .18, 38.8 + s * .45, .5, .36, .05, .01); m.caixa(pano(0x7a3b30), -10.9, .036, 38.8, 2.2, .012, 3, .004); this.obstaculos.push([-12.6, -11.6, 37.5, 40.1], [-11.05, -10.45, 38.25, 39.35]);
        /* estante */
        const r = sorte(8); m.caixa(mad, -12.35, 1.05, 34.2, .34, 2.1, 2.2, .01); for (let i = 0; i < 4; i++) { m.caixa(mad, -12.12, .3 + i * .5, 34.2, .3, .04, 2.1, .006); for (let z = 33.25; z < 35.1;) { const w = .04 + r() * .05, h = .24 + r() * .14; m.caixa(livros[r() * 5 | 0], -12.08, .32 + i * .5 + h / 2, z + w / 2, .2, h, w * .92, .004); z += w + (r() < .1 ? .16 : 0); } } this.obstaculos.push([-12.6, -11.9, 33.1, 35.3]);
        /* bancada das mãos */
        m.caixa(mad, B[0], .82, B[1], 2.6, .07, .72, .015); for (const s of [-1, 1]) { m.caixa(mad, B[0] + s * 1.15, .4, B[1], .1, .8, .6, .01); m.torno(mad, [[.13, .855], [.13, .885], [.05, .9], [.04, .98]], B[0] + s * .6, 0, B[1], 20); } m.caixa(mad, B[0], .3, B[1] + .1, 2.2, .04, .5, .01); this.obstaculos.push([B[0] - 1.3, B[0] + 1.3, B[1] - .36, B[1] + .4]); m.caixa(mad, B[0], 1.86, 42.74, 2.3, .92, .05, .02);
        const q = this.quadro = new Quadro(2.18, .8, { px: 900, fundo: "#17242b", tinta: "#f4e6c4", brilho: .5 }); q.position.set(B[0], 1.86, 42.71); q.rotation.y = PI; this.raiz.add(q);
        /* telefone dos amigos */
        m.torno(mad, [[.2, 0], [.18, .04], [.04, .1], [.035, .8], [.26, .84], [.26, .88]], T[0], 0, T[1], 24).caixa(laca(0x9a2f26), T[0], .93, T[1], .24, .09, .2, .03).caixa(laca(0x9a2f26), T[0], 1.01, T[1], .3, .05, .07, .025).peca(ferro, new CylinderGeometry(.06, .06, .02, 20).rotateX(-.4), T[0], .985, T[1] - .07); this.obstaculos.push([T[0] - .26, T[0] + .26, T[1] - .26, T[1] + .26]); const f = new Quadro(.8, .2, { px: 512, fundo: "#5a1c16", brilho: .4 }); f.escrever(["AMIGOS"]); f.position.set(T[0], 1.6, 42.76); f.rotation.y = PI; this.raiz.add(f);
        for (const z of [35.8, 40]) m.peca(ferro, new CylinderGeometry(.012, .012, .3, 6), -8.4, 2.8, z).peca(this.lamp, new SphereGeometry(.17, 18, 12).scale(1, .7, 1), -8.4, 2.58, z); m.torno(ferro, [[.05, 0], [.05, .03], [.02, .05]], -4.27, 1.05, 40.2, 12, 0, 0, PI / 2);
        m.pronto(this.raiz, false); const j = this.jogo; for (const [l, s] of [["left", 1], ["right", -1]]) j.carregador.load("modelos/maos/" + l + ".glb", g => { const o = g.scene; o.traverse(n => { if (n.isMesh) { n.material = pele(); n.frustumCulled = false; n.castShadow = true; } }); o.updateMatrixWorld(true); const k = new Box3().setFromObject(o), c = k.getCenter(new Vector3()); o.rotation.set(PI / 2, 0, 0); o.scale.setScalar(1.7); o.position.set(B[0] + s * .6, 1.06, B[1]); this.raiz.add(o); this.maos = (this.maos || []).concat(o); }, undefined, e => console.warn(e));
    }
    acoes(p) {
        const J = this.jogo, d = q => Math.hypot(p.x - q[0], p.z - q[1]), l = []; if (d([B[0], B[1] - .5]) < 1.7) l.push({ texto: "Atalhos e ajustes", faz: () => J.ajustes.abrir() }); if (d(T) < 1.5) l.push({ texto: "Chamar amigos", faz: () => J.amigos.painel() }); if (d(P) < 1.3) l.push({ texto: "Abrir o mapa", faz: () => J.mapa() }); return l;
    }
    animar(dt, t) {
        const J = this.jogo, A = J.ajustes; if (!this.quadro) return; const dia = J.cenario.hora < 600; if (dia !== this.dia) { this.dia = dia; this.jan.color.set(dia ? 0xa9d4ea : 0x0c1838); this.jan.emissive.set(dia ? 0x9fd0ee : 0x101c40); this.jan.emissiveIntensity = dia ? .8 : .5; } if (A.vez !== this.vi) { this.vi = A.vez; this.ate = t + 2.5; } const novo = t < (this.ate || 0);
        this.quadro.escrever([["BANCADA DAS MÃOS", "#ffd070", .8], [novo ? A.ultimo : J.emVR ? "Faça um gesto para testar" : "Atalhos das mãos e ajustes", novo ? "#7dffa8" : null, 1], [A.ultimo && !novo ? "Último: " + A.ultimo : " ", "#a9bcc4", .6]]);
    }
}
const livros = [0x7a2f2a, 0x2f4f6a, 0x4a6a3a, 0xb08a4a, 0x5a4270].map(c => liso(c, .7));
