/* mod_12_pei_mesa.js · v1912261321 · PEI Colaborativo
   Mesa redonda: sala de cada aluno com mural de posts, mensagens, decisões e regras definidas pela coordenação (Master).
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
/* ---------- Mesa redonda: sala de cada aluno (mural de posts + mensagens). A coordenação da escola é o Master da mesa. ---------- */
const MZ_TIPOS={mensagem:'Mensagem',observacao:'Observação',sugestao:'Sugestão',objetivo:'Objetivo',potencialidade:'Potencialidade',barreira:'Barreira',apoio:'Apoio',acompanhamento:'Acompanhamento'};
const MZ_PLANO=['objetivo','potencialidade','barreira','apoio'];
const MZ_CATS=['Pedagógico','Escola','Fonoaudiologia','Terapia Ocupacional','Psicologia','Psicopedagogia','Medicina','Comportamento','Família'];
const MZ_QUEM={todos:['Todos da mesa','Escola, profissionais e família liberados'],equipe:['Escola e profissionais','Sem a família'],escola:['Só a escola','Equipe escolar da mesa'],coord:['Só a coordenação','Somente o Master'],custom:['Pessoas escolhidas','A coordenação marca quem lê']};
const MZ_COM={livre:['Liberados','Aparecem assim que enviados'],aprovar:['Com aprovação','Só aparecem depois que a coordenação aprova'],fechado:['Fechados','Só a coordenação comenta']};
const MZ_RES={analise:'Em análise',acatada:'Acatada',adaptada:'Adaptada',nao_acatada:'Não acatada'};
const mzMaster=()=>!!PEI.me&&PEI.isE()&&PEI.me.funcao==='coordenador';
const mzPol=eid=>{const m=PEI.S.mesas.find(x=>x.id===eid);return m?{id:eid,post:m.post||'escola',com:m.com||'aprovar',fam:!!m.fam,ext:m.ext||[]}:{id:eid,post:'escola',com:'aprovar',fam:false,ext:[]}};
const mzAut=id=>PEI.P(id)||{id,nome:'—',tipo:''};
/* quem lê um post: o Master lê tudo; o autor lê o que escreveu; Direct só vai a quem foi escolhido */
const mzVe=p=>{if(!PEI.me||PEI.isA()||!PEI.podeVer(p.eid))return false;
  if(mzMaster()||p.autor===PEI.me.id)return true;
  if((p.dest||[]).length)return p.dest.includes(PEI.me.id);
  if(p.quem==='custom')return (p.quemIds||[]).includes(PEI.me.id);
  if(p.quem==='coord')return false;
  if((p.libera||[]).includes(PEI.me.id))return true;
  const pl=mzPol(p.eid);
  if(PEI.isE())return true;
  if(PEI.isX())return ['todos','equipe'].includes(p.quem)&&pl.ext.includes(PEI.me.id);
  if(PEI.isF())return p.quem==='todos'&&!!pl.fam;
  return false};
const mzEntra=eid=>{if(!PEI.me||PEI.isA()||!PEI.podeVer(eid))return false;if(PEI.isE())return true;const pl=mzPol(eid);
  if(PEI.isX())return pl.ext.includes(PEI.me.id)||PEI.S.mposts.some(p=>p.eid===eid&&p.autor!==PEI.me.id&&mzVe(p));
  if(PEI.isF())return !!pl.fam||PEI.S.mposts.some(p=>p.eid===eid&&p.autor!==PEI.me.id&&mzVe(p));return false};
const mzDecVe=p=>{if(!p.dec||!mzVe(p))return false;if(PEI.isE()||mzMaster())return true;const q=p.dec.quem||'todos';return p.autor===PEI.me.id?q!=='escola':q==='todos'};
const mzTipos=()=>PEI.isE()?Object.keys(MZ_TIPOS).filter(t=>t!=='mensagem'):PEI.isX()?['observacao','sugestao']:['observacao'];
const mzComVis=c=>{if(mzMaster())return true;if(c.oculto)return false;if(c.ap===false)return c.autor===PEI.me.id;return true};
const mzPodeCom=p=>{if(!PEI.me||!mzVe(p))return false;return mzMaster()||mzPol(p.eid).com!=='fechado'};
const mzVistos=()=>{const c=PEI.S.config.find(x=>x.id==='mv-'+PEI.me.id);return (c&&c.valor)||{}};
const mzNaoLidas=eid=>{const v=mzVistos()[eid]||0;return PEI.S.mposts.filter(p=>p.eid===eid&&p.autor!==PEI.me.id&&mzVe(p)&&new Date(p.criado)>new Date(v)).length};
const mzMarcar=eid=>{const v=Object.assign({},mzVistos());v[eid]=new Date().toISOString();PEI.save('config',{id:'mv-'+PEI.me.id,valor:v})};
const mzDH=d=>{const x=new Date(d),n=PEI.dias(d);return n<1&&x.getDate()===new Date().getDate()?x.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):x.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+x.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};
function mzIntegrantes(eid){const pl=mzPol(eid);return PEI.S.perfis.filter(p=>p.ativo&&p.tipo!=='admin'&&(
  (p.tipo==='escola'&&(p.funcao==='coordenador'||PEI.vinc(p.id,eid)))||(p.tipo==='externo'&&PEI.vinc(p.id,eid)&&PEI.consentOk(eid)&&pl.ext.includes(p.id))||(p.tipo==='familia'&&pl.fam&&(p.filhos||[]).includes(eid))))}
const mzFotos=p=>(p.anexos||[]).filter(x=>x&&x.tipo==='img'&&window.MIDIA&&window.MIDIA.valida('foto',x.data,200000)).map(x=>`<img src="${x.data}" alt="Imagem anexada" style="width:100%;border-radius:12px;margin-top:6px">`).join('');
function mzQuemPill(p){return p.quem&&p.quem!=='todos'?PEI.badge('🔒 '+MZ_QUEM[p.quem][0],'mut'):''}
function mzComentarios(p){const cs=PEI.S.mcoms.filter(c=>c.p===p.id&&mzComVis(c)).sort((a,b)=>new Date(a.criado)-new Date(b.criado));const M=mzMaster();
  return `<div style="margin-top:8px;border-top:1px solid var(--bd);padding-top:8px"><div class="mut">${PEI.ico('💬')} ${cs.length} comentário${cs.length===1?'':'s'}</div>
  ${cs.map(c=>{const a=mzAut(c.autor);return `<div style="background:var(--bg2,#f3f4f6);border-radius:12px;padding:8px 10px;margin-top:6px${c.oculto?';opacity:.55':''}"><b>${PEI.esc(a.nome.replace(/\s*\(.*?\)/,''))}</b> <span class="mut">${PEI.esc(PEI.prole(a))} · ${mzDH(c.criado)}</span><div style="white-space:pre-wrap">${PEI.esc(c.texto)}</div>${c.ap===false&&!c.oculto?PEI.badge('Aguardando aprovação','warn'):''}${c.oculto?PEI.badge('Oculto pela coordenação','mut'):''}${M?`<div class="acr" style="margin-top:4px">${c.ap===false&&!c.oculto?`<button class="btn sec" onclick="act.mesaAprova('${c.id}')">Aprovar</button>`:''}<button class="btn sec" onclick="act.mesaOculta('${c.id}')">${c.oculto?'Mostrar':'Ocultar'}</button></div>`:''}</div>`}).join('')}
  ${mzPodeCom(p)?`<form class="inl" style="margin-top:8px" onsubmit="act.mesaCom(event,'${p.id}')"><input name="t" maxlength="600" placeholder="Escrever comentário…" autocomplete="off" aria-label="Comentário"><button>Enviar</button></form>${mzPol(p.eid).com==='aprovar'&&!PEI.isE()?'<div class="mut">Seu comentário aparece depois da aprovação da coordenação.</div>':''}`:`<div class="mut" style="margin-top:6px">${mzPol(p.eid).com==='fechado'?'Comentários fechados pela coordenação.':''}</div>`}</div>`}
function mzCard(p){const a=mzAut(p.autor),ref=p.ref?PEI.S.mposts.find(x=>x.id===p.ref):null,M=mzMaster();
  if(p.tipo==='mensagem')return `<div class="card" data-q="${PEI.esc((a.nome+' '+(p.texto||'')).toLowerCase())}"><div class="li">${PEI.av(a.nome)}<div class="grow"><b>${PEI.esc(a.nome.replace(/\s*\(.*?\)/,''))}</b> <span class="mut">${PEI.esc(PEI.prole(a))} · ${mzDH(p.criado)}</span>${(p.dest||[]).length?' '+PEI.badge('Direct','warn'):''} ${mzQuemPill(p)}<div style="white-space:pre-wrap">${PEI.esc(p.texto)}</div>${mzFotos(p)}</div></div>${M?`<div class="acr"><button class="btn sec" onclick="PEI.go('/mesa/${p.eid}/vis/${p.id}')">Quem pode ver</button><button class="btn sec" onclick="act.mesaExcluir('${p.id}')">Excluir</button></div>`:''}</div>`;
  const dec=p.dec&&mzDecVe(p)?`<div class="card" style="margin:8px 0 0"><div>${PEI.badge(MZ_RES[p.dec.res],p.dec.res==='nao_acatada'?'err':'ok')} <b>Decisão da escola</b></div><div class="mut">${PEI.esc(mzAut(p.dec.por).nome)} · ${mzDH(p.dec.em)}${PEI.isE()?(p.dec.visto.includes(p.autor)?' · devolutiva visualizada':' · ainda não visualizada pelo autor'):''}</div><div style="margin-top:4px"><b>Justificativa:</b> ${PEI.esc(p.dec.just)}</div>${p.dec.como?`<div><b>Como será aplicada:</b> ${PEI.esc(p.dec.como)}</div>`:''}</div>`:'';
  const st=p.tipo==='sugestao'?(p.dec?(mzDecVe(p)?'':''):PEI.badge('Em análise','warn')):'';
  const ac=[];
  if(PEI.isE()&&p.tipo==='sugestao'&&!p.dec)ac.push(`<button class="btn" onclick="PEI.go('/mesa/${p.eid}/decidir/${p.id}')">${PEI.ico('📝')} Decidir</button>`);
  if(PEI.isE()&&p.dec&&p.dec.res!=='nao_acatada')ac.push(`<button class="btn sec" onclick="PEI.go('/mesa/${p.eid}/novo/${p.id}')">Registrar acompanhamento</button>`);
  if(PEI.isE()&&MZ_PLANO.includes(p.tipo))ac.push(`<button class="btn sec" onclick="act.mesaArq('${p.id}')">${p.arq?'Reativar no resumo':'Arquivar do resumo'}</button>`);
  if(M)ac.push(`<button class="btn sec" onclick="PEI.go('/mesa/${p.eid}/vis/${p.id}')">${PEI.ico('🔐')} Quem pode ver</button>`,`<button class="btn sec" onclick="act.mesaExcluir('${p.id}')">Excluir</button>`);
  return `<div class="card" data-q="${PEI.esc((a.nome+' '+p.titulo+' '+(p.texto||'')).toLowerCase())}"><div class="li">${PEI.av(a.nome)}<div class="grow"><b>${PEI.esc(a.nome.replace(/\s*\(.*?\)/,''))}</b><div class="mut">${mzDH(p.criado)} · ${PEI.esc(PEI.prole(a))}</div></div>${PEI.badge(p.cat,'')}</div>
  <div style="margin-top:6px">${PEI.badge(MZ_TIPOS[p.tipo],'mut')} ${st} ${(p.dest||[]).length?PEI.badge('Direct'+(PEI.isE()?' para '+p.dest.map(i=>mzAut(i).nome.split(' ')[0]).join(', '):''),'warn'):''} ${p.arq?PEI.badge('Arquivado','mut'):''} ${mzQuemPill(p)}</div>
  ${ref?`<div class="mut" style="margin-top:4px">↪ Sobre: <b>${PEI.esc(ref.titulo)}</b></div>`:''}
  <h3 style="margin:6px 0 2px">${PEI.esc(p.titulo)}</h3>${p.texto?`<div style="white-space:pre-wrap">${PEI.esc(p.texto)}</div>`:''}${mzFotos(p)}
  ${p.adapt?`<div class="mut" style="margin-top:6px"><b>Como adaptar à sala de aula:</b> ${PEI.esc(p.adapt)}</div>`:''}${dec}${ac.length?`<div class="acr" style="margin-top:8px">${ac.join('')}</div>`:''}${mzComentarios(p)}</div>`}
function mzResumo(eid,ps){const g=MZ_PLANO.map(t=>[t,ps.filter(p=>p.tipo===t&&!p.arq)]).filter(x=>x[1].length),est=ps.filter(p=>p.dec&&p.dec.res!=='nao_acatada'&&mzDecVe(p));
  if(!g.length&&!est.length)return '';
  return `<details class="card"><summary><b>Resumo da mesa</b> <span class="mut">${g.reduce((n,x)=>n+x[1].length,0)+est.length} itens</span></summary>${g.map(([t,l])=>`<div style="margin-top:6px"><b>${PEI.esc(MZ_TIPOS[t])}s</b>${l.map(p=>`<div>• ${PEI.esc(p.titulo)}</div>`).join('')}</div>`).join('')}${est.length?`<div style="margin-top:6px"><b>Estratégias em aplicação</b>${est.map(p=>`<div>• ${PEI.esc(p.titulo)} ${PEI.badge(MZ_RES[p.dec.res],'ok')}${p.dec.como?`<div class="mut">${PEI.esc(p.dec.como)}</div>`:''}</div>`).join('')}</div>`:''}</details>`}

/* ---------- telas ---------- */
function pgMesas(){if(PEI.isA())return PEI.noPed();
  const l=PEI.alunos().filter(e=>mzEntra(e.id)).map(e=>({e,ps:PEI.S.mposts.filter(p=>p.eid===e.id&&mzVe(p)).sort((a,b)=>new Date(b.criado)-new Date(a.criado))})).sort((a,b)=>new Date((b.ps[0]||{}).criado||0)-new Date((a.ps[0]||{}).criado||0));
  if(!l.length)return '<div class="empty">Nenhuma mesa disponível para o seu perfil.'+(PEI.isF()||PEI.isX()?' A escola libera o acesso a cada mesa.':'')+'</div>';
  return `<input class="busca" placeholder="Buscar aluno…" oninput="act.filtrar(this)">`+l.map(({e,ps})=>{const n=mzNaoLidas(e.id),u=ps[0],pl=mzPol(e.id),aberta=pl.fam||pl.ext.length;
   return `<a href="#/mesa/${e.id}" style="text-decoration:none;color:inherit;display:block" data-q="${PEI.esc((PEI.rotulo(e)+' '+e.ano_serie).toLowerCase())}"><div class="card"><div class="li">${PEI.avFoto(e)}<div class="grow"><b>${PEI.esc(PEI.rotulo(e))}</b><div class="mut">${PEI.esc(e.ano_serie)}${e.turma?' · '+PEI.esc(e.turma):''}${PEI.isE()?' · '+(aberta?'aberta a profissionais e família':'só escola'):''}</div><div class="mut">${u?PEI.esc(mzAut(u.autor).nome.split(' ')[0])+': '+PEI.esc(u.titulo||u.texto||'').slice(0,70):'Sem posts ainda'}</div></div>${n?`<span class="badge">${n}</span>`:''}</div></div></a>`}).join('')}
function pgMesa(eid,sub,pid){if(PEI.isA())return PEI.noPed();
  const e=PEI.E(eid);if(!e||!mzEntra(eid))return '<div class="card err-t">Você não tem acesso a esta mesa.</div>';
  if(sub==='regras')return mzRegras(e);if(sub==='novo')return mzNovo(e,pid);if(sub==='vis')return mzVis(e,pid);if(sub==='decidir')return mzDecidir(e,pid);
  const ps=PEI.S.mposts.filter(p=>p.eid===eid&&mzVe(p)).sort((a,b)=>new Date(b.criado)-new Date(a.criado)),pl=mzPol(eid),cat=PEI.UI.mzCat||'Todas';
  const cats=['Todas',...MZ_CATS.filter(c=>ps.some(p=>p.cat===c))],mem=mzIntegrantes(eid);
  const out=`<div class="card"><div class="li">${PEI.avFoto(e)}<div class="grow"><b>${PEI.esc(PEI.rotulo(e))}</b><div class="mut">${PEI.esc(e.ano_serie)}${e.turma?' · '+PEI.esc(e.turma):''}</div></div></div>
   <div class="mut" style="margin-top:6px">Integrantes (${mem.length}): ${mem.map(p=>PEI.esc(p.nome.replace(/\s*\(.*?\)/,'').split(' ').slice(0,2).join(' '))).join(', ')||'—'}</div>
   ${PEI.isE()?`<div style="margin-top:6px">${PEI.badge('Posts: '+MZ_QUEM[pl.post][0],'mut')} ${PEI.badge('Comentários '+MZ_COM[pl.com][0].toLowerCase(),'mut')}${pl.fam?' '+PEI.badge('Família participa','ok'):''}</div>`:''}
   <div class="acr" style="margin-top:8px"><button class="btn" onclick="PEI.go('/mesa/${eid}/novo')">${PEI.ico('➕')} Novo post</button>${mzMaster()?`<button class="btn sec" onclick="PEI.go('/mesa/${eid}/regras')">${PEI.ico('🔐')} Regras da mesa</button>`:''}</div></div>
   <form class="inl card" onsubmit="act.mesaMsg(event,'${eid}')"><input name="t" maxlength="500" placeholder="Mensagem rápida para a mesa…" autocomplete="off" aria-label="Mensagem rápida"><button>Enviar</button></form>
   ${mzResumo(eid,ps)}
   <div class="chips">${cats.map(c=>`<a class="${cat===c?'on':''}" href="#/mesa/${eid}" onclick="act.mesaCat('${c}');return false">${PEI.esc(c)}</a>`).join('')}</div>
   ${ps.filter(p=>cat==='Todas'||p.cat===cat).map(mzCard).join('')||'<div class="empty">Nenhum post por aqui.</div>'}
   <div class="mut" style="margin-top:8px">Não inclua diagnóstico, laudo ou medicação. Registre apenas o que ajuda a decisão pedagógica.</div>`;
  PEI.S.mposts.forEach(p=>{if(p.dec&&p.autor===PEI.me.id&&p.eid===eid&&!p.dec.visto.includes(PEI.me.id)&&mzDecVe(p)){p.dec.visto.push(PEI.me.id);PEI.persistir('mposts')}});
  mzMarcar(eid);return out}
function mzNovo(e,refId){const ref=refId?PEI.S.mposts.find(x=>x.id===refId&&x.eid===e.id&&mzVe(x)):null,perm=mzTipos(),t0=ref?'acompanhamento':PEI.isX()?'sugestao':'observacao';
  const cat0=PEI.isF()?'Família':'Pedagógico';
  const dests=PEI.isE()?mzIntegrantes(e.id).filter(p=>p.id!==PEI.me.id):[];PEI.UI.mzAnex=[];
  return `<form onsubmit="act.mesaPostar(event,'${e.id}')"><div class="card"><h3>Novo post · ${PEI.esc(PEI.rotulo(e))}</h3>
  ${ref?`<input type="hidden" name="ref" value="${ref.id}"><div class="mut">↪ Acompanhamento sobre: <b>${PEI.esc(ref.titulo)}</b></div>`:''}
  <div><label>Título</label><input name="titulo" maxlength="90" required placeholder="Ex.: Evolução na atividade de leitura"></div>
  <div class="row"><div><label>Categoria</label><select name="cat">${MZ_CATS.map(c=>`<option ${c===cat0?'selected':''}>${PEI.esc(c)}</option>`).join('')}</select></div>
  <div><label>Tipo</label><select name="tipo" onchange="act.mesaTipo(this)">${perm.map(t=>`<option value="${t}" ${t===t0?'selected':''}>${MZ_TIPOS[t]}</option>`).join('')}</select></div></div>
  <div><label>Texto</label><textarea name="texto" rows="5" maxlength="3000" oninput="act.mesaClin(this)" placeholder="Observações, conquistas do aluno ou combinados para a mesa…"></textarea></div>
  <div id="mz-adapt" style="${t0==='sugestao'?'':'display:none'}"><label>Como adaptar à sala de aula</label><textarea name="adapt" rows="3" maxlength="1500" oninput="act.mesaClin(this)"></textarea></div>
  <div id="mz-clin" class="warnbox" style="display:none">Possível dado clínico (laudo, diagnóstico ou medicação). Reescreva em termos de necessidade pedagógica.<label class="opt"><input type="checkbox" name="ciente"> Revisei: não há diagnóstico, laudo ou medicação.</label></div>
  ${PEI.isE()&&dests.length?`<div><label>Direct (opcional)</label>${dests.map(p=>`<label class="opt"><input type="checkbox" name="dest" value="${p.id}"> ${PEI.esc(p.nome.replace(/\s*\(.*?\)/,''))} · ${PEI.esc(PEI.prole(p))}</label>`).join('')}<div class="mut">Marcando, só as pessoas escolhidas, o autor e a coordenação leem este post.</div></div>`:''}
  ${mzMaster()?`<div><label>Quem lê (Master)</label><select name="quem">${['todos','equipe','escola','coord'].map(k=>`<option value="${k}" ${k===mzPol(e.id).post?'selected':''}>${MZ_QUEM[k][0]}</option>`).join('')}</select></div>`:`<div class="mut">Quem lê segue a regra definida pela coordenação: <b>${MZ_QUEM[mzPol(e.id).post][0]}</b>.</div>`}
  <div><label>Imagens (opcional, até 3)</label><label class="btn sec" style="display:inline-block;cursor:pointer">${PEI.ico('📷')} Adicionar imagem<input type="file" accept="image/*" style="display:none" onchange="act.mesaFoto(this)"></label><div id="mz-anex"></div><div class="mut">As imagens são reduzidas no aparelho. Evite rostos de crianças.</div></div>
  <div class="acr"><button class="btn">${PEI.ico('📤')} Publicar</button><a class="btn sec" href="#/mesa/${e.id}">Cancelar</a></div></div></form>`}
function mzRegras(e){if(!mzMaster())return '<div class="card err-t">Somente a coordenação (Master) define as regras da mesa.</div>';
  const pl=mzPol(e.id),exts=PEI.S.perfis.filter(p=>p.ativo&&p.tipo==='externo'&&PEI.vinc(p.id,e.id)&&PEI.consentOk(e.id)),fams=PEI.S.perfis.filter(p=>p.ativo&&p.tipo==='familia'&&(p.filhos||[]).includes(e.id));
  const rd=(n,k,t,c)=>`<label class="opt" style="align-items:flex-start"><input type="radio" name="${n}" value="${k}" ${c?'checked':''}><span><b>${t[0]}</b><br><span class="mut">${t[1]}</span></span></label>`;
  return `<form onsubmit="act.mesaRegras(event,'${e.id}')"><div class="card"><h3>Regras da mesa · ${PEI.esc(PEI.rotulo(e))}</h3><div class="mut">A escola decide tudo aqui. Valem para novos posts e comentários; posts já publicados mudam em "Quem pode ver".</div></div>
  <div class="card"><b>Quem lê os novos posts</b>${['todos','equipe','escola','coord'].map(k=>rd('post',k,MZ_QUEM[k],pl.post===k)).join('')}</div>
  <div class="card"><b>Comentários</b>${Object.keys(MZ_COM).map(k=>rd('com',k,MZ_COM[k],pl.com===k)).join('')}<div class="mut">Comentários da equipe escolar aparecem sem aprovação.</div></div>
  <div class="card"><b>Quem participa da mesa</b><label class="opt"><input type="checkbox" checked disabled> Equipe escolar vinculada e coordenação (sempre)</label>
   ${exts.map(p=>`<label class="opt"><input type="checkbox" name="ext" value="${p.id}" ${pl.ext.includes(p.id)?'checked':''}> ${PEI.esc(p.nome)} · ${PEI.esc(PEI.prole(p))}</label>`).join('')||'<div class="mut">Nenhum profissional externo vinculado com consentimento vigente.</div>'}
   <label class="opt"><input type="checkbox" name="fam" ${pl.fam?'checked':''}> Família participa${fams.length?' ('+fams.map(p=>PEI.esc(p.nome)).join(', ')+')':' (nenhum responsável com acesso vinculado)'}</label>
   <div class="mut">Profissional externo ou família sem liberação não entram na mesa, a não ser por um Direct ou por um post liberado a eles.</div></div>
  <div class="acr"><button class="btn">Salvar regras</button><a class="btn sec" href="#/mesa/${e.id}">Cancelar</a></div></form>`}
function mzVis(e,pid){const p=PEI.S.mposts.find(x=>x.id===pid&&x.eid===e.id);if(!p)return '<div class="card">Post não encontrado.</div>';if(!mzMaster())return '<div class="card err-t">Somente a coordenação (Master) altera quem pode ver.</div>';
  const pess=PEI.S.perfis.filter(x=>x.ativo&&x.tipo!=='admin'&&x.id!==p.autor&&x.funcao!=='coordenador'&&mzIntegrantes(e.id).some(m=>m.id===x.id)),q=p.quem||'escola';
  const rd=(n,k,t,c)=>`<label class="opt" style="align-items:flex-start"><input type="radio" name="${n}" value="${k}" ${c?'checked':''}><span><b>${t[0]}</b><br><span class="mut">${t[1]}</span></span></label>`;
  const outros=PEI.S.perfis.filter(x=>x.ativo&&['externo','familia'].includes(x.tipo)&&x.id!==p.autor&&((x.tipo==='externo'&&PEI.vinc(x.id,e.id)&&PEI.consentOk(e.id))||(x.tipo==='familia'&&(x.filhos||[]).includes(e.id))));
  return `<form onsubmit="act.mesaVis(event,'${p.id}')"><div class="card"><h3>Quem pode ver</h3><div class="mut">${PEI.esc(p.titulo||p.texto||'')}</div></div>
  <div class="card">${Object.keys(MZ_QUEM).map(k=>rd('quem',k,MZ_QUEM[k],k===q)).join('')}<div style="margin-top:6px"><b>Pessoas escolhidas</b>${pess.map(x=>`<label class="opt"><input type="checkbox" name="ids" value="${x.id}" ${(p.quemIds||[]).includes(x.id)?'checked':''}> ${PEI.esc(x.nome)} · ${PEI.esc(PEI.prole(x))}</label>`).join('')||'<div class="mut">Ninguém na mesa.</div>'}<div class="mut">Vale quando marcar "Pessoas escolhidas".</div></div></div>
  <div class="card"><b>Liberar este post também a</b>${outros.map(x=>`<label class="opt"><input type="checkbox" name="lib" value="${x.id}" ${(p.libera||[]).includes(x.id)?'checked':''}> ${PEI.esc(x.nome)} · ${PEI.esc(PEI.prole(x))}</label>`).join('')||'<div class="mut">Nenhum profissional externo ou família.</div>'}<div class="mut">A liberação vale mesmo que a pessoa não esteja liberada na mesa.</div></div>
  ${p.dec?`<div class="card"><b>Quem vê a decisão e a devolutiva</b>${rd('dq','todos',['Quem pode ler o post','Padrão'],(p.dec.quem||'todos')==='todos')}${rd('dq','autor',['Só o autor e a escola','Família e outros não veem'],p.dec.quem==='autor')}${rd('dq','escola',['Só a escola','Nem o autor vê'],p.dec.quem==='escola')}</div>`:''}
  <div class="acr"><button class="btn">Salvar</button><a class="btn sec" href="#/mesa/${e.id}">Cancelar</a></div></form>`}
function mzDecidir(e,pid){const p=PEI.S.mposts.find(x=>x.id===pid&&x.eid===e.id);if(!p||!PEI.isE()||!mzVe(p)||p.tipo!=='sugestao'||p.dec)return '<div class="card err-t">Esta sugestão não está disponível para decisão.</div>';
  return `<form onsubmit="act.mesaDecidir(event,'${p.id}')"><div class="card"><h3>Decisão da escola</h3><div class="mut">${PEI.esc(p.titulo)}</div>
  <div>${[['acatada','Acatar'],['adaptada','Adaptar'],['nao_acatada','Não acatar']].map(([k,l])=>`<label class="opt"><input type="radio" name="res" value="${k}"> ${l}</label>`).join('')}</div>
  <div><label>Justificativa (mínimo 30 caracteres)</label><textarea name="just" rows="4" maxlength="1500"></textarea></div>
  <div><label>Como será aplicada (se acatada ou adaptada)</label><textarea name="como" rows="3" maxlength="1500"></textarea></div>
  <div class="acr"><button class="btn">Registrar decisão e devolutiva</button><a class="btn sec" href="#/mesa/${e.id}">Cancelar</a></div></div></form>`}

/* ---------- ações ---------- */
const mzT=f=>(...a)=>{try{PEI.WR=new Set();return f(...a)}catch(x){const ev=a[0];if(ev&&ev.preventDefault)ev.preventDefault();PEI.toast(x.message,'err')}};
const mzFd=ev=>{ev.preventDefault();return new FormData(ev.target)};
const mzTxt=s=>String(s==null?'':s).trim();
const mzAcesso=eid=>{if(!PEI.me||PEI.isA()||!PEI.E(eid)||!mzEntra(eid))PEI.fail('Você não tem acesso a esta mesa.')};
const mzPost=(o)=>{const p=Object.assign({id:PEI.uid('mp'),criado:new Date().toISOString(),dest:[],quemIds:[],libera:[],anexos:[],arq:false,ref:null,dec:null,adapt:'',texto:'',titulo:''},o);PEI.save('mposts',p);PEI.aud('create','mposts',p.id);return p};
PEI.act.mesaCat=c=>{PEI.UI.mzCat=c;PEI.route()};
PEI.act.mesaTipo=el=>{const b=document.getElementById('mz-adapt');if(b)b.style.display=el.value==='sugestao'?'':'none'};
PEI.act.mesaClin=el=>{const f=el.form,b=document.getElementById('mz-clin');if(b)b.style.display=PEI.CLIN.test([...f.querySelectorAll('textarea,input[name=titulo]')].map(x=>x.value).join(' '))?'':'none'};
PEI.act.mesaFoto=async el=>{try{const f=el.files&&el.files[0];el.value='';if(!f)return;if(!window.MIDIA)PEI.fail('O módulo de mídia não está carregado.');PEI.UI.mzAnex=PEI.UI.mzAnex||[];if(PEI.UI.mzAnex.length>=3)PEI.fail('No máximo 3 imagens por post.');
  PEI.UI.mzAnex.push({tipo:'img',nome:f.name.slice(0,60),data:await window.MIDIA.foto(f,{teto:90000})});const d=document.getElementById('mz-anex');if(d)d.innerHTML=PEI.UI.mzAnex.map((x,i)=>`<div class="li" style="margin-top:6px"><img src="${x.data}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:8px"><span class="grow mut">${PEI.esc(x.nome)}</span><button type="button" class="btn sec" onclick="act.mesaFotoRm(${i})">Remover</button></div>`).join('')}catch(x){PEI.toast(x.message,'err')}};
PEI.act.mesaFotoRm=i=>{PEI.UI.mzAnex.splice(i,1);const d=document.getElementById('mz-anex');if(d)d.innerHTML=PEI.UI.mzAnex.map((x,j)=>`<div class="li" style="margin-top:6px"><img src="${x.data}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:8px"><span class="grow mut">${PEI.esc(x.nome)}</span><button type="button" class="btn sec" onclick="act.mesaFotoRm(${j})">Remover</button></div>`).join('')};
PEI.act.mesaMsg=mzT((ev,eid)=>{const f=mzFd(ev);mzAcesso(eid);const t=mzTxt(f.get('t'));if(!t)return;if(t.length>500)PEI.fail('Mensagem longa demais.');const pl=mzPol(eid);
  mzPost({eid,autor:PEI.me.id,cat:PEI.isF()?'Família':'Escola',tipo:'mensagem',texto:t,quem:pl.post});PEI.toast('Mensagem enviada.');PEI.route()});
PEI.act.mesaPostar=mzT((ev,eid)=>{const f=mzFd(ev);mzAcesso(eid);const tipo=f.get('tipo');if(!mzTipos().includes(tipo))PEI.fail('Seu perfil não pode usar este tipo de registro.');
  const titulo=mzTxt(f.get('titulo')),texto=mzTxt(f.get('texto')),adapt=tipo==='sugestao'?mzTxt(f.get('adapt')):'',cat=f.get('cat');
  if(titulo.length<3)PEI.fail('Escreva um título.');if(!MZ_CATS.includes(cat))PEI.fail('Escolha a categoria.');if(texto.length<10&&!MZ_PLANO.includes(tipo))PEI.fail('Escreva ao menos 10 caracteres no texto.');
  if(tipo==='sugestao'&&adapt.length<5)PEI.fail('Para uma sugestão, descreva como adaptar à sala de aula.');
  if(PEI.CLIN.test([titulo,texto,adapt].join(' '))&&f.get('ciente')!=='on')PEI.fail('Possível dado clínico: reescreva em termos pedagógicos ou marque que revisou o texto.');
  const pl=mzPol(eid);let quem=pl.post;if(mzMaster()&&['todos','equipe','escola','coord'].includes(f.get('quem')))quem=f.get('quem');
  const ok=new Set(mzIntegrantes(eid).map(p=>p.id)),dest=PEI.isE()?f.getAll('dest').filter(i=>ok.has(i)&&i!==PEI.me.id):[];
  const ref=f.get('ref')?PEI.S.mposts.find(x=>x.id===f.get('ref')&&x.eid===eid&&mzVe(x)):null;
  mzPost({eid,autor:PEI.me.id,cat,tipo,titulo,texto,adapt,quem,dest,ref:ref?ref.id:null,anexos:(PEI.UI.mzAnex||[]).slice(0,3)});PEI.UI.mzAnex=[];PEI.toast(tipo==='sugestao'?'Sugestão enviada à escola.':'Post publicado.');PEI.go('/mesa/'+eid)});
PEI.act.mesaCom=mzT((ev,pid)=>{ev.preventDefault();const p=PEI.S.mposts.find(x=>x.id===pid);if(!p||!mzPodeCom(p))PEI.fail('Comentários não liberados para este post.');const t=mzTxt(ev.target.t.value);if(!t)return;if(t.length>600)PEI.fail('Comentário longo demais.');
  const ap=PEI.isE()||mzPol(p.eid).com==='livre';PEI.save('mcoms',{id:PEI.uid('mc'),p:p.id,autor:PEI.me.id,texto:t,criado:new Date().toISOString(),ap,oculto:false});PEI.aud('create','mcoms',p.id);if(!ap)PEI.toast('Comentário enviado para aprovação da coordenação.');PEI.route()});
PEI.act.mesaAprova=mzT(id=>{if(!mzMaster())PEI.fail('Somente a coordenação aprova comentários.');const c=PEI.S.mcoms.find(x=>x.id===id);if(!c)return;c.ap=true;PEI.save('mcoms',c);PEI.aud('update','mcoms',id);PEI.route()});
PEI.act.mesaOculta=mzT(id=>{if(!mzMaster())PEI.fail('Somente a coordenação oculta comentários.');const c=PEI.S.mcoms.find(x=>x.id===id);if(!c)return;c.oculto=!c.oculto;PEI.save('mcoms',c);PEI.aud('update','mcoms',id);PEI.route()});
PEI.act.mesaArq=mzT(id=>{const p=PEI.S.mposts.find(x=>x.id===id);if(!p||!PEI.isE()||!mzVe(p))PEI.fail('Sem permissão.');p.arq=!p.arq;PEI.save('mposts',p);PEI.aud('update','mposts',id);PEI.route()});
PEI.act.mesaExcluir=mzT(id=>{if(!mzMaster())PEI.fail('Somente a coordenação exclui posts.');const p=PEI.S.mposts.find(x=>x.id===id);if(!p)return;if(!confirm('Excluir este post e os comentários dele? Não dá para desfazer.'))return;
  PEI.S.mposts=PEI.S.mposts.filter(x=>x.id!==id);PEI.S.mcoms=PEI.S.mcoms.filter(c=>c.p!==id);PEI.persistir('mposts');PEI.persistir('mcoms');PEI.aud('delete','mposts',id);PEI.toast('Post excluído.');PEI.route()});
PEI.act.mesaRegras=mzT((ev,eid)=>{const f=mzFd(ev);if(!mzMaster()||!PEI.E(eid))PEI.fail('Somente a coordenação define as regras da mesa.');const post=f.get('post'),com=f.get('com');
  if(!MZ_QUEM[post]||post==='custom'||!MZ_COM[com])PEI.fail('Escolha as regras.');const ok=new Set(PEI.S.perfis.filter(p=>p.ativo&&p.tipo==='externo'&&PEI.vinc(p.id,eid)&&PEI.consentOk(eid)).map(p=>p.id));
  PEI.save('mesas',{id:eid,post,com,fam:f.get('fam')==='on',ext:f.getAll('ext').filter(i=>ok.has(i))});PEI.aud('update','mesas',eid);PEI.toast('Regras da mesa salvas.');PEI.go('/mesa/'+eid)});
PEI.act.mesaVis=mzT((ev,pid)=>{const f=mzFd(ev);if(!mzMaster())PEI.fail('Somente a coordenação altera quem pode ver.');const p=PEI.S.mposts.find(x=>x.id===pid);if(!p)PEI.fail('Post não encontrado.');const q=f.get('quem');if(!MZ_QUEM[q])PEI.fail('Escolha quem pode ver.');
  const ids=f.getAll('ids');if(q==='custom'&&!ids.length)PEI.fail('Marque ao menos uma pessoa.');p.quem=q;p.quemIds=ids.filter(i=>PEI.P(i));p.libera=f.getAll('lib').filter(i=>PEI.P(i));if(p.dec&&['todos','autor','escola'].includes(f.get('dq')))p.dec.quem=f.get('dq');
  PEI.save('mposts',p);PEI.aud('update','mposts',pid);PEI.toast('Visibilidade atualizada.');PEI.go('/mesa/'+p.eid)});
PEI.act.mesaDecidir=mzT((ev,pid)=>{const f=mzFd(ev),p=PEI.S.mposts.find(x=>x.id===pid);if(!p||!PEI.isE()||!mzVe(p)||p.tipo!=='sugestao'||p.dec)PEI.fail('Apenas a escola decide, uma vez por sugestão.');const res=f.get('res');if(!['acatada','adaptada','nao_acatada'].includes(res))PEI.fail('Escolha acatar, adaptar ou não acatar.');
  const just=mzTxt(f.get('just')),como=mzTxt(f.get('como'));if(just.length<30)PEI.fail('A justificativa precisa de pelo menos 30 caracteres. Atual: '+just.length+'.');if(res!=='nao_acatada'&&!como)PEI.fail('Informe como a estratégia será aplicada.');
  p.dec={res,por:PEI.me.id,em:new Date().toISOString(),just,como,visto:[],quem:'todos'};PEI.save('mposts',p);PEI.aud('create','mposts-decisao',pid);PEI.toast('Decisão registrada e disponibilizada ao autor.');PEI.go('/mesa/'+p.eid)});

/* mesas de exemplo (fictícias) */
function seedMesa(){const A=(o)=>PEI.save('mposts',Object.assign({dest:[],quemIds:[],libera:[],anexos:[],arq:false,ref:null,dec:null,adapt:'',texto:'',titulo:'',quem:'todos'},o));
  PEI.save('mesas',{id:'s1',post:'todos',com:'livre',fam:true,ext:['x-psp','x-fono']});PEI.save('mesas',{id:'s2',post:'equipe',com:'aprovar',fam:false,ext:['x-psp']});
  A({id:'mp-1',eid:'s1',autor:'p-aee',cat:'Pedagógico',tipo:'observacao',titulo:'Avanço na leitura compartilhada com apoio visual',texto:'Completou a sequência de cartões táteis e apontou três palavras-chave sem auxílio direto na roda de leitura.',criado:PEI.iso(-0.1)});
  A({id:'mp-2',eid:'s1',autor:'x-fono',cat:'Fonoaudiologia',tipo:'sugestao',titulo:'Instruções em frases curtas com confirmação',texto:'A compreensão melhora quando a instrução é dada em frases curtas e com pausa.',adapt:'Segmentar instruções em 1 ou 2 passos e combinar um sinal de "entendi" com a turma.',criado:PEI.iso(-8),dec:{res:'acatada',por:'p-coord',em:PEI.iso(-6),just:'Estratégia viável, já alinhada com a prática da turma e sem custo de recursos.',como:'A professora aplica em Língua Portuguesa e Matemática; a coordenação acompanha na reunião pedagógica.',visto:['x-fono'],quem:'todos'}});
  A({id:'mp-3',eid:'s1',autor:'p-aee',cat:'Escola',tipo:'acompanhamento',titulo:'Sinal de "entendi" em uso há três semanas',texto:'Passou a usar o sinal com frequência e pede repetição quando não compreende.',ref:'mp-2',criado:PEI.iso(-2)});
  A({id:'mp-4',eid:'s1',autor:'p-aee',cat:'Pedagógico',tipo:'objetivo',titulo:'Ampliar a autonomia em atividades de escrita',texto:'Iniciar e concluir tarefas escritas curtas com no máximo um lembrete.',criado:PEI.iso(-40)});
  A({id:'mp-5',eid:'s1',autor:'p-aee',cat:'Pedagógico',tipo:'barreira',titulo:'Instruções orais longas, sem apoio visual, dificultam o início da tarefa',criado:PEI.iso(-40)});
  A({id:'mp-6',eid:'s1',autor:'p-aee',cat:'Pedagógico',tipo:'apoio',titulo:'Agenda visual e tempo ampliado em tarefas escritas',criado:PEI.iso(-40)});
  A({id:'mp-7',eid:'s1',autor:'f-alfa',cat:'Família',tipo:'mensagem',texto:'Em casa ele também pediu o livro ilustrado antes de dormir.',criado:PEI.iso(-0.05)});
  A({id:'mp-8',eid:'s1',autor:'p-aee',cat:'Fonoaudiologia',tipo:'observacao',titulo:'Pergunta sobre a prancha de comunicação',texto:'Clara, a prancha nova já está na mochila. Pode me orientar sobre o uso no recreio?',dest:['x-fono'],criado:PEI.iso(-0.3)});
  A({id:'mp-9',eid:'s2',autor:'x-psi',cat:'Psicologia',tipo:'sugestao',titulo:'Blocos curtos de tarefa com pausa combinada',texto:'Maior dificuldade de atenção ao final do dia.',adapt:'Blocos de 10 minutos com cronômetro visual e pausa de 2 minutos.',quem:'escola',criado:PEI.iso(-5)});
  A({id:'mp-10',eid:'s2',autor:'p-prof',cat:'Pedagógico',tipo:'observacao',titulo:'Participação nas rodas de conversa',texto:'Tem se arriscado mais em falar com a turma quando recebe a pergunta com antecedência.',quem:'equipe',criado:PEI.iso(-3)});
  PEI.save('mcoms',{id:'mc-1',p:'mp-1',autor:'f-alfa',texto:'Que alegria! Em casa ele também pediu o livro ilustrado antes de dormir.',criado:PEI.iso(-0.08),ap:true,oculto:false});
  PEI.save('mcoms',{id:'mc-2',p:'mp-1',autor:'x-fono',texto:'Excelente evolução! Vou reforçar esse vocabulário na sessão de sexta.',criado:PEI.iso(-0.06),ap:true,oculto:false});
  PEI.save('config',{id:'mesa-seed',valor:'1'})}

/* exporta para os outros módulos */
Object.assign(PEI,{MZ_TIPOS,MZ_PLANO,MZ_CATS,MZ_QUEM,MZ_COM,MZ_RES,mzMaster,mzPol,mzAut,mzVe,mzEntra,mzDecVe,mzTipos,mzComVis,mzPodeCom,mzVistos,mzNaoLidas,mzMarcar,mzDH,mzIntegrantes,mzFotos,mzQuemPill,mzComentarios,mzCard,mzResumo,pgMesas,pgMesa,mzNovo,mzRegras,mzVis,mzDecidir,mzT,mzFd,mzTxt,mzAcesso,mzPost,seedMesa});
})();
