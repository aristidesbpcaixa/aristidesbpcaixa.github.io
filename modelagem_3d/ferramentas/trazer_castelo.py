#!/usr/bin/env python3
"""ABP MODELAGEM 3D — ferramentas/trazer_castelo.py
Copia o castelo e a área de fora da Sala de Magia (../VR) para castelo/, sem mexer nela: abre o jogo de lá num Chrome escondido, deixa ele construir tudo e grava só as peças paradas.
Os móveis dos jogos (pista, telão, cesta, sinuca, mesas, ritmo), o baú e a professora NÃO vêm: quem traz os jogos são os blocos de jogos/.
Sai: castelo/mapa.json (peças, luzes, paredes, pista) · castelo/mapa.bin (gzip) · terreno.webp · quadro.webp · letreiros.webp
Uso: python3 ferramentas/trazer_castelo.py     (precisa de playwright e do Chrome)"""
import asyncio, base64, functools, gzip, http.server, json, os, struct, threading
from playwright.async_api import async_playwright
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAIZ = os.path.dirname(AQUI); SAI = os.path.join(AQUI, "castelo")
class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
# troca só na cópia que o Chrome recebe
TROCAS = {
    "mod_01_nucleo.js": [("const b = new B(); f(b);", "const b = new B(); f(b); const G = { v: b.v, i: b.i };"), ("return { vao, n: b.i.length, bufs: [bv, bi] };", "return { vao, n: b.i.length, bufs: [bv, bi], G };")],
    "mod_23_salao.js": [("boliche(b); cinema(b); basquete(b); sinuca(b); dama(b); bau(b);", "for (const x of [1.5, 5.3]) { FER(b).lathe([x, 2.3, 5.4], Y, [[0, .24], [.1, .16], [.2, .03]], 12); b.mat(0xffc878, .5, 0, 0, 1).ball([x, 2.31, 5.4], .06, 10); corrente(b, [x, 2.5, 5.4], [x, 3.4, 5.4], 14); FER(b).cyl([x, 3.4, 5.4], [x, 7.4, 5.4], .009, .009, 5, 0); }"), (" ritmo(b); aparencia(b);", " aparencia(b);")],
    "mod_41_fora.js": [("tex = JM.canvasTex(pintar())", "tela_ = JM.terreno_ = pintar(), tex = JM.canvasTex(tela_)"),
        # clareiras para os jogos que a Sala não tinha: estande e roda-gigante [x0, x1, z0, z1]
        ("const grade = new Map(), chave", "for (const [a, b, c, d] of [[-29.6, -20.6, -9, 12], [17, 28.5, 17, 28.5]]) for (let i = ARVORES.length - 1; i >= 0; i--) { const t = ARVORES[i], f = t.r * .8; if (t.x > a - f && t.x < b + f && t.z > c - f && t.z < d + f) ARVORES.splice(i, 1); } const grade = new Map(), chave")],
    "mod_38_letreiros.js": [("LETREIROS.forEach(([t], i) => JM.tabuleta", "JM.letreiros_ = c; LETREIROS.forEach(([t], i) => JM.tabuleta")],
}
FORA = ["quadra", "castelo fora", "goblins", "lobos", "esqueletos", "golem", "mina", "lago", "fonte", "jardim", "estábulo", "horizonte", "coleta"]; DENTRO = ["castelo", "moveis salao", "luminaria", "porta", "letreiros"]
LER = """([D,F]) => { const o = []; for (const it of JM.cena) { const n = it.nome; if (!it.mesh.G || !(it.cen === 'salao' ? D : it.cen === 'fora' ? F : []).includes(n)) continue; const v = it.mesh.G.v, m = it.M, r = new Float32Array(v); for (let i = 0; i < r.length; i += 15) { const [x, y, z, a, b, c] = r.subarray(i, i + 6); for (let k = 0; k < 3; k++) { r[i + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]; r[i + 3 + k] = m[k] * a + m[4 + k] * b + m[8 + k] * c; } }
  const b64 = a => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }; o.push({ n, cen: it.cen, v: b64(r), i: b64(new Uint32Array(it.mesh.G.i)) }); } return o; }"""
DADOS = """() => { const g = new Set(), S = JM.castelo.SALAS.fora; for (let x = -60; x <= 60; x += 6) for (let z = -60; z <= 60; z += 6) for (const r of S.perto(x, z)) g.add(r); const t = (l, f) => l.map(r => [r[0] + f, r[2] - f, r[1] + f, r[3] - f].map(n => +n.toFixed(2)));
  return { luzes: JM.salas.salao.luzes.map(l => ({ p: l.p, c: l.c })), salao: t(JM.salas.salao.chao, .2), fora: t([...JM.fora.chao, ...g], .25), pista: JM.fora.PISTA.map(p => p.map(n => +n.toFixed(2))), coleta: JM.coleta.ONDE.map(o => [o.t, o.x, o.z, o.y]) }; }"""
IMAGEM = "([k, w, h, q]) => { const o = k === 'quadro' ? JM.quadroCanvas : JM[k + '_'], c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(o, 0, 0, w, h); return c.toDataURL('image/webp', q).split(',')[1]; }"
def dentro(v, a, b): return max(a, min(b, v))
def junta(p, unidade):
    """15 números por ponto -> 20 bytes: x y z (int16) · reserva · normal + aspereza · cor + metal · textura, brilho, u, v"""
    v = struct.unpack("<%df" % (len(p["v"]) // 4), p["v"]); n = len(v) // 15; idx = struct.unpack("<%dI" % (len(p["i"]) // 4), p["i"]); vistos, pos, no, cor, mt, uv, novo = {}, [], [], [], [], [], []
    for k in range(n):
        q = v[k * 15:k * 15 + 15]; t = int(q[11] + .5); c = [int(dentro(x, 0, 1) ** (1 / 2.2) * 255 + .5) for x in q[6:9]]; m = (q[3] ** 2 + q[4] ** 2 + q[5] ** 2) ** .5 or 1
        o = (*[int(dentro(round(x * unidade), -32767, 32767)) for x in q[:3]], *[int(round(x / m * 127)) for x in q[3:6]], *c, int(dentro(q[9], 0, 1) * 255), int(dentro(q[10], 0, 1) * 255), t, int(dentro(q[12] / 2, 0, 1) * 255), *([int(dentro(round(x * 8192), -32767, 32767)) for x in q[13:15]] if t in (7, 15) else (0, 0)))
        if o not in vistos: vistos[o] = len(pos); pos.append(o)
        novo.append(vistos[o])
    N = len(pos); b = b"".join([struct.pack("<%dh" % (4 * N), *[x for o in pos for x in (*o[:3], 0)]), struct.pack("<%db" % (4 * N), *[x for o in pos for x in (*o[3:6], 0)]), struct.pack("<%dB" % (4 * N), *[x for o in pos for x in (*o[6:9], 255)]), struct.pack("<%dB" % (4 * N), *[x for o in pos for x in o[9:13]]), struct.pack("<%dh" % (2 * N), *[x for o in pos for x in o[13:15]])])
    tri = [t for k in range(0, len(idx), 3) for t in (lambda a: a if len(set(a)) == 3 else ())([novo[j] for j in idx[k:k + 3]])]; b += struct.pack("<%dI" % len(tri), *tri); return b, N, len(tri)
async def main():
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Mudo, directory=RAIZ)); threading.Thread(target=s.serve_forever, daemon=True).start(); pag = next(f for f in sorted(os.listdir(RAIZ + "/VR"), reverse=True) if f.startswith("sala_de_magia_v")); os.makedirs(SAI, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = await b.new_page()
        for nome, l in TROCAS.items():
            def faz(l, nome):
                async def rota(r):
                    x = await r.fetch(); t = await x.text()
                    for a, c in l:
                        assert a in t, (nome, a[:60]); t = t.replace(a, c)
                    await r.fulfill(response=x, body=t)
                return rota
            await g.route("**/" + nome + "*", faz(l, nome))
        await g.goto("http://127.0.0.1:%d/VR/%s" % (s.server_port, pag)); await g.wait_for_function("()=>!document.body.classList.contains('carregando')", timeout=240000); pecas = await g.evaluate(LER, [DENTRO, FORA]); d = await g.evaluate(DADOS)
        for k, w, h, q in (("terreno", 2048, 2048, .8), ("quadro", 1024, 512, .8), ("letreiros", 512, 768, .85)): open(SAI + "/" + k + ".webp", "wb").write(base64.b64decode(await g.evaluate(IMAGEM, [k, w, h, q])))
        await b.close()
    bruto, lista = b"", []
    for p in pecas:
        for k in "vi": p[k] = base64.b64decode(p[k])
        u = 200 if p["n"] == "horizonte" else 500 if p["cen"] == "fora" else 2500; x, n, t = junta(p, u); lista.append({"nome": p["n"], "onde": p["cen"], "un": u, "em": len(bruto), "n": n, "t": t}); bruto += x
    json.dump({"pecas": lista, **d}, open(SAI + "/mapa.json", "w"), ensure_ascii=False, separators=(",", ":")); open(SAI + "/mapa.bin", "wb").write(gzip.compress(bruto, 9, mtime=0)); print(len(lista), "peças,", sum(p["t"] // 3 for p in lista), "triângulos,", os.path.getsize(SAI + "/mapa.bin") // 1024, "kB")
asyncio.run(main())
