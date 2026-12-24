/* mod_07_pei_acompanhamento.js · v1912261321 · PEI Colaborativo
   Acompanhamento: painel, estudantes, contribuições, revisões, avaliação, relatório e auditoria.
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
function pgPainel(){
  if(PEI.isF())return PEI.pgFamilia();if(PEI.isA())return PEI.pgPainelAdmin();
  const ks=PEI.contribs(),n=s=>ks.filter(k=>k.status===s).length,al=ks.filter(k=>k.status==='pendente'&&PEI.dias(k.enviada_em)>=PEI.cfg('alerta_pend'));
  const cs=PEI.S.ciclos.filter(c=>PEI.podeVer(c.estudante_id)&&['ativo','em_revisao'].includes(c.status)&&c.data_proxima_revisao);
  const venc=cs.filter(c=>new Date(c.data_proxima_revisao)<new Date()),prox=cs.filter(c=>{const d=-PEI.dias(c.data_proxima_revisao);return d>=0&&d<=PEI.cfg('aviso_rev')});
  const IC_H=[[/revis/,'🗓️'],[/esclarec/,'❓'],[/rascunho/,'✍️'],[/analise/,'⚖️']];const card=(l,v,h,ic)=>`<a class="card stat item" href="${h}"><i class="si">${PEI.ico(ic||(IC_H.find(([r])=>r.test(h))||[0,'💬'])[1])}</i><b>${v}</b>${l}</a>`;let h=PEI.ph('Olá, '+PEI.esc(PEI.me.nome.replace(/\s*\(.*?\)/,'').split(' ').slice(0,2).join(' ')),PEI.esc(PEI.prole(PEI.me)),`<a class="btn" href="#/forms">${PEI.ico('📋')} Formulários</a>`);
  if(PEI.isX()){const nova=ks.filter(k=>['acatada','adaptada','nao_acatada'].includes(k.status)).length,esc_=n('esclarecimento_solicitado');
    h+=`<div class="grid">${card('Devolutivas novas',nova,'#/contribuicoes')}${card('Esclarecimentos pedidos a você',esc_,'#/contribuicoes/esclarecimento_solicitado')}${card('Aguardando a escola',n('pendente')+n('em_analise'),'#/contribuicoes')}${card('Rascunhos',PEI.S.contribuicoes.filter(k=>k.autor_id===PEI.me.id&&k.status==='rascunho').length,'#/contribuicoes/rascunho')}</div>`;
    if(esc_)h+=`<div class="card"><b>Atenção:</b> a escola pediu esclarecimento em ${esc_} contribuição(ões). Responda para que a análise continue.</div>`;
    h+=`<h3>Seus estudantes</h3>`+(PEI.alunos().map(e=>`<a class="card item" href="#/estudante/${e.id}"><b>${PEI.esc(PEI.rotulo(e))}</b></a>`).join('')||'<p class="mut">Nenhum estudante vinculado.</p>')}
  else{h+=`<div class="grid">${card('Pendentes de análise',n('pendente'),'#/contribuicoes/pendente')}${card('Em análise',n('em_analise'),'#/contribuicoes/em_analise')}${card('Aguardando o externo',n('esclarecimento_solicitado'),'#/contribuicoes/esclarecimento_solicitado')}${card('Revisões vencidas ou próximas',venc.length+prox.length,'#/revisoes')}</div>`;
    if(al.length)h+=`<div class="card"><b class="err-t">Alerta:</b> ${al.length} contribuição(ões) pendente(s) há ${PEI.cfg('alerta_pend')} dias ou mais, sem devolutiva ao profissional.${al.map(k=>`<br><a href="#/contrib/${k.id}">${PEI.esc(PEI.estDaContrib(k).codigo)} · ${PEI.esc(PEI.pnome(k.autor_id))} · há ${PEI.dias(k.enviada_em)} dias</a>`).join('')}</div>`;
    if(venc.length)h+=`<div class="card"><b class="err-t">Revisão vencida:</b>${venc.map(c=>`<br><a href="#/estudante/${c.estudante_id}">${PEI.esc(PEI.E(c.estudante_id).codigo)}</a> (prevista em ${PEI.fd(c.data_proxima_revisao)})`).join('')}</div>`;
    if(PEI.isA()){const sem=PEI.S.estudantes.filter(e=>e.ativo&&!PEI.consentOk(e.id));if(sem.length)h+=`<div class="card"><b>Cadastro:</b> ${sem.length} estudante(s) sem consentimento vigente (${sem.map(e=>e.codigo).join(', ')}). <a href="#/cadastro/alunos/consentimento">Resolver</a></div>`}}
  const rec=PEI.S.auditoria.filter(a=>a.perfil_id===PEI.me.id).sort((a,b)=>new Date(b.em)-new Date(a.em)).slice(0,5);
  h+=`<h3>Meus registros recentes</h3><div class="card">${rec.map(a=>`<div class="mut">${new Date(a.em).toLocaleString('pt-BR')} · ${PEI.esc(a.acao)} em <code>${PEI.esc(a.tabela)}</code></div>`).join('')||'<span class="mut">Nada ainda.</span>'}</div>`;
  return h}

function pgEstudantes(){if(PEI.isA())return PEI.pgCadastro('alunos');const l=PEI.alunos();return ``+
  (l.map(e=>{const c=PEI.cicloDe(e.id),np=PEI.contribs().filter(k=>PEI.estDaContrib(k).id===e.id&&k.status==='pendente').length;
   return `<a class="card item li" href="#/estudante/${e.id}">${PEI.avx(e.codigo.slice(-3),e.codigo)}<div class="grow"><b>${PEI.esc(PEI.rotulo(e))}</b><div class="mut">${PEI.can('estudante.turma','ver')?PEI.esc(e.ano_serie)+' · turma '+PEI.esc(e.turma)+' · ':''}próxima revisão: ${PEI.fd(c.data_proxima_revisao)}${np&&!PEI.isX()?' · '+np+' pendente(s)':''}</div></div><div class="tags">${PEI.badge(PEI.CICLO[c.status],c.status==='ativo'?'ok':'warn')}</div></a>`}).join('')||'<div class="empty">Nenhum estudante disponível para este perfil.</div>')}

function eventos(e,c){const ev=[],ks=PEI.contribs().filter(k=>k.ciclo_id===c.id);
  PEI.S.itens.filter(i=>i.ciclo_id===c.id&&PEI.itemOk(i)).forEach(i=>ev.push([i.criado_em,`Base pedagógica: ${PEI.TIPO_ITEM[i.tipo].toLowerCase()} (v${i.versao}) por ${PEI.pnome(i.criado_por)}`,PEI.esc(i.descricao)]));
  ks.forEach(k=>{if(k.enviada_em)ev.push([k.enviada_em,`Contribuição enviada por ${PEI.pnome(k.autor_id)} (v${k.versao})`,`<a href="#/contrib/${k.id}">${PEI.esc(k.estrategia_sugerida)}</a>`]);
    if(!PEI.isF())PEI.S.esclarecimentos.filter(x=>x.contribuicao_id===k.id).forEach(x=>ev.push([x.criado_em,`Esclarecimento · ${PEI.pnome(x.autor_id)}`,PEI.esc(x.mensagem)]));
    const d=PEI.decDe(k.id);if(d){ev.push([d.decidido_em,`Decisão da escola: ${PEI.ST[d.resultado]}`,PEI.esc(d.justificativa)]);PEI.S.acompanhamentos.filter(a=>a.decisao_id===d.id&&((!PEI.isX()&&!PEI.isF())||a.visivel_externo)).forEach(a=>ev.push([a.criado_em,'Acompanhamento da aplicação',PEI.esc(a.registro)]));
      if(d.devolutiva_visualizada_em)ev.push([d.devolutiva_visualizada_em,'Devolutiva visualizada pelo profissional',''])}});
  PEI.relatosDe(e.id).forEach(r=>ev.push([r.criado_em,'Relato da família ('+PEI.esc(r.tema)+')',PEI.esc(r.texto)]));
  (c.revisoes||[]).forEach(r=>ev.push([r.em,'Revisão do PEI registrada',PEI.esc(r.nota)]));
  return ev.sort((a,b)=>new Date(b[0])-new Date(a[0]))}

function pgEstudante(id,tab){if(PEI.isA())return PEI.pgAluno(id);const e=PEI.E(id);if(!e||!PEI.podeVer(id))return '<div class="card err-t">Você não tem acesso a este estudante.</div>';PEI.aud('select','estudantes',id);
  tab=tab||'base';const c=PEI.cicloDe(id);
  const tabs=[['base','Base pedagógica'],['contrib',PEI.isF()?'Decisões':'Contribuições'],['familia','Relatos da família'],['linha','Linha do tempo']];
  let h=`<div class="li" style="margin:4px 0 8px">${PEI.avFoto(e,'lg')}<div><h2 style="margin:0">${PEI.esc(PEI.rotulo(e))}</h2><div>${PEI.badge('Ciclo '+c.numero+': '+PEI.CICLO[c.status],c.status==='ativo'?'ok':'warn')}${PEI.badge('Próxima revisão: '+PEI.fd(c.data_proxima_revisao),'mut')}${PEI.can('estudante.turma','ver')?PEI.badge('Turma '+PEI.esc(e.turma),'mut'):''}${PEI.can('consentimento.situacao','ver')?PEI.badge(PEI.consentOk(id)?'consentimento vigente':'sem consentimento',PEI.consentOk(id)?'ok':'err'):''}</div></div></div>`;
  if(PEI.can('ciclo.resumo_estudo_de_caso','edit')&&c.status!=='aguardando_consentimento')h+=`<form class="card" onsubmit="act.resumo(event,'${c.id}')"><b>Resumo pedagógico do estudo de caso</b><textarea name="resumo" oninput="act.chk(this)">${PEI.esc(c.resumo_estudo_de_caso)}</textarea>${PEI.AVISO_CLIN}<button class="sec">Salvar resumo</button></form>`;
  else if(c.resumo_estudo_de_caso)h+=`<div class="card"><b>Resumo pedagógico do estudo de caso</b><p>${PEI.esc(c.resumo_estudo_de_caso)}</p></div>`;
  h+=`<div class="tabs">${tabs.map(([k,n])=>`<a class="${k===tab?'on':''}" href="#/estudante/${id}/${k}">${n}</a>`).join('')}</div>`;
  if(tab==='base'){Object.keys(PEI.TIPO_ITEM).forEach(t=>{const l=PEI.itensDo(c.id).filter(i=>i.tipo===t);h+=`<h3>${PEI.TIPO_ITEM[t]}</h3>`+(l.map(i=>{
      if(PEI.UI.edit===i.id)return `<form class="card" onsubmit="act.itemSave(event,'${i.id}')"><textarea name="descricao" oninput="act.chk(this)">${PEI.esc(i.descricao)}</textarea>${PEI.AVISO_CLIN}<label class="opt"><input type="checkbox" name="vis" ${i.visivel_externo?'checked':''}> Visível ao profissional externo</label><label class="opt"><input type="checkbox" name="visf" ${i.visivel_familia?'checked':''}> Visível à família</label><button>Salvar nova versão</button><button type="button" class="sec" onclick="act.itemCancel()">Cancelar</button></form>`;
      const hist=PEI.S.itens.filter(x=>x.item_origem_id&&x.item_origem_id===i.item_origem_id&&x.id!==i.id).sort((a,b)=>b.versao-a.versao);
      return `<div class="card">${PEI.esc(i.descricao)} ${PEI.badge('v'+i.versao,'mut')}${PEI.can('item.visivel_externo','ver')?(i.visivel_externo?PEI.badge('visível ao externo','ok'):PEI.badge('interno','mut'))+(i.visivel_familia?PEI.badge('visível à família','ok'):''):''}
      ${PEI.can('item.descricao','edit')?`<div><button class="sec" onclick="act.itemEdit('${i.id}')">Editar</button><button class="sec" onclick="act.itemVis('${i.id}')">${i.visivel_externo?'Ocultar do externo':'Liberar ao externo'}</button><button class="sec" onclick="act.itemVisF('${i.id}')">${i.visivel_familia?'Ocultar da família':'Liberar à família'}</button></div>`:''}
      ${hist.length&&PEI.can('item.visivel_externo','ver')?`<details><summary class="mut">Histórico (${hist.length})</summary>${hist.map(x=>`<div class="mut">v${x.versao} · ${PEI.fd(x.criado_em)} · ${PEI.esc(x.descricao)}</div>`).join('')}</details>`:''}</div>`}).join('')||'<p class="mut">Nada registrado'+(PEI.isX()?' ou liberado a você.':'.')+'</p>');
    if(PEI.isE()&&c.status!=='aguardando_consentimento')h+=`<details><summary><b>+ Adicionar item</b></summary><form class="card" onsubmit="act.itemAdd(event,'${c.id}','${t}')"><textarea name="descricao" oninput="act.chk(this)" required></textarea>${PEI.AVISO_CLIN}<label class="opt"><input type="checkbox" name="vis"> Visível ao profissional externo</label><label class="opt"><input type="checkbox" name="visf"> Visível à família</label><button>Adicionar</button></form></details>`})}
  if(tab==='contrib'){const l=PEI.contribs().filter(k=>k.ciclo_id===c.id&&(!PEI.isF()||PEI.decDe(k.id)));
    if(PEI.isX()){const rasc=PEI.S.contribuicoes.filter(k=>k.ciclo_id===c.id&&k.autor_id===PEI.me.id&&k.status==='rascunho');l.push(...rasc.filter(r=>!l.includes(r)))}
    if(PEI.isX()&&PEI.consentOk(id)&&c.status!=='encerrado')h+=`<a class="btn" href="#/nova/${c.id}">+ Nova contribuição</a>`;
    h+=l.map(listaK).join('')||'<p class="mut">Nenhuma contribuição neste ciclo.</p>'}
  if(tab==='familia'){const rs=PEI.relatosDe(id);h+=(PEI.isF()?'<a class="btn" href="#/forms/relato">+ Novo relato</a>':'')+(rs.map(r=>`<div class="card">${PEI.badge(r.tema,'mut')}${PEI.isX()?'':PEI.badge(r.para==='escola'?'só a escola':'escola e profissionais','mut')}<div>${PEI.esc(r.texto)}</div><div class="mut">${PEI.fd(r.criado_em)} · ${PEI.esc(PEI.pnome(r.autor_id))}</div></div>`).join('')||'<p class="mut">Nenhum relato.</p>')}
  if(tab==='linha')h+=`<div class="tl">${eventos(e,c).map(([d,t,b])=>`<div><div class="mut">${PEI.fd(d)}</div><b>${t}</b><div>${b}</div></div>`).join('')||'<p class="mut">Sem eventos.</p>'}</div>`;
  return h}

function listaK(k){const e=PEI.estDaContrib(k),al=k.status==='pendente'&&!PEI.isX()&&PEI.dias(k.enviada_em)>=PEI.cfg('alerta_pend');
  return `<a class="card item" href="#/contrib/${k.id}"><b>${PEI.esc(PEI.rotulo(e))}</b> ${PEI.badge(PEI.stLabel(k),PEI.STC[k.status==='devolvida'?'devolvida':k.status])}${al?PEI.badge('há '+PEI.dias(k.enviada_em)+' dias sem resposta','err'):''}
  <div>${PEI.esc(k.estrategia_sugerida||k.observacao)}</div><div class="mut">${PEI.isX()?'':(PEI.isF()?PEI.esc(PEI.ESP[PEI.P(k.autor_id).esp])+' · ':PEI.esc(PEI.pnome(k.autor_id))+' ('+PEI.esc(PEI.ESP[PEI.P(k.autor_id).esp])+') · ')}${k.enviada_em?'enviada em '+PEI.fd(k.enviada_em):'rascunho'} · v${k.versao}</div></a>`}

function pgContribs(f){
  if(PEI.isA())return PEI.noPed();if(PEI.isF()){const ls=PEI.contribs(f||null).filter(k=>PEI.decDe(k.id));return ``+(ls.map(listaK).join('')||'<p class="mut">Sem decisões ainda.</p>')}const l=PEI.contribs(f==='rascunho'?null:f);let ls=l;
  if(PEI.isX()){ls=PEI.S.contribuicoes.filter(k=>k.autor_id===PEI.me.id&&PEI.podeVer(PEI.estDaContrib(k).id)&&(!f||k.status===f)).sort((a,b)=>new Date(b.enviada_em||b.criado_em)-new Date(a.enviada_em||a.criado_em))}
  const fs=['','pendente','em_analise','esclarecimento_solicitado','acatada','adaptada','nao_acatada','devolvida'].concat(PEI.isX()?['rascunho']:[]);
  return `<div class="chips">${fs.map(s=>`<a class="${(f||'')===s?'on':''}" href="#/contribuicoes/${s}">${s?PEI.ST[s]:'Todas'}</a>`).join('')}</div>`+(ls.map(listaK).join('')||'<p class="mut">Nada por aqui.</p>')}

function pgNova(cid,kid){
  if(PEI.isX()&&!cid){const op=PEI.alunos().filter(e=>{const c=PEI.cicloDe(e.id);return c&&['ativo','em_revisao'].includes(c.status)});
    return `<div class="card"><label>Estudante</label><select onchange="if(this.value)go('/nova/'+this.value)"><option value="">Selecione…</option>${op.map(e=>`<option value="${PEI.cicloDe(e.id).id}">${PEI.esc(PEI.rotulo(e))}</option>`).join('')}</select></div>${op.length?'':'<p class="mut">Nenhum estudante com ciclo ativo vinculado a você.</p>'}`}
  const c=PEI.S.ciclos.find(x=>x.id===cid);if(!PEI.isX()||!c||!PEI.podeVer(c.estudante_id))return '<div class="card err-t">Acesso não permitido.</div>';
  const k=kid?PEI.S.contribuicoes.find(x=>x.id===kid):{};if(kid&&(k.autor_id!==PEI.me.id||!['rascunho','pendente'].includes(k.status)))return '<div class="card err-t">Esta contribuição não pode mais ser editada.</div>';
  const e=PEI.E(c.estudante_id),its=PEI.itensDo(cid);
  return `<h2>${kid?'Editar':'Nova'} contribuição · ${PEI.esc(PEI.rotulo(e))}</h2><p class="mut">Contribuição estruturada. Ela entra como <b>pendente</b>: a escola analisa e decide; nada é aplicado automaticamente.</p>
  <form class="card" onsubmit="act.contribSave(event,'${cid}','${kid||''}')">
  <label>Item da base pedagógica relacionado (opcional)</label><select name="item"><option value="">— nenhum —</option>${its.map(i=>`<option value="${i.id}" ${k.item_relacionado_id===i.id?'selected':''}>${PEI.TIPO_ITEM[i.tipo].split(' ')[0]}: ${PEI.esc(i.descricao.slice(0,70))}</option>`).join('')}</select>
  <label>(a) O que observa em seu atendimento, útil à escola</label><textarea name="observacao" oninput="act.chk(this)">${PEI.esc(k.observacao)}</textarea>
  <label>(b) Estratégia que sugere</label><textarea name="estrategia" oninput="act.chk(this)">${PEI.esc(k.estrategia_sugerida)}</textarea>
  <label>(c) Como adaptar à sala de aula</label><textarea name="adaptacao" oninput="act.chk(this)">${PEI.esc(k.adaptacao_sala_aula)}</textarea>
  <div class="mut">Uma estratégia usada em atendimento individual pode exigir adaptação ao contexto da turma.</div>
  <label>(d) O que gostaria de saber de volta</label><textarea name="deseja" oninput="act.chk(this)">${PEI.esc(k.deseja_devolutiva_sobre)}</textarea>
  ${PEI.AVISO_CLIN}<div style="margin-top:12px"><button value="enviar">Enviar à escola</button><button class="sec" value="rascunho">Salvar rascunho</button></div></form>`}

function pgContrib(kid){const k=PEI.S.contribuicoes.find(x=>x.id===kid);if(!k)return '<div class="card err-t">Não encontrada.</div>';const e=PEI.estDaContrib(k);
  if(PEI.isA()||!PEI.podeVer(e.id)||(PEI.isF()&&!PEI.decDe(k.id))||(PEI.isX()?k.autor_id!==PEI.me.id:k.status==='rascunho'))return '<div class="card err-t">Você não tem acesso a esta contribuição.</div>';
  PEI.aud('select','contribuicoes',kid);const d=PEI.decDe(kid);
  if(PEI.isX()&&d&&!d.devolutiva_visualizada_em){d.devolutiva_visualizada_em=new Date().toISOString();PEI.save('decisoes',d);k.status='devolvida';PEI.save('contribuicoes',k)} /* RN07: devolutiva visualizada */
  const esc_=PEI.S.esclarecimentos.filter(x=>x.contribuicao_id===kid).sort((a,b)=>new Date(a.criado_em)-new Date(b.criado_em));
  let h=`<h2>${PEI.esc(PEI.rotulo(e))}</h2><div>${PEI.badge(PEI.stLabel(k),PEI.STC[k.status==='devolvida'?'devolvida':k.status])}${PEI.badge('v'+k.versao,'mut')}${PEI.badge(PEI.isF()?PEI.esc(PEI.ESP[PEI.P(k.autor_id).esp]):PEI.esc(PEI.pnome(k.autor_id))+' · '+PEI.esc(PEI.ESP[PEI.P(k.autor_id).esp]),'mut')}${k.enviada_em?PEI.badge('enviada em '+PEI.fd(k.enviada_em),'mut'):''}</div>
  <div class="card"><label>(a) Observação</label>${PEI.esc(k.observacao)||'—'}<label>(b) Estratégia sugerida</label>${PEI.esc(k.estrategia_sugerida)||'—'}<label>(c) Como adaptar à sala de aula</label>${PEI.esc(k.adaptacao_sala_aula)||'—'}<label>(d) Deseja saber de volta</label>${PEI.esc(k.deseja_devolutiva_sobre)||'—'}
  ${k.item_relacionado_id?`<label>Item relacionado</label>${PEI.esc((PEI.S.itens.find(i=>i.id===k.item_relacionado_id)||{}).descricao)}`:''}</div>`;
  if(k.versoes.length>1)h+=`<details class="card"><summary>Histórico de versões (${k.versoes.length})</summary>${k.versoes.map(v=>`<div class="mut"><b>v${v.v}</b> · ${PEI.fd(v.em)}<br>${PEI.esc(v.estrategia_sugerida||v.observacao)}</div>`).join('')}</details>`;
  if(PEI.isX()&&k.autor_id===PEI.me.id&&['rascunho','pendente'].includes(k.status))h+=`<a class="btn sec" href="#/nova/${k.ciclo_id}/${k.id}">Editar${k.status==='rascunho'?' / enviar':''}</a>`;
  if(esc_.length&&!PEI.isF()){h+='<h3>Esclarecimentos</h3>'+esc_.map(x=>`<div class="card"><b>${PEI.esc(PEI.pnome(x.autor_id))}</b> <span class="mut">${PEI.fd(x.criado_em)}</span><br>${PEI.esc(x.mensagem)}</div>`).join('')}
  if(PEI.isX()&&k.autor_id===PEI.me.id&&k.status==='esclarecimento_solicitado')h+=`<form class="card" onsubmit="act.responder(event,'${kid}')"><label>Sua resposta à escola</label><textarea name="msg" oninput="act.chk(this)"></textarea>${PEI.AVISO_CLIN}<button>Responder</button></form>`;
  if(PEI.isE()){
    if(k.status==='pendente')h+=`<button onclick="act.iniciar('${kid}')">Iniciar análise</button>`;
    if(['pendente','em_analise'].includes(k.status))h+=`<details class="card"><summary><b>Pedir esclarecimento</b></summary><form onsubmit="act.esclarecer(event,'${kid}')"><textarea name="msg" oninput="act.chk(this)"></textarea>${PEI.AVISO_CLIN}<button class="sec">Enviar pedido</button></form></details>`;
    if(k.status==='em_analise')h+=`<form class="card" onsubmit="act.decidir(event,'${kid}')"><h3 style="margin-top:0">Decisão da escola</h3><p class="mut">Avalie a pertinência e a viabilidade em sala de aula. A justificativa é obrigatória.</p>
    <label class="opt"><input type="radio" name="resultado" value="acatada"> Acatar</label><label class="opt"><input type="radio" name="resultado" value="adaptada"> Adaptar</label><label class="opt"><input type="radio" name="resultado" value="nao_acatada"> Não acatar</label>
    <label>Justificativa</label><textarea name="justificativa" oninput="act.cnt(this,${PEI.cfg('min_just')})"></textarea><div class="cc mut">0 / ${PEI.cfg('min_just')} caracteres mínimos</div>
    <label>Como será aplicada (se acatada ou adaptada)</label><textarea name="como"></textarea><button>Registrar decisão e devolutiva</button></form>`}
  if(d){h+=`<div class="card"><h3 style="margin-top:0">Decisão da escola: ${PEI.badge(PEI.ST[d.resultado],PEI.STC[d.resultado])}</h3><div class="mut">${PEI.esc(PEI.pnome(d.decidido_por))} · ${PEI.fd(d.decidido_em)}${d.devolutiva_visualizada_em?' · devolutiva visualizada em '+PEI.fd(d.devolutiva_visualizada_em):' · ainda não visualizada pelo profissional'}</div><label>Justificativa</label>${PEI.esc(d.justificativa)}${d.como_sera_aplicada?`<label>Como será aplicada</label>${PEI.esc(d.como_sera_aplicada)}`:''}</div>`;
    const ac=PEI.S.acompanhamentos.filter(a=>a.decisao_id===d.id&&((!PEI.isX()&&!PEI.isF())||a.visivel_externo));
    h+='<h3>Acompanhamento da aplicação</h3>'+(ac.map(a=>`<div class="card"><span class="mut">${PEI.fd(a.criado_em)} · ${PEI.esc(PEI.pnome(a.registrado_por))}</span><br>${PEI.esc(a.registro)}${(PEI.isX()||PEI.isF())?'':a.visivel_externo?PEI.badge('visível ao externo e à família','ok'):PEI.badge('interno','mut')}</div>`).join('')||'<p class="mut">Sem registros ainda.</p>');
    if(PEI.isE()&&d.resultado!=='nao_acatada')h+=`<form class="card" onsubmit="act.acomp(event,'${d.id}')"><label>Registrar como a estratégia está sendo aplicada / resposta observada</label><textarea name="registro" oninput="act.chk(this)"></textarea>${PEI.AVISO_CLIN}<label class="opt"><input type="checkbox" name="vis" checked> Visível ao profissional externo e à família</label><button>Registrar</button></form>`}
  return h}

function pgRevisoes(){if(PEI.isX()||PEI.isF())return '<div class="card err-t">Sem acesso.</div>';const cs=PEI.S.ciclos.filter(c=>PEI.podeVer(c.estudante_id)&&c.data_proxima_revisao).sort((a,b)=>new Date(a.data_proxima_revisao)-new Date(b.data_proxima_revisao));
  return ``+cs.map(c=>{const e=PEI.E(c.estudante_id),df=-PEI.dias(c.data_proxima_revisao),v=df<0,pr=df>=0&&df<=PEI.cfg('aviso_rev');
   return `<div class="card"><a href="#/estudante/${e.id}"><b>${PEI.esc(PEI.rotulo(e))}</b></a> ${PEI.badge(PEI.CICLO[c.status],'')}${v?PEI.badge('vencida há '+(-df)+' dias','err'):pr?PEI.badge('em '+df+' dias','warn'):PEI.badge('em '+df+' dias','ok')}<div class="mut">Prevista: ${PEI.fd(c.data_proxima_revisao)} · revisões registradas: ${(c.revisoes||[]).length}</div>
   ${PEI.isE()?(c.status==='ativo'?`<button class="sec" onclick="act.revIniciar('${c.id}')">Iniciar revisão</button>`:'')+`<details><summary>Concluir revisão</summary><form onsubmit="act.revConcluir(event,'${c.id}')"><label>Resumo da revisão</label><textarea name="nota" oninput="act.chk(this)"></textarea>${PEI.AVISO_CLIN}<label>Próxima revisão</label><input type="date" name="data" required><button>Concluir</button></form></details>`:''}</div>`}).join('')}

function pgAval(){if(PEI.isF())return '<div class="card">A avaliação do sistema é feita pelos profissionais que o utilizam.</div>';if(PEI.isA())return '<div class="card">A administração consulta apenas o resultado agregado em <a href="#/relatorio">Relatório</a>.</div>';
  const mine=PEI.S.avaliacoes.filter(a=>a.perfil_id===PEI.me.id);
  return `
  <form class="card" onsubmit="act.aval(event)">${PEI.DIM.map(([k,n,d])=>`<label>${n}</label><div class="mut">${d}</div><div class="row" style="gap:4px">${[1,2,3,4,5].map(v=>`<label class="opt" style="flex:0 0 auto;min-width:48px"><input type="radio" name="${k}" value="${v}"> ${v}</label>`).join('')}</div>`).join('')}
  <div class="mut">1 = discordo totalmente · 5 = concordo totalmente</div><label>Limitações, dúvidas e sugestões de melhoria</label><textarea name="comentario" oninput="act.chk(this)"></textarea>${PEI.AVISO_CLIN}<button>Enviar avaliação</button></form>`}

function pgRel(){if(!PEI.isA())return '<div class="card err-t">Apenas a administração.</div>';PEI.aud('select','relatorio','agregado');
  const ks=PEI.S.contribuicoes.filter(k=>k.status!=='rascunho'),by=s=>ks.filter(k=>k.status===s).length,max=Math.max(1,...Object.keys(PEI.ST).map(by));
  const ds=PEI.S.decisoes.map(d=>{const k=PEI.S.contribuicoes.find(x=>x.id===d.contribuicao_id);return (new Date(d.decidido_em)-new Date(k.enviada_em))/864e5});
  const media=a=>a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'—';
  const vis=PEI.S.decisoes.filter(d=>d.devolutiva_visualizada_em).length,decA=PEI.S.decisoes.filter(d=>d.resultado!=='nao_acatada');
  const comAc=decA.filter(d=>PEI.S.acompanhamentos.some(a=>a.decisao_id===d.id)).length;
  const esp={};ks.forEach(k=>{const n=PEI.ESP[PEI.P(k.autor_id).esp];esp[n]=(esp[n]||0)+1});
  return `
  <div class="grid"><div class="card stat"><b>${ks.length}</b>contribuições enviadas</div><div class="card stat"><b>${media(ds)}</b>dias médios até a decisão</div><div class="card stat"><b>${PEI.S.decisoes.length?Math.round(100*vis/PEI.S.decisoes.length):0}%</b>devolutivas visualizadas</div><div class="card stat"><b>${decA.length?Math.round(100*comAc/decA.length):0}%</b>decisões com acompanhamento</div></div>
  <h3>Contribuições por estado</h3><div class="card">${Object.keys(PEI.ST).filter(s=>s!=='rascunho').map(s=>`<div>${PEI.ST[s]} (${by(s)})<div class="bar" style="width:${100*by(s)/max}%;min-width:2px"></div></div>`).join('')}</div>
  <h3>Por categoria profissional</h3><div class="card">${Object.entries(esp).map(([n,v])=>`<div>${PEI.esc(n)}: <b>${v}</b></div>`).join('')||'—'}</div>
  <h3>Avaliação do instrumento (n = ${PEI.S.avaliacoes.length})</h3><div class="card">${PEI.DIM.map(([k,n])=>`<div>${n}: <b>${media(PEI.S.avaliacoes.map(a=>a[k]))}</b> / 5</div>`).join('')}</div>
  <h3>Comentários (sem identificação)</h3>${PEI.S.avaliacoes.filter(a=>a.comentario).map(a=>`<div class="card">${PEI.esc(a.comentario)}</div>`).join('')||'<p class="mut">Sem comentários.</p>'}
  <button onclick="act.exportar()">Exportar para análise temática (anonimizado)</button><div class="mut">Nomes são removidos, mas textos livres podem conter identificadores: revise antes de usar.</div>`}

function pgAud(){if(!PEI.isA())return '<div class="card err-t">Apenas a administração.</div>';return `<div class="card scroll"><table><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Tabela</th></tr>${PEI.S.auditoria.slice().sort((a,b)=>new Date(b.em)-new Date(a.em)).slice(0,200).map(a=>`<tr><td>${new Date(a.em).toLocaleString('pt-BR')}</td><td>${PEI.esc(PEI.pnome(a.perfil_id))}</td><td>${PEI.esc(a.acao)}</td><td>${PEI.esc(a.tabela)}</td></tr>`).join('')}</table></div>`}

/* exporta para os outros módulos */
Object.assign(PEI,{pgPainel,pgEstudantes,eventos,pgEstudante,listaK,pgContribs,pgNova,pgContrib,pgRevisoes,pgAval,pgRel,pgAud});
})();
