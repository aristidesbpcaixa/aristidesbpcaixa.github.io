"""Compõe a música do lobby (original, feita por conta, sem direito de ninguém) e grava musica/lobby.mp3. Uso: python3 ferramentas/fazer_musica.py   (precisa de numpy, scipy e ffmpeg)
O arquivo traz a música dando a volta: Musica.js repete o trecho de 1 s até 1 s + VOLTA, sem emenda."""
import numpy as np, subprocess
from pathlib import Path
from scipy.signal import fftconvolve, butter, sosfilt
R = 44100; BPM = 88; T = 60 / BPM; COMP = 16; VOLTA = COMP * 4 * T; N = round(VOLTA * R); rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12); L = np.zeros((2, N)); E = np.zeros((2, N))   # seco e o que vai para o eco
def poe(s, t, vol, lado=0., eco=.3):
    i = round(t * R) % N; k = (i + np.arange(len(s))) % N   # o rabo da nota dá a volta: por isso não há emenda
    for c, g in enumerate((np.cos((lado + 1) * np.pi / 4), np.sin((lado + 1) * np.pi / 4))): np.add.at(L[c], k, s * vol * g); np.add.at(E[c], k, s * vol * g * eco)
def corda(m, d=1.6):
    t = np.arange(int(d * R)) / R; f = hz(m); s = sum(np.sin(2 * np.pi * f * h * t * (1 + .0002 * h * h)) * np.exp(-t * (2.2 + 1.5 * h)) / h ** 1.25 for h in range(1, 8)); return s * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .05)
def flauta(m, d):
    t = np.arange(int((d + .25) * R)) / R; f = hz(m); v = 1 + .004 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .5); p = 2 * np.pi * np.cumsum(f * v) / R; a = np.minimum(1, t / .07) * np.clip((d + .25 - t) / .25, 0, 1); return (np.sin(p) + .22 * np.sin(2 * p) + .07 * np.sin(3 * p)) * a
def manto(m, d):
    t = np.arange(int((d + 1.2) * R)) / R; a = np.minimum(1, t / .9) * np.clip((d + 1.2 - t) / 1.2, 0, 1); return sum(np.sin(2 * np.pi * hz(m) * (1 + e) * h * t + x) / h ** 1.8 for e, x in ((-.0022, 0), (.0022, 1.3)) for h in (1, 2, 3)) * a
def baixo(m, d): t = np.arange(int(d * R)) / R; return (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 1.3) * np.minimum(1, t / .008) * np.minimum(1, (d - t) / .04)
def bumbo(): t = np.arange(int(.4 * R)) / R; return np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 9)
def chocalho(): t = np.arange(int(.09 * R)) / R; return sosfilt(butter(2, 5500, 'high', fs=R, output='sos'), rng.normal(size=len(t))) * np.exp(-t * 55) * np.minimum(1, t / .008)
# ré menor, aventura calma: Dm Bb F C | Dm Bb Gm A
AC = [(38, (62, 65, 69)), (34, (62, 65, 70)), (41, (60, 65, 69)), (36, (60, 64, 67)), (38, (62, 65, 69)), (34, (62, 65, 70)), (43, (62, 67, 70)), (45, (61, 64, 69))]
for c in range(COMP):
    b, a = AC[c % 8]; t0 = c * 4 * T
    for i, m in enumerate(a): poe(manto(m, 4 * T), t0, .05, (i - 1) * .5, .5)
    for q, d in ((0, 1.9), (2, .9), (3, .9)): poe(baixo(b if q != 3 else b + 7, d * T), t0 + q * T, .26, 0, .05)
    n = (a[0] - 12, a[1], a[2], a[0] + 12, a[2], a[1], a[2], a[1] + 12)
    for i, m in enumerate(n): poe(corda(m), t0 + i * T / 2, .15 * (1.15 if i % 4 == 0 else .85), -.35 + .1 * (i % 3), .35)
    if c >= 4:
        poe(bumbo(), t0, .34, 0, .08); poe(bumbo(), t0 + 2.5 * T, .22, 0, .08)
        for i in range(8): poe(chocalho(), t0 + i * T / 2, .05 if i % 2 else .028, .4, .15)
# a melodia, em tempos: (nota, onde, quanto)
M = [(74, 0, 1.5), (77, 1.5, .5), (76, 2, 1), (74, 3, 1), (70, 4, 2), (72, 6, 1), (74, 7, 1), (72, 8, 3), (69, 11, 1), (67, 12, 2), (72, 14, 2), (74, 16, 1.5), (77, 17.5, .5), (81, 18, 1), (79, 19, 1), (77, 20, 2), (74, 22, 2), (70, 24, 1), (74, 25, 1), (79, 26, 2), (76, 28, 1.5), (73, 29.5, .5), (69, 30, 2)]
for m, t, d in M: poe(flauta(m, d * T * .92), (32 + t) * T, .13, .2, .55)
for m, t, d in M[:9]: poe(corda(m + 12, 1.2), (16 + t) * T, .07, .45, .6)
# eco de sala grande, também dando a volta
n = int(2.6 * R); r = np.exp(-np.arange(n) / R * 2.7); S = np.empty_like(L); F = butter(2, [180, 5200], 'band', fs=R, output='sos')
for c in range(2): x = fftconvolve(np.tile(E[c], 2), sosfilt(F, rng.normal(size=n)) * r)[N:2 * N]; S[c] = L[c] + x * .055
S = np.tanh(S / np.abs(S).max() * 1.25) * .72; volta = np.concatenate([S, S[:, :3 * R]], 1); D = Path(__file__).resolve().parent.parent / 'musica/lobby.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '96k', str(D)], input=volta.T.astype('<f4').tobytes(), check=True); print(f'VOLTA = {VOLTA:.5f}', D.stat().st_size, 'bytes')
