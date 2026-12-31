#!/usr/bin/env python3
"""Traz do abpvr o motor inteiro com TODOS os jogos, armas, roupas e parques para jogos/, e escreve jogos/mapa.json. Só lê o abpvr; rodar de novo quando ele tiver novidade. Uso: python3 ferramentas/trazer_jogos.py
  Nada em jogos/ se edita à mão: a próxima cópia apaga. O que é daqui fica em Mundo.js (que herda de Jogo.js) e em TROCAS, abaixo.
  O que muda na cópia, para os dois conviverem na mesma página e no mesmo aparelho:
    1. os botões da tela do jogo ganham "j-" no nome (id) e moram em #mundo, que faz o papel de <body>; tela.js e estilo.css saem prontos da página do abpvr
    2. o que fica guardado no aparelho e a sala de amigos têm nome próprio (o do abpvr não é mexido; Guardado.js copia uma vez)
    3. a IA é a daqui (IaMundo.js), e o desenho usa o mesmo renderizador do criador"""
import json, re, shutil
from pathlib import Path
R = Path(__file__).resolve().parent.parent; A = R.parent / 'abpvr'; D = R / 'jogos'
PASTAS = ['nucleo', 'pecas', 'blocos', 'comandos', 'armas', 'construcoes', 'parques', 'roupas']
pagina = next(A.glob('abpvr_v*.html')).read_text(); M = json.loads(re.search(r'<script type="importmap">(.*?)</script>', pagina, re.S)[1])['imports']
corpo = re.search(r'(<div id="topo">.*?)<div id="carga">', pagina, re.S)[1]; IDS = [i for i in re.findall(r'\bid="([\w-]+)"', corpo)] + ['tv-lista', 'tela']
um = '(' + '|'.join(sorted(map(re.escape, IDS), key=len, reverse=True)) + r')(?![\w-])'
# arquivo -> [(como está no abpvr, como fica aqui)]. Se o abpvr mudar e o trecho sumir, a cópia para e avisa
TROCAS = {
    'nucleo/Jogo.js': [('new WebGLRenderer({ canvas: gid("tela"), antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!window.TESTE })', 'this.desenhista'),
        ('r.xr.setReferenceSpaceType("local-floor");', ''), ('this.controles.ligar(r.domElement)', 'this.controles.ligar(gid("tela"))'), ('const tam = () => { if (r.xr.isPresenting) return;', 'const tam = () => { if (r.xr.isPresenting || !this.ativo) return;'),
        ('xr.addEventListener("sessionstart", () => { if', 'xr.addEventListener("sessionstart", this.abriuVR = () => { if (!this.ativo) return; if'), ('xr.addEventListener("sessionend", () => { if', 'xr.addEventListener("sessionend", this.fechouVR = () => { if (!this.ativo || !this.emVR) return; if')],
    'nucleo/Controles.js': [('document.pointerLockElement === tela', '!!tela && document.pointerLockElement === tela')],
    'nucleo/Tela.js': [(': "abpvr"; if (tit', ': "Menu do jogo"; if (tit')], 'nucleo/Amigos.js': [('title: "abpvr"', 'title: "ABP MODELAGEM 3D"')], 'nucleo/Rede.js': [('"realtime:abpvr-"', '"realtime:modelagem-"')],
    'nucleo/Maos.js': [('h.junta.add(fab.createHandModel(h.junta, "mesh"))', 'h.junta.add(h.luva = fab.createHandModel(h.junta, "mesh"))')],
}
def muda(t, f):
    for a, b in TROCAS.get(f, []): assert t.count(a) == 1, f'{f}: o trecho mudou no abpvr: {a[:70]}'; t = t.replace(a, b)
    t = t.replace('"modelos/', '"jogos/modelos/')  # endereços contados da página
    t = t.replace('document.getElementById(i)', 'document.getElementById("j-" + i)').replace('document.body', 'document.getElementById("mundo")')
    t = re.sub(r'getElementById\("' + um + r'"\)', r'getElementById("j-\1")', t)
    t = re.sub(r'(?<=["\' >,])#' + um + r'(?=[^"\n]*")', r'#j-\1', t)                       # "#painel section"
    t = re.sub(r'(\.id\s*(?:=|===|!==)\s*")' + um + '"', r'\1j-\2"', t)
    return re.sub(r'"abpvr_(parque|armas|amigos|eu|npcs|tela|criacoes|graficos)"', r'"modelagem_jogo_\1"', t)
def estilo(t):
    """cada regra só vale dentro de #mundo; as classes que o jogo põe no <body> passam a ser dele"""
    DELE = r'(?:cel|pc|vr|partida|livre|armado|entrada|lateral|com-ia|teclando|sem-ajuda|preso|acao|levando)\b'
    def sel(s):
        s = re.sub('#' + um, r'#j-\1', s.strip())
        W = ':where(#mundo)'  # :where não aumenta a força da regra: a ordem entre elas continua a do abpvr
        if s in (':root', 'html', 'body'): return '#mundo'
        if re.match(r'body\b', s): return W + s[4:]
        return W + ('' if re.match(r'\.' + DELE, s) else ' ') + s
    def lista(s):  # vírgulas fora de parênteses
        l, n, a = [], 0, ''
        for c in s:
            n += (c == '(') - (c == ')')
            if c == ',' and not n: l.append(a); a = ''
            else: a += c
        return ','.join(dict.fromkeys(sel(x) for x in l + [a]))
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); fim, i = '', 0
    while i < len(t):
        j = t.find('{', i)
        if j < 0: break
        s = t[i:j].strip()
        while s.startswith('}'): fim += '}\n'; s = s[1:].strip()
        if s.startswith('@'): fim += s + '{\n'; i = j + 1; continue
        k = t.index('}', j); fim += lista(s) + t[j:k + 1] + '\n'; i = k + 1
    return fim + '}\n' * t[i:].count('}')
shutil.rmtree(D, ignore_errors=True); feito = {}
for n, e in M.items():
    rel = e.split('?')[0].removeprefix('./')
    if rel.split('/')[0] not in PASTAS: continue
    p = D / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(muda((A / rel).read_text(), rel))
    if n != 'three': feito[n] = 'jogos/' + rel
for a in [x for q in PASTAS for x in (A / q).rglob('*') if x.is_file() and x.suffix not in ('.js', '.py', '.md')]: p = D / a.relative_to(A); p.parent.mkdir(parents=True, exist_ok=True); shutil.copy(a, p)
shutil.copytree(A / 'modelos', D / 'modelos')
shutil.copy(A / 'lib/LICENCAS.txt', D / 'LICENCAS.txt')
corpo = re.sub(r'<!--.*?-->\n?', '', re.sub(r'\bid="([\w-]+)"', r'id="j-\1"', corpo), flags=re.S); corpo = re.sub(r'aria-labelledby="([\w-]+)"', r'aria-labelledby="j-\1"', corpo).replace('<h1>abpvr</h1>', '<h1>ABP MODELAGEM 3D</h1>')
(D / 'tela.js').write_text('/* os botões e janelas do jogo, feitos por ferramentas/trazer_jogos.py a partir da página do abpvr */\nexport const TELA = ' + json.dumps(corpo, ensure_ascii=False) + ';\n'); feito['abpvr/tela'] = 'jogos/tela.js'
(D / 'estilo.css').write_text('/* feito por ferramentas/trazer_jogos.py a partir do estilo.css do abpvr */\n' + estilo((A / 'estilo.css').read_text())); feito['abpvr/ia/Ia'] = 'IaMundo.js'
(D / 'mapa.json').write_text(json.dumps(dict(sorted(feito.items())), indent=1)); print(len(feito), 'arquivos')
