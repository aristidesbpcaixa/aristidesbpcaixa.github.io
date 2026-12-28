/* kit — nucleo/Som.js: sons feitos na hora, sem arquivos. Só começa depois do primeiro toque (regra dos navegadores). */
export class Som {
    acordar() { if (!this.a) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.a = new A(); } if (this.a && this.a.state === "suspended") this.a.resume(); return this.a; }
    get vivo() { return this.a && this.a.state === "running"; }
    nota(f, ate, dur, tipo = "triangle", vol = .12, espera = 0) { if (!this.vivo) return; const t = this.a.currentTime + espera, o = this.a.createOscillator(), g = this.a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(this.a.destination); o.start(t); o.stop(t + dur + .02); }
    get chiado() { if (!this.ru) { const a = this.a, b = this.ru = a.createBuffer(1, a.sampleRate * .6, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return this.ru; }
    /* sopro de ruído: f = até que agudo, dur = segundos */
    sopro(f, dur, vol, espera = 0, q = .7, tipo = "lowpass") { if (!this.vivo) return; const a = this.a, t = a.currentTime + espera, s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.chiado; l.type = tipo; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(Math.max(80, f * .18), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(l).connect(g).connect(a.destination); s.start(t, Math.random() * .1); s.stop(t + dur + .02); }
    /* tiro: estouro grave, estalo e o eco que some; perto = 1 na mão da pessoa, menos para longe */
    tiro([grave, agudo, dura, vol], perto = 1) { vol *= perto; if (vol < .004) return; this.nota(grave, 38, dura, "sine", vol); this.sopro(agudo * (.4 + perto * .6), dura * .7, vol * .9); this.sopro(agudo * .35, dura * 3.2, vol * .16, .03); }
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
