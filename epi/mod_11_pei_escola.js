/* mod_11_pei_escola.js · v1912261321 · PEI Colaborativo
   Dados da escola (reaproveitados em formulários, contatos e suporte), tela de Suporte e guia de uso do assistente.
   Módulo plug & play: troca funções e dados com os outros módulos do PEI por window.PEI. Se este arquivo faltar, só as telas dele deixam de abrir. */
(function () {
'use strict';
/* ---------- dados da escola: preenchidos uma vez e reaproveitados (formulários, contatos, tela de entrada, suporte e assistente) ---------- */
const BLOCOS=[['contato','📞','Contato','Telefone, WhatsApp, e-mail e quem atende'],['local','📍','Endereço e horário','Endereço, CEP, cidade e horário de atendimento'],['sobre','🏫','Sobre a escola','Texto de apresentação'],['redes','🌐','Site e redes','Site e Instagram'],['avisos','📌','Orientações e perguntas frequentes','Texto livre: calendário, regras, avisos fixos']];
const PUBL=[['escola','Equipe escolar'],['externo','Profissionais externos'],['familia','Famílias']];
const escolaV=()=>{const c=PEI.S.config.find(x=>x.id==='escola');return (c&&c.valor)||{}};
const escolaNome=()=>escolaV().nome||'';
const escolaContato=()=>{const v=escolaV();return {em:v.email||'',wa:String(v.wa||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'')}};
const escolaLib=(b,t)=>{t=t||(PEI.me&&PEI.me.tipo);if(t==='admin')return true;const l=(escolaV().lib||{})[b];return !!(l&&l.includes(t))};
function escolaLinhas(b,v){v=v||escolaV();const L=[],add=(r,x)=>{if(x)L.push([r,x])};
  if(b==='contato'){add('Telefone',v.tel);add('WhatsApp',v.wa);add('E-mail',v.email);add('Atendimento com',v.resp)}
  if(b==='local'){add('Endereço',[v.end,v.cep?'CEP '+v.cep:'',[v.cidade,v.uf].filter(Boolean).join('/')].filter(Boolean).join(' · '));add('Horário',v.horario)}
  if(b==='sobre')add('Sobre',v.sobre);
  if(b==='redes'){add('Site',v.site);add('Instagram',v.insta?'@'+v.insta:'')}
  if(b==='avisos')add('Orientações',v.avisos);
  return L}
/* texto para o assistente: só o que a administração liberou para o perfil de quem pergunta */
function escolaInfoTexto(t){const v=escolaV(),L=[];if(v.nome)L.push('ESCOLA: '+v.nome+(v.lema?' — '+v.lema:''));
  BLOCOS.forEach(([b,,n])=>{if(!escolaLib(b,t))return;const l=escolaLinhas(b,v);if(l.length)L.push(n.toUpperCase()+': '+l.map(([r,x])=>r+': '+x).join(' | '))});return L.join('\n')}

/* ---------- guia de uso (fonte única: tela de Suporte e manual do assistente) ---------- */
const GUIA=[
['Como entrar',['*'],'Abra o endereço do sistema e entre com seu e-mail e senha, marcando o aceite do termo de uso. Não existe auto-cadastro: a administração cria o seu acesso. Se a senha foi definida por ela, o sistema pede que você a troque em Minha conta. Para sair, use o botão ☰ e depois Sair. O sistema volta sozinho à tela de entrada depois de 5 minutos sem uso.'],
['Menu e barra do rodapé',['*'],'O botão ☰, no canto do rodapé, abre o menu com as telas do seu perfil. O botão Chat abre o assistente de suporte. Config e Fontes aparecem apenas para a administração e a escola.'],
['Painel e Contatos',['*'],'O Painel mostra pendências e alertas do seu perfil. Em Contatos ficam as pessoas que o seu perfil pode procurar e, se a administração liberar, o cartão com os dados de contato da escola.'],
['Cadastros',['admin','escola'],'Em Menu > Cadastros ficam Alunos, Profissionais externos e Equipe escolar. A administração cadastra alunos e acessos, registra o consentimento da família e vincula cada profissional externo aos alunos. Profissional externo só enxerga o aluno depois do vínculo e do consentimento. A escola consulta esses cadastros.'],
['Dados da escola',['admin','escola'],'Em Menu > Dados da escola preencha uma vez o nome, os contatos, o endereço, o horário e os textos. Esses dados são reaproveitados: e-mail e WhatsApp já vêm preenchidos nos novos formulários, o nome aparece na tela de entrada, o cartão da escola aparece em Contatos e o assistente de suporte responde com eles. Somente a administração libera quais blocos cada perfil pode ver.'],
['Mesa redonda',['escola','externo','familia'],'A Mesa é a sala de cada aluno: um mural de posts e mensagens rápidas entre a escola, os profissionais e a família. A coordenação da escola (Master) decide tudo: quem participa, quem lê cada post, se os comentários são livres, com aprovação ou fechados, e pode ocultar comentários ou excluir posts. Você só vê as mesas liberadas para o seu perfil. Posts podem ser Observação, Sugestão (a escola decide: acatar, adaptar ou não acatar, com justificativa), Objetivo, Potencialidade, Barreira, Apoio ou Acompanhamento. Um Direct é um post só para as pessoas escolhidas. Não escreva diagnóstico, laudo ou medicação.'],
['Formulários',['admin','escola'],'Em Menu > Formulários > Criar formulário monte as perguntas (resposta curta, parágrafo, escolha, caixas, lista, escala de 1 a 5, data, foto e áudio). Em Meus formulários use Encaminhar: o sistema gera um link para enviar por WhatsApp ou e-mail. Quem recebe responde numa página própria, sem login, e devolve um link de resposta à escola. A escola abre esse link em Importar respostas. A administração cria formulários mas não lê as respostas.'],
['Responder um formulário',['externo','familia'],'Você recebe um link por WhatsApp ou e-mail. Abra, responda (pode haver foto e áudio) e envie. No fim aparece um link de devolução: mande-o à escola. Não feche a página antes de enviar, ou as respostas se perdem.'],
['Nova contribuição',['externo'],'Em Menu > Nova contribuição escolha o aluno vinculado e descreva a observação, a estratégia sugerida e a adaptação em sala. A escola analisa e responde com uma decisão e uma devolutiva. Você acompanha tudo em Minhas contribuições.'],
['Analisar e decidir',['escola'],'Em Analisar e decidir a escola lê as contribuições, pode pedir esclarecimento e decide (acatada, adaptada ou não acatada) com justificativa e como será aplicada. A decisão volta para o profissional e, quando liberada, para a família.'],
['Elaborar o PEI e revisões',['escola'],'Em Menu > Elaborar PEI a escola registra o plano de cada aluno. Registre apenas o que ajuda a decisão pedagógica; não inclua diagnóstico, laudo ou medicação. Os prazos de revisão aparecem em Revisão do PEI e no Painel.'],
['Ficha do meu filho(a)',['familia'],'Em Ficha do meu filho(a) você vê o que a escola compartilha, registra relatos e acompanha as devolutivas. Você pode indicar quais profissionais externos têm acesso e revogar o consentimento quando quiser.'],
['Prazos, relatório e auditoria',['admin'],'A administração acompanha os prazos de revisão, o relatório agregado (sem conteúdo pedagógico) e a Auditoria, com o registro de quem acessou o quê.'],
['Backup e segurança',['admin','escola'],'No botão Config (rodapé), na parte Sistema, há o backup completo (não leva dados de alunos) e o Backup cifrado do PEI (arquivo .cbk protegido por uma senha de backup com no mínimo 8 caracteres; guarde essa senha). Os dados ficam cifrados neste aparelho. As chaves de IA também ficam só neste aparelho.'],
['Chat de suporte e privacidade',['*'],'O chat explica como usar o sistema e repassa as informações da escola que foram liberadas para o seu perfil. Não digite nomes de alunos, laudos, diagnósticos, CPF nem anexe fotos de alunos: o texto é enviado ao provedor de IA configurado.'],
['Limites desta versão',['*'],'Os dados ficam só neste aparelho e neste navegador e não sincronizam entre aparelhos. As permissões por perfil valem neste aparelho. Esta é uma versão de demonstração: use apenas dados fictícios.']];
const guiaPara=t=>GUIA.filter(g=>g[1].includes('*')||g[1].includes(t));
function manualAtual(){const t=PEI.me?PEI.me.tipo:'familia';
  const g=guiaPara(t).map(x=>x[0].toUpperCase()+': '+x[2]).join('\n\n'),e=escolaInfoTexto(t);
  return 'SISTEMA: PEI Colaborativo. Reúne escola, profissionais externos, famílias e administração em torno do Plano Educacional Individualizado (PEI). A pessoa que pergunta tem o perfil: '+t+'.\n\n'+g+
   (e?'\n\n=== INFORMAÇÕES DA ESCOLA LIBERADAS PARA ESTE PERFIL ===\n'+e+'\nSobre a escola, responda SOMENTE com estas informações. Se não constar, diga que a escola não liberou essa informação aqui e sugira falar diretamente com a escola.':'\n\nINFORMAÇÕES DA ESCOLA: ainda não há dados liberados para este perfil. Se perguntarem sobre a escola, diga isso e sugira falar diretamente com a escola.')}

/* ---------- peças de tela ---------- */
const linkLinha=(r,x)=>{const s=PEI.esc(x),d=String(x).replace(/\D/g,'');
  if(r==='Telefone'&&d.length>=8)return `<a href="tel:${d}">${s}</a>`;
  if(r==='WhatsApp'&&d.length>=10)return `<a href="https://wa.me/${d.length<=11?'55'+d:d}" target="_blank" rel="noopener noreferrer">${s}</a>`;
  if(r==='E-mail'&&PEI.emailOk(String(x)))return `<a href="mailto:${s}">${s}</a>`;
  if(r==='Site'&&/^https?:\/\/\S+$/i.test(String(x)))return `<a href="${s}" target="_blank" rel="noopener noreferrer">${s}</a>`;
  if(r==='Instagram')return `<a href="https://instagram.com/${PEI.esc(String(x).replace(/^@/,''))}" target="_blank" rel="noopener noreferrer">${s}</a>`;
  return s};
const logoEscola=(v,g)=>v.logo&&window.MIDIA&&window.MIDIA.valida('foto',v.logo,60000)?`<img class="av ${g?'lg':''}" src="${PEI.esc(v.logo)}" alt="" style="object-fit:cover">`:PEI.avx((v.nome||'E').slice(0,1).toUpperCase(),v.nome||'Escola',g?'lg':'');
function cartaoEscola(){const v=escolaV(),bs=BLOCOS.filter(([b])=>['contato','local'].includes(b)&&escolaLib(b)),L=[];
  bs.forEach(([b])=>escolaLinhas(b,v).forEach(l=>L.push(l)));if(!L.length&&!v.nome)return '';
  return `<div class="card"><div class="li">${logoEscola(v)}<div class="grow"><b>${PEI.esc(v.nome||'Escola')}</b>${v.lema?`<div class="mut">${PEI.esc(v.lema)}</div>`:''}</div></div>${L.map(([r,x])=>`<div class="mut" style="margin-top:6px"><b>${PEI.esc(r)}:</b> ${linkLinha(r,x)}</div>`).join('')}</div>`}
function pgSuporte(){const v=escolaV(),t=PEI.me.tipo;
  const info=BLOCOS.filter(([b])=>escolaLib(b)).map(([b,i,n])=>{const l=escolaLinhas(b,v);return l.length?`<div class="card"><b>${PEI.ico(i)} ${PEI.esc(n)}</b>${l.map(([r,x])=>`<div class="mut" style="margin-top:6px;white-space:pre-line"><b>${PEI.esc(r)}:</b> ${linkLinha(r,x)}</div>`).join('')}</div>`:''}).join('');
  return `<div class="card"><div class="li">${logoEscola(v,1)}<div class="grow"><b>${PEI.esc(v.nome||'Suporte do PEI Colaborativo')}</b><div class="mut">Como usar o sistema${v.nome?' e informações da escola':''}.</div></div></div>
  <button style="margin-top:10px" onclick="window.agenteIr&&agenteIr('chat')">${PEI.ico('💬')} Perguntar ao assistente</button>
  <p class="mut" style="margin:8px 0 0">O assistente explica o uso do sistema e repassa o que a escola liberou para o seu perfil. Não digite dados de alunos.</p></div>
  ${info?`<h3>Sobre a escola</h3>${info}`:`<div class="card mut">A escola ainda não liberou informações para o seu perfil.${PEI.isA()||PEI.isE()?' Preencha em <a href="#/escola">Dados da escola</a>.':''}</div>`}
  <h3>Como funciona o sistema</h3>`+guiaPara(t).map(g=>`<details class="card"><summary><b>${PEI.esc(g[0])}</b></summary><p style="white-space:pre-line;margin:8px 0 0">${PEI.esc(g[2])}</p></details>`).join('')}
function pgEscola(){if(!(PEI.isA()||PEI.isE()))return '<div class="card">Esta área é da administração e da escola.</div>';
  const v=escolaV(),adm=PEI.isA(),lib=v.lib||{};
  const f=(k,l,ph,tp)=>`<div><label>${l}</label><input name="${k}" ${tp?`type="${tp}" `:''}value="${PEI.esc(v[k]||'')}" placeholder="${PEI.esc(ph||'')}" maxlength="200"></div>`;
  return `<section class="card"><h3>Identidade</h3><div class="li">${logoEscola(v,1)}<div class="grow"><label class="btn sec" style="display:inline-block;cursor:pointer">${PEI.ico('📷')} ${v.logo?'Trocar logo':'Adicionar logo'}<input type="file" accept="image/*" style="display:none" onchange="act.escolaLogo(this)"></label>${v.logo?` <button class="sec" onclick="act.escolaLogoRemover()">Remover</button>`:''}<div class="mut">A logo é reduzida no aparelho. Aparece em Contatos e no Suporte.</div></div></div></section>
  <form onsubmit="act.escolaSalvar(event)">
  <section class="card"><h3>Escola</h3><div class="row">${f('nome','Nome da escola','Escola Municipal Exemplo')}${f('lema','Frase ou tipo de ensino','Ensino fundamental · 1º ao 5º ano')}</div></section>
  <section class="card"><h3>${PEI.ico('📞')} Contato</h3><div class="row">${f('tel','Telefone','91 3000-0000','tel')}${f('wa','WhatsApp (DDD + número)','91 90000-0000','tel')}</div><div class="row">${f('email','E-mail da escola','contato@escola.exemplo','email')}${f('resp','Atendimento com','Secretaria / Coordenação')}</div><p class="mut">O e-mail e o WhatsApp vêm preenchidos automaticamente nos novos formulários.</p></section>
  <section class="card"><h3>${PEI.ico('📍')} Endereço e horário</h3>${f('end','Endereço','Rua, número, bairro')}<div class="row">${f('cep','CEP','00000-000')}${f('cidade','Cidade','')}${f('uf','UF','PA')}</div>${f('horario','Horário de atendimento','Seg a sex, 7h30 às 17h')}</section>
  <section class="card"><h3>${PEI.ico('🏫')} Sobre a escola</h3><textarea name="sobre" maxlength="1500" rows="4" placeholder="Apresentação curta da escola">${PEI.esc(v.sobre||'')}</textarea></section>
  <section class="card"><h3>${PEI.ico('🌐')} Site e redes</h3><div class="row">${f('site','Site (https://…)','https://escola.exemplo.br')}${f('insta','Instagram (sem @)','escola.exemplo')}</div></section>
  <section class="card"><h3>${PEI.ico('📌')} Orientações e perguntas frequentes</h3><textarea name="avisos" maxlength="3000" rows="6" placeholder="Calendário, uniforme, entrada e saída, como falar com a coordenação…">${PEI.esc(v.avisos||'')}</textarea></section>
  <button>Salvar dados da escola</button></form>
  <h3>Quem pode ver no Suporte e no assistente</h3>
  <div class="card"><p class="mut" style="margin-top:0">${adm?'Marque o que cada perfil pode ver. A administração sempre vê tudo.':'Somente a administração libera. Abaixo, o que está liberado hoje.'} Nada de aluno é compartilhado aqui.</p>
  ${BLOCOS.map(([b,i,n,d])=>`<div style="padding:8px 0;border-top:1px solid var(--bd)"><b>${PEI.ico(i)} ${PEI.esc(n)}</b><div class="mut">${PEI.esc(d)}</div><div class="inl" style="gap:14px;flex-wrap:wrap;margin-top:6px">${PUBL.map(([t,nt])=>`<label class="opt"><input type="checkbox" ${(lib[b]||[]).includes(t)?'checked ':''}${adm?`onchange="act.escolaLib('${b}','${t}',this.checked)"`:'disabled'}> ${PEI.esc(nt)}</label>`).join('')}</div></div>`).join('')}</div>`}

/* ---------- ações ---------- */
const TE=f=>(...a)=>{try{return f(...a)}catch(x){const ev=a[0];if(ev&&ev.preventDefault)ev.preventDefault();PEI.toast(x.message,'err')}};
function gravaEscola(novo,msg){const v=Object.assign({},escolaV(),novo);PEI.save('config',{id:'escola',valor:v});PEI.aud('update','config','escola');if(msg)PEI.toast(msg);PEI.route()}
PEI.act.escolaSalvar=TE(ev=>{ev.preventDefault();if(!(PEI.isA()||PEI.isE()))PEI.fail('Apenas a administração e a escola editam estes dados.');
  const d=Object.fromEntries(new FormData(ev.target).entries()),g=k=>String(d[k]==null?'':d[k]).trim();
  const em=g('email').toLowerCase();if(em&&!PEI.emailOk(em))PEI.fail('E-mail da escola inválido.');
  const wa=g('wa').replace(/\D/g,'');if(wa&&(wa.length<10||wa.length>13))PEI.fail('WhatsApp: informe DDD e número.');
  const tel=g('tel').replace(/[^\d()+\-\s]/g,'');
  let site=g('site');if(site&&!/^https?:\/\//i.test(site))site='https://'+site;if(site&&!/^https?:\/\/[^\s<>"']+$/i.test(site))PEI.fail('Site inválido. Use um endereço http:// ou https://.');
  const insta=g('insta').replace(/^@/,'');if(insta&&!/^[A-Za-z0-9._]{1,30}$/.test(insta))PEI.fail('Instagram: use apenas o nome de usuário.');
  const uf=g('uf').toUpperCase();if(uf&&!/^[A-Z]{2}$/.test(uf))PEI.fail('UF deve ter 2 letras.');
  gravaEscola({nome:g('nome'),lema:g('lema'),tel,wa:g('wa'),email:em,resp:g('resp'),end:g('end'),cep:g('cep'),cidade:g('cidade'),uf,horario:g('horario'),sobre:g('sobre').slice(0,1500),site,insta,avisos:g('avisos').slice(0,3000)},'Dados da escola salvos.')});
PEI.act.escolaLib=TE((b,t,on)=>{if(!PEI.isA())PEI.fail('Apenas a administração libera as informações.');
  if(!BLOCOS.some(x=>x[0]===b)||!PUBL.some(x=>x[0]===t))PEI.fail('Opção inválida.');
  const v=escolaV(),lib=Object.assign({},v.lib||{}),l=new Set(lib[b]||[]);on?l.add(t):l.delete(t);lib[b]=[...l];
  PEI.save('config',{id:'escola',valor:Object.assign({},v,{lib})});PEI.aud('update','config','escola');PEI.toast('Liberação atualizada.')});
PEI.act.escolaLogo=async el=>{try{const f=el.files&&el.files[0];el.value='';if(!f)return;if(!(PEI.isA()||PEI.isE()))PEI.fail('Apenas a administração e a escola alteram a logo.');
  if(!window.MIDIA)PEI.fail('O módulo de mídia (mod_10_midia.js) não está carregado.');
  const logo=await window.MIDIA.foto(f,{teto:40000,passos:[[256,.7],[200,.6],[160,.5],[120,.4]]});gravaEscola({logo},'Logo salva (reduzida).')}catch(x){PEI.toast(x.message,'err')}};
PEI.act.escolaLogoRemover=TE(()=>{if(!(PEI.isA()||PEI.isE()))PEI.fail('Apenas a administração e a escola alteram a logo.');const v=Object.assign({},escolaV());delete v.logo;PEI.save('config',{id:'escola',valor:v});PEI.aud('update','config','escola');PEI.toast('Logo removida.');PEI.route()});
Object.keys(PEI.act).filter(k=>/^escola/.test(k)).forEach(k=>{const f=PEI.act[k];PEI.act[k]=(...a)=>{PEI.WR=new Set();return f(...a)}});

/* dados de exemplo (fictícios) da escola: só se ainda não existir cadastro */
function seedEscola(){PEI.save('config',{id:'escola',valor:{nome:'Escola Municipal Exemplo',lema:'Ensino fundamental · 1º ao 5º ano',tel:'91 3000-0000',wa:'91 90000-0000',email:'contato@escola-exemplo.pei',resp:'Secretaria',end:'Rua das Flores, 100 · Bairro Modelo',cep:'66000-000',cidade:'Cidade Exemplo',uf:'PA',horario:'Seg a sex, 7h30 às 17h',sobre:'Escola de demonstração. Todos os dados desta tela são fictícios.',site:'',insta:'',avisos:'Exemplo de orientação: a entrada é às 7h30 e a saída às 12h. Avisos fixos da escola ficam aqui.',lib:{contato:['escola','externo','familia'],local:['escola','externo','familia'],sobre:['escola','externo','familia']}}})}

/* exporta para os outros módulos */
Object.assign(PEI,{BLOCOS,PUBL,escolaV,escolaNome,escolaContato,escolaLib,escolaLinhas,escolaInfoTexto,GUIA,guiaPara,manualAtual,linkLinha,logoEscola,cartaoEscola,pgSuporte,pgEscola,TE,gravaEscola,seedEscola});
})();
