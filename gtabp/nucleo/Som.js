/* gtabp — nucleo/Som.js: sons feitos na hora, sem arquivos. Só começa depois do primeiro toque (regra dos navegadores). */
const V = new URL(import.meta.url).search, SONS = new URL("../modelos/sons/", import.meta.url).href, GRAVADOS = ["pistola", "revolver", "escopeta", "metralhadora", "fuzil"].flatMap(n => [n + 1, n + 2]).concat("tira", "poe", "ferrolho", "tira_longa", "poe_longa", "bomba", "cartucho", "tambor_abre", "tambor_fecha", "bala", "seco");
export class Som {
    acordar() { if (!this.a) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.a = new A(); } if (this.a && this.a.state === "suspended") this.a.resume(); return this.a; }
    get vivo() { return this.a && this.a.state === "running"; }
    nota(f, ate, dur, tipo = "triangle", vol = .12, espera = 0) { if (!this.vivo) return; const t = this.a.currentTime + espera, o = this.a.createOscillator(), g = this.a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(this.a.destination); o.start(t); o.stop(t + dur + .02); }
    get chiado() { if (!this.ru) { const a = this.a, b = this.ru = a.createBuffer(1, a.sampleRate * .6, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return this.ru; }
    /* sopro de ruído: f = até que agudo, dur = segundos */
    sopro(f, dur, vol, espera = 0, q = .7, tipo = "lowpass") { if (!this.vivo) return; const a = this.a, t = a.currentTime + espera, s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.chiado; l.type = tipo; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(Math.max(80, f * .18), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(l).connect(g).connect(a.destination); s.start(t, Math.random() * .1); s.stop(t + dur + .02); }
    /* sons gravados de verdade (modelos/sons, CC0): são lidos na primeira vez que uma arma aparece; até lá vale o som feito na hora */
    gravados() { if (this.gr || !this.a) return this.gr; this.gr = new Map(); const a = this.a, c = this.mesa = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .002; c.release.value = .12; c.connect(a.destination); for (const n of GRAVADOS) fetch(SONS + n + ".mp3" + V).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .04) i++; this.gr.set(n, { b, i: Math.max(0, i / b.sampleRate - .002) }); }).catch(e => console.warn("som", n, e)); return this.gr; }
    /* toca um som gravado; perto = 1 na mão, menos para longe (perde volume e agudo). Devolve false se ainda não chegou */
    gravado(nome, vol, espera = 0, perto = 1, ritmo = 1) { const g = this.vivo && this.gravados(), o = g && g.get(nome); if (!o) return false; const a = this.a, t = a.currentTime + espera, s = a.createBufferSource(), k = a.createGain(); s.buffer = o.b; s.playbackRate.value = ritmo; k.gain.value = vol * perto; s.connect(k); if (perto < .9) { const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500 + 12000 * perto * perto; k.connect(f).connect(this.mesa); } else k.connect(this.mesa); s.start(t, o.i); return true; }
    tiro(id, [grave, agudo, dura, vol], perto = 1) { if (vol * perto < .004) return; this.vez = (this.vez || 0) + 1; if (this.gravado(id + (1 + this.vez % 2), id === "escopeta" ? .85 : id === "metralhadora" ? .6 : .7, 0, perto, .97 + Math.random() * .06)) return; vol *= perto; this.nota(grave, 38, dura, "sine", vol); this.sopro(agudo * (.4 + perto * .6), dura * .7, vol * .9); this.sopro(agudo * .35, dura * 3.2, vol * .16, .03); }
    /* ferro com ferro: carregador, ferrolho, alvo de aço */
    ferro(f = 2400, vol = .05, espera = 0) { this.sopro(f, .05, vol, espera, 3, "bandpass"); this.nota(f * .6, f * .5, .05, "triangle", vol * .5, espera); }
    sino(f = 1100, vol = .06) { for (const [k, d] of [[1, .5], [2.41, .32], [3.9, .16]]) this.nota(f * k, f * k * .995, d, "sine", vol / k); }
    clique() { this.nota(620, 480, .07, "sine", .08); }
    pegar() { this.nota(380, 760, .14, "sine", .1); }
    soltar() { this.nota(160, 60, .28, "sine", .3); this.nota(520, 1040, .25, "triangle", .08, .1); }
    festa() { [523, 659, 784, 1047].forEach((f, i) => this.nota(f, f, .3, "triangle", .13, i * .11)); }
    estalo(forca) { const v = Math.min(.2, .03 + forca * .03); for (const f of [780, 1240]) { const k = f * (.85 + Math.random() * .3); this.nota(k, k * .9, .09, "triangle", v); } }
    /* ronco contínuo; vel 0 desliga */
    rolar(vel) {
        if (vel > 0 && !this.r && this.vivo) { const a = this.a, b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; f.type = "lowpass"; f.frequency.value = 190; g.gain.value = 0; s.connect(f).connect(g).connect(a.destination); s.start(); this.r = { s, g }; }
        if (this.r) { const t = this.a.currentTime; if (vel > 0) this.r.g.gain.setTargetAtTime(Math.min(.5, vel * .06), t, .05); else { this.r.g.gain.setTargetAtTime(0, t, .06); this.r.s.stop(t + .4); this.r = null; } }
    }
}
