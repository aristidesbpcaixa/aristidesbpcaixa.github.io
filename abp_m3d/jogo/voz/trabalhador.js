/* salamagia — voz/trabalhador.js: transforma texto em som (eSpeak-NG, GPL-3.0) fora da linha do jogo.
   Recebe { id, texto, voz, ritmo, tom } e devolve { id, som: Float32Array, taxa, palavras: [[segundo, posição no texto], …] } ou { id, erro }. */
import criar from "./espeak-ng.js";
const motor = criar().then(M => new M.eSpeakNGWorker());
motor.then(() => postMessage({ pronto: true }), e => postMessage({ falhou: String(e && e.message || e) }));
onmessage = async ({ data: d }) => {
    try {
        const m = await motor, partes = [], palavras = []; let n = 0;
        if (m.set_voice(d.voz) !== 0) throw new Error("voz não encontrada: " + d.voz);
        m.set_rate(d.ritmo); m.set_pitch(d.tom);
        m.synthesize(d.texto, (a, ev) => { partes.push(a); n += a.length; for (const e of ev) if (e.type === "word") palavras.push([e.audio_position / 1000, e.text_position - 1]); return false; });
        const som = new Float32Array(n); let o = 0; for (const p of partes) for (let i = 0; i < p.length; i++) som[o++] = p[i] / 32768;
        postMessage({ id: d.id, som, taxa: 22050, palavras }, [som.buffer]);
    } catch (e) { postMessage({ id: d.id, erro: String(e && e.message || e) }); }
};
