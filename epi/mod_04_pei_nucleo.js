/* mod_04_pei_nucleo.js · v1912261321 · PEI Colaborativo
   Núcleo do PEI: dados cifrados, permissões, senha, dados de exemplo e ações (regras de negócio).
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
const PEI=window.PEI=window.PEI||{};
Object.assign(PEI,{S:{},me:null,UI:{edit:null,exp:null,menu:false},ROUTE:'/painel',pend:null,WR:new Set(),PUBF:null,raiz:null,pronto:false});
/* PEI Colaborativo — SPA com IndexedDB. As regras de acesso por perfil estão neste módulo (permissões) e em mod_03_acoes.js. */
const STORES=['relatos','perfis','estudantes','consentimentos','vinculos','ciclos','itens','contribuicoes','decisoes','acompanhamentos','esclarecimentos','avaliacoes','auditoria','config','formularios','respostas','peis','mesas','mposts','mcoms'];
function go(p){PEI.ROUTE=p;PEI.UI.edit=null;PEI.ir(p)}

/* ---------- persistência cifrada (banco do ERP: AES-256-GCM com a senha do aparelho) ---------- */
/* Cada tabela do PEI vira um registro cifrado (id 100 + posição) no banco do ERP; só é regravada a tabela que mudou. */
const PEI_ID0=100;
const dirty=new Set();let flushT=null,flushP=Promise.resolve();
function persistir(s){dirty.add(s);clearTimeout(flushT);flushT=setTimeout(flush,350)}
function flush(){clearTimeout(flushT);const l=[...dirty];dirty.clear();
  flushP=flushP.then(()=>Promise.all(l.map(s=>{const i=STORES.indexOf(s);if(i<0||typeof regGravar!=='function'||!SESSAO.dek)return;
    return regGravar(PEI_ID0+i,JSON.parse(JSON.stringify(PEI.S[s]))).catch(e=>console.warn('PEI: falha ao gravar '+s,e))}))).catch(()=>{});return flushP}
function loadAll(){return Promise.all(STORES.map(async(s,i)=>{let v=null;try{if(typeof regLer==='function'&&SESSAO.dek)v=await regLer(PEI_ID0+i)}catch(e){}PEI.S[s]=Array.isArray(v)?v:[]}))}
function save(s,o){if(!['auditoria','config'].includes(s))PEI.WR.add(s);const i=PEI.S[s].findIndex(x=>x.id===o.id);i<0?PEI.S[s].push(o):PEI.S[s][i]=o;persistir(s);return o}
function wipe(){STORES.forEach(s=>{PEI.S[s]=[];persistir(s)})}
function go(p){PEI.ROUTE=p;PEI.UI.edit=null;PEI.ir(p)}

/* ---------- utilidades ---------- */
const uid=p=>p+'-'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const iso=d=>new Date(Date.now()+d*864e5).toISOString();
const dias=d=>Math.floor((Date.now()-new Date(d))/864e5);
const fd=d=>d?new Date(d).toLocaleDateString('pt-BR'):'—';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>(PEI.raiz||document).querySelector(s);
const ST={rascunho:'Rascunho',pendente:'Pendente',em_analise:'Em análise',esclarecimento_solicitado:'Esclarecimento solicitado',acatada:'Acatada',adaptada:'Adaptada',nao_acatada:'Não acatada',devolvida:'Devolvida'};
const STC={rascunho:'mut',pendente:'warn',em_analise:'',esclarecimento_solicitado:'warn',acatada:'ok',adaptada:'ok',nao_acatada:'err',devolvida:'mut'};
const CICLO={aguardando_consentimento:'Aguardando consentimento',ativo:'Ativo',em_revisao:'Em revisão',encerrado:'Encerrado'};
const ESP={psicopedagogo:'Psicopedagogo(a)',psicologo:'Psicólogo(a)',fonoaudiologo:'Fonoaudiólogo(a)',terapeuta_ocupacional:'Terapeuta ocupacional',medico:'Médico(a)',outro:'Outro'};
const FUN={professor:'Professor(a)',aee:'Prof. AEE',coordenador:'Coordenação pedagógica'};
const TIPO_ITEM={objetivo:'Objetivos pedagógicos',potencialidade:'Potencialidades',barreira:'Barreiras à aprendizagem',apoio:'Necessidades de apoio'};
const DIM=[['clareza','Clareza','Os campos e as instruções são fáceis de entender.'],['pertinencia','Pertinência das informações','As informações solicitadas são realmente necessárias ao PEI.'],['facilidade','Facilidade de utilização','Consigo usar sem ajuda, inclusive no celular.'],['aplicabilidade','Aplicabilidade','Cabe na minha rotina de trabalho.'],['potencial_comunicacao','Potencial de contribuição para a comunicação interprofissional','Melhora a troca entre escola e profissionais externos.']];
const cfg=k=>{const c=PEI.S.config.find(x=>x.id===k);return c?+c.valor:0};
const P=id=>PEI.S.perfis.find(p=>p.id===id), E=id=>PEI.S.estudantes.find(s=>s.id===id);
const pnome=id=>P(id)?P(id).nome:'—';
const prole=p=>p.tipo==='escola'?FUN[p.funcao]:p.tipo==='externo'?ESP[p.esp]:p.tipo==='familia'?'Responsável (família)':'Administração master';
const isA=()=>PEI.me.tipo==='admin',isE=()=>PEI.me.tipo==='escola',isX=()=>PEI.me.tipo==='externo',isF=()=>PEI.me.tipo==='familia';
const badge=(t,c)=>`<span class="badge ${c||''}">${esc(t)}</span>`;
function toast(m,t){toast.last=Date.now();if(typeof mostrarAlerta==='function')mostrarAlerta(String(m),t==='err'?'erro':'ok')}
const fail=m=>{throw new Error(m)};
const CLIN=/\b(laudo|cid[\s-]?\d*|diagn[oó]stic\w*|medica[çc][aã]o|receita|\d+\s?mg)\b/i;

/* ---------- ícones, avatares e peças de layout ---------- */
const SV=p=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON_RAW={
 '📊':'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 '🏠':'<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 '🧒':'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
 '👤':'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
 '👥':'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 '🗨️':'<path d="M17 8h2a2 2 0 0 1 2 2v9l-4-3h-6a2 2 0 0 1-2-2v-1"/><path d="M3 4h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7l-4 3V6a2 2 0 0 1 2-2z"/>',
 '💬':'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
 '🗓️':'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 '🛠️':'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
 '🗄️':'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
 '📈':'<path d="M18 20V10M12 20V4M6 20v-6"/>',
 '🕵️':'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
 '📝':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
 '🔐':'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 '📋':'<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
 '🧩':'<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
 '❓':'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
 '🔁':'<path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
 '✍️':'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 '↩️':'<path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
 '⚖️':'<path d="M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
 '🚪':'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 '➕':'<path d="M12 5v14M5 12h14"/>',
 '📥':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
 '📤':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
 '✉':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 '🏫':'<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 11h.01M15 11h.01"/>',
 '🩺':'<path d="M5 3v6a4 4 0 0 0 8 0V3"/><path d="M9 13v2a5 5 0 0 0 10 0v-1"/><circle cx="19" cy="12" r="2"/>',
 '📇':'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17a3.5 3.5 0 0 1 7 0M15 9h3M15 13h3"/>',
 '☰':'<path d="M3 6h18M3 12h18M3 18h18"/>'};
const ICN={};Object.keys(ICON_RAW).forEach(k=>ICN[k.replace(/\uFE0F/g,'')]=SV(ICON_RAW[k]));
const ico=e=>ICN[String(e).replace(/\uFE0F/g,'')]||esc(e);
const iniciais=n=>String(n||'?').replace(/\(.*?\)/g,'').replace(/^(Profª?|Prof\.?|Dra?\.?|Coord\.?)\s+/i,'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')||'?';
const AVC=['#4f46e5','#0891b2','#059669','#d97706','#db2777','#7c3aed','#2563eb','#dc2626'];
const avx=(t,seed,c)=>{let h=0;for(const ch of String(seed||t))h=(h*31+ch.charCodeAt(0))>>>0;return `<span class="av ${c||''}" style="background:${AVC[h%AVC.length]}">${esc(t)}</span>`};
const av=(n,c)=>avx(iniciais(n),n,c);
/* foto do aluno: só a administração e a escola veem; os demais perfis continuam vendo o código do aluno */
const avFoto=(e,c)=>(e.foto&&PEI.me&&(PEI.me.tipo==='admin'||PEI.me.tipo==='escola')&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(e.foto))?`<img class="av ${c||''}" src="${esc(e.foto)}" alt="Foto do aluno" style="object-fit:cover">`:avx(e.codigo.slice(-3),e.codigo,c);
const ph=(t,sub,acts)=>acts?`<div class="ph"><div class="acts">${acts}</div></div>`:'';
const NEGA='<div class="card err-t">Apenas a administração.</div>';

/* ---------- permissões ---------- */
/* Campos por perfil: ver / editar. '*' = todos os perfis. A administração master vê cadastros, não conteúdo pedagógico. */
const PERM={
 /* cadastro (somente a administração master edita) */
 'aluno.cadastro':{ver:['admin'],edit:['admin']},'vinculo.profissional_aluno':{ver:['admin'],edit:['admin']},'usuario.acessos':{ver:['admin'],edit:['admin']},
 'estudante.codigo':{ver:'*',edit:[]},'estudante.nome':{ver:['admin','escola','familia'],edit:['admin']},'estudante.ano_serie':{ver:'*',edit:['admin']},'estudante.turma':{ver:['admin','escola','familia'],edit:['admin']},
 'consentimento.responsavel':{ver:['admin','familia'],edit:['admin','familia']},'consentimento.situacao':{ver:['admin','escola','familia'],edit:['admin','familia']},'acesso.profissionais_externos':{ver:['admin','familia'],edit:['familia']},
 /* conteúdo pedagógico: a administração NÃO vê (acesso mínimo necessário) */
 'relato.texto':{ver:['escola','externo','familia'],edit:['familia']},'item.visivel_familia':{ver:['escola'],edit:['escola']},
 'ciclo.resumo_estudo_de_caso':{ver:['escola','externo','familia'],edit:['escola']},'ciclo.data_proxima_revisao':{ver:'*',edit:['escola']},
 'item.descricao':{ver:['escola','externo','familia'],edit:['escola']},'item.visivel_externo':{ver:['escola'],edit:['escola']},
 'contribuicao.observacao':{ver:['escola','externo','familia'],edit:['externo']},'contribuicao.estrategia_sugerida':{ver:['escola','externo','familia'],edit:['externo']},'contribuicao.adaptacao_sala_aula':{ver:['escola','externo','familia'],edit:['externo']},'contribuicao.deseja_devolutiva_sobre':{ver:['escola','externo','familia'],edit:['externo']},
 'esclarecimento.mensagem':{ver:['escola','externo'],edit:['escola','externo']},
 'decisao.resultado':{ver:['escola','externo','familia'],edit:['escola']},'decisao.justificativa':{ver:['escola','externo','familia'],edit:['escola']},'decisao.como_sera_aplicada':{ver:['escola','externo','familia'],edit:['escola']},
 'acompanhamento.registro':{ver:['escola','externo','familia'],edit:['escola']},'acompanhamento.visivel_externo':{ver:['escola'],edit:['escola']},
 'formulario.definicao':{ver:['admin','escola','externo','familia'],edit:['admin','escola']},'resposta.conteudo':{ver:['escola'],edit:['escola']},'resposta.envio':{ver:[],edit:['externo','familia']},'pei.documento':{ver:['escola'],edit:['escola']},
 'avaliacao.respostas':{ver:['admin'],edit:['escola','externo']},
 'perfil.email_senha':{ver:['admin'],edit:['admin']},'auditoria.registros':{ver:['admin'],edit:[]},'config.parametros':{ver:['admin'],edit:['admin']}};
const can=(k,m)=>{const p=PERM[k];if(!p||!PEI.me)return false;const l=p[m];return l==='*'||l.includes(PEI.me.tipo)};
const vinc=(pid,eid)=>PEI.S.vinculos.some(v=>v.perfil_id===pid&&v.estudante_id===eid&&!v.fim&&!v.pausado);
const consentOk=eid=>PEI.S.consentimentos.some(c=>c.estudante_id===eid&&c.vigente);
const cicloDe=eid=>PEI.S.ciclos.filter(c=>c.estudante_id===eid).sort((a,b)=>b.numero-a.numero)[0];
function alunos(){return PEI.S.estudantes.filter(e=>e.ativo&&(isA()||(isE()&&(PEI.me.funcao==='coordenador'||vinc(PEI.me.id,e.id)))||(isX()&&vinc(PEI.me.id,e.id)&&consentOk(e.id))||(isF()&&(PEI.me.filhos||[]).includes(e.id))))}
const podeVer=eid=>alunos().some(e=>e.id===eid);
const rotulo=e=>can('estudante.nome','ver')?`${e.codigo} · ${e.nome}`:`${e.codigo} · ${e.ano_serie}`; /* RN15 */
const estDoCiclo=cid=>E((PEI.S.ciclos.find(c=>c.id===cid)||{}).estudante_id);
const estDaContrib=k=>estDoCiclo(k.ciclo_id);
function contribs(filtro){if(isA())return [];return PEI.S.contribuicoes.filter(k=>{const e=estDaContrib(k);if(!e||!podeVer(e.id))return false;
  if(isX()?k.autor_id!==PEI.me.id:k.status==='rascunho')return false;return !filtro||k.status===filtro})
  .sort((a,b)=>new Date(b.enviada_em||b.criado_em)-new Date(a.enviada_em||a.criado_em))}
const itemOk=i=>isX()?i.visivel_externo:isF()?i.visivel_familia:true;
const itensDo=cid=>isA()?[]:PEI.S.itens.filter(i=>i.ciclo_id===cid&&i.vigente&&itemOk(i));
const relatosDe=eid=>isA()?[]:PEI.S.relatos.filter(r=>r.estudante_id===eid&&(isX()?r.para==='escola_e_externos':true)).sort((a,b)=>new Date(b.criado_em)-new Date(a.criado_em));
const decDe=kid=>PEI.S.decisoes.find(d=>d.contribuicao_id===kid);
/* guardas por estudante: toda ação sobre um registro confere o acesso ao estudante dono dele */
const eidCiclo=cid=>(PEI.S.ciclos.find(c=>c.id===cid)||{}).estudante_id;
const eidK=kid=>{const k=PEI.S.contribuicoes.find(x=>x.id===kid);return k&&eidCiclo(k.ciclo_id)};
const eidD=did=>{const d=PEI.S.decisoes.find(x=>x.id===did);return d&&eidK(d.contribuicao_id)};
const eidI=iid=>{const i=PEI.S.itens.find(x=>x.id===iid);return i&&eidCiclo(i.ciclo_id)};
const guarda=eid=>{if(!eid||isA()||!podeVer(eid))fail('Você não tem acesso a este estudante.')};
const soAdmin=()=>{if(!PEI.me||!isA())fail('Apenas a administração.')};
const noPed=()=>'<div class="card err-t">A administração não acessa o conteúdo pedagógico (acesso mínimo necessário).</div>';
function aud(acao,tabela,rid){save('auditoria',{id:uid('a'),perfil_id:PEI.me?PEI.me.id:null,acao,tabela,registro_id:rid,em:new Date().toISOString()})}
const stLabel=k=>{if(k.status==='devolvida'){const d=decDe(k.id);return 'Devolvida'+(d?' · '+ST[d.resultado]:'')}return ST[k.status]};

/* ---------- senha ---------- */
const TERMO_VER='v1';
function sha256(m){const K=[];for(let i=2,n=0;n<64;i++){let p=1;for(let d=2;d*d<=i;d++)if(i%d==0){p=0;break}if(p){K[n++]=(Math.pow(i,1/3)%1)*4294967296|0}}
  let H=[];for(let i=2,n=0;n<8;i++){let p=1;for(let d=2;d*d<=i;d++)if(i%d==0){p=0;break}if(p){H[n++]=(Math.pow(i,.5)%1)*4294967296|0}}
  const b=Array.from(new TextEncoder().encode(m)),l=b.length*8;b.push(128);while(b.length%64!=56)b.push(0);for(let i=7;i>=0;i--)b.push(i>3?0:(l>>>(i*8))&255);
  const R=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let o=0;o<b.length;o+=64){const w=[];for(let i=0;i<16;i++)w[i]=(b[o+i*4]<<24)|(b[o+i*4+1]<<16)|(b[o+i*4+2]<<8)|b[o+i*4+3];
    for(let i=16;i<64;i++){const s0=R(w[i-15],7)^R(w[i-15],18)^(w[i-15]>>>3),s1=R(w[i-2],17)^R(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)|0}
    let [a,b2,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const t1=(h+(R(e,6)^R(e,11)^R(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0,t2=((R(a,2)^R(a,13)^R(a,22))+((a&b2)^(a&c)^(b2&c)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b2;b2=a;a=(t1+t2)|0}
    H=[(H[0]+a)|0,(H[1]+b2)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0]}
  return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')}
async function hashSenha(senha,salt){
  if(window.crypto&&crypto.subtle){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);
    const b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},km,256));return Array.from(b).map(x=>x.toString(16).padStart(2,'0')).join('')}
  /* contexto sem crypto.subtle (HTTP fora de localhost): SHA-256 em JS puro, com sal e 5.000 rodadas */
  let h=salt+':'+senha;for(let i=0;i<5000;i++)h=sha256(h+salt);return 'js:'+h}
const novoSalt=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);

/* ---------- dados de exemplo ---------- */
function seedForms(){
  save('formularios',{id:'f1',titulo:'Observação da rotina',descricao:'Perguntas curtas para profissionais externos e famílias. As respostas são lidas apenas pela escola.',publico:'ambos',ativo:true,campos:[{id:'q1',rotulo:'O que o estudante faz com facilidade?',tipo:'longo',opcoes:[]},{id:'q2',rotulo:'Que apoio ajuda a iniciar uma tarefa?',tipo:'longo',opcoes:[]},{id:'q3',rotulo:'Com que frequência pede ajuda?',tipo:'escolha',opcoes:['Raramente','Às vezes','Frequentemente']}],criado_por:'p-aee',criado_em:iso(-10)});
  save('respostas',{id:uid('rs'),formulario_id:'f1',estudante_id:'s1',autor_id:'f-alfa',valores:{q1:'Monta quebra-cabeças e jogos de encaixe.',q2:'Lista de passos com imagens.',q3:'Às vezes'},criado_em:iso(-4),versao:1,versoes:[]})}
async function seed(){
  wipe();const A=(s,o)=>save(s,o);
  [['min_just',30],['alerta_pend',15],['aviso_rev',15],['schema','v5']].forEach(([id,valor])=>A('config',{id,valor}));
  const EM={'p-admin':'master@demo.pei','p-prof':'marta.prof@demo.pei','p-aee':'rosa.aee@demo.pei','p-coord':'carlos.coord@demo.pei','x-psp':'ana.psicopedagoga@demo.pei','x-psi':'bruno.psicologo@demo.pei','x-fono':'clara.fono@demo.pei','x-to':'diego.to@demo.pei','x-med':'elisa.medica@demo.pei','f-alfa':'familia.alfa@demo.pei','f-beta':'familia.beta@demo.pei'};
  const LP=[['p-admin','Administrador','admin'],
   ['p-prof','Profª Marta Lima','escola','professor'],['p-aee','Profª Rosa Andrade','escola','aee'],['p-coord','Coord. Carlos Nunes','escola','coordenador'],
   ['x-psp','Ana Souza','externo',null,'psicopedagogo'],['x-psi','Bruno Reis','externo',null,'psicologo'],['x-fono','Clara Dias','externo',null,'fonoaudiologo'],['x-to','Diego Maia','externo',null,'terapeuta_ocupacional'],['x-med','Dra. Elisa Prado','externo',null,'medico'],['f-alfa','Responsável de E-001','familia'],['f-beta','Responsável de E-002','familia']];
  for(const [id,nome,tipo,funcao,esp] of LP){const salt=novoSalt();A('perfis',{id,nome,tipo,funcao,esp,email:EM[id],filhos:({'f-alfa':['s1'],'f-beta':['s2']})[id]||null,senha_salt:salt,senha_hash:await hashSenha('demo1234',salt),ativo:true,aceite_termos_em:null})}
  const TEL={'p-prof':'91 90000-0001','p-aee':'91 90000-0002','p-coord':'91 90000-0003','x-psp':'91 90000-0004','x-psi':'91 90000-0005','f-alfa':'91 90000-0006'};PEI.S.perfis.forEach(p=>{if(TEL[p.id]){p.telefone=TEL[p.id];save('perfis',p)}});
  [['s1','E-001','Lucas Almeida','2º ano','2A'],['s2','E-002','Marina Costa','4º ano','4B'],['s3','E-003','Pedro Santos','1º ano','1A'],['s4','E-004','Helena Rocha','5º ano','5A'],['s5','E-005','Davi Lima','3º ano','3B']]
   .forEach(([id,codigo,nome,ano_serie,turma])=>A('estudantes',{id,codigo,nome,ano_serie,turma,ativo:true}));
  ['s1','s2','s3','s4'].forEach((e,i)=>A('consentimentos',{id:uid('cs'),estudante_id:e,responsavel_nome:'Responsável '+(i+1),tipo_documento:'Termo de consentimento e autorização de compartilhamento',data_registro:iso(-70).slice(0,10),vigente:true,registrado_por:'p-admin'}));
  const V=(e,p,ini)=>A('vinculos',{id:uid('v'),estudante_id:e,perfil_id:p,inicio:iso(ini||-60).slice(0,10),fim:null,criado_por:'p-admin'});
  ['s1','s2','s3'].forEach(e=>V(e,'p-prof'));['s1','s2','s3','s4'].forEach(e=>V(e,'p-aee'));
  [['s1','x-psp'],['s2','x-psp'],['s2','x-psi'],['s3','x-psi'],['s1','x-fono'],['s4','x-fono'],['s4','x-to'],['s3','x-to'],['s2','x-med']].forEach(([e,p])=>V(e,p));
  const cic=(id,e,st,prox,resumo)=>A('ciclos',{id,estudante_id:e,numero:1,status:st,data_inicio:iso(-60).slice(0,10),data_proxima_revisao:prox==null?null:iso(prox).slice(0,10),resumo_estudo_de_caso:resumo,revisoes:[]});
  cic('c1','s1','ativo',40,'Participa bem de atividades em duplas; inicia com mais dificuldade tarefas de escrita com instruções longas.');
  cic('c2','s2','ativo',12,'Boa habilidade com números; sustenta com dificuldade a atenção em tarefas longas e se desorganiza com mudanças sem aviso.');
  cic('c3','s3','em_revisao',-10,'Gosta de música e movimento; tem pouca oportunidade de expressão oral em grupos grandes.');
  cic('c4','s4','ativo',70,'Criativo nas produções; apresenta cansaço em tarefas longas de cópia e precisa de apoio na organização do material.');
  cic('c5','s5','aguardando_consentimento',null,'');
  const it=(c,tipo,descricao,vis,extra)=>A('itens',Object.assign({id:uid('i'),ciclo_id:c,tipo,descricao,visivel_externo:vis,versao:1,vigente:true,criado_por:'p-aee',criado_em:iso(-55)},extra||{}));
  const oldI=uid('i');
  it('c1','objetivo','Ampliar a autonomia na realização de atividades de escrita em sala',true);
  it('c1','objetivo','Participar de leituras compartilhadas',true);
  it('c1','potencialidade','Boa memória visual e interesse por jogos de montar',true);
  it('c1','potencialidade','Interage bem em duplas',true);
  A('itens',{id:oldI,ciclo_id:'c1',tipo:'barreira',descricao:'Instruções longas dificultam o início da tarefa',visivel_externo:true,versao:1,vigente:false,item_origem_id:oldI,criado_por:'p-aee',criado_em:iso(-55)});
  it('c1','barreira','Instruções orais longas, sem apoio visual, dificultam o início da tarefa',true,{versao:2,item_origem_id:oldI,criado_em:iso(-35)});
  it('c1','barreira','Ambiente com muito ruído durante a produção escrita',false);
  it('c1','apoio','Agenda visual; tempo ampliado em tarefas escritas',true);
  it('c2','objetivo','Consolidar leitura de textos curtos com compreensão',true);
  it('c2','potencialidade','Facilidade com cálculo mental',true);
  it('c2','barreira','Dificuldade em sustentar a atenção em tarefas longas',true);
  it('c2','barreira','Troca de atividade sem aviso prévio gera desorganização',false);
  it('c2','apoio','Pausas programadas; antecipação da rotina',true);
  it('c3','objetivo','Ampliar a comunicação oral nas rodas de conversa',true);
  it('c3','potencialidade','Gosta de música e movimento',true);
  it('c3','barreira','Pouca oportunidade de expressão em grupos grandes',true);
  it('c3','apoio','Pistas visuais e turnos de fala combinados',true);
  it('c4','objetivo','Melhorar a organização do material e a legibilidade da escrita manuscrita',true);
  it('c4','potencialidade','Criatividade em produções de desenho e texto',true);
  it('c4','barreira','Cansaço motor em tarefas longas de cópia',true);
  it('c4','apoio','Engrossador de lápis; reduzir a cópia do quadro',true);
  PEI.S.itens.forEach(i=>{i.visivel_familia=!!i.visivel_externo;save('itens',i)});
  const ct=(id,c,aut,st,env,f,vers)=>A('contribuicoes',Object.assign({id,ciclo_id:c,autor_id:aut,status:st,enviada_em:env==null?null:iso(env),criado_em:iso(env==null?-2:env)},f,{versao:vers?vers.length+1:1,versoes:(vers||[]).map((v,i)=>Object.assign({v:i+1,em:iso(env-3),por:aut},v)).concat([Object.assign({v:vers?vers.length+1:1,em:iso(env==null?-2:env),por:aut},f)])}));
  ct('k1','c1','x-psp','pendente',-20,{observacao:'No atendimento, o estudante inicia melhor as tarefas quando as etapas são mostradas por imagens.',estrategia_sugerida:'Agenda visual com 3 a 4 etapas por atividade.',adaptacao_sala_aula:'Fixar cartões na carteira; o professor aponta a etapa atual no início da aula.',deseja_devolutiva_sobre:'Se diminuem os pedidos de ajuda para começar a tarefa.'},[{observacao:'O estudante inicia melhor tarefas com imagens.',estrategia_sugerida:'Agenda visual.',adaptacao_sala_aula:'Cartões na carteira.',deseja_devolutiva_sobre:''}]);
  ct('k2','c1','x-fono','acatada',-30,{observacao:'A compreensão melhora quando a instrução é dada em frases curtas e com pausa.',estrategia_sugerida:'Segmentar instruções em frases curtas e confirmar a compreensão pedindo que o estudante repita com as próprias palavras.',adaptacao_sala_aula:'Aplicável em toda a rotina; combinar um sinal de "entendi".',deseja_devolutiva_sobre:'Resposta do estudante nas primeiras semanas.'});
  ct('k3','c2','x-psi','em_analise',-8,{observacao:'Relata maior dificuldade de atenção ao final do dia.',estrategia_sugerida:'Dividir tarefas longas em blocos curtos com pausa combinada.',adaptacao_sala_aula:'Blocos de 10 minutos com cronômetro visual e pausa de 2 minutos.',deseja_devolutiva_sobre:'Se há horários do dia em que a estratégia funciona melhor.'});
  ct('k4','c2','x-psp','esclarecimento_solicitado',-12,{observacao:'A organização do caderno interfere na conclusão das tarefas.',estrategia_sugerida:'Uso de checklist de materiais.',adaptacao_sala_aula:'Checklist colado na capa do caderno.',deseja_devolutiva_sobre:'Se o estudante consegue usar de forma autônoma.'});
  A('esclarecimentos',{id:uid('e'),contribuicao_id:'k4',autor_id:'p-aee',mensagem:'O checklist seria preenchido pelo estudante ou pelo professor? Qual o tamanho ideal (número de itens)?',criado_em:iso(-9)});
  ct('k5','c4','x-to','devolvida',-35,{observacao:'Fadiga em tarefas de cópia extensas.',estrategia_sugerida:'Reduzir a cópia do quadro, substituindo por material impresso.',adaptacao_sala_aula:'Impressão do conteúdo; cópia apenas de palavras-chave.',deseja_devolutiva_sobre:'Qualidade e legibilidade da escrita.'});
  ct('k6','c4','x-fono','nao_acatada',-25,{observacao:'A oralidade em apresentações pode ser exercitada.',estrategia_sugerida:'Exigir apresentação oral diária de 5 minutos.',adaptacao_sala_aula:'A cada aula o estudante apresenta um resumo.',deseja_devolutiva_sobre:''});
  ct('k7','c3','x-psi','rascunho',null,{observacao:'Participa mais quando há turnos de fala combinados.',estrategia_sugerida:'',adaptacao_sala_aula:'',deseja_devolutiva_sobre:''});
  ct('k8','c3','x-to','pendente',-3,{observacao:'Em atendimento, atividades com música favorecem a participação.',estrategia_sugerida:'Introduzir cantigas com gestos na roda de conversa.',adaptacao_sala_aula:'Dois minutos de cantiga no início da roda.',deseja_devolutiva_sobre:'Participação do estudante na roda.'});
  const dc=(k,res,j,como,dd,vis)=>{const id=uid('d');A('decisoes',{id,contribuicao_id:k,decidido_por:'p-aee',resultado:res,justificativa:j,como_sera_aplicada:como,decidido_em:iso(dd),devolutiva_visualizada_em:vis?iso(vis):null});return id};
  const d2=dc('k2','acatada','Estratégia viável e já alinhada com a prática da turma, sem custo de recursos.','A professora aplica nas aulas de Língua Portuguesa e Matemática; a coordenação acompanha na reunião pedagógica.',-22);
  const d5=dc('k5','adaptada','Reduzir a cópia é viável, mas o material impresso será fornecido apenas nas disciplinas com texto longo, por limite de impressões.','Impressão em História e Ciências; cópia de palavras-chave nas demais.',-28,-26);
  dc('k6','nao_acatada','A frequência diária compromete o tempo curricular e não se alinha ao objetivo atual do PEI; reavaliar no próximo ciclo.','',-20);
  A('acompanhamentos',{id:uid('ac'),decisao_id:d2,registro:'Aplicada há três semanas; o estudante passou a usar o sinal de "entendi" com frequência.',registrado_por:'p-prof',visivel_externo:true,criado_em:iso(-10)});
  A('acompanhamentos',{id:uid('ac'),decisao_id:d5,registro:'Conclui as atividades no tempo; a legibilidade ainda é irregular no fim da aula.',registrado_por:'p-aee',visivel_externo:true,criado_em:iso(-14)});
  A('relatos',{id:uid('r'),estudante_id:'s1',autor_id:'f-alfa',tema:'Rotina e interesses',texto:'Em casa ele organiza os brinquedos de montar por cor e gosta de seguir uma sequência de passos desenhados.',para:'escola_e_externos',criado_em:iso(-18)});
  A('relatos',{id:uid('r'),estudante_id:'s1',autor_id:'f-alfa',tema:'Autonomia',texto:'Tem pedido ajuda menos para começar o dever de casa quando usamos uma lista com imagens.',para:'escola',criado_em:iso(-6)});
  A('relatos',{id:uid('r'),estudante_id:'s2',autor_id:'f-beta',tema:'Comportamento em casa',texto:'Fica mais calmo à noite quando avisamos com antecedência a mudança de atividade.',para:'escola_e_externos',criado_em:iso(-9)});
  A('avaliacoes',{id:uid('av'),perfil_id:'x-psp',clareza:4,pertinencia:5,facilidade:4,aplicabilidade:4,potencial_comunicacao:4,comentario:'Gostei de ter que descrever a adaptação para a sala de aula; ajuda a pensar na escola.',criado_em:iso(-5)});
  A('avaliacoes',{id:uid('av'),perfil_id:'p-prof',clareza:5,pertinencia:4,facilidade:5,aplicabilidade:4,potencial_comunicacao:4,comentario:'Preciso de mais lembretes de pendência.',criado_em:iso(-4)});
  seedForms();
  [['p-aee','select','estudantes','s1',-6],['x-psp','insert','contribuicoes','k1',-20],['p-aee','insert','decisoes','d',-22]].forEach(([p,a,t,r,d])=>A('auditoria',{id:uid('a'),perfil_id:p,acao:a,tabela:t,registro_id:r,em:iso(d)}));
}

/* ---------- ações (regras de negócio) ---------- */
const act={};
const form=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.target))};
const txt=s=>(s||'').trim();
const LOGIN={n:0,ate:0};
act.entrar=async e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target));
  if(Date.now()<LOGIN.ate)fail('Aguarde '+Math.ceil((LOGIN.ate-Date.now())/1000)+'s para tentar novamente.');
  if(f.aceite!=='on')fail('Marque o aceite do termo para entrar.');
  const p=PEI.S.perfis.find(x=>x.ativo&&x.email===txt(f.email).toLowerCase());
  const ok=p&&(await hashSenha(f.senha||'',p.senha_salt))===p.senha_hash;
  if(!ok){LOGIN.n++;LOGIN.ate=Date.now()+Math.min(30000,1000*Math.pow(2,LOGIN.n-1));fail('E-mail ou senha incorretos.')}
  LOGIN.n=0;LOGIN.ate=0;p.aceite_termos_em=new Date().toISOString();p.aceite_versao=TERMO_VER;save('perfis',p);PEI.me=p;save('config',{id:'sessao',valor:p.id});aud('login','sessao',p.id);PEI.UI.menu=false;go(p.trocar_senha?'/conta':'/painel')
 }catch(x){toast(x.message,'err')}};
act.preencher=em=>{const f=document.querySelector('input[name=email]'),s=document.querySelector('input[name=senha]');if(f)f.value=em;if(s)s.value='demo1234'};
act.menu=()=>{alternarMenu()};
act.ir=p=>{fecharMenu();go(p)};
act.apagarBanco=async()=>{if(!confirm('Isto APAGA todo o banco deste aparelho (PEI, agentes, conexões e chaves). Continuar?'))return;
  const f=prompt('Digite exatamente: quero apagar o banco');if(!f||f.trim().toLowerCase()!=='quero apagar o banco'){alert('Frase incorreta. Nada foi apagado.');return}
  try{if(typeof db!=='undefined'&&db)await dbLimparTudo();else await new Promise(r=>{const q=indexedDB.deleteDatabase('pei_app');q.onsuccess=q.onerror=q.onblocked=()=>r()})}catch(e){}
  try{localStorage.removeItem('pei_app_auto');localStorage.removeItem('pei_app_lockfalhas')}catch(e){}
  location.reload()};
act.sair=()=>{if(PEI.me)aud('logout','sessao',PEI.me.id);PEI.me=null;PEI.UI={edit:null,exp:null,menu:false};save('config',{id:'sessao',valor:''});if(typeof abaAtual!=='undefined'&&abaAtual!=='pei'&&typeof mostrarAba==='function')mostrarAba('pei');else PEI.route()};
function confirmar(m){ /* sem diálogos nativos: confirmação em dois toques */
  if(PEI.pend===m){PEI.pend=null;return true}PEI.pend=m;toast(m+' Toque de novo para confirmar.','err');setTimeout(()=>{if(PEI.pend===m)PEI.pend=null},4000);return false}

act.itemAdd=(e,cid,tipo)=>{const f=form(e);const d=txt(f.descricao);if(!d)fail('Descreva o item.');if(!can('item.descricao','edit'))fail('Apenas a escola edita a base pedagógica.');guarda(eidCiclo(cid));
  const o=save('itens',{id:uid('i'),ciclo_id:cid,tipo,descricao:d,visivel_externo:!!f.vis,visivel_familia:!!f.visf,versao:1,vigente:true,criado_por:PEI.me.id,criado_em:new Date().toISOString()});o.item_origem_id=o.id;save('itens',o);aud('insert','itens',o.id);toast('Item adicionado.');PEI.route()};
act.itemEdit=id=>{PEI.UI.edit=id;PEI.route()};act.itemCancel=()=>{PEI.UI.edit=null;PEI.route()};
act.itemSave=(e,id)=>{const f=form(e),old=PEI.S.itens.find(i=>i.id===id);if(!isE())fail('Apenas a escola edita a base pedagógica.');guarda(eidI(id));const d=txt(f.descricao);if(!d)fail('A descrição não pode ficar vazia.');
  old.vigente=false;save('itens',old);const n=save('itens',{id:uid('i'),ciclo_id:old.ciclo_id,tipo:old.tipo,descricao:d,visivel_externo:!!f.vis,visivel_familia:!!f.visf,versao:old.versao+1,item_origem_id:old.item_origem_id||old.id,vigente:true,criado_por:PEI.me.id,criado_em:new Date().toISOString()}); /* RN10 */
  aud('update','itens',n.id);PEI.UI.edit=null;toast('Nova versão do item salva (a anterior fica no histórico).');PEI.route()};
act.itemVisF=id=>{const o=PEI.S.itens.find(i=>i.id===id);if(!can('item.visivel_familia','edit'))fail('Sem permissão.');guarda(eidI(id));o.visivel_familia=!o.visivel_familia;save('itens',o);aud('update','itens',id);PEI.route()};
act.itemVis=id=>{const o=PEI.S.itens.find(i=>i.id===id);if(!isE())fail('Sem permissão.');guarda(eidI(id));o.visivel_externo=!o.visivel_externo;save('itens',o);aud('update','itens',id);PEI.route()};

act.contribSave=(e,cid,kid)=>{const f=form(e),env=e.submitter&&e.submitter.value==='enviar';
  const c=PEI.S.ciclos.find(x=>x.id===cid),est=E(c.estudante_id);
  if(!isX())fail('Apenas profissionais externos enviam contribuições.');if(!podeVer(est.id))fail('Você não está vinculado a este estudante.');
  if(!consentOk(est.id)||c.status==='aguardando_consentimento')fail('Sem consentimento vigente.');if(c.status==='encerrado')fail('Ciclo encerrado.');
  const campos={observacao:txt(f.observacao),estrategia_sugerida:txt(f.estrategia),adaptacao_sala_aula:txt(f.adaptacao),deseja_devolutiva_sobre:txt(f.deseja),item_relacionado_id:f.item||null};
  if(env&&(!campos.observacao||!campos.estrategia_sugerida||!campos.adaptacao_sala_aula))fail('Para enviar, preencha observação, estratégia e como adaptar à sala de aula.');
  let k=kid?PEI.S.contribuicoes.find(x=>x.id===kid):null;
  if(k){if(k.autor_id!==PEI.me.id)fail('Só o autor edita.');if(!['rascunho','pendente'].includes(k.status))fail('Após a análise a contribuição não pode mais ser editada.')}
  else k={id:uid('k'),ciclo_id:cid,autor_id:PEI.me.id,criado_em:new Date().toISOString(),versoes:[],versao:0};
  Object.assign(k,campos);k.versao++;k.versoes.push(Object.assign({v:k.versao,em:new Date().toISOString(),por:PEI.me.id},campos));
  k.status=env?'pendente':'rascunho';if(env)k.enviada_em=new Date().toISOString();
  save('contribuicoes',k);aud(kid?'update':'insert','contribuicoes',k.id);toast(env?'Contribuição enviada à escola.':'Rascunho salvo.');go('/contrib/'+k.id)};
act.iniciar=kid=>{const k=PEI.S.contribuicoes.find(x=>x.id===kid);if(!isE())fail('Apenas a escola analisa.');guarda(eidK(kid));if(k.status!=='pendente')fail('A contribuição não está pendente.');k.status='em_analise';save('contribuicoes',k);aud('update','contribuicoes',kid);PEI.route()};
act.esclarecer=(e,kid)=>{const f=form(e),k=PEI.S.contribuicoes.find(x=>x.id===kid),m=txt(f.msg);if(!isE())fail('Apenas a escola pede esclarecimento.');guarda(eidK(kid));if(!m)fail('Escreva o que deseja esclarecer.');
  if(!['pendente','em_analise'].includes(k.status))fail('Estado inválido para pedir esclarecimento.');
  save('esclarecimentos',{id:uid('e'),contribuicao_id:kid,autor_id:PEI.me.id,mensagem:m,criado_em:new Date().toISOString()});k.status='esclarecimento_solicitado';save('contribuicoes',k);aud('insert','esclarecimentos',kid);toast('Pedido enviado ao profissional.');PEI.route()};
act.responder=(e,kid)=>{const f=form(e),k=PEI.S.contribuicoes.find(x=>x.id===kid),m=txt(f.msg);if(!isX()||k.autor_id!==PEI.me.id)fail('Só o autor responde.');guarda(eidK(kid));if(k.status!=='esclarecimento_solicitado')fail('Não há esclarecimento pendente.');if(!m)fail('Escreva a resposta.');
  save('esclarecimentos',{id:uid('e'),contribuicao_id:kid,autor_id:PEI.me.id,mensagem:m,criado_em:new Date().toISOString()});k.status='em_analise';save('contribuicoes',k);aud('insert','esclarecimentos',kid);toast('Resposta registrada.');PEI.route()};
act.decidir=(e,kid)=>{const f=form(e),k=PEI.S.contribuicoes.find(x=>x.id===kid);if(!isE())fail('Apenas a escola decide (autonomia pedagógica).');guarda(eidK(kid));
  if(k.status!=='em_analise')fail('Abra a análise antes de decidir.');if(!['acatada','adaptada','nao_acatada'].includes(f.resultado))fail('Escolha acatar, adaptar ou não acatar.');
  const j=txt(f.justificativa),min=cfg('min_just');if(j.length<min)fail(`A justificativa precisa de pelo menos ${min} caracteres. Atual: ${j.length}.`);
  const como=txt(f.como);if(f.resultado!=='nao_acatada'&&!como)fail('Informe como a estratégia será aplicada.');
  save('decisoes',{id:uid('d'),contribuicao_id:kid,decidido_por:PEI.me.id,resultado:f.resultado,justificativa:j,como_sera_aplicada:como,decidido_em:new Date().toISOString(),devolutiva_visualizada_em:null});
  k.status=f.resultado;save('contribuicoes',k);aud('insert','decisoes',kid);toast('Decisão registrada e disponibilizada ao profissional.');PEI.route()};
act.acomp=(e,did)=>{const f=form(e),r=txt(f.registro);if(!isE())fail('Apenas a escola registra o acompanhamento.');guarda(eidD(did));if(!r)fail('Descreva como a estratégia está sendo aplicada.');
  save('acompanhamentos',{id:uid('ac'),decisao_id:did,registro:r,registrado_por:PEI.me.id,visivel_externo:!!f.vis,criado_em:new Date().toISOString()});aud('insert','acompanhamentos',did);toast('Acompanhamento registrado.');PEI.route()};
act.revIniciar=cid=>{const c=PEI.S.ciclos.find(x=>x.id===cid);if(!isE())fail('Apenas a escola.');guarda(c.estudante_id);c.status='em_revisao';save('ciclos',c);aud('update','ciclos',cid);PEI.route()};
act.revConcluir=(e,cid)=>{const f=form(e),c=PEI.S.ciclos.find(x=>x.id===cid);if(!isE())fail('Apenas a escola.');guarda(c.estudante_id);if(!f.data||new Date(f.data)<=new Date())fail('Informe uma data futura para a próxima revisão.');
  c.revisoes=c.revisoes||[];c.revisoes.push({em:new Date().toISOString(),por:PEI.me.id,nota:txt(f.nota)});c.data_proxima_revisao=f.data;c.status='ativo';save('ciclos',c);aud('update','ciclos',cid);toast('Revisão registrada.');PEI.route()};
act.aval=e=>{const f=form(e);if(isA()||isF())fail('Este formulário é dos profissionais participantes.');const o={id:uid('av'),perfil_id:PEI.me.id,comentario:txt(f.comentario),criado_em:new Date().toISOString()};
  for(const [k,n] of DIM){const v=+f[k];if(!(v>=1&&v<=5))fail('Responda todas as dimensões: '+n+'.');o[k]=v}save('avaliacoes',o);toast('Avaliação registrada. Obrigada!');PEI.route()};
/* ---------- administração master: alunos, acessos, vínculos ---------- */
const senhaOk=s=>{if(String(s||'').length<8)fail('A senha precisa de 8 caracteres ou mais.')};
const estPorRef=ref=>{const r=txt(ref);return PEI.S.estudantes.find(x=>x.id===r||x.codigo===r.toUpperCase())};
const emailOk=em=>/^\S+@\S+\.\S+$/.test(em);
const telOk=t=>!t||(/^\+?[\d\s()-]{10,20}$/.test(t)&&t.replace(/\D/g,'').length>=10);
async function criarPerfil(d){
  if(!txt(d.nome))fail('Informe o nome.');
  const em=txt(d.email).toLowerCase();if(!emailOk(em))fail('E-mail inválido.');if(PEI.S.perfis.some(x=>x.email===em))fail('E-mail já cadastrado.');
  if(!telOk(txt(d.telefone)))fail('Telefone inválido: informe DDD e número.');senhaOk(d.senha);if(!['escola','externo','familia'].includes(d.tipo))fail('Escolha o tipo de acesso.');
  if(d.tipo==='familia'&&!(d.filhos||[]).length)fail('Informe o aluno pelo qual o responsável responde.');
  const salt=novoSalt();
  const o={id:uid('u'),nome:txt(d.nome),tipo:d.tipo,funcao:d.tipo==='escola'?(FUN[d.funcao]?d.funcao:'professor'):null,esp:d.tipo==='externo'?(ESP[d.esp]?d.esp:'outro'):null,filhos:d.tipo==='familia'?d.filhos:null,email:em,telefone:txt(d.telefone),senha_salt:salt,senha_hash:await hashSenha(d.senha,salt),ativo:true,trocar_senha:true,aceite_termos_em:null,criado_por:PEI.me.id,criado_em:new Date().toISOString()};
  save('perfis',o);aud('insert','perfis',o.id);return o}
act.novoEst=async e=>{try{const f=form(e);soAdmin();const n=txt(f.nome);if(!n)fail('Informe o nome do aluno.');
  const re=txt(f.resp_email).toLowerCase(),rn=txt(f.resp_nome);let ex=null;
  if(re||rn){if(!re||!rn)fail('Para criar o acesso do responsável, informe nome e e-mail.');if(!emailOk(re))fail('E-mail do responsável inválido.');ex=PEI.S.perfis.find(x=>x.email===re)||null;if(ex&&ex.tipo!=='familia')fail('Este e-mail já pertence a um colaborador.');if(!ex)senhaOk(f.resp_senha)}
  const mx=Math.max(0,...PEI.S.estudantes.map(x=>+String(x.codigo).replace(/\D/g,'')||0)),id=uid('s');
  save('estudantes',{id,codigo:'E-'+String(mx+1).padStart(3,'0'),nome:n,ano_serie:txt(f.ano)||'—',turma:txt(f.turma)||'—',ativo:true,criado_em:new Date().toISOString()});
  save('ciclos',{id:uid('c'),estudante_id:id,numero:1,status:'aguardando_consentimento',data_inicio:null,data_proxima_revisao:null,resumo_estudo_de_caso:'',revisoes:[]});aud('insert','estudantes',id);
  if(re){if(ex){ex.filhos=(ex.filhos||[]).concat(id);save('perfis',ex)}else await criarPerfil({nome:rn,email:re,senha:f.resp_senha,tipo:'familia',filhos:[id]})}
  toast('Aluno cadastrado. Falta registrar o consentimento para ativar o ciclo.');go('/aluno/'+id)}catch(x){toast(x.message,'err')}};
act.editEst=(e,id)=>{const f=form(e);soAdmin();const o=E(id);if(!o)fail('Aluno não encontrado.');if(!txt(f.nome))fail('Informe o nome.');
  o.nome=txt(f.nome);o.ano_serie=txt(f.ano)||'—';o.turma=txt(f.turma)||'—';save('estudantes',o);aud('update','estudantes',id);toast('Cadastro atualizado.');PEI.route()};
act.statusEst=id=>{soAdmin();const o=E(id);if(!o)fail('Aluno não encontrado.');if(o.ativo&&!confirmar('Inativar o aluno? Ninguém mais acessa o PEI dele; o histórico é mantido.'))return;
  o.ativo=!o.ativo;save('estudantes',o);aud('update','estudantes',id);toast(o.ativo?'Aluno reativado.':'Aluno inativado.');PEI.route()};
act.consent=(e,eid)=>{const f=form(e);soAdmin();if(!E(eid))fail('Aluno não encontrado.');if(!txt(f.resp))fail('Informe o nome do responsável.');if(consentOk(eid))fail('Já existe consentimento vigente.');
  save('consentimentos',{id:uid('cs'),estudante_id:eid,responsavel_nome:txt(f.resp),tipo_documento:f.tipo,data_registro:new Date().toISOString().slice(0,10),vigente:true,registrado_por:PEI.me.id});
  const c=cicloDe(eid);if(c.status==='aguardando_consentimento'){c.status='ativo';c.data_inicio=new Date().toISOString().slice(0,10);c.data_proxima_revisao=iso(90).slice(0,10);save('ciclos',c)}aud('insert','consentimentos',eid);toast('Consentimento registrado; ciclo ativo.');PEI.route()};
act.revogar=eid=>{soAdmin();if(!confirmar('Revogar o consentimento? Os profissionais externos perdem o acesso.'))return;PEI.S.consentimentos.filter(c=>c.estudante_id===eid&&c.vigente).forEach(c=>{c.vigente=false;save('consentimentos',c)});
  const c=cicloDe(eid);c.status='aguardando_consentimento';save('ciclos',c);aud('update','consentimentos',eid);toast('Consentimento revogado: externos perdem o acesso.');PEI.route()};
function vincCore(pid,eid){const p=P(pid),s=E(eid);if(!pid)fail('Escolha o profissional.');if(!p||!p.ativo||!['escola','externo'].includes(p.tipo))fail('Profissional inválido ou inativo.');if(!s||!s.ativo)fail('Escolha um aluno ativo.');
  if(!consentOk(eid))fail('Sem consentimento vigente não é possível vincular.');if(PEI.S.vinculos.some(v=>v.perfil_id===pid&&v.estudante_id===eid&&!v.fim))fail('Vínculo já existe.');
  save('vinculos',{id:uid('v'),estudante_id:eid,perfil_id:pid,inicio:new Date().toISOString().slice(0,10),fim:null,criado_por:PEI.me.id});aud('insert','vinculos',eid);toast('Vínculo criado.')}
act.vincular=(e,eid)=>{const f=form(e);soAdmin();vincCore(f.perfil,eid);PEI.route()};
act.vincularUser=(e,pid)=>{const f=form(e);soAdmin();if(!f.est)fail('Escolha o aluno.');vincCore(pid,f.est);PEI.route()};
act.desvincular=id=>{soAdmin();const v=PEI.S.vinculos.find(x=>x.id===id);if(!v)fail('Vínculo não encontrado.');if(!confirmar('Encerrar este vínculo? O profissional perde o acesso ao aluno.'))return;
  v.fim=new Date().toISOString().slice(0,10);save('vinculos',v);aud('update','vinculos',id);toast('Vínculo encerrado.');PEI.route()};
act.novoUser=async e=>{try{const f=form(e);soAdmin();let filhos=null;if(f.tipo==='familia'){const s=estPorRef(f.filhos);if(!s)fail('Informe o aluno (ex.: E-001).');filhos=[s.id]}
  const o=await criarPerfil({nome:f.nome,email:f.email,senha:f.senha,tipo:f.tipo,funcao:f.funcao,esp:f.esp,telefone:f.telefone,filhos});toast('Acesso criado. A pessoa troca a senha no primeiro acesso.');go('/usuario/'+o.id)}catch(x){toast(x.message,'err')}};
act.editUser=(e,id)=>{const f=form(e);soAdmin();const o=P(id);if(!o)fail('Usuário não encontrado.');if(!txt(f.nome))fail('Informe o nome.');const em=txt(f.email).toLowerCase();if(!emailOk(em))fail('E-mail inválido.');if(PEI.S.perfis.some(x=>x.email===em&&x.id!==id))fail('E-mail já cadastrado.');
  if(!telOk(txt(f.telefone)))fail('Telefone inválido: informe DDD e número.');o.nome=txt(f.nome);o.email=em;o.telefone=txt(f.telefone);if(o.tipo==='escola'&&FUN[f.funcao])o.funcao=f.funcao;if(o.tipo==='externo'&&ESP[f.esp])o.esp=f.esp;save('perfis',o);aud('update','perfis',id);toast('Cadastro atualizado.');PEI.route()};
act.statusUser=id=>{soAdmin();const o=P(id);if(!o)fail('Usuário não encontrado.');if(o.tipo==='admin')fail('A conta master não pode ser desativada.');
  if(o.ativo&&!confirmar('Desativar este acesso? A pessoa não consegue mais entrar; o histórico é mantido.'))return;o.ativo=!o.ativo;save('perfis',o);aud('update','perfis',id);toast(o.ativo?'Acesso reativado.':'Acesso desativado.');PEI.route()};
act.senhaUser=async(e,id)=>{try{const f=form(e);soAdmin();const o=P(id);if(!o)fail('Usuário não encontrado.');senhaOk(f.senha);o.senha_salt=novoSalt();o.senha_hash=await hashSenha(f.senha,o.senha_salt);o.trocar_senha=true;save('perfis',o);aud('update','perfis',id);toast('Senha temporária definida. A pessoa troca ao entrar.');PEI.route()}catch(x){toast(x.message,'err')}};
act.gerarSenha=el=>{const c='abcdefghjkmnpqrstuvwxyz23456789',a=new Uint32Array(10);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);else a.forEach((_,i)=>a[i]=Math.random()*4e9);const i=el.closest('form').querySelector('input[name=senha],input[name=resp_senha]');if(i)i.value=Array.from(a,x=>c[x%c.length]).join('')};
act.tipoNovo=el=>{el.form.querySelectorAll('[data-t]').forEach(x=>{x.style.display=x.dataset.t===el.value?'':'none'})};
act.filtrar=el=>{const q=el.value.toLowerCase();document.querySelectorAll('.pei main [data-q]').forEach(x=>{x.style.display=x.dataset.q.includes(q)?'':'none'})};
function linkFilho(pid,eid){const p=P(pid),s=E(eid);if(!p||p.tipo!=='familia')fail('Escolha a conta de família.');if(!s)fail('Escolha o aluno.');if((p.filhos||[]).includes(eid))fail('Já vinculado.');
  p.filhos=(p.filhos||[]).concat(eid);save('perfis',p);aud('update','perfis',pid);toast('Responsável vinculado ao aluno.')}
act.addResp=(e,eid)=>{const f=form(e);soAdmin();linkFilho(f.perfil,eid);PEI.route()};
act.addFilho=(e,pid)=>{const f=form(e);soAdmin();linkFilho(pid,f.est);PEI.route()};
act.rmFilho=(pid,eid)=>{soAdmin();const p=P(pid);if(!p||p.tipo!=='familia')fail('Conta inválida.');if(!confirmar('Remover este responsável do aluno? Ele perde o acesso aos dados dele.'))return;
  p.filhos=(p.filhos||[]).filter(x=>x!==eid);save('perfis',p);aud('update','perfis',pid);toast('Responsável removido do aluno.');PEI.route()};
act.novoResp=async(e,eid)=>{try{const f=form(e);soAdmin();if(!E(eid))fail('Aluno não encontrado.');await criarPerfil({nome:f.nome,email:f.email,senha:f.senha,tipo:'familia',filhos:[eid]});toast('Acesso do responsável criado.');PEI.route()}catch(x){toast(x.message,'err')}};
act.trocarSenha=async e=>{try{const f=form(e);if(!PEI.me)fail('Entre novamente.');if((await hashSenha(f.atual||'',PEI.me.senha_salt))!==PEI.me.senha_hash)fail('A senha atual não confere.');
  senhaOk(f.nova);if(f.nova!==f.conf)fail('A confirmação não confere com a nova senha.');if(f.nova===f.atual)fail('A nova senha precisa ser diferente da atual.');
  PEI.me.senha_salt=novoSalt();PEI.me.senha_hash=await hashSenha(f.nova,PEI.me.senha_salt);PEI.me.trocar_senha=false;save('perfis',PEI.me);aud('update','perfis',PEI.me.id);toast('Senha alterada.');PEI.route()}catch(x){toast(x.message,'err')}};
function baixar(nome,obj){PEI.UI.exp={nome,text:JSON.stringify(obj,null,2)};PEI.route();window.scrollTo(0,0)}
act.copiar=()=>{const t=document.getElementById('exptxt');t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}try{navigator.clipboard.writeText(t.value);ok=true}catch(e){}toast(ok?'Copiado. Cole em um arquivo '+PEI.UI.exp.nome:'Selecione o texto e copie manualmente.')};
act.fecharExp=()=>{PEI.UI.exp=null;PEI.route()};
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return p(d.getDate())+p(d.getMonth()+1)+String(d.getFullYear()).slice(2)+p(d.getHours())+p(d.getMinutes())};
act.exportar=()=>{if(!isA())fail('Apenas a administração.');
  const pseudo={};PEI.S.perfis.forEach((p,i)=>pseudo[p.id]='P-'+String(i+1).padStart(2,'0'));
  const out=PEI.S.contribuicoes.filter(k=>k.status!=='rascunho').map(k=>{const e=estDaContrib(k),d=decDe(k.id);return {estudante:e.codigo,profissional:pseudo[k.autor_id],categoria:ESP[P(k.autor_id).esp],status:k.status,versoes:k.versao,enviada_em:k.enviada_em,observacao:k.observacao,estrategia:k.estrategia_sugerida,adaptacao:k.adaptacao_sala_aula,deseja_devolutiva:k.deseja_devolutiva_sobre,decisao:d?{resultado:d.resultado,justificativa:d.justificativa,aplicacao:d.como_sera_aplicada,dias_ate_decisao:Math.round((new Date(d.decidido_em)-new Date(k.enviada_em))/864e5)}:null,esclarecimentos:PEI.S.esclarecimentos.filter(x=>x.contribuicao_id===k.id).map(x=>({de:pseudo[x.autor_id],texto:x.mensagem}))}});
  baixar('pei_exportacao_anonimizada_'+stamp()+'.json',{aviso:'Nomes removidos; textos livres devem ser revisados manualmente antes de uso na análise temática.',gerado_em:new Date().toISOString(),contribuicoes:out,avaliacoes:PEI.S.avaliacoes.map(a=>({perfil:pseudo[a.perfil_id],clareza:a.clareza,pertinencia:a.pertinencia,facilidade:a.facilidade,aplicabilidade:a.aplicabilidade,potencial_comunicacao:a.potencial_comunicacao,comentario:a.comentario}))});aud('select','exportacao','anonimizada')};
act.resumo=(e,cid)=>{const f=form(e),c=PEI.S.ciclos.find(x=>x.id===cid);if(!can('ciclo.resumo_estudo_de_caso','edit'))fail('Sem permissão.');guarda(c.estudante_id);c.resumo_estudo_de_caso=txt(f.resumo);save('ciclos',c);aud('update','ciclos',cid);toast('Resumo salvo.');PEI.route()};
act.baseHub=e=>{const f=form(e),est=E(f.estudante);if(!est||!podeVer(est.id))fail('Escolha um estudante.');const c=cicloDe(est.id);if(!consentOk(est.id)||c.status==='aguardando_consentimento')fail('Sem consentimento vigente.');act.itemAdd(e,c.id,f.tipo)};
act.acompHub=e=>{const f=form(e);if(!f.decisao)fail('Escolha a decisão.');act.acomp(e,f.decisao)};
act.esclHub=e=>{const f=form(e);if(!f.contrib)fail('Escolha a contribuição.');act.esclarecer(e,f.contrib)};
const meuFilho=eid=>{if(!isF()||!(PEI.me.filhos||[]).includes(eid))fail('Você só gerencia o estudante pelo qual é responsável.')};
act.famAutorizar=(e,eid)=>{const f=form(e);meuFilho(eid);if(f.ok!=='on')fail('Marque a autorização para continuar.');if(consentOk(eid))fail('Já existe autorização vigente.');
  save('consentimentos',{id:uid('cs'),estudante_id:eid,responsavel_nome:PEI.me.nome,tipo_documento:'Autorização digital do responsável',data_registro:new Date().toISOString().slice(0,10),vigente:true,registrado_por:PEI.me.id});
  const c=cicloDe(eid);if(c.status==='aguardando_consentimento'){c.status='ativo';c.data_inicio=new Date().toISOString().slice(0,10);c.data_proxima_revisao=iso(90).slice(0,10);save('ciclos',c)}aud('insert','consentimentos',eid);toast('Autorização registrada.');PEI.route()};
act.famRevogar=eid=>{meuFilho(eid);if(!confirmar('Revogar a autorização? Os profissionais externos perdem o acesso.'))return;PEI.S.consentimentos.filter(c=>c.estudante_id===eid&&c.vigente).forEach(c=>{c.vigente=false;save('consentimentos',c)});const c=cicloDe(eid);c.status='aguardando_consentimento';save('ciclos',c);aud('update','consentimentos',eid);toast('Autorização revogada.');PEI.route()};
act.famAcesso=vid=>{const v=PEI.S.vinculos.find(x=>x.id===vid);if(!v)fail('Vínculo não encontrado.');meuFilho(v.estudante_id);if(P(v.perfil_id).tipo!=='externo')fail('Só o acesso de profissionais externos é controlado pela família.');v.pausado=!v.pausado;save('vinculos',v);aud('update','vinculos',vid);toast(v.pausado?'Acesso suspenso.':'Acesso liberado.');PEI.route()};
act.relato=e=>{const f=form(e);if(!isF())fail('Formulário exclusivo da família.');meuFilho(f.estudante);const t=txt(f.texto);if(t.length<10)fail('Escreva ao menos 10 caracteres.');if(!['escola','escola_e_externos'].includes(f.para))fail('Escolha com quem compartilhar.');
  save('relatos',{id:uid('r'),estudante_id:f.estudante,autor_id:PEI.me.id,tema:f.tema,texto:t,para:f.para,criado_em:new Date().toISOString()});aud('insert','relatos',f.estudante);toast('Relato registrado.');PEI.route()};
act.chk=el=>{const w=el.parentNode.querySelector('.cl');if(w)w.style.display=CLIN.test(el.value)?'block':'none'};
act.cnt=(el,min)=>{const s=el.parentNode.querySelector('.cc');if(s){const n=el.value.trim().length;s.textContent=n+' / '+min+' caracteres mínimos';s.className='mut '+(n<min?'err-t':'')}};
act.busca=el=>{const q=el.value.trim().toLowerCase(),box=document.getElementById('sres');if(!box)return;if(q.length<2){box.style.display='none';box.innerHTML='';return}
  const R=[],has=(...a)=>a.join(' ').toLowerCase().includes(q);
  if(isA()){PEI.S.estudantes.filter(e=>has(e.codigo,e.nome,e.turma,e.ano_serie)).forEach(e=>R.push(['#/aluno/'+e.id,e.codigo+' · '+e.nome,'Aluno · '+e.ano_serie+' · turma '+e.turma]));
    PEI.S.perfis.filter(p=>has(p.nome,p.email,prole(p))).forEach(p=>R.push(['#/usuario/'+p.id,p.nome,prole(p)+' · '+p.email]))}
  else{alunos().filter(e=>has(e.codigo,rotulo(e),e.turma)).forEach(e=>R.push(['#/estudante/'+e.id,rotulo(e),'Estudante']));
    contribs().filter(k=>!isF()||decDe(k.id)).filter(k=>has(k.observacao,k.estrategia_sugerida,k.adaptacao_sala_aula,isF()?'':pnome(k.autor_id))).forEach(k=>R.push(['#/contrib/'+k.id,rotulo(estDaContrib(k)),'Contribuição · '+stLabel(k)+' · '+(k.estrategia_sugerida||k.observacao||'').slice(0,60)]))}
  const rs=R.slice(0,12);box.innerHTML=rs.length?rs.map(([h,t,x])=>`<a href="${h}"><b>${esc(t)}</b><small>${esc(x)}</small></a>`).join(''):'<div class="mut" style="padding:8px 10px">Nada encontrado.</div>';box.style.display='block'};
act.peiSalvar=(e,eid)=>{const f=form(e);if(!can('pei.documento','edit'))fail('Apenas a escola elabora o PEI.');guarda(eid);const sec={};PEI.PEI_CAMPOS.forEach(([k])=>sec[k]=txt(f[k]));if(!Object.values(sec).some(Boolean))fail('Preencha ao menos uma seção.');
  let p=PEI.S.peis.find(x=>x.estudante_id===eid);if(!p)p={id:uid('pei'),estudante_id:eid,ciclo_id:cicloDe(eid).id,versao:0,versoes:[]};
  p.versao++;p.secoes=sec;p.status=f.status==='finalizado'?'finalizado':'rascunho';p.atualizado_em=new Date().toISOString();p.atualizado_por=PEI.me.id;p.versoes.push({v:p.versao,em:p.atualizado_em,por:PEI.me.id,status:p.status,secoes:sec});
  save('peis',p);aud(p.versao>1?'update':'insert','peis',p.id);toast('PEI salvo (v'+p.versao+').');PEI.route()};
act.peiTexto=eid=>{if(!can('pei.documento','ver'))fail('Apenas a escola.');guarda(eid);const e=E(eid),c=cicloDe(eid),p=PEI.S.peis.find(x=>x.estudante_id===eid)||{secoes:{}},L=[];
  const H=t=>L.push('',t.toUpperCase()),bl=a=>a.length?a.forEach(x=>L.push('- '+x)):L.push('(nada registrado)');
  L.push('PLANO EDUCACIONAL INDIVIDUALIZADO (PEI)','Aluno: '+e.codigo+' · '+e.nome,'Ano/série: '+e.ano_serie+' · turma '+e.turma,'Ciclo '+c.numero+' · próxima revisão: '+fd(c.data_proxima_revisao)+' · situação: '+(p.status||'rascunho'));
  if(c.resumo_estudo_de_caso){H('Resumo do estudo de caso');L.push(c.resumo_estudo_de_caso)}
  Object.keys(TIPO_ITEM).forEach(t=>{H(TIPO_ITEM[t]);bl(PEI.S.itens.filter(i=>i.ciclo_id===c.id&&i.vigente&&i.tipo===t).map(i=>i.descricao))});
  H('Estratégias acatadas ou adaptadas');bl(PEI.estrategiasPei(c));
  PEI.PEI_CAMPOS.forEach(([k,n])=>{if(p.secoes[k]){H(n);L.push(p.secoes[k])}});
  const rs=PEI.S.respostas.filter(r=>r.estudante_id===eid);if(rs.length){H('Respostas dos formulários');rs.forEach(r=>{const x=PEI.S.formularios.find(y=>y.id===r.formulario_id);if(x){L.push('',x.titulo+' ('+fd(r.criado_em)+')');x.campos.forEach(q=>L.push('  '+q.rotulo+': '+PEI.valTxt(q,r.valores[q.id])))}})}
  aud('select','peis',eid);PEI.UI.exp={nome:'pei_'+e.codigo.replace('-','').toLowerCase()+'_v'+stamp()+'.txt',text:L.join('\n')};PEI.route();window.scrollTo(0,0)};
Object.keys(act).forEach(k=>{const f=act[k];act[k]=(...a)=>{try{PEI.WR=new Set();const r=f(...a);return r}catch(x){const ev=a[0];if(ev&&ev.preventDefault)ev.preventDefault();toast(x.message,'err')}}});

/* ---------- chat de suporte: manual do sistema e proteção dos dados de alunos ---------- */
/* O chat de suporte recebe SÓ este manual e contagens. Nome de aluno e CPF digitados são barrados antes de sair do aparelho. */
const MANUAL=[
'SISTEMA: PEI Colaborativo. Reúne escola, profissionais externos (psicólogos, terapeutas, médicos etc.), famílias e a administração em torno do Plano Educacional Individualizado (PEI) de cada aluno.',
'ACESSO: abra o endereço do sistema e entre com e-mail e senha do seu perfil, marcando o aceite do termo. Não há auto-cadastro: a administração ou a escola cria os acessos, e a senha provisória é trocada no primeiro uso. Os dados ficam cifrados neste aparelho. Após 5 minutos parado o sistema volta à tela de entrada.',
'PERFIS: Administração (cadastros, acessos, contatos, prazos de revisão, relatório agregado, auditoria; não lê respostas de formulários). Escola (cadastra alunos, profissionais e equipe, cria e envia formulários, lê as respostas, analisa as contribuições, decide, devolve à família e elabora o PEI). Profissional externo (vê só os alunos vinculados e com consentimento; responde formulários e envia contribuições). Família (vê a ficha do próprio filho, responde formulários e recebe as devolutivas da escola).',
'MENU: o botão ☰ no rodapé abre o menu lateral. Painel, Contatos, Formulários, Contribuições, Revisões, Cadastros, Dados da escola, Suporte e Minha conta. O rodapé tem Config e Fontes (só escola e administração), Chat (suporte) e o menu.',
'CADASTRAR ALUNO: Menu > Cadastros > Alunos > novo aluno. Informe nome, ano/série e turma; registre o consentimento da família e vincule os profissionais externos e a família. Profissionais externos só enxergam o aluno depois do vínculo e do consentimento.',
'CADASTRAR PROFISSIONAL OU EQUIPE: Menu > Cadastros > Profissionais externos ou Equipe escolar > novo acesso. Informe nome, função, e-mail e telefone com DDD (usado no WhatsApp). O sistema gera uma senha provisória que a pessoa troca no primeiro acesso.',
'FORMULÁRIOS (escola): Menu > Formulários > Criar formulário. Tipos de pergunta: resposta curta, parágrafo, múltipla escolha, caixas de seleção, lista suspensa, escala de 1 a 5 e data. Depois, em Meus formulários, use Encaminhar: o sistema gera um link para enviar por WhatsApp ou e-mail. Quem recebe responde numa página própria, sem login. Ao enviar, a pessoa recebe um link de devolução para mandar de volta à escola; a escola abre esse link em Importar respostas. Em Respostas há o resumo, as respostas individuais e a exportação em CSV.',
'IMPORTANTE SOBRE LINKS: não existe servidor. Os dados do formulário viajam dentro do link. Quem responde precisa enviar o link de devolução à escola; se fechar a página antes de enviar, perde as respostas.',
'CONTRIBUIÇÕES E DECISÕES: profissionais e famílias enviam contribuições (Nova contribuição). A escola analisa, pode pedir esclarecimento e decide (acatada, adaptada ou não acatada) com devolutiva escrita. Há prazos de revisão do PEI no menu Revisões.',
'ELABORAR O PEI: Menu > Cadastros > Elaborar PEI. Só a escola elabora. Registre apenas o que ajuda a decisão pedagógica; não inclua diagnóstico, laudo ou medicação sem necessidade.',
'FERRAMENTAS (escola e administração): 01 Avisos; 02 Configurações (backup completo, backup cifrado, conexões de IA e chaves, senha do painel, Supabase); 03 Agente de IA (conexões de IA, Fontes e Skills, Gerar agentes padrão).',
'BACKUP: Configurações > Backup. O backup comum não leva os dados dos alunos; use o Backup cifrado do PEI (arquivo .cbk protegido por uma senha de backup com no mínimo 8 caracteres). Guarde a senha: sem ela o arquivo não abre.',
'CONTAS DE TESTE: servem para experimentar (senha demo1234). Troque as senhas e remova os dados de exemplo antes de usar com dados reais.',
'PRIVACIDADE NO CHAT: este chat só explica o uso do sistema. Não aceita nem deve receber nomes de alunos, laudos, diagnósticos, CPF, fotos de alunos ou documentos. Se a pessoa começar a escrever dados de um aluno, peça para trocar por um apelido genérico.',
'LIMITES: o sistema funciona neste aparelho; as permissões por perfil são aplicadas no próprio aparelho. Um servidor (Supabase) ainda não está ligado, então os dados não sincronizam sozinhos entre aparelhos.'
].join('\n\n');
const semAcento=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function achaDadoAluno(t){const x=semAcento(t);
  if(/(^|\D)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(\D|$)/.test(x))return 'O texto parece conter um CPF. Retire antes de enviar: o chat de suporte não deve receber dados pessoais.';
  const ws=new Set(x.split(/[^a-z0-9]+/).filter(Boolean)),tokens=new Set();
  (PEI.S.estudantes||[]).forEach(e=>semAcento(e.nome).split(/[^a-z0-9]+/).forEach(p=>{if(p.length>=4)tokens.add(p)}));
  for(const w of ws)if(tokens.has(w))return 'O texto parece citar o nome de um aluno ("'+w+'"). Troque por um apelido genérico (ex.: "um aluno do 5º ano") e envie de novo.';
  return ''}
/* resumo sem nomes: só contagens (usado quando o chat inclui o resumo do sistema) */
function resumoSistema(){const n=k=>(PEI.S[k]||[]).length;
  return 'Alunos cadastrados: '+n('estudantes')+'. Equipe escolar: '+PEI.S.perfis.filter(p=>p.tipo==='escola'&&p.ativo).length+'. Profissionais externos: '+PEI.S.perfis.filter(p=>p.tipo==='externo'&&p.ativo).length+'. Famílias: '+PEI.S.perfis.filter(p=>p.tipo==='familia'&&p.ativo).length+'. Formulários: '+n('formularios')+'. Contribuições: '+n('contribuicoes')+'.'}
/* backup: recebe os registros cifrados do arquivo (ids 100+) e acrescenta o que falta neste aparelho; o que já existe aqui é mantido */
async function mesclarBackup(regs){let n=0;
  for(const r of (regs||[])){const i=r.id-PEI_ID0;if(i<0||i>=STORES.length||!Array.isArray(r.dados))continue;const s=STORES[i];
    if(s==='config')continue;
    const ids=new Set(PEI.S[s].map(x=>x.id));
    r.dados.forEach(o=>{if(o&&o.id&&!ids.has(o.id)){PEI.S[s].push(o);n++}});persistir(s)}
  await flush();return n}
function registrosPei(){return STORES.map((s,i)=>({id:PEI_ID0+i,dados:PEI.S[s]}))}
function podeApagarTudo(){return !!PEI.me&&isA()}

/* exporta para os outros módulos */
Object.assign(PEI,{STORES,go,PEI_ID0,dirty,flushT,flushP,persistir,flush,loadAll,save,wipe,go,uid,iso,dias,fd,esc,$,ST,STC,CICLO,ESP,FUN,TIPO_ITEM,DIM,cfg,P,E,pnome,prole,isA,isE,isX,isF,badge,toast,fail,CLIN,SV,ICON_RAW,ICN,ico,iniciais,AVC,avx,av,avFoto,ph,NEGA,PERM,can,vinc,consentOk,cicloDe,alunos,podeVer,rotulo,estDoCiclo,estDaContrib,contribs,itemOk,itensDo,relatosDe,decDe,eidCiclo,eidK,eidD,eidI,guarda,soAdmin,noPed,aud,stLabel,TERMO_VER,sha256,hashSenha,novoSalt,seedForms,seed,act,form,txt,LOGIN,confirmar,senhaOk,estPorRef,emailOk,telOk,criarPerfil,vincCore,linkFilho,baixar,stamp,meuFilho,MANUAL,semAcento,achaDadoAluno,resumoSistema,mesclarBackup,registrosPei,podeApagarTudo});
window.act=act; /* os botões e formulários da tela chamam act.* direto no HTML */
})();
