/* mod_09_pei_registros.js · v1912261321 · PEI Colaborativo
   Registros do PEI: formulários-base, acompanhamento, esclarecimento, relato da família e permissões.
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
/* ---------- formulários por perfil, banco, campos ---------- */
function pgForms(){const C=[];
  if(PEI.isE()){C.push(['/forms/base','🧩','Base pedagógica (item)','itens','Registre objetivos, potencialidades, barreiras e apoios e escolha o que o externo pode ver.'],['/forms/esclarecer','❓','Pedir esclarecimento','esclarecimentos','Faça uma pergunta ao profissional sobre uma contribuição.'],['/contribuicoes/em_analise','⚖️','Decisão da escola','decisoes','Abra a contribuição em análise; o formulário de decisão está no fim da página.'],['/forms/acomp','🔁','Acompanhamento da aplicação','acompanhamentos','Registre como a estratégia acatada ou adaptada está sendo aplicada.'],['/revisoes','🗓️','Revisão do PEI','ciclos','Conclua a revisão e defina a próxima data.'])}
  if(PEI.isX()){C.push(['/nova','✍️','Nova contribuição','contribuicoes','Observação, estratégia, como adaptar à sala de aula e o que quer saber de volta.'],['/forms/resposta','↩️','Responder esclarecimento','esclarecimentos','Responda às perguntas feitas pela escola.']);}
  if(PEI.isF())C.push(['/forms/relato','✍️','Relato da família','relatos','Conte à escola o que observa em casa; você escolhe se os profissionais também veem.']);
  if(!PEI.isF())C.push(['/avaliacao','📝','Avaliação do instrumento','avaliacoes','Cinco critérios de avaliação e comentário livre.']);
  if(PEI.isE())C.push(['/formularios','🧩','Formulários da escola','formularios','Crie formulários, encaminhe por link (WhatsApp, e-mail) e receba as respostas. Só a escola lê e edita.'],['/cadastro/pei','📋','Elaborar PEI','peis','Reúna base pedagógica, decisões e respostas no PEI do aluno.']);
  if(PEI.isX()||PEI.isF())C.push(['/forms/responder','📋','Formulários da escola','respostas','Responda aos formulários criados pela escola. Só a escola lê as respostas.']);
  return ``+'<div class="grid2">'+C.map(([r,ic,t,st,d])=>`<a class="card item fcard" href="#${r}"><i class="si">${PEI.ico(ic)}</i><b>${t}</b><div class="mut">${d}</div></a>`).join('')+'</div>'}

function pgFormBase(){if(!PEI.can('item.descricao','edit'))return '<div class="card err-t">Formulário exclusivo da escola.</div>';
  const op=PEI.alunos().filter(e=>{const c=PEI.cicloDe(e.id);return c&&c.status!=='aguardando_consentimento'});
  const meus=PEI.S.itens.filter(i=>i.criado_por===PEI.me.id&&i.vigente).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em)).slice(0,5);
  return `
  <form class="card" onsubmit="act.baseHub(event)"><label>Estudante</label><select name="estudante" required><option value="">Selecione…</option>${op.map(e=>`<option value="${e.id}">${PEI.esc(PEI.rotulo(e))}</option>`).join('')}</select>
  <label>Tipo</label><select name="tipo">${Object.entries(PEI.TIPO_ITEM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>Descrição</label><textarea name="descricao" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}
  ${PEI.can('item.visivel_externo','edit')?'<label class="opt"><input type="checkbox" name="vis"> Visível ao profissional externo</label><label class="opt"><input type="checkbox" name="visf"> Visível à família</label>':''}<button>Salvar</button></form>
  <h3>Últimos itens seus</h3>${meus.map(i=>`<div class="card">${PEI.badge(PEI.TIPO_ITEM[i.tipo],'mut')} ${PEI.esc(i.descricao)}</div>`).join('')||'<p class="mut">Nenhum ainda.</p>'}`}

function pgFormAcomp(){if(!PEI.isE())return '<div class="card err-t">Formulário exclusivo da escola.</div>';
  const ds=PEI.S.decisoes.filter(d=>d.resultado!=='nao_acatada').filter(d=>{const k=PEI.S.contribuicoes.find(x=>x.id===d.contribuicao_id);return k&&PEI.podeVer(PEI.estDaContrib(k).id)});
  return `<form class="card" onsubmit="act.acompHub(event)"><label>Decisão acatada ou adaptada</label><select name="decisao" required><option value="">Selecione…</option>${ds.map(d=>{const k=PEI.S.contribuicoes.find(x=>x.id===d.contribuicao_id);return `<option value="${d.id}">${PEI.esc(PEI.estDaContrib(k).codigo)} · ${PEI.esc(k.estrategia_sugerida.slice(0,60))}</option>`}).join('')}</select>
  <label>Como está sendo aplicada / resposta observada</label><textarea name="registro" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}<label class="opt"><input type="checkbox" name="vis" checked> Visível ao profissional externo e à família</label><button>Salvar</button></form>`}

function pgFormEscl(){if(!PEI.isE())return '<div class="card err-t">Formulário exclusivo da escola.</div>';const ks=PEI.contribs().filter(k=>['pendente','em_analise'].includes(k.status));
  return `<form class="card" onsubmit="act.esclHub(event)"><label>Contribuição</label><select name="contrib" required><option value="">Selecione…</option>${ks.map(k=>`<option value="${k.id}">${PEI.esc(PEI.estDaContrib(k).codigo)} · ${PEI.esc(PEI.pnome(k.autor_id))} · ${PEI.esc(k.estrategia_sugerida.slice(0,50))}</option>`).join('')}</select>
  <label>Pergunta</label><textarea name="msg" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}<button>Salvar</button></form>${ks.length?'':'<p class="mut">Nenhuma contribuição pendente ou em análise.</p>'}`}

function pgFormResp(){if(!PEI.isX())return '<div class="card err-t">Formulário exclusivo dos profissionais externos.</div>';const ks=PEI.contribs().filter(k=>k.status==='esclarecimento_solicitado');
  return ``+(ks.map(k=>{const u=PEI.S.esclarecimentos.filter(x=>x.contribuicao_id===k.id).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em))[0];
   return `<form class="card" onsubmit="act.responder(event,'${k.id}')"><b>${PEI.esc(PEI.rotulo(PEI.estDaContrib(k)))}</b><div class="mut">Sua estratégia: ${PEI.esc(k.estrategia_sugerida)}</div><div class="card" style="background:var(--soft)"><b>Pergunta da escola:</b> ${PEI.esc(u&&u.mensagem)}</div><label>Sua resposta</label><textarea name="msg" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}<button>Salvar</button></form>`}).join('')||'<p class="mut">Nenhum esclarecimento pendente.</p>')}

function pgFormRelato(){if(!PEI.isF())return '<div class="card err-t">Formulário exclusivo da família.</div>';const fs=(PEI.me.filhos||[]).map(PEI.E).filter(Boolean);
  const meus=PEI.S.relatos.filter(r=>r.autor_id===PEI.me.id).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
  return `
  <form class="card" onsubmit="act.relato(event)"><label>Estudante</label><select name="estudante">${fs.map(e=>`<option value="${e.id}">${PEI.esc(e.codigo)} · ${PEI.esc(e.nome)}</option>`).join('')}</select>
  <label>Tema</label><select name="tema"><option>Rotina e interesses</option><option>Comportamento em casa</option><option>Comunicação</option><option>Autonomia</option><option>Outro</option></select>
  <label>Relato</label><textarea name="texto" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}
  <label>Quem pode ler</label><label class="opt"><input type="radio" name="para" value="escola" checked> Só a escola</label><label class="opt"><input type="radio" name="para" value="escola_e_externos"> A escola e os profissionais que eu liberei</label><button>Salvar</button></form>
  <h3>Seus relatos</h3>${meus.map(r=>`<div class="card">${PEI.badge(r.tema,'mut')}${PEI.badge(r.para==='escola'?'só a escola':'escola e profissionais','mut')}<div>${PEI.esc(r.texto)}</div><div class="mut">${PEI.fd(r.criado_em)}</div></div>`).join('')||'<p class="mut">Nenhum ainda.</p>'}`}

function pgFamilia(){const fs=(PEI.me.filhos||[]).map(PEI.E).filter(Boolean);
  let h=`<div class="card">Olá, <b>${PEI.esc(PEI.me.nome)}</b>. Aqui você acompanha o PEI do seu filho ou filha e decide <b>quem participa</b>. <a href="#/forms/relato">Enviar um relato →</a></div>`;
  fs.forEach(e=>{const c=PEI.cicloDe(e.id),ok=PEI.consentOk(e.id),vs=PEI.S.vinculos.filter(v=>v.estudante_id===e.id&&!v.fim&&PEI.P(v.perfil_id).tipo==='externo'),ds=PEI.contribs().filter(k=>PEI.estDaContrib(k).id===e.id&&PEI.decDe(k.id)).slice(0,3);
   h+=`<div class="card"><b>${PEI.esc(e.codigo)} · ${PEI.esc(e.nome)}</b> <span class="mut">${PEI.esc(e.ano_serie)} · turma ${PEI.esc(e.turma)}</span><div>${PEI.badge(PEI.CICLO[c.status],c.status==='ativo'?'ok':'warn')}${PEI.badge('Próxima revisão: '+PEI.fd(c.data_proxima_revisao),'mut')}</div>
   <h3>Autorização de compartilhamento</h3>`+(ok?`<div>${PEI.badge('autorização vigente','ok')}</div><button class="dng" onclick="act.famRevogar('${e.id}')">Revogar autorização</button>`:`<form onsubmit="act.famAutorizar(event,'${e.id}')"><label class="opt"><input type="checkbox" name="ok"> Autorizo o compartilhamento de informações pedagógicas deste estudante com a escola e com os profissionais que eu liberar.</label><button>Autorizar</button></form>`)+
   `<h3>Profissionais com acesso</h3>`+(vs.map(v=>`<div class="card">${PEI.esc(PEI.pnome(v.perfil_id))} <span class="mut">(${PEI.esc(PEI.ESP[PEI.P(v.perfil_id).esp])})</span> ${v.pausado?PEI.badge('acesso suspenso','err'):PEI.badge('acesso liberado','ok')}<div><button class="sec" onclick="act.famAcesso('${v.id}')">${v.pausado?'Liberar acesso':'Suspender acesso'}</button></div></div>`).join('')||'<p class="mut">Nenhum profissional vinculado.</p>')+
   `<h3>Últimas decisões da escola</h3>`+(ds.map(k=>{const d=PEI.decDe(k.id);return `<a class="card item" href="#/contrib/${k.id}">${PEI.badge(PEI.ST[d.resultado],PEI.STC[d.resultado])} ${PEI.esc(k.estrategia_sugerida)}<div class="mut">${PEI.fd(d.decidido_em)}</div></a>`}).join('')||'<p class="mut">Sem decisões ainda.</p>')+
   `<a class="btn sec" href="#/estudante/${e.id}">Abrir ficha</a><a class="btn sec" href="#/estudante/${e.id}/familia">Relatos</a></div>`});
  return h+`<p class="mut">Você não vê o que a escola mantém interno nem as conversas entre escola e profissionais.</p>`}

function pgCampos(){const roles=['admin','escola','externo','familia'],nm={admin:'Admin master',escola:'Escola',externo:'Externo',familia:'Família'};
  const cel=(k,r)=>{const p=PEI.PERM[k],ed=p.edit.includes(r),v=p.ver==='*'||p.ver.includes(r);return ed?`<td class="e ${r===PEI.me.tipo?'me2':''}">edita</td>`:v?`<td class="y ${r===PEI.me.tipo?'me2':''}">vê</td>`:`<td class="n ${r===PEI.me.tipo?'me2':''}">oculto</td>`};
  const meus=Object.keys(PEI.PERM).filter(k=>PEI.can(k,'ver')),edit=Object.keys(PEI.PERM).filter(k=>PEI.can(k,'edit'));
  return `
  <div class="card scroll"><table class="matriz"><tr><th>Campo</th>${roles.map(r=>`<th class="${r===PEI.me.tipo?'me2':''}">${nm[r]}</th>`).join('')}</tr>${Object.keys(PEI.PERM).map(k=>`<tr><td><code>${k}</code></td>${roles.map(r=>cel(k,r)).join('')}</tr>`).join('')}</table></div>
  <h3>Quais alunos cada perfil enxerga</h3><div class="card scroll"><table><tr><th>Perfil</th><th>Alunos</th><th>Conteúdo pedagógico</th></tr><tr><td>Administração master</td><td>Todos, só cadastro</td><td>Nenhum</td></tr><tr><td>Escola · coordenação</td><td>Todos os ativos</td><td>Completo</td></tr><tr><td>Escola · professor e AEE</td><td>Somente os vinculados</td><td>Completo dos vinculados</td></tr><tr><td>Profissional externo</td><td>Somente os vinculados, com consentimento e acesso mantido pela família</td><td>Itens liberados e as próprias contribuições; sem o nome do aluno</td></tr><tr><td>Família</td><td>Somente o(s) aluno(s) pelo(s) qual(is) responde</td><td>Itens, decisões e acompanhamentos liberados à família e os próprios relatos</td></tr></table></div>`}

/* ---------- formulários criados pela escola, respostas e PEI ---------- */
const CLIN_TXT='Possível dado clínico detectado (laudo, diagnóstico ou medicação). Reescreva em termos de necessidade pedagógica.';
const PEI_CAMPOS=[['metas','Metas e indicadores de progresso'],['adaptacoes','Adaptações curriculares e de sala de aula'],['recursos','Recursos, materiais e responsáveis'],['avaliacao','Como o progresso será acompanhado'],['obs','Observações finais']];
const estrategiasPei=c=>PEI.S.contribuicoes.filter(k=>k.ciclo_id===c.id).map(k=>[k,PEI.decDe(k.id)]).filter(([k,d])=>d&&d.resultado!=='nao_acatada').map(([k,d])=>k.estrategia_sugerida+(d.como_sera_aplicada?' — '+d.como_sera_aplicada:'')+' ['+PEI.ST[d.resultado].toLowerCase()+']');
function corpoPei(eid){
  if(!eid){const l=PEI.alunos().filter(e=>{const c=PEI.cicloDe(e.id);return c&&c.status!=='aguardando_consentimento'});
    return ``+
    (l.map(e=>{const p=PEI.S.peis.find(x=>x.estudante_id===e.id);return `<a class="card item li" href="#/cadastro/pei/${e.id}">${PEI.avx(e.codigo.slice(-3),e.codigo)}<div class="grow"><b>${PEI.esc(PEI.rotulo(e))}</b><div class="mut">${p?'Atualizado em '+PEI.fd(p.atualizado_em)+' · v'+p.versao:'PEI ainda não elaborado'}</div></div><div class="tags">${p?PEI.badge(p.status==='finalizado'?'finalizado':'rascunho',p.status==='finalizado'?'ok':'warn'):PEI.badge('sem PEI','mut')}</div></a>`}).join('')||'<div class="empty">Nenhum aluno com ciclo ativo.</div>')}
  if(!PEI.podeVer(eid))return '<div class="card err-t">Você não tem acesso a este estudante.</div>';
  const e=PEI.E(eid),c=PEI.cicloDe(eid),p=PEI.S.peis.find(x=>x.estudante_id===eid)||{secoes:{},status:'rascunho',versao:0,versoes:[]};
  const lst=a=>a.length?`<ul>${a.map(x=>`<li>${PEI.esc(x)}</li>`).join('')}</ul>`:'<p class="mut">Nada registrado.</p>';
  const rs=PEI.S.respostas.filter(r=>r.estudante_id===eid).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
  return `<a class="back" href="#/cadastro/pei">← Alunos</a><div class="li" style="margin:4px 0 8px">${PEI.avx(e.codigo.slice(-3),e.codigo,'lg')}<div><h2 style="margin:0">${PEI.esc(PEI.rotulo(e))}</h2><div>${PEI.badge('Ciclo '+c.numero+': '+PEI.CICLO[c.status],c.status==='ativo'?'ok':'warn')}${p.versao?PEI.badge('PEI v'+p.versao,'mut'):PEI.badge('sem PEI','mut')}</div></div></div>
  <details class="card" open><summary><b>Compilado automático</b> <span class="mut">(base pedagógica e decisões · <a href="#/estudante/${eid}">editar base</a>)</span></summary>${c.resumo_estudo_de_caso?`<p>${PEI.esc(c.resumo_estudo_de_caso)}</p>`:''}${Object.keys(PEI.TIPO_ITEM).map(t=>`<b>${PEI.TIPO_ITEM[t]}</b>${lst(PEI.S.itens.filter(i=>i.ciclo_id===c.id&&i.vigente&&i.tipo===t).map(i=>i.descricao))}`).join('')}<b>Estratégias acatadas ou adaptadas</b>${lst(estrategiasPei(c))}</details>
  <form class="card" onsubmit="act.peiSalvar(event,'${eid}')"><h3>Elaboração do PEI</h3>${PEI_CAMPOS.map(([k,n])=>`<div><label>${n}</label><textarea name="${k}" oninput="act.chk(this)">${PEI.esc(p.secoes[k])}</textarea><div class="warnbox cl" style="display:none">${CLIN_TXT}</div></div>`).join('')}
  <label>Situação</label><select name="status"><option value="rascunho" ${p.status==='rascunho'?'selected':''}>Rascunho</option><option value="finalizado" ${p.status==='finalizado'?'selected':''}>Finalizado</option></select>
  <div style="margin-top:10px"><button>Salvar PEI</button><button type="button" class="sec" onclick="act.peiTexto('${eid}')">Gerar texto completo</button></div><div class="mut">Salve antes de gerar o texto. Cada salvamento cria uma nova versão.</div></form>
  <details class="card"><summary><b>Respostas dos formulários deste aluno (${rs.length})</b></summary>${rs.map(r=>{const x=PEI.S.formularios.find(y=>y.id===r.formulario_id);return x?`<div class="card"><b>${PEI.esc(x.titulo)}</b> <span class="mut">${PEI.esc(PEI.P(r.autor_id)?PEI.prole(PEI.P(r.autor_id)):'')} · ${PEI.fd(r.criado_em)}</span>${x.campos.map(q=>`<label>${PEI.esc(q.rotulo)}</label>${PEI.esc(PEI.valTxt(q,r.valores[q.id]))}`).join('')}</div>`:''}).join('')||'<p class="mut">Nenhuma resposta.</p>'}</details>
  ${p.versoes.length>1?`<details class="card"><summary class="mut">Histórico de versões (${p.versoes.length})</summary>${p.versoes.slice().reverse().map(v=>`<div class="mut">v${v.v} · ${PEI.fd(v.em)} · ${PEI.esc(PEI.pnome(v.por))} · ${PEI.esc(v.status)}</div>`).join('')}</details>`:''}`}


/* exporta para os outros módulos */
Object.assign(PEI,{pgForms,pgFormBase,pgFormAcomp,pgFormEscl,pgFormResp,pgFormRelato,pgFamilia,pgCampos,CLIN_TXT,PEI_CAMPOS,estrategiasPei,corpoPei});
})();
