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
        ('r.xr.setReferenceSpaceType("local-floor");', ''), ('this.cenario = new Cenario(this)', 'this.cenario = new (this.Cenario || Cenario)(this)'), ('b.animar(dt, this.t); } catch (e) { this.quebrou(b, e); }', 'if (!b.dorme || b.ocupado) b.animar(dt, this.t); } catch (e) { this.quebrou(b, e); }'), ('JSON.stringify({ v: 3, guardados', 'JSON.stringify({ v: 3, castelo: 1, guardados'), ('d.blocos : []).slice(0, 40)', 'd.blocos : []).slice(0, 80)'), ('if (!b) return this.jogador.ir(new Vector3(0, 0, 1.5), 0);', 'if (!b) b = this.bau;'), ('this.controles.ligar(r.domElement)', 'this.controles.ligar(gid("tela"))'), ('const tam = () => { if (r.xr.isPresenting) return;', 'const tam = () => { if (r.xr.isPresenting || !this.ativo) return;'),
        ('xr.addEventListener("sessionstart", () => { if', 'xr.addEventListener("sessionstart", this.abriuVR = () => { if (!this.ativo) return; if'), ('xr.addEventListener("sessionend", () => { if', 'xr.addEventListener("sessionend", this.fechouVR = () => { if (!this.ativo || !this.emVR) return; if')],
    # o castelo: o cenário é o daqui, bloco do outro lado da porta descansa, e cabem mais coisas no mapa
    'nucleo/Amigos.js': [('title: "abpvr"', 'title: "Modelagem 3D"'), ('J.blocos.length > 34', 'J.blocos.length > 70')],
    # a corrida é na pista em volta do castelo (Pista.js)
    'blocos/corrida/Corrida.js': [('H = 9, R = 7.4, LARG = 2.75, L = 4 * H + 2 * PI * R, VOLTAS = 3, GRADE = -2.4, S0 = H * .55,', 'LARG = 2.85, VOLTAS = 2, GRADE = -2.6,'), ('import { fardo, palha }', 'import { L, ponto, acha, S0, CENOURAS, LAMA, CHEGA } from "modelagem/Pista"; import { fardo, palha }'), ('function cenoura()', 'export function cenoura()'),
        ('static area = { x0: -H - R - 3.7, x1: H + R + 3.7, z0: -R - 3.7, z1: R + 4.6 }', 'static area = { x0: 30.2, x1: 31.6, z0: -4.4, z1: -1.4 }'), ('this.paraMundo(v.set(ponto(S0)[0] - 1.2, 0, R + LARG + 1.2), v)', 'v.set(CHEGA[0], 0, CHEGA[1])'), ('dificil: [1.03, 1] }[this.nivel][i]', 'dificil: [1.03, 1] }[this.nivel][i] + min(.05, this.vitorias * .006)')],
    'nucleo/Controles.js': [('document.pointerLockElement === tela', '!!tela && document.pointerLockElement === tela')],
    'nucleo/Tela.js': [(': "abpvr"; if (tit', ': "Menu do jogo"; if (tit')], 'nucleo/Rede.js': [('"realtime:abpvr-"', '"realtime:modelagem-"')],
    'nucleo/Maos.js': [('h.junta.add(fab.createHandModel(h.junta, "mesh"))', 'h.junta.add(h.luva = fab.createHandModel(h.junta, "mesh"))')],
}
def muda(t, f):
    if f == 'blocos/corrida/Corrida.js':  # saem as contas e as listas do oval
        t = re.sub(r'const volta = s => .*?\n', 'const volta = s => ((s % L) + L) % L, curta = d => d - L * Math.round(d / L), relogio = t => Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0").replace(".", ",");\n', t, count=1); t = re.sub(r'/\* a pista em metros: reta.*?(?=const oval)', '', t, count=1, flags=re.S); t = re.sub(r'const oval = .*?\n', '', t, count=1); t = re.sub(r'const terra = .*?\n', '', t, count=1); t = re.sub(r'    async montar\(\) \{\n.*?\n    \}\n', '', t, count=1, flags=re.S)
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
corpo = re.sub(r'<!--.*?-->\n?', '', re.sub(r'\bid="([\w-]+)"', r'id="j-\1"', corpo), flags=re.S); corpo = re.sub(r'aria-labelledby="([\w-]+)"', r'aria-labelledby="j-\1"', corpo).replace('<h1>abpvr</h1>', '<h1>Modelagem 3D</h1>')
(D / 'tela.js').write_text('/* os botões e janelas do jogo, feitos por ferramentas/trazer_jogos.py a partir da página do abpvr */\nexport const TELA = ' + json.dumps(corpo, ensure_ascii=False) + ';\n'); feito['abpvr/tela'] = 'jogos/tela.js'
(D / 'estilo.css').write_text('/* feito por ferramentas/trazer_jogos.py a partir do estilo.css do abpvr */\n' + estilo((A / 'estilo.css').read_text())); feito['abpvr/ia/Ia'] = 'IaMundo.js'
(D / 'mapa.json').write_text(json.dumps(dict(sorted(feito.items())), indent=1)); print(len(feito), 'arquivos')
