#!/usr/bin/env python3
"""Fecha uma versão: refaz o mapa de endereços, troca o nome da página, o index.html daqui e o link na raiz. Uso: python3 ferramentas/versao.py [DDMMAAHHMM]"""
import datetime, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
v = next((x for x in sys.argv[1:] if x.isdigit()), None) or (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).strftime('%d%m%y%H%M')
mapa = {'three': './lib/tres.min.js', 'modelagem/GLTFExporter': './lib/GLTFExporter.js'}
for a in sorted([*R.glob('*.js'), *R.glob('corpo/*.js'), *R.glob('roupas/*.js'), *R.glob('movimentos/*.js')]): mapa['modelagem/' + ('movimentos' if a.parent.name == 'movimentos' else a.stem)] = './' + a.relative_to(R).as_posix()
for a in sorted(R.glob('ia/*.js')): mapa['modelagem/ia/' + a.stem] = './' + a.relative_to(R).as_posix()
for a in [*R.glob('*.js'), *R.glob('corpo/*.js'), *R.glob('roupas/*.js'), *R.glob('movimentos/*.js'), *R.glob('ia/*.js')]:
    for i in re.findall(r'(?:from |import\(|import )\s*"([^"]+)"', a.read_text()): assert i in mapa or i.startswith('abpvr/'), f'{a.name}: {i} não existe'
J = R / 'jogos/mapa.json'  # jogos copiados do abpvr (trazer_jogos.py)
if J.exists(): mapa |= {'three-base': './lib/tres.min.js', **{k: './' + x for k, x in json.loads(J.read_text()).items()}}
velha = next(R.glob('modelagem_3d_v*.html')); vv = velha.stem.split('_v')[1]; h = velha.read_text()
h = re.sub(r'(<script type="importmap">\n).*?(\n</script>)', lambda m: m[1] + json.dumps({'imports': {k: f'{x}?v={v}' for k, x in mapa.items()}, 'scopes': {'./jogos/': {'three': f'./jogos/nucleo/tres.js?v={v}'}}}, indent=1) + m[2], h, flags=re.S).replace(vv, v)
velha.unlink(); nome = f'modelagem_3d_v{v}.html'; (R / nome).write_text(h)
i = R / 'index.html'; i.write_text(re.sub(r'modelagem_3d_v\d+\.html', nome, i.read_text()))
i = R.parent / 'index.html'; s = i.read_text(); li = f'<li><a href="modelagem_3d/{nome}"><b>ABP MODELAGEM 3D</b><span>Versão {v[:2]}/{v[2:4]}/{v[4:6]}, {v[6:8]}:{v[8:]}</span></a></li>'
s = re.sub(r'<li><a href="modelagem_3d/.*?</li>', li, s) if 'href="modelagem_3d/' in s else s.replace('<h2>Jogos VR</h2>', '<h2>Modelagem</h2>\n<ul>\n' + li + '\n</ul>\n\n<h2>Jogos VR</h2>'); i.write_text(s); print(nome)
