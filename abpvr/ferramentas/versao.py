#!/usr/bin/env python3
"""Confere e fecha uma versão do abpvr. Uso: python3 ferramentas/versao.py [DDMMAAHHMM]   (só conferir: --conferir)
  1. ISOLAMENTO: recusa a versão se um bloco usar código de outro bloco. Quem pode usar o quê está em PODE.
  2. Faz o mapa de endereços da página sozinho (arquivo novo entra sem mexer em nada), troca o nome da página, o index.html daqui e o link na raiz."""
import datetime, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
# pasta -> prefixo do nome curto (vazio: abpvr/<caminho>)
PASTAS = {'nucleo': '', 'pecas': '', 'blocos': '', 'comandos': '', 'armas': 'armas/', 'construcoes': 'construcoes/', 'parques': 'parques/', 'roupas': 'roupas/', 'ia': 'ia/'}
# cada pasta só enxerga estas (e, em blocos/ e comandos/, a própria subpasta)
PODE = {'nucleo': {'nucleo', 'pecas'}, 'pecas': {'nucleo', 'pecas'}, 'blocos': {'nucleo', 'pecas'}, 'comandos': {'nucleo', 'pecas', 'construcoes'}, 'armas': {'nucleo', 'pecas'}, 'construcoes': {'nucleo', 'pecas'}, 'parques': set(), 'roupas': {'nucleo', 'pecas'}, 'ia': {'ia'}}
LIBERADO = {('nucleo/Parque.js', 'abpvr/construcoes/placa'), ('blocos/atelie/Atelie.js', 'abpvr/ia/Ia')}
mapa, dono = {'three-base': './lib/tres.min.js', 'three': './nucleo/tres.js'}, {}
for p, pre in PASTAS.items():
    for a in sorted((R / p).rglob('*.js')):
        if a.name == 'tres.js' or a.parent.name == 'voz': continue
        n = 'abpvr/' + pre + a.relative_to(R / p).as_posix()[:-3]
        assert n not in mapa, 'nome repetido: ' + n
        mapa[n] = './' + a.relative_to(R).as_posix(); dono[n] = a
ruim = []
for n, a in dono.items():
    p, *resto = a.relative_to(R).parts; f = a.relative_to(R).as_posix()
    for i in re.findall(r'(?:from |import\()\s*"([^"]+)"', a.read_text()):
        if not i.startswith('abpvr/') or i.endswith('/'): continue
        if i not in dono: ruim.append(f'{f}: {i} não existe'); continue
        q, *r2 = dono[i].relative_to(R).parts
        if q in PODE[p] or (f, i) in LIBERADO or q == p and len(resto) > 1 and len(r2) > 1 and resto[0] == r2[0]: continue
        ruim.append(f'{f} usa {i}: um bloco não pode depender de outro. O que é dos dois vai para pecas/')
if ruim: raise SystemExit('VERSÃO RECUSADA\n' + '\n'.join(ruim))
print('isolamento ok:', len(dono), 'arquivos')
if '--conferir' in sys.argv: sys.exit()
v = next((x for x in sys.argv[1:] if x.isdigit()), None) or (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).strftime('%d%m%y%H%M')
velha = next(R.glob('abpvr_v*.html')); h = velha.read_text(); vv = velha.stem.split('_v')[1]
h = re.sub(r'(<script type="importmap">\n).*?(\n</script>)', lambda m: m[1] + json.dumps({'imports': {k: f'{x}?v={v}' for k, x in mapa.items()}}, indent=1, ensure_ascii=False) + m[2], h, flags=re.S).replace(vv, v)
velha.unlink(); nome = f'abpvr_v{v}.html'; (R / nome).write_text(h)
i = R / 'index.html'; i.write_text(re.sub(r'abpvr_v\d+\.html', nome, i.read_text()))
i = R.parent / 'index.html'; i.write_text(re.sub(r'<li><a href="abpvr/.*?</li>', f'<li><a href="abpvr/{nome}"><b>abpvr</b><span>Versão {v[:2]}/{v[2:4]}/{v[4:6]}, {v[6:8]}:{v[8:]}</span></a></li>', i.read_text()))
print(nome)
