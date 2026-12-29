"""gtabp — ferramentas/fazer_cavalo.py
Esculpe o cavalo do kit e grava modelos/cavalo.glb (malha com ossos). Obra própria, feita por fórmulas: músculos = cones arredondados que se fundem (superfície implícita).
Uso: pip install numpy scipy scikit-image fast-simplification && python3 ferramentas/fazer_cavalo.py modelos/cavalo.glb
Medidas em metros; frente = +z; cascos em y = 0; cernelha a 1,58 m. Cores (COLOR_0): vermelho = pontas escuras, verde = focinho e dobras, azul = sombra."""
import sys, json, struct, numpy as np
from skimage.measure import marching_cubes
import fast_simplification
from scipy.ndimage import gaussian_filter, map_coordinates

# (nome, pai, posição da junta)
E = 1
OSSOS = [("corpo", None, (0, 1.25, -.35)), ("peito", "corpo", (0, 1.28, .2)), ("pescoco1", "peito", (0, 1.42, .55)), ("pescoco2", "pescoco1", (0, 1.76, .84)), ("cabeca", "pescoco2", (0, 2.02, 1.03)), ("cauda1", "corpo", (0, 1.4, -.93)), ("cauda2", "cauda1", (0, 1.15, -1.08)), ("cauda3", "cauda2", (0, .85, -1.1))]
for s, n in ((1, "e"), (-1, "d")):
    OSSOS += [("f1" + n, "peito", (s * .17, 1.02, .38)), ("f2" + n, "f1" + n, (s * .165, .53, .42)), ("f3" + n, "f2" + n, (s * .16, .2, .41)), ("t0" + n, "corpo", (s * .13, 1.28, -.6)), ("t1" + n, "t0" + n, (s * .18, .97, -.42)), ("t2" + n, "t1" + n, (s * .165, .57, -.79)), ("t3" + n, "t2" + n, (s * .16, .2, -.73))]
NOME = {o[0]: i for i, o in enumerate(OSSOS)}; JUNTA = np.array([o[2] for o in OSSOS], float)

def cone(P, a, b, ra, rb, sx=1.):
    """distância a um cone arredondado de a até b; sx < 1 achata de lado"""
    a, b = np.array(a, float), np.array(b, float); Q = P - a; d = b - a; Q = Q.copy(); Q[..., 0] = Q[..., 0] / sx; d[0] /= sx
    h = np.clip((Q @ d) / (d @ d), 0, 1); D = np.linalg.norm(Q - h[..., None] * d, axis=-1) - (ra + (rb - ra) * h); return D * min(1, .5 + sx / 2)
def funde(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def tira(a, b, k): return -funde(-a, b, k)

def forma(P):
    P = P.copy(); lado = P[..., 0] >= 0; P[..., 0] = np.abs(P[..., 0])
    d = cone(P, (0, 1.2, .3), (0, 1.17, -.32), .345, .365, .86); d = funde(d, cone(P, (0, 1.27, -.5), (0, 1.27, -.68), .315, .26, .95), .1); d = funde(d, cone(P, (0, 1.2, .48), (0, 1.24, .58), .27, .22, .9), .1)
    d = funde(d, cone(P, (0, 1.47, .12), (0, 1.5, .36), .06, .075, .8), .13); d = funde(d, cone(P, (0, 1.47, -.55), (0, 1.42, -.86), .07, .06, 1.), .13)
    d = funde(d, cone(P, (.105, 1.3, -.58), (.12, 1.12, -.84), .2, .13, .9), .07); d = funde(d, cone(P, (.13, 1.36, .36), (.16, 1.08, .48), .13, .115, .8), .07); d = funde(d, cone(P, (.09, 1.14, .62), (.05, 1.04, .56), .11, .08), .06)
    # pescoço: base larga, garganta fina, crista em cima
    d = funde(d, cone(P, (0, 1.36, .56), (0, 1.72, .83), .235, .15, .62), .12); d = funde(d, cone(P, (0, 1.7, .82), (0, 1.96, 1.03), .15, .112, .68), .06); d = funde(d, cone(P, (0, 1.56, .42), (0, 2.03, .96), .055, .04, .75), .08)
    # cabeça
    c = cone(P, (0, 1.995, 1.075), (0, 1.86, 1.22), .1, .108, .76); c = funde(c, cone(P, (.028, 1.83, 1.185), (.03, 1.79, 1.24), .098, .072, .62), .035); c = funde(c, cone(P, (0, 1.87, 1.245), (0, 1.635, 1.475), .088, .054, .74), .05); c = funde(c, cone(P, (0, 1.625, 1.485), (0, 1.585, 1.515), .056, .044, .92), .03); c = funde(c, cone(P, (0, 1.6, 1.44), (0, 1.572, 1.485), .032, .027, 1.05), .02)
    c = funde(c, cone(P, (.068, 1.925, 1.175), (.056, 1.88, 1.24), .02, .016), .03); c = funde(c, cone(P, (.045, 1.83, 1.28), (.04, 1.72, 1.375), .012, .008), .03)  # arcada e crista do rosto
    c = tira(c, cone(P, (.083, 1.898, 1.202), (.09, 1.898, 1.202), .012, .012), .014); c = tira(c, cone(P, (.047, 1.628, 1.525), (.058, 1.612, 1.505), .009, .012), .012); c = tira(c, cone(P, (0, 1.583, 1.555), (.06, 1.594, 1.475), .0035, .0035), .006)
    d = funde(d, c, .05)
    o = cone(P, (.052, 2.06, 1.05), (.064, 2.2, 1.075), .032, .007, .8); o = tira(o, cone(P, (.058, 2.1, 1.085), (.066, 2.19, 1.095), .018, .006, .8), .008); d = funde(d, o, .02)
    # pernas da frente
    L = cone(P, (.16, 1.06, .42), (.168, .86, .385), .115, .082, .9); L = funde(L, cone(P, (.168, .88, .385), (.165, .58, .415), .078, .047), .04); L = funde(L, cone(P, (.165, .55, .425), (.165, .5, .425), .049, .045), .02); L = funde(L, cone(P, (.164, .5, .415), (.16, .24, .41), .034, .031, .9), .025); L = funde(L, cone(P, (.163, .48, .385), (.16, .24, .38), .015, .017), .015); L = funde(L, cone(P, (.16, .205, .405), (.16, .19, .4), .041, .038), .02); L = funde(L, cone(P, (.16, .18, .41), (.16, .1, .46), .034, .038), .02)
    d = funde(d, L, .055)
    # pernas de trás
    T = cone(P, (.14, 1.22, -.62), (.175, .96, -.46), .2, .115, .8); T = funde(T, cone(P, (.12, 1.12, -.82), (.165, .84, -.62), .135, .075, .85), .06); T = funde(T, cone(P, (.178, .95, -.46), (.166, .64, -.74), .1, .05, .85), .05); T = funde(T, cone(P, (.166, .72, -.8), (.165, .63, -.855), .018, .022), .03); T = funde(T, cone(P, (.165, .61, -.79), (.165, .54, -.785), .052, .045, .85), .025); T = funde(T, cone(P, (.164, .54, -.78), (.16, .24, -.735), .037, .033, .9), .025); T = funde(T, cone(P, (.164, .56, -.83), (.16, .24, -.765), .017, .017), .015); T = funde(T, cone(P, (.16, .205, -.735), (.16, .19, -.735), .043, .04), .02); T = funde(T, cone(P, (.16, .18, -.725), (.16, .1, -.675), .036, .04), .02)
    return funde(d, T, .06)

def casco(z0, s, n=20):
    """casco com parede inclinada e muralha"""
    A, H, V, I = [(.0, .043), (.012, .0445), (.02, .043), (.098, .062), (.106, .06)], .106, [], []
    for h, r in A:
        for i in range(n): a = 2 * np.pi * i / n; k = r * (1 if np.cos(a) > -.3 else .9); V.append((s * .16 + np.sin(a) * k * .93, H - h, z0 + h * .32 + np.cos(a) * k))
    for j in range(len(A) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; I += [(a, a + n, b), (b, a + n, b + n)]
    c = len(V); V.append((s * .16, 0, z0 + .034)); m = (len(A) - 1) * n
    for i in range(n): I.append((m + i, c, m + (i + 1) % n))
    return np.array(V), np.array(I)

def pesos(V, extra=None):
    """cada ponto segue os ossos mais próximos, com passagem macia"""
    W = np.zeros((len(V), len(OSSOS))); fim = {"corpo": (0, 1.28, -.75), "peito": (0, 1.25, .5), "pescoco1": (0, 1.76, .84), "pescoco2": (0, 2.0, 1.02), "cabeca": (0, 1.6, 1.5), "cauda3": (0, .5, -1.1)}; filho = {o[1]: o[0] for o in reversed(OSSOS) if o[1]}
    for i, (n, p, j) in enumerate(OSSOS):
        if n.startswith("cauda") or n == "peito" and False: continue
        a = np.array(j, float); b = np.array(fim.get(n) or (JUNTA[NOME[filho[n]]] if n in filho and n[0] in "ft" else (j[0], .02, j[2] + .06)), float); r = {"corpo": .3, "peito": .3, "pescoco1": .15, "pescoco2": .12, "cabeca": .1}.get(n, {"t0": .19, "f1": .085, "t1": .08}.get(n[:2], .04))
        h = np.clip(((V - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.linalg.norm(V - a - h[:, None] * (b - a), axis=1) / r
        if n[0] in "ft": d = np.where(V[:, 0] * j[0] < 0, 9, d + np.clip((V[:, 1] - j[1]) / .13, 0, 9) * (1.2 if n[:2] in ("f1", "t0") else 1))
        W[:, i] = 1 / np.maximum(d, .12) ** 5
    return W

def main(saida):
    h = .0125; g = [np.arange(-.42, .42 + h, h), np.arange(.05, 2.26, h), np.arange(-1.12, 1.64, h)]; P = np.stack(np.meshgrid(*g, indexing="ij"), -1); D = forma(P); V, F, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); V = V + [x[0] for x in g]; F = F[:, ::-1]
    # cabeça e pernas ficam com mais triângulos que a barriga: simplifica em partes iguais de erro
    V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_count=15000, agg=2); V = V.astype(float); e = .004
    def normal(V): N = np.stack([forma(V + np.eye(3)[i] * e) - forma(V - np.eye(3)[i] * e) for i in range(3)], -1); return N / np.linalg.norm(N, axis=1, keepdims=True)
    for _ in range(2): V -= normal(V) * forma(V)[:, None] * .8
    N = normal(V); a = V[F]; fora = np.einsum("ij,ij->i", np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), N[F].mean(1)); print("faces viradas:", (fora < 0).mean()); F = F[:, ::-1] if (fora < 0).mean() > .5 else F
    W = pesos(V); topo = 0.
    # sombra: quanto há de corpo à volta (barato e macio)
    B = gaussian_filter((D < 0).astype(np.float32), 5); amb = map_coordinates(B, ((V + N * .05) - [x[0] for x in g]).T / h, order=1, mode="nearest"); amb = np.clip(1 - amb * 1.25, .35, 1)
    y, z = V[:, 1], V[:, 2]; perna = np.abs(V[:, 0]) > .06; escuro = np.clip((.62 - y) / .2, 0, 1) * perna; foc = np.clip(1 - np.linalg.norm((V - [0, 1.59, 1.5]) * [.7, 1, 1], axis=1) / .13, 0, 1) ** .7; ore = np.clip((y - 2.12) / .08, 0, 1); C = np.stack([np.maximum(escuro, ore * .8), foc, amb], -1)
    Vs, Ns, Fs, Ws, Cs, Us = [V], [N], [F], [W], [C], [np.stack([V[:, 2], V[:, 1]], -1)]; n = len(V); partes = [("pelo", 0, len(F))]
    ini = len(F); nh = 0
    for s, l in ((1, "e"), (-1, "d")):
        for z0, o in ((.455, "f3"), (-.68, "t3")):
            v, f = casco(z0, s); nn = v - [s * .16, .06, z0 + .02]; nn[:, 1] *= .1; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; w = np.zeros((len(v), len(OSSOS))); w[:, NOME[o + l]] = 1; Vs.append(v); Ns.append(nn); Fs.append(f + n); Ws.append(w); Cs.append(np.tile([0, 0, .9], (len(v), 1))); Us.append(v[:, [2, 1]] * 4); n += len(v); nh += len(f)
    partes.append(("casco", ini, nh)); ini += nh; nh = 0
    # crina, topete e cauda: mechas em fitas curvas
    r = np.random.default_rng(5); crista = np.array([(0, 1.585, .4), (0, 1.72, .53), (0, 1.87, .68), (0, 2.0, .83), (0, 2.085, .965), (0, 2.1, 1.05)])
    def cr(t): t = np.clip(t, 0, 1) * (len(crista) - 1); i = min(int(t), len(crista) - 2); return crista[i] + (crista[i + 1] - crista[i]) * (t - i)
    def fita(pts, larg, eixo, osso):
        nonlocal n, nh
        pts = np.array(pts, float); m = len(pts); v, u, nn, f, w = [], [], [], [], []; col = r.random()
        for i, p in enumerate(pts):
            k = i / (m - 1); dirr = pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)]; dirr /= np.linalg.norm(dirr); x = eixo - dirr * (eixo @ dirr); x /= np.linalg.norm(x); no = np.cross(x, dirr); L = larg * (1 - .45 * k)
            for q in (-1, 1): v.append(p + x * q * L / 2); u.append(((q + 1) / 2, .995 * k + .002)); nn.append(no); W1 = np.zeros(len(OSSOS)); [W1.__setitem__(NOME[a], b) for a, b in osso(p, k)]; w.append(W1)
            if i: b = 2 * i; f += [(b - 2, b - 1, b), (b - 1, b + 1, b)]
        Vs.append(np.array(v)); Us.append(np.array(u)); Ns.append(np.array(nn)); Fs.append(np.array(f) + n); Ws.append(np.array(w)); Cs.append(np.tile([col, 0, 1.], (len(v), 1))); n += len(v); nh += len(f)
    def osP(t): return [("peito", max(0, 1 - t * 4)), ("pescoco1", max(0, min(t * 4, 1) - max(0, t * 3 - 1.2))), ("pescoco2", max(0, min(1, t * 3 - 1.2) - max(0, t * 5 - 4))), ("cabeca", max(0, min(1, t * 5 - 4)))]
    for i in range(120):
        t = i / 119 * .95; p = cr(t); s = 1 if r.random() < .82 else -1; c = .2 + .2 * r.random() - .1 * abs(t - .5); pts = [p + (s * (.05 * min(1, k * 5) - .034 + .1 * np.sin(k * 1.35) + .014 * r.random()), .026 + .033 * np.sin(k * 3.1) - c * k ** 1.35, -.02 * k + .02 * r.normal() * k) for k in np.linspace(0, 1, 6)]
        for j, q in enumerate(pts):  # não entra no pescoço
            for _ in range(4):
                d = forma(q[None])[0]
                if d < .012: q[0] += s * (.013 - d)
        fita(pts, .078, np.array([0, .6, .8]), lambda p, k, t=t: osP(t))
    for i in range(12): a = (i - 5.5) / 5.5; pts = [np.array([a * .03 * (1 + k), 2.11 - .19 * k + .02 * np.sin(k * 3), 1.05 + .19 * k ** .8 + .012 * r.random()]) for k in np.linspace(0, 1, 5)]; fita(pts, .045, np.array([1., 0, 0]), lambda p, k: [("cabeca", 1)])
    for i in range(60):
        a = r.random() * 6.28; b = .018 + .05 * r.random(); L = .85 + .12 * r.random(); pts = [np.array([np.sin(a) * b * (1 + 1.3 * np.sin(k * 2.6)), 1.43 - L * k ** 1.12 + .03 * np.sin(k * 3), -.92 - .22 * np.sin(min(1, k * 1.7) * 1.57) + np.cos(a) * b * (1 + 1.1 * np.sin(k * 2.6)) + .05 * k]) for k in np.linspace(0, 1, 8)]
        fita(pts, .08, np.array([np.cos(a), 0, -np.sin(a)]), lambda p, k: [("cauda1", max(0, 1 - k * 2.6)), ("cauda2", max(0, 1 - abs(k * 2.6 - 1))), ("cauda3", max(0, min(1, k * 2.6 - 1)))])
    partes.append(("crina", ini, nh))
    V, N, F, W, C, U = np.concatenate(Vs), np.concatenate(Ns), np.concatenate(Fs), np.concatenate(Ws), np.concatenate(Cs), np.concatenate(Us)
    J = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, J, 1); w = w / w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    # ---- glb
    B, vis, acc = bytearray(), [], []
    def poe(a, tipo, comp, alvo=None, norm=False, mm=False):
        while len(B) % 4: B.append(0)
        x = a.tobytes(); vis.append({"buffer": 0, "byteOffset": len(B), "byteLength": len(x), **({"target": alvo} if alvo else {})}); B.extend(x); o = {"bufferView": len(vis) - 1, "componentType": comp, "count": len(a) if a.ndim > 1 or tipo == "SCALAR" else 0, "type": tipo}
        if norm: o["normalized"] = True
        if mm: o["min"], o["max"] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(o); return len(acc) - 1
    f4 = np.float32; at = {"POSITION": poe(V.astype(f4), "VEC3", 5126, 34962, mm=True), "NORMAL": poe(np.c_[np.round(N * 127), np.zeros(len(N))].astype(np.int8), "VEC3", 5120, 34962, True), "TEXCOORD_0": poe(U.astype(f4), "VEC2", 5126, 34962), "COLOR_0": poe(np.c_[np.round(np.clip(C, 0, 1) * 255), np.full(len(C), 255)].astype(np.uint8), "VEC4", 5121, 34962, True), "JOINTS_0": poe(J.astype(np.uint8), "VEC4", 5121, 34962), "WEIGHTS_0": poe(w8.astype(np.uint8), "VEC4", 5121, 34962, True)}; vis[at["NORMAL"]]["byteStride"] = 4
    pr = [{"attributes": at, "indices": poe(F[i:i + c].astype(np.uint16).reshape(-1), "SCALAR", 5123, 34963), "material": m} for m, (_, i, c) in enumerate(partes)]; inv = np.tile(np.eye(4), (len(OSSOS), 1, 1)); inv[:, 3, :3] = -JUNTA; ib = poe(inv.astype(f4).reshape(-1, 16), "MAT4", 5126); assert len(V) < 65536
    nos = [{"name": nm, "translation": (np.array(p) - (JUNTA[NOME[pai]] if pai else 0)).tolist()} for nm, pai, p in OSSOS]
    for i, (_, pai, _) in enumerate(OSSOS):
        if pai: nos[NOME[pai]].setdefault("children", []).append(i)
    nos.append({"name": "malha", "mesh": 0, "skin": 0}); G = {"asset": {"version": "2.0", "generator": "gtabp/ferramentas/fazer_cavalo.py"}, "scene": 0, "scenes": [{"nodes": [0, len(nos) - 1]}], "nodes": nos, "meshes": [{"primitives": pr}], "materials": [{"name": p[0]} for p in partes], "skins": [{"joints": list(range(len(OSSOS))), "inverseBindMatrices": ib, "skeleton": 0}], "accessors": acc, "bufferViews": vis, "buffers": [{"byteLength": len(B)}]}
    j = json.dumps(G, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); B += b"\0" * (-len(B) % 4); open(saida, "wb").write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(B), 0x004E4942) + B); print("pontos", len(V), "faces", len(F), [(p[0], p[2]) for p in partes])
main(sys.argv[1])
