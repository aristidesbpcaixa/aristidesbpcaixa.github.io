/* modelagem_3d — AbaMovimento.js: a aba Movimento. Toca os movimentos no personagem e traz os de outro GLB (a conversão é de Movimento.js). Os trazidos ficam em edicao.clips e vão no arquivo exportado. */
import { edicao } from "modelagem/Edicao"; import { traduzir } from "modelagem/Movimento";
export class AbaMovimento {
    constructor(criador, corpo, mixer, base, aviso) { Object.assign(this, { criador, corpo, mixer, base, aviso, fonte: null, atual: base.find(c => c.name === "parado") }); this.parado = this.atual; }
    /* osso que o movimento não mexe fica na pose de descanso */
    tocar(c = this.parado) { this.atual = c; this.parar(); this.corpo.levantar(); this.mixer.clipAction(c).reset().play(); }
    parar() { this.mixer.stopAllAction(); this.corpo.descansar(); }
    sair() { if (this.atual !== this.parado) this.tocar(); }
    todos() { return [...this.base, ...edicao.clips]; }
    async abrir(dados, nome) { this.aviso("Abrindo " + nome + "…"); try { const m = await import("modelagem/Movimento"); this.fonte = await m.abrirFonte(await dados(), nome); this.aviso(this.fonte.clips.length + " movimentos encontrados."); } catch (e) { console.warn("movimentos:", e); this.aviso(e.message || "Não deu para abrir.", true); } if (this.criador.aba === "movimento") this.criador.desenhar(); }
    async por(i) {
        const n = this.fonte.clips[i], velho = edicao.clips.find(c => c.name === n); if (velho) return this.tirar(velho); if (this.base.some(c => c.name === n)) return this.aviso("Seu personagem já tem um movimento com este nome.", true); await this.criador.vestindo;
        try { const c = this.fonte.converter(this.corpo, i, this.parado); edicao.clips.push(c); edicao.guardar("clips"); this.tocar(c); } catch (e) { console.warn("converter:", e); this.aviso("Não deu para trazer este movimento.", true); } this.criador.desenhar();
    }
    tirar(c) { edicao.clips.splice(edicao.clips.indexOf(c), 1); edicao.guardar("clips"); if (this.atual === c) this.tocar(); this.mixer.uncacheClip(c); this.criador.desenhar(); }
    desenhar({ el, bt, grupo }) {
        const ver = (c, tira) => { const d = el("div", "vestida"); bt(traduzir(c.name), () => { this.tocar(c); this.criador.desenhar(); }, d, this.atual === c); if (tira) bt("Tirar", () => this.tirar(c), d); };
        el("h3", "", "Movimentos do seu personagem"); this.base.forEach(c => ver(c)); edicao.clips.forEach(c => ver(c, true)); el("p", "nota", "Toque para ver. Todos desta lista vão no arquivo exportado.");
        el("h3", "", "Trazer de outro personagem"); const g = grupo(""); bt("Do cavaleiro", () => this.abrir(async () => { const r = await fetch(new URL("modelos/exemplo/cavaleiro.glb", import.meta.url)); if (!r.ok) throw new Error("O cavaleiro não veio. Confira a internet."); return r.arrayBuffer(); }, "cavaleiro.glb"), g, undefined);
        const l = el("label", "botao", "Escolher arquivo GLB"), i = el("input", "", "", l); i.type = "file"; i.accept = ".glb,model/gltf-binary,application/octet-stream"; i.id = "arquivo-mov"; i.onchange = () => { const f = i.files[0]; if (f) this.abrir(() => f.arrayBuffer(), f.name); };
        if (!this.fonte) return; const h = grupo("Em " + this.fonte.nome + " (" + this.fonte.clips.length + ")"); el("p", "nota", "Toque para pôr no seu personagem; toque de novo para tirar.", h); this.fonte.clips.forEach((n, j) => bt(traduzir(n), () => this.por(j), h, edicao.clips.some(c => c.name === n)));
    }
}
