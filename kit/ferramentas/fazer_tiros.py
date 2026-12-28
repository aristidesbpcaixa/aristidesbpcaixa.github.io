"""kit - ferramentas/fazer_tiros.py: faz modelos/sons/*.mp3 a partir da Free Firearm Sound Library (Ben Jaszczak, CC0).
Uso: python3 fazer_tiros.py PASTA_DOS_WAV PASTA_DE_SAIDA   (os nomes dos .wav sao os da biblioteca; precisa de ffmpeg e numpy)
Cada tiro = gravacao de perto, com mais corpo, + o eco da gravacao de longe."""
import subprocess, sys, numpy as np
R = 44100; W, S = sys.argv[1:3]
def ler(f): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{W}/{f}.wav", "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
def inicio(x, t, k=.12):
    a = x[int(t * R):int((t + .6) * R)]; return int(t * R) + int(np.argmax(np.abs(a) > k * np.abs(a).max()))
def parte(x, t, dur, antes=.002, k=.12): i = max(0, inicio(x, t, k) - int(antes * R)); y = x[i:i + int(dur * R)]; return np.pad(y, (0, int(dur * R) - len(y)))
def filtro(x, f, tipo):
    X = np.fft.rfft(x, len(x) * 2); q = np.fft.rfftfreq(len(x) * 2, 1 / R); h = 1 / np.sqrt(1 + (q / f) ** 4); return np.fft.irfft(X * (h if tipo == "baixo" else 1 - h))[:len(x)]
def corpo(x, forca):
    """aperta o pico e levanta o que vem depois, como faz uma mesa de som"""
    x = x / np.abs(x).max(); n = int(.012 * R); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, "same")) + 1e-4; g = np.minimum((.32 / e) ** forca, 14); return np.tanh(x * g * 1.7)
def sumir(x, t): n = int(t * R); x = x.copy(); x[-n:] *= np.linspace(1, 0, n) ** 2; return x
def gravar(nome, x, vol=.92):
    x = x / np.abs(x).max() * vol; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k", f"{S}/{nome}.mp3"], input=x.astype(np.float32).tobytes(), check=True)
# nome: (perto, dois comecos, longe, comeco, segundos, peso do grave, peso do eco)
TIROS = {"pistola": ("X_39P", (1.3, 6.34), "X_31P", .98, 1.1, .5, .30), "revolver": ("V_27P", (.7, 6.1), "V_22P", .57, 1.3, .7, .36), "escopeta": ("N_30P", (1.6, 4.86), "N_26P", .68, 1.7, 1.1, .45), "metralhadora": ("G_31P", (.21, 3.4), "G_20P", .24, .9, .5, .26), "fuzil": ("D_32P", (.6, 5.54), "D_24P", .44, 1.4, .8, .40)}
for nome, (p, ts, l, tl, dur, grave, eco) in TIROS.items():
    perto, longe = ler(p), ler(l); t = np.arange(int(dur * R)) / R
    for i, c in enumerate(ts):
        a = corpo(parte(perto, c, dur), .55); b = corpo(parte(longe, tl, dur), .45); b *= np.minimum(1, t / .03); y = a * np.exp(-t * 2.2) + filtro(a, 160, "baixo") * grave + (a - filtro(a, 2500, "baixo")) * .9 + b * eco; gravar(f"{nome}{i + 1}", sumir(np.tanh(y * 1.25), dur * .45))
# recarga: (arquivo, comeco, segundos)
for nome, (f, t, d) in {"tira": ("X_5", 1.3, .4), "poe": ("X_4", .85, .4), "ferrolho": ("X_17", 1.1, .35), "tira_longa": ("D_5", 1.25, .5), "poe_longa": ("D_4", 1.2, .4), "bomba": ("K_2", None, .7), "cartucho": ("K_3", 1.25, .5), "tambor_abre": ("V_14", 1.5, .45), "tambor_fecha": ("V_15", .85, .45), "bala": ("V_18", 1.25, .4), "seco": ("X_28", 1.3, .2)}.items():
    x = ler(f)
    if t is None: t = max(0, np.argmax(np.abs(x) > .2 * np.abs(x).max()) / R - .05)
    gravar(nome, sumir(corpo(parte(x, t, d, .004), .3), d * .3), .7)
