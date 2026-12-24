/* mod_05_pei_acesso.js · v1912261321 · PEI Colaborativo
   Acesso do PEI: login por perfil, menu lateral, roteador e início.
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
/* ---------- telas ---------- */
const AVISO_CLIN='<div class="mut">Não inclua dados clínicos desnecessários (diagnóstico, laudo, medicação). Registre apenas o que ajuda a decisão pedagógica.</div><div class="warnbox cl" style="display:none">Possível dado clínico detectado (laudo, diagnóstico ou medicação). Reescreva em termos de necessidade pedagógica.</div>';
function pgLogin(){const G=[['admin','Administração master'],['escola','Escola'],['externo','Profissionais externos'],['familia','Famílias (responsáveis)']];
  const contas=G.map(([t,n])=>{const l=PEI.S.perfis.filter(p=>p.tipo===t&&p.ativo&&p.criado_em===undefined);return l.length?`<div class="gt">${n}</div>`+l.map(p=>`<button type="button" class="demo" onclick="act.preencher('${PEI.esc(p.email)}')">${PEI.av(p.nome)}<span><b>${PEI.esc(p.nome)}</b><small>${PEI.esc(PEI.prole(p))} · ${PEI.esc(p.email)}</small></span></button>`).join(''):''}).join('');
  return `<div class="lk"><div class="box"><div class="brand"><span class="logo">P</span><span>${PEI.esc((typeof PEI.escolaNome==='function'&&PEI.escolaNome())||'PEI Colaborativo')}</span></div>
<h2>Entrar</h2><p class="mut">Os acessos são criados pela administração. Não há auto-cadastro.</p><p class="mut"><b>Versão de demonstração:</b> use apenas dados fictícios.</p>
<form onsubmit="act.entrar(event)"><label>E-mail</label><input name="email" type="email" autocomplete="username" required>
<label>Senha</label><input name="senha" type="password" autocomplete="current-password" required>
<details><summary><b>Termo de uso e aceite (T01)</b></summary><p class="mut">Este instrumento apoia a comunicação entre a escola e profissionais externos no ciclo do PEI. <b>Não substitui o PEI</b>, não garante melhoria da aprendizagem e esta é uma versão de demonstração: <b>não digite dados reais</b>. Registre apenas informações pedagogicamente pertinentes; <b>não inclua diagnóstico, laudo ou medicação</b>. A decisão pedagógica é sempre da escola. Seus acessos são registrados (auditoria).</p></details>
<label class="opt"><input type="checkbox" name="aceite" required> Li e aceito o termo de uso (versão ${PEI.TERMO_VER}).</label>
<button style="width:100%;margin-top:10px">Entrar</button></form>
<details style="margin-top:18px"><summary><b>Contas de acesso</b></summary><p class="mut">Senha padrão: <b>demo1234</b>. Toque para preencher o e-mail.</p>${contas}</details>
<details style="margin-top:12px"><summary><b>Problemas para entrar?</b></summary><p class="mut">Apaga TODO o banco deste aparelho (dados do PEI, agentes e conexões) e volta ao estado inicial com as contas de exemplo. Faça um backup antes, se puder.</p><button type="button" style="background:#b91c1c" onclick="act.apagarBanco()">🗑️ Apagar banco de dados</button></details>
</div></div>`}

const CAD3=['CADASTROS',[['cadastro/alunos','🧒','Alunos'],['cadastro/externos','🩺','Profissionais externos'],['cadastro/escola','🏫','Equipe escolar']]];
function menuDef(){
  const comum=['SISTEMA',[['avaliacao','📝','Avaliação do instrumento'],['campos','🔐','Permissões'],['suporte','🛟','Suporte']]];
  if(PEI.isF())return [['PRINCIPAL',[['painel','🏠','Painel'],['contatos','📇','Contatos'],['mesas','🗨️','Mesas'],['forms','📋','Formulários'],['estudantes','🧒','Ficha do meu filho(a)'],['contribuicoes','💬','Devolutivas da escola']]],['SISTEMA',[['campos','🔐','Permissões'],['suporte','🛟','Suporte']]]];
  if(PEI.isA())return [['PRINCIPAL',[['painel','📊','Painel'],['contatos','📇','Contatos'],['revisoes','🗓️','Prazos de revisão'],['relatorio','📈','Relatório agregado'],['auditoria','🕵️','Auditoria']]],CAD3,['FORMULÁRIOS',[['formularios','📋','Formulários'],['formularios/novo','➕','Criar formulário']]],['SISTEMA',[['escola','🏫','Dados da escola'],['suporte','🛟','Suporte']]]];
  if(PEI.isE())return [['PRINCIPAL',[['painel','📊','Painel'],['contatos','📇','Contatos'],['mesas','🗨️','Mesas'],['contribuicoes','💬','Analisar e decidir'],['forms','📋','Registros'],['revisoes','🗓️','Revisão do PEI'],['estudantes','🧒','Estudantes']]],CAD3,['FORMULÁRIOS',[['formularios','📋','Meus formulários'],['formularios/novo','➕','Criar formulário'],['formularios/importar','📥','Importar respostas']]],['PEI',[['cadastro/pei','📋','Elaborar PEI']]],['SISTEMA',[['escola','🏫','Dados da escola'],['avaliacao','📝','Avaliação do instrumento'],['campos','🔐','Permissões'],['suporte','🛟','Suporte']]]];
  return [['PRINCIPAL',[['painel','📊','Painel'],['contatos','📇','Contatos'],['mesas','🗨️','Mesas'],['forms','📋','Formulários'],['nova','✍️','Nova contribuição'],['contribuicoes','💬','Minhas contribuições'],['estudantes','🧒','Meus estudantes']]],comum]}
const CADR={alunos:/^\/(cadastro\/alunos|cadastro$|alunos?(\/|$))/,externos:/^\/cadastro\/externos/,escola:/^\/cadastro\/escola/,pei:/^\/cadastro\/pei/};
const ativo=r=>(r==='formularios'?/^\/formularios(\/(editar|enviar|respostas)\b|$)/.test(PEI.ROUTE):/^formularios\//.test(r)?PEI.ROUTE==='/'+r:false)||(/^cadastro\//.test(r)?(CADR[r.slice(9)].test(PEI.ROUTE)||(r==='cadastro/alunos'&&/^\/usuario\//.test(PEI.ROUTE)&&!(PEI.S.perfis.find(x=>x.id===PEI.ROUTE.split('/')[2])||{tipo:'familia'}).tipo.match(/externo|escola/))||(/^\/usuario\//.test(PEI.ROUTE)&&(PEI.S.perfis.find(x=>x.id===PEI.ROUTE.split('/')[2])||{}).tipo===r.slice(9).replace('externos','externo'))):false)||PEI.ROUTE==='/'+r||(r==='estudantes'&&/^\/estudante/.test(PEI.ROUTE))||(r==='contribuicoes'&&/^\/contrib/.test(PEI.ROUTE))||(r==='nova'&&/^\/nova/.test(PEI.ROUTE));
const TITC={alunos:'Alunos',externos:'Profissionais externos',escola:'Equipe escolar',pei:'Elaborar PEI'};
const TIT={painel:'Painel',cadastro:'Cadastro',alunos:'Cadastro',aluno:'Aluno',usuarios:'Cadastro',usuario:'Acesso',estudantes:'Estudantes',estudante:'Estudante',contribuicoes:'Contribuições',contrib:'Contribuição',nova:'Contribuição',forms:'Formulários',revisoes:'Revisões',avaliacao:'Avaliação',campos:'Permissões',contatos:'Contatos',relatorio:'Relatório',auditoria:'Auditoria',conta:'Minha conta',escola:'Dados da escola',suporte:'Suporte',mesas:'Mesas',mesa:'Mesa redonda'};
const TITF={novo:'Criar formulário',editar:'Editar formulário',enviar:'Encaminhar',respostas:'Respostas',importar:'Importar respostas'};
function tituloTela(rt){const s=PEI.ROUTE.split('/')[2];if(rt==='cadastro')return TITC[s]||'Alunos';if(rt==='formularios')return TITF[s]||'Formulários';if(rt==='forms'&&PEI.isE())return 'Registros';return TIT[rt]||'PEI'}

/* ---------- menu lateral (o ERP fornece a gaveta; o PEI preenche a parte dele) ---------- */
function menuHtml(){
  if(!PEI.me)return '';
  const B='w-full text-left px-3 py-3 rounded font-bold text-sm flex items-center gap-2 ';
  return `<div class="flex items-center gap-2 px-1 pt-1 text-white">${PEI.av(PEI.me.nome)}<div class="min-w-0"><b class="block text-sm truncate">${PEI.esc(PEI.me.nome.replace(/\s*\(.*?\)/,''))}</b><span class="block text-xs text-gray-400 truncate">${PEI.esc(PEI.prole(PEI.me))}</span></div></div>`
   +menuDef().map(([t,its])=>`<p class="text-xs text-gray-400 uppercase pt-2">${PEI.esc(t)}</p>`+its.map(([r,ic,l])=>`<button type="button" data-pei="/${r}" class="${B}${ativo(r)?'bg-adminRed text-white':'bg-gray-300 text-gray-700'}" onclick="act.ir('/${r}')">${PEI.ico(ic)} ${PEI.esc(l)}</button>`).join('')).join('')
   +`<p class="text-xs text-gray-400 uppercase pt-2">CONTA</p><button type="button" class="${B}${PEI.ROUTE==='/conta'?'bg-adminRed text-white':'bg-gray-300 text-gray-700'}" onclick="act.ir('/conta')">${PEI.ico('👤')} Minha conta</button><button type="button" class="${B}bg-gray-300 text-red-700" onclick="act.sair()">${PEI.ico('🚪')} Sair</button>`}
function menuAtualizar(){const el=document.getElementById('menu-pei');if(el)el.innerHTML=menuHtml();
  /* a barra do rodapé: Config e Fontes só para administração e escola; o Chat de suporte para todos os perfis logados */
  const adm=!!PEI.me&&(PEI.isA()||PEI.isE());
  [['bar-config',adm],['bar-fontes',adm],['bar-chat',!!PEI.me]].forEach(([id,v])=>{const b=document.getElementById(id);if(b)b.style.display=v?'':'none'});
  document.body.classList.toggle('pei-logado',!!PEI.me);
  if(typeof window.agenteAoPerfil==='function')window.agenteAoPerfil(PEI.me?{id:PEI.me.id,tipo:PEI.me.tipo,nome:PEI.me.nome}:null)}

/* ---------- peças da página (cada tela do PEI é desenhada dentro do palco do ERP) ---------- */
function shell(inner){
  const tm=inner.match(/<div class="tabs">.*?<\/div>/s),tabsTop=tm?tm[0]:'';if(tm)inner=inner.replace(tm[0],'');
  const cm=inner.match(/<div class="chips">.*?<\/div>/s),chipsTop=cm?cm[0]:'';if(cm)inner=inner.replace(cm[0],'');
  /* campo de filtro da própria tela: sobe para a barra fixa e substitui a busca geral (um campo só) */
  const bm=inner.match(/<input class="busca" placeholder="([^"]*)"[^>]*>/),ph=bm?bm[1]:'Pesquisar…';inner=inner.replace(/<input class="busca"[^>]*>/g,'');
  const rt=PEI.ROUTE.replace(/^\//,'').split('/')[0]||'painel';
  return `<div class="pei"><header class="topbar"><b class="tbt">${PEI.esc(tituloTela(rt))}</b><div class="sb"><input id="sbusca" type="search" placeholder="${ph}" autocomplete="off" oninput="${bm?'act.filtrar(this)':'act.busca(this)'}" aria-label="Pesquisar"><div id="sres" class="sres" style="display:none"></div></div>${tabsTop?`<div class="tbtabs">${tabsTop}</div>`:''}${chipsTop?`<div class="tbchips">${chipsTop}</div>`:''}</header>
  <main>${PEI.UI.exp?`<div class="card"><b>Exportação: ${PEI.esc(PEI.UI.exp.nome)}</b><div class="mut">Copie o texto e salve em um arquivo com este nome.</div><textarea id="exptxt" readonly style="min-height:160px">${PEI.esc(PEI.UI.exp.text)}</textarea><button onclick="act.copiar()">Copiar</button><button class="sec" onclick="act.fecharExp()">Fechar</button></div>`:''}
  ${PEI.me&&PEI.me.trocar_senha&&PEI.ROUTE!=='/conta'?`<div class="warnbox">Sua senha foi definida pela administração. <a href="#/conta">Troque-a agora</a>.</div>`:''}
  ${inner}</main></div>`}

/* ---------- roteador do PEI ---------- */
/* Cada família de rota pertence a um módulo; se o arquivo do módulo não estiver carregado, a tela avisa em vez de quebrar o sistema. */
const MODS={painel:['mod_07_pei_acompanhamento.js','pgPainel'],estudantes:['mod_07_pei_acompanhamento.js','pgEstudantes'],estudante:['mod_07_pei_acompanhamento.js','pgEstudante'],contribuicoes:['mod_07_pei_acompanhamento.js','pgContribs'],contrib:['mod_07_pei_acompanhamento.js','pgContrib'],nova:['mod_07_pei_acompanhamento.js','pgNova'],revisoes:['mod_07_pei_acompanhamento.js','pgRevisoes'],avaliacao:['mod_07_pei_acompanhamento.js','pgAval'],relatorio:['mod_07_pei_acompanhamento.js','pgRel'],auditoria:['mod_07_pei_acompanhamento.js','pgAud'],
  forms:['mod_09_pei_registros.js','pgForms'],campos:['mod_09_pei_registros.js','pgCampos'],formularios:['mod_08_pei_formularios.js','pgFormularios'],
  cadastro:['mod_06_pei_cadastros.js','pgCadastro'],alunos:['mod_06_pei_cadastros.js','pgCadastro'],aluno:['mod_06_pei_cadastros.js','pgAluno'],usuarios:['mod_06_pei_cadastros.js','pgCadastro'],usuario:['mod_06_pei_cadastros.js','pgUsuario'],contatos:['mod_06_pei_cadastros.js','pgContatos'],mesas:['mod_12_pei_mesa.js','pgMesas'],mesa:['mod_12_pei_mesa.js','pgMesa'],escola:['mod_11_pei_escola.js','pgEscola'],suporte:['mod_11_pei_escola.js','pgSuporte'],conta:['mod_06_pei_cadastros.js','pgConta']};
function rotaHtml(){
  const p=PEI.ROUTE.replace(/^\//,'').split('/'),r=p[0]||'painel';
  const m=MODS[r]||MODS.painel;if(typeof PEI[m[1]]!=='function')return '<div class="card"><b>Módulo não carregado</b><p class="mut">Esta tela depende do arquivo <code>'+PEI.esc(m[0])+'</code>. Os demais módulos continuam funcionando.</p></div>';
  return r==='painel'?PEI.pgPainel():r==='estudantes'?PEI.pgEstudantes():r==='estudante'?PEI.pgEstudante(p[1],p[2]):r==='contribuicoes'?PEI.pgContribs(p[1]):r==='forms'?(p[1]==='base'?PEI.pgFormBase():p[1]==='acomp'?PEI.pgFormAcomp():p[1]==='esclarecer'?PEI.pgFormEscl():p[1]==='resposta'?PEI.pgFormResp():p[1]==='relato'?PEI.pgFormRelato():p[1]==='responder'?PEI.pgFormResponder(p[2]):PEI.pgForms()):r==='campos'?PEI.pgCampos():r==='contatos'?PEI.pgContatos():r==='contrib'?PEI.pgContrib(p[1]):r==='nova'?PEI.pgNova(p[1],p[2]):r==='revisoes'?PEI.pgRevisoes():r==='avaliacao'?PEI.pgAval():r==='formularios'?PEI.pgFormularios(p[1],p[2],p[3]):r==='cadastro'?PEI.pgCadastro(p[1],p[2],p[3]):r==='alunos'?PEI.pgCadastro('alunos',p[1]):r==='aluno'?(p[1]==='novo'?PEI.pgAlunoNovo():PEI.pgAluno(p[1])):r==='usuarios'?PEI.pgCadastro(({escola:'escola',externo:'externos'})[p[1]]||'acoes'):r==='usuario'?(p[1]==='novo'?PEI.pgUsuarioNovo():PEI.pgUsuario(p[1])):r==='conta'?PEI.pgConta():r==='mesas'?PEI.pgMesas():r==='mesa'?PEI.pgMesa(p[1],p[2],p[3]):r==='escola'?PEI.pgEscola():r==='suporte'?PEI.pgSuporte():r==='relatorio'?PEI.pgRel():r==='auditoria'?PEI.pgAud():PEI.pgPainel()}
function route(){
  const app=PEI.raiz;if(!app)return;
  if(PEI.PUBF){app.innerHTML='<div class="pei">'+PEI.pgPublico()+'</div>';return}
  if(/^\/cadastro\/formularios/.test(PEI.ROUTE))PEI.ROUTE='/formularios';
  if(PEI.UI.impCode&&PEI.me&&PEI.isE()&&PEI.ROUTE!=='/formularios/importar')PEI.ROUTE='/formularios/importar';
  if(PEI.me&&(!PEI.P(PEI.me.id)||!PEI.P(PEI.me.id).ativo))PEI.me=null;
  if(!PEI.me){app.innerHTML='<div class="pei">'+pgLogin()+'</div>';menuAtualizar();return}
  let h;try{h=rotaHtml()}catch(x){h='<div class="card err-t">Erro ao montar a tela: '+PEI.esc(x.message)+'</div>'}
  const y=window.scrollY;app.innerHTML=shell(h);window.scrollTo(0,y);menuAtualizar()}
/* o ERP chama isto ao abrir qualquer item do menu */
function montar(raiz){PEI.raiz=raiz;route()}
function ir(rota){PEI.ROUTE=rota;PEI.UI.edit=null;fecharMenu();const el=document.getElementById('app-root');
  if(typeof ERP_MODULOS==='object'&&ERP_MODULOS.pei&&abaAtual!=='pei')mostrarAba('pei');else route();window.scrollTo(0,0)}
document.addEventListener('click',e=>{const b=document.getElementById('sres');if(b&&!(e.target.closest&&e.target.closest('.sb')))b.style.display='none'});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#/"]');if(a){e.preventDefault();ir(a.getAttribute('href').slice(1))}});

/* ---------- início (depois que o ERP abriu o banco cifrado) ---------- */
async function iniciar(){
  await PEI.loadAll();
  {const sv=PEI.S.config.find(c=>c.id==='schema');if(!PEI.S.perfis.length||!sv||sv.valor!=='v5'){await PEI.seed();await PEI.flush()}}
  if(!PEI.S.formularios.length&&PEI.S.perfis.some(p=>p.id==='p-aee')&&PEI.S.estudantes.some(e=>e.id==='s1')){PEI.seedForms();await PEI.flush()}
  if(typeof PEI.seedEscola==='function'&&!PEI.S.config.find(c=>c.id==='escola')){PEI.seedEscola();await PEI.flush()}
  if(typeof PEI.seedMesa==='function'&&!PEI.S.config.find(c=>c.id==='mesa-seed')&&PEI.S.estudantes.some(e=>e.id==='s1')&&PEI.S.perfis.some(x=>x.id==='p-aee')){PEI.seedMesa();await PEI.flush()}
  const s=PEI.S.config.find(c=>c.id==='sessao');PEI.me=(!PEI.semSessao&&s&&s.valor&&PEI.P(s.valor))||null;
  if(PEI.semSessao){PEI.semSessao=false;if(s&&s.valor){PEI.save('config',{id:'sessao',valor:''});await PEI.flush()}}
  PEI.pronto=true;menuAtualizar()}
function mostrarBloqueio(motivo){const r=document.getElementById('app-root');if(!r)return;
  const msg=motivo==='cripto'?'Este endereço não permite a criptografia do navegador. Abra o sistema por HTTPS ou localhost.':'Este aparelho tem um banco protegido por uma senha antiga, que não é mais usada. Para entrar, apague o banco e comece de novo (as contas de exemplo voltam).';
  r.innerHTML='<div class="pei"><div class="lk"><div class="box"><div class="brand"><span class="logo">P</span><span>PEI Colaborativo</span></div><h2>Não foi possível abrir o banco</h2><p class="mut">'+msg+'</p><button type="button" style="background:#b91c1c;width:100%" onclick="act.apagarBanco()">🗑️ Apagar banco de dados</button></div></div></div>'}
PEI.mostrarBloqueio=mostrarBloqueio;
function aoBloquear(){PEI.semSessao=true;PEI.me=null;PEI.S={};PEI.pronto=false;PEI.UI={edit:null,exp:null,menu:false};PEI.ROUTE='/painel';menuAtualizar()}
/* link público de formulário: não exige a senha do aparelho nem o login do PEI */
function iniciarPublico(raiz){PEI.raiz=raiz;PEI.pubInit();route()}
window.addEventListener('hashchange',()=>{if(PEI.pronto&&/^#(f|imp)=/.test(location.hash)){PEI.PUBF=null;PEI.pubInit();route()}});
PEI.iniciar=iniciar;PEI.aoBloquear=aoBloquear;PEI.iniciarPublico=iniciarPublico;PEI.montar=montar;PEI.ir=ir;PEI.menuAtualizar=menuAtualizar;

if(window.ERP_MODULOS)window.ERP_MODULOS.pei={desenhar:montar};

/* exporta para os outros módulos */
Object.assign(PEI,{AVISO_CLIN,pgLogin,CAD3,menuDef,CADR,ativo,TITC,TIT,TITF,tituloTela,menuHtml,menuAtualizar,shell,MODS,rotaHtml,route,montar,ir,iniciar,mostrarBloqueio,aoBloquear,iniciarPublico});
})();
