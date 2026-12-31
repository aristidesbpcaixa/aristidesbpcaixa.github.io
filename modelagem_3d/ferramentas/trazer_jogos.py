#!/usr/bin/env python3
"""Copia do abpvr os jogos e as armas que abrem aqui (Caixa.js), sem mudar nenhuma letra, e escreve jogos/mapa.json. Rodar de novo só para trazer uma versão mais nova. Uso: python3 ferramentas/trazer_jogos.py"""
import json, re, shutil
from pathlib import Path
R = Path(__file__).resolve().parent.parent; A = R.parent / 'abpvr'; D = R / 'jogos'
pagina = next(A.glob('abpvr_v*.html')).read_text(); M = json.loads(re.search(r'<script type="importmap">(.*?)</script>', pagina, re.S)[1])['imports']
fila = ['abpvr/Som', 'abpvr/dama/Dama', 'abpvr/xadrez/Xadrez', 'abpvr/sinuca/Sinuca', 'abpvr/boliche/Boliche', 'abpvr/basquete/Basquete', *['abpvr/armas/' + n for n in ['pistola', 'revolver', 'escopeta', 'metralhadora', 'fuzil']]]; feito = {}
shutil.rmtree(D, ignore_errors=True)
while fila:
    e = fila.pop()
    if e in feito: continue
    rel = M[e].split('?')[0].removeprefix('./'); p = D / rel; p.parent.mkdir(parents=True, exist_ok=True); shutil.copy(A / rel, p); feito[e] = 'jogos/' + rel
    t = p.read_text(); fila += [x for x in re.findall(r'(?:from |import |import\(|resolve\()\s*"(abpvr/[^"]+)"', t)]
S = D / 'modelos/sons'; shutil.copytree(A / 'modelos/sons', S)  # Som.js procura aqui
(D / 'mapa.json').write_text(json.dumps(dict(sorted(feito.items())), indent=1)); print(len(feito), 'arquivos,', sum((R / f).stat().st_size for f in feito.values()) // 1024, 'KB'); print(list(feito))
