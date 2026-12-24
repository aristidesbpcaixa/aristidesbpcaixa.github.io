/* mod_08_pei_formularios.js · v1912261321 · PEI Colaborativo
   Formulários: criar, encaminhar por link, página pública, importar e resumir respostas.
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';

/* ---------- tipos de pergunta ---------- */
const TIPOS={texto:'Resposta curta',longo:'Parágrafo',unica:'Múltipla escolha',multipla:'Caixas de seleção',lista:'Lista suspensa',escala:'Escala de 1 a 5',data:'Data',foto:'Foto',audio:'Áudio (gravação)'};
const TALIAS={nota:'escala',escolha:'lista'};           /* formatos antigos continuam válidos */
const tipoC=c=>TALIAS[c.tipo]||c.tipo||'texto';
const comOp=t=>['unica','multipla','lista'].includes(t);
const PUB={externo:'profissionais externos',familia:'família',ambos:'externos e família'};
const REL=['Responsável / família','Profissional externo','Aluno','Outro'];
const ehM=t=>t==='foto'||t==='audio';
const MID=()=>{if(!window.MIDIA)PEI.fail('O módulo de mídia (mod_10_midia.js) não está carregado.');return window.MIDIA};
const defOk=()=>PEI.can('formulario.definicao','edit');
const respVis=fid=>PEI.isA()?[]:PEI.S.respostas.filter(r=>r.formulario_id===fid&&PEI.E(r.estudante_id)&&PEI.podeVer(r.estudante_id)).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
function valTxt(c,v){if(Array.isArray(v))v=v.join(', ');if(v==null||v==='')return '—';const t=tipoC(c);if(t==='foto')return '[foto]';if(t==='audio')return '[áudio]';
  if(t==='escala')return v+' de 5';if(t==='data'&&/^\d{4}-\d\d-\d\d$/.test(v))return v.split('-').reverse().join('/');return String(v)}

/* mostra a resposta: foto e áudio só aparecem se forem data URLs válidas */
function prevM(t,v){const d=window.MIDIA?window.MIDIA.valida(t,v,400000):'';if(!d)return '';
  return t==='foto'?`<img src="${PEI.esc(d)}" alt="Foto enviada" style="max-width:240px;width:100%;border-radius:10px;border:1px solid var(--bd)">`:`<audio controls preload="none" src="${PEI.esc(d)}" style="width:100%"></audio>`}
function valHtml(c,v){const t=tipoC(c);if(ehM(t)){const h=prevM(t,v);return h||'<span class="mut">—</span>'}return PEI.esc(valTxt(c,v))}
/* ---------- campos de resposta (usados no sistema e na página pública) ---------- */
function campoInput(c,v,pre){const n=PEI.esc(pre+c.id),t=tipoC(c),val=v==null?'':v,ops=(c.opcoes||[]).map(String),
  L=`<label>${PEI.esc(c.rotulo)}${c.obrig?' <span class="req">*</span>':''}</label>${c.ajuda?`<div class="mut">${PEI.esc(c.ajuda)}</div>`:''}`,W=`<div class="warnbox cl" style="display:none">${PEI.CLIN_TXT}</div>`;
  if(t==='longo')return `<div>${L}<textarea name="${n}" oninput="act.chk(this)">${PEI.esc(val)}</textarea>${W}</div>`;
  if(t==='escala')return `<div>${L}<div class="row" style="gap:4px">${[1,2,3,4,5].map(i=>`<label class="opt" style="flex:0 0 auto;min-width:48px"><input type="radio" name="${n}" value="${i}" ${String(val)===String(i)?'checked':''}> ${i}</label>`).join('')}</div></div>`;
  if(t==='unica')return `<div>${L}${ops.map(o=>`<label class="opt"><input type="radio" name="${n}" value="${PEI.esc(o)}" ${val===o?'checked':''}> ${PEI.esc(o)}</label>`).join('')}</div>`;
  if(t==='multipla'){const sel=Array.isArray(val)?val:[val];return `<div>${L}${ops.map(o=>`<label class="opt"><input type="checkbox" name="${n}" value="${PEI.esc(o)}" ${sel.includes(o)?'checked':''}> ${PEI.esc(o)}</label>`).join('')}</div>`}
  if(t==='lista')return `<div>${L}<select name="${n}"><option value="">Selecione…</option>${ops.map(o=>`<option ${val===o?'selected':''}>${PEI.esc(o)}</option>`).join('')}</select></div>`;
  if(ehM(t)){const ok=window.MIDIA&&window.MIDIA.valida(t,val,400000);
    return `<div class="mm" data-t="${t}">${L}<input type="hidden" name="${n}" value="${PEI.esc(ok?val:'')}"><div class="mp">${ok?prevM(t,val):''}</div>
    <div class="row" style="gap:6px;margin-top:6px">${t==='foto'?`<label class="btn sec" style="flex:0 0 auto">${PEI.ico('📷')} Tirar ou escolher foto<input type="file" accept="image/*" capture="environment" hidden onchange="act.midiaFoto(this)"></label>`:`<button type="button" class="sec" style="flex:0 0 auto" onclick="act.midiaGravar(this)">${PEI.ico('🎤')} Gravar áudio</button>`}<button type="button" class="sec" style="flex:0 0 auto" onclick="act.midiaLimpar(this)">Remover</button></div>
    <div class="mut">${t==='foto'?'A foto é reduzida automaticamente.':'Toque em Gravar, fale e toque de novo para anexar.'}${PEI.PUBF?' Pelo link o anexo precisa ser pequeno.':''} Não envie foto ou áudio que identifique o aluno sem a autorização da família.</div></div>`}
  if(t==='data')return `<div>${L}<input type="date" name="${n}" value="${PEI.esc(val)}"></div>`;
  return `<div>${L}<input name="${n}" value="${PEI.esc(val)}" oninput="act.chk(this)">${W}</div>`}
function lerCampos(fm,campos,pre){const d=new FormData(fm),v={};
  for(const c of campos){const t=tipoC(c),k=pre+c.id,a=ehM(t)?(window.MIDIA?window.MIDIA.valida(t,String(d.get(k)||''),PEI.PUBF?36000:400000):''):t==='multipla'?d.getAll(k).map(PEI.txt).filter(Boolean):PEI.txt(String(d.get(k)||'')).slice(0,4000);
    if(c.obrig&&(Array.isArray(a)?!a.length:!a))PEI.fail('Responda: '+c.rotulo);v[c.id]=a}return v}

/* ---------- codificação dos links ---------- */
const b64e=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function b64d(s){s=String(s||'').trim();const m=s.match(/(?:f|imp)=([A-Za-z0-9_-]+)/);if(m)s=m[1];s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return JSON.parse(decodeURIComponent(escape(atob(s))))}
const baseUrl=()=>{try{return location.href.split('#')[0]}catch(e){return ''}};
const qDe=a=>({id:String(a[0]).replace(/[^A-Za-z0-9_-]/g,'').slice(0,20),rotulo:String(a[1]).slice(0,300),tipo:String(a[2]),opcoes:(a[3]||[]).slice(0,40).map(x=>String(x).slice(0,200)),obrig:!!a[4],ajuda:String(a[5]||'').slice(0,300)});
function linkForm(x,eid){const e=eid&&PEI.E(eid);
  return baseUrl()+'#f='+b64e({v:1,t:'f',i:x.id,n:x.titulo,d:x.descricao||'',q:x.campos.map(c=>[c.id,c.rotulo,tipoC(c),c.opcoes||[],c.obrig?1:0,c.ajuda||'']),p:x.prazo||'',e:e?e.codigo:'',c:x.contato||{}})}
const wa55=n=>{n=String(n||'').replace(/\D/g,'');return n&&n.length<=11?'55'+n:n};
PEI.act.copiarTxt=el=>{const t=el.dataset.t||'';let ok=false;try{navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(!ok)try{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();ok=document.execCommand('copy');a.remove()}catch(e){}
  PEI.toast(ok?'Copiado.':'Não foi possível copiar aqui. Selecione o texto e copie.',ok?'':'err')};

/* ---------- página pública (quem recebe o link) ---------- */

function pubInit(){let h='';try{h=location.hash||''}catch(e){}const m=h.match(/^#f=([A-Za-z0-9_-]+)/),i=h.match(/^#imp=([A-Za-z0-9_-]+)/);
  if(m){try{const o=b64d(m[1]);if(!o||o.t!=='f'||!Array.isArray(o.q)||!o.q.length)throw 0;PEI.PUBF={o,done:null}}catch(e){PEI.PUBF={erro:true}}}
  else if(i)PEI.UI.impCode=i[1]}
function pgPublico(){const wrap=h=>`<div class="pub"><div class="brand pb"><span class="logo">P</span><span>PEI Colaborativo</span></div>${h}</div>`;
  if(PEI.PUBF.erro)return wrap('<div class="card err-t">Link inválido ou incompleto. Peça à escola um novo link.</div>');
  const o=PEI.PUBF.o;if(PEI.PUBF.done)return wrap(pubFim());
  if(o.p&&new Date(o.p+'T23:59:59')<new Date())return wrap(`<div class="card"><h3>${PEI.esc(o.n)}</h3><p>O prazo para responder terminou em ${PEI.esc(PEI.fd(o.p+'T12:00:00'))}. Fale com a escola.</p></div>`);
  const cs=o.q.map(qDe);
  return wrap(`<h2>${PEI.esc(o.n)}</h2>${o.d?`<p class="mut">${PEI.esc(o.d)}</p>`:''}${o.e?`<div class="mut">Aluno: <b>${PEI.esc(o.e)}</b></div>`:''}
  <div class="warnbox">Suas respostas serão lidas somente pela escola. Não inclua diagnóstico, laudo ou medicação.</div>
  <form class="card" onsubmit="act.pubEnviar(event)"><label>Seu nome <span class="req">*</span></label><input name="_nome" required maxlength="80"><label>Relação com o aluno <span class="req">*</span></label><select name="_rel">${REL.map(r=>`<option>${r}</option>`).join('')}</select>${cs.map(c=>campoInput(c,'','q_')).join('')}<div style="margin-top:12px"><button>Enviar resposta</button></div></form>`)}
function pubFim(){const {r,code}=PEI.PUBF.done,link=baseUrl()+'#imp='+code,c=r.c||{},wa=wa55(c.wa),em=c.em||'',
  msg=`Resposta ao formulário "${r.n}"${r.e?' (aluno '+r.e+')':''}, enviada por ${r.nome}.\nPara importar no sistema da escola, abra o link:\n${link}`;
  return `<div class="card"><h3>Resposta pronta para enviar</h3><p>Falta só um passo: envie a resposta à escola por um dos botões.</p>
  <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${PEI.esc(wa)}?text=${encodeURIComponent(msg)}">${PEI.ico('💬')} Enviar pelo WhatsApp</a>
  ${link.length<1800?`<a class="btn sec" href="mailto:${PEI.esc(em)}?subject=${encodeURIComponent('Resposta: '+r.n)}&body=${encodeURIComponent(msg)}">${PEI.ico('✉️')} Enviar por e-mail</a>`:''}
  <button class="sec" data-t="${PEI.esc(link)}" onclick="act.copiarTxt(this)">Copiar link da resposta</button></div>
  <div class="mut" style="margin-top:8px">Sua resposta fica guardada no link e só chega à escola depois que você a envia. Se o e-mail abrir sem o texto, use “Copiar link da resposta” e cole na mensagem.</div></div>`}
PEI.act.pubEnviar=e=>{e.preventDefault();const o=PEI.PUBF&&PEI.PUBF.o;if(!o)PEI.fail('Link inválido.');const d=new FormData(e.target),nome=PEI.txt(String(d.get('_nome')||'')).slice(0,80);if(!nome)PEI.fail('Informe seu nome.');
  const v=lerCampos(e.target,o.q.map(qDe),'q_');
  const r={v:1,t:'r',rid:PEI.uid('r'),i:o.i,n:o.n,e:o.e||'',nome,rel:PEI.txt(String(d.get('_rel')||'')),em:new Date().toISOString(),a:v,c:o.c||{}};
  PEI.PUBF.done={r,code:b64e(r)};window.scrollTo(0,0);PEI.route()};

/* ---------- lista: formulários já criados ---------- */
const SOESC='<div class="card err-t">Área exclusiva da escola.</div>';
function pgFormularios(a,b,c){if(!defOk())return SOESC;
  if((a==='respostas'||a==='importar')&&!PEI.isE())return '<div class="card err-t">Somente a escola lê e importa as respostas.</div>';
  if(a==='novo')return pgFormBuilder();if(a==='editar')return pgFormBuilder(b);if(a==='enviar')return pgFormEnviar(b);
  if(a==='respostas')return pgFormRespostas(b,c);if(a==='importar')return pgFormImportar();return pgFormList()}
function pgFormList(){if(!defOk())return SOESC;PEI.UI.fb=null;PEI.UI.env=null;
  const fs=PEI.S.formularios.slice().sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
  return PEI.ph('','',`<a class="btn" href="#/formularios/novo">${PEI.ico('➕')} Criar formulário</a>${PEI.isE()?`<a class="btn sec" href="#/formularios/importar">${PEI.ico('📥')} Importar respostas</a>`:''}`)+
  (fs.length>3?`<input class="busca" placeholder="Filtrar formulários…" oninput="act.filtrar(this)">`:'')+`<div class="fscope">`+
  (fs.map(x=>{const n=respVis(x.id).length,env=(x.envios||[]).length;
    return `<div class="card" data-q="${PEI.esc((x.titulo+' '+(x.descricao||'')).toLowerCase())}"><div class="hd"><div class="grow"><b>${PEI.esc(x.titulo)}</b><div class="mut">${x.campos.length} pergunta(s) · criado em ${PEI.fd(x.criado_em)}${x.prazo?' · prazo '+PEI.fd(x.prazo+'T12:00:00'):''}</div></div><div class="tags">${x.ativo?PEI.badge('aberto','ok'):PEI.badge('encerrado','mut')}${PEI.isE()?PEI.badge(n+' resposta(s)','mut'):''}${env?PEI.badge(env+' envio(s)','mut'):''}</div></div>
    <div class="acr" style="margin-top:8px"><a class="btn" href="#/formularios/enviar/${x.id}">${PEI.ico('📤')} Encaminhar</a>${PEI.isE()?`<a class="btn sec" href="#/formularios/respostas/${x.id}">Respostas</a>`:''}<a class="btn sec" href="#/formularios/editar/${x.id}">Editar</a><button class="sec" onclick="act.fmDup('${x.id}')">Duplicar</button><button class="sec" onclick="act.fmAtivo('${x.id}')">${x.ativo?'Encerrar':'Reabrir'}</button><button class="sec" onclick="act.fmDel('${x.id}')">Excluir</button></div></div>`}).join('')||'<div class="empty">Nenhum formulário criado ainda. Toque em “Criar formulário”.</div>')+`</div>`}
PEI.act.fmDup=id=>{if(!defOk())PEI.fail('Sem permissão.');const x=PEI.S.formularios.find(f=>f.id===id);if(!x)PEI.fail('Formulário não encontrado.');
  const o=JSON.parse(JSON.stringify(x));o.id=PEI.uid('f');o.titulo=x.titulo+' (cópia)';o.criado_em=new Date().toISOString();o.criado_por=PEI.me.id;o.envios=[];o.ativo=true;PEI.save('formularios',o);PEI.aud('insert','formularios',o.id);PEI.toast('Formulário duplicado.');PEI.route()};
PEI.act.fmAtivo=id=>{if(!defOk())PEI.fail('Sem permissão.');const x=PEI.S.formularios.find(f=>f.id===id);if(!x)PEI.fail('Formulário não encontrado.');x.ativo=!x.ativo;PEI.save('formularios',x);PEI.aud('update','formularios',id);PEI.toast(x.ativo?'Formulário reaberto.':'Formulário encerrado: não aparece mais no sistema para quem responde.');PEI.route()};
PEI.act.fmDel=id=>{if(!defOk())PEI.fail('Sem permissão.');const x=PEI.S.formularios.find(f=>f.id===id);if(!x)PEI.fail('Formulário não encontrado.');
  if(PEI.S.respostas.some(r=>r.formulario_id===id))PEI.fail('Este formulário já tem respostas. Encerre-o em vez de excluir.');
  if(!PEI.confirmar('Excluir o formulário “'+x.titulo+'”?'))return;
  PEI.S.formularios=PEI.S.formularios.filter(f=>f.id!==id);PEI.persistir('formularios');PEI.aud('delete','formularios',id);PEI.toast('Formulário excluído.');PEI.route()};

/* ---------- criação / edição ---------- */
const campoNovo=()=>({id:'',rotulo:'',tipo:'texto',opcoes:[],obrig:false,ajuda:''});
function fbDe(x){return x?{rid:x.id,id:x.id,titulo:x.titulo,descricao:x.descricao||'',publico:x.publico||'ambos',prazo:x.prazo||'',ativo:x.ativo!==false,contato:Object.assign({em:'',wa:''},typeof PEI.escolaContato==='function'?PEI.escolaContato():{},x.contato||{},{wa:String((x.contato||{}).wa||'').replace(/^55(?=\d{10,11}$)/,'')}),
  campos:x.campos.map(c=>({id:c.id,rotulo:c.rotulo,tipo:tipoC(c),opcoes:(c.opcoes||[]).slice(),obrig:!!c.obrig,ajuda:c.ajuda||''})),prev:false}
  :{rid:'novo',id:'',titulo:'',descricao:'',publico:'ambos',prazo:'',ativo:true,contato:Object.assign({em:'',wa:''},typeof PEI.escolaContato==='function'?PEI.escolaContato():{}),campos:[campoNovo()],prev:false}}
function pgFormBuilder(id){const x=id?PEI.S.formularios.find(f=>f.id===id):null;if(id&&!x)return '<div class="card err-t">Formulário não encontrado.</div>';
  if(!PEI.UI.fb||PEI.UI.fb.rid!==(id||'novo'))PEI.UI.fb=fbDe(x);const b=PEI.UI.fb,rs=x?respVis(x.id).length:0;
  const q=(c,i)=>`<div class="card qb"><div class="qh"><b>Pergunta ${i+1}</b><div class="tags"><button class="sec ib" title="Subir" onclick="act.fbMove(${i},-1)" ${i?'':'disabled'}>↑</button><button class="sec ib" title="Descer" onclick="act.fbMove(${i},1)" ${i<b.campos.length-1?'':'disabled'}>↓</button><button class="sec ib" title="Duplicar" onclick="act.fbDup(${i})">⧉</button><button class="sec ib" title="Excluir" onclick="act.fbDel(${i})">🗑</button></div></div>
    <div class="grid2" style="margin:6px 0"><div><label>Pergunta</label><input value="${PEI.esc(c.rotulo)}" oninput="act.fbQ(${i},'rotulo',this.value)" placeholder="Digite a pergunta"></div><div><label>Tipo de resposta</label><select onchange="act.fbTipo(${i},this.value)">${Object.entries(TIPOS).map(([k,v])=>`<option value="${k}" ${c.tipo===k?'selected':''}>${v}</option>`).join('')}</select></div></div>
    ${comOp(c.tipo)?`<label>Opções (uma por linha)</label><textarea style="min-height:90px" oninput="act.fbOp(${i},this.value)">${PEI.esc((c.opcoes||[]).join('\n'))}</textarea>`:''}
    <label>Texto de ajuda (opcional)</label><input value="${PEI.esc(c.ajuda)}" oninput="act.fbQ(${i},'ajuda',this.value)">
    <label class="opt"><input type="checkbox" ${c.obrig?'checked':''} onchange="act.fbQ(${i},'obrig',this.checked)"> Resposta obrigatória</label></div>`;
  const prev=b.prev?`<div class="card"><h3>Pré-visualização</h3><p class="mut">Assim quem responde vê o formulário.</p><fieldset disabled style="border:0;padding:0;margin:0"><b>${PEI.esc(b.titulo||'Sem título')}</b>${b.descricao?`<p class="mut">${PEI.esc(b.descricao)}</p>`:''}${b.campos.map((c,i)=>campoInput(Object.assign({},c,{id:'p'+i,rotulo:c.rotulo||'(pergunta sem texto)'}),'','pv_')).join('')}</fieldset></div>`:'';
  return `<a class="back" href="#/formularios">← Meus formulários</a>
  <div class="card"><label>Título do formulário</label><input value="${PEI.esc(b.titulo)}" oninput="act.fbSet('titulo',this.value)" placeholder="Ex.: Observação da rotina do aluno" style="font-size:18px;font-weight:700">
  <label>Descrição (opcional)</label><textarea style="min-height:60px" oninput="act.fbSet('descricao',this.value)" placeholder="Explique para quem vai responder o que a escola precisa saber.">${PEI.esc(b.descricao)}</textarea>
  ${rs?`<div class="warnbox">Este formulário já tem ${rs} resposta(s). Perguntas que você excluir deixam de aparecer nelas; as demais são mantidas.</div>`:''}</div>
  ${b.campos.map(q).join('')}
  <button class="sec" onclick="act.fbAdd()" style="margin:6px 0 12px">➕ Adicionar pergunta</button>
  <div class="card"><h3>Envio e retorno</h3><div class="grid2" style="margin:0">
   <div><label>Disponível dentro do sistema para</label><select onchange="act.fbSet('publico',this.value)">${Object.entries(PUB).map(([k,v])=>`<option value="${k}" ${b.publico===k?'selected':''}>${v}</option>`).join('')}</select></div>
   <div><label>Prazo para responder pelo link (opcional)</label><input type="date" value="${PEI.esc(b.prazo)}" onchange="act.fbSet('prazo',this.value)"></div>
   <div><label>E-mail da escola para receber respostas</label><input type="email" value="${PEI.esc(b.contato.em)}" oninput="act.fbSetC('em',this.value)" placeholder="escola@exemplo.com"></div>
   <div><label>WhatsApp da escola (DDD + número)</label><input inputmode="tel" value="${PEI.esc(b.contato.wa)}" oninput="act.fbSetC('wa',this.value)" placeholder="91 99999-0000"></div></div>
  <div class="mut">E-mail e WhatsApp aparecem no botão “Enviar resposta” de quem responde pelo link.</div>
  <label class="opt"><input type="checkbox" ${b.ativo?'checked':''} onchange="act.fbSet('ativo',this.checked)"> Formulário aberto</label></div>
  ${prev}
  <div class="row" style="gap:8px;flex-wrap:wrap"><button onclick="act.fbSalvar()">Salvar formulário</button><button class="sec" onclick="act.fbPrev()">${b.prev?'Ocultar':'Pré-visualizar'}</button><a class="btn sec" href="#/formularios">Cancelar</a></div>`}
PEI.act.fbSet=(k,v)=>{if(PEI.UI.fb)PEI.UI.fb[k]=v};PEI.act.fbSetC=(k,v)=>{if(PEI.UI.fb)PEI.UI.fb.contato[k]=v};PEI.act.fbQ=(i,k,v)=>{if(PEI.UI.fb&&PEI.UI.fb.campos[i])PEI.UI.fb.campos[i][k]=v};
PEI.act.fbOp=(i,v)=>{PEI.UI.fb.campos[i].opcoes=String(v).split('\n').map(s=>s.trim()).filter(Boolean)};
PEI.act.fbTipo=(i,v)=>{const c=PEI.UI.fb.campos[i];c.tipo=v;if(comOp(v)&&c.opcoes.length<2)c.opcoes=['Opção 1','Opção 2'];PEI.route()};
PEI.act.fbAdd=()=>{PEI.UI.fb.campos.push(campoNovo());PEI.route();setTimeout(()=>{try{window.scrollTo(0,document.body.scrollHeight)}catch(e){}},30)};
PEI.act.fbMove=(i,d)=>{const a=PEI.UI.fb.campos,j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];PEI.route()};
PEI.act.fbDup=i=>{const c=JSON.parse(JSON.stringify(PEI.UI.fb.campos[i]));c.id='';PEI.UI.fb.campos.splice(i+1,0,c);PEI.route()};
PEI.act.fbDel=i=>{if(PEI.UI.fb.campos.length<2)PEI.fail('O formulário precisa de ao menos uma pergunta.');PEI.UI.fb.campos.splice(i,1);PEI.route()};
PEI.act.fbPrev=()=>{PEI.UI.fb.prev=!PEI.UI.fb.prev;PEI.route()};
PEI.act.fbSalvar=()=>{if(!PEI.can('formulario.definicao','edit'))PEI.fail('Apenas a escola cria formulários.');const b=PEI.UI.fb;if(!b)PEI.fail('Abra o criador de formulários.');
  const t=PEI.txt(b.titulo);if(!t)PEI.fail('Informe o título do formulário.');if(!PUB[b.publico])b.publico='ambos';
  const em=PEI.txt(b.contato.em),wa=String(b.contato.wa||'').replace(/\D/g,'');if(em&&!PEI.emailOk(em))PEI.fail('E-mail da escola inválido.');if(wa&&(wa.length<10||wa.length>13))PEI.fail('WhatsApp inválido: informe DDD e número.');
  if(b.prazo&&!/^\d{4}-\d\d-\d\d$/.test(b.prazo))PEI.fail('Prazo inválido.');
  const old=b.id?PEI.S.formularios.find(x=>x.id===b.id):null;if(b.id&&!old)PEI.fail('Formulário não encontrado.');
  const num=c=>+String(c.id).replace(/\D/g,'')||0;let mx=Math.max(0,...((old&&old.campos)||[]).map(num),...b.campos.map(num));
  const cs=b.campos.map((c,i)=>{const r=PEI.txt(c.rotulo);if(!r)PEI.fail('A pergunta '+(i+1)+' está sem texto.');let op=[];
    if(comOp(c.tipo)){op=(c.opcoes||[]).map(PEI.txt).filter(Boolean);if(op.length<2)PEI.fail('A pergunta '+(i+1)+' precisa de ao menos 2 opções.')}
    return {id:c.id||('q'+(++mx)),rotulo:r,tipo:c.tipo,opcoes:op,obrig:!!c.obrig,ajuda:PEI.txt(c.ajuda)}});
  const o=Object.assign(old||{id:PEI.uid('f'),criado_por:PEI.me.id,criado_em:new Date().toISOString(),envios:[]},{titulo:t,descricao:PEI.txt(b.descricao),publico:b.publico,prazo:b.prazo||'',contato:{em,wa:wa?wa55(wa):''},campos:cs,ativo:!!b.ativo});
  PEI.save('formularios',o);PEI.aud(old?'update':'insert','formularios',o.id);PEI.UI.fb=null;PEI.toast('Formulário salvo.');PEI.go('/formularios')};

/* ---------- encaminhar por link: WhatsApp e e-mail ---------- */
function lerDest(t){return String(t||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/[;\t|]/).map(s=>s.trim()).filter(Boolean);let nome='',email='',wa='';
  p.forEach(s=>{if(/@/.test(s))email=s;else if(s.replace(/\D/g,'').length>=8&&/^[\d\s()+-]+$/.test(s))wa=wa55(s);else if(!nome)nome=s});return {nome,email,wa}})}
function pgFormEnviar(fid){const x=PEI.S.formularios.find(f=>f.id===fid);if(!x)return '<div class="card err-t">Formulário não encontrado.</div>';
  if(!PEI.UI.env||PEI.UI.env.fid!==fid)PEI.UI.env={fid,aluno:'',dest:'',msg:'',pf:[],rows:null};const v=PEI.UI.env,al=PEI.alunos(),e=v.aluno?PEI.E(v.aluno):null;
  const vincs=e?PEI.S.perfis.filter(p=>p.ativo&&((p.tipo==='familia'&&(p.filhos||[]).includes(e.id))||(p.tipo==='externo'&&PEI.vinc(p.id,e.id)&&PEI.consentOk(e.id)))):[];
  const msg0=v.msg||`Olá {nome}! A escola pede a sua ajuda para construir o PEI${e?' do aluno '+e.codigo:''}. Responda ao formulário “${x.titulo}” por este link: {link}`;
  const rows=v.rows?`<h3>Links prontos (${v.rows.length})</h3>`+v.rows.map((r,i)=>`<div class="card"><b>${PEI.esc(r.nome||'Link geral')}</b> <span class="mut">${PEI.esc([r.email,r.wa&&'+'+r.wa].filter(Boolean).join(' · '))}</span>
    <div class="acr" style="margin-top:6px"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${PEI.esc(r.wa)}?text=${encodeURIComponent(r.msg)}" onclick="act.envLog('${fid}','whatsapp',${i})">${PEI.ico('💬')} WhatsApp</a>
    <a class="btn sec" href="mailto:${PEI.esc(r.email)}?subject=${encodeURIComponent(x.titulo)}&body=${encodeURIComponent(r.msg)}" onclick="act.envLog('${fid}','e-mail',${i})">${PEI.ico('✉️')} E-mail</a>
    <button class="sec" data-t="${PEI.esc(r.msg)}" onclick="act.copiarTxt(this)">Copiar mensagem</button><button class="sec" data-t="${PEI.esc(r.link)}" onclick="act.copiarTxt(this)">Copiar link</button></div></div>`).join('')+`<div class="mut">O WhatsApp abre com a mensagem pronta (sem número, você escolhe o contato). A resposta volta como um link: abra-o em “Importar respostas”.</div>`:'';
  const log=(x.envios||[]).slice(-8).reverse();
  return `<a class="back" href="#/formularios">← Meus formulários</a><div class="card"><b>${PEI.esc(x.titulo)}</b> ${x.ativo?PEI.badge('aberto','ok'):PEI.badge('encerrado','mut')}${PEI.badge(x.campos.length+' pergunta(s)','mut')}</div>
  <form class="card" onsubmit="act.envGerar(event,'${fid}')"><label>1. Aluno (opcional)</label><select onchange="act.envAluno(this.value)"><option value="">Sem aluno específico</option>${al.map(a=>`<option value="${a.id}" ${v.aluno===a.id?'selected':''}>${PEI.esc(PEI.rotulo(a))}</option>`).join('')}</select>
  <div class="mut">O link leva só o código do aluno, nunca o nome. Sem aluno, quem importa a resposta escolhe depois.</div>
  ${vincs.length?`<label>Pessoas vinculadas ao aluno (e-mail do cadastro)</label>${vincs.map(p=>`<label class="opt"><input type="checkbox" name="pf" value="${p.id}" ${v.pf.includes(p.id)?'checked':''}> ${PEI.esc(p.nome)} <span class="mut">${PEI.esc(p.tipo==='familia'?'família':'externo')} · ${PEI.esc(p.email)}</span></label>`).join('')}`:''}
  <label>2. Outros destinatários (um por linha)</label><textarea name="dest" placeholder="Nome; e-mail; WhatsApp&#10;Maria Souza; maria@email.com; 91 99999-0000">${PEI.esc(v.dest)}</textarea>
  <div class="mut">Pode informar só o nome, só o e-mail ou só o WhatsApp. Sem ninguém na lista, é gerado um link geral.</div>
  <label>3. Mensagem</label><textarea name="msg" style="min-height:90px">${PEI.esc(msg0)}</textarea><div class="mut">Use {nome} e {link}; se faltar {link}, ele é acrescentado no fim.</div>
  <div style="margin-top:10px"><button>Gerar links</button></div></form>${rows}
  ${log.length?`<h3>Últimos envios</h3>`+log.map(l=>`<div class="mut">${PEI.fd(l.em)} · ${PEI.esc(l.canal)} · ${PEI.esc(l.nome||'link geral')}${l.aluno?' · '+PEI.esc(l.aluno):''}</div>`).join(''):''}`}
PEI.act.envAluno=eid=>{const v=PEI.UI.env;if(!v)return;const g=n=>{const el=document.querySelector('[name='+n+']');return el&&typeof el.value==='string'?el.value:''};
  v.dest=g('dest')||v.dest;v.msg='';v.aluno=eid;v.pf=[];v.rows=null;PEI.route()};
PEI.act.envGerar=(e,fid)=>{e.preventDefault();if(!defOk())PEI.fail('Sem permissão para encaminhar formulários.');const x=PEI.S.formularios.find(f=>f.id===fid);if(!x)PEI.fail('Formulário não encontrado.');
  const v=PEI.UI.env,d=new FormData(e.target);if(v.aluno&&!PEI.podeVer(v.aluno))PEI.fail('Você não tem acesso a este aluno.');v.dest=String(d.get('dest')||'');v.msg=String(d.get('msg')||'');v.pf=d.getAll('pf');
  const lista=lerDest(v.dest);v.pf.forEach(id=>{const p=PEI.P(id);if(p)lista.push({nome:p.nome.replace(/\s*\(.*?\)/,''),email:p.email,wa:''})});
  if(!lista.length)lista.push({nome:'',email:'',wa:''});if(lista.length>60)PEI.fail('Máximo de 60 destinatários por vez.');
  const link=linkForm(x,v.aluno),base=v.msg.includes('{link}')?v.msg:v.msg.trim()+' {link}';
  v.rows=lista.map(r=>Object.assign({link,msg:base.replace(/\{nome\}/g,r.nome||'').replace(/Olá\s+!/,'Olá!').replace(/\{link\}/g,link)},r));PEI.route()};
PEI.act.envLog=(fid,canal,i)=>{if(!defOk())return;const x=PEI.S.formularios.find(f=>f.id===fid),r=PEI.UI.env&&PEI.UI.env.rows&&PEI.UI.env.rows[i];if(!x||!r)return;const e=PEI.UI.env.aluno&&PEI.E(PEI.UI.env.aluno);
  x.envios=(x.envios||[]).concat({em:new Date().toISOString(),canal,nome:r.nome||'',aluno:e?e.codigo:''});PEI.save('formularios',x);PEI.aud('update','formularios',fid)};

/* ---------- respostas: resumo, individuais, exportação ---------- */
function respCard(r,x){const e=PEI.E(r.estudante_id),a=PEI.P(r.autor_id),quem=a?a.nome+' · '+PEI.prole(a):(r.autor_nome||'—')+(r.autor_papel?' · '+r.autor_papel:'');
  if(PEI.UI.edit===r.id)return `<form class="card" onsubmit="act.respEditar(event,'${r.id}')"><b>${PEI.esc(PEI.rotulo(e))}</b> <span class="mut">${PEI.esc(quem)}</span>${x.campos.map(c=>campoInput(c,r.valores[c.id],'q_')).join('')}<div style="margin-top:10px"><button>Salvar alterações</button><button type="button" class="sec" onclick="act.itemCancel()">Cancelar</button></div></form>`;
  return `<div class="card"><b>${PEI.esc(PEI.rotulo(e))}</b> ${PEI.badge(r.origem==='link'?'por link':'no sistema','mut')}${PEI.badge('v'+(r.versao||1),'mut')}<div class="mut">${PEI.esc(quem)} · ${PEI.fd(r.criado_em)}</div>${x.campos.map(c=>`<label>${PEI.esc(c.rotulo)}</label>${valHtml(c,r.valores[c.id])}`).join('')}<div style="margin-top:8px"><button class="sec" onclick="act.itemEdit('${r.id}')">Editar resposta</button></div></div>`}
function resumoQ(c,rs){const t=tipoC(c),vs=rs.map(r=>r.valores[c.id]).filter(v=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length));
  const cab=`<div class="card"><b>${PEI.esc(c.rotulo)}</b> <span class="mut">${vs.length} resposta(s)</span>`;
  if(comOp(t)||t==='escala'){const ops=t==='escala'?['1','2','3','4','5']:(c.opcoes||[]).map(String),n={};ops.forEach(o=>n[o]=0);vs.forEach(v=>(Array.isArray(v)?v:[v]).forEach(o=>{n[o]=(n[o]||0)+1}));const mx=Math.max(1,...Object.values(n));
    return cab+Object.entries(n).map(([o,k])=>`<div style="margin-top:6px"><div class="li"><span class="grow">${PEI.esc(o)}</span><b>${k}</b></div><div class="barw"><div class="bar" style="width:${Math.round(k/mx*100)}%"></div></div></div>`).join('')+`</div>`}
  return cab+(vs.length?vs.map(v=>`<div class="rtxt">${valHtml(c,v)}</div>`).join(''):'<div class="mut">Sem respostas.</div>')+`</div>`}
function pgFormRespostas(fid,tab){const x=PEI.S.formularios.find(f=>f.id===fid);if(!x)return '<div class="card err-t">Formulário não encontrado.</div>';
  tab=tab==='individuais'?'individuais':'resumo';const rs=respVis(fid);
  const tabs=`<div class="tabs"><a class="${tab==='resumo'?'on':''}" href="#/formularios/respostas/${fid}/resumo">Resumo</a><a class="${tab==='individuais'?'on':''}" href="#/formularios/respostas/${fid}/individuais">Individuais (${rs.length})</a></div>`;
  const cab=`<a class="back" href="#/formularios">← Meus formulários</a><div class="hd" style="margin:4px 0 8px"><div class="grow"><b>${PEI.esc(x.titulo)}</b><div class="mut">${rs.length} resposta(s) · lidas e editadas somente pela escola</div></div><div class="row" style="gap:6px"><a class="btn sec" href="#/formularios/enviar/${fid}">Encaminhar</a><button class="sec" onclick="act.respCsv('${fid}')" ${rs.length?'':'disabled'}>Exportar CSV</button></div></div>`;
  if(!rs.length)return tabs+cab+'<div class="empty">Nenhuma resposta ainda. Respostas por link entram em “Importar respostas”.</div>';
  return tabs+cab+(tab==='resumo'?x.campos.map(c=>resumoQ(c,rs)).join(''):rs.map(r=>respCard(r,x)).join(''))}
PEI.act.respCsv=fid=>{if(!PEI.isE())PEI.fail('Apenas a escola.');const x=PEI.S.formularios.find(f=>f.id===fid);if(!x)PEI.fail('Formulário não encontrado.');const rs=respVis(fid);
  const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
  const L=[['Data','Aluno','Quem respondeu','Origem'].concat(x.campos.map(c=>c.rotulo)).map(q).join(';')];
  rs.forEach(r=>{const e=PEI.E(r.estudante_id),a=PEI.P(r.autor_id);L.push([PEI.fd(r.criado_em),e?e.codigo:'',a?a.nome:(r.autor_nome||''),r.origem==='link'?'link':'sistema'].concat(x.campos.map(c=>valTxt(c,r.valores[c.id]).replace(/^—$/,''))).map(q).join(';'))});
  const nome='respostas_'+x.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,30).toLowerCase()+'_v'+PEI.stamp()+'.csv';
  PEI.UI.exp={nome,text:'\ufeff'+L.join('\n')};PEI.aud('select','respostas',fid);PEI.route();window.scrollTo(0,0)};
PEI.act.respEditar=(e,rid)=>{e.preventDefault();const r=PEI.S.respostas.find(x=>x.id===rid);if(!r)PEI.fail('Resposta não encontrada.');if(!PEI.isE())PEI.fail('Apenas a escola edita as respostas.');PEI.guarda(r.estudante_id);
  const x=PEI.S.formularios.find(y=>y.id===r.formulario_id),v={};const d=new FormData(e.target);for(const c of x.campos)v[c.id]=tipoC(c)==='multipla'?d.getAll('q_'+c.id).map(PEI.txt).filter(Boolean):PEI.txt(String(d.get('q_'+c.id)||''));
  r.versoes=r.versoes||[];r.versoes.push({v:r.versao||1,em:new Date().toISOString(),por:PEI.me.id,valores:r.valores});r.valores=v;r.versao=(r.versao||1)+1;r.editado_em=new Date().toISOString();PEI.save('respostas',r);PEI.aud('update','respostas',rid);PEI.UI.edit=null;PEI.toast('Resposta atualizada (v'+r.versao+').');PEI.route()};

/* ---------- importar respostas recebidas por link ---------- */
function decResp(code){const o=b64d(code);if(!o||o.t!=='r'||typeof o.i!=='string'||!o.a||typeof o.a!=='object')PEI.fail('Este link não é uma resposta de formulário.');return o}
function pgFormImportar(){
  if(PEI.UI.impCode){try{PEI.UI.impData=decResp(PEI.UI.impCode);PEI.UI.impErro=''}catch(e){PEI.UI.impData=null;PEI.UI.impErro='Link ou código inválido. Copie a mensagem inteira que a pessoa enviou.'}PEI.UI.impCode=null;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  const o=PEI.UI.impData,x=o&&PEI.S.formularios.find(f=>f.id===o.i);
  const entrada=`<form class="card" onsubmit="act.impPrev(event)"><label>Cole o link (ou o código) recebido por WhatsApp ou e-mail</label><textarea name="code" style="min-height:90px" placeholder="Cole aqui a mensagem ou o link da resposta"></textarea><div style="margin-top:8px"><button>Ler resposta</button></div></form>`;
  if(!o)return (PEI.UI.impErro?`<div class="card err-t">${PEI.esc(PEI.UI.impErro)}</div>`:'')+entrada;
  if(!x)return `<div class="card err-t">O formulário “${PEI.esc(o.n||'')}” não existe neste sistema. A resposta só pode ser importada onde o formulário foi criado.</div>`+entrada;
  const dup=PEI.S.respostas.some(r=>r.ext_id===o.rid),al=PEI.alunos(),pre=al.find(a=>a.codigo===o.e);
  return entrada+`<form class="card" onsubmit="act.impSalvar(event)"><h3>${PEI.esc(x.titulo)}</h3><div class="mut">Respondido por <b>${PEI.esc(o.nome)}</b>${o.rel?' · '+PEI.esc(o.rel):''} · ${PEI.fd(o.em)}</div>${dup?'<div class="warnbox">Esta resposta já foi importada.</div>':''}
  <label>Aluno desta resposta</label><select name="est" required><option value="">Selecione…</option>${al.map(a=>`<option value="${a.id}" ${pre&&pre.id===a.id?'selected':''}>${PEI.esc(PEI.rotulo(a))}</option>`).join('')}</select>${o.e&&!pre?`<div class="warnbox">O código ${PEI.esc(o.e)} do link não está entre os alunos que você acessa. Escolha o aluno correto.</div>`:''}
  ${x.campos.map(c=>`<label>${PEI.esc(c.rotulo)}</label>${valHtml(c,o.a[c.id])}`).join('')}
  <div style="margin-top:10px"><button ${dup?'disabled':''}>Importar resposta</button><button type="button" class="sec" onclick="act.impLimpar()">Descartar</button></div></form>`}
PEI.act.impPrev=e=>{e.preventDefault();const t=new FormData(e.target).get('code');try{PEI.UI.impData=decResp(t);PEI.UI.impErro=''}catch(x){PEI.UI.impData=null;PEI.UI.impErro='Link ou código inválido. Copie a mensagem inteira que a pessoa enviou.'}PEI.route()};
PEI.act.impLimpar=()=>{PEI.UI.impData=null;PEI.UI.impErro='';PEI.route()};
PEI.act.impSalvar=e=>{e.preventDefault();if(!PEI.isE())PEI.fail('Apenas a escola importa respostas.');const o=PEI.UI.impData;if(!o)PEI.fail('Leia uma resposta primeiro.');const x=PEI.S.formularios.find(f=>f.id===o.i);if(!x)PEI.fail('Formulário não encontrado.');
  const eid=String(new FormData(e.target).get('est')||'');if(!eid||!PEI.E(eid))PEI.fail('Escolha o aluno.');PEI.guarda(eid);if(PEI.S.respostas.some(r=>r.ext_id===o.rid))PEI.fail('Esta resposta já foi importada.');
  const v={};for(const c of x.campos){const a=o.a[c.id];v[c.id]=ehM(tipoC(c))?(window.MIDIA?window.MIDIA.valida(tipoC(c),a,400000):''):tipoC(c)==='multipla'?(Array.isArray(a)?a:[a]).filter(z=>z!=null&&z!=='').slice(0,40).map(z=>String(z).slice(0,200)):(a==null?'':String(Array.isArray(a)?a.join(', '):a).slice(0,4000))}
  PEI.save('respostas',{id:PEI.uid('rs'),formulario_id:x.id,estudante_id:eid,autor_id:null,autor_nome:PEI.txt(String(o.nome||'')).slice(0,80),autor_papel:PEI.txt(String(o.rel||'')).slice(0,40),valores:v,criado_em:/^\d{4}-/.test(o.em||'')?o.em:new Date().toISOString(),importada_em:new Date().toISOString(),ext_id:String(o.rid||''),origem:'link',versao:1,versoes:[]});
  PEI.aud('insert','respostas',x.id);PEI.UI.impData=null;PEI.toast('Resposta importada.');PEI.go('/formularios/respostas/'+x.id+'/individuais')};

/* ---------- resposta dentro do sistema (profissionais externos e famílias) ---------- */
function pgFormResponder(fid){if(!(PEI.isX()||PEI.isF()))return '<div class="card err-t">Formulários da escola são respondidos por profissionais externos e famílias.</div>';
  const ok=x=>x.ativo&&(x.publico==='ambos'||x.publico===(PEI.isX()?'externo':'familia'));
  if(fid){const x=PEI.S.formularios.find(y=>y.id===fid);if(!x||!ok(x))return '<div class="card err-t">Formulário indisponível.</div>';const al=PEI.alunos();
    return `<a class="back" href="#/forms/responder">← Formulários da escola</a><h2>${PEI.esc(x.titulo)}</h2>${x.descricao?`<p class="mut">${PEI.esc(x.descricao)}</p>`:''}<div class="warnbox">Suas respostas são lidas e editadas somente pela escola. Não inclua diagnóstico, laudo ou medicação.</div>
    <form class="card" onsubmit="act.respSalvar(event,'${fid}')"><label>Estudante</label><select name="est" required>${al.length!==1?'<option value="">Selecione…</option>':''}${al.map(e=>`<option value="${e.id}">${PEI.esc(PEI.rotulo(e))}</option>`).join('')}</select>${x.campos.map(c=>campoInput(c,'','q_')).join('')}<div style="margin-top:12px"><button>Enviar à escola</button></div></form>`}
  const fs=PEI.S.formularios.filter(ok),mine=PEI.S.respostas.filter(r=>r.autor_id===PEI.me.id).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
  return (fs.map(x=>`<a class="card item" href="#/forms/responder/${x.id}"><b>${PEI.esc(x.titulo)}</b><div class="mut">${x.campos.length} pergunta(s)${x.descricao?' · '+PEI.esc(x.descricao):''}</div></a>`).join('')||'<div class="empty">Nenhum formulário disponível.</div>')+
  `<h3>Enviadas por você</h3>`+(mine.map(r=>{const x=PEI.S.formularios.find(y=>y.id===r.formulario_id),e=PEI.E(r.estudante_id);return `<div class="card">${PEI.esc(x?x.titulo:'—')} · ${PEI.esc(e?PEI.rotulo(e):'')}<div class="mut">Enviada em ${PEI.fd(r.criado_em)} · conteúdo visível apenas à escola</div></div>`}).join('')||'<p class="mut">Nenhuma ainda.</p>')}
PEI.act.respSalvar=(e,fid)=>{e.preventDefault();const x=PEI.S.formularios.find(y=>y.id===fid),est=String(new FormData(e.target).get('est')||'');if(!(PEI.isX()||PEI.isF()))PEI.fail('Apenas profissionais externos e famílias respondem.');
  if(!x||!x.ativo||!(x.publico==='ambos'||x.publico===(PEI.isX()?'externo':'familia')))PEI.fail('Formulário indisponível.');if(!est)PEI.fail('Escolha o estudante.');PEI.guarda(est);if(PEI.isF())PEI.meuFilho(est);
  const v=lerCampos(e.target,x.campos,'q_');
  PEI.save('respostas',{id:PEI.uid('rs'),formulario_id:fid,estudante_id:est,autor_id:PEI.me.id,valores:v,criado_em:new Date().toISOString(),versao:1,versoes:[],origem:'sistema'});PEI.aud('insert','respostas',fid);PEI.toast('Resposta enviada à escola.');PEI.go('/forms/responder')};

/* ---------- foto e áudio nas respostas ---------- */
let REC=null;
function setM(box,d){const h=box.querySelector('input[type=hidden]');h.value=d||'';box.querySelector('.mp').innerHTML=d?prevM(box.dataset.t,d):''}
PEI.act.midiaFoto=async el=>{const box=el.closest('.mm');try{const f=el.files&&el.files[0];el.value='';if(!f)return;setM(box,await MID().foto(f,{teto:PEI.PUBF?30000:250000}));PEI.toast('Foto anexada (reduzida).')}catch(x){PEI.toast(x.message,'err')}};
PEI.act.midiaGravar=async b=>{const box=b.closest('.mm');try{
  if(REC){const r=REC;REC=null;b.innerHTML=PEI.ico('🎤')+' Gravar áudio';setM(box,await r.parar());PEI.toast('Áudio anexado.');return}
  REC=await MID().gravar({maxSeg:PEI.PUBF?15:90,bitrate:PEI.PUBF?12000:24000,teto:PEI.PUBF?30000:400000,aoLimite:()=>{if(REC)b.click()}});b.innerHTML=PEI.ico('⏹')+' Parar e anexar'}
  catch(x){REC=null;b.innerHTML=PEI.ico('🎤')+' Gravar áudio';PEI.toast(x.message,'err')}};
PEI.act.midiaLimpar=b=>{if(REC){REC.cancelar();REC=null}const box=b.closest('.mm');const g=box.querySelector('button[onclick^="act.midiaGravar"]');if(g)g.innerHTML=PEI.ico('🎤')+' Gravar áudio';setM(box,'')};
/* as ações deste módulo também ficam protegidas contra erros (o encapsulamento do módulo 03 já rodou) */
['copiarTxt','pubEnviar','fmDup','fmAtivo','fmDel','fbSet','fbSetC','fbQ','fbOp','fbTipo','fbAdd','fbMove','fbDup','fbDel','fbPrev','fbSalvar','envAluno','envGerar','envLog','respCsv','respEditar','impPrev','impLimpar','impSalvar','respSalvar'].forEach(k=>{const f=PEI.act[k];
  PEI.act[k]=(...a)=>{try{PEI.WR=new Set();return f(...a)}catch(x){const ev=a[0];if(ev&&ev.preventDefault)ev.preventDefault();PEI.toast(x.message,'err')}}});

/* exporta para os outros módulos */
Object.assign(PEI,{TIPOS,TALIAS,tipoC,comOp,PUB,REL,ehM,MID,defOk,respVis,valTxt,prevM,valHtml,campoInput,lerCampos,b64e,b64d,baseUrl,qDe,linkForm,wa55,pubInit,pgPublico,pubFim,SOESC,pgFormularios,pgFormList,campoNovo,fbDe,pgFormBuilder,lerDest,pgFormEnviar,respCard,resumoQ,pgFormRespostas,decResp,pgFormImportar,pgFormResponder,REC,setM});
})();
