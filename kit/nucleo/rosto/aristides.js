/* =====================================================================
   kit — nucleo/rosto/aristides.js
   O Aristides, personagem do jogo e criador dele. Aqui ficam as medidas do rosto: por onde cada ponto do modelo passa para ficar com a forma da cabeça dele.
   A pele do rosto está em modelos/aristides/rosto.jpg, feita pelo ferramentas/assar.js. Os jogadores mudam cor, cabelo, barba, acessórios e roupa; o rosto é sempre este.
   Medidas do modelo parado: x = lado, z = altura, -y = frente, em centímetros.
   ===================================================================== */
export const NOME = "Aristides";
/* [x, z no modelo, x, z no Aristides]; x diferente de zero vale para os dois lados */
export const PARES = [
    /* olhos */ [5.05, 168.3, 4.67, 168.25], [1.95, 168.3, 1.7, 168.33], [3.45, 169, 3.31, 169.08], [3.45, 168.02, 3.31, 167.9],
    /* sobrancelhas */ [1.3, 170.05, 1.85, 169.95], [3, 170.4, 3, 169.97], [4.4, 170.3, 4.35, 169.9], [5.6, 169.95, 5.45, 169.66],
    /* nariz */ [2.1, 165.2, 1.66, 164.85], [1.1, 164.45, .95, 164.2], [0, 164.45, 0, 164.05], [0, 165.6, 0, 165.1], [0, 168.4, 0, 168.4], [1.3, 167, 1.05, 166.8],
    /* boca */ [2.95, 161.72, 2.52, 161.6], [0, 161.95, 0, 161.6], [.6, 163, .55, 162.2], [0, 162.8, 0, 162.05], [0, 160.65, 0, 160.3], [1.5, 160.75, .95, 160.45],
    /* queixo e contorno */ [0, 156.95, 0, 156.85], [2.4, 157.5, 2.1, 157.65], [4.2, 158.3, 3.7, 158.45], [5.26, 159.18, 4.75, 159.2], [6.3, 160, 5.65, 160.2], [6.8, 161.8, 6.4, 161.9], [7.15, 163.4, 6.8, 163.5], [7.5, 165.5, 6.95, 165.5], [7.75, 168.5, 7.2, 168.6], [7.9, 171, 7.5, 171], [7.4, 174, 7, 174],
    /* testa, alto da cabeça e pescoço */ [3, 174, 2.9, 174], [0, 174.2, 0, 174.2], [6, 178, 5.5, 178], [3.5, 180.5, 3.2, 180.5], [0, 181, 0, 181], [6.5, 150, 6.3, 150], [0, 148, 0, 148]];
/* perfil: [altura z, largura x, largura z, quanto vai para trás] */
export const PERFIL = [[165.4, 1.4, 1.5, .4], [167.6, .9, 1.5, -.35], [161.9, 3.2, 1.7, .7], [157.2, 3.6, 2.4, .4]];
/* crânio liso e redondo: centro (y, z), meia largura, frente, trás, cima e baixo */
export const CRANIO = { y: -2, z: 170.4, l: 8.1, f: 10.7, t: 10, c: 10.1, b: 12 };
/* REF = a pele em rosto.jpg. A cor da pele, a dos olhos e a do cabelo: a aparência de saída do personagem */
export const REF = [187, 122, 108], PELE = [194, 124, 102], OLHOS = [84, 82, 66], CABELO = [88, 66, 48];
