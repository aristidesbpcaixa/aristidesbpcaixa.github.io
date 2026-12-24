/* mod_10_midia.js · PEI Colaborativo
   Mídia: compressão de foto e gravação de áudio, reaproveitando comprimirImagem() do index do ERP.
   Plug & play: se este arquivo faltar, só os campos de foto/áudio avisam que o módulo não está carregado.
   Uso: MIDIA.foto(arquivo,{teto}) · MIDIA.gravar({maxSeg,bitrate,teto,aoLimite}) · MIDIA.valida(tipo,texto,teto) */
(function () {
    "use strict";
    /* Só aceitamos data URLs de imagem/áudio bem formadas; tudo que vem de link ou de importação passa por aqui antes de aparecer na tela */
    const RE_IMG = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/;
    const RE_AUD = /^data:audio\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a)(;codecs=[A-Za-z0-9.,=-]+)?;base64,[A-Za-z0-9+\/=]+$/;

    function valida(tipo, s, teto) {
        s = String(s == null ? "" : s);
        if (!s) return "";
        if (s.length > (teto || 400000)) return "";
        if (tipo === "foto") return RE_IMG.test(s) ? s : "";
        if (tipo === "audio") return RE_AUD.test(s) ? s : "";
        return "";
    }

    /* Reduz a foto passo a passo (lado maior e qualidade) até caber no teto de caracteres do data URL */
    async function foto(file, op) {
        op = op || {};
        const teto = op.teto || 250000;
        if (!file || !/^image\//i.test(file.type || "")) throw new Error("Escolha um arquivo de imagem.");
        if (typeof window.comprimirImagem !== "function") throw new Error("Compressão de imagem indisponível.");
        const passos = op.passos || [[1024, 0.8], [800, 0.7], [640, 0.6], [480, 0.5], [360, 0.45], [280, 0.4], [220, 0.35], [160, 0.3]];
        for (let i = 0; i < passos.length; i++) {
            const d = await window.comprimirImagem(file, passos[i][0], passos[i][0], passos[i][1]);
            if (d.length <= teto) return d;
        }
        throw new Error("A foto ficou grande demais para este uso. Tente outra imagem.");
    }

    function melhorFormato() {
        const l = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
        if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
        for (let i = 0; i < l.length; i++) if (MediaRecorder.isTypeSupported(l[i])) return l[i];
        return "";
    }
    function lerDataUrl(blob) {
        return new Promise(function (ok, no) {
            const r = new FileReader();
            r.onload = function () { ok(String(r.result)); };
            r.onerror = function () { no(new Error("Falha ao ler o áudio.")); };
            r.readAsDataURL(blob);
        });
    }

    /* Gravador de áudio. Devolve { parar(): Promise<dataURL>, cancelar() }. Para sozinho ao atingir maxSeg (chama aoLimite). */
    async function gravar(op) {
        op = op || {};
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) throw new Error("Este navegador não permite gravar áudio.");
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } }); }
        catch (e) { throw new Error("Permita o uso do microfone para gravar."); }
        const fmt = melhorFormato(), opt = { audioBitsPerSecond: op.bitrate || 24000 };
        if (fmt) opt.mimeType = fmt;
        const rec = new MediaRecorder(stream, opt), partes = [];
        let timer = null, cancelado = false;
        const soltar = function () { clearTimeout(timer); stream.getTracks().forEach(function (t) { t.stop(); }); };
        rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
        const fim = new Promise(function (ok) { rec.onstop = ok; });
        rec.start(500);
        if (op.maxSeg) timer = setTimeout(function () { try { if (typeof op.aoLimite === "function") op.aoLimite(); } catch (e) { /* ignora */ } }, op.maxSeg * 1000);
        return {
            parar: async function () {
                if (rec.state !== "inactive") rec.stop();
                await fim; soltar();
                if (cancelado) return "";
                const blob = new Blob(partes, { type: (rec.mimeType || fmt || "audio/webm").split(";")[0] });
                const mime = (rec.mimeType || fmt || "audio/webm");
                let d = await lerDataUrl(blob);
                /* o navegador devolve "data:audio/webm;base64,..."; mantemos o codec quando existir */
                d = d.replace(/^data:[^;,]*/, "data:" + mime);
                if (op.teto && d.length > op.teto) throw new Error("O áudio ficou longo demais para este uso. Grave um trecho mais curto.");
                if (!valida("audio", d, op.teto || 400000)) throw new Error("Formato de áudio não aceito por este navegador.");
                return d;
            },
            cancelar: function () { cancelado = true; try { if (rec.state !== "inactive") rec.stop(); } catch (e) { /* ignora */ } soltar(); }
        };
    }

    window.MIDIA = { foto: foto, gravar: gravar, valida: valida };
})();
