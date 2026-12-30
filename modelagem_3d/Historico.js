/* modelagem_3d — Historico.js: o Desfazer de tudo, um para o criador e um para cada personagem importado.
     h.por(volta, chave)   volta = função que desfaz; mudanças seguidas com a mesma chave (arrastar uma barra) contam como uma só
     h.desfazer() · h.limpar() · h.tem · h.mudou = chamado quando muda */
const MAX = 40, JUNTO = 1200;
export class Historico {
    l = []; mudou = () => { }; quieto = false;
    get tem() { return this.l.length > 0; }
    por(volta, chave = null, dono = null) { if (this.quieto) return; const u = this.l[this.l.length - 1], t = performance.now(); if (chave && u && u.chave === chave && t - u.t < JUNTO) { u.t = t; return; } this.l.push({ volta, chave, dono, t }); if (this.l.length > MAX) this.l.shift(); this.mudou(); }
    /* a ferramenta esqueceu a mudança mais velha dela: sai daqui também */
    esquecer(dono) { const i = this.l.findIndex(x => x.dono === dono); if (i >= 0) this.l.splice(i, 1); this.mudou(); }
    async desfazer() { const x = this.l.pop(); if (!x) return; this.quieto = true; try { await x.volta(); } finally { this.quieto = false; } this.mudou(); }
    /* tudo o que f() mudar conta como uma coisa só. Devolve a marca dela, ou null se nada mudou; ultimo === marca enquanto ninguém mexeu depois */
    async junta(f) { const antes = this.l; this.l = []; let l; try { await f(); } finally { l = this.l; this.l = antes; } if (!l.length) return null; this.por(async () => { for (const x of l.reverse()) await x.volta(); }); return this.ultimo; }
    get ultimo() { return this.l[this.l.length - 1] || null; }
    limpar() { this.l = []; this.mudou(); }
}
