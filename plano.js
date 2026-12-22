/* Plano mês a mês e ano a ano (nov/2026 → 2032+).
   Dados estáticos + avisos semeados em S.reminders (uma vez, sem apagar nada).
   Datas de ENEM 2027/SISU 2028 ainda NÃO verificadas: conferir no edital do Inep. */
const PLANO_MESES = [
  { m:'2026-11', nome:'Novembro 2026', nivel:1, h:'histórico', foco:'Planejamento anterior; substituído pela Operação COREN aprovada em 20/12.', ev:[] },
  { m:'2026-12', nome:'Dezembro 2026', nivel:1, h:'organização', foco:'18/12 a 03/01: férias da Disco. Organizar, imprimir e separar apostilas, sem metas rígidas de estudo.', ev:[
    ['2026-12-20','Kit de apostilas gerais e COREN: conferir impressão e biblioteca no Notion','gate']] },
  { m:'2027-01', nome:'Janeiro 2027', nivel:1, h:'~11h30', foco:'Operação COREN desde 04/01. Manhãs: Português, Matemática, legislação, administração, atendimento, licitações, informática e Office/IA. Inglês terça e sexta; sábado prática ou simulado. Pausar cursos e projetos.', ev:[
    ['2027-01-04','COREN · inscrição (cargo 200) · conferir comprovante','gate'],
    ['2027-01-04','CETESB · decidir se faz (inscrição até 11/01)','aula'],
    ['2027-01-09','COREN · Simulado 1: 40 itens + discursiva','simulado'],
    ['2027-01-11','COREN · último dia previsto de inscrição','gate'],
    ['2027-01-12','COREN · último dia previsto de pagamento','gate'],
    ['2027-01-30','COREN · prova real CRBio-1 (40 itens) + discursiva','simulado']] },
  { m:'2027-02', nome:'Fevereiro 2027', nivel:2, h:'~11h30', foco:'COREN: módulos 5–8, específicos e revisão de erros. Matemática com reforço na segunda e quinta. Sábados: questões, caso e correção.', ev:[
    ['2027-02-01','Verificar edital Univesp, sem alterar a prioridade COREN','gate'],
    ['2027-02-03','COREN · conferir confirmação de inscrição','gate'],
    ['2027-02-04','Receita Federal · último dia de inscrição','aula'],
    ['2027-02-08','TRT-MT · decidir se faz (inscrição até 12/02)','gate'],
    ['2027-02-15','Matemática · Lista A, meta 14/20','aula'],
    ['2027-02-20','COREN · prova real CRO-SP (40 itens) + discursiva','simulado'],
    ['2027-02-22','Matemática · Lista B, meta 14/20','aula'],
    ['2027-02-27','COREN · prova real Coren-AC (30 itens) + discursiva','simulado']] },
  { m:'2027-03', nome:'Março 2027', nivel:2, h:'~11h30 até prova', foco:'01–06/03: revisão, questões e logística; 07/03: COREN; desde 08/03: concurso, Python, Front-end e UI/UX, só de manhã.', ev:[
    ['2027-03-02','COREN · conferir local e horário da prova','gate'],
    ['2027-03-06','COREN · revisão curta até 10h, sem matéria nova','gate'],
    ['2027-03-07','COREN · prova oficial (conferir cartão individual)','prova'],
    ['2027-03-08','Pós-COREN · revisar erros e escolher próximo edital','gate'],
    ['2027-03-31','Balanço dos estudos, próximos concursos e projetos','gate']] },
  { m:'2027-04', nome:'Abril 2027', nivel:2, h:'adaptável', foco:'Retomar base geral de concursos + Python/Front-end e PIM. Projetos passam a ter espaço depois da prova, sem empilhar cursos.', ev:[
    ['2027-04-03','PIM 2027.1 · Study Guild: escopo e Figma','pim'],
    ['2027-04-10','Python · Hero Quiz','aula'],
    ['2027-04-17','Python · prova de rank D','gate']] },
  { m:'2027-05', nome:'Maio 2027', nivel:2, h:'adaptável', foco:'Português, Matemática e matérias do próximo edital; PIM em desenvolvimento. Acompanhar ENEM/Univesp quando publicarem editais.', ev:[] },
  { m:'2027-06', nome:'Junho 2027', nivel:2, h:'adaptável', foco:'Entregar PIM e revisar progresso dos concursos. Decidir faculdade conforme orçamento, reconhecimento e editais.', ev:[
    ['2027-06-12','PIM 2027.1 · Study Guild: entrega planejada','pim'],
    ['2027-06-30','Balanço de junho: faculdade, orçamento e próximos editais','gate']] },
  { m:'2027-07', nome:'Julho 2027', nivel:2, h:'adaptável', foco:'Revisão geral, prática de código e descanso nas férias de 19/07 a 01/08.', ev:[
    ['2027-07-12','Reavaliar graduação e prazos do semestre','gate']] },
  { m:'2027-08', nome:'Agosto 2027', nivel:2, h:'adaptável', foco:'Se houver faculdade, integrar sua carga ao plano; concurso permanece por edital e projetos não competem com prazos acadêmicos.', ev:[
    ['2027-08-07','PIM 2027.2 · ARENA: escopo (reavaliar ao iniciar)','pim']] },
  { m:'2027-09', nome:'Setembro 2027', nivel:2, h:'adaptável', foco:'Próximos editais e matérias específicas; estudos gerais e prática técnica sem duplicar tarefas.', ev:[] },
  { m:'2027-10', nome:'Outubro 2027', nivel:2, h:'adaptável', foco:'Simulados do próximo concurso e revisão orientada pelos erros.', ev:[] },
  { m:'2027-11', nome:'Novembro 2027', nivel:2, h:'adaptável', foco:'Revisão de provas e prática com projetos, conforme prazos reais.', ev:[] },
  { m:'2027-12', nome:'Dezembro 2027', nivel:2, h:'leve', foco:'Fechar projeto do semestre, balanço do ano e descanso.', ev:[
    ['2027-12-11','PIM 2027.2 · ARENA: entrega planejada','pim']] }
];
const PLANO_ANOS = [
  ['2027 · Base','Português, matemática, informática e lógica. Primeiras provas e começo da faculdade.'],
  ['2028 · Primeiro cargo','Alvos da escadinha de nível médio e técnico, conforme editais; projetos práticos e graduação no ritmo sustentável.'],
  ['2029 · Técnico de tribunal','Alvos: TRT-15 e TRF-3, cerca de R$ 9,8 mil. Direito constitucional, administrativo e processual.'],
  ['2030 · Analista','Receita ou TI em tribunal, R$ 12 a 16 mil. SQL, redes, segurança e programação.'],
  ['2031 · Diploma','Fim da faculdade de computação, em 2031 ou 2032. Abre a perícia.'],
  ['2032+ · Topo','R$ 20 mil ou mais: auditoria, controle, legislativo, TI ou perícia.'],
  ['Mercado privado','Continua aberto: portfólio e até 2 boas candidaturas por semana. Front-end, Python e PIM servem aos dois caminhos.']
];
const PLANO_TETO = 'Decisão de 22/12/2026: COREN-SP em prioridade absoluta até 07/03/2027; duas manhãs de estudo por dia útil, sábado até 12h, noites livres e domingo com Nayara. Após a prova, retomar graduação, código, projetos e a escadinha de concursos sem empilhar.';
const PLANO_SEMANA = [
  ['Seg','06h Português geral · 07h15 Matemática (apostila original e suplemento) · 17h treino'],
  ['Ter','06h Inglês com o Claude · 07h15 Administração e ética'],
  ['Qua','06h Legislação Cofen/Coren · 07h15 Atendimento, LAI, LGPD e arquivos · 17h treino'],
  ['Qui','06h Licitações e materiais · 07h15 Matemática (30 min) + Português/erros (30 min)'],
  ['Sex','06h Inglês com o Claude · 07h15 Office/IA (45 min) + Informática (15 min) · 17h treino'],
  ['Sáb','08h30–12h prática ou prova real (30/01, 20/02 e 27/02) + caso + correção; em 06/03 revisão curta até 10h'],
  ['Dom','Livre com a Nayara, exceto prova oficial em 07/03'],
  ['Pós-prova','Desde 08/03: Seg Matemática e Python · Ter Inglês e Português · Qua Front-end e UI/UX · Qui Direito e Python · Sex Inglês e Informática · Sáb questões e projeto']
];
const PLANO_MODULOS = Array.from({length:9},(_,i)=>({inicio:new Date(2027,0,4+7*i),nome:'Módulo '+(i+1),paginas:(4+2*i)+'–'+(5+2*i)}));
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
/* v99: atualizar apenas lembretes automáticos ainda pendentes, mantendo os já concluídos. */
function planoAjusteV6() {
  S.flags=S.flags||{};
  if(S.flags.planoCoren2012)return;
  S.flags.planoCoren2012=1;
  S.reminders=(S.reminders||[]).filter(r=>!(String(r.id||'').startsWith('plano-')&&!r.done));
  S.flags.planoNov26=0;
  planoSeed();
}
/* v102: datas de 22/12 (provas reais, CETESB, TRT-MT, Python). Troca só avisos automáticos pendentes. */
function planoAjusteV7() {
  S.flags=S.flags||{};
  if(S.flags.planoVigente2212)return;
  S.flags.planoVigente2212=1;
  S.reminders=(S.reminders||[]).filter(r=>!(String(r.id||'').startsWith('plano-')&&!r.done));
  S.flags.planoNov26=0;
  planoSeed();
}

function planoCard() {
  const nowM = dkey().slice(0, 7), nivel = n => '●'.repeat(n) + '○'.repeat(5 - n);
  const d=new Date(dkey()+'T12:00'),idx=Math.floor((d-new Date('2027-01-04T12:00'))/604800000);
  const modulo=(idx>=0&&idx<9)?PLANO_MODULOS[idx]:null;
  const cur = PLANO_MESES.find(x => x.m === nowM) || PLANO_MESES[0];
  const mm = cur.ev.map(e => `<div class="mut">${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} · ${esc(e[1])}</div>`).join('');
  const rows = PLANO_MESES.map(x => `<div class="item"><div class="t"><b>${esc(x.nome)}</b> <span class="mut">nível ${nivel(x.nivel)} · concurso ${esc(x.h)}/sem</span><div class="mut">${esc(x.foco)}</div>${x.ev.map(e => `<div class="mut">• ${esc(e[0].slice(8, 10) + '/' + e[0].slice(5, 7))} ${esc(e[1])}</div>`).join('')}</div></div>`).join('');
  const anos = PLANO_ANOS.map(a => `<div class="item"><div class="t"><b>${esc(a[0])}</b><div class="mut">${esc(a[1])}</div></div></div>`).join('');
  return `<div class="card">${sec('list', 'Plano mês a mês')}${modulo?`<div class="mut"><b>${esc(modulo.nome)} · Semana ${idx+1}/9:</b> apostilas de 45 páginas, teoria pp. ${esc(modulo.paginas)}. A Matemática original de 44 páginas usa sumário próprio.</div>`:''}<div class="mut">${esc(cur.nome)} · nível ${cur.nivel}: ${PLANO_NIVEIS[cur.nivel - 1]} ${nivel(cur.nivel)} · concurso ${esc(cur.h)}/semana</div><div class="mut">${esc(cur.foco)}</div>${mm}
<div class="mut">${esc(PLANO_TETO)}</div><details><summary>Divisão da semana (manhã e noite)</summary>${PLANO_SEMANA.map(x => `<div class="mut">• <b>${esc(x[0])}</b>: ${esc(x[1])}</div>`).join('')}</details>
<details><summary>Natureza e Humanas (retomar após a prova)</summary>${PLANO_RODIZIO.map((r, i) => `<div class="mut">• ${i + 1}ª semana: <b>${esc(r[0])}</b> · ${esc(r[1])}</div>`).join('')}<div class="mut">Repete a cada 6 semanas. Cada volta sobe um degrau: 1ª volta conceitos básicos, 2ª volta aprofundar, 3ª volta com questões. Esta semana: ${esc(planoRodizio().materia)} (volta ${planoRodizio().ciclo}).</div></details>
<details><summary>Ver todos os meses até dez/2027</summary>${rows}</details>
<details><summary>Ver ano a ano (2028 em diante)</summary>${anos}<div class="mut">É plano, não promessa. Conferir editais e datas oficiais.</div></details><div class="mut">Fonte: <a href="https://app.notion.com/p/43c34785429b814e8b26c34fb5cf9da0" target="_blank" rel="noopener">Plano COREN</a> · <a href="https://app.notion.com/p/43d34785429b8115813ee760dafe36e7" target="_blank" rel="noopener">Biblioteca e evolução</a>.</div></div>`;
}
