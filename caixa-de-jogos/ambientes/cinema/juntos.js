/* =====================================================================
   caixa de jogos — ambientes/cinema/juntos.js
   O filme para os amigos, do jeito da Sala de Magia: UM aparelho abre o filme e transmite; os outros só assistem. Ninguém baixa o mesmo filme duas vezes nem precisa acertar o ponto.
   Só recebe quem está no cinema (plateia). Um passa por vez; o dono da sala tem preferência. "Só para mim" (so) desliga a transmissão e deixa a pessoa ver outra coisa.
     envio = o que sai daqui { de: filme, s: MediaStream, palco, filma }   projetor = o amigo que está passando { id, nome, filme, tipo, parado }   assistindo = o telão mostra o filme dele
   Recados: { k: "cine", nome, tipo, p } filme passando (nome vazio = parou, p = pausado) · { k: "aqui" } também estou no cinema · { k: "pausa" } pedido para pausar ou continuar
   ===================================================================== */
export class Juntos {
    constructor(cinema) {
        this.c = cinema; this.plateia = new Set(); this.envio = this.projetor = null; this.assistindo = false; this.t = 0; const R = this.remoto = document.createElement("video"); R.playsInline = true; R.autoplay = true;
        for (const e of ["loadeddata", "resize"]) R.addEventListener(e, () => { if (this.assistindo && R.videoWidth) this.c.usar(this.c.tr, R.videoWidth / R.videoHeight); });
    }
    get A() { return this.c.jogo.amigos; }
    get so() { return this.c.S.so; }
    get souDono() { return !this.A.visitante; }
    get vivo() { const e = this.envio; return !!e && e.de === this.c.atual && e.s.getTracks().length > 0 && e.s.getTracks().every(t => t.readyState === "live"); }

    /* ---------------- mandar ---------------- */
    avisar(id) { const f = this.c.atual; this.c.mandar({ k: "cine", nome: f ? f.nome.slice(0, 120) : "", tipo: f ? f.tipo : "", p: !!f && f.tipo !== "imagem" && this.c.video.paused }, id); }
    /* confere o que devia estar saindo e acerta; pode ser chamada a qualquer hora */
    transmitir() {
        const c = this.c, V = c.video, f = c.atual; if (!(this.A.rede && this.plateia.size && !this.so && f && !c.fim && !this.assistindo && !this.projetor)) return this.parar(); if (this.vivo || c.carregando) return;
        try { const velho = this.envio, n = this.capturar(f); if (!n.s.getVideoTracks().length) { n.s.getTracks().forEach(t => t.stop()); return; } this.envio = n; if (velho) velho.s.getTracks().forEach(t => t.stop()); n.s.getVideoTracks()[0].contentHint = "motion"; /* altura equivalente em 16:9, para o vídeo em pé também ser reduzido */ this.altura = n.palco || !V.videoWidth ? 720 : Math.sqrt(V.videoWidth * V.videoHeight * 9 / 16); this.A.rede.cine(n.s, this.altura, this.plateia); this.avisar(); }
        catch (e) { console.warn("Transmitir:", e.message); this.envio = null; c.dizer("Seus amigos não vão ver este: o navegador não deixou transmitir."); }
    }
    parar() { const e = this.envio; if (!e) return; this.envio = null; e.s.getTracks().forEach(t => t.stop()); if (this.A.rede) this.A.rede.cine(null); this.c.mandar({ k: "cine", nome: "" }); }
    capturar(f) {
        const V = this.c.video; if (f.tipo === "imagem") return { de: f, palco: true, s: new MediaStream([this.pintura(5)]) }; const direto = !!V.captureStream, s = direto ? V.captureStream() : new MediaStream([this.misturador()]); if (f.tipo === "video" && direto) return { de: f, s };
        return { de: f, palco: true, filma: f.tipo === "video", s: new MediaStream([this.pintura(f.tipo === "video" ? 25 : 5), ...s.getAudioTracks()]) };
    }
    /* quadro intermediário: para imagem, capa de música e para o navegador que não captura o vídeo direto (iPhone) */
    pintura(fps) { const p = this.palco = document.createElement("canvas"); p.width = 1280; p.height = 720; p.getContext("2d").fillRect(0, 0, 1280, 720); this.t = 0; return p.captureStream(fps).getVideoTracks()[0]; }
    pintar(dt) { const e = this.envio; if (!e || !e.palco || (this.t -= dt) > 0) return; this.t = e.filma ? .04 : .4; const V = this.c.video, f = e.filma ? V : this.c.c, w = f.videoWidth || f.width, h = f.videoHeight || f.height; if (!w) return; const k = Math.min(1, 1280 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), p = this.palco; if (p.width !== W || p.height !== H) { p.width = W; p.height = H; } p.getContext("2d").drawImage(f, 0, 0, W, H); }
    /* som do vídeo sem captura direta: passa por um misturador, que toca aqui e copia para os amigos */
    misturador() { const S = this.c.S; if (!S.misto) { const a = this.c.jogo.som.acordar(), f = a.createMediaElementSource(S.video), d = a.createMediaStreamDestination(); f.connect(a.destination); f.connect(d); S.misto = d.stream; } return S.misto.getAudioTracks()[0].clone(); }

    /* ---------------- receber ---------------- */
    entrou(id, responde) { this.plateia.add(id); if (responde) this.c.mandar({ k: "aqui" }, id); if (this.vivo) { this.A.rede.cine(this.envio.s, this.altura, this.plateia); this.avisar(id); } else this.transmitir(); }
    saiu(id) { this.plateia.delete(id); if (this.projetor && this.projetor.id === id) this.parou(); if (this.vivo && this.plateia.size) this.A.rede && this.A.rede.cine(this.envio.s, this.altura, this.plateia); else this.transmitir(); }
    parou() { const v = this.assistindo, nome = this.projetor.nome; this.projetor = null; this.assistindo = false; this.remoto.srcObject = null; if (v) { this.c.cartaz("Cinema", "O filme de " + nome + " acabou"); this.c.dizer("O filme de " + nome + " acabou. Escolha outro."); } this.c.jogo.marca = ""; }
    chegou(id, m) {
        const p = this.A.lista.find(p => p.id === id); if (!p) return; const nome = String(m.nome || "").slice(0, 120); if (!nome) { if (this.projetor && this.projetor.id === id) this.parou(); return; } this.plateia.add(id);
        const outro = this.projetor && this.projetor.id !== id; if ((outro || this.envio) && !p.dono && (outro || this.souDono)) return; const novo = !this.projetor || outro, via = this.assistindo, antes = this.projetor;
        this.projetor = { id, nome: p.nome, filme: nome, tipo: ["som", "imagem"].includes(m.tipo) ? m.tipo : "video", parado: !!m.p }; this.transmitir(); if (novo) this.c.jogo.aviso(p.nome + " está passando: " + nome);
        if (novo ? !(this.so && this.c.atual) : via && antes.filme !== nome) this.assistir(); else if (via) this.c.dizer(this.titulo); this.c.jogo.marca = "";
    }
    get titulo() { const p = this.projetor; return p.nome + (p.parado ? " pausou: " : " está passando: ") + p.filme; }
    assistir() { const p = this.projetor; if (!p) return; this.c.id++; this.c.soltar(); this.assistindo = true; this.c.cartaz(p.filme, p.nome + " está passando"); this.c.dizer(this.titulo); this.ligar(); }
    /* as trilhas chegaram, ou foram refeitas (a ligação caiu e voltou) */
    trilha(id) { if (this.assistindo && this.projetor.id === id) this.ligar(); }
    ligar() {
        const p = this.A.lista.find(p => p.id === this.projetor.id), R = this.remoto; if (!p || !p.filme) return; if (R.srcObject !== p.filme) R.srcObject = p.filme; R.muted = false; if (R.videoWidth && R.readyState > 1) this.c.usar(this.c.tr, R.videoWidth / R.videoHeight);
        /* sem um toque antes, o navegador só deixa passar sem som */
        R.play().catch(e => { if (e.name !== "NotAllowedError") return; R.muted = true; R.play().catch(() => { }); this.c.jogo.aviso("Toque na tela para ouvir o filme."); addEventListener("pointerup", () => { R.muted = false; R.play().catch(() => { }); }, { once: true }); });
    }
    pausar() { const R = this.remoto; if (R.paused || R.muted) return this.ligar(); this.c.mandar({ k: "pausa" }, this.projetor.id); }
    receber(m, de) { if (m.k === "cine") this.chegou(de, m); else if (m.k === "aqui") this.entrou(de); else if (m.k === "pausa" && this.envio && this.plateia.has(de)) this.c.pausar(); }
    trocarSo() { const S = this.c.S; S.so = !S.so; if (S.so) { this.transmitir(); this.c.jogo.aviso("Só para mim: o que você escolher passa só no seu aparelho."); } else { this.c.jogo.aviso("Vendo junto com os amigos."); if (this.projetor && !this.assistindo) this.assistir(); else this.transmitir(); } this.c.jogo.marca = ""; }
    /* pode escolher um filme agora? */
    livre() { if (!this.projetor || this.so) return true; if (this.souDono) { this.projetor = null; return true; } this.c.jogo.aviso(this.projetor.nome + " está passando o filme. Peça para parar, ou use Só para mim."); return false; }
    desmontar() { this.parar(); this.projetor = null; this.assistindo = false; this.remoto.pause(); this.remoto.srcObject = null; }
}
