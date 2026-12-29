#!/usr/bin/env python3
"""Fecha uma versão: faz a página caixa_de_jogos_vDDMMAAHHMM.html com o importmap de todos os arquivos (arquivo novo entra sozinho),
o index.html daqui e o link do index.html da raiz. Uso: python3 ferramentas/versao.py [DDMMAAHHMM]"""
import datetime, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
v = sys.argv[1] if len(sys.argv) > 1 else (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).strftime('%d%m%y%H%M')
mapa = {'three': f'./lib/tres.min.js?v={v}'}
for pasta in ('nucleo', 'pecas', 'ambientes'):
    for a in sorted((R / pasta).rglob('*.js')):
        nome = 'cj/' + a.relative_to(R / pasta).as_posix()[:-3]
        assert nome not in mapa, 'nome repetido: ' + nome
        mapa[nome] = f'./{a.relative_to(R).as_posix()}?v={v}'
# confere: todo import de um arquivo existe no mapa
for a in [*R.glob('*.js'), *(x for p in ('nucleo', 'pecas', 'ambientes') for x in (R / p).rglob('*.js'))]:
    for n in re.findall(r'from "(cj/[^"]+)"', a.read_text()):
        assert n in mapa, f'{a.name}: {n} não existe'
for velha in R.glob('caixa_de_jogos_v*.html'): velha.unlink()
nome = f'caixa_de_jogos_v{v}.html'
(R / nome).write_text((R / 'ferramentas/pagina.html').read_text().replace('@@MAPA@@', json.dumps({'imports': mapa}, indent=1, ensure_ascii=False)).replace('@@V@@', v))
(R / 'index.html').write_text(f'<!DOCTYPE html>\n<html lang="pt-BR"><!-- endereço fixo: leva à versão mais nova -->\n<head><meta charset="UTF-8"><title>Caixa de Jogos</title><meta http-equiv="refresh" content="0;url={nome}"><script>location.replace("{nome}" + location.search + location.hash)</script></head>\n<body><a href="{nome}">Abrir a Caixa de Jogos</a></body></html>\n')
i = R.parent / 'index.html'; s = i.read_text(); li = f'<li><a href="caixa-de-jogos/{nome}"><b>Caixa de Jogos</b><span>Versão {v[:2]}/{v[2:4]}/{v[4:6]}, {v[6:8]}:{v[8:]}</span></a></li>'
s2 = re.sub(r'<li><a href="caixa-de-jogos/.*?</li>', li, s) if 'caixa-de-jogos/' in s else s.replace('<h2>Jogos VR</h2>\n<ul>\n', '<h2>Jogos VR</h2>\n<ul>\n' + li + '\n')
i.write_text(s2); print(nome, len(mapa), 'arquivos')
