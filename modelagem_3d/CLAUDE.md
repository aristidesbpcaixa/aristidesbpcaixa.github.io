# modelagem_3d
Pedido do dono (30/12/2026, 00:04): "copia apenas o necessário para executar o sistema do novo personagem, depois um botão para exportar". Projeto separado do abpvr: um não usa arquivo do outro.
- `Criador.js` (opções) · `Palco.js` (cena e câmera) · `Exportar.js` (.glb) · `corpo/` (o personagem; veio de `abpvr/nucleo/pessoa/`) · `modelos/estatua`, `modelos/cabeca` · `modelos/esqueleto.glb` (só ossos e as animações parado, andar e correr do `pessoa.glb`).
- Ficaram de fora: roupas, IA, NPCs, armas, jogos, VR e amigos.
- Opção nova: `corpo/novo.js` ou `corpo/medidas.js`; a tela se ajusta sozinha. Arquivo novo entra no mapa por `ferramentas/versao.py`, que fecha a versão (`modelagem_3d_vDDMMAAHHMM.html`).
- Exportar grava uma cópia na pose de descanso. Conferir mudança abrindo o .glb no Blender: malha, ossos e as três animações com os pés no chão.
- A câmera do rosto fica sempre à mesma distância; quem aproxima é a pessoa. Roupa de baixo: corte reto, lisa, sem elástico.
