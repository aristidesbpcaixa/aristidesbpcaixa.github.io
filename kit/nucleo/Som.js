/* kit — nucleo/Som.js: sons feitos na hora, sem arquivos. Só começa depois do primeiro toque (regra dos navegadores). */
export class Som {
    acordar() { if (!this.a) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.a = new A(); } if (this.a && this.a.state === "suspended") this.a.resume(); return this.a; }
    get vivo() { return this.a && this.a.state === "running"; }
    nota(f, ate, dur, tipo = "triangle", vol = .12, espera = 0) { if (!this.vivo) return; const t = this.a.currentTime + espera, o = this.a.createOscillator(), g = this.a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(this.a.destination); o.start(t); o.stop(t + dur + .02); }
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
