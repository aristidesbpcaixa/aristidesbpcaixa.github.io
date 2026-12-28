/* =====================================================================
   kit — nucleo/BotaoFisico.js
   Botão vermelho com placa, preso num bloco. Aperta com a ponta do dedo ou apontando e fazendo a pinça (VR), com um toque (celular) ou clique (PC).
   ===================================================================== */
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, CanvasTexture, SRGBColorSpace, RoundedBoxGeometry, Vector3 } from "three";

export function placa(texto, larg = 512, alt = 128, tam = 74) {
    const c = document.createElement("canvas"); c.width = larg; c.height = alt; const g = c.getContext("2d"); g.fillStyle = "#1c2127"; g.fillRect(0, 0, larg, alt); g.strokeStyle = "#d9a441"; g.lineWidth = 6; g.strokeRect(6, 6, larg - 12, alt - 12);
    g.fillStyle = "#fff6e0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold " + tam + "px system-ui,sans-serif"; g.fillText(texto, larg / 2, alt / 2 + 3, larg - 40); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
const v = new Vector3(), d = new Vector3();
export class BotaoFisico extends Group {
    constructor(texto, faz) {
        super(); this.texto = texto; this.faz = faz; this.fundo = 0; this.dedo = new Map(); this.ativo = true;
        const base = new Mesh(new RoundedBoxGeometry(.24, .13, .03, 3, .01), new MeshStandardMaterial({ color: 0x23272c, metalness: .8, roughness: .4 }));
        this.tecla = new Mesh(new RoundedBoxGeometry(.19, .085, .04, 3, .012), new MeshStandardMaterial({ color: 0xb3202a, roughness: .35, emissive: 0x500408, emissiveIntensity: .5 })); this.tecla.position.z = .03;
        const nome = new Mesh(new PlaneGeometry(.26, .065), new MeshStandardMaterial({ map: placa(texto), roughness: .7 })); nome.position.set(0, .115, .012); this.nome = nome; for (const m of [base, this.tecla]) m.castShadow = m.receiveShadow = true; this.add(base, this.tecla, nome);
    }
    mudar(texto) { if (texto === this.texto) return; this.texto = texto; this.nome.material.map.dispose(); this.nome.material.map = placa(texto); }
    apertar(mao) { if (!this.ativo || this.fundo > .2) return; this.fundo = 1; if (mao) mao.vibrar(.6, 40); this.jogo && this.jogo.som.clique(); this.faz(); }
    /* a ponta do dedo atravessou a tecla? */
    tocar(mao) { this.worldToLocal(v.copy(mao.ponta)); const perto = Math.abs(v.x) < .11 && Math.abs(v.y) < .06 && v.z > -.08 && v.z < .12, antes = this.dedo.get(mao); if (perto && antes !== undefined && antes > .05 && v.z <= .05) this.apertar(mao); if (perto) this.dedo.set(mao, v.z); else this.dedo.delete(mao); return perto; }
    /* o raio bate no botão? devolve a distância ou null */
    raio(o, dir, longe = 6, folga = .02) { this.worldToLocal(v.copy(o)); this.worldToLocal(d.copy(o).add(dir)).sub(v); if (d.z > -.05 || v.z < .02) return null; const t = -(v.z - .04) / d.z; return t < longe && Math.abs(v.x + d.x * t) < .12 + folga && v.y + d.y * t > -.065 - folga && v.y + d.y * t < .15 + folga ? t : null; }
    animar(dt, aceso) { this.fundo = Math.max(0, this.fundo - dt * 3); this.tecla.position.z = .03 - .022 * Math.min(1, this.fundo * 2); this.tecla.material.emissiveIntensity = aceso ? 1.6 : .5; }
}
