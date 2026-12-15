/* Plano mês a mês e ano a ano (nov/2026 → 2032+).
   Dados estáticos + avisos semeados em S.reminders (uma vez, sem apagar nada).
   Datas de ENEM 2027/SISU 2028 ainda NÃO verificadas: conferir no edital do Inep. */
const PLANO_MESES = [
  { m:'2026-11', nome:'Novembro 2026', nivel:1, h:'~2h', foco:'Plano novo (17/11): prioridade é ganhar dinheiro na área. Manhã: Produto/UX (livro) + UI Boost, inglês, front-end Udemy, IA e Agentes, inglês 2 + revisão. Noite (~30 min, por conhecimento, uma matéria por vez): seg matemática, qua português/redação, qui o rodízio de natureza/humanas.', ev:[
    ['2026-11-26','IA · AI for Everyone (começa o bloco de IA da quinta)','aula'],['2026-11-30','Mini-prova: Articulando Decisões de Design','prova']] },
  { m:'2026-12', nome:'Dezembro 2026', nivel:1, h:'leve', foco:'Semana leve até 20/12: fechar o portfólio. Férias 21/12 a 03/01, sem cobrança.', ev:[
    ['2026-12-20','Portfólio XP v1 fechado: domínio e teste','prova']] },
  { m:'2027-01', nome:'Janeiro 2027', nivel:1, h:'2h', foco:'Fase 1: acabar IBM e UI Boost. Inscrição do COREN. Sábado de manhã só Python.', ev:[
    ['2027-01-04','COREN · fazer a inscrição (R$ 93,83)','gate'],['2027-01-11','COREN · ÚLTIMO DIA de inscrição (23h)','gate'],['2027-01-12','COREN · ÚLTIMO DIA para pagar','gate'],['2027-01-22','Diagnóstico de Português e Matemática','prova'],['2027-01-25','Portfólio XP · 2º case (Navaja) publicado','prova'],['2027-01-29','Mini-prova do mês','prova']] },
  { m:'2027-02', nome:'Fevereiro 2027', nivel:2, h:'4h', foco:'Fase 2 (desde 08/02): concurso vira o centro. Segunda informática e lógica, quinta administração e direito.', ev:[
    ['2027-02-01','Univesp · conferir o edital de 2027','gate'],['2027-02-03','COREN · conferir se a inscrição foi confirmada','aula'],['2027-02-06','Meta: IBM e UI Boost terminados','gate'],['2027-02-13','Defesa oral gravada de 1 case (5 min)','prova'],['2027-02-19','Simulado de concurso: 40 itens','simulado'],['2027-02-20','Prova rank C · HTML e CSS','prova']] },
  { m:'2027-03', nome:'Março 2027', nivel:2, h:'4h', foco:'Prova do COREN. Depois, prova de Python e começo do Mundo 2.', ev:[
    ['2027-03-02','COREN · ver local e horário da prova','gate'],['2027-03-07','COREN · PROVA (à tarde, Rio Preto)','prova'],['2027-03-13','Prova rank D · Python','prova'],['2027-03-27','Python · Mundo 2','aula'],['2027-03-31','Balanço das candidaturas privadas','aula']] },
  { m:'2027-04', nome:'Abril 2027', nivel:2, h:'4h', foco:'Começa o PIM (sábados alternados). Vestibular da Univesp, quando a data sair. Template termina.', ev:[
    ['2027-04-03','PIM 2027.1 · Study Guild: escopo e Figma','pim'],['2027-04-10','Python · Hero Quiz','aula'],['2027-04-24','Inglês · me apresentar em 60 s (gravado)','prova']] },
  { m:'2027-05', nome:'Maio 2027', nivel:2, h:'4h', foco:'Questões de português e matemática. PIM em construção. Acompanhar o edital do ENEM.', ev:[
    ['2027-05-08','Python · listas e tuplas','aula']] },
  { m:'2027-06', nome:'Junho 2027', nivel:2, h:'4h', foco:'Entregar o PIM 1 e fazer o balanço: como entrar na faculdade.', ev:[
    ['2027-06-12','PIM 2027.1 · Study Guild: ENTREGA','pim'],['2027-06-19','Inglês · entrevista simulada','prova'],['2027-06-30','Balanço de junho: faculdade, ENEM e moradia','gate']] },
  { m:'2027-07', nome:'Julho 2027', nivel:2, h:'4h', foco:'Revisar erros das provas e escolher a faculdade paga, se precisar. Férias 19/07 a 01/08.', ev:[
    ['2027-07-03','Prova rank B · JavaScript, DOM e Git','prova'],['2027-07-10','Apresentar case com métricas (10 min)','prova'],['2027-07-12','Escolher a faculdade paga, se a Univesp não der','gate']] },
  { m:'2027-08', nome:'Agosto 2027', nivel:2, h:'4h', foco:'Fase 3: faculdade na segunda, quarta e quinta. Concurso continua na quinta de manhã e na sexta.', ev:[
    ['2027-08-07','PIM 2027.2 · ARENA: escopo','pim']] },
  { m:'2027-09', nome:'Setembro 2027', nivel:2, h:'4h', foco:'Faculdade e concurso juntos. Provas conforme os editais.', ev:[] },
  { m:'2027-10', nome:'Outubro 2027', nivel:2, h:'4h', foco:'Simulados completos. Ver quais matérias puxar.', ev:[] },
  { m:'2027-11', nome:'Novembro 2027', nivel:2, h:'4h', foco:'Provas e revisão dos erros. PIM na reta final.', ev:[
    ['2027-11-27','Prova rank A · React e componentização','prova']] },
  { m:'2027-12', nome:'Dezembro 2027', nivel:2, h:'leve', foco:'Entregar o PIM 2. Balanço do ano e descanso.', ev:[
    ['2027-12-11','PIM 2027.2 · ARENA: ENTREGA','pim'],['2027-12-18','Inglês · entrevista simulada completa','prova']] }
];
const PLANO_ANOS = [
  ['2027 · Base','Português, matemática, informática e lógica. Primeiras provas e começo da faculdade.'],
  ['2028 · Primeiro cargo','Alvos de nível médio: R$ 4,4 a 6,6 mil por mês, mais benefícios. PIM: Animédex com banco de dados (17/06) e Detective OS (09/12).'],
  ['2029 · Técnico de tribunal','Alvos: TRT-15 e TRF-3, cerca de R$ 9,8 mil. Direito constitucional, administrativo e processual.'],
  ['2030 · Analista','Receita ou TI em tribunal, R$ 12 a 16 mil. SQL, redes, segurança e programação.'],
  ['2031 · Diploma','Fim da faculdade de computação, em 2031 ou 2032. Abre a perícia.'],
  ['2032+ · Topo','R$ 20 mil ou mais: auditoria, controle, legislativo, TI ou perícia.'],
  ['Mercado privado','Continua aberto: portfólio e até 2 boas candidaturas por semana. Front-end, Python e PIM servem aos dois caminhos.']
];
const PLANO_TETO = 'Plano de 15/12/2026. Plano A: concurso público, subindo o salário por degraus. Plano B: mercado privado aberto. 1 PIM por semestre. Terça e sexta à noite livres, domingo livre.';
const PLANO_SEMANA = [['Seg','06h UI Boost (até 06/02), depois informática e lógica · 17h treino · 19h15 Matemática'],['Ter','06h Inglês · noite livre'],['Qua','06h Front-end · 17h treino · 19h15 Português e redação'],['Qui','06h IBM (até 06/02), depois administração e direito · 19h15 Natureza e Humanas'],['Sex','06h treino · 07h50 inglês · 08h20 questões da semana · noite livre (Nayara)'],['Sáb','08h30 Python (desde 03/04, alterna com o PIM) · 10h Oficina (opcional) · 14h IBM até 06/02, depois 1 template até abril'],['Dom','Livre com a Nayara'],['Quando a faculdade começar','Ela entra na segunda 06h, quarta 06h, quinta 19h15 e sábado 08h30.']];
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
    add('plano-mes-' + mes.m, `Novo mês: ${mes.nome} · nível ${mes.nivel}/5`, mes.m + '-01', `Concurso: ${mes.h}/semana. ${mes.foco}`);
    for (const [date, title, tipo] of mes.ev) {
      if (PLANO_LEAD[tipo]) add(`plano-${date}-d3-${mes.ev.findIndex(x => x[1] === title)}`, 'Em 3 dias: ' + title, shift(date, -3), 'Preparar com antecedência. Ver o card Plano mês a mês na aba Estudos.');
      add(`plano-${date}-d0-${mes.ev.findIndex(x => x[1] === title)}`, (tipo === 'simulado' ? 'Hoje: ' : '') + title, date, tipo === 'simulado' ? 'Simulado completo, cronometrado, sem consulta. Corrigir depois por causa do erro.' : 'Ver o card Plano mês a mês na aba Estudos.');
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
/* 15/12/2026 (v98): troca os avisos semeados pelo plano de concurso (só os meus, ainda não concluídos). */
function planoAjusteV5() {
  S.flags = S.flags || {};
  if (S.flags.planoConcurso1512) return;
  S.flags.planoConcurso1512 = 1;
  S.reminders = (S.reminders || []).filter(r => !(String(r.id || '').startsWith('plano-') && !r.done));
  S.flags.planoNov26 = 0;
  planoSeed();
}
function planoCard() {
  const nowM = dkey().slice(0, 7), nivel = n => '●'.repeat(n) + '○'.repeat(5 - n);
  const cur = PLANO_MESES.find(x => x.m === nowM) || PLANO_MESES[0];
  const mm = cur.ev.map(e => `<div class="mut">${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} · ${esc(e[1])}</div>`).join('');
  const rows = PLANO_MESES.map(x => `<div class="item"><div class="t"><b>${esc(x.nome)}</b> <span class="mut">nível ${nivel(x.nivel)} · concurso ${esc(x.h)}/sem</span><div class="mut">${esc(x.foco)}</div>${x.ev.map(e => `<div class="mut">• ${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} ${esc(e[1])}</div>`).join('')}</div></div>`).join('');
  const anos = PLANO_ANOS.map(a => `<div class="item"><div class="t"><b>${esc(a[0])}</b><div class="mut">${esc(a[1])}</div></div></div>`).join('');
  return `<div class="card">${sec('list', 'Plano mês a mês')}<div class="mut">${esc(cur.nome)} · nível ${cur.nivel}: ${PLANO_NIVEIS[cur.nivel - 1]} ${nivel(cur.nivel)} · concurso ${esc(cur.h)}/semana</div><div class="mut">${esc(cur.foco)}</div>${mm}
<div class="mut">${esc(PLANO_TETO)}</div><details><summary>Divisão da semana (manhã e noite)</summary>${PLANO_SEMANA.map(x => `<div class="mut">• <b>${esc(x[0])}</b>: ${esc(x[1])}</div>`).join('')}</details>
<details><summary>Rodízio da quinta (Natureza e Humanas)</summary>${PLANO_RODIZIO.map((r, i) => `<div class="mut">• ${i + 1}ª semana: <b>${esc(r[0])}</b> · ${esc(r[1])}</div>`).join('')}<div class="mut">Repete a cada 6 semanas. Cada volta sobe um degrau: 1ª volta conceitos básicos, 2ª volta aprofundar, 3ª volta com questões. Esta semana: ${esc(planoRodizio().materia)} (volta ${planoRodizio().ciclo}).</div></details>
<details><summary>Ver todos os meses até dez/2027</summary>${rows}</details>
<details><summary>Ver ano a ano (2028 em diante)</summary>${anos}<div class="mut">É plano, não promessa. Datas do ENEM 2027 e do SISU 2028 ainda precisam ser conferidas no edital.</div></details></div>`;
}
