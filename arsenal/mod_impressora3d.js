/*
==============================================
🖨️ MOD: IMPRESSORA 3D GIGANTE
==============================================

Este arquivo é um mod do Arsenal de
ferramentas. Ele transforma o galpão inteiro
em uma impressora 3D.

🎯 PARA QUE SERVE
Você faz um modelo 3D em um aplicativo de
celular, envia o arquivo e a máquina imprime
dentro do jogo. Pode ser pequeno, para pegar
na mão, ou gigante, como um dinossauro.

🕹️ COMO USAR
1. No aplicativo de 3D, salve o modelo em STL,
   OBJ ou GLB.
2. No jogo, passe pela porta e toque no painel
   da máquina.
3. Toque em Enviar arquivo.
4. Escolha o tamanho e a cor.
5. Toque em Imprimir.
6. A miniatura fica guardada no baú.

No VR não dá para enviar arquivo. Envie antes
de entrar, no mesmo aparelho. Dentro do VR,
use os quatro botões do painel.

🔌 COMO ELE SE LIGA NO JOGO
No fim da página do Arsenal há uma linha que
abre este arquivo. Aqui, a seção 12 chama
ARSENAL.ligarMod. Sem este arquivo, o jogo
continua funcionando.

⚠️ CUIDADOS
> O baú fica guardado só neste aparelho.
  Limpar os dados do navegador apaga tudo.
> Cabem 8 itens no baú.
> Modelo muito pesado é simplificado.
> GLB compactado (Draco) não abre.
> O modelo entra parado, sem movimento.

==============================================
🟩 QUERO MUDAR... VOU PARA...
==============================================

Tudo isto está na seção 1, AJUSTES:

⏱️ Tempo da impressão: TEMPO
📏 Tamanhos: TAMANHOS
🎨 Cores do filamento: CORES
🧱 Número de camadas: CAMADAS
⚖️ Limites de peso: LIMITE
🦖 O dinossauro: função exemplo

==============================================
🗺️ MAPA DAS FUNÇÕES
==============================================

🟩 pode mudar   🟨 cuidado   🟥 base

Para achar uma função, copie a linha do código
e procure no arquivo.

==============================================
🟦 SEÇÃO 3: LER ARQUIVOS 🟦

🟨 1. lerArquivo
async function lerArquivo
   [Serve para]: receber o arquivo e escolher
   o leitor certo.

🟥 2. erro
const erro =
   [Serve para]: criar uma mensagem de erro
   fácil de entender.

🟥 3. lerSTL
function lerSTL
   [Serve para]: ler arquivo STL: uma lista de
   triângulos.

🟥 4. lerOBJ
function lerOBJ
   [Serve para]: ler arquivo OBJ: pontos e
   faces.

🟥 5. lerGLB
async function lerGLB
   [Serve para]: ler arquivo GLB: formas,
   cores e pintura.


==============================================
🟦 SEÇÃO 4: PREPARAR O MODELO 🟦

🟥 6. medir
function medir
   [Serve para]: achar largura, altura e
   profundidade.

🟥 7. girarModelo
function girarModelo
   [Serve para]: girar o modelo um quarto de
   volta.

🟥 8. encaixar
function encaixar
   [Serve para]: pôr o modelo no meio, com o
   pé no chão.

🟥 9. arrumarModelo
function arrumarModelo
   [Serve para]: encaixar e simplificar o
   modelo que chegou.

🟥 10. simplificar
function simplificar
   [Serve para]: tirar triângulos de um modelo
   pesado.

🟥 11. versao
const versao =
   [Serve para]: guardar cópias mais leves do
   modelo.

🟥 12. linear
const linear =
   [Serve para]: trocar a cor para a conta de
   luz do jogo.

🟥 13. corHex
const corHex =
   [Serve para]: separar a cor em vermelho,
   verde e azul.

🟥 14. costurar
function costurar
   [Serve para]: juntar os triângulos e alisar
   as curvas.

🟥 15. malha
function malha
   [Serve para]: mandar os pontos para a placa
   de vídeo.

🟥 16. apagarMalha
const apagarMalha =
   [Serve para]: liberar a memória do que não
   se usa mais.


==============================================
🟦 SEÇÃO 5: FATIAR 🟦

🟥 17. fatiar
function fatiar
   [Serve para]: cortar a peça em camadas e
   achar o caminho do bico.


==============================================
🟦 SEÇÃO 6: IMPRIMIR 🟦

🟨 18. encaixeNaMesa
function encaixeNaMesa
   [Serve para]: calcular o tamanho e o lugar
   da peça na mesa.

🟥 19. espera
const espera =
   [Serve para]: esperar um tempinho.

🟥 20. ocupada
const ocupada =
   [Serve para]: saber se a máquina está
   trabalhando.

🟨 21. imprimir
async function imprimir
   [Serve para]: começar a impressão.

🟨 22. pular
const pular =
   [Serve para]: terminar a impressão na hora.

🟨 23. limparMesa
function limparMesa
   [Serve para]: tirar a peça grande da mesa.

🟨 24. terminar
function terminar
   [Serve para]: mostrar a peça pronta e
   guardar no baú.

🟥 25. marcarPes
function marcarPes
   [Serve para]: marcar onde a peça encosta
   perto do chão.

🟥 26. ocupado
const ocupado =
   [Serve para]: saber se um ponto do chão
   está ocupado.

🟥 27. desvia
function desvia
   [Serve para]: não deixar você atravessar a
   peça.

🟨 28. quadro
function quadro
   [Serve para]: mover a máquina, muitas vezes
   por segundo.


==============================================
🟦 SEÇÃO 7: BAÚ 🟦

🟨 29. criarItem
function criarItem
   [Serve para]: criar a miniatura que mora no
   baú.

🟨 30. apagarItem
function apagarItem
   [Serve para]: tirar um item do baú para
   sempre.

🟥 31. banco
const banco =
   [Serve para]: abrir o banco de dados só
   deste mod.

🟥 32. salvar
const salvar =
   [Serve para]: guardar um item no aparelho.

🟥 33. carregarBau
async function carregarBau
   [Serve para]: trazer os itens guardados ao
   abrir o jogo.


==============================================
🟦 SEÇÃO 8: DESENHO DA MÁQUINA 🟦

🟩 34. desenharFixo
function desenharFixo
   [Serve para]: desenhar o quadrado do centro,
   o rolo e o painel, colados na parede.

🟩 35. desenharQuadro
function desenharQuadro
   [Serve para]: desenhar o quadro que sobe e
   desce.

🟩 36. desenharPonte
function desenharPonte
   [Serve para]: desenhar a ponte amarela.

🟩 37. desenharCarro
function desenharCarro
   [Serve para]: desenhar o carro com o bico
   quente.

🟩 38. trocarCarretel
function trocarCarretel
   [Serve para]: desenhar o rolo gigante na
   cor escolhida.

🟨 39. criar
function criar
   [Serve para]: criar tudo uma vez, quando o
   jogo abre.

🟥 40. pecas
function pecas
   [Serve para]: dizer ao motor o que desenhar
   agora.


==============================================
🟦 SEÇÃO 9: PAINEL 3D DA MÁQUINA 🟦

🟩 41. textos
function textos
   [Serve para]: escrever as plaquinhas dos
   botões.

🟩 42. mostrarTela
function mostrarTela
   [Serve para]: escrever na tela do painel.

🟨 43. aviso
const aviso =
   [Serve para]: mostrar um recado para quem
   joga.

🟥 44. fixos
function fixos
   [Serve para]: dizer onde dá para apontar.

🟨 45. usar
function usar
   [Serve para]: fazer o que cada botão manda.

🟥 46. mao
function mao
   [Serve para]: apertar os botões com a mão,
   no VR.


==============================================
🟦 SEÇÃO 10: PAINEL NA TELA 🟦

🟩 47. criarPainel
function criarPainel
   [Serve para]: montar o painel do celular e
   do PC.

🟥 48. el
const el =
   [Serve para]: criar um pedaço da página.

🟨 49. abrirPainel
function abrirPainel
   [Serve para]: abrir o painel.

🟨 50. fecharPainel
function fecharPainel
   [Serve para]: fechar o painel.

🟨 51. escolher
function escolher
   [Serve para]: trocar o modelo que vai ser
   impresso.

🟩 52. desenharEscolhas
function desenharEscolhas
   [Serve para]: mostrar os botões de tamanho
   e cor.

🟩 53. desenharLista
function desenharLista
   [Serve para]: mostrar os itens do baú.

🟨 54. desenharFoto
function desenharFoto
   [Serve para]: desenhar a foto do modelo.


==============================================
🟦 SEÇÃO 11: MODELO DE TESTE: DINOSSAURO 🟦

🟩 55. exemplo
function exemplo
   [Serve para]: montar o dinossauro com tubos
   e bolas.

🟥 56. curva
const curva =
   [Serve para]: fazer uma linha curva entre
   os pontos.

==============================================
São 56 funções. As ajudantes pequenas ficam
dentro da função que usa cada uma.
==============================================
*/
(() => {
'use strict';
if (!window.ARSENAL) return;
const M = window.ARSENAL.motor;
const { gl, B, T, X, Y, Z, Q0, add, sub, mul, norm, cross, dot, clamp, qAxis, trs, mm, mp, LUGARES } = M;
const { PI, sin, cos, abs, min, max, floor, ceil, round, hypot, sqrt } = Math;

/* ============ 1. AJUSTES ============ */
/* tempo da impressão, em segundos */
const TEMPO = 20;
/* o tamanho do galpão manda em tudo: a máquina anda em trilhos presos nas paredes */
const PAREDE = LUGARES.galpao.max[0], FRENTE = LUGARES.galpao.min[2], FUNDO = LUGARES.galpao.max[2], TRILHO = PAREDE - .5, COMPRIDO = FUNDO - FRENTE;
/* mesa: o quadrado do centro, para peças menores. Meio (x, z), largura, profundidade e altura máxima, em metros */
const MESA = { x: 0, z: (FRENTE + FUNDO) / 2, larg: 12, prof: 12, alto: 4.3, chapa: .02 };
/* campo: o piso quase todo, para o tamanho Gigante */
const CAMPO = { larg: PAREDE * 2 - 3, prof: COMPRIDO - 6 }, PARADA_Z = FRENTE + .9;
/* m = tamanho do lado maior, em metros. Gigante = o maior que couber */
const TAMANHOS = [{ nome: 'Na mão', m: .2 }, { nome: '1 metro', m: 1 }, { nome: '3 metros', m: 3 }, { nome: 'Gigante', m: 99 }];
const CORES = [['Laranja', 0xf07a1a], ['Verde', 0x3f9a45], ['Azul', 0x2b6fd0], ['Vermelho', 0xc22a22], ['Branco', 0xe9e6dc], ['Cinza', 0x6d7276]];
/* limites de peso, em triângulos, para não travar o aparelho */
const LIMITE = { peca: 60000, imprimindo: 20000, bau: 8000, arquivoMB: 80 };
const VAGAS = 8;       // quantos itens cabem no baú
const CAMADAS = 90;    // em quantas fatias a peça é impressa
const BANDEJA = .25;   // altura da prateleira dentro do baú

/* ============ 2. ESTADO ============ */
/* modelo = { nome, tri, cor }. tri: 9 números por triângulo. cor: 9 por triângulo, ou null */
const itens = [];      // o que está guardado no baú
let escolhido = null, tamanho = 3, cor = -1, vez = -1;
let maq = { fase: 'parada', t: 0, x: 0, y: 0, z: 0, p: 0 };
let obra = null, peca = null, pes = null, livreAnt = [0, 0], avisoTela = '', ultimoUso = 0, giro = 0, ultimoLugar = '';
let mFixo, mQuadro, mPonte, mCarro, mJato, mCarretel, mBandeja, corCarretel = null;
const ALTURA_PARADA = 4.98, BICO = .6;
const LUGAR_PAINEL = [-2.4, FRENTE + .24], LUGAR_ROLO = [-PAREDE * .66, FRENTE + .5];   /* colados na parede da porta */
const CONSOLE = mm(trs([LUGAR_PAINEL[0], 0, LUGAR_PAINEL[1]]), trs([0, 1.06, .04], qAxis(X, -.75)));
const BOTOES = [['imp_arquivo', -.33], ['imp_tamanho', -.11], ['imp_imprimir', .11], ['imp_pular', .33]];
const mBotao = {};

/* ============ 3. LER ARQUIVOS ============ */
const erro = texto => Object.assign(new Error(texto), { amigavel: true });
/* escolhe o leitor certo olhando o começo do arquivo */
async function lerArquivo(arq) {
  if (arq.size > LIMITE.arquivoMB * 1048576) throw erro('Arquivo grande demais. O limite é ' + LIMITE.arquivoMB + ' MB.');
  const dados = await arq.arrayBuffer(), ext = arq.name.split('.').pop().toLowerCase();
  const inicio = new TextDecoder().decode(new Uint8Array(dados, 0, min(5, dados.byteLength)));
  let m;
  if (inicio.startsWith('glTF')) m = await lerGLB(dados);
  else if (ext === 'stl') m = lerSTL(dados);
  else if (ext === 'obj') m = lerOBJ(new TextDecoder().decode(dados));
  else throw erro('Não conheço o formato .' + ext + '. Use STL, OBJ ou GLB.');
  if (!m.tri.length) throw erro('Não achei nenhuma forma 3D neste arquivo.');
  for (let i = 0; i < m.tri.length; i++) if (!Number.isFinite(m.tri[i])) throw erro('O arquivo está com defeito.');
  m.nome = arq.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Peça';
  /* quem faz STL costuma usar Z para cima. No jogo é Y para cima */
  if (ext === 'stl') girarModelo(m.tri, 'x', -1);
  return arrumarModelo(m);
}
/* STL: lista de triângulos, em números ou em texto */
function lerSTL(dados) {
  const v = new DataView(dados), n = dados.byteLength >= 84 ? v.getUint32(80, true) : -1;
  if (n > 0 && 84 + n * 50 <= dados.byteLength) {
    const tri = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) tri[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true);
    return { tri, cor: null };
  }
  const nums = [];
  for (const a of new TextDecoder().decode(dados).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) nums.push(+a[1], +a[2], +a[3]);
  return { tri: new Float32Array(nums.slice(0, nums.length - nums.length % 9)), cor: null };
}
/* OBJ: "v" são pontos e "f" são faces que ligam os pontos */
function lerOBJ(texto) {
  const pts = [], cs = [], tri = [], cor = [];
  for (const linha of texto.split('\n')) {
    if (linha[0] === 'v' && linha[1] === ' ') {
      const a = linha.trim().split(/\s+/);
      pts.push(+a[1], +a[2], +a[3]);
      if (a.length >= 7) { const n = pts.length / 3 - 1; for (let k = 0; k < 3; k++) cs[n * 3 + k] = clamp(+a[4 + k] * 255, 0, 255); }
    } else if (linha[0] === 'f' && linha[1] === ' ') {
      const ids = linha.trim().split(/\s+/).slice(1).map(s => { const i = parseInt(s); return i < 0 ? pts.length / 3 + i : i - 1; });
      for (let k = 2; k < ids.length; k++) for (const i of [ids[0], ids[k - 1], ids[k]]) {
        tri.push(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
        if (cs.length) cor.push(cs[i * 3] ?? 200, cs[i * 3 + 1] ?? 200, cs[i * 3 + 2] ?? 200);
      }
    }
  }
  return { tri: new Float32Array(tri), cor: cor.length ? new Uint8Array(cor) : null };
}
/* GLB: uma parte de texto (a lista de peças) e uma parte de números */
async function lerGLB(dados) {
  const v = new DataView(dados);
  let js = null, bin = 0, p = 12;
  while (p + 8 <= dados.byteLength) {
    const tam = v.getUint32(p, true), tipo = v.getUint32(p + 4, true);
    if (tipo === 0x4E4F534A) js = JSON.parse(new TextDecoder().decode(new Uint8Array(dados, p + 8, tam)));
    else if (tipo === 0x004E4942) bin = p + 8;
    p += 8 + tam;
  }
  if (!js || !js.meshes) throw erro('Este GLB não tem formas 3D.');
  const presos = (js.extensionsRequired || []).filter(e => /draco|meshopt/i.test(e));
  if (presos.length) throw erro('Este GLB está compactado. Salve sem compressão (sem Draco) e tente de novo.');
  /* lê uma lista de números do arquivo */
  const LER = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
  const lista = id => {
    const a = js.accessors[id], bv = js.bufferViews[a.bufferView], [f, b, t] = LER[a.componentType];
    const c = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], passo = bv.byteStride || b * c, ini = bin + (bv.byteOffset || 0) + (a.byteOffset || 0);
    const o = new Float64Array(a.count * c), div = a.normalized ? t : 1;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < c; k++) o[i * c + k] = v[f](ini + i * passo + k * b, true) / div;
    return { o, c, n: a.count };
  };
  /* pinturas: viram quadradinhos de cor para copiar */
  const fotos = new Map();
  const foto = async id => {
    if (fotos.has(id)) return fotos.get(id);
    let r = null;
    try {
      const im = js.images[js.textures[id].source], bv = js.bufferViews[im.bufferView];
      const bm = await createImageBitmap(new Blob([new Uint8Array(dados, bin + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType }));
      const l = min(1024, bm.width), h = min(1024, bm.height), c = Object.assign(document.createElement('canvas'), { width: l, height: h }), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(bm, 0, 0, l, h); r = { d: x.getImageData(0, 0, l, h).data, l, h };
    } catch { }
    fotos.set(id, r); return r;
  };
  const tri = [], cor = []; let temCor = false;
  const claro = x => round(255 * Math.pow(clamp(x, 0, 1), 1 / 2.2));
  const andar = async (id, pai) => {
    const n = js.nodes[id];
    const local = n.matrix ? new Float32Array(n.matrix) : trs(n.translation || [0, 0, 0], n.rotation || Q0, n.scale || [1, 1, 1]);
    const mat = mm(pai, local);
    if (n.mesh !== undefined) for (const pr of js.meshes[n.mesh].primitives) {
      if ((pr.mode ?? 4) !== 4 || pr.attributes.POSITION === undefined) continue;
      const pos = lista(pr.attributes.POSITION), ids = pr.indices !== undefined ? lista(pr.indices).o : null;
      const mt = js.materials?.[pr.material]?.pbrMetallicRoughness || {}, base = mt.baseColorFactor || [1, 1, 1, 1];
      const c0 = pr.attributes.COLOR_0 !== undefined ? lista(pr.attributes.COLOR_0) : null;
      const tx = mt.baseColorTexture, im = tx ? await foto(tx.index) : null, uv = im ? lista(pr.attributes['TEXCOORD_' + (tx.texCoord || 0)]) : null;
      if (mt.baseColorFactor || c0 || im) temCor = true;
      const m2 = n.skin !== undefined ? M.I4 : mat, total = ids ? ids.length : pos.n;
      for (let i = 0; i < total - total % 3; i++) {
        const k = ids ? ids[i] : i;
        tri.push(...mp(m2, [pos.o[k * 3], pos.o[k * 3 + 1], pos.o[k * 3 + 2]]));
        let q = [base[0], base[1], base[2]];
        if (c0) q = q.map((x, j) => x * c0.o[k * c0.c + j]);
        q = q.map(claro);
        if (im) {
          const volta = t => t - floor(t), px = min(im.l - 1, floor(volta(uv.o[k * 2]) * im.l)), py = min(im.h - 1, floor(volta(uv.o[k * 2 + 1]) * im.h)), w = (py * im.l + px) * 4;
          q = q.map((x, j) => x * im.d[w + j] / 255);
        }
        cor.push(...q);
      }
    }
    for (const f of n.children || []) await andar(f, mat);
  };
  const cena = js.scenes?.[js.scene || 0], raizes = cena?.nodes || js.nodes.map((_, i) => i);
  for (const r of raizes) await andar(r, M.I4);
  return { tri: new Float32Array(tri), cor: temCor ? new Uint8Array(cor) : null };
}

/* ============ 4. PREPARAR O MODELO ============ */
/* medidas: menor canto, maior canto e tamanho */
function medir(tri) {
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < tri.length; i++) { const k = i % 3, x = tri[i]; if (x < a[k]) a[k] = x; if (x > b[k]) b[k] = x; }
  return { a, b, t: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] };
}
/* gira o modelo um quarto de volta */
function girarModelo(tri, eixo, lado = 1) {
  for (let i = 0; i < tri.length; i += 3) {
    const [x, y, z] = [tri[i], tri[i + 1], tri[i + 2]];
    if (eixo === 'x') { tri[i + 1] = -z * lado; tri[i + 2] = y * lado; } else { tri[i] = z * lado; tri[i + 2] = -x * lado; }
  }
}
/* põe no meio, com o pé no chão e o lado maior medindo 1 */
function encaixar(m) {
  const { a, b, t } = medir(m.tri), e = 1 / (max(...t) || 1), c = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
  for (let i = 0; i < m.tri.length; i++) m.tri[i] = (m.tri[i] - c[i % 3]) * e;
  m.med = medir(m.tri).t; return m;
}
function arrumarModelo(m) {
  encaixar(m); m.antes = m.tri.length / 9;
  const s = simplificar(m, LIMITE.peca); m.tri = s.tri; m.cor = s.cor; m.leve = {};
  return m;
}
/* menos triângulos: junta os pontos que caem no mesmo cubinho */
function simplificar(m, limite) {
  if (m.tri.length / 9 <= limite) return { tri: m.tri, cor: m.cor };
  let N = clamp(sqrt(limite) * 1.3, 24, 400), r;
  for (let volta = 0; volta < 14; volta++) {
    const casas = new Map(), soma = [], conta = [], T_ = m.tri, ids = new Int32Array(T_.length / 3);
    for (let i = 0; i < ids.length; i++) {
      const x = floor((T_[i * 3] + 1) * N), y = floor((T_[i * 3 + 1] + 1) * N), z = floor((T_[i * 3 + 2] + 1) * N), k = (x * 2048 + y) * 2048 + z;
      let c = casas.get(k); if (c === undefined) { c = conta.length; casas.set(k, c); conta.push(0); soma.push(0, 0, 0); }
      conta[c]++; for (let j = 0; j < 3; j++) soma[c * 3 + j] += T_[i * 3 + j]; ids[i] = c;
    }
    const tri = [], cor = [], vistos = new Set();
    for (let i = 0; i < ids.length; i += 3) {
      const [a, b, c] = [ids[i], ids[i + 1], ids[i + 2]]; if (a === b || b === c || a === c) continue;
      const k = [a, b, c].sort((p, q) => p - q).join(); if (vistos.has(k)) continue; vistos.add(k);
      for (const q of [a, b, c]) for (let j = 0; j < 3; j++) tri.push(soma[q * 3 + j] / conta[q]);
      if (m.cor) for (let j = 0; j < 9; j++) cor.push(m.cor[i * 3 + j]);
    }
    r = { tri: new Float32Array(tri), cor: m.cor ? new Uint8Array(cor) : null };
    if (tri.length / 9 <= limite) return r;
    N *= max(.6, min(.92, sqrt(limite * 9 / tri.length)));
  }
  return r;
}
/* versão leve do modelo, feita uma vez e guardada */
const versao = (m, limite) => m.leve[limite] ||= simplificar(m, limite);
const linear = c => Math.pow(c / 255, 2.2);
const corHex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
/* Monta os pontos para a placa de vídeo. Lados quase retos ficam lisos; quinas ficam vivas.
   Cada ponto tem 15 números: posição 3, direção 3, cor 3, material 4 e texto 2 */
function costurar({ tri, cor }, escala, pintura, sobeY = 0) {
  const nT = tri.length / 9, ids = new Int32Array(nT * 3), mapa = new Map(), uni = new Float32Array(nT * 3), area = new Float32Array(nT * 3);
  let nP = 0;
  for (let i = 0; i < nT * 3; i++) {
    const k = (round((tri[i * 3] + 1) * 8000) * 16384 + round((tri[i * 3 + 1] + 1) * 8000)) * 16384 + round((tri[i * 3 + 2] + 1) * 8000);
    let c = mapa.get(k); if (c === undefined) { c = nP++; mapa.set(k, c); } ids[i] = c;
  }
  const ini = new Int32Array(nP + 1);
  for (let t = 0; t < nT; t++) {
    const p = k => [tri[t * 9 + k * 3], tri[t * 9 + k * 3 + 1], tri[t * 9 + k * 3 + 2]], n = cross(sub(p(1), p(0)), sub(p(2), p(0))), u = norm(n);
    for (let j = 0; j < 3; j++) { area[t * 3 + j] = n[j]; uni[t * 3 + j] = u[j]; ini[ids[t * 3 + j] + 1]++; }
  }
  for (let i = 0; i < nP; i++) ini[i + 1] += ini[i];
  const pos = ini.slice(), faces = new Int32Array(nT * 3); for (let i = 0; i < nT * 3; i++) faces[pos[ids[i]]++] = i / 3 | 0;
  const v = [], ind = new Uint32Array(nT * 3), feitos = new Map(), fixa = corHex(pintura ?? 0xcccccc).map(linear), usaCor = cor && pintura == null;
  let nV = 0;
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k, id = ids[i], n = [0, 0, 0];
    for (let q = ini[id], fim = min(ini[id + 1], q + 64); q < fim; q++) {
      const f = faces[q] * 3; if (uni[f] * uni[t * 3] + uni[f + 1] * uni[t * 3 + 1] + uni[f + 2] * uni[t * 3 + 2] > .55) for (let j = 0; j < 3; j++) n[j] += area[f + j];
    }
    const d = norm(n[0] || n[1] || n[2] ? n : [0, 1, 0]), c = usaCor ? [cor[i * 3], cor[i * 3 + 1], cor[i * 3 + 2]] : null;
    const kn = (round((d[0] + 1) * 31) * 64 + round((d[1] + 1) * 31)) * 64 + round((d[2] + 1) * 31), kc = c ? ((c[0] >> 3) * 32 + (c[1] >> 3)) * 32 + (c[2] >> 3) : 0, chave = (id * 262144 + kn) * 32768 + kc;
    let a = feitos.get(chave);
    if (a === undefined) { a = nV++; feitos.set(chave, a); const g = c ? c.map(linear) : fixa; v.push(tri[i * 3] * escala, tri[i * 3 + 1] * escala + sobeY, tri[i * 3 + 2] * escala, d[0], d[1], d[2], g[0], g[1], g[2], .42, 0, 0, 0, 0, 0); }
    ind[i] = a;
  }
  return { v: new Float32Array(v), i: ind };
}
/* manda os pontos para a placa de vídeo */
function malha({ v, i }) {
  const vao = gl.createVertexArray(), a = gl.createBuffer(), b = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  let o = 0; [3, 3, 3, 4, 2].forEach((s, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, s, gl.FLOAT, false, 60, o); o += s * 4; });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { vao, n: i.length, buf: [a, b] };
}
/* libera a memória de uma malha que não é mais usada */
const apagarMalha = m => { if (m?.buf) { gl.deleteVertexArray(m.vao); m.buf.forEach(b => gl.deleteBuffer(b)); } };

/* ============ 5. FATIAR ============ */
/* Corta a peça em camadas, como uma impressora de verdade.
   fim[k] diz até onde desenhar para mostrar as camadas 0 até k */
function fatiar({ v, i }, alto) {
  const h = alto / CAMADAS, grupos = Array.from({ length: CAMADAS }, () => []), faixas = Array.from({ length: CAMADAS }, () => ({ z0: 1e9, z1: -1e9, pts: [] }));
  const cortar = (pol, y, acima) => {
    const o = [];
    for (let k = 0; k < pol.length; k++) {
      const a = pol[k], b = pol[(k + 1) % pol.length], da = (a[1] - y) * acima, db = (b[1] - y) * acima;
      if (da >= 0) o.push(a);
      if (da > 0 && db < 0 || da < 0 && db > 0) { const t = da / (da - db); o.push(a.map((x, j) => x + (b[j] - x) * t)); }
    }
    return o;
  };
  const guarda = (k, pol) => {
    const g = grupos[k], f = faixas[k];
    for (let q = 2; q < pol.length; q++) g.push(pol[0], pol[q - 1], pol[q]);
    for (const p of pol) { if (p[2] < f.z0) f.z0 = p[2]; if (p[2] > f.z1) f.z1 = p[2]; f.pts.push(p[0], p[2]); }
  };
  for (let t = 0; t < i.length; t += 3) {
    const pol = [0, 1, 2].map(k => Array.from(v.subarray(i[t + k] * 15, i[t + k] * 15 + 9))), ys = pol.map(p => p[1]);
    const de = clamp(floor(min(...ys) / h), 0, CAMADAS - 1), ate = clamp(ceil(max(...ys) / h) - 1, de, CAMADAS - 1);
    if (de === ate) { guarda(de, pol); continue; }
    for (let k = de; k <= ate; k++) { let c = pol; if (k > de) c = cortar(c, k * h, 1); if (k < ate) c = cortar(c, (k + 1) * h, -1); if (c.length > 2) guarda(k, c); }
  }
  /* cada triângulo é guardado duas vezes: por fora e, mais escuro, por dentro */
  const total = grupos.reduce((s, g) => s + g.length, 0) * 2, nv = new Float32Array(total * 15), ni = new Uint32Array(total), fim = [];
  let n = 0;
  const ponto = (p, dentro) => { const o = n * 15, s = dentro ? -1 : 1, c = dentro ? .35 : 1; for (let j = 0; j < 3; j++) { nv[o + j] = p[j]; nv[o + 3 + j] = p[3 + j] * s; nv[o + 6 + j] = p[6 + j] * c; } nv[o + 9] = dentro ? .9 : .42; ni[n] = n++; };
  for (const g of grupos) { for (let q = 0; q < g.length; q += 3) { for (const p of [g[q], g[q + 1], g[q + 2]]) ponto(p, false); for (const p of [g[q], g[q + 2], g[q + 1]]) ponto(p, true); } fim.push(n); }
  /* por onde o bico passa: começo e fim da peça em cada pedacinho da camada */
  const PED = 16;
  for (const f of faixas) {
    f.x0 = new Float32Array(PED).fill(1e9); f.x1 = new Float32Array(PED).fill(-1e9);
    for (let q = 0; q < f.pts.length; q += 2) { const b = clamp(floor((f.pts[q + 1] - f.z0) / (f.z1 - f.z0 || 1) * PED), 0, PED - 1), x = f.pts[q]; if (x < f.x0[b]) f.x0[b] = x; if (x > f.x1[b]) f.x1[b] = x; }
    f.pts = null;
  }
  return { v: nv, i: ni, fim, faixas, h };
}

/* ============ 6. IMPRIMIR ============ */
/* escala e lugar da peça na mesa */
function encaixeNaMesa(m, tam) {
  const [a, b, c] = m.med, grande = TAMANHOS[tam].m, area = grande < 99 ? MESA : CAMPO, e = min(grande, area.larg / a, MESA.alto / b, area.prof / c);
  return { e, x: MESA.x, z: MESA.z, alto: b * e };
}
const espera = ms => new Promise(r => setTimeout(r, ms));
const ocupada = () => maq.fase !== 'parada';
/* começa a impressão do modelo escolhido */
async function imprimir() {
  if (ocupada()) return aviso('A máquina já está trabalhando');
  if (window.ARSENAL.jogoMontado) return aviso('Descarte o jogo montado antes de imprimir');
  if (!escolhido) return aviso('Escolha um arquivo primeiro');
  const m = escolhido, pintura = cor < 0 ? null : CORES[cor][1];
  maq.fase = 'preparando'; aviso('Cortando em camadas...'); await espera(60);
  try {
    limparMesa();
    /* peça comprida acompanha o galpão, para caber maior */
    if (tamanho > 0 && m.med[0] > m.med[2] * 1.05) { m.tri = m.tri.slice(); girarModelo(m.tri, 'y'); encaixar(m); m.leve = {}; }
    const L = encaixeNaMesa(m, tamanho), base = m.cor || pintura != null ? pintura : CORES[0][1];
    const f = fatiar(costurar(versao(m, LIMITE.imprimindo), L.e, base), L.alto);
    obra = { m, L, f, tam: tamanho, pintura: base, malha: malha(f), k: 0 }; f.v = f.i = null;
    trocarCarretel(pintura ?? (m.cor ? 0xe9e6dc : CORES[0][1]));
    maq.fase = 'desce'; maq.t = 0; maq.y0 = maq.y; M.som(300, .06); aviso('Imprimindo');
  } catch (e) { console.error(e); maq.fase = 'parada'; obra = null; aviso('Não consegui imprimir este modelo'); }
}
const pular = () => { if (maq.fase === 'desce' || maq.fase === 'imprime') { maq.fase = 'imprime'; maq.t = TEMPO; } };
/* tira a peça grande da mesa. A miniatura continua no baú */
function limparMesa() {
  if (!peca) return; apagarMalha(peca.malha); peca = null; pes = null; M.mexeu();
  const c = LUGARES.galpao.caixas; for (let i = c.length - 1; i >= 0; i--) if (c[i].impressa) c.splice(i, 1);
}
/* a impressão terminou: troca pela peça lisa e guarda no baú */
function terminar() {
  const { m, L, pintura, tam } = obra; apagarMalha(obra.malha);
  let item = itens.find(i => i.m === m && i.pintura === pintura);
  if (!item) { item = itens.length < VAGAS ? criarItem(m, pintura) : null; if (item) salvar(item); }
  if (tam === 0 && item) { const o = item.ob; o.cen = 'galpao'; o.st = 'dorme'; o.p = [L.x, MESA.chapa + m.med[1] * L.e / 2, L.z]; o.q = [...Q0]; }
  else { peca = { malha: malha(costurar(versao(m, LIMITE.peca), L.e, pintura)), lugar: trs([L.x, MESA.chapa, L.z]) }; if (tam > 0) marcarPes(m, L); }
  obra = null; maq.fase = 'sobe'; maq.t = 0; maq.y0 = maq.y; M.mexeu(); M.som(520, .09); setTimeout(() => M.som(780, .09), 160);
  const pronto = tam === 0 ? 'Pronto! Pegue a peça no quadrado do centro.' : 'Pronto! Uma miniatura foi para o baú.';
  aviso(item ? 'Pronto!' : 'Pronto! Baú cheio'); if (M.aparelho) M.dica(item ? pronto : 'Pronto! O baú está cheio: apague um item para guardar este.');
  desenharLista();
}
/* marca onde a peça encosta perto do chão, para você não atravessar */
function marcarPes(m, L) {
  const C = .25, nx = ceil(CAMPO.larg / C) + 4, nz = ceil(CAMPO.prof / C) + 4, x0 = MESA.x - nx * C / 2, z0 = MESA.z - nz * C / 2;
  const cheio = new Uint8Array(nx * nz), colunas = new Map(), { tri } = versao(m, LIMITE.imprimindo);
  for (let t = 0; t < tri.length; t += 9) {
    const p = [0, 3, 6].map(k => [tri[t + k] * L.e + L.x, tri[t + k + 1] * L.e + MESA.chapa, tri[t + k + 2] * L.e + L.z]);
    const n = clamp(ceil(max(M.len(sub(p[1], p[0])), M.len(sub(p[2], p[0])), M.len(sub(p[2], p[1]))) / .2), 1, 60);
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
      const q = add(p[0], add(mul(sub(p[1], p[0]), a / n), mul(sub(p[2], p[0]), b / n)));
      if (q[1] < 1.9) { const i = floor((q[0] - x0) / C), j = floor((q[2] - z0) / C); for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) if (i + u >= 0 && i + u < nx && j + w >= 0 && j + w < nz) cheio[(j + w) * nx + i + u] = 1; }
      const k = floor(q[0] / .5) + ',' + floor(q[2] / .5), c = colunas.get(k); if (c) { c[0] = min(c[0], q[1]); c[1] = max(c[1], q[1]); } else colunas.set(k, [q[1], q[1]]);
    }
  }
  pes = { C, nx, nz, x0, z0, cheio };
  /* caixas invisíveis: ferramenta arremessada bate na peça */
  for (const [k, [a, b]] of colunas) { const [x, z] = k.split(',').map(Number); LUGARES.galpao.caixas.push(Object.assign([[x * .5, a, z * .5], [x * .5 + .5, b, z * .5 + .5]], { impressa: true })); }
}
const ocupado = (x, z) => { if (!pes) return false; const i = floor((x - pes.x0) / pes.C), j = floor((z - pes.z0) / pes.C); return i >= 0 && j >= 0 && i < pes.nx && j < pes.nz && !!pes.cheio[j * pes.nx + i]; };
/* se o caminho está ocupado, desliza pela borda ou acha o ponto livre mais perto */
function desvia(x, z, lugar) {
  if (lugar !== 'galpao' || !ocupado(x, z)) { livreAnt = [x, z]; return [x, z]; }
  const [a, b] = livreAnt;
  if (hypot(a - x, b - z) < .6 && !ocupado(a, b)) { if (!ocupado(x, b)) return livreAnt = [x, b]; if (!ocupado(a, z)) return livreAnt = [a, z]; return [a, b]; }
  for (let r = .25; r < 9; r += .25) for (let g = 0; g < 24; g++) {
    const u = x + cos(g / 12 * PI) * r, w = z + sin(g / 12 * PI) * r, T_ = LUGARES.galpao.tele;
    if (u > T_.x[0] && u < T_.x[1] && w > T_.z[0] && w < T_.z[1] && !ocupado(u, w)) return livreAnt = [u, w];
  }
  return [a, b];
}
/* move a máquina a cada quadro */
function quadro(dt) {
  if (ultimoLugar !== M.ondeEstou) { ultimoLugar = M.ondeEstou; if (M.aparelho && ultimoLugar === 'galpao') M.dica('Toque no painel para imprimir em 3D. O baú fica no canto.'); }
  if (M.noVR && painel && !painel.hidden) fecharPainel();
  const aberto = M.bauAng > .35;
  for (const i of itens) { const o = i.ob, antes = o.cen; if (o.st === 'home') o.cen = aberto ? 'galpao' : 'guardado'; if (antes !== o.cen) M.mexeu(); }
  if (bPular) bPular.hidden = M.noVR || !M.aparelho || maq.fase !== 'imprime';
  if (maq.fase === 'parada' || maq.fase === 'preparando') return;
  maq.t += dt; if (M.ondeEstou === 'galpao') M.mexeu();
  const macio = t => t * t * (3 - 2 * t);
  if (maq.fase === 'sobe') { const t = min(1, maq.t / 2); maq.y = maq.y0 + (ALTURA_PARADA - maq.y0) * macio(t); maq.x += (0 - maq.x) * min(1, dt * 2); maq.z += (PARADA_Z - maq.z) * min(1, dt * 2); if (t >= 1) { maq.fase = 'parada'; mostrarTela(); } return; }
  const { f, L } = obra, piso = MESA.chapa + BICO;
  if (maq.fase === 'desce') { const t = min(1, maq.t / 1.8); maq.y = maq.y0 + (piso - maq.y0) * macio(t); maq.z += (L.z - maq.z) * min(1, dt * 3); maq.x += (L.x - maq.x) * min(1, dt * 3); if (t >= 1) { maq.fase = 'imprime'; maq.t = 0; } return; }
  const p = min(1, maq.t / TEMPO), k = min(CAMADAS - 1, floor(p * CAMADAS)), fx = f.faixas[k]; obra.k = k;
  maq.y = piso + (k + 1) * f.h; giro += dt * 1.5;
  const vai = t => abs((t % 2) - 1);
  if (fx.z1 >= fx.z0) {
    const u = vai(maq.t / 1.3), b = clamp(floor(u * 16), 0, 15), z = L.z + fx.z0 + (fx.z1 - fx.z0) * u;
    maq.z += (z - maq.z) * min(1, dt * 10);
    if (fx.x1[b] >= fx.x0[b]) { const x = L.x + fx.x0[b] + (fx.x1[b] - fx.x0[b]) * vai(maq.t / .37); maq.x += (x - maq.x) * min(1, dt * 14); }
  }
  const cem = floor(p * 100); if (cem !== maq.cem) { maq.cem = cem; if (bPular) bPular.textContent = 'Pular (' + cem + '%)'; if (cem % 5 === 0) mostrarTela(); if (cem % 2 === 0 && M.ondeEstou === 'galpao') M.som(150 + cem % 7 * 14, .012); }
  if (p >= 1) terminar();
}

/* ============ 7. BAÚ ============ */
/* cria a miniatura que mora no baú e dá para pegar na mão */
function criarItem(m, pintura, id) {
  const usadas = itens.map(i => i.vaga); let vaga = 0; while (usadas.includes(vaga)) vaga++;
  const e = TAMANHOS[0].m, [a, b, c] = m.med.map(x => x * e), [x, , z] = mp(M.lugarBau(), [-.375 + vaga % 4 * .25, 0, vaga < 4 ? -.15 : .07]);
  const deitado = a >= c ? [[-a * .4, 0, 0], [a * .4, 0, 0]] : [[0, 0, -c * .4], [0, 0, c * .4]];
  const ob = M.novo(m.nome, () => { }, [x, BANDEJA + b / 2, z], [...Q0], [...deitado, max(.01, b / 2)], { lar: 'galpao', cen: 'guardado', mira: 1, eixo: Y });
  ob.mesh = malha(costurar(versao(m, LIMITE.bau), e, pintura, -b / 2));
  const item = { id: id || Date.now() + '_' + vaga, vaga, m, pintura, ob }; itens.push(item); return item;
}
/* tira um item do baú para sempre */
function apagarItem(item) {
  const o = item.ob; if (o.dono) { o.dono.obj = null; o.dono = null; }
  M.obs.splice(M.obs.indexOf(o), 1); itens.splice(itens.indexOf(item), 1); apagarMalha(o.mesh); banco('readwrite', s => s.delete(item.id)); M.mexeu(); desenharLista();
}
/* banco de dados só deste mod, dentro do aparelho */
const banco = (modo, faz) => new Promise((ok, falha) => {
  const abre = indexedDB.open('arsenal_impressora', 1);
  abre.onupgradeneeded = () => abre.result.createObjectStore('itens', { keyPath: 'id' });
  abre.onerror = () => falha(abre.error);
  abre.onsuccess = () => { const db = abre.result, t = db.transaction('itens', modo), r = faz(t.objectStore('itens')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); falha(t.error); }; };
});
const salvar = ({ id, vaga, m, pintura }) => banco('readwrite', s => s.put({ id, vaga, nome: m.nome, tri: m.tri, cor: m.cor, pintura })).catch(() => M.dica('Não consegui guardar: falta espaço no aparelho. O item some ao fechar o jogo.'));
/* ao abrir o jogo, traz de volta o que estava guardado */
async function carregarBau() {
  try { for (const r of (await banco('readonly', s => s.getAll())).sort((a, b) => a.vaga - b.vaga)) { const m = { nome: r.nome, tri: r.tri, cor: r.cor, leve: {} }; m.med = medir(m.tri).t; criarItem(m, r.pintura, r.id); await espera(0); } } catch (e) { console.warn('Baú sem memória:', e); }
  desenharLista();
}

/* ============ 8. DESENHO DA MÁQUINA ============ */
const ACO = [0x9a9da1, .35, 1, T.metal], PRETO = [0x1d1f20, .55, .4], AMARELO = [0xf2b90f, .45, .2];
/* partes paradas: mesa, colunas, suporte dos rolos e painel */
function desenharFixo(b) {
  const { x, z, larg, prof, chapa } = MESA, L = larg + .5, P = prof + .5;
  /* quadrado do centro */
  b.mat(0x24272a, .3, .5).box(x, chapa / 2, z, L, chapa, P, .005);
  b.mat(0x6b7075, .6, .3); for (let i = -6; i <= 6; i++) b.box(x + i, chapa + .0005, z, .012, .002, P - .3, .0005).box(x, chapa + .0005, z + i, L - .3, .002, .012, .0005);
  b.mat(0xf2b90f, .6, 0, T.zebra); for (const s of [-1, 1]) b.box(x + s * (L / 2 + .06), .012, z, .12, .024, P + .24, .003).box(x, .012, z + s * (P / 2 + .06), L, .024, .12, .003);
  /* hastes finas nas paredes, onde os trilhos sobem e descem */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.mat(...ACO).cyl([s * (TRILHO + .13), .1, FRENTE + 1.6 + k * (COMPRIDO - 3.2) / 3], [s * (TRILHO + .13), 5.25, FRENTE + 1.6 + k * (COMPRIDO - 3.2) / 3], .035, .035, 10);
  /* rolo gigante de filamento, na parede da porta */
  const [rx, rz] = LUGAR_ROLO; for (const k of [-.44, .44]) b.mat(...PRETO).box(rx, .55, rz + k, .5, 1.1, .08, .01); b.mat(...ACO).cyl([rx, 1.1, FRENTE], [rx, 1.1, rz + .5], .05, .05, 12);
  /* painel de controle */
  b.at([LUGAR_PAINEL[0], 0, LUGAR_PAINEL[1]], Q0, b => { b.mat(...PRETO).box(0, .02, 0, .7, .04, .42, .01); b.mat(0x4d5a35, .45, .3).box(0, .5, -.03, .5, .96, .24, .02); b.mat(...AMARELO).box(0, .5, .092, .3, .04, .01, .003); });
  const p = (f) => { const o = b.M; b.M = CONSOLE; f(); b.M = o; };
  p(() => { b.mat(...PRETO).box(0, 0, 0, 1.02, .36, .06, .015); b.mat(0xe9e6d8, .6); b.label('imp_tela', [0, .08, .0315], X, Y, .94); });
}
/* quadro que sobe e desce */
function desenharQuadro(b) {
  const meio = (FRENTE + FUNDO) / 2; b.mat(...PRETO); for (const s of [-1, 1]) b.box(s * TRILHO, 0, meio, .16, .2, COMPRIDO - .6, .015); b.mat(...ACO); for (const s of [-1, 1]) b.box(s * TRILHO, .115, meio, .06, .03, COMPRIDO - .8, .004);
}
/* ponte que anda para frente e para trás */
function desenharPonte(b) {
  b.mat(...AMARELO).box(0, .24, 0, TRILHO * 2 + .1, .2, .26, .02); b.mat(...PRETO); for (const s of [-1, 1]) b.box(s * TRILHO, .17, 0, .3, .2, .5, .02);
  b.mat(...ACO).box(0, .24, -.145, TRILHO * 2 - .4, .05, .03, .004); b.mat(0xe9e6d8, .6); b.label('imp_nome', [3.6, .24, -.134], [-1, 0, 0], Y, 1.15).label('imp_nome', [-3.6, .24, -.134], [-1, 0, 0], Y, 1.15);
}
/* carro com o bico: a ponta fica a BICO metros para baixo */
function desenharCarro(b) {
  b.mat(...PRETO).box(0, .2, -.02, .5, .44, .5, .03).box(0, -.1, 0, .34, .2, .34, .02); b.mat(...ACO); for (let i = 0; i < 5; i++) b.cyl([0, -.22 - i * .035, 0], [0, -.235 - i * .035, 0], .13, .13, 20);
  b.mat(0xc9852f, .3, 1).lathe([0, -.39, 0], [0, -1, 0], [[0, .09], [.09, .09], [.21, .018]], 20); b.mat(0xff5a1a, .5, 0, 0, .9).cyl([0, -BICO + .012, 0], [0, -BICO, 0], .02, .016, 10);
}
/* troca a cor do rolo gigante */
function trocarCarretel(h) {
  if (corCarretel === h) return; corCarretel = h; if (mCarretel) apagarMalha(mCarretel); const b = new B();
  b.mat(h, .4).cyl([0, 0, -.28], [0, 0, .28], .78, .78, 48, 0); b.mat(...PRETO); for (const s of [-1, 1]) b.cyl([0, 0, s * .28], [0, 0, s * .32], .95, .95, 48); b.mat(...AMARELO); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(cos(i * PI / 3) * .6, sin(i * PI / 3) * .6, s * .325, .12, .12, .012, .003);
  mCarretel = malha({ v: new Float32Array(b.v), i: new Uint32Array(b.i) });
}
/* cria tudo uma vez, quando o jogo abre */
function criar() {
  mFixo = M.mesh(desenharFixo); mQuadro = M.mesh(desenharQuadro); mPonte = M.mesh(desenharPonte); mCarro = M.mesh(desenharCarro);
  mJato = M.mesh(b => b.mat(0xff7a2a, .5, 0, 0, 1).cyl([0, 0, 0], [0, -.05, 0], .02, .03, 10));
  for (const [n, x] of BOTOES) mBotao[n] = M.mesh(b => { b.mat(n === 'imp_imprimir' ? 0x0d7a43 : 0x3a3d40, .5).box(x, -.1, .035, .2, .096, .03, .006); b.mat(0xe9e6d8, .6); b.label(n, [x, -.1, .0515], X, Y, .184); });
  mBandeja = M.mesh(b => b.mat(0x6b4020, .6, 0, T.madeira).box(0, BANDEJA - .015, 0, 1.02, .025, .54, .004));
  trocarCarretel(CORES[0][1]); maq.y = ALTURA_PARADA; maq.z = PARADA_Z;
  const g = LUGARES.galpao, parede = (x, z, l, p, h) => { g.caixas.push([[x - l / 2, 0, z - p / 2], [x + l / 2, h, z + p / 2]]); g.cheio.push({ x, z, mx: l / 2 + .28, mz: p / 2 + .28 }); };
  parede(LUGAR_PAINEL[0], LUGAR_PAINEL[1], 1, .4, 1.1); parede(LUGAR_ROLO[0], LUGAR_ROLO[1], 1.9, 1, 2);
  criarPainel(); carregarBau(); escolhido = exemplo(); mostrarTela();
}
/* lista do que o motor deve desenhar agora: [malha, lugar, nome, brilho] */
function pecas() {
  if (M.ondeEstou !== 'galpao') return [];
  const l = [[mFixo, M.I4], [mQuadro, trs([0, maq.y, 0])], [mPonte, trs([0, maq.y, maq.z])], [mCarro, trs([maq.x, maq.y, maq.z])], [mCarretel, trs([LUGAR_ROLO[0], 1.1, LUGAR_ROLO[1]], qAxis(Z, giro))]];
  for (const [n] of BOTOES) l.push([mBotao[n], CONSOLE, n]);
  if (M.bauAng > 0) l.push([mBandeja, M.lugarBau()]);
  if (peca) l.push([peca.malha, peca.lugar]);
  if (obra && maq.fase === 'imprime') {
    const { malha: g, f, k, L } = obra, lugar = trs([L.x, MESA.chapa, L.z]), de = k > 1 ? f.fim[k - 2] : 0;
    l.push([{ vao: g.vao, n: de }, lugar]); if (f.fim[k] > de) l.push([{ vao: g.vao, n: f.fim[k] - de, ini: de }, lugar, 'quente', .9]);
    l.push([mJato, trs([maq.x, maq.y - BICO + .02, maq.z])]);
  }
  return l;
}

/* ============ 9. PAINEL 3D DA MÁQUINA ============ */
/* plaquinhas: entram no atlas de textos do jogo */
function textos() {
  M.cell('imp_tela', 1000, 104, () => { });
  for (const [n, t] of [['imp_arquivo', 'ARQUIVO'], ['imp_tamanho', 'TAMANHO'], ['imp_imprimir', 'IMPRIMIR'], ['imp_pular', 'PULAR']]) M.cell(n, 200, 104, (l, h) => { M.ax.fillStyle = n === 'imp_imprimir' ? '#0d7a43' : '#3a3d40'; M.ax.fillRect(0, 0, l, h); M.tx(t, l / 2, h / 2 + 3, '700 46px ' + M.SC, '#fff', 'center', l - 16); });
  M.cell('imp_nome', 190, 30, (l, h) => { M.ax.fillStyle = '#f2b90f'; M.ax.fillRect(0, 0, l, h); M.tx('IMPRESSORA 3D', l / 2, h / 2 + 1, '26px ' + M.ST, '#17180f', 'center', l - 6); });
}
/* escreve na tela do painel: modelo, tamanho e o que está acontecendo */
function mostrarTela() {
  const estado = maq.fase === 'imprime' ? 'Imprimindo ' + (maq.cem || 0) + '%' : avisoTela || 'Pronta para imprimir';
  M.trocarTexto('imp_tela', (l, h) => { const a = M.ax; a.fillStyle = '#0c1a12'; a.fillRect(0, 0, l, h); M.tx((escolhido ? escolhido.nome : 'Nenhum arquivo') + '  |  ' + TAMANHOS[tamanho].nome, 24, 32, '700 46px ' + M.SC, '#9dffb8', 'left', l - 48); M.tx(estado, 24, 80, '500 38px ' + M.SC, '#e8f7ec', 'left', l - 48); });
}
const aviso = t => { avisoTela = t; mostrarTela(); if (pEstado) pEstado.textContent = t; };
/* o que dá para apontar: no VR, cada botão; na tela, o painel inteiro */
function fixos() {
  if (M.ondeEstou !== 'galpao') return [];
  if (!M.noVR) return [['imp_imprimir', [LUGAR_PAINEL[0] - .52, .75, FRENTE], [LUGAR_PAINEL[0] + .52, 1.35, LUGAR_PAINEL[1] + .3]]];
  return BOTOES.map(([n, x]) => { const c = mp(CONSOLE, [x, -.1, .04]); return [n, sub(c, [.1, .05, .05]), add(c, [.1, .05, .05]), true]; });
}
/* apontar e apertar, ou encostar a mão no botão */
function usar(n) {
  if (!n.startsWith('imp_')) return; const agora = performance.now(); if (agora - ultimoUso < 400) return; ultimoUso = agora; M.clank(.3, 0);
  if (!M.noVR) return abrirPainel();
  if (n === 'imp_imprimir') imprimir(); else if (n === 'imp_pular') pular();
  else if (ocupada()) aviso('Espere a impressão terminar');
  else if (n === 'imp_tamanho') { tamanho = (tamanho + 1) % TAMANHOS.length; aviso(''); }
  else { const todos = [modeloExemplo, ...itens.map(i => i.m)]; vez = (vez + 1) % todos.length; escolher(todos[vez], itens[vez - 1]?.pintura); aviso(''); }
}
/* mão ou controle encostando nos botões, no VR */
function mao(h, p) {
  let tocou = null; if (M.ondeEstou === 'galpao' && !h.obj) for (const [n, x] of BOTOES) { const c = mp(CONSOLE, [x, -.1, .05]); if (M.len(sub(p, c)) < .065) tocou = n; }
  if (tocou && tocou !== h.impBotao) { h.pulso(1, 50); usar(tocou); } h.impBotao = tocou;
}

/* ============ 10. PAINEL NA TELA ============ */
let painel = null, pEstado, pNome, pFoto, pLista, pTam, pCor, bImprimir, bPular;
const el = (tipo, dados = {}, filhos = []) => { const e = Object.assign(document.createElement(tipo), dados); e.append(...filhos); return e; };
/* monta o painel que aparece no celular e no PC */
function criarPainel() {
  document.head.append(el('style', { textContent: `
#impPainel{background:#10120bf2;align-items:stretch}
#impPainel>*{width:100%;max-width:560px;margin-left:auto;margin-right:auto}
#impPainel h2{margin-bottom:0;font:400 32px/1.05 "Saira Stencil One","Arial Black",Impact,sans-serif}
#impPainel h3{margin-top:6px;margin-bottom:0;font-size:18px;line-height:1.2;color:var(--y)}
#impPainel .fila{display:flex;flex-wrap:wrap;gap:8px}
#impPainel .fila button{flex:1 1 auto}
#impPainel .sim{background:var(--y);color:#17180f}
#impPainel .envio{display:flex;align-items:center;justify-content:center;min-height:60px;border-radius:4px;background:var(--y);color:#17180f;font-size:21px;font-weight:700;cursor:pointer}
#impPainel .envio:focus-within{outline:3px solid #fff;outline-offset:3px}
#impPainel .envio input{position:absolute;opacity:0;width:1px;height:1px}
#impPainel canvas{display:block;width:100%;height:auto;border-radius:4px;background:#1c2018}
#impImprimir{min-height:64px;background:#0d7a43;color:#fff;font-size:24px}
#impPainel button:disabled{opacity:.5;cursor:default}
#impEstado{min-height:25px;font-size:18px}
#impLista{display:grid;gap:8px;padding-bottom:20px}
#impLista>div{display:flex;gap:8px;align-items:center}
#impLista b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px}
#impPular{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#3d4432f0;touch-action:none}` }));
  const arquivo = el('input', { type: 'file' });
  arquivo.onchange = async () => {
    const a = arquivo.files[0]; arquivo.value = ''; if (!a) return; if (ocupada()) return aviso('Espere a impressão terminar');
    aviso('Lendo ' + a.name + '...'); await espera(50);
    try { const m = await lerArquivo(a); escolher(m, null); aviso(m.antes > LIMITE.peca ? 'Modelo pesado: simplifiquei para caber no jogo.' : 'Modelo pronto para imprimir.'); }
    catch (e) { if (!e.amigavel) console.error(e); aviso(e.amigavel ? e.message : 'Não consegui ler este arquivo.'); }
  };
  pNome = el('h3'); pFoto = el('canvas', { width: 560, height: 300 }); pEstado = el('p', { id: 'impEstado' }); pEstado.setAttribute('role', 'status');
  const girar = (texto, eixo) => el('button', { textContent: texto, onclick: () => { if (ocupada()) return; const m = escolhido; m.tri = m.tri.slice(); girarModelo(m.tri, eixo); encaixar(m); m.leve = {}; escolher({ ...m }, itens.find(i => i.m === m)?.pintura); } });
  pTam = el('div', { className: 'fila' }); pCor = el('div', { className: 'fila' }); pLista = el('div', { id: 'impLista' });
  bImprimir = el('button', { id: 'impImprimir', textContent: 'Imprimir', onclick: () => { M.audio(); fecharPainel(); imprimir(); } });
  painel = el('div', { id: 'impPainel', className: 'painel', hidden: true }, [
    el('h2', { textContent: 'Impressora 3D' }), el('p', { textContent: 'Envie um modelo STL, OBJ ou GLB feito em um aplicativo de 3D.' }),
    el('label', { className: 'envio' }, ['Enviar arquivo', arquivo]), pEstado, pNome, pFoto,
    el('div', { className: 'fila' }, [girar('Levantar ou deitar', 'x'), girar('Rodar', 'y')]),
    el('h3', { textContent: 'Tamanho' }), pTam, el('h3', { textContent: 'Cor' }), pCor, bImprimir,
    el('button', { textContent: 'Voltar ao jogo', onclick: fecharPainel }), el('h3', { textContent: 'Guardados no baú' }), pLista]);
  bPular = el('button', { id: 'impPular', hidden: true, onclick: pular });
  document.body.append(painel, bPular);
  for (const id of ['aCel', 'aPc']) document.getElementById(id)?.append(el('dt', { textContent: 'Impressora 3D' }), el('dd', { textContent: 'fica no galpão; use o painel na frente dela' }));
  /* com o painel aberto, as teclas não mexem no jogo */
  addEventListener('keydown', e => { if (painel.hidden) return; e.stopPropagation(); if (e.key === 'Escape') fecharPainel(); }, true);
}
function abrirPainel() { M.zera(); painel.hidden = false; painel.scrollTop = 0; aviso(ocupada() ? 'A máquina está trabalhando' : ''); desenharEscolhas(); desenharLista(); desenharFoto(); }
function fecharPainel() { painel.hidden = true; }
/* troca o modelo que vai ser impresso */
function escolher(m, pintura) { escolhido = m; cor = pintura == null ? (m.cor ? -1 : 0) : max(0, CORES.findIndex(c => c[1] === pintura)); mostrarTela(); if (painel && !painel.hidden) { desenharEscolhas(); desenharFoto(); } }
/* botões de tamanho e de cor */
function desenharEscolhas() {
  const m = escolhido; pNome.textContent = m.nome;
  pTam.replaceChildren(...TAMANHOS.map((t, i) => { const e = encaixeNaMesa(m, i).e, l = e * max(...m.med), certo = t.m > 1 ? ' (' + l.toFixed(1).replace('.', ',') + ' m)' : ''; return el('button', { textContent: t.nome.replace('3 metros', 'Grande') + certo, className: i === tamanho ? 'sim' : '', onclick: () => { tamanho = i; mostrarTela(); desenharEscolhas(); } }); }));
  const op = CORES.map((c, i) => [c[0], i]); if (m.cor) op.unshift(['Do arquivo', -1]);
  pCor.replaceChildren(...op.map(([n, i]) => el('button', { textContent: n, className: i === cor ? 'sim' : '', onclick: () => { cor = i; desenharEscolhas(); desenharFoto(); } })));
  bImprimir.disabled = ocupada();
}
/* itens do baú, com botões para pegar e apagar */
function desenharLista() {
  if (!pLista) return; if (!itens.length) return pLista.replaceChildren(el('p', { textContent: 'O baú está vazio. O que você imprimir aparece aqui.' }));
  pLista.replaceChildren(...itens.map(i => {
    const fora = el('button', { textContent: 'Apagar' }); let certeza = false;
    fora.onclick = () => { if (certeza) { if (!obra || obra.m !== i.m) apagarItem(i); } else { certeza = true; fora.textContent = 'Apagar mesmo?'; setTimeout(() => { certeza = false; fora.textContent = 'Apagar'; }, 3000); } };
    return el('div', {}, [el('b', { textContent: i.m.nome }), el('button', { textContent: 'Usar', onclick: () => { if (ocupada()) return aviso('Espere a impressão terminar'); escolher(i.m, i.pintura); aviso('Modelo escolhido.'); painel.scrollTop = 0; } }), fora]);
  }));
}
/* foto do modelo: pinta cada triângulo, o da frente cobre o de trás */
function desenharFoto() {
  const m = escolhido, l = pFoto.width, h = pFoto.height, c = pFoto.getContext('2d'), im = c.createImageData(l, h), fundo = new Float32Array(l * h).fill(-1e9), { tri, cor: cs } = versao(m, LIMITE.imprimindo);
  const g = .6, t = .3, [a, b, d] = m.med, e = min(l * .92 / (a * cos(g) + d * sin(g)), h * .92 / (b * cos(t) + (a * sin(g) + d * cos(g)) * sin(t))), luz = norm([.4, .8, .6]), fixa = cor < 0 ? null : corHex(CORES[cor][1]);
  const ver = (x, y, z) => { const u = x * cos(g) - z * sin(g), w = x * sin(g) + z * cos(g), v = y - b / 2; return [l / 2 + u * e, h / 2 - (v * cos(t) - w * sin(t)) * e, w * cos(t) + v * sin(t)]; };
  for (let i = 0; i < tri.length; i += 9) {
    const P = [0, 3, 6].map(k => [tri[i + k], tri[i + k + 1], tri[i + k + 2]]), [p, q, r] = P.map(v => ver(...v)), area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (!area) continue;
    const s = .35 + .65 * abs(dot(norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), luz)), k = fixa || [cs[i], cs[i + 1], cs[i + 2]];
    for (let y = max(0, ceil(min(p[1], q[1], r[1]))); y <= min(h - 1, max(p[1], q[1], r[1])); y++) for (let x = max(0, ceil(min(p[0], q[0], r[0]))); x <= min(l - 1, max(p[0], q[0], r[0])); x++) {
      const u = ((q[0] - x) * (r[1] - y) - (r[0] - x) * (q[1] - y)) / area, v = ((r[0] - x) * (p[1] - y) - (p[0] - x) * (r[1] - y)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const z = u * p[2] + v * q[2] + w * r[2], o = y * l + x; if (z > fundo[o]) { fundo[o] = z; im.data.set([k[0] * s, k[1] * s, k[2] * s, 255], o * 4); }
    }
  }
  c.putImageData(im, 0, 0);
}

/* ============ 11. MODELO DE TESTE: DINOSSAURO ============ */
let modeloExemplo = null;
/* linha curva que passa por todos os pontos */
const curva = (pts, n) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, p = j => pts[clamp(i + j, 0, pts.length - 1)]; o.push(pts[i].map((_, c) => { const [a, b, d, e] = [p(-1)[c], p(0)[c], p(1)[c], p(2)[c]]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); })); } o.push(pts[pts.length - 1]); return o; };
/* cada ponto do corpo: x, y, z e grossura */
function exemplo() {
  const b = new B(), tubo = (pts, n = 6, l = 18) => { const c = curva(pts, n); b.tube(c.map(p => p.slice(0, 3)), c.map(p => max(.004, p[3])), l); };
  b.mat(0x5d7a38, .5);
  tubo([[-4.3, 1.75, .25, .02], [-3.4, 1.72, .12, .1], [-2.4, 1.78, 0, .22], [-1.3, 1.9, 0, .42], [-.3, 2, 0, .66], [.55, 2.02, 0, .74], [1.25, 2.2, 0, .6], [1.75, 2.6, 0, .42], [2.05, 3.02, 0, .34], [2.3, 3.25, 0, .3]], 7, 24);
  tubo([[1.95, 3.2, 0, .12], [2.15, 3.3, 0, .33], [2.5, 3.33, 0, .35], [2.95, 3.25, 0, .27], [3.35, 3.17, 0, .2], [3.55, 3.12, 0, .1]], 6, 20);
  tubo([[2.1, 3.05, 0, .14], [2.4, 2.92, 0, .2], [2.85, 2.82, 0, .16], [3.25, 2.78, 0, .1], [3.38, 2.78, 0, .04]], 5, 16);
  for (const s of [-1, 1]) {
    tubo([[-.05, 2.15, s * .42, .3], [.1, 1.75, s * .56, .42], [.4, 1.2, s * .6, .27], [.3, .98, s * .6, .2], [-.15, .66, s * .6, .13], [-.3, .48, s * .6, .12], [-.08, .2, s * .6, .12], [0, .08, s * .6, .1]], 6, 16);
    for (const d of [-.22, 0, .22]) tubo([[-.1, .09, s * .6, .09], [.25, .09, s * .6 + d, .09], [.48, .06, s * .6 + d * 1.5, .05]], 4, 10);
    tubo([[1.35, 1.95, s * .42, .13], [1.5, 1.68, s * .55, .09], [1.78, 1.62, s * .5, .06], [1.92, 1.5, s * .48, .04]], 5, 10);
    b.mat(0x2e3b1c, .6).ball([2.42, 3.58, s * .2], .1, 12); b.mat(0xf2b01e, .2).ball([2.5, 3.5, s * .27], .075, 14); b.mat(0x0a0a0a, .2).ball([2.53, 3.505, s * .325], .035, 10);
    b.mat(0x1c1a16, .5); for (const d of [-.33, 0, .33]) b.cyl([.5, .06, s * .6 + d], [.68, .02, s * .6 + d * 1.15], .045, .004, 8); for (const d of [-.03, .03]) b.cyl([1.92, 1.5, s * .48 + d], [1.98, 1.38, s * .48 + d], .022, .002, 6);
    b.mat(0xf3ead2, .35); for (let i = 0; i < 8; i++) { const x = 2.62 + i * .115, w = .24 - i * .022; b.cyl([x, 3.06 - i * .008, s * w], [x + .015, 2.93 - i * .006, s * w], .03, .002, 6); if (i < 7) b.cyl([x + .05, 2.9 - i * .012, s * (w - .07)], [x + .06, 3.03 - i * .012, s * (w - .06)], .024, .002, 6); }
    b.mat(0x5d7a38, .5);
  }
  const tri = new Float32Array(b.i.length * 3), cs = new Uint8Array(b.i.length * 3), escuro = [52, 70, 34], barriga = [196, 184, 138];
  b.i.forEach((k, n) => {
    const o = k * 15, [x, y, z] = [b.v[o], b.v[o + 1], b.v[o + 2]], ny = b.v[o + 4]; tri.set([x, y, z], n * 3);
    let c = [0, 1, 2].map(j => 255 * Math.pow(b.v[o + 6 + j], 1 / 2.2));
    if (abs(c[0] - 93) < 3) { const listra = clamp((sin(x * 5.2 + z * 2) - .1) * 3, 0, 1) * clamp(ny * 2 + .7, 0, 1) * .85, baixo = clamp((-ny - .25) * 2, 0, 1); c = c.map((q, j) => { q += (escuro[j] - q) * listra; return q + (barriga[j] - q) * baixo; }); }
    cs.set(c, n * 3);
  });
  return modeloExemplo = arrumarModelo({ nome: 'Dinossauro (teste)', tri, cor: cs });
}

/* ============ 12. LIGAR NO JOGO ============ */
window.ARSENAL.ligarMod({ nome: 'Impressora 3D', textos, criar, quadro, pecas, fixos, usar, mao, desvia });
/* para testes no console do navegador */
window.ARSENAL.impressora = { itens, limparMesa, lerArquivo, imprimir, pular, escolher, abrirPainel, fecharPainel, estado: () => ({ ...maq, escolhido, tamanho, cor, obra, peca, pes, aviso: avisoTela }), ajustar: (t, c) => { tamanho = t; cor = c; mostrarTela(); } };
})();
