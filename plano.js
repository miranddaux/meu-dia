/* Plano mês a mês e ano a ano (nov/2026 → 2032+).
   Dados estáticos + avisos semeados em S.reminders (uma vez, sem apagar nada).
   Datas de ENEM 2027/SISU 2028 ainda NÃO verificadas: conferir no edital do Inep. */
const PLANO_MESES = [
  { m:'2026-11', nome:'Novembro 2026', nivel:1, h:'~2h', foco:'Plano novo (17/11): prioridade é ganhar dinheiro na área. Manhã: Produto/UX (livro) + UI Boost, inglês, front-end Udemy, IA e Agentes, inglês 2 + revisão. Noite (~30 min, por conhecimento, uma matéria por vez): seg matemática, qua português/redação, qui o rodízio de natureza/humanas.', ev:[
    ['2026-11-26','IA · AI for Everyone (começa o bloco de IA da quinta)','aula'],['2026-11-30','Mini-prova: Articulando Decisões de Design','prova']] },
  { m:'2026-12', nome:'Dezembro 2026', nivel:1, h:'~2h', foco:'Rotina nova (08/12). Vitrine comercial até 19/12 e portfólio XP fechado até 20/12. Semana leve 14–20/12. Férias 21/12 a 03/01, sem cobrança.', ev:[
    ['2026-12-10','IA · Claude Code 101 (Anthropic Academy)','aula'],['2026-12-17','IA · Claude Code in Action','aula'],['2026-12-19','Vitrine comercial (freelas) no ar','prova'],['2026-12-20','Portfólio XP v1 fechado: domínio e teste','prova']] },
  { m:'2027-01', nome:'Janeiro 2027', nivel:1, h:'~2h', foco:'Começam as abordagens: 1 por dia útil (12h30), 20 no mês. Python fecha o rank D. 2º case (Navaja) no portfólio XP.', ev:[
    ['2027-01-09','Defesa oral gravada de 1 case (5 min)','prova'],['2027-01-14','IA · Introdução ao MCP','aula'],['2027-01-16','Prova rank D · Python','prova'],['2027-01-25','Portfólio XP · 2º case (Navaja) publicado','prova'],['2027-01-28','IA · Agent Skills','aula']] },
  { m:'2027-02', nome:'Fevereiro 2027', nivel:2, h:'~2h', foco:'PIM 2027.1 começa: Revisor de estudos com IA (Python + JavaScript + RAG). Python Mundo 2 no sábado. Rank C de HTML e CSS.', ev:[
    ['2027-02-01','Mentoria real (ADPList): defesa de case','prova'],['2027-02-06','PIM 2027.1 · confirmar escopo','pim'],['2027-02-11','IA · Subagents','aula'],['2027-02-20','Prova rank C · HTML e CSS','prova'],['2027-02-25','IA · Agentic AI (DeepLearning.AI)','aula']] },
  { m:'2027-03', nome:'Março 2027', nivel:2, h:'~2h', foco:'IBM termina; a quinta passa para IA (LLM e RAG). Meta da vaga de pleno em 31/03.', ev:[
    ['2027-03-01','Negociação de salário com pessoa real','prova'],['2027-03-18','IA · Building with the Claude API','aula'],['2027-03-25','Verificar se as provas Claude abriram para pessoa física','gate'],['2027-03-31','Meta: vaga de Product Designer pleno','gate']] },
  { m:'2027-04', nome:'Abril 2027', nivel:2, h:'~2h', foco:'Quinta: fundamentos de LLM e embeddings. Sábado: listas e tuplas em Python. PIM em construção.', ev:[
    ['2027-04-01','IA · Fundamentos de LLM e embeddings','aula'],['2027-04-24','Inglês · me apresentar em 60 s (gravado)','prova']] },
  { m:'2027-05', nome:'Maio 2027', nivel:2, h:'~2h', foco:'Quinta: RAG na prática (alimenta o PIM). JavaScript com fetch e APIs na quarta.', ev:[
    ['2027-05-06','IA · RAG na prática','aula']] },
  { m:'2027-06', nome:'Junho 2027', nivel:2, h:'~2h', foco:'Entregar o PIM 2027.1. Quinta: agentes e avaliação de respostas. Gate de junho (ENEM e moradia).', ev:[
    ['2027-06-03','IA · Tool calling, agentes e avaliação','aula'],['2027-06-12','PIM 2027.1 · entrega (publicado, demo + 1 página)','pim'],['2027-06-19','Inglês · entrevista simulada','prova'],['2027-06-21','Entrevista em inglês com pessoa real','prova'],['2027-06-30','Gate de junho: ENEM/faculdade e moradia','gate']] },
  { m:'2027-07', nome:'Julho 2027', nivel:2, h:'~2h', foco:'Rank B de JavaScript e case com métricas. Férias 19/07 a 01/08, sem estudo.', ev:[
    ['2027-07-03','Prova rank B · JavaScript, DOM e Git','prova'],['2027-07-10','Apresentar case com métricas (10 min)','prova']] },
  { m:'2027-08', nome:'Agosto 2027', nivel:2, h:'~2h', foco:'React no front-end, estruturas de dados no sábado e PIM 2027.2 (versão com métricas).', ev:[
    ['2027-08-05','IA · Hugging Face Agents Course','aula'],['2027-08-07','PIM 2027.2 · escopo','pim']] },
  { m:'2027-09', nome:'Setembro 2027', nivel:2, h:'~2h', foco:'React e como a web funciona (HTTP, APIs). Ritmo normal.', ev:[] },
  { m:'2027-10', nome:'Outubro 2027', nivel:2, h:'~2h', foco:'React II com TypeScript básico.', ev:[] },
  { m:'2027-11', nome:'Novembro 2027', nivel:2, h:'~2h', foco:'Rank A de React. Estruturas de dados fecham no sábado.', ev:[
    ['2027-11-27','Prova rank A · React e componentização','prova']] },
  { m:'2027-12', nome:'Dezembro 2027', nivel:2, h:'leve', foco:'Entrega do PIM 2027.2. Começa SQL e o Projeto Final (API + SQL + tela).', ev:[
    ['2027-12-11','PIM 2027.2 · entrega (demo + 1 página)','pim'],['2027-12-18','Inglês · entrevista simulada completa','prova']] }
];
const PLANO_ANOS = [
  ['Regra do PIM','2 PIM por ano, um por semestre (jan–jun e ago–dez). Tema: IA e produto, sempre resolvendo um problema real, publicado para as pessoas usarem. Leve: sábados, entrega curta (demo + 1 página).'],
  ['PIM 2027','2027.1 (entrega 12/06): Revisor de estudos com IA, usando só o que estudo no ciclo (Python, JavaScript com fetch e RAG). 2027.2 (entrega 11/12): versão com métricas. O recomendador de temas Shopify é ferramenta da Disco, fora do PIM.'],
  ['Jan–Fev 2028','Se fez o ENEM: ver nota e opções (SISU/bolsa). Faculdade não é prioridade; já tenho diploma superior.'],
  ['PIM 2028','Dois PIM com código (API, SQL, tela no ar). TCC do ciclo: projeto final no ar (ANIMAE ou projeto do bloco de IA).'],
  ['PIM 2029','Dois PIM leves; o 2.º pode virar peça do portfólio. Projetos como Product Engineer no trabalho.'],
  ['PIM 2030','Dois PIM com tema da especialização (IA aplicada ou Design Engineering). Inglês de trabalho.'],
  ['PIM 2031','Dois PIM. Posição de Product Engineer ou especialização.'],
  ['2032+','Carreira internacional e/ou concurso, conforme o resultado de cada etapa.']
];
const PLANO_TETO = 'Rotina de 08/12/2026. Teto: 2–3h de estudo por dia, contando tudo. Prioridade: ganhar dinheiro na área (vaga melhor, freelas, inglês, IA). Manhã (6h–7h): carreira, inglês, front-end e IA. Noite (19h15–20h): seg Matemática, qua Português, qui rodízio. Depois das 20h: livre. Domingo livre. Trabalho, sono, treino, espiritual e casal não entram na conta.';
const PLANO_SEMANA = [['Seg','06h–06h40 portfólio + 06h40–07h até 2 candidaturas · 12h30 1 abordagem · 17h treino · 19h15 Matemática'],['Ter','06h–07h Inglês (escuta e fala) · 12h30 1 abordagem · noite livre'],['Qua','06h–07h Front-end · 12h30 1 abordagem · 17h treino · 19h15 Português/redação'],['Qui','06h–07h IBM + curso Claude (depois: IA) · 12h30 1 abordagem · 19h15 rodízio Natureza/Humanas'],['Sex','06h–07h30 treino · 07h50–08h50 Inglês 2 + revisão (mini prova + Anki) · 12h30 follow-ups · noite livre (Nayara)'],['Sáb','08h30–09h45 Python · 10h–12h Oficina · 14h–17h freela OU template (opcional, combinado)'],['Dom','Livre com a Nayara'],['Comercial','1 abordagem por dia útil (lista do Sales Radar no CRM do Notion). Freela pago antes de template.']];
const PLANO_NIVEIS = ['Aprendiz', 'Escudeiro', 'Cavaleiro', 'Veterano', 'Mestre'];
const PLANO_RODIZIO = [['Natureza','Biologia (ecologia e corpo humano)'],['Humanas','Geografia (mapas, clima e população)'],['Natureza','Química (matéria, misturas e reações simples)'],['Humanas','História (Brasil e mundo, linha do tempo)'],['Natureza','Física (energia, eletricidade e movimento)'],['Humanas','Filosofia e Sociologia (conceitos e cidadania)']];
function planoRodizio(date) {
  const d0 = new Date('2026-11-09T12:00'), d1 = new Date((date || dkey()) + 'T12:00'), n = Math.max(0, Math.floor((d1 - d0) / 6048e5));
  const r = PLANO_RODIZIO[n % 6]; return { area: r[0], materia: r[1], ciclo: Math.floor(n / 6) + 1 };
}
function planoProximo() {
  const t = dkey(), ev = [];
  for (const m of PLANO_MESES) for (const e of m.ev) if (e[0] >= t) ev.push(e);
  ev.sort((x, y) => x[0].localeCompare(y[0]));
  if (!ev.length) return null;
  const e = ev[0]; return { date: e[0], title: e[1], dias: Math.round((new Date(e[0] + 'T12:00') - new Date(t + 'T12:00')) / 864e5) };
}
const PLANO_LEAD = { prova:1, simulado:1, gate:1, pim:1 };
/* 17/11/2026: troca os avisos semeados pelo plano novo (só os meus, ainda não concluídos). */
function planoAjusteV3() {
  S.flags = S.flags || {};
  if (S.flags.planoIA1711) return;
  S.flags.planoIA1711 = 1;
  S.reminders = (S.reminders || []).filter(r => !(String(r.id || '').startsWith('plano-') && !r.done));
  S.flags.planoNov26 = 0;
  planoSeed();
}
function planoSeed() {
  S.flags = S.flags || {}; S.reminders = Array.isArray(S.reminders) ? S.reminders : [];
  if (S.flags.planoNov26) return;
  S.flags.planoNov26 = 1;
  const today = dkey(), add = (id, title, date, note) => {
    if (date < today) return;
    if (!S.reminders.some(r => r.id === id || (r.date === date && r.title === title))) S.reminders.push({ id, title, date, time: '08:00', note, done: false });
  };
  const shift = (date, n) => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() + n); return dkey(d); };
  for (const mes of PLANO_MESES) {
    add('plano-mes-' + mes.m, `Novo mês: ${mes.nome} · nível ${mes.nivel}/5`, mes.m + '-01', `Carga ENEM: ${mes.h}/semana. ${mes.foco}`);
    for (const [date, title, tipo] of mes.ev) {
      if (PLANO_LEAD[tipo]) add(`plano-${date}-d3`, 'Em 3 dias: ' + title, shift(date, -3), 'Preparar com antecedência. Ver o card Plano mês a mês na aba Estudos.');
      add(`plano-${date}-d0`, (tipo === 'simulado' ? 'Hoje: ' : '') + title, date, tipo === 'simulado' ? 'Simulado completo, cronometrado, sem consulta. Corrigir depois por causa do erro.' : 'Ver o card Plano mês a mês na aba Estudos.');
    }
  }
}
function planoAjusteV2() {
  S.flags = S.flags || {};
  if (S.flags.planoBase78) return;
  S.flags.planoBase78 = 1;
  /* troca só os avisos que eu mesmo semeei e que ainda não foram concluídos */
  S.reminders = (S.reminders || []).filter(r => !(String(r.id || '').startsWith('plano-') && !r.done));
  S.flags.planoNov26 = 0;
  planoSeed();
}
/* 08/12/2026 (v97): troca os avisos semeados pelo plano da rotina nova (só os meus, ainda não concluídos). */
function planoAjusteV4() {
  S.flags = S.flags || {};
  if (S.flags.planoRotina0812) return;
  S.flags.planoRotina0812 = 1;
  S.reminders = (S.reminders || []).filter(r => !(String(r.id || '').startsWith('plano-') && !r.done));
  S.flags.planoNov26 = 0;
  planoSeed();
}
function planoCard() {
  const nowM = dkey().slice(0, 7), nivel = n => '●'.repeat(n) + '○'.repeat(5 - n);
  const cur = PLANO_MESES.find(x => x.m === nowM) || PLANO_MESES[0];
  const mm = cur.ev.map(e => `<div class="mut">${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} · ${esc(e[1])}</div>`).join('');
  const rows = PLANO_MESES.map(x => `<div class="item"><div class="t"><b>${esc(x.nome)}</b> <span class="mut">nível ${nivel(x.nivel)} · ENEM ${esc(x.h)}/sem</span><div class="mut">${esc(x.foco)}</div>${x.ev.map(e => `<div class="mut">• ${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} ${esc(e[1])}</div>`).join('')}</div></div>`).join('');
  const anos = PLANO_ANOS.map(a => `<div class="item"><div class="t"><b>${esc(a[0])}</b><div class="mut">${esc(a[1])}</div></div></div>`).join('');
  return `<div class="card">${sec('list', 'Plano mês a mês')}<div class="mut">${esc(cur.nome)} · nível ${cur.nivel}: ${PLANO_NIVEIS[cur.nivel - 1]} ${nivel(cur.nivel)} · ENEM ${esc(cur.h)}/semana</div><div class="mut">${esc(cur.foco)}</div>${mm}
<div class="mut">${esc(PLANO_TETO)}</div><details><summary>Divisão da semana (manhã e noite)</summary>${PLANO_SEMANA.map(x => `<div class="mut">• <b>${esc(x[0])}</b>: ${esc(x[1])}</div>`).join('')}</details>
<details><summary>Rodízio da quinta (Natureza e Humanas)</summary>${PLANO_RODIZIO.map((r, i) => `<div class="mut">• ${i + 1}ª semana: <b>${esc(r[0])}</b> · ${esc(r[1])}</div>`).join('')}<div class="mut">Repete a cada 6 semanas. Cada volta sobe um degrau: 1ª volta conceitos básicos, 2ª volta aprofundar, 3ª volta com questões. Esta semana: ${esc(planoRodizio().materia)} (volta ${planoRodizio().ciclo}).</div></details>
<details><summary>Ver todos os meses até dez/2027</summary>${rows}</details>
<details><summary>Ver ano a ano (2028 em diante)</summary>${anos}<div class="mut">É plano, não promessa. Datas do ENEM 2027 e do SISU 2028 ainda precisam ser conferidas no edital.</div></details></div>`;
}
