'use strict';
/* Meu Dia v3 — app pessoal (PWA). Dados ficam só neste aparelho (localStorage; fotos em IndexedDB). */
const $ = (s, r = document) => r.querySelector(s);
const APP_V = 'v104';
const WEB_PREVIEW = /github\.io$/.test(location.hostname);
if (WEB_PREVIEW) { const f0 = window.fetch.bind(window); window.fetch = (u, o) => /\.netlify\/functions|netlify\.app/.test(String(u && u.url || u)) ? Promise.reject(new Error('Na versão web, Notion e planilha ficam desligados.')) : f0(u, o); }
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DN = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DF = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const tm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const brl = n => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = s => { s = String(s ?? '').trim(); if (!s) return 0; const n = s.includes(',') ? parseFloat(s.replace(/\./g, '').replace(',', '.')) : parseFloat(s); return isNaN(n) ? 0 : n; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const wkStart = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x; };
const short = d => `${d.getDate()}/${d.getMonth() + 1}`;
const sd2 = k => k.split('-').reverse().slice(0, 2).join('/');
const L = ml => (ml / 1000).toFixed(1).replace('.', ',');
const r1 = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
/* ícone: biblioteca única (Pixelarticons), sempre 24 px */
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ib = (n, label, a, v, cls = 'ghost') => `<button class="btn ico ${cls}" aria-label="${esc(label)}" data-a="${a}" ${v !== undefined ? `data-v="${esc(v)}"` : ''}>${ic(n)}</button>`;

/* ---------- estado ---------- */
let syncT = null, cloudT = null;
const KEY = 'meudia_v1';
const VER = 4;
let S;
const moNum = mo => +mo.slice(0, 4) * 12 + (+mo.slice(5, 7) - 1);
const addMo = (mo, n) => { const t = moNum(mo) + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const planCfg = () => Object.assign({ start: 150, add: 50, every: 3, since: dkey().slice(0, 7) }, S.settings.plan || {});
const planTotal = mo => { const c = planCfg(); return num(c.start) + num(c.add) * Math.floor(Math.max(0, moNum(mo) - moNum(c.since)) / Math.max(1, Math.round(num(c.every)) || 3)); };
const activeGoals = () => S.goals.filter(g => num(g.target) > num(g.saved));
const gW = g => num(g.w) || 1;
const sharesOf = list => {
  const ag = list.filter(x => num(x.target) > num(x.saved)), o = {}; list.forEach(x => { o[x.id] = 0; }); if (!ag.length) return o;
  if ((S.settings.plan || {}).focus === false) { const t = ag.reduce((a, x) => a + gW(x), 0); ag.forEach(x => { o[x.id] = gW(x) / t; }); return o; }
  /* Foco (padrão): 1º mini colchão leva tudo; depois colchão grande 60% + o 1º desejo da lista 40% */
  const mini = ag.find(x => /mini/i.test(x.title)); if (mini) { o[mini.id] = 1; return o; }
  const res = ag.find(x => /reserva|colch/i.test(x.title)), des = ag.find(x => x !== res);
  if (res && des) { o[res.id] = 0.6; o[des.id] = 0.4; } else o[(res || des).id] = 1;
  return o;
};
const goalShare = g => sharesOf(S.goals)[g.id] || 0;
/* v103: se a planilha do mês já foi lida, o valor de cada meta é o da linha dela (COLCHÃO PESSOAL, META CASAL). */
const sheetMeta = (g, mo) => { const c = typeof planCache === 'function' ? planCache(mo) : null, l = c && c.despesas; if (!l || !l.some(x => /COLCH|META CASAL/i.test(x.desc))) return null; const rx = /casal/i.test(g.title) ? /META CASAL/i : /mini/i.test(g.title) || (/reserva|colch/i.test(g.title) && !S.goals.some(x => /mini/i.test(x.title))) ? /COLCH/i : null; return rx ? l.filter(x => rx.test(x.desc)).reduce((t, x) => t + num(x.valor), 0) : 0; };
const goalM = (g, mo) => { const v = sheetMeta(g, mo); return v == null ? Math.round(planTotal(mo) * goalShare(g)) : v; };
const goalEta = g => {
  const rest = Math.max(0, num(g.target) - num(g.saved)); if (!num(g.target)) return ''; if (rest <= 0) return 'meta batida';
  const mo0 = dkey().slice(0, 7), sim = S.goals.map(x => ({ id: x.id, title: x.title, target: num(x.target), saved: num(x.saved), w: x.w }));
  for (let n = 0; n < 240; n++) {
    const tot = planTotal(addMo(mo0, n)), sh = sharesOf(sim); sim.forEach(x => { x.saved += tot * (sh[x.id] || 0); });
    const me = sim.find(x => x.id === g.id);
    if (me.saved >= me.target) { const f = addMo(mo0, n); return `faltam ${brl(rest)} · ~${n + 1} ${n ? 'meses' : 'mês'} (${f.slice(5)}/${f.slice(0, 4)})`; }
  }
  return `faltam ${brl(rest)} · defina um valor maior por mês`;
};
const goalFields = g => [{ k: 'title', label: 'Meta', value: g.title }, { k: 'target', label: 'Valor alvo (R$)', type: 'number', value: g.target }, { k: 'saved', label: 'Já guardado (R$)', type: 'number', value: g.saved || 0 }, { k: 'w', label: 'Prioridade (quem recebe mais do valor guardado)', type: 'select', value: String(g.w || 1), options: [['1', 'Normal'], ['2', 'Alta'], ['3', 'Máxima']] }];
const goalClean = r => { const o = { ...r }; o.w = num(r.w) || 1; return o; };
const goalDue = (g, k) => { const mo = k.slice(0, 7), v = sheetMeta(g, mo); return (v == null ? goalShare(g) > 0 : v > 0 && num(g.target) > num(g.saved)) && k >= payDay(mo) && !((S.goalPaid || {})[mo] || {})[g.id]; };
/* ---- Dia do pagamento: 5º dia útil (sem sábado, domingo e feriados nacionais) ---- */
const payNth = () => Math.max(1, Math.min(15, Math.round(num((S.settings.plan || {}).payNth)) || 5));
const easterOf = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), dy = (h + l - 7 * m + 114) % 31 + 1; return new Date(y, mo - 1, dy); };
/* ---- Feriados: automático, sem internet. Nacionais (fixos + Carnaval, Sexta-feira Santa e Corpus Christi) + os que você marcar em S.settings.feriados ---- */
const FERIADOS_FIXOS = { '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' };
function feriado(k) {
  k = k || dkey(); if (((S.settings || {}).semFeriado || {})[k]) return '';
  const y = +k.slice(0, 4), e = easterOf(y), mov = { [dkey(addD(e, -48))]: 'Carnaval', [dkey(addD(e, -47))]: 'Carnaval', [dkey(addD(e, -2))]: 'Sexta-feira Santa', [dkey(addD(e, 60))]: 'Corpus Christi' };
  return ((S.settings || {}).feriados || {})[k] || mov[k] || FERIADOS_FIXOS[k.slice(5)] || '';
}
function payDay(mo) {
  const [y, m] = mo.split('-').map(Number), gf = dkey(addD(easterOf(y), -2)), H = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']; let n = 0;
  for (let d = 1; d <= 31; d++) { const dt = new Date(y, m - 1, d), key = dkey(dt); if (dt.getMonth() !== m - 1) break; if (dt.getDay() === 0 || dt.getDay() === 6 || H.includes(key.slice(5)) || key === gf) continue; if (++n === payNth()) return key; }
  return mo + '-07';
}
const rendaVal = () => { const c = (typeof planCache === 'function') ? planCache(dkey().slice(0, 7)) : null, e = c && c.entradas ? c.entradas.filter(x => /SAL[ÁA]RIO/i.test(x.desc)).reduce((a, x) => a + x.valor, 0) : 0; return e || num(S.settings.renda) || 4000; };
const PLAN_KEY = 'meudia_plan';
const pdays = () => (S.planDays = S.planDays || {});
const pkey = d => String(d).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const ui = { tab: 'hoje', hv: 'hoje', open: {}, mais: 'jor', corpo: 'saude', wo: 0, sd: null, mo: dkey().slice(0, 7), md: dkey(), flash: '', dt: 'detox', ju: 'nay', ix: 0, tm: null, es: 'plano', sub: 'mt', ls: null };

function b(s, e, t, type, x) { return Object.assign({ id: uid(), s, e, t, type }, x || {}); }
const MORN = () => [
  b('05:45', '05:55', 'Oração e agradecimento', 'flex'),
  b('05:55', '06:00', 'Arrumar a cama', 'flex'),
  b('06:00', '07:00', 'Estudo (1h)', 'flex', { study: 1 }),
  b('07:00', '07:30', 'Leitura e café da manhã', 'flex'),
  b('07:30', '08:00', 'Tempo flexível (leitura ou o que precisar)', 'flex'),
  b('08:00', '09:00', 'Higiene, me arrumar e preparar para trabalhar', 'flex')
];
const MID = () => [
  b('09:00', '12:00', 'Trabalho', 'fixo'),
  b('12:00', '12:45', 'Almoço e organização básica', 'flex'),
  b('12:45', '13:00', 'Cochilo com alarme', 'flex'),
  b('13:00', '13:45', 'Descanso livre', 'livre'),
  b('13:45', '14:00', 'Preparação para trabalhar', 'flex'),
  b('14:00', '16:00', 'Trabalho', 'fixo'),
  b('16:00', '16:15', 'Pausa: lanche da tarde', 'flex'),
  b('16:15', '17:00', 'Trabalho', 'fixo')
];
function wk(gym) {
  return [...MORN(), ...MID(),
    ...(gym ? [b('17:00', '18:40', 'Treino (parar o trabalho, me arrumar e treinar)', 'flex')] : [b('17:00', '18:40', 'Fim do expediente: livre, caminhada ou ANIMAE', 'livre')]),
    b('18:40', '19:15', 'Tempo livre', 'livre'),
    b('19:15', '20:00', 'Banho e jantar', 'flex'),
    b('20:00', '21:00', 'Estudo da noite (ENEM, base)', 'flex', { study: 2 }),
    b('21:00', '22:00', 'Tempo livre', 'livre'),
    b('22:00', '23:59', 'Dormir (meta; adaptação gradual)', 'fixo')];
}
function college(gym) {
  return [...MORN(), ...MID(),
    ...(gym ? [b('17:00', '18:10', 'Treino curto (parar o trabalho, me arrumar e treinar)', 'flex')] : [b('17:00', '18:10', 'Fim do expediente: livre', 'livre')]),
    b('18:10', '18:50', 'Banho e jantar (rápido)', 'flex'),
    b('18:50', '19:00', 'Ir para a aula', 'flex'),
    b('19:00', '22:00', 'Aula na UNIP (presencial)', 'fixo'),
    b('22:00', '22:45', 'Voltar para casa e descansar', 'livre'),
    b('22:45', '23:59', 'Dormir (meta)', 'fixo')];
}
function sat() { /* sábado: 09–12 estudos e carreira; tarde livre */
  return [
    b('08:00', '09:00', 'Acordar, oração e café', 'livre'),
    b('09:00', '10:00', 'Python Guanabara: 1 aula + 1 desafio', 'flex'),
    b('10:00', '10:15', 'Pausa', 'livre'),
    b('10:15', '11:30', 'Portfólio e candidaturas (alternar com ANIMAE após V1)', 'flex'),
    b('11:30', '12:00', 'Revisão dos erros do ENEM e Notion', 'flex'),
    b('12:00', '13:30', 'Almoço e descanso', 'livre'),
    b('13:30', '23:59', 'Tarde e noite livres (Nayara)', 'livre')
  ];
}
function sun() { /* domingo é dia livre: só a igreja é meta */
  return [
    b('08:00', '09:00', 'Acordar sem pressa', 'livre'),
    b('09:00', '11:30', 'Igreja (ajuste o horário)', 'fixo'),
    b('11:30', '23:59', 'Resto do dia livre', 'livre')
  ];
}
/* v92: quarta à tarde, 15h–17h, conteúdo da área (gravar, roteiro, editar). Opcional, sem cobrança. */
const CONTEUDO_T = 'Conteúdo: gravar, roteiro ou editar (opcional, sem cobrança)';
function quartaConteudo(l) {
  l = l || []; if (l.some(x => x && /^Conte[úu]do/i.test(x.t || ''))) return l;
  const tira = x => x && tm(x.s) >= tm('14:00') && tm(x.e) <= tm('17:00') && /^(Trabalho|Pausa)/i.test(x.t || '');
  const tinha = l.some(x => x && x.t === 'Trabalho' && x.s === '14:00');
  return l.filter(x => !tira(x)).concat([...(tinha ? [b('14:00', '15:00', 'Trabalho', 'fixo')] : []), b('15:00', '17:00', CONTEUDO_T, 'livre', { opt: 1 })]);
}
function buildSchedule(col) {
  const f = col ? college : wk, s = {};
  [1, 2, 3, 4, 5].forEach(d => s[d] = f([1,3,5].includes(d))); s[6] = sat(); s[0] = sun();
  if (!col) s[5] = s[5].map(x => x.study === 2 ? b('20:00', '21:00', 'Sexta à noite: livre (Nayara)', 'livre') : x);
  s[3] = quartaConteudo(s[3]);
  return s;
}
const ALL = [0, 1, 2, 3, 4, 5, 6], WD = [1, 2, 3, 4, 5], D6 = [1, 2, 3, 4, 5, 6];
function hb(title, when, days, pts, hard, ord, at) { return { id: uid(), title, when, days, pts, hard, ord, at: at || '' }; }
const DEF_HABITS = () => [
  hb('Oração e agradecimento', 'm', D6, 0, 1, 1, '05:45'), hb('Arrumar a cama', 'm', D6, 1, 0, 2, '05:55'), hb('Leitura', 'm', D6, 1, 0, 4, '07:00'), hb('Café da manhã', 'm', D6, 0, 1, 5, '07:15'),
  hb('Almoço', 't', D6, 0, 1, 1, '12:00'), hb('Cochilo com alarme', 't', WD, 0, 0, 2, '12:45'), hb('Lanche da tarde', 't', D6, 0, 1, 3, '16:00'), hb('Treino (o treino guiado dá moedas)', 't', [1, 3, 5], 0, 0, 4, '17:00'),
  hb('Python: aula + desafio (sábado)', 'm', [6], 1, 0, 5, '09:00'), hb('Portfólio/candidaturas (sábado)', 'm', [6], 1, 0, 6, '10:15'), hb('Atualizar status no Notion', 'm', [6], 1, 0, 7, '11:45'), hb('Igreja', 'm', [0], 2, 0, 8, '09:00'), hb('Revisão semanal (20 min)', 't', [], 1, 0, 9, ''),
  hb('Banho e jantar', 'n', D6, 0, 1, 2, '19:15'), hb('Preparar o dia seguinte', 'n', D6, 1, 0, 4, '21:45'),
  hb('ANIMAE (bloco flexível)', 'n', [2, 4], 1, 0, 6, '20:00')
];
const STARTER = [
  ['Treino A — corpo inteiro (leve)', [['Leg press', 3, '10–12', 90], ['Supino com halteres', 3, '8–12', 90], ['Remada sentada (máquina ou cabo)', 3, '10–12', 90], ['Desenvolvimento com halteres', 2, '10–12', 75], ['Prancha', 3, '30–40 s', 60]]],
  ['Treino B — corpo inteiro (leve)', [['Agachamento goblet', 3, '10–12', 90], ['Puxada na frente', 3, '8–12', 90], ['Supino inclinado (máquina)', 3, '10–12', 90], ['Stiff com halteres', 3, '10–12', 90], ['Elevação lateral', 2, '12–15', 60]]],
  ['Treino C — corpo inteiro (leve)', [['Avanço ou step-up (cada perna)', 3, '10', 90], ['Remada unilateral com halter', 3, '10–12', 75], ['Supino na máquina', 3, '10–12', 90], ['Mesa flexora', 3, '12', 75], ['Abdominal na máquina', 3, '12–15', 60]]]
];
const mkCh = (t, kind = 'detox', days = 14) => ({ id: uid(), title: t, kind, days, start: dkey(), log: {}, rounds: 0, slips: [], completedAt: null });
const FOODS = () => [
  ['Ovo cozido (1 un)', 70, 6], ['Peito de frango grelhado (100 g)', 165, 31], ['Arroz branco cozido (100 g)', 130, 2.5], ['Feijão carioca cozido (100 g)', 76, 4.8],
  ['Batata-doce cozida (100 g)', 86, 1.6], ['Pão francês (1 un)', 150, 4.5], ['Banana (1 un)', 90, 1.1], ['Maçã (1 un)', 70, 0.4], ['Aveia (30 g)', 117, 4.2],
  ['Leite desnatado (200 ml)', 70, 7], ['Whey (1 dose de 30 g)', 120, 24], ['Salada de folhas (1 prato)', 20, 1], ['Azeite (1 colher)', 72, 0], ['Café sem açúcar (1 xícara)', 2, 0]
].map(f => ({ id: uid(), name: f[0], kcal: f[1], prot: f[2], carb: '', fat: '' }));
function defaults() {
  const REWD = [['Episódio extra de anime', 5], ['Filme ou sessão de jogo single-player', 10], ['Jantar com a Nayara', 30], ['Um presente que eu quero (definir)', 80]];
  const th = (theme, track, next = '', night = '') => ({ theme, track, link: '', next, night });
  return {
    v: VER, flags: {},
    settings: {
      gamify: true, welcomed: false, lastBackup: null, dietKcal: '', dietProt: '', waterGoal: 3000, bottle: 1800, cup: 300, college: false, theme: 'auto',
      calc: { sex: 'm', age: '', weight: '', height: '', act: 1.375, deficit: 500, target: '' },
      rewards: REWD.map(r => ({ id: uid(), title: r[0], at: r[1] })), phase: 1, pom: { f: 25, b: 5 }, sync: { url: '/.netlify/functions/sync', key: '', on: false, last: '' }
    },
    schedule: buildSchedule(false), habits: DEF_HABITS(),
    log: {}, prios: {}, hardDay: {}, mood: {}, dump: [],
    study: { 0: th('', ''), 1: th('Produto e UX: livro (30 min) + UI Boost até o certificado (30 min)', 'UI/UX e Product Design', '', 'Matemática (base, ~30 min)'), 2: th('Inglês 1: escuta e fala (60 min)', 'Inglês', '', 'Português (base, ~30 min)'), 3: th('Front-end: aula da Udemy do dia (60 min)', 'Front-end web (Udemy)', '', 'Matemática (base, ~30 min)'), 4: th('IA e Agentes: Claude Academy + projeto prático (60 min)', 'IA e Agentes', '', 'Natureza ou Humanas (alterna)'), 5: th('Inglês 2: leitura e escrita (45–60 min) + revisão da semana (30 min)', 'Inglês'), 6: th('Python (60 min) + portfólio/candidaturas (90 min)', 'Python (Guanabara)') },
    studyLog: {}, saturdayLog: {}, reminders: [],
    tracks: [
      { id: uid(), group: 'Formação principal', name: 'UI/UX e Product Design', link: '', now: '' },
      { id: uid(), group: 'Complementar — programação', name: 'Python (Guanabara)', link: '', now: '' },
      { id: uid(), group: 'Complementar — programação', name: 'Front-end web (Udemy)', link: '', now: 'Aula que o professor passar no dia' },
      { id: uid(), group: 'Apoio', name: 'Matemática de apoio', link: '', now: 'Divisão' },
      { id: uid(), group: 'Apoio', name: 'ENEM (diagnóstico e base)', link: '', now: 'Matemática básica (Prof. Ferretto) e leitura. Sem prova até mar/2027' },
      { id: uid(), group: 'Idioma', name: 'Inglês', link: '', now: '' },
      { id: uid(), group: 'Formação principal', name: 'IA e Agentes', link: 'https://academy.claude.com', now: 'Claude Academy: Claude Code 101' },
      { id: uid(), group: 'Hobby', name: 'Oficina (hardware e eletrônica)', link: '', now: '1º projeto: medidor de som com LEDs. Sem XP e sem prazo, aos poucos' }
    ],
    explore: [], lazer: ['Anime ou série', 'Filme', 'Música', 'Desenho', 'Culinária', 'Leitura', 'Documentário', 'Conversa com alguém', 'Oração', 'Descansar sem fazer nada'],
    workouts: [], weights: [], photos: [], meals: {}, combos: [], pomo: {}, learn: { done: {}, days: {}, xp: 0 }, vida: {},
    plans: STARTER.map(p => ({ id: uid(), name: p[0], ex: p[1].map(e => ({ name: e[0], sets: e[1], reps: e[2], rest: e[3] })) })),
    session: null, foods: FOODS(), water: {},
    challenges: [mkCh('Sem TikTok')],
    ideas: { done: [], mine: [] },
    spent: [], tx: [], budgets: {}, goals: [], reviews: {}, bills: [], billPaid: {}, pet: [{ id: 'banho', title: 'Banho do cachorro', every: 15, last: '' }]
  };
}
function dropOnly() { const k = dkey(); if (S.habits) S.habits = S.habits.filter(h => !h.only || h.only >= k); }
function load() {
  // v99: conservar uma cópia local do estado anterior à migração, uma única vez.
  // A cópia é privada deste navegador, não é enviada ao GitHub, Netlify ou Notion.
  // Ela não substitui o backup JSON exportado pelo usuário.
  try {
    const prior = localStorage.getItem(KEY);
    const backupKey = 'meudia_pre_v99_backup';
    if (prior && !localStorage.getItem(backupKey)) localStorage.setItem(backupKey, prior);
  } catch (e) { console.warn('Backup local pré-v99 indisponível; exporte o JSON manualmente.', e); }
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  const d = defaults(), ds = d.settings, dc = ds.calc, dsy = ds.sync, dpm = ds.pom;
  S = Object.assign(d, raw || {});
  S.settings = Object.assign(ds, (raw && raw.settings) || {});
  S.settings.calc = Object.assign(dc, (raw && raw.settings && raw.settings.calc) || {});
  S.settings.sync = Object.assign(dsy, (raw && raw.settings && raw.settings.sync) || {});
  S.settings.pom = Object.assign(dpm, (raw && raw.settings && raw.settings.pom) || {});
  if (!S.learn || !S.learn.done) S.learn = { done: {}, days: {}, xp: 0 };
  S.reminders = Array.isArray(S.reminders) ? S.reminders : [];
  S.saturdayLog = (raw && raw.saturdayLog && typeof raw.saturdayLog === 'object') ? raw.saturdayLog : {};
  S.ideas = Object.assign({ done: [], mine: [] }, (raw && raw.ideas) || {});
  S.flags = (raw && raw.flags) || {};
  if (raw) { try { migrate(); } catch (e) { console.error('migrate', e); S.flags.migErr = String(e && e.message || e); } } else S.flags.fresh = 1;
  ['habits', 'challenges', 'reminders'].forEach(k => { if (Array.isArray(S[k])) S[k] = S[k].filter(x => x && typeof x === 'object'); });
  try { dropOnly(); } catch (e) { console.error(e); }
  try { seedCareerRemindersNov2026(); } catch (e) { console.error(e); }
  try { refreshMentorRadarNov2026(); } catch (e) { console.error(e); }
  try { seedNewMentorRequestsNov2026(); } catch (e) { console.error(e); }
}
/* Career appointments and confirmation reminders, Nov-Dec 2026.
   Store locally and in cloud backup. They are not external ADPList bookings.
   If push is enabled, the existing agendaAvisos() sends them to the scheduled push backend. */
function seedCareerRemindersNov2026() {
  S.flags = S.flags || {};
  if (S.flags.careerRemindersNov26) return;
  const records = [
    ['mentoria-aline-carreira-1011','Mentoria Aline — carreira (conferir ADPList)','2026-11-10','17:00','45 min. Revisar CV, LinkedIn e estratégia Product Designer Pleno.'],
    ['mentoria-aline-portfolio-1811','Confirmar horário — Aline, revisão portfólio','2026-11-18','09:00','Data desejada. Horário e reserva na ADPList não confirmados; ajustar quando confirmado.'],
    ['mentoria-aline-carreira-2411','Verificar segunda sessão Aline — carreira','2026-11-24','17:00','Pacote recorrente mostrado no print; confirmar se está reservado na ADPList.'],
    ['pdi-vini-preparo-0911','Preparar PDI e pedir 1:1 ao Vini','2026-11-09','09:00','Enviar solicitação de alinhamento até 12/11. Levar oportunidades de DS, QA e critérios PJ.'],
    ['pdi-vini-prazo-1211','Prazo: alinhar PDI com Vini','2026-11-12','09:00','Meta de agendamento, NÃO reunião confirmada. Definir piloto e próximos checkpoints.'],
    ['mentoria-henrique-busca-2011','Pesquisar mentores DS — Daniel, Davi e Eduardo','2026-11-20','09:00','Henrique e Nina indisponíveis. Consultar Daniel R Campos, Davi Callegari e Eduardo Ferreira na ADPList. Nenhuma reserva feita.'],
    ['mentorias-dezembro-0712','Radar: Daniel / Davi / Eduardo — dezembro','2026-12-07','09:00','Verificar agenda PT-BR e sessões gratuitas; não tratar como call confirmada.']
  ];
  const today = dkey();
  for (const [id,title,date,time,note] of records) {
    if (date < today) continue;
    if (!S.reminders.some(r => r.id === id || (r.date === date && r.title === title))) {
      S.reminders.push({ id, title, date, time, note, done: false });
    }
  }
  S.flags.careerRemindersNov26 = 1;
}
/* Single migration: update earlier seeded mentor reminders without resetting completion or custom notes. */
function refreshMentorRadarNov2026() {
  S.flags = S.flags || {};
  if (S.flags.mentorRadarNov26v2) return;
  const repl = {
    'mentoria-henrique-busca-2011': ['Pesquisar mentores DS — Daniel, Davi e Eduardo', 'Henrique e Nina indisponíveis. Verificar Daniel R Campos, Davi Callegari e Eduardo Ferreira na ADPList. Não existe reserva.'],
    'mentorias-dezembro-0712': ['Radar: Daniel / Davi / Eduardo — dezembro', 'Conferir disponibilidade de mentores brasileiros de Design Systems. Adailson permanece como opção de carreira.']
  };
  for (const rem of S.reminders || []) {
    const next = repl[rem.id];
    if (next && !rem.done) { rem.title = next[0]; if (!rem.note || /Henrique|Nina|reserva|vaga real/.test(rem.note)) rem.note = next[1]; }
  }
  S.flags.mentorRadarNov26v2 = 1;
}
/* Added mentorship requests. Booking request is not confirmation. */
function seedNewMentorRequestsNov2026() {
  S.flags = S.flags || {};
  if (S.flags.newMentorRequestsNov26) return;
  const records = [
    {id:'adplist-adailson-0911', title:'Adailson — pedido enviado, aguardar aceite', date:'2026-11-09', time:'19:15', note:'Solicitação enviada na ADPList. Sessão prevista de 30min; revisar confirmação e convite por e-mail. Carreira Product Design + código.'},
    {id:'adplist-daniel-1211', title:'Daniel R. Campos — confirmar solicitação ADPList', date:'2026-11-12', time:'17:30', note:'Horário escolhido no formulário, mas pedido ainda não confirmado. 30min para discutir Design System da Disco, governança e case profissional.'}
  ];
  const today = dkey();
  records.filter(r => r.date >= today).forEach(r => {
    if (!(S.reminders || []).some(x => x.id===r.id || (x.date===r.date && x.title===r.title))) S.reminders.push({...r,done:false});
  });
  S.flags.newMentorRequestsNov26=1;
}
/* v75: estudo em dois blocos (manhã 06h e noite 20h). Só troca blocos que ainda estão como o padrão; nunca apaga o que você editou. */
function migrateRotinaManhaNoite() {
  S.flags = S.flags || {};
  if (S.flags.rotinaNoite75) return;
  S.flags.rotinaNoite75 = 1;
  const nights = { 1: 'Matemática (base)', 2: 'Português e leitura (base)', 3: 'Matemática (base)', 4: 'Natureza ou Humanas (alterna)', 5: 'Redação (escrever)' };
  for (const d of [1, 2, 3, 4, 5]) {
    const blocks = S.schedule && S.schedule[d];
    if (!Array.isArray(blocks) || blocks.some(x => x.study === 2)) continue;
    const apoio = blocks.find(x => x.s === '20:00' && x.e === '20:30' && /\(apoio\)$/.test(x.t));
    const livre = blocks.find(x => x.type === 'livre' && ((x.s === '20:00' && x.e === '21:15') || (apoio && x.s === '20:30' && x.e === '21:15')));
    if (!livre) continue;
    if (apoio) blocks.splice(blocks.indexOf(apoio), 1);
    livre.s = '21:00'; livre.t = 'Tempo livre';
    blocks.push(b('20:00', '21:00', 'Estudo da noite (ENEM, base)', 'flex', { study: 2 }));
    S.study = S.study || {};
    const st = S.study[d] || (S.study[d] = { theme: '', track: '', link: '', next: '' });
    if (!st.night) st.night = nights[d];
    if (d === 3 && /\+ matemática \(30 min\)$/.test(st.theme || '')) st.theme = st.theme.replace(/ \+ matemática \(30 min\)$/, '');
    if (d === 5 && /diagnóstico nas sextas/.test(st.theme || '')) { st.theme = 'Revisão da semana e flashcards (60 min)'; }
    if (d === 4 && / \+ português \(30 min\)$/.test(st.theme || '')) st.theme = st.theme.replace(/ \+ português \(30 min\)$/, '');
  }
  const et = (S.tracks || []).find(t => t.name === 'ENEM (diagnóstico e base)');
  if (et && /Diagnóstico de Matemática em 20\/11/.test(et.now || '')) et.now = 'Matemática básica (Prof. Ferretto) e leitura. Sem prova até mar/2027';
}
/* v76: sexta à noite livre, sábado com revisão do ENEM, segunda 09/11 registrada como estudo feito */
function migrateSextaSabado76() {
  S.flags = S.flags || {};
  if (S.flags.sextaSab76) return;
  S.flags.sextaSab76 = 1;
  const f5 = S.schedule && S.schedule[5];
  if (Array.isArray(f5)) {
    const n = f5.find(x => x.study === 2 && x.s === '20:00' && x.e === '21:00');
    if (n) { n.t = 'Sexta à noite: livre (Nayara)'; n.type = 'livre'; delete n.study; }
  }
  const sb = S.schedule && S.schedule[6];
  if (Array.isArray(sb)) {
    const p = sb.find(x => x.s === '10:15' && x.e === '11:45' && /^Portfólio e candidaturas/.test(x.t));
    const r = sb.find(x => x.s === '11:45' && x.e === '12:00' && x.t === 'Revisão da semana e Notion');
    if (p && r) { p.e = '11:30'; r.s = '11:30'; r.e = '12:00'; r.t = 'Revisão dos erros do ENEM e Notion'; }
  }
  S.study = S.study || {};
  const s5 = S.study[5];
  if (s5 && /^Revisão da semana e flashcards \(60 min\)$/.test(s5.theme || '')) s5.theme = 'Flashcards (30 min) + redação (30 a 40 min)';
  if (s5 && s5.night === 'Redação (escrever)') s5.night = '';
  S.studyLog = S.studyLog || {};
  if (!S.studyLog['2026-11-09']) S.studyLog['2026-11-09'] = { done: true };
}
/* migração suave: nunca apaga dado do usuário */
function migrate() {
  const f = S.flags;
  if (!f.v3) {
    f.v3 = 1; S.v = VER;
    const s1 = S.schedule && S.schedule[1];
    if (s1 && s1[0] && /^Levantar, cama/.test(s1[0].t)) { S.schedule = buildSchedule(S.settings.college); }
    const ord = { 'Oração e agradecimento': 1, 'Arrumar a cama': 2 };
    S.habits.forEach(h => {
      if (/^Academia \(o treino guiado/.test(h.title)) { h.title = 'Treino (o treino guiado dá moedas)'; if (h.days.join() === '1,3,5') h.days = [1, 2, 3]; }
      if (h.title === 'Passear com o cachorro') h.title = h.when === 'n' ? 'Passear com o cachorro (noite)' : 'Passear com o cachorro (manhã)';
    });
    const nk = t => t.toLowerCase().replace(/\s*\(.*\)\s*$/, '').trim();
    DEF_HABITS().forEach(h => { if (!S.habits.some(x => x.title.toLowerCase() === h.title.toLowerCase() || (nk(x.title) === nk(h.title) && x.when === h.when))) S.habits.push(h); });
    S.habits.forEach(h => { if (h.ord === undefined) h.ord = (ord[h.title] || 50); });
    S.challenges.forEach(c => { if (!c.kind) c.kind = 'detox'; });
    S.tracks.forEach(t => { if (t.now === undefined) t.now = t.name === 'Matemática de apoio' ? 'Divisão' : ''; });
    if (S.study[1] && S.study[1].theme === 'UI/UX e Product Design' && S.study[4] && S.study[4].theme === 'Programação') {
      const n = defaults().study; [1, 2, 3, 4, 5].forEach(i => { S.study[i] = n[i]; });
      S.tracks.forEach(t => { if (t.name === 'Python') t.name = 'Python (Guanabara)'; if (t.name.startsWith('Front-end web')) { t.name = 'Front-end web (Udemy)'; t.now = t.now || 'Aula que o professor passar no dia'; } });
    }
    if (S.settings.calc && String(S.settings.calc.weight) === '110') S.settings.calc.weight = 108;
    if (S.settings.calc && S.settings.calc.deficit === 600) S.settings.calc.deficit = 500;
    if (!S.plans || !S.plans.length) S.plans = defaults().plans;
    if (!S.photos) S.photos = []; if (!S.combos) S.combos = [];
    if (!S.foods.some(x => x.name.startsWith('Pão francês'))) FOODS().forEach(x => { if (!S.foods.some(y => y.name === x.name)) S.foods.push(x); });
  }
  if (!f.v4) {
    f.v4 = 1; S.v = VER;
    const g5 = (S.schedule[5] || []).some(x => x.t === 'Treino (com deslocamento)' || x.t === 'Treino curto (55 min)'), g2 = (S.schedule[2] || []).some(x => /^Treino/.test(x.t));
    if (g5 && !g2) { const ns = buildSchedule(S.settings.college); [1, 2, 3, 4, 5].forEach(d => { S.schedule[d] = ns[d]; }); }
    S.habits.forEach(h => { if (/^Treino \(o treino guiado/.test(h.title) && h.days.join() === '1,3,5') h.days = [1, 2, 3]; });
  }
  if (!f.v5) {
    f.v5 = 1;
    S.habits = S.habits.filter(h => h.title !== 'Passear com o cachorro (manhã)');
    S.habits.forEach(h => {
      if (h.title === 'Passear com o cachorro (noite)') h.title = 'Passear com o cachorro';
      if (/^Remédio do cachorro/.test(h.title)) { h.title = 'Remédio do cachorro (quando precisar)'; h.days = []; }
    });
    const AT = {}; DEF_HABITS().forEach(d => { AT[d.title.toLowerCase()] = d.at; });
    S.habits.forEach(h => { if (!h.at) h.at = AT[h.title.toLowerCase()] || ''; });
    if (false) { const d = DEF_HABITS().find(h => h.title === 'Passear com o cachorro'); if (d) S.habits.push(d); }
    if ((S.schedule[1] || []).some(x => x.t === 'Remédio do cachorro e passeio')) { const ns = buildSchedule(S.settings.college); [1, 2, 3, 4, 5].forEach(d => { S.schedule[d] = ns[d]; }); }
  }
  if (!f.pet) {
    f.pet = 1;
    S.habits = S.habits.filter(h => h.title !== 'Banho do cachorro (conforme necessidade)');
    if (!S.pet || !S.pet.length) S.pet = [{ id: 'banho', title: 'Banho do cachorro', every: 15, last: '' }];
  }
  if (!f.orelha) {
    f.orelha = 1;
    if (false) { const d = DEF_HABITS().find(h => /orelha/.test(h.title)); if (d) S.habits.push(d); }
  }
  if (!f.domLivre) { /* domingo livre: só a igreja é meta; o resto some do domingo (nada é apagado) */
    f.domLivre = 1; S.schedule[0] = sun();
    S.habits.forEach(h => {
      if (/^Igreja/i.test(h.title)) { h.days = [0]; h.when = 'm'; if (!h.pts) h.pts = 2; if (!h.at) h.at = '09:00'; return; }
      if (/^Revisão semanal/i.test(h.title)) { h.days = []; return; }
      if (Array.isArray(h.days) && h.days.includes(0)) h.days = h.days.filter(d => d !== 0);
    });
    if (!S.habits.some(h => /^Igreja/i.test(h.title))) { const ig = DEF_HABITS().find(h => /^Igreja/.test(h.title)); if (ig) S.habits.push(ig); }
  }
  if (!f.sabConteudo) { /* sábado = rotina de conteúdo até 12h; sem estudo no fim de semana */
    f.sabConteudo = 1; S.schedule[6] = sat();
    S.habits.forEach(h => { if (/^Quarto e organização/i.test(h.title) && h.days.join() === '6') h.days = []; if (/^Conteúdo do LinkedIn/i.test(h.title)) { h.title = 'LinkedIn: criar e agendar os posts'; h.when = 'm'; h.at = '08:30'; } });
    ['LinkedIn: criar e agendar os posts', 'YouTube ou ANIMAE: etapa de hoje', 'Atualizar status no Notion'].forEach(t => { const d = DEF_HABITS().find(h => h.title === t); if (d && !S.habits.some(h => h.title === t)) S.habits.push(d); });
  }
  if (!f.limpo1) { /* orelha repetida, desafios com o tipo certo, desafios que não fazem sentido arquivados (nada é apagado) */
    f.limpo1 = 1;
    const ore = S.habits.filter(h => /orelha/i.test(h.title)), keep = ore.find(h => /^Cuidar da orelha/i.test(h.title)) || ore[0];
    ore.filter(h => h !== keep).forEach(h => { Object.keys(S.log).forEach(d => { const l = S.log[d]; if (l && l[h.id] && !l[keep.id]) l[keep.id] = l[h.id]; if (l) delete l[h.id]; }); });
    if (keep) S.habits = S.habits.filter(h => !/orelha/i.test(h.title) || h === keep);
    S.challenges.forEach(c => {
      if (/^sem |lol|tiktok|detox|parar de|largar/i.test(c.title)) c.kind = 'detox'; else c.kind = 'melhorar';
      if (/hist[óo]ria.*pais|pais.*hist[óo]ria|beber.*[áa]gua|meta de [áa]gua/i.test(c.title)) c.arq = 1;
    });
  }
  if (!f.semLol) { f.semLol = 1; S.challenges.forEach(c => { if (/\blol\b|league of legends/i.test(c.title)) c.arq = 1; }); }
  if (!f.detox6) {
    f.detox6 = 1;
    S.challenges.forEach(c => {
      if (c.kind === 'detox' && /LoL|TikTok/i.test(c.title) && chDays(c) === 0 && !(c.slips || []).length) backfill(c, 6);
    });
  }
  if (!f.goalfocus1 && S.goals && S.goals.length) {
    f.goalfocus1 = 1;
    if (!S.goals.some(g => /mini/i.test(g.title))) S.goals.push({ id: uid(), title: 'Mini colchão', target: 1000, saved: 0, w: 1, day: 5 });
    if (!S.goals.some(g => /anel/i.test(g.title))) S.goals.push({ id: uid(), title: 'Anel de noivado', target: 3000, saved: 0, w: 1, day: 5 });
    const rk = g => /mini/i.test(g.title) ? 0 : /reserva|colch/i.test(g.title) ? 1 : /anel/i.test(g.title) ? 2 : /ps5/i.test(g.title) ? 3 : /cel|iphone/i.test(g.title) ? 4 : 3.5;
    S.goals = S.goals.map((g, i) => [g, i]).sort((a, b) => rk(a[0]) - rk(b[0]) || a[1] - b[1]).map(x => x[0]);
  }
  migrateStudyNov2026();
  migrateEnemNov2026();
  planoSeed();
  planoAjusteV2();
  migrateRotinaManhaNoite();
  migrateSextaSabado76();
  migrateEstudos17Nov();
  migrateQuintaRodizio();
  migrateNoiteUmaMateria();
  fixEnemTexto();
  migrateTrilhasOficina();
  planoAjusteV3();
  planoAjusteV4();
  planoAjusteV5();
  migrateSemCobrancaNoite();
  if (!S.flags.quartaConteudo) { S.flags.quartaConteudo = 1; S.schedule = S.schedule || {}; S.schedule[3] = quartaConteudo(S.schedule[3]); }
}
/* 20/11/2026 (v91): noite sem cobrança. Sai higiene/oração da noite e tudo do cachorro (passeio, remédio, orelha).
   Nada é apagado: missões vão para S.habitsArq, blocos viram tempo livre, lembretes ficam como concluídos. */
const SEM_COBRANCA = /cachorro|orelha|higiene e ora[çc][ãa]o da noite/i;
function migrateSemCobrancaNoite() {
  const f = S.flags; if (f.semCobranca1) return; f.semCobranca1 = 1;
  const sai = (S.habits || []).filter(h => h && SEM_COBRANCA.test(h.title || ''));
  if (sai.length) { S.habitsArq = (S.habitsArq || []).concat(sai.map(h => Object.assign({}, h, { arqEm: dkey() }))); S.habits = S.habits.filter(h => !sai.includes(h)); }
  Object.keys(S.schedule || {}).forEach(d => {
    (S.schedule[d] || []).forEach(x => {
      if (!x || !x.t) return;
      if (/^Tempo flex[íi]vel \(leitura, cachorro/i.test(x.t)) x.t = 'Tempo flexível (leitura ou o que precisar)';
      else if (/^Fim do expediente: livre ou cachorro/i.test(x.t)) x.t = 'Fim do expediente: livre';
      else if (/^Voltar, higiene e ora/i.test(x.t)) { x.t = 'Voltar para casa e descansar'; x.type = 'livre'; }
      else if (SEM_COBRANCA.test(x.t)) { x.t = 'Tempo livre'; x.type = 'livre'; delete x.study; }
    });
  });
  (S.reminders || []).forEach(r => { if (r && !r.done && /cachorro|orelha/i.test(r.title || '')) r.done = true; });
}
/* Roadmap 17/11/2026 (mentoria Daniel R. Campos): prioridade é ganhar dinheiro na área.
   Atualiza só os temas de estudo de seg a sex; mantém link, próximo passo, logs e horários. */
function migrateEstudos17Nov() {
  const f = S.flags;
  if (f.estudos17Nov) return;
  f.estudos17Nov = 1;
  const d = defaults();
  S.study = S.study || {};
  [1, 2, 3, 4, 5].forEach(day => {
    const cur = S.study[day] || {};
    S.study[day] = { ...d.study[day], ...(cur.link ? { link: cur.link } : {}), ...(cur.next ? { next: cur.next } : {}) };
  });
  S.tracks = S.tracks || [];
  if (!S.tracks.some(t => t.name === 'IA e Agentes')) S.tracks.push({ id: uid(), group: 'Formação principal', name: 'IA e Agentes', link: 'https://academy.claude.com', now: 'Claude Academy: Claude Code 101' });
  const en = S.tracks.find(t => /^ENEM/.test(t.name));
  if (en) en.now = 'Conhecimento, sem cobrança (~30 min): seg matemática, ter português, qua matemática, qui rodízio';
}
/* 17/11/2026 (2): quinta à noite é só o rodízio automático de natureza/humanas. */
function migrateQuintaRodizio() {
  const f = S.flags;
  if (f.quintaRodizio) return;
  f.quintaRodizio = 1;
  S.study = S.study || {};
  if (S.study[4]) S.study[4].night = 'Natureza ou Humanas (alterna)';
}
/* 17/11/2026 (3): uma matéria por noite, nunca duas juntas. */
function migrateNoiteUmaMateria() {
  const f = S.flags;
  if (f.noiteUma) return;
  f.noiteUma = 1;
  S.study = S.study || {};
  const n = { 1: 'Matemática (base, ~30 min)', 2: 'Português (base, ~30 min)', 3: 'Matemática (base, ~30 min)' };
  Object.entries(n).forEach(([d, t]) => { if (S.study[d]) S.study[d].night = t; });
}
/* 17/11/2026 (4): a trilha CC sai (Python e JS já estão nas outras trilhas; SQL e base de web ficam no Roadmap de Código). A Oficina entra como hobby. */
function migrateTrilhasOficina() {
  const f = S.flags; if (f.trilhasOficina) return; f.trilhasOficina = 1;
  S.tracks = (S.tracks || []).filter(t => !/Computação \(trilha CC\)/.test(t.name));
  if (!S.tracks.some(t => /^Oficina/.test(t.name))) S.tracks.push({ id: uid(), group: 'Hobby', name: 'Oficina (hardware e eletrônica)', link: '', now: '1º projeto: medidor de som com LEDs. Sem XP e sem prazo, aos poucos' });
}
function fixEnemTexto() {
  const f = S.flags; if (f.enemTxt2) return; f.enemTxt2 = 1;
  const en = (S.tracks || []).find(t => /^ENEM/.test(t.name));
  if (en && /matemática \+ português/.test(en.now || '')) en.now = 'Conhecimento, sem cobrança (~30 min): seg matemática, ter português, qua matemática, qui rodízio';
}
/* Mapa 10/11/2026: ENEM 2027 + trilha de Computação. Só acrescenta; não apaga nem reseta nada. */
function migrateEnemNov2026() {
  const f = S.flags;
  if (f.enemNov26) return;
  f.enemNov26 = 1;
  const cur = S.study && S.study[5];
  if (cur && cur.theme === 'Revisão e flashcards (60–90 min)') S.study[5] = { ...cur, theme: 'Revisão, flashcards e ENEM: diagnóstico nas sextas (60–90 min)', track: 'ENEM (diagnóstico e base)' };
  S.tracks = S.tracks || [];
  if (!S.tracks.some(t => /^ENEM/.test(t.name))) S.tracks.push({ id: uid(), group: 'Apoio', name: 'ENEM (diagnóstico e base)', link: '', now: 'Matemática básica (Prof. Ferretto) e leitura. Sem prova até mar/2027' });
  }
/* Plano 06/11/2026: migração conservadora. Mantém dados diários, conclusões, hábitos pessoais e horários personalizados. */
function migrateStudyNov2026() {
  const f = S.flags;
  if (f.estudosNov26) return;
  f.estudosNov26 = 1;
  const d = defaults();
  const oldThemes = {
    1: ['Front-end (Udemy: aula do professor do dia)', 'Front-end web (Udemy)'],
    2: ['Inglês (aula com o Claude)', 'Inglês'],
    3: ['Python (Curso em Vídeo, Guanabara)', 'Python (Guanabara)'],
    4: ['Produto, UX e UI', 'UI/UX e Product Design'],
    5: ['Fixação: flashcards, questões e diagnóstico'],
    6: ['Matemática (opcional)']
  };
  [1, 2, 3, 4, 5, 6].forEach(day => {
    const cur = S.study[day];
    if (!cur || oldThemes[day]?.includes(cur.theme)) S.study[day] = { ...d.study[day], ...(cur && cur.link ? { link: cur.link } : {}), ...(cur && cur.next ? { next: cur.next } : {}) };
  });
  if (!S.study[1] || !S.study[1].theme) S.study[1] = d.study[1];
  const satOld = (S.schedule[6] || []).some(x => /LinkedIn: criar e agendar os posts da semana/.test(x.t));
  if (satOld) S.schedule[6] = sat();
  [3, 4].forEach(day => {
    const blocks = S.schedule[day] || [];
    const t = day === 3 ? 'Matemática: 30 min (apoio)' : 'Português: 30 min (apoio)';
    if (!blocks.some(x => x.t === t)) {
      const free = blocks.find(x => x.s === '20:00' && x.e === '21:15' && x.type === 'livre');
      if (free) { free.s = '20:30'; blocks.push(b('20:00','20:30',t,'flex')); }
    }
  });
  const oldSatTitles = ['LinkedIn: criar e agendar os posts', 'YouTube ou ANIMAE: etapa de hoje'];
  const oldSat = S.habits.filter(h => oldSatTitles.includes(h.title) && Array.isArray(h.days) && h.days.join() === '6');
  oldSat.forEach(h => { h.days = []; });
  d.habits.filter(h => /^(Python: aula|Portfólio\/candidaturas)/.test(h.title)).forEach(h => {
    if (!S.habits.some(e => e.title === h.title)) S.habits.push(h);
  });
}
function backfill(c, n) {
  c.start = dkey(addD(new Date(), -n)); c.log = c.log || {};
  for (let i = n; i >= 1; i--) c.log[dkey(addD(new Date(), -i))] = 'ok';
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Não consegui salvar. Faça um backup agora.'); } if (S.settings.sync && S.settings.sync.on && S.settings.sync.key) { clearTimeout(syncT); syncT = setTimeout(() => doSync(true), 30000); } if (S.settings.sync && S.settings.sync.key) { clearTimeout(cloudT); cloudT = setTimeout(() => doBackup(true), 60000); } }

/* ---------- fotos (IndexedDB) ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('meudia_photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function idbPut(k, v) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbGet(k) { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('p').objectStore('p').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbDel(k) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').delete(k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function shrink(file, max = 1000) {
  const bmp = await createImageBitmap(file), s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .82));
}
const urlCache = {};
function hydratePhotos() {
  document.querySelectorAll('img[data-ph]').forEach(async el => {
    const id = el.dataset.ph;
    try { if (!urlCache[id]) { const bl = await idbGet(id); if (bl) urlCache[id] = URL.createObjectURL(bl); } if (urlCache[id]) el.src = urlCache[id]; } catch (e) { }
  });
}

/* ---------- helpers ---------- */
const sched = dow => { const fer = dow === new Date().getDay() && feriado(); if (fer) return [{ id: 'fer', s: '00:00', e: '23:59', t: `Feriado (${fer}): dia livre`, type: 'livre', virt: 1 }]; return [...(S.schedule[dow] || [])].sort((a, c) => tm(a.s) - tm(c.s)); };
const ferBanner = fer => `<div class="card ferd"><h2 class="px">${ic('sun')}<span>Feriado: ${esc(fer)}</span></h2><p>Hoje não tem nada para fazer. Sem tarefas, sem horários, sem cobrança. Descanse.</p><button class="btn sm ghost" data-a="semferiado">Vou trabalhar hoje</button></div>`;
const bt = (x, dow) => x.coren27 ? x.t : x.study === 2 ? `Estudo (noite): ${(S.study[dow] && S.study[dow].night) || 'base'}` : x.study ? `Estudo: ${(S.study[dow] && S.study[dow].theme) || 'tema do dia'}` : x.t;
const TL = { fixo: 'fixo', flex: 'flexível', livre: 'livre' };
const TLI = { fixo: 'pin', flex: 'sync', livre: 'cloud-sun' };
const ST = ['', 'done', 'partial', 'postponed', 'na'];
const SI = { '': '', done: 'check', partial: 'fill-half', postponed: 'forward', na: 'minus' };
const SL = { '': 'pendente', done: 'feito', partial: 'parcial', postponed: 'adiado', na: 'não se aplica' };
const WH = { m: 'Manhã', t: 'Tarde', n: 'Noite' };
function stOf(k, id) { return (S.log[k] && S.log[k][id]) || ''; }
function chDays(c) { return Object.keys(c.log).filter(k => c.log[k] === 'ok' && k >= c.start).length; }
function earned() {
  let p = 0;
  for (const k in S.log) for (const id in S.log[k]) if (S.log[k][id] === 'done') { const h = S.habits.find(x => x.id === id); if (h && h.pts) p++; }
  p += Object.values(S.studyLog).filter(x => x && x.done).length;
  p += S.workouts.length * 2;
  const g = num(S.settings.waterGoal); if (g > 0) p += Object.keys(S.water).filter(k => S.water[k] >= g).length;
  S.challenges.forEach(c => { p += Object.values(c.log).filter(v => v === 'ok').length + (c.rounds || 0) * 10; });
  p += (S.ideas.done || []).length;
  p += Object.keys((S.road && S.road.done) || {}).length * 3;
  p += Object.keys(S.hardDay || {}).filter(k => S.hardDay[k] && minDone(k)).length * 3;
  p += Object.values(S.pomo || {}).reduce((a, n) => a + Math.min(4, n), 0);
  p += Object.values((S.learn && S.learn.days) || {}).reduce((a, n) => a + Math.min(3, n), 0);
  Object.values(S.vida || {}).forEach(w => { p += Object.values(w.d || {}).filter(Boolean).length; });
  return p;
}
const coins = () => Math.max(0, earned() - S.spent.reduce((a, x) => a + x.cost, 0));
function pctWeek(ws) {
  const today = dkey(); let tot = 0, sc = 0;
  for (let i = 0; i < 7; i++) {
    const d = addD(ws, i), k = dkey(d); if (k > today) break;
    S.habits.forEach(h => { if (!h.days.includes(d.getDay()) || (S.hardDay[k] && !isMin(h))) return; const s = stOf(k, h.id); if (s === 'na') return; tot++; if (s === 'done') sc++; else if (s === 'partial') sc += .5; });
  }
  return tot ? Math.round(100 * sc / tot) : null;
}
const stBtn = (cls, icon, a, v, label) => `<button class="st ${cls}" data-a="${a}" ${v !== undefined ? `data-v="${v}"` : ''} aria-label="${esc(label)}">${icon ? ic(icon) : ''}</button>`;
const sec = (icon, title, right = '') => `<div class="row sp"><h3 class="px">${ic(icon)}<span>${title}</span></h3>${right}</div>`;

/* ---------- formulário em folha ---------- */
function form(title, fields, onSave, onDel) {
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog');
  const fh = f => {
    const v = f.value ?? '';
    if (f.type === 'select') return `<label>${f.label}</label><select name="${f.k}">${f.options.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
    if (f.type === 'textarea') return `<label>${f.label}</label><textarea name="${f.k}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>`;
    if (f.type === 'days') return `<label>${f.label}</label><div class="days">${DN.map((n, i) => `<label>${n}<input type="checkbox" name="${f.k}" value="${i}" ${(v || []).includes(i) ? 'checked' : ''}></label>`).join('')}</div>`;
    return `<label>${f.label}</label><input name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.type === 'number' ? 'inputmode="decimal" step="any"' : ''}>`;
  };
  m.innerHTML = `<form class="sheet"><h3 class="px">${title}</h3>${fields.map(fh).join('')}<div class="row act"><button type="button" class="btn ghost" data-x>Cancelar</button>${onDel ? '<button type="button" class="btn danger" data-del>Excluir</button>' : ''}<button class="btn">Salvar</button></div></form>`;
  document.body.appendChild(m);
  const f = m.querySelector('form');
  m.addEventListener('click', e => {
    if (e.target === m || e.target.dataset.x !== undefined) m.remove();
    if (e.target.dataset.del !== undefined && confirm('Excluir?')) { onDel(); m.remove(); save(); render(); }
  });
  f.addEventListener('submit', e => {
    e.preventDefault(); const v = {};
    fields.forEach(fl => { v[fl.k] = fl.type === 'days' ? [...f.querySelectorAll(`[name="${fl.k}"]:checked`)].map(x => +x.value) : f.elements[fl.k].value; });
    onSave(v); m.remove(); save(); render();
  });
}

/* ---------- Hoje ---------- */
function mRow(k, h) {
  const s = stOf(k, h.id);
  if (ui.hEdit) return `<div class="hab"><div class="t">${h.at ? `<span class="hr">${h.at}</span>` : ''}${esc(h.title)}</div>${ib('edit', 'Editar ' + h.title, 'edithab', h.id)}${ib('close', 'Tirar ' + h.title + ' de hoje', 'habskip', h.id, 'danger')}</div>`;
  return `<div class="hab"><div class="t">${h.at ? `<span class="hr">${h.at}</span>` : ''}${esc(h.title)}</div>${stBtn(s, SI[s], 'cyc', h.id, `${h.title}: ${SL[s]}. Toque para mudar`)}</div>`;
}
function waterCard(k) {
  const g = num(S.settings.waterGoal), ml = S.water[k] || 0, B = num(S.settings.bottle) || 1800, Cp = num(S.settings.cup) || 300;
  const on = g ? Math.min(10, Math.floor(ml / g * 10)) : 0;
  return `<div class="card slim">${sec('drop', 'Mana', `<b>${L(ml)}${g ? ' / ' + L(g) : ''} L</b>`)}<div class="segs">${[...Array(10)].map((_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>${g && ml >= g ? `<div class="mut">Meta batida!${S.settings.gamify ? ' +1 moeda' : ''}</div>` : ''}<div class="row wrap"><button class="btn sm" data-a="water" data-v="${Cp}">+ copo ${Cp}</button><button class="btn sm" data-a="water" data-v="${B}">+ garrafa ${L(B)} L</button><button class="btn sm ghost" data-a="water" data-v="${-Cp}" aria-label="Tirar ${Cp} ml">− ${Cp}</button></div></div>`;
}
function waterLine(k) {
  const g = num(S.settings.waterGoal), ml = S.water[k] || 0, Cp = num(S.settings.cup) || 300;
  return `<div class="card agua">${ic('drop')}<span class="grow"><b>${L(ml)}</b>${g ? ' de ' + L(g) : ''} L de água</span><button class="btn sm ghost" data-a="water" data-v="${-Cp}" aria-label="Desfazer um copo" ${ml ? '' : 'disabled'}>−</button><button class="btn sm" data-a="water" data-v="${Cp}">+ copo</button></div>`;
}
function chRow(c, k) {
  const n = Math.min(c.days, chDays(c)), done = c.log[k] === 'ok', fin = !!c.completedAt, started = c.start <= k, det = c.kind !== 'melhorar';
  let btns;
  if (fin) btns = `<div class="banner">${ic('trophy')}<span>Rodada de ${c.days} dias completa!${S.settings.gamify ? ' +10 moedas' : ''}</span></div><button class="btn full" data-a="chnew" data-v="${c.id}">Começar nova rodada</button>`;
  else if (!started) btns = `<div class="mut">A rodada recomeça amanhã. Sem drama.</div>`;
  else btns = `<div class="row"><button class="btn ${done ? 'ghost' : ''}" data-a="chok" data-v="${c.id}">${ic('check')}${done ? (det ? 'Limpo hoje ✓ (desfazer)' : 'Feito hoje ✓ (desfazer)') : (det ? 'Hoje estou limpo' : 'Feito hoje')}</button>${det ? `<button class="btn ghost sm" data-a="chslip" data-v="${c.id}">Escorreguei</button>` : ''}</div>`;
  if (ui.chEdit) return `<div class="ch"><div class="row sp"><div class="grow"><b>${esc(c.title)}</b><div class="mut">${n}/${c.days} dias · ${det ? 'detox' : 'melhorar'}</div></div>${ib('edit', 'Editar ' + c.title, 'editch', c.id)}${ib('close', 'Tirar ' + c.title + ' da lista', 'charq', c.id, 'danger')}</div></div>`;
  return `<div class="ch"><div class="row sp" data-a="editch" data-v="${c.id}" role="button" tabindex="0"><b>${esc(c.title)}</b><span class="mut">${n}/${c.days} dias${c.rounds ? ` · ${c.rounds} rodada(s)` : ''}</span></div><div class="sqs">${[...Array(c.days)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>${btns}</div>`;
}
const isMin = h => /^(Oração e agradecimento|Almoço|Banho e jantar)/.test(h.title);
const minHabs = dow => S.habits.filter(h => h.days.includes(dow) && isMin(h));
function minDone(k) { const hs = minHabs(new Date(k + 'T12:00').getDay()); return hs.length >= 3 && hs.every(h => stOf(k, h.id) === 'done'); }
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function petNext(p) { return p.last ? dkey(addD(new Date(p.last + 'T12:00'), +p.every || 15)) : ''; }
function petCard(k) {
  if (!S.pet || !S.pet.length) return '';
  return `<div class="card">${sec('heart', 'Cuidados dos cachorros', `<button class="btn sm ghost" data-a="addpet">${ic('plus')}Item</button>`)}${S.pet.map(p => { const nx = petNext(p), left = nx ? dayDiff(k, nx) : null, due = left === null || left <= 0; return `<div class="item"><div class="t" data-a="editpet" data-v="${p.id}" role="button" tabindex="0">${esc(p.title)}<div class="mut">A cada ${p.every} dias · ${p.last ? 'último ' + sd2(p.last) : 'sem registro'}${left === null ? '' : left > 0 ? ' · faltam ' + left + ' dia' + (left > 1 ? 's' : '') : left === 0 ? ' · é hoje' : ' · atrasado ' + (-left) + ' dia' + (left < -1 ? 's' : '')}</div></div><button class="btn sm ${due ? '' : 'ghost'}" data-a="petdone" data-v="${p.id}">${ic('check')}Fiz hoje</button></div>`; }).join('')}</div>`;
}
const acc = (key, title, right, body, def) => `<details class="card" data-w="${key}" ${(ui.open[key] !== undefined ? ui.open[key] : def) ? 'open' : ''}><summary><span class="px">${title}</span><span class="mut">${right || ''}</span></summary>${body}</details>`;
function icsSig() { return JSON.stringify([S.habits.filter(h => h.at).map(h => [h.title, h.at, h.days]), S.pet, S.bills.map(b => [b.title, b.day, b.amount]), S.planDays || {}, S.goals.map(g => [g.title, num(g.target) > num(g.saved)]), payNth()]); }
/* Saturday log: Python stays fixed; portfolio/ANIMAE is chosen on the day. */
function saturdayCard() {
  const k = dkey(), day = new Date().getDay();
  if (day !== 6 || (k >= '2026-12-18' && k <= '2027-03-07')) return '';
  const log = (S.saturdayLog || {})[k] || {}, choice = log.focus || 'portfolio';
  const opts = [['portfolio','Portfólio'],['pim','Projeto / PIM']];
  const status = (log.pythonDone ? 'Python feito' : 'Python pendente') + ' · ' + (log.focusDone ? 'segundo bloco feito' : 'segundo bloco pendente');
  const history = Object.entries(S.saturdayLog || {}).filter(([date, v]) => date !== k && (v.pythonDone || v.focusDone)).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,4);
  return `<div class="card"><div class="row sp"><h3 class="px">${ic('book-open')}<span>Meu sábado · 09h–12h</span></h3><span class="mut">Sem obrigação de fazer tudo</span></div>
<div class="mut">09h–10h · Python Guanabara, toda semana</div>
<button class="btn ${log.pythonDone ? '' : 'ghost'} full" data-a="satpython">${ic(log.pythonDone ? 'check' : 'book-open')}${log.pythonDone ? 'Python concluído · desfazer' : 'Marcar Python como feito'}</button>
<div class="grp">10h15–11h45 · O que você escolheu hoje?</div>
<div class="chips">${opts.map(([id,label])=>`<button class="chip ${choice===id?'on':''}" data-a="satfocus" data-v="${id}" aria-pressed="${choice===id}">${label}</button>`).join('')}</div>
<button class="btn ${log.focusDone ? '' : 'ghost'} full" data-a="satfocusdone">${ic(log.focusDone ? 'check' : 'flag')}${log.focusDone ? 'Bloco concluído · desfazer' : 'Marcar '+(choice==='pim'?'PIM':'portfólio')+' como feito'}</button>
<label>O que fiz hoje? (opcional)</label><textarea data-c="satnote" rows="2" placeholder="Uma aula, um exercício, uma entrega…">${esc(log.note || '')}</textarea>
<div class="mut">${status}. Salvo no Meu Dia. Com sincronização ativada, entra no resumo diário do Notion.</div>
<button class="btn sm ghost" data-a="satsync">${ic('sync')}Enviar registro ao Notion</button>
${history.length ? '<div class="grp">Últimos sábados</div>'+history.map(([date,v])=>`<div class="mut">${date.split('-').reverse().join('/')} · ${v.pythonDone?'Python ✓':'Python —'} · ${v.focusDone?(v.focus==='pim'?'PIM ✓':'Portfólio ✓'):'Segundo bloco —'}</div>`).join('') : ''}
</div>`;
}
/* ---------- HOME SIMPLES (modo foco): 3 blocos, sem contagem, sem avisos ---------- */
const FOCO = () => S.settings.foco !== false;
const FDEF = [{ id: 'est', t: 'Estudo', w: 'm' }, { id: 'trab', t: 'Trabalho', w: 't' }, { id: 'trn', t: 'Treino', w: 'n' }];
const FW = [['m', 'Manhã'], ['t', 'Tarde'], ['n', 'Noite']];
const focoItems = () => (S.focoItems && S.focoItems.length ? S.focoItems : FDEF).map(x => x.w ? x : Object.assign({}, x, { w: (FDEF.find(d => d.id === x.id) || {}).w || 'm' }));
const focoDone = (it, k) => !!((S.focoLog && S.focoLog[k] || {})[it.id]) || (it.id === 'est' && !!(S.studyLog[k] || {}).done) || (it.id === 'trn' && typeof trDone === 'function' && trDone(k).length > 0);
/* ---------- Cuidar de mim (v82): humor em 1 toque, dia difícil, respirar, esvaziar a cabeça ---------- */
const MOODS = [['mood-sad', 1, 'Muito mal'], ['mood-sad', 2, 'Mal'], ['mood-neutral', 3, 'Ok'], ['mood-happy', 4, 'Bem'], ['mood-happy', 5, 'Muito bem']];
function cuidarCard(k, simples) {
  const md = S.mood[k] || {}, hard = !!S.hardDay[k], dump = S.dump || [], hr = new Date().getHours();
  const moodRow = `<div class="chips mrow">${MOODS.map(([i, v, l]) => `<button class="chip ${md.m === v ? 'on' : ''}" data-a="mood" data-v="m" data-w="${v}" aria-label="${l}">${ic(i)}${v}</button>`).join('')}</div>`;
  const low = md.m && md.m <= 2 ? `<div class="banner">${ic('heart')}<span>Dia pesado, tudo bem sentir isso. ${hard ? '' : 'Que tal ligar o Dia difícil e fazer só o mínimo? '} Se piorar muito, fale com alguém ou ligue 188 (CVV).</span></div>` : '';
  const acts = `<div class="row wrap"><button class="chip ${hard ? 'on' : ''}" data-a="hard" aria-pressed="${hard}">${ic('shield')}Dia difícil</button><button class="chip" data-a="respirar">${ic('heart')}Respirar 1 min</button></div>`;
  const dumpBody = `<div class="mut">Escreveu aqui, pode soltar da cabeça. Quando resolver (ou perceber que não depende de você), toque no X.</div><input data-c="dumpadd" placeholder="O que está pesando? (Enter para guardar)" enterkeyhint="done">${dump.map(d => `<div class="row sp dumpi"><span class="grow">${esc(d.t)}</span><span class="mut">${sd2(d.d)}</span>${ib('close', 'Soltar: ' + d.t, 'dumpdel', d.id)}</div>`).join('')}`;
  const dumpAcc = `<details class="dumpbox" data-w="dump" ${(ui.open.dump !== undefined ? ui.open.dump : hr >= 20) ? 'open' : ''}><summary><b>Esvaziar a cabeça</b><span class="mut">${dump.length ? dump.length + ' guardado(s)' : 'antes de dormir'}</span></summary>${dumpBody}</details>`;
  const good = `<input data-c="mgood" value="${esc(md.good)}" placeholder="1 coisa boa de hoje (opcional)">`;
  if (simples) return `<div class="card cuidar"><h2 class="px">${ic('heart')}<span>Como estou</span></h2>${moodRow}${low}${acts}${dumpAcc}</div>`;
  return `<div class="card cuidar"><div class="row sp"><h3 class="px">${ic('heart')}<span>Cuidar de mim</span></h3><span class="mut">privado</span></div><div class="mut">Como você está agora?</div>${moodRow}${low}${acts}${dumpAcc}${good}</div>`;
}
function respirar() {
  const m = document.createElement('div'); m.className = 'modal breath'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Respirar 1 minuto');
  m.innerHTML = `<div class="sheet center"><h3 class="px">Respirar 1 min</h3><div class="bcirc" aria-hidden="true"></div><div class="h2" data-bt aria-live="polite">Puxe o ar…</div><div class="mut" data-bc>5 ciclos · solte os ombros</div><button class="btn ghost" data-x>Parar</button></div>`;
  document.body.appendChild(m);
  const steps = [['Puxe o ar…', 4000], ['Segure…', 2000], ['Solte devagar…', 6000]];
  let i = 0, c = 0, t = null; const bt = m.querySelector('[data-bt]'), bc = m.querySelector('[data-bc]');
  const end = () => { clearTimeout(t); m.remove(); };
  const tick = () => { const [txt, ms] = steps[i]; bt.textContent = txt; t = setTimeout(() => { i = (i + 1) % 3; if (i === 0) { c++; bc.textContent = `${5 - c} ciclo(s) restante(s)`; } if (c >= 5) { bt.textContent = 'Pronto. Volte devagar.'; bc.textContent = ''; m.querySelector('.bcirc').style.animation = 'none'; t = setTimeout(end, 2500); return; } tick(); }, ms); };
  tick();
  m.addEventListener('click', e => { if (e.target === m || e.target.dataset.x !== undefined) end(); });
}
function vFoco() {
  const k = dkey(), ed = !!ui.focoEdit, fer = feriado(k), items = focoItems().filter(x => ed || ((!fer || x.id !== 'trab') && !(x.id === 'est' && dkey() < '2027-01-04' && dkey() >= '2026-12-18') && !(x.id === 'est' && dkey() >= '2027-01-04' && dkey() <= '2027-03-07' && new Date().getDay() === 0)));
  if (S.settings.sync && S.settings.sync.key) setTimeout(() => roadFetch(false), 0);
  const pr = S.prios[k] || [{}, {}, {}], prN = Math.min(3, 1 + pr.filter(p => p && p.t).length), pst = i => { const p = pr[i] || {}; return p.s || (p.d ? 'done' : ''); };
  const prios = `<div class="grp">Uma coisa que não pode faltar</div>${[0, 1, 2].filter(i => i < prN).map(i => { const s = pst(i); return `<div class="pri"><button class="st ${s === 'done' ? 'done' : s === 'no' ? 'no' : ''}" data-a="prcyc" data-v="${i}" aria-label="Prioridade ${i + 1}">${s === 'done' ? ic('check') : s === 'no' ? ic('close') : ''}</button><input type="text" data-c="pt" data-v="${i}" value="${esc(pr[i] && pr[i].t)}" placeholder="Opcional"></div>`; }).join('')}`;
  const tile = it => { const d = focoDone(it, k); return `<div class="ftile ${d ? 'done' : ''}"><button class="fmain" data-a="focot" data-v="${esc(it.id)}" aria-pressed="${d}"><span class="fck">${d ? ic('check') : ''}</span><span class="ftx">${esc(it.t)}</span></button>${ed ? `<button class="chip sm" data-a="focomv" data-v="${esc(it.id)}" aria-label="Mudar período de ${esc(it.t)}">${FW.find(x => x[0] === it.w)[1]}</button><button class="chip sm" data-a="focoren" data-v="${esc(it.id)}" aria-label="Renomear ${esc(it.t)}">${ic('edit')}</button><button class="chip sm" data-a="focodel" data-v="${esc(it.id)}" aria-label="Remover ${esc(it.t)}">${ic('trash')}</button>` : ''}</div>`; };
  const hr = new Date().getHours(), cur = hr < 12 ? 'm' : hr < 18 ? 't' : 'n';
  const blocks = FW.map(([w, nm]) => { const l = items.filter(x => x.w === w); if (!l.length && !ed) return ''; return `<div class="card fper ${w === cur ? 'now' : ''}"><div class="row sp"><h3 class="px">${nm}</h3>${w === cur ? '<span class="mut">agora</span>' : ''}</div>${l.map(tile).join('') || '<div class="mut">Nada aqui.</div>'}${ed ? `<button class="btn sm ghost" data-a="focoadd" data-v="${w}">${ic('plus')}Adicionar em ${nm}</button>` : ''}</div>`; }).join('');
  if (ed) return blocks + `<div class="row"><button class="btn full" data-a="focoed">Pronto</button></div>`;
  const hard = !!S.hardDay[k], care = cuidarCard(k, true);
  const mais = `<details class="maisbox" data-w="maishoje" ${ui.open.maishoje ? 'open' : ''}><summary>Mais opções</summary>${prios}${care}<div class="row wrap"><button class="chip" data-a="remadd">${ic('bell')}Novo lembrete</button><button class="chip" data-a="focoed">Editar o dia</button></div></details>`;
  if (hard) return `<div class="banner">${ic('shield')}<span>Hoje vale o mínimo. Beba água e cuide de você. O resto fica para outro dia, sem dívida.</span></div>` + waterLine(k) + mais;
  return diaCard(k, focoItems()) + waterLine(k) + mais;
}
function vHoje() {
  const seg = homeModeNav() + (ui.hv === 'semana' || FOCO() ? '' : diaCard(dkey(), []));
  if (ui.hv === 'semana') return seg + vAgenda();
  if (FOCO()) return seg + vFoco();
  { const fer = feriado(); if (fer) return seg + ferBanner(fer); }
  const n = new Date(), k = dkey(n), dow = n.getDay(), hard = !!S.hardDay[k], mins = n.getHours() * 60 + n.getMinutes();
  const bl = sched(dow), cur = bl.find(x => tm(x.s) <= mins && mins < tm(x.e)), nxt = bl.find(x => tm(x.s) > mins);
  const st = S.study[dow] || {}, sl = S.studyLog[k] || {};
  const pr = S.prios[k] || [{}, {}, {}];
  const skip = (S.skipHoje || {})[k] || [], habs = S.habits.filter(h => h.days.includes(dow) && (!hard || isMin(h)) && !skip.includes(h.id));
  let out = seg + saturdayCard();
  /* 1) Prioridades: sempre no topo */
  const pst = i => { const p = pr[i] || {}; return p.s || (p.d ? 'done' : ''); };
  const pdone = [0, 1, 2].filter(i => pst(i) === 'done').length;
  out += `<div class="card"><div class="row sp"><h3 class="px">${ic('bullseye')}<span>Prioridades</span></h3><span class="mut">${pdone}/3 feitas</span></div>${[0, 1, 2].map(i => { const s = pst(i); return `<div class="pri"><button class="st ${s === 'done' ? 'done' : s === 'no' ? 'no' : ''}" data-a="prcyc" data-v="${i}" aria-label="Prioridade ${i + 1}: ${s === 'done' ? 'feita' : s === 'no' ? 'não feita' : 'pendente'}. Toque para mudar">${s === 'done' ? ic('check') : s === 'no' ? ic('close') : ''}</button><input type="text" data-c="pt" data-v="${i}" value="${esc(pr[i] && pr[i].t)}" placeholder="Prioridade ${i + 1}"></div>`; }).join('')}<div class="mut">Toque no quadrado: feito, não fiz, vazio.</div></div>`;
  out += healthHomeCard(k) + waterCard(k) + trTodayCard();
  if (!S.settings.welcomed) out += `<div class="card"><h3 class="px">${ic('mood-happy')}<span>Oi!</span></h3><p class="mut">Tudo fica salvo só neste iPhone. Toque no quadrado para marcar: vazio = pendente, check = feito, meio = parcial, seta = adiado, traço = não se aplica. Moedas vêm de missões, treino, água, estudo e desafios; você troca na Loja (Mais, Loja). Nada vira dívida. Faça backup nos ajustes (ícone no topo).</p><button class="btn sm" data-a="welcome">Entendi</button></div>`;
  /* 2) Agora */
  out += `<div class="card slim"><div class="row sp"><div class="grow">${cur ? `<div class="mut">Agora · ${cur.s}–${cur.e}</div><b>${esc(bt(cur, dow))}</b>` : `<div class="mut">Agora</div><b>Nenhum bloco neste horário</b>`}${nxt ? `<div class="mut">Depois: ${nxt.s} · ${esc(bt(nxt, dow))}</div>` : ''}</div><button class="chip ${hard ? 'on' : ''}" data-a="hard" aria-pressed="${hard}">${ic('shield')}Dia difícil</button></div></div>`;
  if (hard) { const mh = minHabs(dow), md3 = mh.filter(h => stOf(k, h.id) === 'done').length; out += `<div class="banner">${ic('info-box')}<span>${mh.length >= 3 && md3 === mh.length ? 'Dia salvo. Você fez o mínimo e isso conta (+3 moedas). O resto fica para outro dia.' : `Dia difícil: só 3 coisas hoje (${md3}/${mh.length || 3}): orar, almoçar e jantar. O resto fica para outro dia, sem dívida.`}</span></div>`; }
  /* 3) Missões em accordion */
  ['m', 't', 'n'].forEach(w => {
    let items = habs.filter(h => h.when === w).map(h => ({ o: h.ord ?? 50, h }));
    if (w === 'm' && !hard && ((dow >= 1 && dow <= 5) || (st.theme && dow === 6 && (k < '2026-12-18' || k > '2027-03-07')))) items.push({ o: 3, study: 1 });
    if (!items.length) return;
    items.sort((a, c) => ((a.h ? a.h.at : '06:00') ? tm(a.h ? a.h.at : '06:00') : 5000 + a.o) - ((c.h ? c.h.at : '06:00') ? tm(c.h ? c.h.at : '06:00') : 5000 + c.o));
    const done = items.filter(i => i.study ? sl.done : stOf(k, i.h.id) === 'done').length;
    const hr = n.getHours(), curW = hr < 12 ? 'm' : hr < 18 ? 't' : 'n';
    out += acc(w, WH[w], `${done}/${items.length}`, `${w === 'm' ? '<div class="mut">Ordem: oração, cama, estudo, leitura e café.</div>' : ''}${items.map(i => i.study ? `<div class="hab"><div class="t"><span class="hr">06:00</span><b>Estudo:</b> ${esc(st.theme || '—')}${st.next ? `<div class="mut">Próxima ação: ${esc(st.next)}</div>` : ''}${st.link ? `<a href="${esc(st.link)}" target="_blank" rel="noopener">Abrir material</a>` : ''}${pomoMini()}</div>${stBtn(sl.done ? 'done' : '', sl.done ? 'check' : '', 'studydone', undefined, 'Estudo de hoje')}</div>` : mRow(k, i.h)).join('')}<div class="row wrap hedit"><button class="btn sm ghost" data-a="addhabw" data-v="${w}">${ic('plus')}Adicionar</button><button class="btn sm ${ui.hEdit ? '' : 'ghost'}" data-a="hedit" aria-pressed="${!!ui.hEdit}">${ic(ui.hEdit ? 'check' : 'edit')}${ui.hEdit ? 'Pronto' : 'Editar lista'}</button></div>`, w === curW);
  });
  if (!hard) {
    out += guard27Card() + roadCard();
    const act = S.challenges.filter(c => !c.arq && (!c.completedAt || c.log[k]));
    out += acc('des', 'Desafios', `${act.filter(c => c.log[k] === 'ok').length}/${act.length} hoje`, `${act.map(c => chRow(c, k)).join('') || '<div class="mut">Sem desafios ativos.</div>'}<div class="row wrap hedit"><button class="btn sm ghost" data-a="addch" data-v="">${ic('plus')}Adicionar</button><button class="btn sm ${ui.chEdit ? '' : 'ghost'}" data-a="chedit" aria-pressed="${!!ui.chEdit}">${ic(ui.chEdit ? 'check' : 'edit')}${ui.chEdit ? 'Pronto' : 'Editar lista'}</button></div>`, false);
  }
  out += cuidarCard(k);
  return out;
}

/* ---------- Agenda (Hoje, Semana) ---------- */
function vAgenda() {
  const d = ui.ad ?? new Date().getDay(), today = new Date(), mins = today.getHours() * 60 + today.getMinutes();
  let out = `<div class="chips seg dias">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="chip ${i === d ? 'on' : ''}" data-a="aday" data-v="${i}" aria-pressed="${i === d}">${DN[i]}</button>`).join('')}</div>`;
  out += `<div class="card">${sec('calendar-week', DF[d], `<button class="btn sm" data-a="addblk" data-v="${d}">${ic('plus')}Bloco</button>`)}<div class="mut">Fixo, flexível ou livre. Toque no bloco para reagendar ou editar. Nada vira dívida.${S.settings.college ? ' Modo faculdade ligado.' : ''}</div>`;
  out += sched(d).map(x => { if (x.virt) return `<div class="blk now"><div class="tm">dia todo</div><div class="t">${esc(x.t)}</div><span class="badge livre">${ic(TLI.livre)}${TL.livre}</span></div>`; const now = d === today.getDay() && tm(x.s) <= mins && mins < tm(x.e); return `<div class="blk ${now ? 'now' : ''}" data-a="editblk" data-v="${x.id}" data-w="${d}" role="button" tabindex="0"><div class="tm">${x.s}–${x.e}</div><div class="t">${esc(bt(x, d))}${x.opt ? ' <span class="mut">(opcional)</span>' : ''}</div><span class="badge ${x.type}">${ic(TLI[x.type])}${TL[x.type]}</span></div>`; }).join('');
  out += `</div><div class="card"><h3 class="px">Consultas</h3><div class="mut">Para consulta, adicione um bloco fixo no dia e reduza um bloco opcional.</div></div>`;
  return out;
}
const blkFields = x => [
  { k: 't', label: 'Título', value: x.t }, { k: 's', label: 'Início', type: 'time', value: x.s }, { k: 'e', label: 'Fim', type: 'time', value: x.e },
  { k: 'type', label: 'Tipo', type: 'select', value: x.type, options: [['fixo', 'Compromisso fixo'], ['flex', 'Bloco flexível'], ['livre', 'Tempo livre']] }
];

/* ---------- Estudos ---------- */
function vEstudos() { return vConcurso(); }
function planoFoco() {
  const today = new Date().getDay(), k = dkey(), sl = S.studyLog[k] || {}, st = S.study[today] || {}, sy = (S.settings && S.settings.sync) || {};
  const pr = (S.prios[k] || []).map(p => p && p.t).filter(Boolean);
  const nx = typeof planoProximo === 'function' ? planoProximo() : null;
  const manha = today >= 1 && today <= 5, noite = today >= 1 && today <= 4;
  const ln = (lbl, tema, done, act) => `<div class="row sp" style="gap:8px"><div class="grow"><div class="mut">${lbl}</div><b>${esc(tema || '—')}</b></div>${act ? `<button class="chip ${done ? 'on' : ''}" data-a="${act}" aria-pressed="${!!done}">${done ? 'Feito' : 'Marcar'}</button>` : ''}</div>`;
  const hr = new Date().getHours(), passo = (() => {
    if (manha && !sl.done && hr < 12) return 'Bloco da manhã: ' + (st.theme || 'tema do dia');
    if (noite && !sl.night && hr < 22) return 'Bloco da noite às 20h: ' + ((today === 4 && /alterna/.test(st.night || '') && typeof planoRodizio === 'function') ? (st.night || '').replace(/Natureza ou Humanas \(alterna\)/, planoRodizio().materia) : (st.night || 'ENEM base'));
    if (today === 6 && !sl.done) return 'Janela das 09h às 12h: ' + (st.theme || 'Python e portfólio');
    return 'Nada pendente nos blocos de hoje. Descanse e proteja o sono.';
  })();
  let b = `<div class="banner">${ic('info-box')}<span><b>Próximo passo:</b> ${esc(passo)}</span></div>`;
  if (manha) b += ln('Manhã · 06h', st.theme, sl.done, 'studydone');
  if (noite) b += ln('Noite · 20h', (today === 4 && /alterna/.test(st.night || '') && typeof planoRodizio === 'function') ? (st.night || '').replace(/Natureza ou Humanas \(alterna\)/, 'Natureza ou Humanas: ' + planoRodizio().materia) : st.night, sl.night, 'nightdone');
  if (today === 5) b += `<div class="mut">Sexta à noite é livre (Nayara).</div>`;
  if (today === 6) b += ln('Sábado · 09h às 12h', st.theme, sl.done, 'studydone');
  if (today === 0) b += `<div class="mut">Domingo: igreja e descanso. Soft skills só se der vontade (20–30 min).</div>`;
  b += pr.length ? `<div class="grp">Prioridades de hoje</div>${pr.map(t => `<div class="mut">• ${esc(t)}</div>`).join('')}` : `<div class="mut">Sem prioridades escolhidas hoje. Defina 3 na aba Hoje.</div>`;
  if (nx) b += `<div class="grp">Próximo marco</div><div class="mut">${esc(nx.title)} · ${nx.dias === 0 ? 'hoje' : nx.dias === 1 ? 'amanhã' : 'em ' + nx.dias + ' dias'} (${esc(nx.date.slice(8, 10) + '/' + nx.date.slice(5, 7))})</div>`;
  b += `<div class="mut">${sy.on && sy.key ? 'Notion: envio ligado' + (sy.last ? ' · último ' + esc(String(sy.last).slice(0, 16).replace('T', ' ')) : ' · ainda sem envio') : 'Notion: envio desligado (ligue em Ajustes, ícone no topo)'}</div>`;
  return `<div class="card">${sec('bullseye', 'Em foco hoje')}${b}</div>`;
}
function vPlano() {
  const today = new Date().getDay(), d = ui.sd ?? today, st = S.study[d] || { theme: '', track: '', link: '', next: '', night: '' }, k = dkey(), sl = S.studyLog[k] || {};
  const isWk = d >= 1 && d <= 5, hasNight = d >= 1 && d <= 4;
  let out = planoFoco();
  out += `<div class="chips seg dias">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button class="chip ${i === d ? 'on' : ''}" data-a="sday" data-v="${i}" aria-pressed="${i === d}">${DN[i]}${i === today ? ' •' : ''}</button>`).join('')}</div>`;
  out += `<div class="card"><h3 class="px">${DF[d]}${d === today ? ' · hoje' : ''}</h3>`;
  if (isWk) out += `<div class="grp">Manhã · 06h às 07h</div>`;
  else if (d === 6) out += `<div class="grp">Sábado · janela das 09h às 12h</div>`;
  else out += `<div class="grp">Domingo · opcional</div>`;
  out += `<label>${isWk ? 'Tema da manhã' : 'Tema do dia'}</label><input data-c="sth" value="${esc(st.theme)}" placeholder="Ex.: Front-end (Udemy)">
<label>Trilha</label><select data-c="str">${['', ...S.tracks.map(t => t.name)].map(n => `<option ${n === st.track ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
<label>Próxima ação</label><textarea data-c="snx" placeholder="O que fazer no próximo bloco">${esc(st.next)}</textarea>
<label>Link do material (Notion, vídeo, curso)</label><input data-c="sln" type="url" value="${esc(st.link)}" placeholder="https://…">
${st.link ? `<a href="${esc(st.link)}" target="_blank" rel="noopener">${ic('external-link')}Abrir material</a>` : ''}`;
  if (d === today && d !== 0) out += `<button class="btn full" data-a="studydone">${ic('check')}${sl.done ? 'Bloco da manhã feito (desfazer)' : 'Marcar bloco da manhã como feito'}</button>`;
  if (hasNight) {
    out += `<div class="grp">Noite · 20h às 21h (ENEM)</div><label>Tema da noite</label><input data-c="stn" value="${esc(st.night || '')}" placeholder="Ex.: Matemática básica">`;
    if (d === 4 && typeof planoRodizio === 'function') out += `<div class="mut">Esta semana: ${esc(planoRodizio().materia)}</div>`;
    if (d === today) out += `<button class="btn full" data-a="nightdone">${ic('check')}${sl.night ? 'Bloco da noite feito (desfazer)' : 'Marcar bloco da noite como feito'}</button>`;
  }
  if (d === 5) out += `<div class="grp">Noite</div><div class="mut">Livre. Sexta à noite é da Nayara.</div>`;
  out += `</div>`;
  if (d === 6 && today === 6) out += saturdayCard();
  out += planoCard();
  if (typeof vidaCard === 'function') out += vidaCard();
  if (typeof arvoreCard === 'function') out += arvoreCard();
  out += roadCard();
  out += estudoSemana();
  out += histCard();
  const groups = {}; S.tracks.forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
  out += `<div class="card">${sec('list', 'Trilhas', `<button class="btn sm ghost" data-a="addtrack">${ic('plus')}Trilha</button>`)}<div class="mut">UI/UX e Product Design é a formação principal. Programação é complementar. Curiosidade é hobby: fica em Mais, Explorar, sem tarefa.</div>`;
  for (const g in groups) out += `<div class="grp">${esc(g)}</div>` + groups[g].map(t => `<div class="item"><div class="t"><b>${esc(t.name)}</b>${t.now ? `<div class="mut">Aula atual: ${esc(t.now)}</div>` : ''}</div>${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener">abrir</a>` : ''}${ib('edit', 'Editar trilha', 'edittrack', t.id)}</div>`).join('');
  return out + `</div>`;
}
/* ---------- Corpo ---------- */
function lastSet(name) {
  const ws = [...S.workouts].filter(w => w.sets).sort((a, c) => c.date.localeCompare(a.date));
  for (const w of ws) { const s = w.sets.filter(x => x.ex.toLowerCase() === name.toLowerCase()); if (s.length) return s[s.length - 1]; }
  return null;
}
function vCorpo() {
  let out = '';
  const trOn = S.tr && S.tr.cur;
  if (!S.session && !trOn) out += `<div class="chips seg">${[['saude','heart','Resumo'], ['treino', 'human-run', 'Treino'], ['dieta', 'coffee', 'Dieta'], ['metas', 'scale', 'Evolução']].map(([i, c, l]) => `<button class="chip ${ui.corpo === i ? 'on' : ''}" data-a="ctab" data-v="${i}">${ic(c)}${l}</button>`).join('')}</div>`;
  if (ui.flash) { out += `<div class="banner">${ic('info-box')}<span>${esc(ui.flash)}</span></div>`; ui.flash = ''; }
  if (S.session) return out + vSessao();
  if (trOn) return out + vTreino();
  if (ui.corpo === 'saude') return out + healthHomeCard(dkey(),true);
  return out + (ui.corpo === 'treino' ? vTreino() : ui.corpo === 'dieta' ? vDieta() : vMetas());
}
function progressOf() {
  const by = {};
  [...S.workouts].filter(w => w.sets).sort((a, c) => a.date.localeCompare(c.date)).forEach(w => {
    const m = {}; w.sets.forEach(s => { if (num(s.kg) > (m[s.ex] || 0)) m[s.ex] = num(s.kg); });
    for (const e in m) (by[e] = by[e] || []).push({ d: w.date, kg: m[e] });
  });
  return by;
}
const PHASES = ['Fase 1 · Adaptação: aprenda os movimentos, carga leve, sobrando 3 repetições.', 'Fase 2 · Base: 3 a 4 séries, suba a carga quando completar todas as repetições.', 'Fase 3 · Progressão: 4 séries nos principais e carga subindo aos poucos.'];
function topReps(r) { const m = String(r).match(/(\d+)\D*$/); return /s\b/.test(String(r)) ? 0 : (m ? +m[1] : 0); }
function suggestKg(ex) {
  const ws = [...S.workouts].filter(w => w.sets).sort((a, c) => c.date.localeCompare(a.date));
  for (const w of ws) {
    const sets = w.sets.filter(x => x.ex.toLowerCase() === ex.name.toLowerCase()); if (!sets.length) continue;
    const top = topReps(ex.reps), kg = Math.max(...sets.map(x => num(x.kg)));
    if (top && kg > 0 && sets.length >= ex.sets && sets.every(x => num(x.reps) >= top)) return kg + 2.5;
    return null;
  }
  return null;
}
function vTreino() {
  const tr = trMain(); if (S.tr && S.tr.cur) return tr; /* durante o treino, só o treino na tela */
  let out = '';
  out += `<div class="card"><div class="row sp"><div class="mut">Seus modelos antigos continuam aqui, para treino livre.</div><button class="btn sm ghost" data-a="addplan">${ic('plus')}Modelo</button></div></div>`;
  out += S.plans.map(p => `<div class="card"><h3 class="px">${esc(p.name)}</h3><div class="mut">${p.ex.map(e => esc(e.name)).join(' · ')}</div><div class="row"><button class="btn" data-a="startplan" data-v="${p.id}">${ic('play')}Começar</button>${ib('edit', 'Editar treino', 'editplan', p.id)}</div></div>`).join('');
  const pg = progressOf(), names = Object.keys(pg).filter(n => pg[n].length);
  out += `<div class="card">${sec('trending-up', 'Evolução da carga')}${names.map(n => { const a = pg[n], f = a[0].kg, l = a[a.length - 1].kg, mx = Math.max(...a.map(x => x.kg), 1); return `<div class="ev"><div class="row sp"><b>${esc(n)}</b><span class="mut">${f} → ${l} kg${l > f ? ' ▲' : ''}</span></div><div class="mini">${a.slice(-8).map(x => `<i style="height:${Math.max(8, x.kg / mx * 100)}%"></i>`).join('')}</div></div>`; }).join('') || '<div class="mut">Faça treinos guiados e registre a carga: aqui você vê a evolução de cada exercício.</div>'}</div>`;
  out += `<div class="card">${sec('list', 'Histórico', `<button class="btn sm ghost" data-a="addwk">${ic('plus')}Manual</button>`)}${[...S.workouts].sort((a, c) => c.date.localeCompare(a.date)).slice(0, 10).map(w => `<div class="item" data-a="editwk" data-v="${w.id}" role="button" tabindex="0"><div class="t"><b>${esc(w.name || 'Treino')}</b> <span class="mut">${sd2(w.date)}${w.dur ? ' · ' + esc(w.dur) + ' min' : ''}</span><div class="mut pre">${esc(w.notes)}</div></div></div>`).join('') || '<div class="mut">Nenhum treino ainda.</div>'}</div>`;
  return tr + `<details class="card" data-w="trold" ${ui.open.trold ? 'open' : ''}><summary><span class="px">${ic('list')}<span>Histórico e treinos livres</span></span><span class="mut">${S.workouts.length}</span></summary><div class="col">${out.replace(/class="card"/g, 'class="sub"')}</div></details>`;
}
function vSessao() {
  const s = S.session, ex = s.ex[s.i];
  const prev = lastSet(ex.name), last = s.done.filter(x => x.ex === ex.name).slice(-1)[0], sg = suggestKg(ex), pre = last || (sg ? { kg: sg, reps: '' } : prev) || {};
  const resting = s.restEnd && s.restEnd > Date.now();
  let out = `<div class="card"><div class="row sp"><span class="mut">${esc(s.name)} · <span id="elap">0:00</span></span><span class="mut">exercício ${s.i + 1}/${s.ex.length}</span></div><div class="bar"><i style="width:${Math.round(s.i / s.ex.length * 100)}%"></i></div>
<h2 class="px">${esc(ex.name)}</h2><div>Série <b>${s.set}</b> de ${ex.sets} · alvo ${esc(ex.reps)} · descanso ${ex.rest}s</div>
${sg && !last ? `<div class="banner">${ic('trending-up')}<span>Você completou tudo da última vez. Sugestão: tente ${r1(sg)} kg.</span></div>` : ''}${prev ? `<div class="mut">Última vez: ${prev.kg || '—'} kg × ${esc(prev.reps)}</div>` : '<div class="mut">Primeira vez: comece leve e anote.</div>'}
<div class="row"><div class="grow"><label>Carga (kg)</label><input id="kg" inputmode="decimal" value="${esc(pre.kg || '')}"></div><div class="grow"><label>Reps / tempo</label><input id="rp" value="${esc(pre.reps ?? '')}"></div></div>
<button class="btn full" data-a="setdone">${ic('check')}Série feita</button>
<div id="rest" class="banner" ${resting ? '' : 'hidden'}>${ic('hourglass')}<span>Descanso <b id="restTxt"></b></span><button class="btn sm ghost" data-a="skiprest">Pular</button></div>
<div class="row"><button class="btn ghost sm" data-a="skipex">${ic('forward')}Pular exercício</button><button class="btn danger sm" data-a="endsess">Encerrar treino</button></div></div>`;
  if (s.done.length) out += `<div class="card"><h3 class="px">Feito hoje</h3>${s.done.map(x => `<div class="mut">${esc(x.ex)} · série ${x.set}: ${x.kg || '—'} kg × ${esc(x.reps)}</div>`).join('')}</div>`;
  return out;
}
const MEALS = ['Café da manhã', 'Lanche', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia', 'Outro'];
const sum = (ms, f) => ms.reduce((a, m) => a + num(m[f]), 0);
function vDieta() {
  const k = ui.md, ms = S.meals[k] || [], kc = sum(ms, 'kcal'), pt = sum(ms, 'prot'), cb = sum(ms, 'carb'), ft = sum(ms, 'fat');
  const gk = num(S.settings.dietKcal), gp = num(S.settings.dietProt);
  const yk = dkey(addD(new Date(k + 'T12:00'), -1)), yms = S.meals[yk] || [];
  const nm = k === dkey() ? 'Hoje' : sd2(k);
  let out = `<div class="row sp card slim">${ib('chevron-left', 'Dia anterior', 'dd', -1)}<b>${nm}</b>${ib('chevron-right', 'Próximo dia', 'dd', 1)}</div>`;
  out += `<div class="card">${sec('coffee', 'Resumo do dia')}<div class="grid3"><div><b>${Math.round(kc)}</b><small>kcal${gk ? ' / ' + gk : ''}</small></div><div><b>${Math.round(pt)}</b><small>prot. g${gp ? ' / ' + gp : ''}</small></div><div><b>${gk ? Math.max(0, Math.round(gk - kc)) : '—'}</b><small>kcal restantes</small></div></div>`;
  out += gk ? `<div class="bar ${kc > gk ? 'over' : ''}"><i style="width:${Math.min(100, kc / gk * 100)}%"></i></div>${gp ? `<div class="bar thin"><i style="width:${Math.min(100, pt / gp * 100)}%"></i></div>` : ''}` : `<div class="banner">${ic('info-box')}<span>Defina sua meta em Metas e peso. Falta só a idade para calcular.</span></div>`;
  if (cb || ft) out += `<div class="mut">Carboidrato ${Math.round(cb)} g · Gordura ${Math.round(ft)} g</div>`;
  out += `<div class="row"><button class="btn pri" data-a="build" data-v="${guessMeal()}">${ic('plus')}Montar refeição</button>${yms.length && !ms.length ? `<button class="btn" data-a="repday">${ic('repeat')}Repetir ontem</button>` : ''}</div></div>`;
  out += healthMenuCard() + healthBuyCard() + dietExtra(ms);
  MEALS.forEach(m => {
    const items = ms.filter(x => x.meal === m); const yi = yms.filter(x => x.meal === m);
    if (!items.length && m === 'Outro') return;
    out += `<div class="card slim" id="meal-${healthTemplates().findIndex(t=>t.meal===m)}"><div class="row sp"><h3 class="px">${m}</h3><span class="mut">${items.length ? Math.round(sum(items, 'kcal')) + ' kcal · ' + Math.round(sum(items, 'prot')) + ' g' : ''}</span></div>${items.map(x => `<div class="item" data-a="editmeal" data-v="${x.id}" role="button" tabindex="0"><div class="t">${esc(x.text)}</div><div class="mut">${x.kcal ? esc(x.kcal) + ' kcal' : ''}${x.prot ? '<br>' + esc(x.prot) + ' g' : ''}</div></div>`).join('')}<div class="row wrap"><button class="btn sm ghost" data-a="build" data-v="${m}">${ic('plus')}Adicionar</button>${yi.length && !items.length ? `<button class="btn sm ghost" data-a="repmeal" data-v="${m}">${ic('repeat')}Repetir de ontem</button>` : ''}</div></div>`;
  });
  out += `<div class="card">${sec('checklist', 'Refeições prontas', `<button class="btn sm ghost" data-a="build" data-v="${guessMeal()}">${ic('plus')}Criar</button>`)}<div class="mut">Salve uma refeição que você repete (ex.: arroz, feijão, frango e salada) e lance tudo com um toque.</div>${S.combos.map(c => `<div class="item"><div class="t"><b>${esc(c.name)}</b><div class="mut">${Math.round(sum(c.items, 'kcal'))} kcal · ${Math.round(sum(c.items, 'prot'))} g prot. · ${c.items.length} itens</div></div><button class="btn sm" data-a="usecombo" data-v="${c.id}">Lançar tudo</button>${ib('edit', 'Editar refeição pronta', 'editcombo', c.id)}</div>`).join('') || '<div class="mut">Nenhuma ainda.</div>'}</div>`;
  out += `<div class="card">${sec('list', 'Meus alimentos', `<button class="btn sm ghost" data-a="addfood">${ic('plus')}Salvar</button>`)}<div class="mut">Valores iniciais são aproximados: confira no rótulo ou na tabela TACO e edite.</div>${S.foods.map(f => `<div class="item"><div class="t"><b>${esc(f.name)}</b><div class="mut">${esc(f.kcal)} kcal · ${esc(f.prot)} g prot.</div></div>${ib('edit', 'Editar alimento', 'editfood', f.id)}</div>`).join('')}</div>`;
  return out;
}
/* montar refeição: vários alimentos de uma vez */
let BD = null;
function openBuilder(meal) {
  BD = { meal, q: {}, f: '' };
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'bmodal'; m.setAttribute('role', 'dialog');
  m.innerHTML = `<div class="sheet"><h3 class="px">Montar refeição</h3><label>Refeição</label><select id="bmeal">${MEALS.map(x => `<option ${x === meal ? 'selected' : ''}>${x}</option>`).join('')}</select><input id="bsearch" placeholder="Buscar alimento" aria-label="Buscar alimento"><div id="blist"></div><div class="btot" id="btot"></div><div class="row act"><button type="button" class="btn ghost" data-bx>Fechar</button><button type="button" class="btn ghost" data-bsave>Salvar pronta</button><button type="button" class="btn" data-badd>Adicionar tudo</button></div></div>`;
  document.body.appendChild(m);
  paintBuilder();
  m.addEventListener('click', e => {
    const t = e.target.closest('button'), el = e.target;
    if (el === m || (t && t.dataset.bx !== undefined)) { m.remove(); BD = null; return; }
    if (t && t.dataset.q) { const [id, d] = t.dataset.q.split(':'); BD.q[id] = Math.max(0, Math.round(((BD.q[id] || 0) + Number(d)) * 10) / 10); paintBuilder(); return; }
    if (t && t.dataset.combo) { const c = S.combos.find(x => x.id === t.dataset.combo); addItems(c.items, $('#bmeal').value); m.remove(); BD = null; return; }
    if (t && t.dataset.badd !== undefined) { const it = builderItems(); if (!it.length) return; addItems(it, $('#bmeal').value); m.remove(); BD = null; return; }
    if (t && t.dataset.bsave !== undefined) { const it = builderItems(); if (!it.length) { alert('Escolha ao menos 1 alimento.'); return; } const n = prompt('Nome da refeição pronta (ex.: Almoço padrão)'); if (!n) return; S.combos.push({ id: uid(), name: n, items: it }); save(); alert('Salva em Refeições prontas.'); paintBuilder(); render(); }
  });
  m.querySelector('#bsearch').addEventListener('input', e => { BD.f = e.target.value.toLowerCase(); paintBuilder(); });
}
function builderItems() {
  return S.foods.filter(f => BD.q[f.id] > 0).map(f => { const q = BD.q[f.id]; return { name: q === 1 ? f.name : `${f.name} ×${String(q).replace('.', ',')}`, kcal: Math.round(num(f.kcal) * q * 10) / 10, prot: Math.round(num(f.prot) * q * 10) / 10, carb: f.carb ? num(f.carb) * q : '', fat: f.fat ? num(f.fat) * q : '' }; });
}
function paintBuilder() {
  const lst = $('#blist'); if (!lst) return;
  const combos = S.combos.length && !BD.f ? `<div class="grp">Refeições prontas</div>${S.combos.map(c => `<div class="item"><div class="t"><b>${esc(c.name)}</b><div class="mut">${Math.round(sum(c.items, 'kcal'))} kcal · ${Math.round(sum(c.items, 'prot'))} g</div></div><button class="btn sm" data-combo="${c.id}">Lançar tudo</button></div>`).join('')}<div class="grp">Alimentos</div>` : '';
  lst.innerHTML = combos + S.foods.filter(f => f.name.toLowerCase().includes(BD.f)).map(f => `<div class="item"><div class="t">${esc(f.name)}<div class="mut">${esc(f.kcal)} kcal · ${esc(f.prot)} g</div></div><div class="stepper"><button type="button" class="btn sm ghost" data-q="${f.id}:-0.5" aria-label="Menos">${ic('minus')}</button><b>${String(BD.q[f.id] || 0).replace('.', ',')}</b><button type="button" class="btn sm" data-q="${f.id}:0.5" aria-label="Mais">${ic('plus')}</button></div></div>`).join('');
  const it = builderItems();
  $('#btot').textContent = it.length ? `${it.length} itens · ${Math.round(sum(it, 'kcal'))} kcal · ${Math.round(sum(it, 'prot'))} g proteína` : 'Toque em + para escolher vários alimentos e adicione tudo de uma vez.';
}
function addItems(items, meal) {
  const k = ui.md; S.meals[k] = S.meals[k] || [];
  items.forEach(i => S.meals[k].push({ id: uid(), meal, text: i.name, kcal: i.kcal, prot: i.prot, carb: i.carb, fat: i.fat }));
  save(); ui.flash = `${items.length} item(ns) adicionados em ${meal}.`; render();
}
function calcOut() {
  const c = S.settings.calc, w = num(c.weight), h = num(c.height), a = num(c.age);
  if (!w || !h || !a) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (c.sex === 'f' ? -161 : 5), tdee = bmr * num(c.act), def = num(c.deficit), target = tdee - def;
  const tw = num(c.target) || w, perWeek = def * 7 / 7700, toGo = Math.max(0, w - tw);
  return { bmr, tdee, target, def, protGoal: Math.round(1.8 * tw), pMin: Math.round(1.6 * tw), pMax: Math.round(2.2 * tw), perWeek, weeks: perWeek > 0 ? Math.ceil(toGo / perWeek) : 0, w };
}
function vMetas() {
  const c = S.settings.calc, r = calcOut();
  const ws = [...S.weights].sort((a, c2) => a.date.localeCompare(c2.date)), cur = ws.length ? num(ws[ws.length - 1].kg) : num(c.weight);
  let out = `<div class="banner warn">${ic('alert')}<span>Estimativa de ponto de partida (Mifflin-St Jeor). Não é prescrição. Combine com médico ou nutricionista, principalmente pelo seu peso, o treino e qualquer condição de saúde.</span></div>`;
  out += `<div class="card">${sec('scale', 'Peso e evolução', `<button class="btn sm" data-a="addweight">${ic('plus')}Pesar</button>`)}`;
  if (ws.length) {
    const first = num(ws[0].kg), diff = cur - first;
    out += `<div class="grid3"><div><b>${r1(cur)}</b><small>kg agora</small></div><div><b>${diff > 0 ? '+' : ''}${r1(diff)}</b><small>desde o início</small></div><div><b>${num(c.target) ? r1(Math.max(0, cur - num(c.target))) : '—'}</b><small>kg até a meta</small></div></div>`;
    const lastN = ws.slice(-26), mn2 = Math.min(...lastN.map(x => num(x.kg))) - 1, mx2 = Math.max(...lastN.map(x => num(x.kg))) + 1;
    out += `<div class="wchart" tabindex="0" aria-label="Gráfico de peso. Arraste para o lado para ver mais semanas.">${lastN.map(x => `<div class="wc"><small>${r1(num(x.kg))}</small><i style="height:${Math.max(8, Math.round((num(x.kg) - mn2) / (mx2 - mn2) * 96))}px"></i><span>${sd2(x.date)}</span></div>`).join('')}</div>${lastN.length > 6 ? '<div class="mut">Arraste para o lado para ver as outras semanas.</div>' : ''}`;
    const rec = ws.filter(x => x.date >= dkey(addD(new Date(), -21)));
    if (rec.length >= 2) { const a0 = rec[0], a1 = rec[rec.length - 1], days = (new Date(a1.date) - new Date(a0.date)) / 864e5; if (days >= 5) { const pw = (num(a1.kg) - num(a0.kg)) / (days / 7); out += `<div>Ritmo recente: <b>${pw > 0 ? '+' : ''}${r1(pw)} kg/semana</b> <span class="mut">(faixa-alvo: −0,5 a −1)</span></div>`; } }
    out += `<div class="mut">Pese-se 1× por semana, no mesmo horário.</div>`;
  } else out += `<div class="mut">Pese-se 1× por semana, no mesmo horário, para ver a tendência.</div>`;
  out += `</div>`;
  out += `<div class="card"><h3>Acompanhamento</h3><div class="mut">Segunda de manhã: pesar após ir ao banheiro, antes do café. Cintura a cada 15 dias. Fotos opcionais a cada 4 semanas.</div><button class="btn sm" data-a="trmeasure">Registrar cintura e medidas</button></div>`;
  /* fotos */
  const ph = [...S.photos].sort((a, c2) => a.date.localeCompare(c2.date));
  out += `<div class="card">${sec('camera', 'Fotos de evolução', `<label class="btn sm" for="phfile">${ic('plus')}Foto</label>`)}<input id="phfile" type="file" accept="image/*" data-c="photo" hidden><div class="mut">As fotos ficam só neste aparelho (não entram no backup de texto). Tire na mesma luz, no mesmo lugar, a cada 2 a 4 semanas.</div>`;
  if (ph.length >= 2) out += `<div class="cmp"><figure><img data-ph="${ph[0].id}" alt="Primeira foto"><figcaption>${sd2(ph[0].date)}${ph[0].kg ? ' · ' + r1(num(ph[0].kg)) + ' kg' : ''}</figcaption></figure><figure><img data-ph="${ph[ph.length - 1].id}" alt="Foto mais recente"><figcaption>${sd2(ph[ph.length - 1].date)}${ph[ph.length - 1].kg ? ' · ' + r1(num(ph[ph.length - 1].kg)) + ' kg' : ''}</figcaption></figure></div>`;
  out += `<div class="gal">${ph.map(p => `<button class="th" data-a="editph" data-v="${p.id}" aria-label="Foto de ${sd2(p.date)}"><img data-ph="${p.id}" alt=""><span>${sd2(p.date)}</span></button>`).join('')}</div></div>`;
  /* calculadora */
  out += `<div class="card">${sec('bullseye', 'Meta de calorias')}
<label>Sexo</label><select data-c="cc" data-v="sex"><option value="m" ${c.sex !== 'f' ? 'selected' : ''}>Masculino</option><option value="f" ${c.sex === 'f' ? 'selected' : ''}>Feminino</option></select>
<div class="row"><div class="grow"><label>Idade</label><input data-c="cc" data-v="age" inputmode="numeric" value="${esc(c.age)}" placeholder="anos"></div><div class="grow"><label>Altura (cm)</label><input data-c="cc" data-v="height" inputmode="numeric" value="${esc(c.height)}"></div></div>
<div class="row"><div class="grow"><label>Peso atual (kg)</label><input data-c="cc" data-v="weight" inputmode="decimal" value="${esc(c.weight)}"></div><div class="grow"><label>Peso-alvo (kg)</label><input data-c="cc" data-v="target" inputmode="decimal" value="${esc(c.target)}"></div></div>
<label>Nível de atividade</label><select data-c="cc" data-v="act">${[[1.2, 'Sedentário'], [1.375, 'Leve (trabalho sentado, 2–3 treinos e caminhadas)'], [1.55, 'Moderado'], [1.725, 'Intenso']].map(([v, l]) => `<option value="${v}" ${+c.act === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
<label>Déficit diário (kcal)</label><input data-c="cc" data-v="deficit" inputmode="numeric" value="${esc(c.deficit)}"></div>`;
  if (!r) out += `<div class="banner">${ic('info-box')}<span>Preencha a idade (e confira altura e peso) para ver o resultado.</span></div>`;
  else {
    out += `<div class="card">${sec('chart-bar', 'Resultado')}<div class="grid3"><div><b>${Math.round(r.bmr)}</b><small>metabolismo basal</small></div><div><b>${Math.round(r.tdee)}</b><small>gasto por dia</small></div><div><b>${Math.round(r.target)}</b><small>meta kcal</small></div></div>
<div>Proteína: <b>${r.pMin}–${r.pMax} g/dia</b> <span class="mut">(1,6–2,2 g por kg do peso-alvo; sugestão ${r.protGoal} g)</span></div>
<div>Ritmo estimado: <b>≈ ${r1(r.perWeek)} kg/semana</b>${r.weeks ? ` · ≈ ${r.weeks} semanas até ${esc(c.target)} kg` : ''}</div>
<div class="mut">Referência: déficit de 500–750 kcal/dia ≈ 0,5–1 kg por semana. Perder mais rápido costuma custar músculo. Recalcule a cada 4–5 kg perdidos.</div>`;
    if (r.target < r.bmr) out += `<div class="banner warn">${ic('alert')}<span>A meta ficou abaixo do metabolismo basal estimado. Converse com um profissional antes de comer tão pouco.</span></div>`;
    if (r.def > 1000) out += `<div class="banner warn">${ic('alert')}<span>Déficit acima de 1.000 kcal/dia é agressivo. Prefira 500–750.</span></div>`;
    if (r.perWeek > r.w * 0.01) out += `<div class="banner warn">${ic('alert')}<span>Esse ritmo passa de ~1% do peso por semana. Pode custar massa magra.</span></div>`;
    out += `<button class="btn full" data-a="usegoals">${ic('check')}Usar como minhas metas</button></div>`;
  }
  const g = S.settings, rec = Math.round(cur * 35 / 100) * 100;
  out += `<div class="card">${sec('drop', 'Água')}<div class="mut">Pelo seu peso (${r1(cur)} kg), uma referência comum é cerca de 35 ml por kg: ≈ ${L(rec)} L por dia. Comece pela meta que você consegue cumprir e suba aos poucos. Ajuste com calor, treino e orientação médica.</div>
<label>Meta diária (ml)</label><input data-c="ws" data-v="waterGoal" inputmode="numeric" value="${esc(g.waterGoal)}"><button class="btn sm ghost" data-a="waterrec" data-v="${rec}">Usar ${L(rec)} L</button>
<div class="row"><div class="grow"><label>Garrafa (ml)</label><input data-c="ws" data-v="bottle" inputmode="numeric" value="${esc(g.bottle)}"></div><div class="grow"><label>Copo (ml)</label><input data-c="ws" data-v="cup" inputmode="numeric" value="${esc(g.cup)}"></div></div></div>`;
  return out;
}

/* ---------- Desafios ---------- */
const IDEAS = {
  nay: ['Jantar em um lugar que nunca fomos', 'Noite de jogo de tabuleiro, sem celular', 'Piquenique ao pôr do sol', 'Cozinhar uma receita nova juntos', 'Cinema e sobremesa depois', 'Passeio sem destino', 'Cada um escolhe uma música e conta o porquê', 'Escrever um bilhete para o outro', 'Maratona de série com pipoca feita em casa', 'Visitar uma cidade vizinha no sábado'],
  casa: ['Arrumar 1 cantinho da casa em 15 min', 'Trocar um móvel de lugar', 'Planta nova para a casa', 'Noite sem TV: música e conversa', 'Preparar marmitas da semana juntos', 'Limpar um armário e doar o que sobrar'],
  fam: ['Ligar para um familiar sem motivo', 'Almoço de domingo com todos', 'Perguntar a um parente uma história antiga', 'Foto de família para imprimir', 'Convidar alguém para um café', 'Mandar mensagem de gratidão'],
  eu: ['30 min de caminhada sem fone', 'Ler 10 páginas', 'Escrever 3 coisas boas do dia', 'Um hobby sem objetivo por 30 min', 'Dormir antes das 23h', 'Tirar 1 hora do celular']
};
const JT = { nay: 'Com a Nayara', casa: 'Em casa', fam: 'Família', eu: 'Eu melhorando' };
const SUG = ['Caminhar 20 minutos', 'Ler 10 páginas', 'Sem refrigerante', 'Elogiar a Nayara uma vez', 'Alongar 10 minutos', 'Dormir antes das 23h', 'Escrever 3 coisas boas do dia', 'Meditar ou orar 5 minutos extras', 'Ligar para alguém da família'];
function vDesafios() {
  if (ui.dt === 'juntos') ui.dt = 'detox';
  let out = `<div class="chips seg">${[['detox', 'shield', 'Detox'], ['melhorar', 'trending-up', 'Melhorar']].map(([i, c, l]) => `<button class="chip ${ui.dt === i ? 'on' : ''}" data-a="dt" data-v="${i}">${ic(c)}${l}</button>`).join('')}</div>`;
  const k = dkey();
  if (ui.dt === 'juntos') {
    const key = ui.ju, list = [...IDEAS[key], ...(S.ideas.mine || []).filter(x => x.w === key).map(x => x.t)], idea = list[ui.ix % list.length];
    out += `<div class="chips">${Object.keys(JT).map(i => `<button class="chip ${ui.ju === i ? 'on' : ''}" data-a="ju" data-v="${i}">${JT[i]}</button>`).join('')}</div>`;
    out += `<div class="card">${sec('heart', JT[key])}<div class="idea">${esc(idea)}</div><div class="row"><button class="btn ghost" data-a="sort">${ic('shuffle')}Sortear</button><button class="btn" data-a="didit" data-v="${esc(idea)}">${ic('check')}Fizemos</button></div><div class="mut">${(S.ideas.done || []).length} ideias feitas no total. Cada uma vale 1 moeda.</div></div>`;
    out += `<div class="card">${sec('list', 'Minhas ideias', `<button class="btn sm ghost" data-a="addidea">${ic('plus')}Ideia</button>`)}${(S.ideas.mine || []).filter(x => x.w === key).map(x => `<div class="item"><div class="t">${esc(x.t)}</div>${ib('close', 'Remover ideia', 'delidea', x.id)}</div>`).join('') || '<div class="mut">Adicione ideias suas para esta lista.</div>'}</div>`;
    const dn = [...(S.ideas.done || [])].reverse().slice(0, 6);
    if (dn.length) out += `<div class="card"><h3 class="px">Já fizemos</h3>${dn.map(x => `<div class="item"><div class="t">${esc(x.t)}</div><span class="mut">${sd2(x.d)}</span></div>`).join('')}</div>`;
    return out;
  }
  const kind = ui.dt, chs = S.challenges.filter(c => !c.arq && (c.kind || 'detox') === kind);
  out += `<div class="card">${sec(kind === 'detox' ? 'shield' : 'trending-up', kind === 'detox' ? 'Detox' : 'Melhorar')}<div class="mut">${kind === 'detox' ? 'Se escorregar, a rodada recomeça amanhã. Você não perde as moedas que já ganhou.' : 'Escolha 1 coisa para fazer todo dia por 10, 15 ou 30 dias. Dia perdido não zera nada: marque o próximo.'}</div></div>`;
  out += `<div class="card">${chs.map(c => chRow(c, k)).join('<hr class="sep">') || '<div class="mut">Nenhum desafio aqui ainda.</div>'}<div class="row wrap hedit"><button class="btn sm ghost" data-a="addch" data-v="${kind}">${ic('plus')}Adicionar</button><button class="btn sm ${ui.chEdit ? '' : 'ghost'}" data-a="chedit" aria-pressed="${!!ui.chEdit}">${ic(ui.chEdit ? 'check' : 'edit')}${ui.chEdit ? 'Pronto' : 'Editar lista'}</button></div></div>`;
  const arq = S.challenges.filter(c => c.arq && (c.kind || 'detox') === kind);
  if (arq.length) out += acc('charq', `${ic('list')}<span>Fora da lista</span>`, arq.length + '', arq.map(c => `<div class="item"><div class="t">${esc(c.title)}<div class="mut">${Math.min(c.days, chDays(c))}/${c.days} dias</div></div><button class="btn sm ghost" data-a="chback" data-v="${c.id}">Voltar para a lista</button></div>`).join(''), false);
  if (kind === 'melhorar') out += `<div class="card">${sec('lightbulb-on', 'Ideias de desafio')}<div class="chips wrapc">${SUG.map((s, i) => `<button class="chip" data-a="sugch" data-v="${i}">${esc(s)}</button>`).join('')}</div><div class="mut">Toque para criar (você escolhe 10, 15 ou 30 dias).</div></div>`;
  return out;
}

/* ---------- Porkinho ---------- */
const CATS = ['Moradia', 'Mercado', 'Transporte', 'Saúde', 'Lazer', 'Estudos', 'Assinaturas', 'Pet', 'Academia/Suplementos', 'Outros'];
const CATS_IN = ['Salário', 'Freelance', 'Outras entradas'];
function monthStats(mo) {
  const t = S.tx.filter(x => x.date.startsWith(mo)); let inn = 0, out = 0; const by = {}, nec = { ess: 0, fix: 0, nao: 0 };
  t.forEach(x => { const v = num(x.amount); if (x.type === 'in') inn += v; else { out += v; by[x.cat] = (by[x.cat] || 0) + v; nec[necOf(x)] += v; } });
  return { t, inn, out, by, nec };
}
function porkSays(st) {
  if (!st.t.length) return 'Ainda não tem lançamentos neste mês. Lance o primeiro e eu começo a somar.';
  const msgs = [];
  if (st.inn - st.out >= 0) msgs.push(`Até aqui o mês está no azul: sobram ${brl(st.inn - st.out)}.`); else msgs.push(`Saiu ${brl(st.out - st.inn)} a mais do que entrou. Sem drama: vale olhar os maiores gastos.`);
  const over = Object.keys(S.budgets).filter(c => num(S.budgets[c]) > 0 && (st.by[c] || 0) > num(S.budgets[c]));
  if (over.length) msgs.push(`${over.join(', ')} passou do limite que você definiu.`);
  const top = Object.entries(st.by).sort((a, c) => c[1] - a[1])[0];
  if (top) msgs.push(`Maior gasto: ${top[0]} (${brl(top[1])}).`);
  return msgs.join(' ');
}
const sheetOn = () => !!(S.settings.sync.key && S.settings.sheetOn !== false);
const txSend = (t, undo) => planQueue({ action: 'auto', month: String(t.date).slice(0, 7), type: t.type, cat: t.cat, desc: t.desc || t.cat, valor: num(t.amount), ...(undo ? { undo: true } : {}) });
const billDue = (b, mo) => `${mo}-${pad(Math.min(28, Math.max(1, Math.round(num(b.day)) || 1)))}`;
function billsCard(mo) {
  const paid = S.billPaid[mo] || {}, tot = S.bills.reduce((a, b) => a + num(b.amount), 0), pg = S.bills.filter(b => paid[b.id]).reduce((a, b) => a + num(b.amount), 0), today = dkey();
  const rows = [...S.bills].sort((a, c) => num(a.day) - num(c.day)).map(b => { const d = billDue(b, mo), ok = !!paid[b.id], late = !ok && d < today; return `<div class="item"><div class="t">${esc(b.title)}<div class="mut">Dia ${Math.min(28, num(b.day) || 1)} · ${brl(num(b.amount))}${late ? ' · venceu' : ''}${ok ? ' · pago' : ''}</div></div><div class="row">${ok ? doneBtn('Pago', 'Desfazer', `data-a="paybill" data-v="${b.id}" data-w="${mo}"`) : `<button class="btn sm" data-a="paybill" data-v="${b.id}" data-w="${mo}">${ic('check')}Paguei</button>`}${ib('edit', 'Editar conta', 'editbill', b.id)}</div></div>`; }).join('');
  return `<div class="card">${sec('calendar', 'Contas fixas', `<button class="btn sm ghost" data-a="addbill">${ic('plus')}Conta</button>`)}${S.bills.length ? `<div class="mut">Pago ${brl(pg)} de ${brl(tot)} neste mês.</div><div class="bar"><i style="width:${tot ? Math.min(100, pg / tot * 100) : 0}%"></i></div>` : '<div class="mut">Cadastre aluguel, internet, cartão e assinaturas. O app lembra perto do vencimento e, ao tocar Paguei, já lança a saída.</div>'}${rows}${S.bills.length ? `<button class="btn sm ghost" data-a="icsfin">${ic('download')}Avisar no iPhone</button>` : ''}</div>`;
}
const billFields = b => [{ k: 'title', label: 'Nome', value: b.title }, { k: 'amount', label: 'Valor (R$)', type: 'number', value: b.amount }, { k: 'day', label: 'Dia do vencimento (1 a 28)', type: 'number', value: b.day }, { k: 'cat', label: 'Categoria', type: 'select', value: b.cat || 'Moradia', options: CATS }];
function billAlerts() {
  const k = dkey(), mo = k.slice(0, 7), paid = S.billPaid[mo] || {}, out = [];
  S.bills.forEach(b => { if (paid[b.id]) return; const d = billDue(b, mo), diff = Math.round((new Date(d + 'T12:00') - new Date(k + 'T12:00')) / 864e5); if (diff < 0) out.push(`${b.title} venceu dia ${d.slice(8)}`); else if (diff <= 3) out.push(`${b.title} vence ${diff === 0 ? 'hoje' : diff === 1 ? 'amanhã' : 'em ' + diff + ' dias'}`); });
  Object.values(pdays()).forEach(p => { const it = (planCache(mo) || {}).despesas; const row = it && it.find(x => pkey(x.desc) === pkey(p.t)); if (row && (row.pago || !row.valor)) return; const d = billDue({ day: p.day }, mo), diff = Math.round((new Date(d + 'T12:00') - new Date(k + 'T12:00')) / 864e5); if (diff < 0) out.push(`${p.t} venceu dia ${d.slice(8)}`); else if (diff <= 3) out.push(`${p.t} vence ${diff === 0 ? 'hoje' : diff === 1 ? 'amanhã' : 'em ' + diff + ' dias'}`); });
  if (S.settings.sync.key && pushSupported() && !(S.settings.push && S.settings.push.on)) add('pu:' + mo, 'bell', 'Ligue os avisos no iPhone para eu te lembrar das contas nos dias certos.', [['Ligar', 'pushon', '', '']]);
  const last = S.tx.map(x => x.date).sort().pop();
  if (S.tx.length && last && (new Date(k + 'T12:00') - new Date(last + 'T12:00')) / 864e5 >= 3) out.push('Faz uns dias sem lançar no Porkinho');
  return out;
}
function planoInner() {
  const renda = rendaVal(), c = planCfg(), mo = dkey().slice(0, 7), tot = planTotal(mo), ev = Math.max(1, Math.round(num(c.every)) || 3);
  const nxt = addMo(c.since, (Math.floor(Math.max(0, moNum(mo) - moNum(c.since)) / ev) + 1) * ev);
  const b = `<div class="grid3 sm"><div><b>${brl(renda)}</b><small>renda (planilha)</small></div><div><b>${brl(tot)}</b><small>guardar por mês</small></div><div><b>${Math.round(tot / renda * 100)}%</b><small>da renda</small></div></div><div class="mut">Começa pouco e sobe ${brl(num(c.add))} a cada ${ev} meses. Próximo aumento: ${nxt.slice(5)}/${nxt.slice(0, 4)} (${brl(planTotal(nxt))}/mês).</div><div class="mut">Regra simples: no dia do pagamento, guarde primeiro, depois gaste o resto. Deixe o depósito automático no app do banco e use o Meu Dia só para conferir.</div>`;
  return `${b}<button class="btn sm ghost" data-a="plano">${ic('sliders')}Ajustar plano</button>`;
}
function granaAll(parts) {
  const P = {};
  const mo = ui.mo, [y, m] = mo.split('-').map(Number), st = monthStats(mo);
  const nm = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  let out = `<div class="row sp card slim">${ib('chevron-left', 'Mês anterior', 'mo', -1)}<b class="cap1">${nm}</b>${ib('chevron-right', 'Próximo mês', 'mo', 1)}</div>`;
  out += `<div class="card">${sec('wallet', 'Porkinho')}<div class="mut">${esc(porkSays(st))}</div></div>`;
  out += `<div class="grid3"><div><b class="ok">${brl(st.inn)}</b><small>entradas</small></div><div><b class="warnc">${brl(st.out)}</b><small>saídas</small></div><div><b>${brl(st.inn - st.out)}</b><small>saldo</small></div></div>`;
  out += `<button class="btn full pri" data-a="addtx">${ic('plus')}Lançar</button>`;
  const goalRow = g => {
    const p = num(g.target) ? Math.min(100, num(g.saved) / num(g.target) * 100) : 0, done = num(g.target) > 0 && num(g.saved) >= num(g.target), sh = sheetMeta(g, mo) == null ? goalShare(g) : goalM(g, mo), key = 'g_' + g.id;
    const tag = done ? ['batida', 'ok'] : sh > 0 ? ['agora', 'now'] : ['na fila', 'wait'];
    return `<details class="goal" data-w="${key}" ${ui.open[key] ? 'open' : ''}><summary><span class="gt"><b>${esc(g.title)}</b><span class="tag ${tag[1]}">${tag[0]}</span></span><span class="mut">${Math.round(p)}%</span></summary><div class="bar"><i style="width:${p}%"></i></div><div class="row sp"><span class="mut">${brl(num(g.saved))} de ${brl(num(g.target))}</span>${sh ? `<b>${brl(goalM(g, mo))}/mês</b>` : ''}</div><div class="mut">${sheetMeta(g, mo) == null ? goalEta(g) : 'Valor deste mês: vem da planilha.'}</div><div class="row">${((S.goalPaid || {})[mo] || {})[g.id] ? `<span class="btn sm done" role="status">${ic('check')}Guardado</span>` : ''}<button class="btn sm ghost" data-a="goaladd" data-v="${g.id}">+ guardar outro valor</button>${ib('edit', 'Editar meta', 'editgoal', g.id)}</div></details>`;
  };
  const howto = `<details class="how"><summary>Como usar</summary><ol class="mut"><li>No 5º dia útil o sino avisa quanto guardar.</li><li>Faça o depósito no PicPay (ou deixe automático).</li><li>Toque <b>Guardei</b> no sino. O app soma na meta e lança na planilha.</li><li>Etiqueta <b>agora</b> recebe o dinheiro neste mês. <b>Na fila</b> espera a vez.</li><li>Toque na meta para ver valor, prazo e botões.</li></ol></details>`;
  P.metas = acc('gmetas', 'Minhas metas', brl(S.goals.reduce((t, g) => t + goalM(g, mo), 0)) + '/mês', `${S.goals.some(g => sheetMeta(g, mo) != null) ? '' : planoInner()}${S.goals.map(goalRow).join('') || '<div class="mut">Toque em Ajustar para criar o colchão, o anel e o PS5.</div>'}<button class="btn sm ghost" data-a="addgoal">${ic('plus')}Meta</button>${howto}`, true);
  P.bills = billsCard(mo);
  P.plan = planCard(mo);
  const cats = Object.entries(st.by).sort((a, c) => c[1] - a[1]);
  P.cat = acc('gcat', 'Gastos por categoria', cats.length ? brl(st.out) : '', `${st.out ? `<div class="grid3 sm">${NEC.map(([k, l]) => `<div><b>${brl(st.nec[k])}</b><small>${l.replace(' (todo mês)', '')}</small></div>`).join('')}</div>` : ''}${cats.map(([c, v]) => { const lim = num(S.budgets[c]); const w = lim ? Math.min(100, v / lim * 100) : (st.out ? v / st.out * 100 : 0); return `<div><div class="row sp"><span>${esc(c)}</span><span class="mut">${brl(v)}${lim ? ' / ' + brl(lim) : ''}</span></div><div class="bar ${lim && v > lim ? 'over' : ''}"><i style="width:${w}%"></i></div></div>`; }).join('') || '<div class="mut">Sem gastos ainda.</div>'}<button class="btn sm ghost" data-a="budget">Definir limite por categoria</button>`, false);
  P.tx = acc('gtx', 'Lançamentos', st.t.length ? st.t.length + ' no mês' : '', `${[...st.t].sort((a, c) => c.date.localeCompare(a.date)).map(x => `<div class="item" data-a="edittx" data-v="${x.id}" role="button" tabindex="0"><div class="t">${esc(x.desc || x.cat)}<div class="mut">${sd2(x.date)} · ${esc(x.cat)}${x.type === 'in' ? '' : ' · ' + NEC.find(n => n[0] === necOf(x))[1].replace(' (todo mês)', '')}</div></div><b class="${x.type === 'in' ? 'ok' : 'warnc'}">${x.type === 'in' ? '+' : '−'}${brl(num(x.amount))}</b></div>`).join('') || '<div class="mut">Nada lançado neste mês.</div>'}`, false);
  if (parts) return P;
  return out + P.metas + P.bills + P.plan + P.cat + P.tx;
}
function vGrana() { return granaAll(false); }
const granaParts = () => granaAll(true);

/* ---------- Mais ---------- */
function vMais() {
  const tabs = [['jor', 'trending-up', 'Jornada'], ['din', 'coin', 'Dinheiro'], ['prog', 'chart-bar', 'Semana'], ['eu', 'mood-happy', 'Eu'], ['hab', 'checklist', 'Missões']];
  const PARENT = { vida: ['jor', 'Jornada'], rem: ['jor', 'Jornada'], loja: ['jor', 'Jornada'], rev: ['prog', 'Semana'], pork: ['din', 'Dinheiro'], exp: ['cfg', 'Ajustes'], laz: ['cfg', 'Ajustes'] };
  if (!tabs.find(t => t[0] === ui.mais) && !PARENT[ui.mais] && ui.mais !== 'cfg') ui.mais = 'jor';
  const par = PARENT[ui.mais], cur = par ? par[0] : ui.mais;
  const out = ['cfg', 'exp', 'laz'].includes(ui.mais) ? (par ? `<button class="btn sm ghost" data-a="mtab" data-v="cfg">${ic('chevron-left')}Voltar para Ajustes</button>` : '') : `<div class="chips seg rola">${tabs.map(([i, c, l]) => `<button class="chip ${cur === i ? 'on' : ''}" data-a="mtab" data-v="${i}">${ic(c)}${l}</button>`).join('')}</div>` + (par ? `<button class="btn sm ghost" data-a="mtab" data-v="${par[0]}">${ic('chevron-left')}Voltar para ${par[1]}</button>` : '');
  return out + ({ jor: vJornada, din: vDinheiro, eu: vEu, vida: vVida, prog: vProg, loja: vLoja, pork: vGrana, rem: vReminders, hab: vHab, exp: vExp, laz: vLaz, rev: vRev, cfg: vCfg }[ui.mais])();
}
function journeyNext() {
  const k = dkey(), out = [], rd = roadLoad();
  (rd.items || []).filter(x => x.status !== 'Concluído' && (FOCO() ? x.date === k : x.date <= k)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3).forEach(x => out.push({ icon:'book-open', title:x.title, meta:x.date < k ? 'Roadmap · atrasado ' + sd2(x.date) : 'Roadmap · hoje', a:'roaddone', v:x.id, cta:'Concluir' }));
  (S.reminders || []).filter(r => remVivo(r, k) && r.date <= k).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3).forEach(r => out.push({ icon:'bell', title:r.title, meta:r.date < k ? 'Lembrete · atrasado ' + sd2(r.date) : 'Lembrete · hoje' + (r.time ? ' às ' + r.time : ''), a:'remdone', v:r.id, cta:'Concluir' }));
  const dow = new Date().getDay();
  if (dow >= 1 && dow <= 5 && !(S.studyLog[k] && S.studyLog[k].done)) {
    const st = S.study[dow] || {};
    out.push({ icon:'book-open', title:st.theme || 'Estudo da manhã', meta:'Estudo · próximo passo de hoje', a:'jgo', v:'estudos', cta:'Abrir' });
  }
  const vw = (S.vida || {})[vwk()] || { a:{}, d:{} };
  Object.keys(vw.a || {}).filter(id => vw.a[id] && !(vw.d || {})[id]).slice(0,2).forEach(id => {
    const ar = AREAS.find(a => a[0] === id);
    out.push({ icon: ar ? ar[2] : 'heart', title:vw.a[id], meta:'Mapa da vida · ' + (ar ? ar[1] : 'ação da semana'), a:'vdone', v:id, cta:'Feito' });
  });
  const g = activeGoals().find(x => goalDue(x, k));
  if (g) out.push({ icon:'wallet', title:'Guardar para ' + g.title, meta:'Finanças · ' + brl(goalM(g, k.slice(0,7))), a:'jgo', v:'din', cta:'Abrir' });
  return out.slice(0,6);
}
function vJornada() {
  if (S.settings.sync.key) setTimeout(() => roadFetch(false), 0);
  const r = typeof rpgStats === 'function' ? rpgStats() : { level:1, total:0, cur:0, next:150, xp:{} };
  const nx = journeyNext(), vw = (S.vida || {})[vwk()] || { s:{} };
  const vals = AREAS.map(a => vw.s[a[0]]).filter(v => v !== undefined), life = vals.length ? r1(vals.reduce((a,n)=>a+n,0)/vals.length) : '—';
  const row = x => `<div class="journey-step"><div class="journey-step-ic">${ic(x.icon)}</div><div class="grow"><b>${esc(x.title)}</b><div class="mut">${esc(x.meta)}</div></div><button class="btn sm ${x.a === 'jgo' ? 'ghost' : ''}" data-a="${x.a}" data-v="${esc(x.v)}">${esc(x.cta)}</button></div>`;
  let out = (!S.settings.sync.key && !S.xpNotion ? `<div class="banner warn"><span>Seu XP vem do Notion. Coloque a chave do app em Ajustes → Notion e o nível atualiza sozinho.</span><button class="btn sm" data-a="cfg">Abrir Ajustes</button></div>` : '') + rpgCard(false);
  out += `<div class="card">${sec('flag','Próximas ações',`<button class="btn sm ghost" data-a="jgo" data-v="rem">Lembretes</button>`)}${nx.length ? nx.map(row).join('') : '<div class="banner">'+ic('check')+'<span>Nada urgente agora. Continue a rotina e registre o que fizer.</span></div>'}</div>`;
  const map = AREAS.map(([id,nm,ico]) => `<button class="journey-area" data-a="jgo" data-v="vida"><span>${ic(ico)}</span><b>${esc(nm)}</b><small>${vw.s[id] === undefined ? 'avaliar' : vw.s[id] + '/10'}</small></button>`).join('');
  out += `<div class="card">${sec('heart','Mapa da vida',`<button class="btn sm ghost" data-a="jgo" data-v="vida">Abrir</button>`)}<div class="journey-map">${map}</div></div>` + visaoStrip('vida') + acc('jarv', 'Árvore da vida', '', typeof vidaCard === 'function' ? vidaCard() : '', false) + acc('jrpg', 'Fases e atributos', '', rpgParts(), false);
  if (S.settings.gamify) out += `<button class="btn full ghost" data-a="loja">${ic('coin')}Loja · ${coins()} moedas</button>`;
  return out;
}
function vReminders() {
  const rs = [...S.reminders].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
  return `<div class="card">${sec('bell','Lembretes pessoais',`<button class="btn sm" data-a="remadd">${ic('plus')}Novo</button>`)}<div class="mut">Ficam só no seu aparelho/backup. Para aviso com o app fechado, use o Calendário do iPhone em Ajustes.</div>${rs.map(r=>`<div class="item"><div class="t"><b>${esc(r.title)}</b><div class="mut">${sd2(r.date)}${r.time?' · '+esc(r.time):''}${r.note?' · '+esc(r.note):''}${r.done?' · concluído':''}</div></div><button class="chip ${r.done?'on':''}" data-a="remdone" data-v="${r.id}">${ic('check')}${r.done?'Feito':'Marcar'}</button>${ib('edit','Editar lembrete','remedit',r.id)}</div>`).join('')||'<div class="mut">Nenhum lembrete ainda.</div>'}</div>`;
}
function remForm(r={}) {
  form(r.id?'Editar lembrete':'Novo lembrete', [{k:'title',label:'Lembrete',value:r.title||''},{k:'date',label:'Data',type:'date',value:r.date||dkey()},{k:'time',label:'Horário (opcional)',type:'time',value:r.time||''},{k:'note',label:'Observação',value:r.note||''}], x=>{
    const o={id:r.id||uid(),title:x.title.trim()||'Lembrete',date:x.date||dkey(),time:x.time||'',note:x.note.trim()||'',done:!!r.done};
    if(r.id) S.reminders[S.reminders.findIndex(y=>y.id===r.id)]=o; else S.reminders.push(o);
  }, r.id?()=>{S.reminders=S.reminders.filter(x=>x.id!==r.id);}:null);
}
function vLoja() {
  const bal = coins(), rw = [...S.settings.rewards].sort((a, c) => a.at - c.at);
  let out = `<div class="card center">${ic('coin', 'xl')}<div class="big">${bal}</div><div class="mut">moedas disponíveis</div></div>`;
  out += `<div class="card">${sec('gift', 'Loja', `<button class="btn sm ghost" data-a="addrw">${ic('plus')}Prêmio</button>`)}<div class="mut">Os prêmios e os preços são seus. Sugestão: prêmios que não sejam comida nem descanso básico.</div>${rw.map(r => `<div class="item"><div class="t"><b>${esc(r.title)}</b><div class="mut">${r.at} moedas</div></div><button class="btn sm ${bal >= r.at ? '' : 'ghost'}" data-a="buyrw" data-v="${r.id}">Resgatar</button>${ib('edit', 'Editar prêmio', 'editrw', r.id)}</div>`).join('')}</div>`;
  out += `<div class="card"><h3 class="px">Como ganhar</h3><div class="mut">+1 por missão marcada (as que você definir) · +1 bloco de estudo · +2 treino guiado concluído · +1 meta de água · +1 por dia limpo ou feito nos desafios · +10 por rodada completa · +1 por ideia feita com a Nayara, em casa ou na família · +1 por lição de Aprender (até 3 por dia) · +1 por ação da Evolução da vida. Moedas não expiram e nunca são tiradas.</div></div>`;
  out += `<div class="card">${sec('lightbulb-on', 'Ideias de prêmios')}<div class="mut">Toque para adicionar à sua loja (você edita o preço depois).</div>${REW.map((g, gi) => `<div class="grp">${g[0]}</div><div class="chips wrapc">${g[1].map((r, i) => `<button class="chip" data-a="addrwsug" data-v="${gi}" data-w="${i}">${esc(r[0])} · ${r[1]}</button>`).join('')}</div>`).join('')}</div>`;
  const bd = BADGES();
  out += `<div class="card">${sec('trophy', 'Conquistas', `<span class="mut">${bd.filter(x => x[1]).length}/${bd.length}</span>`)}${bd.map(([n, ok]) => `<div class="item"><div class="t ${ok ? '' : 'mut'}">${esc(n)}</div>${ok ? ic('check') : ic('pin', 'sm')}</div>`).join('')}</div>`;
  if (S.spent.length) out += `<div class="card"><h3 class="px">Resgatados</h3>${[...S.spent].reverse().slice(0, 8).map(x => `<div class="item"><div class="t">${esc(x.title)}</div><span class="mut">${sd2(x.date)} · −${x.cost}</span></div>`).join('')}</div>`;
  return out;
}
function dayReport(k = dkey()) {
  const dt = new Date(k + 'T12:00'), dow = dt.getDay();
  const hs = S.habits.filter(h => h.days.includes(dow) && (!S.hardDay[k] || isMin(h))), dn = hs.filter(h => stOf(k, h.id) === 'done').length;
  const wk = S.workouts.filter(w => w.date === k).map(w => w.name).join(', ');
  const ms = S.meals[k] || [], md = S.mood[k] || {}, st = S.study[dow] || {}, pr = (S.prios[k] || []).map(p => p && p.t).filter(Boolean);
  const wts = S.weights.find(x => x.date === k), ch = S.challenges.filter(c => !c.arq).map(c => `${c.title}: ${Math.min(c.days, chDays(c))}/${c.days}${c.log[k] === 'ok' ? ' (hoje ok)' : ''}`).join('; ');
  const rp = typeof rpgStats === 'function' ? rpgStats() : null;
  const nx = typeof journeyNext === 'function' ? journeyNext().slice(0,3).map(x=>x.title).join(' | ') : '';
  const sat = dow === 6 ? ((S.saturdayLog||{})[k]||{}) : null;
  const satText = sat ? `\nSábado: Python ${sat.pythonDone?'feito':'pendente'}; ${sat.focus==='animae'?'ANIMAE':'Portfólio'} ${sat.focusDone?'feito':'pendente'}${sat.note?' — '+sat.note:''}` : '';
  return `Sistema XP · registro do dia ${k}\nNível: ${rp ? rp.level + ' · ' + rp.total + ' XP' : '—'}\nMissões: ${dn}/${hs.length}\nEstudo: ${(S.studyLog[k] && S.studyLog[k].done) ? 'feito' : 'não feito'} — ${st.theme || '—'}\nÁgua: ${L(S.water[k] || 0)} L\nTreino: ${wk || '—'}\nDieta: ${Math.round(sum(ms, 'kcal'))} kcal, ${Math.round(sum(ms, 'prot'))} g proteína\nPeso: ${wts ? r1(num(wts.kg)) + ' kg' : '—'}\nDesafios: ${ch || '—'}\nHumor/energia: ${md.m || '—'}/${md.e || '—'}\nPrioridades: ${pr.join(' | ') || '—'}\nPróximas ações: ${nx || '—'}\nLições: ${S.learn.days[k] || 0}\nMoedas: ${coins()}${satText}`;
}
function weekSummary(ws) {
  const days = [...Array(7)].map((_, i) => addD(ws, i)), ks = days.map(d => dkey(d)), today = dkey(), past = ks.filter(k => k <= today), a = ks[0], z = ks[6];
  const pw = pctWeek(ws), sd = days.filter(d => d.getDay() >= 1 && d.getDay() <= 5 && S.studyLog[dkey(d)] && S.studyLog[dkey(d)].done).length, sdMax = days.filter(d => d.getDay() >= 1 && d.getDay() <= 5 && dkey(d) <= today).length;
  const wk = S.workouts.filter(w => w.date >= a && w.date <= z).length, g = num(S.settings.waterGoal), wd = days.filter(d => g && (S.water[dkey(d)] || 0) >= g && dkey(d) <= today).length;
  const pom = ks.reduce((t, k) => t + (S.pomo[k] || 0), 0), les = ks.reduce((t, k) => t + (S.learn.days[k] || 0), 0), hardN = ks.filter(k => S.hardDay[k]).length;
  const rdn = Object.values((S.road && S.road.done) || {}).filter(d => d >= a && d <= z).length;
  const wts = S.weights.filter(x => x.date >= a && x.date <= z).sort((p, q) => p.date.localeCompare(q.date)), dw = wts.length >= 2 ? num(wts[wts.length - 1].kg) - num(wts[0].kg) : null;
  const wins = [], adj = [];
  if (pw !== null && pw >= 70) wins.push(`Missões em ${pw}%`); if (sd >= 3) wins.push(`${sd} dias de estudo`); if (wk >= 3) wins.push(`${wk} treinos`); if (les >= 3) wins.push(`${les} lições`); if (rdn) wins.push(`${rdn} tarefa${rdn > 1 ? 's' : ''} do Roadmap concluída${rdn > 1 ? 's' : ''}`); if (hardN) wins.push(`${hardN} dia${hardN > 1 ? 's' : ''} difícil${hardN > 1 ? 'is' : ''} atravessado${hardN > 1 ? 's' : ''} sem zerar`);
  if (sdMax >= 3 && sd < Math.ceil(sdMax / 2)) adj.push('Estudo da manhã ficou abaixo da metade. Tente começar só com 10 minutos.');
  if (g && past.length >= 3 && wd < Math.ceil(past.length / 2)) adj.push('Água abaixo da meta na maior parte dos dias. Deixe uma garrafa à vista.');
  if (pw !== null && pw < 50) adj.push('Poucas missões feitas. Escolha 3 que importam e deixe as outras como bônus.');
  if (!adj.length) adj.push('Mantenha o ritmo. Escolha só uma coisa para melhorar na próxima semana.');
  const txt = `Sistema XP · resumo da semana ${short(ws)} a ${short(addD(ws, 6))}\nMissões: ${pw === null ? '—' : pw + '%'} · Estudos: ${sd}/${sdMax || 5} · Treinos: ${wk} · Água na meta: ${wd} dias\nLições: ${les} · Roadmap concluído: ${rdn} · Dias difíceis: ${hardN}\nPeso: ${dw === null ? '—' : (dw > 0 ? '+' : '') + r1(dw) + ' kg'}\nO que foi bem: ${wins.join('; ') || '—'}\nAjuste sugerido: ${adj[0]}`;
  return { wins, adj, txt, pom, les, rdn, hardN, dw };
}
const pvSeg = () => `<div class="chips seg">${[['sem', 'Semana'], ['mes', 'Mês']].map(([i, l]) => `<button class="chip ${(ui.pv || 'sem') === i ? 'on' : ''}" data-a="pv" data-v="${i}">${l}</button>`).join('')}</div>`;
function vProg() { return pvSeg() + ((ui.pv || 'sem') === 'mes' ? vMes() : vProgSem() + acc('prev', `${ic('note')}<span>Revisão da semana (20 min)</span>`, (S.reviews[dkey(wkStart())] || {}).ok ? 'feita' : '', `<button class="btn ghost full" data-a="mtab" data-v="rev">${ic('edit')}Abrir revisão</button>`, false)); }
function vProgSem() {
  const ws = wkStart(addD(new Date(), 7 * ui.wo)), days = [...Array(7)].map((_, i) => addD(ws, i)), today = dkey();
  const hs = S.habits.filter(h => days.some(d => h.days.includes(d.getDay())));
  const pw = pctWeek(ws);
  const sd = days.filter(d => d.getDay() >= 1 && d.getDay() <= 5 && S.studyLog[dkey(d)] && S.studyLog[dkey(d)].done).length;
  const wkc = S.workouts.filter(w => w.date >= dkey(ws) && w.date <= dkey(addD(ws, 6))).length;
  const g = num(S.settings.waterGoal), wd = days.filter(d => g && (S.water[dkey(d)] || 0) >= g).length;
  const moods = days.map(d => S.mood[dkey(d)]).filter(x => x && x.m);
  const wsum = weekSummary(ws);
  let out = `<div class="row sp card slim">${ib('chevron-left', 'Semana anterior', 'wo', -1)}<b>${short(ws)} – ${short(addD(ws, 6))}${ui.wo === 0 ? ' (esta semana)' : ''}</b>${ib('chevron-right', 'Próxima semana', 'wo', 1)}</div>`;
  out += `<div class="card">${sec('trending-up', 'Resumo da semana')}<div class="grp">O que foi bem</div><div>${wsum.wins.length ? wsum.wins.map(x => '· ' + esc(x)).join('<br>') : '<span class="mut">Semana ainda começando.</span>'}</div><div class="grp">Ajuste sugerido</div><div>${esc(wsum.adj[0])}</div><div class="mut">Regras simples do app. Para uma análise completa, cole o resumo no Claude com Sistema XP.</div><button class="btn full" data-a="copyweek" data-v="${ui.wo}">${ic('copy')}Copiar resumo da semana</button></div>`;
  out += `<div class="grid3"><div><b>${pw === null ? '—' : pw + '%'}</b><small>missões</small></div><div><b>${sd}/5</b><small>estudos</small></div><div><b>${wkc}</b><small>treinos</small></div></div>`;
  out += `<div class="grid3"><div><b>${wd}/7</b><small>água na meta</small></div><div><b>${S.challenges.map(c => chDays(c)).reduce((a, x) => a + x, 0)}</b><small>dias de desafio</small></div><div><b>${S.settings.gamify ? coins() : '—'}</b><small>moedas</small></div></div>`;
  out += `<div class="card"><h3 class="px">Missões da semana</h3><div class="scroll"><table class="g"><tr><th></th>${days.map(d => `<th>${DN[d.getDay()][0]}</th>`).join('')}</tr>${hs.map(h => `<tr><td>${esc(h.title.replace(/ \(.*\)/, ''))}</td>${days.map(d => { const k = dkey(d); if (!h.days.includes(d.getDay())) return '<td class="mut">·</td>'; const s = stOf(k, h.id); return `<td>${k > today ? '' : (SI[s] ? ic(SI[s], 'sm') : '<span class="mut">○</span>')}</td>`; }).join('')}</tr>`).join('')}<tr><td>Estudo</td>${days.map(d => { const k = dkey(d), w = d.getDay(); if (w === 0) return '<td class="mut">·</td>'; return `<td>${k > today ? '' : (S.studyLog[k] && S.studyLog[k].done ? ic('check', 'sm') : '<span class="mut">○</span>')}</td>`; }).join('')}</tr><tr><td>Água</td>${days.map(d => { const k = dkey(d); return `<td>${k > today ? '' : (g && (S.water[k] || 0) >= g ? ic('check', 'sm') : '<span class="mut">○</span>')}</td>`; }).join('')}</tr></table></div><div class="mut">check feito · meio parcial · seta adiado · traço não se aplica · ○ em aberto. Sem sequência a perder.</div></div>`;
  const hist = [3, 2, 1, 0].map(i => { const w = wkStart(addD(new Date(), -7 * i)); return { l: short(w), p: pctWeek(w) }; });
  out += `<div class="card"><h3 class="px">Últimas 4 semanas</h3><div class="hist">${hist.map(h => `<div style="height:${h.p || 0}%"><small>${h.p === null ? '' : h.p + '%'}</small></div>`).join('')}</div><div class="row sp mut">${hist.map(h => `<span>${h.l}</span>`).join('')}</div></div>`;
  if (moods.length) out += `<div class="card"><h3 class="px">Humor médio (privado)</h3><div class="big">${(moods.reduce((a, x) => a + x.m, 0) / moods.length).toFixed(1)} / 5</div></div>`;
  const st = monthStats(dkey().slice(0, 7));
  out += `<div class="card">${sec('note', 'Resumo para o Notion')}<div class="mut">Copie o resumo do dia e cole em qualquer conversa com o Claude começando por <b>Sistema XP</b>. Ele registra na sua planilha.</div><button class="btn pri full" data-a="notion">${ic('copy')}Copiar resumo de hoje</button></div>`;
  return out;
}
function vHab() {
  let out = `<div class="card">${sec('checklist', 'Missões recorrentes', `<button class="btn sm" data-a="addhab">${ic('plus')}Nova</button>`)}<div class="mut">Escudo = aparece no Dia difícil. Moeda = dá moeda. Comida, descanso e fé não dão moeda por padrão.</div>`;
  ['m', 't', 'n'].forEach(w => { const hs = S.habits.filter(h => h.when === w).sort((a, c) => (a.ord ?? 50) - (c.ord ?? 50)); if (!hs.length) return; out += `<div class="grp">${WH[w]}</div>` + hs.map(h => `<div class="item" data-a="edithab" data-v="${h.id}" role="button" tabindex="0"><div class="t">${esc(h.title)}<div class="mut">${h.days.length === 7 ? 'todo dia' : h.days.map(d => DN[d]).join(', ') || 'sem dias'}</div></div><span class="row">${h.hard ? ic('shield', 'sm') : ''}${h.pts ? ic('coin', 'sm') : ''}</span></div>`).join(''); });
  return out + '</div>';
}
function vExp() {
  return `<div class="card">${sec('lightbulb-on', 'Quero explorar', `<button class="btn sm" data-a="addexp">${ic('plus')}Item</button>`)}<div class="mut">Hobby: história, biologia, psicologia, medicina, o que bater vontade. Sem prazo, sem tarefa, sem atraso.</div>${S.explore.map(x => `<div class="item"><div class="t"><b>${esc(x.title)}</b><div class="mut">${esc(x.subject)}</div></div>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">abrir</a>` : ''}${ib('edit', 'Editar', 'editexp', x.id)}</div>`).join('') || '<div class="mut">Lista vazia: tudo bem.</div>'}</div>`;
}
function vLaz() {
  return `<div class="card">${sec('cloud-sun', 'Tempo livre', `<button class="btn sm" data-a="addlaz">${ic('plus')}Ideia</button>`)}<div class="mut">Só ideias, para quando bater a dúvida. Os horários livres nunca são preenchidos automaticamente.</div><div class="chips wrapc">${S.lazer.map((x, i) => `<button class="chip" data-a="dellaz" data-v="${i}">${esc(x)}</button>`).join('')}</div><div class="mut">Toque numa ideia para remover.</div></div>`;
}
function vRev() {
  const ws = wkStart(), wk = dkey(ws), r = S.reviews[wk] || {}, pw = pctWeek(ws);
  const sd = [1, 2, 3, 4, 5].filter(i => { const d = addD(ws, i - 1); return S.studyLog[dkey(d)] && S.studyLog[dkey(d)].done; }).length;
  let out = `<div class="card"><h3 class="px">Revisão · ${short(ws)}</h3><div class="mut">Leva uns 20 minutos. Missões: ${pw === null ? '—' : pw + '%'} · Estudos: ${sd}/5 · Treinos: ${S.workouts.filter(w => w.date >= wk).length}</div>
<label>O que funcionou?</label><textarea data-c="rv" data-v="ok">${esc(r.ok)}</textarea>
<label>O que ajustar?</label><textarea data-c="rv" data-v="adj">${esc(r.adj)}</textarea>
<label>Prioridades da próxima semana</label><input data-c="rv" data-v="p1" value="${esc(r.p1)}" placeholder="1"><input data-c="rv" data-v="p2" value="${esc(r.p2)}" placeholder="2"><input data-c="rv" data-v="p3" value="${esc(r.p3)}" placeholder="3"></div>`;
  const past = Object.keys(S.reviews).filter(k => k !== wk).sort().reverse().slice(0, 4);
  if (past.length) out += `<div class="card"><h3 class="px">Anteriores</h3>${past.map(k => `<details><summary><span>Semana de ${sd2(k)}</span></summary><div class="mut">Funcionou: ${esc(S.reviews[k].ok)}<br>Ajustar: ${esc(S.reviews[k].adj)}</div></details>`).join('')}</div>`;
  return out;
}
function vCfg() {
  const s = S.settings, cloud = s.sync.key ? (s.cloudLast ? 'Na nuvem (Notion): ' + new Date(s.cloudLast).toLocaleString('pt-BR') + '. Atualiza sozinho.' : 'Ainda não foi para a nuvem.') : 'Sem nuvem: coloque a chave do app em Notion, acima.';
  const sw = (act, on, label, hint) => `<div class="set"><div class="grow"><b>${label}</b>${hint ? `<div class="mut">${hint}</div>` : ''}</div><button class="sw" role="switch" aria-checked="${!!on}" aria-label="${label}" data-a="${act}"><i></i></button></div>`;
  const grupo = t => `<h2 class="set-h">${t}</h2>`;
  return `${grupo('Geral')}<div class="card"><div class="chips seg" role="group" aria-label="Aparência">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, l]) => `<button class="chip ${(s.theme || 'auto') === v ? 'on' : ''}" data-a="theme" data-v="${v}" aria-pressed="${(s.theme || 'auto') === v}">${l}</button>`).join('')}</div>${sw('college', s.college, 'Modo faculdade', 'Aulas de seg a sex, 19h–22h')}${sw('gam', s.gamify, 'Moedas e Loja')}</div>
${grupo('Avisos')}${pushCard()}
${acc('cfgcal', `<span>Calendário e cachorros</span>`, '', `<div class="mut">Alternativa aos avisos do app: baixe e toque em Adicionar tudo no Calendário do iPhone.</div><button class="btn ghost full" data-a="ics">${ic('download')}Baixar avisos (Calendário)</button><div class="grp">Cuidados dos cachorros</div>${(S.pet || []).map(p => `<div class="item"><div class="t">${esc(p.title)}<div class="mut">A cada ${p.every} dias${p.last ? ' · último ' + sd2(p.last) : ''}</div></div>${ib('edit', 'Editar ' + p.title, 'editpet', p.id)}</div>`).join('')}<button class="btn sm ghost" data-a="addpet">${ic('plus')}Cuidado</button>`, false)}
${grupo('Notion e backup')}<div class="card">${sw('synctog', s.sync.on, 'Enviar o dia sozinho', s.sync.last ? 'Último envio: ' + new Date(s.sync.last).toLocaleString('pt-BR') : 'Ainda não enviou')}<div class="set col"><button class="btn full" data-a="export">${ic('download')}Exportar backup</button><div class="mut">${cloud}${s.lastBackup ? ' Último arquivo: ' + s.lastBackup.split('-').reverse().join('/') + '.' : ''} As fotos não entram.</div></div></div>
${acc('cfgnot', `<span>Chave e link do Notion</span>`, s.sync.key ? 'chave salva' : 'falta a chave', `<label>Chave do app</label><input data-c="synckey" type="password" autocomplete="off" value="${esc(s.sync.key)}" placeholder="a mesma do Netlify (APP_KEY)"><button class="btn ghost full" data-a="syncnow">${ic('upload')}Enviar hoje agora</button><label>Link do seu Notion</label><input data-c="notion" type="url" value="${esc(s.notion || '')}" placeholder="https://notion.so/…">${s.notion ? `<a href="${esc(s.notion)}" target="_blank" rel="noopener">${ic('external-link')}Abrir Notion</a>` : ''}`, !s.sync.key)}
${acc('cfgrest', `<span>Restaurar</span>`, '', `${s.sync.key ? `<div class="row"><button class="btn ghost sm grow" data-a="cbk">${ic('upload')}Salvar na nuvem</button><button class="btn ghost sm grow" data-a="crest">${ic('download')}Trazer da nuvem</button></div>` : ''}<label>Restaurar de arquivo</label><input type="file" accept=".json,application/json" data-c="restore">`, false)}
${acc('cfgadv', `<span>Avançado</span>`, APP_V, `<div class="grp">Listas</div><div class="row wrap"><button class="btn sm ghost" data-a="mtab" data-v="exp">${ic('lightbulb-on')}Quero explorar</button><button class="btn sm ghost" data-a="mtab" data-v="laz">${ic('cloud-sun')}Ideias de tempo livre</button></div>
<div class="grp">Conexão</div><label>Endereço da função</label><input data-c="syncurl" value="${esc(s.sync.url)}">
<div class="grp">Backup em texto</div><div class="row wrap"><button class="btn sm ghost" data-a="copy">${ic('copy')}Copiar</button><button class="btn sm ghost" data-a="paste">${ic('upload')}Colar</button></div>
<button class="btn danger full" data-a="wipe">${ic('trash')}Apagar tudo deste aparelho</button><div class="mut">Versão do app: ${APP_V}</div>`, false)}`;
}

/* ---------- render / nav ---------- */
const TABS = [['hoje', 'sun', 'Hoje'], ['corpo', 'human-run', 'Corpo'], ['estudos', 'book-open', 'Estudos'], ['desafios', 'shield', 'Desafios'], ['mais', 'more-horizontal', 'Mais']];
const chipMem = { sig: '', pos: [] };
let rq = 0;
function render() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; renderNow(); }); }
function renderNow() {
  chipMem.pos = [...document.querySelectorAll('#view .chips, #top .chips')].map(c => c.scrollLeft);
  const n = new Date(), k = dkey(n), hr = n.getHours();
  const titles = { hoje: [hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite', `${DF[n.getDay()]}, ${n.getDate()}/${n.getMonth() + 1}`], corpo: ['Corpo', 'Treino 3x por semana, dieta e evolução'], estudos: ['Estudos', dkey() <= '2027-03-07' ? 'Só de manhã. Noites e domingo livres.' : 'Só de manhã. Noites e domingo livres.'], desafios: ['Desafios', 'Detox e melhorar'], mais: ['Mais', 'Jornada, dinheiro, semana e ajustes'] };
  let [h, p] = titles[ui.tab];
  /* migalhas: o título mostra a tela em que você está e o caminho até ela */
  const MN = { jor: 'Jornada', din: 'Dinheiro', prog: 'Semana', eu: 'Eu', hab: 'Missões', cfg: 'Ajustes', vida: 'Mapa da vida', rem: 'Lembretes', loja: 'Loja', rev: 'Revisão', pork: 'Porkinho', exp: 'Quero explorar', laz: 'Tempo livre' };
  const MP = { vida: 'jor', rem: 'jor', loja: 'jor', rev: 'prog', pork: 'din', exp: 'cfg', laz: 'cfg' };
  const crumb = (...a) => a.map((x, i) => i < a.length - 1 ? `<button class="crumb" data-a="${x[1]}" data-v="${x[2]}">${esc(x[0])}</button>` : `<b>${esc(x[0])}</b>`).join('<span aria-hidden="true">›</span>');
  if (ui.tab === 'mais' && MN[ui.mais]) { h = MN[ui.mais]; const par = MP[ui.mais]; p = `<nav class="crumbs" aria-label="Você está em">${crumb(['Mais', 'mtab', 'jor'], ...(par ? [[MN[par], 'mtab', par]] : []), [MN[ui.mais]])}</nav>`; }
  else if (ui.tab === 'corpo') { const CN = { saude:'Resumo', treino: 'Treino', dieta: 'Dieta', metas: 'Evolução' }; p = `<nav class="crumbs" aria-label="Você está em">${crumb(['Corpo', 'ctab', 'saude'], [CN[ui.corpo] || 'Treino'])}</nav>`; }
  else if (ui.tab === 'desafios') p = `<nav class="crumbs" aria-label="Você está em">${crumb(['Desafios', 'dt', 'detox'], [ui.dt === 'melhorar' ? 'Melhorar' : 'Detox'])}</nav>`;
  else p = esc(p);
  if (ui.tab === 'corpo' || ui.tab === 'desafios' || (ui.tab === 'mais' && MN[ui.mais] && !MP[ui.mais])) p = '';
  const onCfg = ui.tab === 'mais' && ['cfg', 'exp', 'laz'].includes(ui.mais), onLoja = ui.tab === 'mais' && ui.mais === 'loja';
  const calmo = !(ui.tab === 'mais' && ui.mais === 'loja'), nn = notifs().length, hud = `<div class="hud"><button data-a="notif" aria-label="Avisos${nn ? ': ' + nn : ''}">${ic('bell')}${nn ? (calmo ? '<span class="ndot"></span>' : `<span class="nbadge">${nn}</span>`) : ''}</button><button data-a="cfg" class="${onCfg ? 'on' : ''}" aria-label="Ajustes" ${onCfg ? 'aria-current="page"' : ''}>${ic('sliders')}</button>${S.settings.gamify && !calmo ? `<button data-a="loja" class="${onLoja ? 'on' : ''}" aria-label="Moedas: abrir loja" ${onLoja ? 'aria-current="page"' : ''}>${ic('coin')}<span>${coins()}</span></button>` : ''}${calmo ? '' : `<span>${ic('drop')}<span>${L(S.water[k] || 0)}/${L(num(S.settings.waterGoal))} L</span></span>`}</div>`;
  const prev = /github\.io$/.test(location.hostname) ? `<div class="banner warn">${ic('info-box')}<span>Versão web provisória. Treino, rotina e fotos funcionam. Planilha, Notion e avisos voltam no app oficial dia 20/11 (leve um backup para lá).</span></div>` : '';
  $('#top').innerHTML = `${hud}${prev}<h1 class="px">${esc(h)}</h1>${p ? `<div class="subt">${p}</div>` : ''}`;
  $('#view').innerHTML = { hoje: vHoje, corpo: vCorpo, estudos: vEstudos, desafios: vDesafios, mais: vMais }[ui.tab]();
  $('#nav').innerHTML = TABS.map(([i, c, l]) => `<button class="${ui.tab === i ? 'on' : ''}" data-a="tab" data-v="${i}" aria-label="${l}" ${ui.tab === i ? 'aria-current="page"' : ''}>${ic(c)}<span>${l}</span></button>`).join('');
  hydratePhotos();
  const sig = ui.tab, same = sig === chipMem.sig;
  document.querySelectorAll('#view .chips, #top .chips').forEach((c, i) => {
    if (c.classList.contains('wrapc')) return;
    if (same && chipMem.pos[i] != null) c.scrollLeft = chipMem.pos[i];
    const on = c.querySelector('.on'); if (!on) return;
    const l = on.offsetLeft, r = l + on.offsetWidth; if (l >= c.scrollLeft && r <= c.scrollLeft + c.clientWidth) return;
    c.scrollLeft = Math.max(0, l - 16);
  });
  chipMem.sig = sig;
  pillThumbs();
  diaSobe();
  document.querySelectorAll('.wchart').forEach(c => { c.scrollLeft = c.scrollWidth; });
}

/* v104: o fundo escuro em pílula desliza da opção anterior até a tocada. A tela é redesenhada a cada toque, por isso a posição antiga fica guardada. */
const pillMem = {};
function pillThumbs() {
  document.querySelectorAll('.seg').forEach(s => {
    const on = s.querySelector('.chip.on'), first = s.querySelector('.chip');
    let t = s.querySelector('.thumb');
    if (!on || !on.offsetWidth) { if (t) t.remove(); return; }
    const key = first.dataset.a, to = { x: on.offsetLeft, w: on.offsetWidth }, from = pillMem[key];
    if (!t) { t = document.createElement('i'); t.className = 'thumb'; t.setAttribute('aria-hidden', 'true'); s.prepend(t); }
    const put = p => { t.style.transform = 'translateX(' + p.x + 'px)'; t.style.width = p.w + 'px'; };
    t.style.transition = 'none'; put(from || to); void t.offsetWidth; t.style.transition = ''; put(to);
    pillMem[key] = to;
  });
}
addEventListener('resize', pillThumbs);
if (document.fonts) document.fonts.ready.then(pillThumbs);

/* v104: ao marcar, o próximo sobe com um movimento leve e aparece "Desfazer" */
let diaAtual = null;
function diaSobe() {
  const el = document.querySelector('.dia-agora b'), nome = el ? el.textContent : '';
  if (diaAtual !== null && nome && nome !== diaAtual) el.parentNode.classList.add('entra');
  diaAtual = el ? nome : null;
}
function desfazerToast(fn) {
  let e = $('#desfaz'); if (!e) { e = document.createElement('div'); e.id = 'desfaz'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
  e.innerHTML = '<span>Marcado como feito</span><button type="button">Desfazer</button>'; e.className = 'on';
  const fim = () => { e.className = ''; e.innerHTML = ''; };
  e.querySelector('button').onclick = () => { fim(); fn(); render(); };
  clearTimeout(desfazerToast.t); desfazerToast.t = setTimeout(fim, 6000);
}
function comDesfazer() {
  [['focot', v => !!((S.focoLog || {})[dkey()] || {})[v]], ['conDone', v => !!conStore().done[v]]].forEach(([nome, feito]) => {
    const orig = A[nome];
    A[nome] = v => { const antes = feito(v), r = orig(v); if (!antes && feito(v)) desfazerToast(() => orig(v)); else if ($('#desfaz')) $('#desfaz').className = ''; return r; };
  });
}

/* ---------- ações ---------- */
function finishSession() {
  const s = S.session; if (!s) return;
  if (s.done.length) {
    const by = {}; s.done.forEach(x => (by[x.ex] = by[x.ex] || []).push(x));
    const notes = Object.keys(by).map(e => `${e}: ${by[e].map(x => `${x.kg || '—'}kg×${x.reps}`).join(', ')}`).join('\n');
    S.workouts.push({ id: uid(), date: dkey(), name: s.name, dur: String(Math.max(1, Math.round((Date.now() - s.start) / 60000))), notes, sets: s.done });
    ui.flash = `Treino concluído!${S.settings.gamify ? ' +2 moedas' : ''}`;
  }
  S.session = null; ui.corpo = 'treino';
}
function parsePlan(txt) {
  return String(txt).split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0]).map(p => ({ name: p[0], sets: Math.max(1, Math.round(num(p[1]) || 3)), reps: p[2] || '8–12', rest: Math.round(num(p[3]) || 90) }));
}
const planText = p => p.ex.map(e => `${e.name} | ${e.sets} | ${e.reps} | ${e.rest}`).join('\n');
const planFields = p => [{ k: 'name', label: 'Nome do treino', value: p.name }, { k: 'ex', label: 'Exercícios (um por linha: nome | séries | reps | descanso em segundos)', type: 'textarea', value: p.ex ? planText(p) : '', ph: 'Leg press | 3 | 10–12 | 90' }];
const chFields = c => [{ k: 'title', label: 'Nome', value: c.title }, { k: 'days', label: 'Duração', type: 'select', value: c.days, options: [[10, '10 dias'], [14, '14 dias'], [15, '15 dias'], [30, '30 dias']] }, { k: 'done', label: 'Quantos dias já cumpri (antes de hoje)', type: 'number', value: c.log ? Math.min(c.days, chDays(c)) : 0 }];
function newCh(kind, title, days, done) {
  const c = mkCh(title || 'Desafio', kind, Math.max(1, Math.round(num(days) || 14)));
  if (num(done) > 0) backfill(c, Math.min(c.days - 1, Math.round(num(done))));
  S.challenges.push(c);
}
const A = {
  tab: v => { ui.tab = v; if (v === 'mais' && ['cfg', 'exp', 'laz'].includes(ui.mais)) ui.mais = 'jor'; window.scrollTo(0, 0); },
  cfg: () => { ui.tab = 'mais'; ui.mais = 'cfg'; window.scrollTo(0, 0); },
  semferiado: () => { S.settings.semFeriado = Object.assign({}, S.settings.semFeriado, { [dkey()]: 1 }); save(); toast('Ok: hoje fica a rotina normal.'); },
  icsskip: () => { S.settings.icsSkip = dkey(); save(); },
  icsfin: () => { downloadIcs('fin'); return false; },
  prcyc: v => { const k = dkey(); S.prios[k] = S.prios[k] || [{}, {}, {}]; const p = S.prios[k][v] = S.prios[k][v] || {}, cs = p.s || (p.d ? 'done' : ''); p.s = cs === '' ? 'done' : cs === 'done' ? 'no' : ''; p.d = p.s === 'done'; save(); },
  hv: v => { ui.hv = v; },
  es: v => { ui.es = v; ui.ls = null; },
  loja: () => { ui.tab = 'mais'; ui.mais = 'loja'; window.scrollTo(0, 0); },
  gotolearn: () => { ui.tab = 'estudos'; ui.es = 'aprender'; ui.ls = null; window.scrollTo(0, 0); },
  gotodes: () => { ui.tab = 'desafios'; window.scrollTo(0, 0); },
  welcome: () => { S.settings.welcomed = true; save(); },
  cyc: v => { const k = dkey(); S.log[k] = S.log[k] || {}; const i = ST.indexOf(S.log[k][v] || ''); const nx = ST[(i + 1) % ST.length]; if (nx) S.log[k][v] = nx; else delete S.log[k][v]; save(); },
  focot: v => { const k = dkey(), l = S.focoLog = S.focoLog || {}, d = l[k] = l[k] || {}; d[v] = !d[v]; if (v === 'est') S.studyLog[k] = Object.assign({}, S.studyLog[k], { done: d[v] }); save(); },
  focoed: () => { ui.focoEdit = !ui.focoEdit; },
  focoadd: v => { const t = (prompt('Nome do bloco (ex.: Desenhar, Ler):') || '').trim(); if (!t) return false; S.focoItems = focoItems().concat([{ id: 'x' + Date.now().toString(36), t: t.slice(0, 40), w: v || 'm' }]); save(); },
  focomv: v => { S.focoItems = focoItems().map(x => x.id === v ? Object.assign({}, x, { w: { m: 't', t: 'n', n: 'm' }[x.w] }) : x); save(); },
  focoren: v => { const it = focoItems().find(x => x.id === v); if (!it) return false; const t = (prompt('Novo nome:', it.t) || '').trim(); if (!t) return false; S.focoItems = focoItems().map(x => x.id === v ? Object.assign({}, x, { t: t.slice(0, 40) }) : x); save(); },
  focodel: v => { if (!confirm('Tirar este bloco da Home? (O histórico não é apagado.)')) return false; S.focoItems = focoItems().filter(x => x.id !== v); save(); },
  focooff: () => { S.settings.foco = false; ui.hv='hoje'; save(); },
  focoon: () => { S.settings.foco = true; ui.hv='hoje'; save(); },
  hard: () => { const k = dkey(); S.hardDay[k] = !S.hardDay[k]; save(); },
  respirar: () => { respirar(); return false; },
  dumpdel: v => { S.dump = (S.dump || []).filter(d => d.id !== v); save(); toast('Soltou. Menos uma coisa na cabeça.'); },
  nightdone: () => { const k = dkey(), c = S.studyLog[k] || {}; S.studyLog[k] = Object.assign({}, c, { night: !c.night }); save(); },
  studydone: () => { const k = dkey(); S.studyLog[k] = Object.assign({}, S.studyLog[k], { done: !(S.studyLog[k] && S.studyLog[k].done) }); save(); },
  satpython: () => { const k=dkey(), l=S.saturdayLog[k]=S.saturdayLog[k]||{}; l.pythonDone=!l.pythonDone; save(); },
  satfocus: v => { if (!['portfolio','pim'].includes(v)) return false; const k=dkey(), l=S.saturdayLog[k]=S.saturdayLog[k]||{}; if(l.focus!==v){l.focus=v;l.focusDone=false;} save(); },
  satfocusdone: () => { const k=dkey(), l=S.saturdayLog[k]=S.saturdayLog[k]||{}; l.focus=l.focus||'portfolio';l.focusDone=!l.focusDone;save(); },
  satsync: () => { doSync(false); return false; },
  mood: (v, w) => { const k = dkey(); S.mood[k] = S.mood[k] || {}; S.mood[k][v] = S.mood[k][v] === +w ? undefined : +w; save(); ui.open.mood = true; },
  water: v => { const k = dkey(); S.water[k] = Math.max(0, (S.water[k] || 0) + Number(v)); save(); },
  waterrec: v => { S.settings.waterGoal = String(v); save(); },
  chedit: () => { ui.chEdit = !ui.chEdit; },
  charq: v => { const c = S.challenges.find(x => x.id === v); if (!c) return false; c.arq = 1; save(); toast('Saiu da lista. Está em "Fora da lista", na aba Desafios.'); },
  chback: v => { const c = S.challenges.find(x => x.id === v); if (c) { delete c.arq; save(); } },
  chok: v => { const c = S.challenges.find(x => x.id === v), k = dkey(); if (c.log[k] === 'ok') { delete c.log[k]; if (c.completedAt === k) { c.completedAt = null; c.rounds = Math.max(0, (c.rounds || 1) - 1); } } else { c.log[k] = 'ok'; if (!c.completedAt && chDays(c) >= c.days) { c.completedAt = k; c.rounds = (c.rounds || 0) + 1; } } save(); },
  chslip: v => { if (!confirm('Registrar que escorregou hoje? A rodada recomeça amanhã e você não perde as moedas já ganhas.')) return false; const c = S.challenges.find(x => x.id === v), k = dkey(); delete c.log[k]; c.slips.push(k); c.start = dkey(addD(new Date(), 1)); c.completedAt = null; save(); },
  chnew: v => { const c = S.challenges.find(x => x.id === v), k = dkey(); c.start = k; delete c.log[k]; c.completedAt = null; save(); },
  addch: v => { form('Novo desafio', [{ k: 'title', label: 'Nome', ph: v === 'melhorar' ? 'Ex.: Caminhar 20 minutos' : 'Ex.: Sem refrigerante' }, { k: 'days', label: 'Duração', type: 'select', value: 14, options: [[10, '10 dias'], [14, '14 dias'], [15, '15 dias'], [30, '30 dias']] }, { k: 'done', label: 'Quantos dias já cumpri (antes de hoje)', type: 'number', value: 0 }], r => newCh(v || (/^sem |parar|largar|detox/i.test(r.title) ? 'detox' : 'melhorar'), r.title, r.days, r.done)); return false; },
  sugch: v => { const t = SUG[+v]; form('Criar desafio', [{ k: 'title', label: 'Nome', value: t }, { k: 'days', label: 'Duração', type: 'select', value: 15, options: [[10, '10 dias'], [15, '15 dias'], [30, '30 dias']] }], r => newCh('melhorar', r.title, r.days, 0)); return false; },
  editch: v => { const c = S.challenges.find(x => x.id === v); form('Editar desafio', chFields(c), r => { c.title = r.title; c.days = Math.max(1, Math.round(num(r.days) || 14)); const have = chDays(c), want = Math.round(num(r.done)); if (want > have && !c.completedAt) { const t0 = c.start; backfill(c, Math.min(c.days - 1, want)); if (t0 < c.start) c.start = t0; } }, () => { S.challenges = S.challenges.filter(x => x.id !== v); }); return false; },
  dt: v => { ui.dt = v; },
  ju: v => { ui.ju = v; ui.ix = Math.floor(Math.random() * 50); },
  sort: () => { ui.ix = Math.floor(Math.random() * 50); },
  didit: v => { S.ideas.done.push({ t: v, d: dkey(), w: ui.ju }); ui.ix++; save(); toast('+1 moeda. Que legal!'); },
  addidea: () => { form('Nova ideia', [{ k: 't', label: 'Ideia' }], r => { if (r.t) S.ideas.mine.push({ id: uid(), w: ui.ju, t: r.t }); }); return false; },
  delidea: v => { S.ideas.mine = S.ideas.mine.filter(x => x.id !== v); save(); },
  aday: v => { ui.ad = +v; },
  addblk: v => { form('Novo bloco', blkFields({ t: '', s: '09:00', e: '10:00', type: 'flex' }), r => { S.schedule[v].push({ id: uid(), ...r }); }); return false; },
  editblk: (v, w) => { const x = (S.schedule[w] || []).find(y => y.id === v); if (!x) return false; form('Editar bloco', blkFields(x), r => Object.assign(x, r), () => { S.schedule[w] = S.schedule[w].filter(y => y.id !== v); }); return false; },
  sday: v => { ui.sd = +v; },
  addtrack: () => { form('Nova trilha', [{ k: 'name', label: 'Nome' }, { k: 'group', label: 'Grupo', value: 'Complementar' }, { k: 'now', label: 'Aula atual (opcional)' }, { k: 'link', label: 'Link do material', type: 'url' }], r => S.tracks.push({ id: uid(), ...r })); return false; },
  edittrack: v => { const t = S.tracks.find(x => x.id === v); form('Editar trilha', [{ k: 'name', label: 'Nome', value: t.name }, { k: 'group', label: 'Grupo', value: t.group }, { k: 'now', label: 'Aula atual', value: t.now }, { k: 'link', label: 'Link', type: 'url', value: t.link }], r => Object.assign(t, r), () => { S.tracks = S.tracks.filter(x => x.id !== v); }); return false; },
  tmstop: () => { ui.tm = null; },
  ctab: v => { ui.corpo = v; },
  startplan: v => { const p = S.plans.find(x => x.id === v); if (S.session && !confirm('Já existe um treino em andamento. Substituir?')) return false; S.session = { planId: p.id, name: p.name, ex: p.ex.map(e => ({ ...e })), i: 0, set: 1, done: [], restEnd: null, start: Date.now() }; save(); },
  setdone: () => { const s = S.session, ex = s.ex[s.i]; s.done.push({ ex: ex.name, set: s.set, kg: num($('#kg').value), reps: $('#rp').value }); if (s.set >= ex.sets) { s.i++; s.set = 1; if (s.i >= s.ex.length) { finishSession(); save(); return; } } else s.set++; s.restEnd = Date.now() + ex.rest * 1000; save(); },
  skiprest: () => { S.session.restEnd = null; save(); },
  skipex: () => { const s = S.session; s.i++; s.set = 1; s.restEnd = null; if (s.i >= s.ex.length) finishSession(); save(); },
  endsess: () => { if (!confirm('Encerrar o treino agora? O que você já fez fica salvo.')) return false; finishSession(); save(); },
  nextphase: () => { if (!confirm('Avançar de fase? Cada exercício ganha +1 série (máximo 4).')) return false; S.plans.forEach(p => p.ex.forEach(e => { e.sets = Math.min(4, +e.sets + 1); })); S.settings.phase = Math.min(3, (S.settings.phase || 1) + 1); S.settings.phaseSince = dkey(); save(); },
  addplan: () => { form('Novo modelo de treino', planFields({ name: '' }), r => S.plans.push({ id: uid(), name: r.name || 'Treino', ex: parsePlan(r.ex) })); return false; },
  editplan: v => { const p = S.plans.find(x => x.id === v); form('Editar treino', planFields(p), r => { p.name = r.name; p.ex = parsePlan(r.ex); }, () => { S.plans = S.plans.filter(x => x.id !== v); }); return false; },
  addwk: () => { form('Registrar treino', [{ k: 'date', label: 'Dia', type: 'date', value: dkey() }, { k: 'name', label: 'Nome', ph: 'Ex.: Treino A' }, { k: 'dur', label: 'Duração (min)', type: 'number' }, { k: 'notes', label: 'Exercícios, séries, cargas', type: 'textarea', ph: 'Supino 3x10 40kg…' }], r => S.workouts.push({ id: uid(), ...r })); return false; },
  editwk: v => { const w = S.workouts.find(x => x.id === v); form('Editar treino', [{ k: 'date', label: 'Dia', type: 'date', value: w.date }, { k: 'name', label: 'Nome', value: w.name }, { k: 'dur', label: 'Duração (min)', type: 'number', value: w.dur }, { k: 'notes', label: 'Exercícios', type: 'textarea', value: w.notes }], r => Object.assign(w, r), () => { S.workouts = S.workouts.filter(x => x.id !== v); }); return false; },
  addweight: () => { form('Peso', [{ k: 'date', label: 'Dia', type: 'date', value: dkey() }, { k: 'kg', label: 'kg', type: 'number' }], r => { S.weights.push({ id: uid(), ...r }); S.settings.calc.weight = r.kg; }); return false; },
  editph: v => { const p = S.photos.find(x => x.id === v); form('Foto', [{ k: 'date', label: 'Dia', type: 'date', value: p.date }, { k: 'kg', label: 'Peso nesse dia (kg, opcional)', type: 'number', value: p.kg }], r => Object.assign(p, r), () => { S.photos = S.photos.filter(x => x.id !== v); idbDel(v).catch(() => { }); }); return false; },
  usegoals: () => { const r = calcOut(); if (!r) return false; S.settings.dietKcal = String(Math.round(r.target)); S.settings.dietProt = String(r.protGoal); save(); ui.corpo = 'dieta'; ui.flash = 'Metas salvas. Ajuste depois de 2–3 semanas olhando seu peso real.'; },
  dd: v => { ui.md = dkey(addD(new Date(ui.md + 'T12:00'), +v)); },
  build: v => { openBuilder(v); return false; },
  repday: () => { const yk = dkey(addD(new Date(ui.md + 'T12:00'), -1)), k = ui.md; S.meals[k] = [...(S.meals[k] || []), ...(S.meals[yk] || []).map(x => ({ ...x, id: uid() }))]; save(); ui.flash = 'Dia de ontem copiado.'; },
  repmeal: v => { const yk = dkey(addD(new Date(ui.md + 'T12:00'), -1)), k = ui.md; S.meals[k] = [...(S.meals[k] || []), ...(S.meals[yk] || []).filter(x => x.meal === v).map(x => ({ ...x, id: uid() }))]; save(); },
  usecombo: v => { const c = S.combos.find(x => x.id === v); addItems(c.items, guessMeal()); return false; },
  editcombo: v => { const c = S.combos.find(x => x.id === v); form('Refeição pronta', [{ k: 'name', label: 'Nome', value: c.name }], r => { c.name = r.name; }, () => { S.combos = S.combos.filter(x => x.id !== v); }); return false; },
  editmeal: v => { const k = ui.md, m = S.meals[k].find(x => x.id === v); form('Editar item', mealFields(m), r => Object.assign(m, r), () => { S.meals[k] = S.meals[k].filter(x => x.id !== v); }); return false; },
  addfood: () => { form('Salvar alimento', foodFields({}), r => S.foods.push({ id: uid(), ...r })); return false; },
  editfood: v => { const f = S.foods.find(x => x.id === v); form('Editar alimento', foodFields(f), r => Object.assign(f, r), () => { S.foods = S.foods.filter(x => x.id !== v); }); return false; },
  mo: v => { const [y, m] = ui.mo.split('-').map(Number), d = new Date(y, m - 1 + +v, 1); ui.mo = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; },
  loja_pork: () => { ui.tab = 'mais'; ui.mais = 'din'; window.scrollTo(0, 0); },
  petdone: v => { const p = S.pet.find(x => x.id === v); p.last = dkey(); toast('Anotado. Próximo em ' + p.every + ' dias.'); save(); },
  addpet: () => { form('Novo cuidado', [{ k: 'title', label: 'Nome', value: '' }, { k: 'every', label: 'A cada quantos dias', type: 'number', value: 15 }], r => S.pet.push({ id: uid(), title: r.title || 'Cuidado', every: Math.max(1, Math.round(num(r.every)) || 15), last: '' })); return false; },
  editpet: v => { const p = S.pet.find(x => x.id === v); form('Editar cuidado', [{ k: 'title', label: 'Nome', value: p.title }, { k: 'every', label: 'A cada quantos dias', type: 'number', value: p.every }, { k: 'last', label: 'Último feito', type: 'date', value: p.last }], r => { p.title = r.title || p.title; p.every = Math.max(1, Math.round(num(r.every)) || 15); p.last = r.last; }, () => { S.pet = S.pet.filter(x => x.id !== v); }); return false; },
  addbill: () => { form('Nova conta fixa', billFields({ day: 5, cat: 'Moradia' }), r => S.bills.push({ id: uid(), ...r })); return false; },
  editbill: v => { const b = S.bills.find(x => x.id === v); form('Editar conta', billFields(b), r => Object.assign(b, r), () => { S.bills = S.bills.filter(x => x.id !== v); }); return false; },
  paybill: (v, mo) => { const b = S.bills.find(x => x.id === v), pm = S.billPaid[mo] = S.billPaid[mo] || {};
    if (pm[v]) { const ot = S.tx.find(x => x.id === pm[v]); S.tx = S.tx.filter(x => x.id !== pm[v]); delete pm[v]; if (ot && ot.sent && sheetOn()) planQueue({ action: 'auto', month: mo, type: 'out', bill: true, undo: true, cat: b.cat || 'Moradia', desc: b.title, valor: num(b.amount) }); } else { const id = uid(), td = dkey(), sent = sheetOn(); S.tx.push({ id, type: 'out', date: td.startsWith(mo) ? td : billDue(b, mo), cat: b.cat || 'Moradia', desc: b.title, amount: b.amount, nec: 'fix', sent }); pm[v] = id; toast('Lançado como saída.'); if (sent) planQueue({ action: 'auto', month: mo, type: 'out', bill: true, cat: b.cat || 'Moradia', desc: b.title, valor: num(b.amount) }); }
    save(); },
  ics: () => { form('Lembretes no Calendário', [{ k: 'w', label: 'O que incluir', type: 'select', value: 'all', options: [['all', 'Missões com horário + contas e finanças'], ['hard', 'Só missões essenciais + contas e finanças'], ['fin', 'Só contas e finanças']] }], r => downloadIcs(r.w)); return false; },
  addtx: () => { const on = sheetOn(); txSheet({ type: 'out', date: dkey(), sheet: on ? 'auto' : 'none' }, 'Lançar', r => { const sh = r.sheet; delete r.sheet; const t = { id: uid(), ...r, sent: sh === 'auto' }; S.tx.push(t); if (sh === 'auto') txSend(t); else toast('Lançado.'); }); return false; },
  edittx: v => { const x = S.tx.find(y => y.id === v); txSheet({ ...x, sheet: x.sent ? 'auto' : 'none' }, 'Editar lançamento', r => { delete r.sheet; const o = { ...x }; Object.assign(x, r); if (o.sent && sheetOn() && (o.amount !== x.amount || o.desc !== x.desc || o.cat !== x.cat || o.date.slice(0, 7) !== x.date.slice(0, 7) || o.type !== x.type)) { txSend(o, true); txSend(x); } }, () => { S.tx = S.tx.filter(y => y.id !== v); if (x.sent && sheetOn()) txSend(x, true); }); return false; },
  budget: () => { form('Limite mensal por categoria (0 = sem limite)', CATS.map(c => ({ k: c, label: c, type: 'number', value: S.budgets[c] || '' })), r => { S.budgets = r; }); return false; },
  addgoal: () => { form('Nova meta', goalFields({}), r => S.goals.push({ id: uid(), ...goalClean(r) })); return false; },
  editgoal: v => { const g = S.goals.find(x => x.id === v); form('Editar meta', goalFields(g), r => Object.assign(g, goalClean(r)), () => { S.goals = S.goals.filter(x => x.id !== v); }); return false; },
  plano: () => {
    const c = planCfg(), first = !S.goals.length;
    form('Plano de guardar', [{ k: 'renda', label: 'Renda líquida por mês (R$). Se a planilha tem a linha SALÁRIO, ela manda', type: 'number', value: rendaVal() }, { k: 'start', label: 'Começar guardando por mês (R$)', type: 'number', value: c.start }, { k: 'add', label: 'Subir quanto (R$)', type: 'number', value: c.add }, { k: 'every', label: 'A cada quantos meses', type: 'number', value: c.every },
      ...(first ? [{ k: 'reserva', label: 'Criar meta Reserva de emergência (R$ alvo). Sugestão: 6 meses de gastos essenciais', type: 'number', value: '' }, { k: 'ps5', label: 'Criar meta PS5 (R$ alvo, deixe vazio se não quiser)', type: 'number', value: '' }, { k: 'cel', label: 'Criar meta Celular (R$ alvo, deixe vazio se não quiser)', type: 'number', value: '' }] : [])], r => {
      S.settings.renda = String(num(r.renda) || 4000);
      S.settings.plan = { start: num(r.start) || 0, add: num(r.add) || 0, every: Math.max(1, Math.round(num(r.every)) || 3), since: (S.settings.plan && S.settings.plan.since) || dkey().slice(0, 7) };
      if (first) [['Reserva de emergência', r.reserva, 3], ['PS5', r.ps5, 1], ['Celular', r.cel, 1]].forEach(([t, v, w]) => { if (num(v) > 0) S.goals.push({ id: uid(), title: t, target: num(v), saved: 0, w, day: 5 }); });
    }); return false;
  },
  goalpaid: v => { const g = S.goals.find(x => x.id === v), mo = dkey().slice(0, 7); if (!g) return false; const val = goalM(g, mo); S.goalPaid = S.goalPaid || {}; (S.goalPaid[mo] = S.goalPaid[mo] || {})[v] = true; g.saved = num(g.saved) + val; toast('Guardado. Boa!'); save(); if (S.settings.sync.key && S.settings.sheetOn !== false && val > 0) planQueue({ action: 'auto', month: mo, type: 'out', cat: 'Outros', desc: 'Guardar: ' + g.title, hint: 'RESERVA|GUARDAR', valor: val }); },
  goaladd: v => { const g = S.goals.find(x => x.id === v); form('Guardar para ' + esc(g.title), [{ k: 'a', label: 'Quanto? (R$)', type: 'number' }], r => { g.saved = num(g.saved) + num(r.a); if (num(r.a) > 0 && sheetOn()) planQueue({ action: 'auto', month: dkey().slice(0, 7), type: 'out', cat: 'Outros', desc: 'Guardar: ' + g.title, hint: 'RESERVA|GUARDAR', valor: num(r.a) }); }); return false; },
  mtab: v => { ui.mais = v; },
  wo: v => { ui.wo += +v; },
  addhabw: w => { const dow = new Date().getDay(); form('Adicionar à lista', [{ k: 'title', label: 'O que fazer', ph: 'Ex.: Ler 1 versículo' }, { k: 'rep', label: 'Repetir', type: 'select', value: 'hoje', options: [['hoje', 'Só hoje'], ['sempre', 'Todo ' + DF[dow].toLowerCase()], ['todo', 'Todo dia']] }, { k: 'at', label: 'Horário (opcional)', type: 'time', value: '' }], r => { if (!r.title.trim()) return; const h = hfix({ id: uid(), ord: 60, title: r.title.trim(), when: w, at: r.at, days: r.rep === 'todo' ? ALL : [dow], pts: 1, hard: 0 }); if (r.rep === 'hoje') h.only = dkey(); S.habits.push(h); }); return false; },
  hedit: () => { ui.hEdit = !ui.hEdit; },
  habskip: v => { const h = S.habits.find(x => x.id === v), k = dkey(); if (h && h.only) { S.habits = S.habits.filter(x => x.id !== v); return; } S.skipHoje = S.skipHoje || {}; Object.keys(S.skipHoje).forEach(x => { if (x < k) delete S.skipHoje[x]; }); (S.skipHoje[k] = S.skipHoje[k] || []).push(v); toast('Saiu só de hoje. Para tirar de vez, toque no lápis.'); },
  addhab: () => { form('Nova missão', habFields({ when: 'm', days: ALL, pts: 1, hard: 0 }), r => S.habits.push(hfix({ id: uid(), ord: 50, ...r }))); return false; },
  edithab: v => { const h = S.habits.find(x => x.id === v); form('Editar missão', habFields(h), r => Object.assign(h, hfix(r)), () => { S.habits = S.habits.filter(x => x.id !== v); }); return false; },
  addexp: () => { form('Quero explorar', expFields({}), r => S.explore.push({ id: uid(), ...r })); return false; },
  editexp: v => { const x = S.explore.find(y => y.id === v); form('Editar', expFields(x), r => Object.assign(x, r), () => { S.explore = S.explore.filter(y => y.id !== v); }); return false; },
  addlaz: () => { form('Nova ideia', [{ k: 't', label: 'Ideia' }], r => { if (r.t) S.lazer.push(r.t); }); return false; },
  dellaz: v => { if (confirm('Remover esta ideia?')) { S.lazer.splice(+v, 1); save(); } else return false; },
  gam: () => { S.settings.gamify = !S.settings.gamify; save(); },
  theme: v => { S.settings.theme = v; save(); applyTheme(); },
  college: () => { const on = !S.settings.college; if (!confirm(on ? 'Ligar o modo faculdade? Seus blocos de segunda a sexta serão trocados pela agenda de dias de aula.' : 'Desligar o modo faculdade e voltar à rotina sem aulas? Seus blocos de segunda a sexta serão trocados.')) return false; S.settings.college = on; const ns = buildSchedule(on); [1, 2, 3, 4, 5].forEach(d => { S.schedule[d] = ns[d]; }); save(); },
  newroutine: () => { if (!confirm('Trocar os blocos de segunda a sexta pela rotina nova? Sábado e domingo não mudam.')) return false; const ns = buildSchedule(S.settings.college); [1, 2, 3, 4, 5].forEach(d => { S.schedule[d] = ns[d]; }); const have = t => S.habits.some(h => h.title === t); DEF_HABITS().forEach(h => { if (!have(h.title)) S.habits.push(h); }); save(); toast('Rotina nova aplicada.'); },
  copyweek: async v => { const t = weekSummary(wkStart(addD(new Date(), 7 * (+v || 0)))).txt; try { await navigator.clipboard.writeText(t); toast('Resumo da semana copiado.'); } catch (e) { prompt('Copie o resumo:', t); } return false; },
  notion: async () => { const t = dayReport(); try { await navigator.clipboard.writeText(t); toast('Resumo copiado. Cole no chat com o Claude.'); } catch (e) { prompt('Copie o resumo:', t); } return false; },
  addrw: () => { form('Novo prêmio', [{ k: 'title', label: 'Prêmio' }, { k: 'at', label: 'Preço em moedas', type: 'number', value: 10 }], r => S.settings.rewards.push({ id: uid(), title: r.title, at: Math.max(1, Math.round(num(r.at))) })); return false; },
  editrw: v => { const r0 = S.settings.rewards.find(x => x.id === v); form('Editar prêmio', [{ k: 'title', label: 'Prêmio', value: r0.title }, { k: 'at', label: 'Preço em moedas', type: 'number', value: r0.at }], r => { r0.title = r.title; r0.at = Math.max(1, Math.round(num(r.at))); }, () => { S.settings.rewards = S.settings.rewards.filter(x => x.id !== v); }); return false; },
  buyrw: v => { const r0 = S.settings.rewards.find(x => x.id === v); if (coins() < r0.at) { alert(`Faltam ${r0.at - coins()} moedas para este prêmio.`); return false; } if (!confirm(`Resgatar "${r0.title}" por ${r0.at} moedas?`)) return false; S.spent.push({ id: uid(), title: r0.title, cost: r0.at, date: dkey() }); save(); },
  export: async () => {
    S.settings.lastBackup = dkey(); save();
    const name = `meu-dia-backup-${dkey()}.json`, file = new File([JSON.stringify(S, null, 1)], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); render(); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); render();
  },
  copy: async () => { S.settings.lastBackup = dkey(); save(); try { await navigator.clipboard.writeText(JSON.stringify(S)); alert('Backup copiado. Cole em um lugar seguro (Notas, e-mail para você).'); } catch (e) { alert('Não consegui copiar. Use "Exportar backup".'); } render(); },
  paste: () => { form('Colar backup', [{ k: 't', label: 'Cole aqui o texto do backup', type: 'textarea' }], r => restore(r.t)); return false; },
  wipe: () => { if (confirm('Apagar TODOS os dados deste aparelho? Isso não dá para desfazer.') && confirm('Tem certeza? Faça um backup antes se precisar.')) { localStorage.removeItem(KEY); load(); save(); } }
};
function guessMeal() { const h = new Date().getHours(); return h < 10 ? 'Café da manhã' : h < 12 ? 'Lanche' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche da tarde' : h < 22 ? 'Jantar' : 'Ceia'; }
const mealFields = m => [{ k: 'meal', label: 'Refeição', type: 'select', value: m.meal, options: MEALS }, { k: 'text', label: 'O que comi', type: 'textarea', value: m.text }, { k: 'kcal', label: 'kcal', type: 'number', value: m.kcal }, { k: 'prot', label: 'Proteína (g)', type: 'number', value: m.prot }, { k: 'carb', label: 'Carboidrato (g, opcional)', type: 'number', value: m.carb }, { k: 'fat', label: 'Gordura (g, opcional)', type: 'number', value: m.fat }];
const foodFields = f => [{ k: 'name', label: 'Alimento / porção', value: f.name }, { k: 'kcal', label: 'kcal', type: 'number', value: f.kcal }, { k: 'prot', label: 'Proteína (g)', type: 'number', value: f.prot }, { k: 'carb', label: 'Carboidrato (g, opcional)', type: 'number', value: f.carb }, { k: 'fat', label: 'Gordura (g, opcional)', type: 'number', value: f.fat }];
/* ---- Lançar rápido: valor primeiro, categoria em 1 toque ---- */
function txSheet(t0, title, onSave, onDel) {
  const st = { type: t0.type || 'out', cat: t0.cat || '', nec: t0.nec || '' }, hasSheet = !!S.settings.sync.key;
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog');
  m.innerHTML = `<div class="sheet qa"><h3 class="px">${title}</h3>
<div class="chips wrapc" id="qt"><button type="button" class="chip" data-t="out">Saída</button><button type="button" class="chip" data-t="in">Entrada</button></div>
<div class="amt"><span>R$</span><input name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(t0.amount ?? '')}" aria-label="Valor em reais"></div>
<label>Categoria</label><div class="chips wrapc" id="qc"></div>
<div id="qnw"><label>Esse gasto é</label><div class="chips wrapc" id="qn"></div></div>
<input name="desc" placeholder="O que foi? (opcional)" value="${esc(t0.desc || '')}" aria-label="Descrição">
<details class="more"><summary>Mais opções</summary><label>Data</label><input type="date" name="date" value="${esc(t0.date || dkey())}">${hasSheet ? `<label>Na planilha</label><select name="sheet"><option value="auto" ${t0.sheet !== 'none' ? 'selected' : ''}>Enviar automático (soma na linha certa)</option><option value="none" ${t0.sheet === 'none' ? 'selected' : ''}>Não enviar</option></select>` : ''}</details>
<div class="row act"><button type="button" class="btn ghost" data-x>Cancelar</button>${onDel ? '<button type="button" class="btn danger" data-del>Excluir</button>' : ''}<button type="button" class="btn" data-save>Salvar</button></div></div>`;
  document.body.appendChild(m);
  const q = sel => m.querySelector(sel), amt = q('[name=amount]'), sv = q('[data-save]');
  const freq = () => { const c = {}; S.tx.slice(-80).forEach(x => { if (x.type === st.type) c[x.cat] = (c[x.cat] || 0) + 1; }); return [...(st.type === 'in' ? CATS_IN : CATS)].sort((a, b) => (c[b] || 0) - (c[a] || 0)); };
  const ok = () => num(amt.value) > 0 && !!st.cat;
  const draw = () => {
    q('#qt').querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.dataset.t === st.type));
    q('#qc').innerHTML = freq().map(c => `<button type="button" class="chip ${c === st.cat ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
    q('#qn').innerHTML = NEC.map(([k, l]) => `<button type="button" class="chip ${k === (st.nec || necOf({ cat: st.cat })) ? 'on' : ''}" data-n="${k}">${esc(l.replace(' (todo mês)', ''))}</button>`).join('');
    q('#qnw').hidden = st.type === 'in'; sv.classList.toggle('dis', !ok());
  };
  m.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (e.target === m || (b && b.dataset.x !== undefined)) { m.remove(); return; }
    if (!b) return;
    if (b.dataset.t) { st.type = b.dataset.t; st.cat = ''; st.nec = ''; draw(); }
    else if (b.dataset.c) { st.cat = b.dataset.c; st.nec = ''; draw(); }
    else if (b.dataset.n) { st.nec = b.dataset.n; draw(); }
    else if (b.dataset.del !== undefined) { if (confirm('Excluir?')) { onDel(); m.remove(); save(); render(); } }
    else if (b.dataset.save !== undefined) {
      if (!ok()) { toast(num(amt.value) > 0 ? 'Escolha a categoria.' : 'Coloque o valor.'); return; }
      const r = { type: st.type, cat: st.cat, amount: num(amt.value), desc: q('[name=desc]').value.trim(), date: q('[name=date]').value || dkey(), nec: st.type === 'in' ? '' : (st.nec || necOf({ cat: st.cat })) };
      const sh = q('[name=sheet]'); r.sheet = sh ? sh.value : 'none';
      onSave(r); m.remove(); save(); render();
    }
  });
  amt.addEventListener('input', () => sv.classList.toggle('dis', !ok()));
  m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); sv.click(); } });
  draw(); setTimeout(() => { if (!amt.value) amt.focus(); }, 30);
}
/* Botões: primário (amarelo) = ação principal; .ghost = secundário; .link = terciário; .done = já feito (verde, sem clique); .dis/disabled = indisponível */
const doneBtn = (label, undoLabel, attrs) => `<span class="btn sm done" role="status">${ic('check')}${label}</span><button class="btn sm link" ${attrs}>${undoLabel || 'Desfazer'}</button>`;
const NEC = [['ess', 'Essencial'], ['fix', 'Fixo (todo mês)'], ['nao', 'Não essencial']];
const necOf = x => x.nec || (['Moradia', 'Saúde', 'Mercado', 'Transporte'].includes(x.cat) ? 'ess' : ['Assinaturas'].includes(x.cat) ? 'fix' : 'nao');
const txFields = x => [{ k: 'type', label: 'Tipo', type: 'select', value: x.type, options: [['out', 'Saída'], ['in', 'Entrada']] }, { k: 'date', label: 'Data', type: 'date', value: x.date }, { k: 'cat', label: 'Categoria', type: 'select', value: x.cat, options: [...CATS, ...CATS_IN] }, { k: 'nec', label: 'Esse gasto é (só para saída)', type: 'select', value: necOf(x), options: NEC }, { k: 'desc', label: 'Descrição', value: x.desc }, { k: 'amount', label: 'Valor (R$)', type: 'number', value: x.amount }];
const habFields = h => [{ k: 'title', label: 'Nome', value: h.title }, { k: 'when', label: 'Período', type: 'select', value: h.when, options: [['m', 'Manhã'], ['t', 'Tarde'], ['n', 'Noite']] }, { k: 'at', label: 'Horário (opcional)', type: 'time', value: h.at || '' }, { k: 'days', label: 'Dias', type: 'days', value: h.days }, { k: 'pts', label: 'Dá moeda?', type: 'select', value: h.pts ? 1 : 0, options: [[1, 'Sim'], [0, 'Não']] }, { k: 'hard', label: 'Aparece no Dia difícil?', type: 'select', value: h.hard ? 1 : 0, options: [[1, 'Sim'], [0, 'Não']] }];
const hfix = h => Object.assign(h, { pts: +h.pts, hard: +h.hard });
const expFields = x => [{ k: 'title', label: 'Título', value: x.title }, { k: 'subject', label: 'Assunto', value: x.subject, ph: 'História, biologia…' }, { k: 'link', label: 'Link', type: 'url', value: x.link }];
function restore(txt) {
  try { const d = JSON.parse(txt); if (!d || !d.schedule || !d.habits) throw 0; if (!confirm('Substituir os dados atuais pelo backup?')) return; localStorage.setItem(KEY, JSON.stringify(d)); load(); save(); render(); alert('Backup restaurado.'); } catch (e) { alert('Esse arquivo não parece um backup do Meu Dia.'); }
}
function toast(t) { let e = $('#toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 2200); }
function applyTheme() { const t = S.settings.theme || 'auto'; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }

/* ---------- campos (change) ---------- */
/* ações da Jornada e dos lembretes (precisam vir depois de A) */
Object.assign(A,{remadd:()=>{remForm({});return false;},remedit:v=>{const r=S.reminders.find(x=>x.id===v);if(r) remForm(r);return false;},remdone:v=>{const r=S.reminders.find(x=>x.id===v);if(r){r.done=!r.done;save();}}});
Object.assign(A,{jgo:v=>{if(v==='estudos'){ui.tab='estudos';window.scrollTo(0,0);return;}ui.tab='mais';ui.mais=v==='vida'?'vida':v==='din'?'din':v==='rem'?'rem':'jor';window.scrollTo(0,0);}});
const C = {
  pt: (v, i) => { const k = dkey(); S.prios[k] = S.prios[k] || [{}, {}, {}]; S.prios[k][i] = Object.assign(S.prios[k][i] || {}, { t: v }); save(); },
  pd: (v, i, el) => { const k = dkey(); S.prios[k] = S.prios[k] || [{}, {}, {}]; S.prios[k][i] = Object.assign(S.prios[k][i] || {}, { d: el.checked }); save(); },
  mgood: v => { const k = dkey(); S.mood[k] = S.mood[k] || {}; S.mood[k].good = v; save(); },
  dumpadd: (v, _, el) => { v = String(v || '').trim(); if (!v) return; S.dump = S.dump || []; S.dump.unshift({ id: uid(), t: v, d: dkey() }); el.value = ''; ui.open.dump = true; save(); render(); },
  mnote: v => { const k = dkey(); S.mood[k] = S.mood[k] || {}; S.mood[k].note = v; save(); },
  satnote: v => { const k=dkey(),l=S.saturdayLog[k]=S.saturdayLog[k]||{};l.note=v.slice(0,600);save(); },
  sth: v => stSet('theme', v), stn: v => stSet('night', v), str: v => stSet('track', v), sln: v => { stSet('link', v); render(); }, snx: v => stSet('next', v),
  rv: (v, f) => { const wk = dkey(wkStart()); S.reviews[wk] = S.reviews[wk] || {}; S.reviews[wk][f] = v; save(); },
  cc: (v, f) => { S.settings.calc[f] = v; save(); render(); },
  ws: (v, f) => { S.settings[f] = v; save(); render(); },
  notion: v => { S.settings.notion = v; save(); render(); },
  restore: async (v, w, el) => { const f = el.files[0]; if (f) restore(await f.text()); },
  photo: async (v, w, el) => {
    const f = el.files[0]; if (!f) return;
    try { const bl = await shrink(f), id = uid(), ws = [...S.weights].sort((a, c) => a.date.localeCompare(c.date)); await idbPut(id, bl); S.photos.push({ id, date: dkey(), kg: ws.length ? ws[ws.length - 1].kg : '' }); save(); toast('Foto salva neste aparelho.'); render(); } catch (e) { alert('Não consegui salvar a foto.'); }
  }
};
function stSet(f, v) { const d = ui.sd ?? new Date().getDay(); S.study[d] = S.study[d] || { theme: '', track: '', link: '', next: '' }; S.study[d][f] = v; save(); }

/* ================= v4: Pomodoro, Aprender, Evolução, Sync ================= */
const POMS = [[25, 5, '25 + 5'], [50, 10, '50 + 10']];
function pomToday() { return S.pomo[dkey()] || 0; }
function pomoMini() { return ''; /* Pomodoro fica no PC: saiu do app */ }
function pomoMiniOld() {
  const n = pomToday(), t = ui.tm;
  const run = t ? `<b class="tmq">--:--</b>` : '';
  const body = t
    ? `<div class="mut">${t.mode === 'f' ? 'Foco rodando.' : 'Pausa.'}</div><div class="row"><button class="btn sm ghost" data-a="tmstop">${ic('close')}Parar</button></div>`
    : `<div class="mut">Usa o do PC? Marque o ciclo aqui. Vale 1 moeda (até 4 por dia).</div><div class="row"><button class="btn sm ghost" data-a="pomadd">+1 ciclo feito</button>${n ? `<button class="btn link" data-a="pomsub">desfazer</button>` : ''}<button class="btn link" data-a="tmstart">foco de ${S.settings.pom.f} min aqui</button></div>`;
  return `<details class="pomo-mini" data-w="pomo" ${ui.open.pomo ? 'open' : ''}><summary>${ic('hourglass', 'sm')}<span>Pomodoro · hoje ${n}</span>${run}</summary>${body}</details>`;
}
function vTimer() {
  const t = ui.tm, n = pomToday(), pm = S.settings.pom;
  let out = `<div class="card">${sec('hourglass', 'Pomodoro', `<span class="mut">hoje: ${n} ${n === 1 ? 'ciclo' : 'ciclos'}</span>`)}`;
  if (t) out += `<div class="mut">${t.mode === 'f' ? 'Foco: só uma coisa, sem celular.' : (t.long ? 'Pausa longa: levante, beba água.' : 'Pausa curta: respire e alongue.')}</div><div class="big" id="tmTxt" aria-live="off">--:--</div><div class="row"><button class="btn ghost" data-a="tmstop">${ic('close')}Parar</button><button class="btn ghost" data-a="tmskip">${ic('forward')}Pular</button></div>`;
  else out += `<div class="mut">Foco e pausa, em ciclos. A cada 4 ciclos, uma pausa longa. Cada ciclo vale 1 moeda (até 4 por dia).</div><div class="chips">${POMS.map(p => `<button class="chip ${pm.f === p[0] ? 'on' : ''}" data-a="pomset" data-v="${p[0]}">${p[2]} min</button>`).join('')}</div><button class="btn pri full" data-a="tmstart">${ic('play')}Iniciar foco de ${pm.f} min</button>`;
  return out + `<div class="sqs">${[...Array(8)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>`;
}
Object.assign(A, {
  pomset: v => { const p = POMS.find(x => x[0] === +v); S.settings.pom = { f: p[0], b: p[1] }; save(); },
  pomadd: () => { const k = dkey(); S.pomo[k] = (S.pomo[k] || 0) + 1; save(); toast('Ciclo registrado.'); },
  pomsub: () => { const k = dkey(); S.pomo[k] = Math.max(0, (S.pomo[k] || 0) - 1); save(); },
  tmstart: () => { ui.tm = { mode: 'f', end: Date.now() + S.settings.pom.f * 60000 }; },
  tmskip: () => { ui.tm.end = Date.now() - 1; tickTimer(); return false; }
});
function tickTimer() {
  const t = ui.tm; if (!t || t.end > Date.now()) return;
  if (t.mode === 'f') {
    const k = dkey(); S.pomo[k] = (S.pomo[k] || 0) + 1; save();
    const long = S.pomo[k] % 4 === 0, mins = long ? 15 : S.settings.pom.b;
    ui.tm = { mode: 'b', long, end: Date.now() + mins * 60000 }; toast(`Foco concluído! Pausa de ${mins} min.`);
  } else { ui.tm = null; toast('Pausa acabou. Quando quiser, inicie outro foco.'); }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  render();
}

/* ---- Aprender (estilo Duolingo, sem punição) ---- */
const LV = ['Iniciante', 'Intermediário', 'Avançado'];
const lid = (s, v, i) => `${s}:${v}:${i}`;
const lessonsDone = () => Object.keys(S.learn.done).length;
const learnToday = () => S.learn.days[dkey()] || 0;
function levelOpen(sid, v) {
  if (v === 0) return true;
  const prev = LEARN.subjects.find(s => s.id === sid).data[v - 1];
  const dn = prev.filter((_, i) => S.learn.done[lid(sid, v - 1, i)]).length;
  return dn >= Math.ceil(prev.length * .7);
}
function stars(r) { return !r ? 0 : r.best >= 100 ? 3 : r.best >= 75 ? 2 : 1; }
function vAprender() {
  if (ui.ls) return vLesson();
  const sid = ui.sub || 'mt', sub = LEARN.subjects.find(s => s.id === sid), td = learnToday();
  let out = `<div class="card">${sec('zap', 'Aprender', `<b>${S.learn.xp} XP</b>`)}<div class="mut">Lições curtas (cerca de 5 min), do iniciante ao avançado. Errou? A pergunta volta no fim da lição. Sem vidas, sem punição. Meta do dia: 1 lição.</div><div class="bar"><i style="width:${Math.min(100, td / 1 * 100)}%"></i></div><div class="mut">${td >= 1 ? 'Meta de hoje batida!' : 'Hoje: 0/1 lição'} · ${lessonsDone()} lições concluídas no total</div></div>`;
  out += `<div class="chips">${LEARN.subjects.map(s => `<button class="chip ${s.id === sid ? 'on' : ''}" data-a="lsubj" data-v="${s.id}">${ic(s.icon)}${s.name}</button>`).join('')}</div>`;
  sub.data.forEach((lv, v) => {
    const open = levelOpen(sid, v);
    out += `<div class="card"><div class="row sp"><h3 class="px">${LV[v]}</h3>${open ? '' : `<span class="mut">${ic('pin', 'sm')}Faça 70% do nível anterior</span>`}</div>` + lv.map((l, i) => { const r = S.learn.done[lid(sid, v, i)], st = stars(r); return `<div class="item ${open ? '' : 'lock'}"><div class="t"><b>${esc(l.t)}</b><div class="mut">${r ? `Melhor: ${r.best}% · ${r.n}×` : 'Nova lição'}</div></div><span class="stars" aria-label="${st} de 3 estrelas">${[1, 2, 3].map(x => `<i class="${x <= st ? 'on' : ''}"></i>`).join('')}</span><button class="btn sm ${r ? 'ghost' : ''}" data-a="lstart" data-v="${lid(sid, v, i)}" ${open ? '' : 'disabled'}>${r ? 'Refazer' : 'Começar'}</button></div>`; }).join('') + `</div>`;
  });
  return out;
}
function shuf(a) { return [...a].sort(() => Math.random() - .5); }
function lessonCur() { const L = ui.ls; return L.q[0]; }
function vLesson() {
  const L = ui.ls;
  if (L.done) {
    return `<div class="card center">${ic('trophy', 'xl')}<h2 class="px">Lição concluída!</h2><div class="big">${L.score}%</div><div class="mut">+${L.gain} XP${S.settings.gamify && L.coin ? ' · +1 moeda' : ''}</div><div class="mut">${L.mist ? `Você errou ${L.mist} e refez: é assim que se aprende.` : 'Sem erros. Mandou bem!'}</div><button class="btn full" data-a="lquit">Continuar</button><button class="btn ghost full" data-a="lstart" data-v="${L.id}">Fazer de novo</button></div>`;
  }
  const q = lessonCur(), tot = L.total, doneN = tot - L.q.length;
  let out = `<div class="card"><div class="row sp"><button class="btn sm ghost" data-a="lquit" aria-label="Sair da lição">${ic('close')}Sair</button><span class="mut">${esc(L.title)}</span></div><div class="bar"><i style="width:${Math.round(doneN / tot * 100)}%"></i></div>`;
  if (q[0] === 'm') {
    out += `<div class="h2">${esc(q[1])}</div>` + L.opts.map((o, i) => { const cls = L.fb ? (o === q[2] ? 'right' : (i === L.sel ? 'wrong' : '')) : ''; return `<button class="opt ${cls}" data-a="lsel" data-v="${i}" ${L.fb ? 'disabled' : ''}>${esc(o)}</button>`; }).join('');
  } else if (q[0] === 'n') {
    out += `<div class="h2">${esc(q[1])}</div><input id="lsin" inputmode="decimal" autocomplete="off" placeholder="Sua resposta" value="${esc(L.val || '')}" ${L.fb ? 'disabled' : ''}>${L.fb ? '' : `<button class="btn full" data-a="lcheck">Conferir</button>`}`;
  } else {
    out += `<div class="h2">Traduza para o inglês:</div><div class="idea">${esc(q[1])}</div><div class="ans">${L.pick.map((i, k) => `<button class="w" data-a="lunpick" data-v="${k}" ${L.fb ? 'disabled' : ''}>${esc(L.bank[i])}</button>`).join('') || '<span class="mut">Toque nas palavras abaixo</span>'}</div><div class="bank">${L.bank.map((w, i) => `<button class="w ${L.pick.includes(i) ? 'used' : ''}" data-a="lpick" data-v="${i}" ${L.fb || L.pick.includes(i) ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>${L.fb ? '' : `<button class="btn full" data-a="lcheck" ${L.pick.length ? '' : 'disabled'}>Conferir</button>`}`;
  }
  if (L.fb) out += `<div class="banner ${L.ok ? '' : 'warn'}">${ic(L.ok ? 'check' : 'info-box')}<span>${L.ok ? 'Certo!' : `Resposta: <b>${esc(q[0] === 'm' ? q[2] : q[0] === 'n' ? fmt2(q[2]) : q[2])}</b>.`}${q[0] !== 'o' && q[q[0] === 'm' ? 4 : 3] ? ` ${esc(q[q[0] === 'm' ? 4 : 3])}` : ''}${L.ok ? '' : ' Essa volta no fim da lição.'}</span></div><button class="btn full pri" data-a="lnext">Continuar</button>`;
  return out + `</div>`;
}
const fmt2 = n => String(n).replace('.', ',');
function lessonPrep() {
  const L = ui.ls, q = lessonCur(); L.fb = false; L.sel = -1; L.val = ''; L.pick = [];
  if (q[0] === 'm') L.opts = shuf([q[2], ...q[3]]);
  if (q[0] === 'o') L.bank = shuf([...q[2].split(' '), ...(q[3] ? q[3].split(' ') : [])]);
}
const same = (a, b) => String(a).toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim() === String(b).toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
function lessonAnswer(ok) {
  const L = ui.ls, q = lessonCur(); L.fb = true; L.ok = ok;
  if (!ok) { if (!L.wrongSet.has(q)) { L.wrongSet.add(q); L.mist++; } L.q.push(q.slice()); L.wrongSet.add(L.q[L.q.length - 1]); }
}
Object.assign(A, {
  lsubj: v => { ui.sub = v; },
  lstart: v => { const [s, lv, li] = v.split(':'), sub = LEARN.subjects.find(x => x.id === s), qs = LEARN.build(s, +lv, +li); ui.sub = s; ui.ls = { id: v, title: `${sub.name} · ${sub.data[+lv][+li].t}`, q: qs, total: qs.length, mist: 0, wrongSet: new Set(), done: false }; lessonPrep(); window.scrollTo(0, 0); },
  lquit: () => { if (ui.ls && !ui.ls.done && !confirm('Sair da lição? O progresso desta lição não é salvo.')) return false; ui.ls = null; },
  lsel: v => { const L = ui.ls, q = lessonCur(); if (L.fb) return false; L.sel = +v; lessonAnswer(L.opts[+v] === q[2]); },
  lcheck: () => {
    const L = ui.ls, q = lessonCur(); if (L.fb) return false;
    if (q[0] === 'n') { const el = $('#lsin'); L.val = el.value; const v = parseFloat(String(el.value).replace(',', '.')); if (isNaN(v)) { toast('Digite um número.'); return false; } lessonAnswer(Math.abs(v - Number(q[2])) < 0.011); }
    else lessonAnswer(same(L.pick.map(i => L.bank[i]).join(' '), q[2]));
  },
  lpick: v => { const L = ui.ls; if (!L.fb && !L.pick.includes(+v)) L.pick.push(+v); },
  lunpick: v => { const L = ui.ls; if (!L.fb) L.pick.splice(+v, 1); },
  lnext: () => {
    const L = ui.ls; if (L.ok) L.q.shift(); else L.q.shift();
    if (!L.q.length) {
      const score = Math.max(0, Math.round(100 * (L.total - L.mist) / L.total)), k = dkey(), id = L.id, prev = S.learn.done[id];
      const first = !prev, gain = 10 + (L.mist === 0 ? 5 : 0);
      S.learn.done[id] = { best: Math.max(score, prev ? prev.best : 0), n: (prev ? prev.n : 0) + 1, last: k };
      S.learn.xp += gain; S.learn.days[k] = (S.learn.days[k] || 0) + 1; save();
      Object.assign(L, { done: true, score, gain, coin: S.learn.days[k] <= 3 });
      return;
    }
    lessonPrep();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lsin') { e.preventDefault(); A.lcheck(); renderNow(); const nx = document.querySelector('[data-a=lnext]'); if (nx) nx.focus(); } });

/* ---- Evolução (roda da vida) ---- */
const AREAS = [
  ['esp', 'Espiritual', 'sun', ['Orar 5 min a mais', 'Ler um trecho da Bíblia', 'Escrever 3 gratidões', 'Ir à igreja com a mente presente', '10 min de silêncio sem celular']],
  ['emo', 'Emocional', 'mood-happy', ['Escrever como me sinto (5 min)', 'Caminhar 20 min sem fone', 'Conversar com alguém sobre algo pesado', 'Dormir antes das 23h', 'Respirar fundo 3 vezes ao dia']],
  ['rel', 'Relacionamento (Nayara)', 'heart', ['Date sem celular', 'Elogio sincero', 'Perguntar como foi o dia dela e ouvir', 'Fazer algo da lista dela', 'Planejar o próximo passeio']],
  ['fam', 'Família (pais)', 'users', ['Ligar para meus pais', 'Almoçar com a família', 'Mandar mensagem de gratidão', 'Perguntar uma história antiga', 'Ajudar em uma tarefa em casa']],
  ['pro', 'Profissional', 'trophy', ['Candidatar a 1 vaga', 'Postar no LinkedIn', 'Avançar 1h no portfólio ou projeto', 'Pedir feedback a alguém', 'Atualizar um case']],
  ['cor', 'Corpo e saúde', 'human-run', ['Fechar os 3 treinos', 'Água na meta 5 dias', 'Pesar e registrar', 'Dormir 7h ou mais em 4 noites', 'Registrar refeições 5 dias']],
  ['fin', 'Dinheiro', 'wallet', ['Lançar os gastos da semana', 'Guardar um valor pequeno', 'Revisar assinaturas', 'Definir o limite do mês'] ]
];
const vwk = (o = 0) => dkey(wkStart(addD(new Date(), 7 * o)));
function vVida() {
  const wk = vwk(), cur = S.vida[wk] || { s: {}, a: {}, d: {} }, pv = S.vida[vwk(-1)] || { s: {} };
  let out = `<div class="card">${sec('heart', 'Evolução da vida')}<div class="mut">Uma vez por semana, dê uma nota de 0 a 10 para cada área e escolha UMA ação pequena. Sem cobrança: é um retrato honesto, não uma prova. Fazer a ação vale 1 moeda.</div></div>`;
  AREAS.forEach(([id, nm, icn, acts]) => {
    const sc = cur.s[id], ps = pv.s[id], act = cur.a[id], dn = cur.d[id];
    const hist = [3, 2, 1, 0].map(o => (S.vida[vwk(-o)] || { s: {} }).s[id]);
    out += `<div class="card"><div class="row sp"><h3 class="px">${ic(icn)}<span>${nm}</span></h3><span class="mut">${ps !== undefined ? 'semana passada: ' + ps : ''}</span></div>
<div class="row"><button class="btn sm ghost" data-a="vscore" data-v="${id}" data-w="-1" aria-label="Diminuir nota">${ic('minus')}</button><div class="big grow center1">${sc === undefined ? '–' : sc}<small>/10</small></div><button class="btn sm" data-a="vscore" data-v="${id}" data-w="1" aria-label="Aumentar nota">${ic('plus')}</button></div>
<div class="mini">${hist.map(h => `<i style="height:${h === undefined ? 4 : Math.max(8, h * 10)}%;${h === undefined ? 'opacity:.3' : ''}"></i>`).join('')}</div>
<div class="mut">Ação da semana</div>${act ? `<div class="row sp"><b>${esc(act)}</b><button class="chip ${dn ? 'on' : ''}" data-a="vdone" data-v="${id}">${ic('check')}${dn ? 'Feito' : 'Marcar feito'}</button></div><button class="btn sm ghost" data-a="vact" data-v="${id}">Trocar ação</button>` : `<div class="chips wrapc">${acts.map((a, i) => `<button class="chip" data-a="vpick" data-v="${id}" data-w="${i}">${esc(a)}</button>`).join('')}<button class="chip" data-a="vact" data-v="${id}">${ic('plus')}Outra</button></div>`}</div>`;
  });
  return out;
}
Object.assign(A, {
  vscore: (id, d) => { const wk = vwk(); S.vida[wk] = S.vida[wk] || { s: {}, a: {}, d: {} }; const c = S.vida[wk].s[id]; S.vida[wk].s[id] = Math.max(0, Math.min(10, (c === undefined ? 5 : c) + (c === undefined ? 0 : +d))); save(); },
  vpick: (id, i) => { const wk = vwk(); S.vida[wk] = S.vida[wk] || { s: {}, a: {}, d: {} }; S.vida[wk].a[id] = AREAS.find(a => a[0] === id)[3][+i]; save(); },
  vact: id => { form('Ação da semana', [{ k: 't', label: 'O que vou fazer (algo pequeno)', value: ((S.vida[vwk()] || { a: {} }).a[id]) || '' }], r => { const wk = vwk(); S.vida[wk] = S.vida[wk] || { s: {}, a: {}, d: {} }; if (r.t) S.vida[wk].a[id] = r.t; }); return false; },
  vdone: id => { const v = S.vida[vwk()]; v.d[id] = !v.d[id]; save(); }
});

/* ---- Loja e conquistas ---- */
const REW = [
  ['Pequenos', [['Episódio extra de anime', 5], ['Escolher o filme ou série da noite', 5], ['Sobremesa especial', 8], ['1 hora de jogo single-player', 8], ['Café ou lanche num lugar legal', 10]]],
  ['Médios', [['Sessão de desenho livre sem meta (2 h)', 15], ['Sábado de manhã sem agenda', 20], ['Cinema', 25], ['Jantar com a Nayara', 30], ['Livro ou mangá novo', 30]]],
  ['Grandes', [['Passeio de um dia inteiro', 60], ['Presente que eu quero', 80], ['Curso ou ferramenta que eu queria', 100], ['Fim de semana de viagem', 150]]],
  ['Cofrinho', [['Transferir R$ 20 para minha reserva (eu faço de verdade)', 50]]]
];
Object.assign(A, { addrwsug: (g, i) => { const r = REW[+g][1][+i]; if (S.settings.rewards.some(x => x.title === r[0])) { toast('Já está na sua loja.'); return false; } S.settings.rewards.push({ id: uid(), title: r[0], at: r[1] }); save(); toast('Prêmio adicionado.'); } });
const BADGES = () => {
  const lw = lessonsDone(), sdays = Object.values(S.studyLog).filter(x => x && x.done).length, wg = num(S.settings.waterGoal), wd = wg ? Object.keys(S.water).filter(k => S.water[k] >= wg).length : 0;
  const pom = Object.values(S.pomo).reduce((a, x) => a + x, 0), rounds = S.challenges.reduce((a, c) => a + (c.rounds || 0), 0), best = Math.max(0, ...S.challenges.map(chDays));
  return [['Primeiro treino guiado', S.workouts.length >= 1], ['10 treinos', S.workouts.length >= 10], ['7 dias limpos em um desafio', best >= 7], ['Primeira rodada completa', rounds >= 1], ['7 estudos de manhã', sdays >= 7], ['30 estudos de manhã', sdays >= 30], ['Primeira lição', lw >= 1], ['10 lições', lw >= 10], ['Todas as lições de um nível', LEARN.subjects.some(s => s.data.some((lv, v) => lv.every((_, i) => S.learn.done[lid(s.id, v, i)])))], ['10 pomodoros', pom >= 10], ['Água na meta 7 dias', wd >= 7], ['Primeira foto de evolução', S.photos.length >= 1], ['Primeira roda da vida', Object.keys(S.vida).length >= 1], ['4 revisões semanais', Object.keys(S.reviews).length >= 4]];
};

const hid = t => { let h = 5381; for (const c of String(t)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36); };
function downloadIcs(w) {
  const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', ev = [];
  const D8 = d => dkey(d).replace(/-/g, ''), T = t => t.replace(':', '') + '00', esc2 = t => String(t).replace(/([,;\\])/g, '\\$1');
  const add = (title, d, t, rrule, alarm, mins, uidx) => {
    const [h, m] = t.split(':').map(Number), e = new Date(2000, 0, 1, h, m + (mins || 15)), et = pad(e.getHours()) + ':' + pad(e.getMinutes());
    ev.push(['BEGIN:VEVENT', `UID:md-${hid(title + rrule + (uidx || ''))}@meudia`, `DTSTAMP:${stamp}`, `DTSTART:${D8(d)}T${T(t)}`, `DTEND:${D8(d)}T${T(et)}`, ...(rrule ? [`RRULE:${rrule}`] : []), `SUMMARY:${esc2(title)}`, ...[].concat(alarm || 'PT0S').flatMap(tr => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc2(title)}`, `TRIGGER:${tr}`, 'END:VALARM']), 'END:VEVENT'].join('\r\n'));
  };
  if (w !== 'fin') S.habits.filter(h => h.at && h.days.length && (w === 'all' || h.hard)).forEach(h => {
    const first = [0, 1, 2, 3, 4, 5, 6].map(i => addD(now, i)).find(d => h.days.includes(d.getDay()));
    add(h.title.replace(/ \(.*\)/, ''), first, h.at, 'FREQ=WEEKLY;BYDAY=' + (h.days.length === 7 ? BY.join(',') : h.days.map(x => BY[x]).join(',')));
  });
  add('Anotar as 3 prioridades do dia', now, '06:45', 'FREQ=DAILY', 'PT0S', 10);
  add('Fechar o dia: marcar as prioridades (feito ou não)', now, '21:30', 'FREQ=DAILY', 'PT0S', 10);
  (S.reminders || []).filter(r => !r.done && r.date).forEach(r => add(r.title || 'Lembrete', new Date(r.date + 'T12:00'), r.time || '09:00', '', ['-P1D', 'PT0S'], 15, r.id));
  const sun = [0, 1, 2, 3, 4, 5, 6].map(i => addD(now, i)).find(d => d.getDay() === 0);
  add('Lançar os gastos da semana no Porkinho', sun, '20:00', 'FREQ=WEEKLY;BYDAY=SU', 'PT0S', 10);
  add('Revisar Porkinho: limites e metas', new Date(now.getFullYear(), now.getMonth() + 1, 1), '09:00', 'FREQ=MONTHLY;BYMONTHDAY=1', 'PT0S', 15);
  (S.pet || []).forEach(p => { const nx = petNext(p) || dkey(now), d0 = new Date((nx < dkey(now) ? dkey(now) : nx) + 'T12:00'); add(p.title, d0, '09:00', `FREQ=DAILY;INTERVAL=${+p.every || 15}`, ['-PT12H', 'PT0S'], 30); });
  S.bills.forEach(b => { const dd = Math.min(28, Math.max(1, Math.round(num(b.day)) || 1)), d0 = new Date(now.getFullYear(), now.getMonth() + (now.getDate() > dd ? 1 : 0), dd); add(`Conta: ${b.title}`, d0, '09:00', `FREQ=MONTHLY;BYMONTHDAY=${dd}`, ['-P3D', '-P1D', 'PT0S'], 15); });
  Object.values(pdays()).forEach(p => { const dd = p.day, d0 = new Date(now.getFullYear(), now.getMonth() + (now.getDate() > dd ? 1 : 0), dd); add(`Conta: ${p.t}`, d0, '09:00', `FREQ=MONTHLY;BYMONTHDAY=${dd}`, ['-P3D', '-P1D', 'PT0S'], 15); });
  if (activeGoals().length) for (let i = 0; i < 12; i++) { const mo = addMo(dkey(now).slice(0, 7), i), pd = payDay(mo); if (pd < dkey(now)) continue; add('Dia do pagamento: guardar para suas metas', new Date(pd + 'T12:00'), '09:00', '', ['PT0S'], 15, pd); }
  { const d0 = new Date(now.getFullYear(), now.getMonth() + (now.getDate() > 20 ? 1 : 0), 20); add('DAS do MEI vence hoje (dia 20)', d0, '09:00', 'FREQ=MONTHLY;BYMONTHDAY=20', ['-P3D', 'PT0S'], 15);
    const y0 = new Date(now.getFullYear() + (now.getMonth() > 4 ? 1 : 0), 4, 15); add('Declaração anual do MEI (DASN-SIMEI) vence 31/05', y0, '09:00', 'FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=15', ['-P7D', 'PT0S'], 15); }
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meu Dia//PT', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'meu-dia-lembretes.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  S.settings.icsHash = icsSig(); save();
  toast(`${ev.length} lembretes prontos. Abra o arquivo e toque em Adicionar tudo.`);
}

/* ---- Sync com o Notion (via função do Netlify) ---- */
function reportData(k = dkey()) {
  const dt = new Date(k + 'T12:00'), dow = dt.getDay(), hs = S.habits.filter(h => h.days.includes(dow) && (!S.hardDay[k] || isMin(h))), dn = hs.filter(h => stOf(k, h.id) === 'done').length;
  const ms = S.meals[k] || [], md = S.mood[k] || {}, wts = S.weights.find(x => x.date === k), wv = vwk(), vi = S.vida[wv] || { s: {} };
  return {
    date: k, missoesPct: hs.length ? Math.round(100 * dn / hs.length) : 0, estudo: !!(S.studyLog[k] && S.studyLog[k].done), pomodoros: S.pomo[k] || 0, licoes: S.learn.days[k] || 0,
    aguaL: Math.round((S.water[k] || 0) / 100) / 10, treino: S.workouts.filter(w => w.date === k).map(w => w.name).join(', '), kcal: Math.round(sum(ms, 'kcal')), prot: Math.round(sum(ms, 'prot')),
    peso: wts ? num(wts.kg) : null, desafios: S.challenges.filter(c => !c.arq).map(c => `${c.title}: ${Math.min(c.days, chDays(c))}/${c.days}`).join('; '), humor: md.m || null, energia: md.e || null, moedas: coins(),
    vida: AREAS.map(a => `${a[1]} ${vi.s[a[0]] ?? '-'}`).join(' · '), resumo: (S.hardDay[k] ? 'DIA DIFÍCIL (mínimo de 3). ' : '') + dayReport(k) + (dow === 0 ? '\n\n' + weekSummary(wkStart(new Date(k + 'T12:00'))).txt : '')
  };
}
async function doSync(quiet) {
  const sy = S.settings.sync; if (!sy.key) { if (!quiet) toast('Defina a chave em Ajustes (ícone no topo).'); return; }
  try {
    const r = await fetch(sy.url || '/.netlify/functions/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': sy.key }, body: JSON.stringify(reportData()), keepalive: true });
    if (!r.ok) throw new Error(r.status);
    sy.last = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    if (!quiet) toast('Enviado ao Notion.');
  } catch (e) { if (!quiet) toast('Não consegui enviar. Veja Ajustes, Notion.'); }
  if (ui.tab === 'mais' && ui.mais === 'cfg') render();
}
const cloudUrl = () => (S.settings.sync.url || '/.netlify/functions/sync').replace(/sync$/, 'backup');
async function doBackup(quiet) {
  const sy = S.settings.sync; if (!sy.key) { if (!quiet) toast('Defina a chave do app no card do Notion.'); return false; }
  try {
    const copy = JSON.parse(JSON.stringify(S)); copy.settings.sync.key = '';
    const r = await fetch(cloudUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': sy.key }, body: JSON.stringify({ json: JSON.stringify(copy) }), keepalive: false });
    if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 120));
    S.settings.cloudLast = new Date().toISOString(); S.settings.cloudErr = ''; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    if (!quiet) toast('Backup salvo na nuvem.');
  } catch (e) { S.settings.cloudErr = String(e.message || e); if (!quiet) alert('Não consegui salvar o backup na nuvem: ' + S.settings.cloudErr); }
  if (S.settings.push && S.settings.push.on) pushAgenda(true);
  if (ui.tab === 'mais' && ui.mais === 'cfg') render();
}
async function doCloudRestore() {
  const sy = S.settings.sync; if (!sy.key) { alert('Primeiro coloque a chave do app no card do Notion.'); return; }
  try {
    const r = await fetch(cloudUrl(), { headers: { 'x-app-key': sy.key } });
    if (!r.ok) throw new Error(r.status === 404 ? 'Ainda não existe backup na nuvem.' : 'Erro ' + r.status);
    const j = await r.json(), d = JSON.parse(j.json);
    d.settings = d.settings || {}; d.settings.sync = Object.assign({}, d.settings.sync, { key: sy.key, url: sy.url, on: true });
    d.settings.cloudLast = j.at;
    restore(JSON.stringify(d));
  } catch (e) { alert('Não consegui restaurar da nuvem: ' + (e.message || e)); }
}
Object.assign(A, { cbk: () => { doBackup(false); return false; }, crest: () => { doCloudRestore(); return false; }, syncnow: () => { doSync(false); return false; }, synctog: () => { S.settings.sync.on = !S.settings.sync.on; save(); } });
Object.assign(C, { syncurl: v => { S.settings.sync.url = v.trim(); save(); }, synckey: v => { S.settings.sync.key = v.trim(); save(); } });

/* ---- Estudo do dia vindo do Roadmap (Notion, só leitura) ---- */
const ROAD_KEY = 'meudia_road';
function roadLoad() { if (ui.road) return ui.road; try { ui.road = JSON.parse(localStorage.getItem(ROAD_KEY)) || {}; } catch (e) { ui.road = {}; } return ui.road; }
async function roadFetch(force) {
  const sy = S.settings.sync, rd = roadLoad(); if (!sy.key || ui.roadBusy) return;
  if (!force && rd.at && !rd.err && Date.now() - rd.at < 2 * 60 * 1000 && rd.date === dkey()) return;
  ui.roadBusy = true; if (force) render();
  try {
    const base = (sy.url || '/.netlify/functions/sync').replace(/sync$/, 'roadmap');
    const r = await fetch(`${base}?date=${dkey()}`, { headers: { 'x-app-key': sy.key } });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); ui.road = { at: Date.now(), date: dkey(), items: (j.items || []).slice().sort((x, y) => String(x.date).localeCompare(String(y.date))), err: '' };
    try { localStorage.setItem(ROAD_KEY, JSON.stringify(ui.road)); } catch (e) { }
  } catch (e) { ui.road = Object.assign(roadLoad(), { err: String(e.message || e), at: Date.now(), date: dkey() }); ui.roadBusy = false; return; }
  if (typeof conFromNotion === 'function') conFromNotion();
  ui.roadBusy = false; if (!document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render();
}
function roadCard() {
  const sy = S.settings.sync, k = dkey();
  if (!sy.key) return acc('road', 'Estudo do Roadmap', '', `<div class="mut">Ligue o Notion nos ajustes (ícone no topo) para ver aqui o estudo do dia.</div>`, false);
  const rd = roadLoad(); setTimeout(() => roadFetch(false), 0);
  const items = (rd.items || []).filter(x => x.date <= dkey(addD(k, 7)) && !roadOff(x.id));
  const hoje = items.filter(x => x.date === k), atr = items.filter(x => x.date < k), prox = items.filter(x => x.date > k).slice(0, 4);
  const row = (x, tag) => { const dn = x.status === 'Concluído'; return `<div class="road ${dn ? 'dn' : ''}"><div class="rt"><a class="t" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>${dn ? doneBtn('Concluído', 'Desfazer', `data-a="roaddone" data-v="${esc(x.id)}"`) : `<button class="btn sm" data-a="roaddone" data-v="${esc(x.id)}">${ic('check')}Feito</button>`}</div><span class="mut">${esc([x.tipo, x.cat].filter(Boolean).join(' · '))}${tag ? ' · ' + tag : ''}${x.xp ? ' · ' + x.xp + ' XP' : ''}</span>${x.crit && !dn ? `<span class="mut">Pronto quando: ${esc(x.crit)}</span>` : ''}${dn ? '' : `<button class="btn sm link" data-a="roadcancel" data-v="${esc(x.id)}">Não vou fazer (cancelar)</button>`}</div>`; };
  const dd = d => d.split('-').reverse().slice(0, 2).join('/');
  let b = '';
  if (hoje.length) b += `<div class="grp">Hoje</div>` + hoje.map(x => row(x, '')).join('');
  if (atr.length && !FOCO()) b += `<div class="grp">Para retomar</div>` + atr.slice(-3).map(x => row(x, dd(x.date))).join('') + (atr.length > 3 ? `<div class="mut">+${atr.length - 3} mais no Notion.</div>` : '');
  if (prox.length) b += `<div class="grp">Próximos dias</div>` + prox.map(x => row(x, dd(x.date))).join('');
  if (!b) b = `<div class="mut">${rd.err ? 'Não consegui ler o Roadmap agora (' + esc(rd.err) + '). Mostrando o que tinha salvo.' : rd.at ? 'Nada marcado no Roadmap para hoje.' : 'Carregando…'}</div>`;
  else if (rd.err) b += `<div class="mut">Sem conexão agora. Mostrando o último que carregou.</div>`;
  const pend = hoje.filter(x => x.status !== 'Concluído').length;
  return acc('road', 'Estudo do Roadmap', hoje.length ? `${hoje.length - pend}/${hoje.length} hoje` : (atr.length && !FOCO() ? `${atr.length} p/ retomar` : ''), `${b}<div class="row"><button class="btn sm ghost" data-a="roadrefresh">${ic('reload')}Atualizar</button></div><div class="mut">Feito marca como Concluído no Notion. Para adiar ou anotar, use o Sistema XP no Claude.</div>`, !!pend);
}
/* ---- Histórico: aulas feitas (Roadmap Concluído + log de inglês), só leitura ---- */
const HIST_KEY = 'meudia_hist';
const histArea = c => c === 'Inglês' ? 'Inglês' : ['Código', 'ADS', 'Arquitetura', 'IA e Agentes'].includes(c) ? 'Código' : ['UI Design', 'UX Research', 'Figma', 'Design System', 'Produto', 'Métricas', 'Psicologia', 'Agile', 'Projeto Portfolio'].includes(c) ? 'UX/UI' : 'Outros';
function histLoad() { if (ui.hist) return ui.hist; try { ui.hist = JSON.parse(localStorage.getItem(HIST_KEY)) || {}; } catch (e) { ui.hist = {}; } return ui.hist; }
async function histFetch(force) {
  const sy = S.settings.sync, h = histLoad(); if (!sy.key || ui.histBusy) return;
  if (!force && h.at && Date.now() - h.at < 15 * 60 * 1000) return;
  ui.histBusy = true;
  try {
    const base = (sy.url || '/.netlify/functions/sync').replace(/sync$/, 'roadmap');
    const r = await fetch(`${base}?hist=1&date=${dkey()}`, { headers: { 'x-app-key': sy.key } });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); ui.hist = { at: Date.now(), done: j.done || [], english: j.english || [], enErr: j.englishErr || '', err: '' };
    try { localStorage.setItem(HIST_KEY, JSON.stringify(ui.hist)); } catch (e) { }
  } catch (e) { ui.hist = Object.assign(histLoad(), { err: String(e.message || e), at: Date.now() }); ui.histBusy = false; return; }
  ui.histBusy = false; if (!document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render();
}
function histCard() {
  const sy = S.settings.sync; if (!sy.key) return '';
  const h = histLoad(); setTimeout(() => histFetch(false), 0);
  const done = h.done || [], en = h.english || [];
  const wk = dkey(addD(dkey(), -7)), by = {};
  done.forEach(x => { const a = histArea(x.cat); (by[a] = by[a] || { n: 0, w: 0, xp: 0 }); by[a].n++; by[a].xp += x.xp || 0; if (x.date >= wk) by[a].w++; });
  const xpT = done.reduce((s, x) => s + (x.xp || 0), 0), dd = d => d.split('-').reverse().slice(0, 2).join('/');
  let b = '';
  if (done.length) {
    b += `<div class="grid3 sm">${['Inglês', 'UX/UI', 'Código'].map(a => `<div><b>${(by[a] || { w: 0 }).w}</b><span class="mut">${a} (7 dias)</span></div>`).join('')}</div>`;
    b += `<div class="mut">Últimos 45 dias: ${done.length} concluídos · ${xpT} XP${by.Outros ? ' · ' + by.Outros.n + ' em outras áreas' : ''}</div>`;
    b += `<div class="grp">Últimas aulas feitas</div>` + done.slice(0, 8).map(x => `<div class="road dn"><div class="rt"><a class="t" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></div><span class="mut">${dd(x.date)} · ${esc([x.tipo, x.cat].filter(Boolean).join(' · '))}${x.xp ? ' · ' + x.xp + ' XP' : ''}</span></div>`).join('');
  } else b += `<div class="mut">${h.err ? 'Não consegui ler agora (' + esc(h.err) + ').' : h.at ? 'Nada concluído nos últimos 45 dias no Roadmap.' : 'Carregando…'}</div>`;
  if (en.length) b += `<div class="grp">Inglês por semana</div>` + en.slice(0, 4).map(x => `<div class="road"><div class="rt"><a class="t" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title || 'Semana ' + dd(x.date))}</a></div><span class="mut">${x.min ? x.min + ' min' : 'sem minutos'}${x.frentes.length ? ' · ' + esc(x.frentes.join(', ')) : ''}${x.aula ? ' · aula 1:1' : ''}${x.nivel ? ' · ' + esc(x.nivel) : ''}${x.sens ? ' · ' + esc(x.sens) : ''}</span></div>`).join('');
  else if (h.enErr) b += `<div class="mut">Log de inglês: o Notion não deixou ler (${esc(h.enErr)}). No Notion, abra essa tabela, ••• Conexões, e adicione "Meu Dia".</div>`;
  b += `<div class="row"><button class="btn sm ghost" data-a="histrefresh">${ic('reload')}Atualizar</button></div><div class="mut">Só leitura: o que você registra no Notion (ou pede ao Claude para registrar) aparece aqui.</div>`;
  return acc('hist', 'Aulas feitas', done.length ? `${done.filter(x => x.date >= wk).length} nesta semana` : '', b, false);
}
Object.assign(A, { histrefresh: () => { histFetch(true); return false; } });
async function roadSet(id, status) {
  const sy = S.settings.sync, rd = roadLoad(), it = (rd.items || []).find(x => x.id === id); if (!it || ui.roadBusy) return;
  ui.roadBusy = true;
  try {
    const base = (sy.url || '/.netlify/functions/sync').replace(/sync$/, 'roadmap');
    const r = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': sy.key }, body: JSON.stringify({ id, status }) });
    if (!r.ok) throw new Error(r.status);
    S.road = S.road || { done: {} };
    if (status === 'Concluído') { it.prev = it.status; it.status = 'Concluído'; S.road.done[id] = dkey(); if (!(S.studyLog[dkey()] && S.studyLog[dkey()].done)) S.studyLog[dkey()] = { done: true }; toast('Concluído no Notion. +3 moedas.'); }
    else if (status === 'Cancelado') { rd.items = (rd.items || []).filter(x => x.id !== id); S.cancel = S.cancel || {}; S.cancel['road:' + id] = dkey(); toast('Cancelado no Notion. Saiu da lista, sem cobrança.'); }
    else { it.status = it.prev && it.prev !== 'Concluído' ? it.prev : 'Não iniciado'; delete S.road.done[id]; toast('Voltou para aberto no Notion.'); }
    try { localStorage.setItem(ROAD_KEY, JSON.stringify(rd)); } catch (e) { } save();
  } catch (e) { toast('Não consegui falar com o Notion (' + (e.message || e) + ').'); }
  ui.roadBusy = false; render();
}
/* v93: o Roadmap vem sempre do Notion. Ao abrir ou voltar para o app, busca de novo (no máximo a cada 2 min). */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.settings && S.settings.sync && S.settings.sync.key) roadFetch(false); });
Object.assign(A, { roadcancel: v => { roadSet(v, 'Cancelado'); return false; }, roadrefresh: () => { roadFetch(true); return false; }, roaddone: v => { const it = (roadLoad().items || []).find(x => x.id === v); if (it) roadSet(v, it.status === 'Concluído' ? (it.prev && it.prev !== 'Concluído' ? it.prev : 'Não iniciado') : 'Concluído'); return false; } });

/* ---- Central de avisos (sino no topo): Guardei / Paguei / Depois ---- */
const snzd = id => ((S.snz || {})[id]) === dkey();
/* v92: Cancelar tarefa pelos avisos. Lembrete: fica como concluído (cancelado), nada é apagado. Roadmap: some do app e dos avisos; no Notion não muda nada. */
const roadOff = id => !!((S.cancel || {})['road:' + id]);
/* v93: lembretes que o próprio app semeou (plano, mentorias, PDI) somem sozinhos depois que a data passa. Os que você criou continuam. */
const remAuto = r => /^(plano|mentoria|mentorias|pdi|adplist)-/.test(String(r.id || ''));
const remVivo = (r, k) => !r.done && !(remAuto(r) && r.date < k);
function notifs() {
  const k = dkey(), mo = k.slice(0, 7), out = [], essencial = id => !FOCO() || /^(g|b|p|r):/.test(id), add = (id, icon, text, acts) => { if (essencial(id) && !snzd(id)) out.push({ id, icon, text, acts }); };
  S.goals.filter(g => goalDue(g, k)).forEach(g => add(`g:${g.id}:${mo}`, 'flag', `Dia do pagamento: guardar ${brl(goalM(g, mo))} para ${g.title}.`, [['Guardei', 'goalpaid', g.id, '']]));
  const paid = S.billPaid[mo] || {}, rel = d => { const diff = Math.round((new Date(d + 'T12:00') - new Date(k + 'T12:00')) / 864e5); return diff < 0 ? 'venceu dia ' + d.slice(8) : diff <= 3 ? 'vence ' + (diff === 0 ? 'hoje' : diff === 1 ? 'amanhã' : 'em ' + diff + ' dias') : ''; };
  S.bills.forEach(b => { if (paid[b.id]) return; const r = rel(billDue(b, mo)); if (r) add(`b:${b.id}:${mo}`, 'wallet', `${b.title} ${r} (${brl(num(b.amount))}).`, [['Paguei', 'paybill', b.id, mo]]); });
  Object.values(pdays()).forEach(p => { const it = (planCache(mo) || {}).despesas, row = it && it.find(x => pkey(x.desc) === pkey(p.t)); if (row && (row.pago || !row.valor)) return; const r = rel(billDue({ day: p.day }, mo)); if (r) add(`p:${pkey(p.t)}:${mo}`, 'wallet', `${p.t} ${r}.`, [['Abrir Dinheiro', 'loja_pork', '', '']]); });
  dinNotifs(add, k, mo);
  if (S.settings.sync.key) setTimeout(() => roadFetch(false), 0);
  (roadLoad().items || []).filter(x => x.status !== 'Concluído' && (FOCO() ? x.date === k : x.date <= k) && !roadOff(x.id)).slice(0,4).forEach(x => add(`road:${x.id}:${x.date}`,'book-open',`${x.title}${x.date<k?' · Roadmap atrasado desde '+sd2(x.date):' · Roadmap de hoje'}.`,[['Concluir','roaddone',x.id,'']]));
  S.reminders.filter(r=>remVivo(r,k) && r.date<=k).forEach(r=>add(`r:${r.id}:${r.date}`,'bell',`${r.title}${r.date<k?' · de '+sd2(r.date):' · hoje'}${r.time?' às '+r.time:''}.`,[['Concluir','remdone',r.id,'']]));
  const last = S.tx.map(x => x.date).sort().pop();
  if (S.tx.length && last && (new Date(k + 'T12:00') - new Date(last + 'T12:00')) / 864e5 >= 3) add(`t:${k}`, 'wallet', 'Faz uns dias sem lançar gastos no Porkinho.', [['Lançar', 'addtx', '', '']]);
  if (S.settings.icsHash !== icsSig()) add(`i:${k}`, 'clock', S.settings.icsHash ? 'Seus lembretes mudaram. Atualize no Calendário.' : 'Ative os avisos no iPhone (missões, contas, cachorros).', [[S.settings.icsHash ? 'Atualizar' : 'Ativar', 'ics', '', '']]);
  const lb = S.settings.lastBackup, cl = S.settings.cloudLast ? S.settings.cloudLast.slice(0, 10) : null; if ((!lb || (new Date(k) - new Date(lb)) / 864e5 > 14) && (!cl || (new Date(k) - new Date(cl)) / 864e5 > 3)) add(`k:${k}`, 'save', 'Faz um tempo sem backup. Ajustes (ícone no topo), Fazer backup na nuvem agora.', []);
  return out;
}
function notifHtml() {
  const l = notifs(), k = dkey(), pd = payDay(k.slice(0, 7)), dd = pd.split('-').reverse().slice(0, 2).join('/');
  return `<div class="sheet"><h3 class="px">${ic('bell')}<span>Avisos</span></h3><div class="mut">Pagamento (5º dia útil) deste mês: ${dd}${k === pd ? ' · hoje' : ''}.</div>` +
    (l.length ? l.map(n => `<div class="road"><div class="rt"><span class="t">${ic(n.icon)} ${esc(n.text)}</span></div><div class="row">${n.acts.map(a => `<button class="btn sm" data-a="${a[1]}" data-v="${esc(a[2])}" data-w="${esc(a[3])}">${esc(a[0])}</button>`).join('')}${/^(r|road):/.test(n.id) ? `<button class="btn sm ghost" data-a="avcancel" data-v="${esc(n.id)}">Cancelar</button>` : ''}<button class="btn sm link" data-a="snz" data-v="${esc(n.id)}">Deixar para depois</button></div></div>`).join('') : `<div class="mut">Tudo em dia. Nada pendente agora.</div>`) +
    `<div class="row act"><button type="button" class="btn ghost" data-x>Fechar</button></div></div>`;
}
function notifOpen() {
  let m = document.querySelector('.modal.notif');
  if (!m) {
    m = document.createElement('div'); m.className = 'modal notif'; m.setAttribute('role', 'dialog'); document.body.appendChild(m);
    m.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === m || e.target.closest('[data-x]')) { m.remove(); return; }
      const el = e.target.closest('[data-a]'); if (!el) return; const f = A[el.dataset.a]; if (!f) return;
      if (['ics', 'addtx', 'loja_pork'].includes(el.dataset.a)) m.remove();
      f(el.dataset.v, el.dataset.w, el); save(); render();
      if (document.body.contains(m)) m.innerHTML = notifHtml();
    });
  }
  m.innerHTML = notifHtml();
}
Object.assign(A, { avcancel: v => { const [t, id] = String(v).split(':'); if (t === 'r') { const r = S.reminders.find(x => x.id === id); if (r) { r.done = true; r.cancelado = dkey(); } } else if (t === 'road') { roadSet(id, 'Cancelado'); return; } toast('Tarefa cancelada. Saiu dos avisos, sem cobrança.'); if (typeof pushAgenda === 'function') pushAgenda(true); },
  notif: () => { notifOpen(); return false; }, snz: v => { S.snz = S.snz || {}; Object.keys(S.snz).forEach(x => { if (S.snz[x] !== dkey()) delete S.snz[x]; }); S.snz[v] = dkey(); toast('Aviso volta amanhã.'); } });

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || e.target.closest('.modal')) return;
  const f = A[el.dataset.a]; if (!f) return;
  const r = f(el.dataset.v, el.dataset.w, el);
  if (r !== false && !(r instanceof Promise)) render();
});
/* arrastar as fileiras de pills com o mouse (no PC a barra de rolagem fica escondida) e rolar de lado com a roda do mouse */
const HROW = '.chips:not(.wrapc), .vs-strip, .wchart, .hud, .scroll, .sdots';
let hDrag = null;
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const el = e.target.closest(HROW); if (!el || el.scrollWidth <= el.clientWidth + 2) return; hDrag = { el, x: e.clientX, sl: el.scrollLeft, moved: false }; });
document.addEventListener('pointermove', e => { if (!hDrag) return; const dx = e.clientX - hDrag.x; if (Math.abs(dx) > 5) { hDrag.moved = true; hDrag.el.classList.add('dragging'); } if (hDrag.moved) hDrag.el.scrollLeft = hDrag.sl - dx; });
document.addEventListener('pointerup', () => { if (!hDrag) return; const d = hDrag; setTimeout(() => { d.el.classList.remove('dragging'); }, 0); if (d.moved) { const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, { capture: true }), 50); } hDrag = null; });
document.addEventListener('wheel', e => { const el = e.target.closest(HROW); if (!el || el.scrollWidth <= el.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const before = el.scrollLeft; el.scrollLeft += e.deltaY; if (el.scrollLeft !== before) e.preventDefault(); }, { passive: false });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) C[el.dataset.c](el.value, el.dataset.v, el); });
document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.w) ui.open[d.dataset.w] = d.open; }, true);

dinInit(); euInit(); arvoreInit(); vidaInit(); lvInit(); dietInit(); healthDietInit(); healthActionsInit(); guard27ActionsInit(); trInit(); visaoInit(); load(); healthRoutineInit(); guard27Init(); concursoInit();
comDesfazer(); applyTheme(); save(); render();
setInterval(() => {
  const s = S.session, t = $('#restTxt'), el = $('#elap');
  if (s && el) { const m = Math.floor((Date.now() - s.start) / 1000); el.textContent = `${Math.floor(m / 60)}:${pad(m % 60)}`; }
  if (s && t) {
    const left = Math.ceil(((s.restEnd || 0) - Date.now()) / 1000), box = $('#rest');
    if (left > 0) t.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`;
    else if (s.restEnd) { s.restEnd = null; save(); if (box) box.hidden = true; if (navigator.vibrate) navigator.vibrate(200); }
  }
  const tts = document.querySelectorAll('#tmTxt,.tmq');
  if (ui.tm) { const left = Math.ceil((ui.tm.end - Date.now()) / 1000); if (left > 0) { tts.forEach(tt => { tt.textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`; }); } else tickTimer(); }
}, 1000);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) { /* v91: versão nova entra sozinha (ao voltar para o app, procura atualização e recarrega 1 vez) */
  navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => { }); }); }).catch(() => { });
  let rl = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (rl) { rl = false; location.reload(); } });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) planFlush(); });
/* a planilha do mês se atualiza sozinha ao abrir ou voltar (no máximo a cada 6 h) */
function planAuto() { const mo = dkey().slice(0, 7), c = planCache(mo); if (S.settings.sync.key && (!c || c.err || Date.now() - (c.at || 0) > 6 * 36e5)) planLoad(mo, true); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) planAuto(); });
setTimeout(planAuto, 1500);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.settings.sync.on && S.settings.sync.key) doSync(true); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render(); });

/* ---- Planilha financeira (Google Sheets, via função do Netlify) ---- */
const planUrl = () => ((S.settings.sync.url || '/.netlify/functions/sync').replace(/sync$/, 'planilha'));
function planCache(mo) { try { const c = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null'); return c && c.mo === mo ? c : null; } catch (e) { return null; } }
async function planLoad(mo, quiet) {
  const sy = S.settings.sync; if (!sy.key || ui.planBusy) return;
  ui.planBusy = true; if (!quiet) render();
  try {
    await planFlush();
    const r = await fetch(`${planUrl()}?month=${mo}`, { headers: { 'x-app-key': sy.key } });
    if (!r.ok) throw new Error((await r.text()).slice(0, 160));
    ui.plan = Object.assign(await r.json(), { mo, at: Date.now(), err: '' });
    if (ui.plan.created) toast(`Criei a aba ${ui.plan.tab} a partir de ${ui.plan.from}. Revise os valores.`);
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(ui.plan)); } catch (e) { }
    try { if (typeof planoPull === 'function') planoPull(mo).then(ch => { if (ch && !document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render(); }).catch(() => { }); } catch (e) { }
  } catch (e) { ui.plan = Object.assign(planCache(mo) || { mo }, { err: String(e.message || e), at: Date.now() }); }
  ui.planBusy = false; if (!document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render();
}
async function planSend(b) {
  const sy = S.settings.sync;
  const r = await fetch(planUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': sy.key }, body: JSON.stringify(b) });
  if (!r.ok) throw new Error((await r.text()).slice(0, 160));
}
async function planFlush() {
  const q = S.sheetQ || []; if (!q.length || !S.settings.sync.key) return;
  const rest = [];
  for (const b of q) { try { await planSend(b); } catch (e) { if (/mudou|Sem linha|inválid/i.test(String(e.message))) { toast('Planilha: ' + e.message); } else rest.push(b); } }
  S.sheetQ = rest; save();
}
async function planQueue(b) {
  S.sheetQ = (S.sheetQ || []).concat([b]); save();
  try { await planFlush(); toast(S.sheetQ.length ? 'Sem conexão. Envio na próxima vez que abrir.' : 'Gasto enviado para a planilha.'); if (!S.sheetQ.length) planLoad(b.month, true); } catch (e) { }
}
async function planPost(b) {
  try { await planSend(b); toast('Planilha atualizada.'); return true; } catch (e) { toast('Planilha: ' + (e.message || e)); return false; }
}
function planCard(mo) {
  const sy = S.settings.sync; if (!(ui.plan && ui.plan.mo === mo)) { const c = planCache(mo); if (c) ui.plan = c; } const p = ui.plan && ui.plan.mo === mo ? ui.plan : null;
  if (sy.key && !ui.planBusy && (!p || Date.now() - (p.at || 0) > 300000)) setTimeout(() => planLoad(mo, true), 0);
  const head = sec('calendar', 'Planilha do mês', `<button class="btn sm ghost" data-a="planload" data-v="${mo}" ${ui.planBusy ? 'disabled' : ''}>${ic('reload')}${ui.planBusy ? 'Atualizando' : 'Atualizar'}</button>`);
  if (!sy.key) return `<div class="card">${head}<div class="mut">Ligue o Notion nos ajustes (ícone no topo) para criar a chave do app. A planilha usa a mesma.</div></div>`;
  let b = '';
  if (!p) b = `<div class="mut">${ui.planBusy ? 'Carregando…' : 'Buscando na planilha…'}</div>`;
  else if (p.err) b = `<div class="banner warn"><span>${esc(p.err)}</span></div>`;
  else {
    const L2 = p.despesas.filter(x => !x.livre || x.valor > 0), pg = L2.filter(x => x.pago).reduce((a, x) => a + x.valor, 0), tt = L2.reduce((a, x) => a + x.valor, 0);
    b = `<div class="mut">${esc(p.tab)}${(S.sheetQ || []).length ? ' · ' + S.sheetQ.length + ' envio(s) pendente(s)' : ''} · pago ${brl(pg)} de ${brl(tt)}${typeof p.sobra === 'number' ? ' · sobra prevista ' + brl(p.sobra) : ''}</div><div class="bar"><i style="width:${tt ? Math.min(100, pg / tt * 100) : 0}%"></i></div>`;
    if (Number.isFinite(p.reservaCartao)) b += `<div class="banner"><span><b>Guardar para a fatura: ${brl(p.reservaCartao)}</b> · inclui a margem de novas compras, sem somar a fatura de novo como despesa. O valor é previsão; a fatura não está marcada como paga.</span></div>`;
    let g = '';
    b += L2.map(x => { const h = x.grupo !== g ? `<div class="grp">${esc(x.grupo)}</div>` : ''; g = x.grupo; return `${h}<div class="item"><div class="t">${esc(x.desc)}<div class="mut">${brl(x.valor)}${x.pago ? ' · pago' : ''}</div></div><div class="row"><button class="btn sm ghost" data-a="plandia" data-v="${esc(x.desc)}" aria-label="Dia do vencimento de ${esc(x.desc)}">${pdays()[pkey(x.desc)] ? 'Dia ' + pdays()[pkey(x.desc)].day : '+ dia'}</button>${x.pago ? doneBtn('Pago', 'Desfazer', `data-a="planpago" data-v="${x.row}" data-w="${esc(x.desc)}"`) : `<button class="btn sm" data-a="planpago" data-v="${x.row}" data-w="${esc(x.desc)}">${ic('check')}Paguei</button>`}</div></div>`; }).join('');
  }
  return `<div class="card">${head}${b}${typeof dinMonth === 'function' && dinPlanOk() ? `<button class="btn full" data-a="planenviar" data-v="${mo}">${ic('upload')}Atualizar a planilha com o plano do app</button>` : ''}${typeof dinPlanOk === 'function' && dinPlanOk() ? `<label class="row"><input type="checkbox" data-c="autoplano" ${(S.din || {}).autoPlano ? 'checked' : ''}><span>Sincronizar sozinho com a planilha (todo dia e ao abrir o mês)</span></label>` : ''}<label class="row"><input type="checkbox" data-c="sheettog" ${S.settings.sheetOn !== false ? 'checked' : ''}><span>Sugerir envio de novos gastos para a planilha</span></label></div>`;
}
Object.assign(A, {
  plandia: v => { const k = pkey(v), c = pdays()[k]; form('Dia do vencimento', [{ k: 'day', label: `${v}: dia do mês (1 a 28). Deixe vazio para tirar o aviso.`, type: 'number', value: c ? c.day : '' }], r => { const d = Math.round(num(r.day)); if (d >= 1 && d <= 28) pdays()[k] = { t: v, day: d }; else delete pdays()[k]; }); return false; },
  planload: v => { planLoad(v); return false; },
  planpago: async (v, d) => { const p = ui.plan, it = p && p.despesas.find(x => x.row === +v); if (!it) return false; const np = !it.pago; it.pago = np; render(); const ok = await planPost({ action: 'pago', month: ui.mo, row: +v, desc: d, paid: np }); if (!ok) it.pago = !np; planLoad(ui.mo, true); return false; }
});
Object.assign(C, { sheettog: (v, i, el) => { S.settings.sheetOn = el.checked; save(); }, autoplano: (v, i, el) => { dinS().autoPlano = el.checked; save(); if (el.checked) planoAuto(true); } });
setTimeout(planFlush, 1500);

/* ---------- planilha: mês a mês e ano a ano ---------- */
const ANO_KEY = 'meudia_ano', ANO_MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function anoCache(y) { try { const c = JSON.parse(localStorage.getItem(ANO_KEY) || 'null'); return c && c.year === y ? c : null; } catch (e) { return null; } }
async function anoLoad(y, quiet) {
  const sy = S.settings.sync; if (!sy.key || ui.anoBusy) return;
  ui.anoBusy = true; if (!quiet) render();
  try {
    const r = await fetch(`${planUrl()}?action=ano&year=${y}`, { headers: { 'x-app-key': sy.key } });
    if (!r.ok) throw new Error((await r.text()).slice(0, 160));
    ui.ano = Object.assign(await r.json(), { year: y, at: Date.now(), err: '' });
    try { localStorage.setItem(ANO_KEY, JSON.stringify(ui.ano)); } catch (e) { }
  } catch (e) { ui.ano = Object.assign(anoCache(y) || { year: y, meses: [] }, { err: String(e.message || e), at: Date.now() }); }
  ui.anoBusy = false; if (!document.querySelector('.modal') && !document.activeElement.matches('input,textarea,select')) render();
}
function anoCard() {
  const sy = S.settings.sync, y = ui.year || +ui.mo.slice(0, 4);
  if (!(ui.ano && ui.ano.year === y)) { const c = anoCache(y); if (c) ui.ano = c; }
  const a = ui.ano && ui.ano.year === y ? ui.ano : null;
  if (sy.key && !ui.anoBusy && (!a || Date.now() - (a.at || 0) > 300000)) setTimeout(() => anoLoad(y, true), 0);
  const head = `<div class="row sp"><button class="chip" data-a="anoy" data-v="-1" aria-label="Ano anterior">‹</button><b class="cap1">${y}</b><button class="chip" data-a="anoy" data-v="1" aria-label="Próximo ano">›</button></div>`;
  let b = '';
  if (!sy.key) b = '<div class="mut">Coloque a chave do app (⚙️, card do Notion) para puxar os meses da planilha.</div>';
  else if (!a) b = `<div class="mut">${ui.anoBusy ? 'Carregando…' : 'Buscando na planilha…'}</div>`;
  else {
    if (a.err) b += `<div class="banner warn"><span>${esc(a.err)}</span></div>`;
    const ms = a.meses || [];
    if (!ms.length) b += `<div class="mut">Ainda não há abas de ${y} na planilha.</div>`;
    else {
      const T = ms.reduce((o, m) => ({ e: o.e + m.entradas, d: o.d + m.despesas, s: o.s + m.sobra }), { e: 0, d: 0, s: 0 }), mx = Math.max(1, ...ms.map(m => Math.abs(m.sobra)));
      b += `<div class="grid3 sm"><div><b class="ok">${brl(T.e)}</b><small>entradas no ano</small></div><div><b class="warnc">${brl(T.d)}</b><small>saídas no ano</small></div><div><b>${brl(T.s)}</b><small>sobra no ano</small></div></div>`;
      b += `<table class="g"><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Sobra</th></tr>${ms.map(m => `<tr data-a="anomes" data-v="${m.mes}" role="button" tabindex="0" style="cursor:pointer${m.mes === ui.mo ? ';font-weight:700' : ''}"><td>${ANO_MES[+m.mes.slice(5, 7) - 1]}${m.mes === ui.mo ? ' ✓' : ''}</td><td>${brl(m.entradas)}</td><td>${brl(m.despesas)}</td><td style="color:${m.sobra < 0 ? 'var(--warn)' : 'inherit'}">${brl(m.sobra)}</td></tr>`).join('')}</table><div class="mut">Toque num mês para abrir os detalhes dele (planilha do mês, acima). Os números vêm da planilha.</div>`;
    }
  }
  return `<div class="card">${sec('calendar', 'Ano a ano (planilha)', `<button class="btn sm ghost" data-a="anoload" ${ui.anoBusy ? 'disabled' : ''}>${ic('reload')}${ui.anoBusy ? 'Atualizando' : 'Atualizar'}</button>`)}${head}${b}</div>`;
}
Object.assign(A, { anoy: v => { ui.year = (ui.year || +ui.mo.slice(0, 4)) + Number(v); return true; }, anomes: v => { ui.mo = v; ui.dv = 'm'; return true; }, dv: v => { ui.dv = v; if (v === 'y') ui.year = +ui.mo.slice(0, 4); return true; }, anoload: () => { anoLoad(ui.year || +ui.mo.slice(0, 4)); return false; } });



/* ---------- plano do app -> planilha (valores e parcelas de cada mês) ---------- */
const dinPlanOk = () => { try { const P = dinEff(); return !!(P && P.renda && !P.exemplo); } catch (e) { return false; } };
function planoLinhas(mo) {
  const m = dinMonth(mo), L = [], cl = n => String(n).replace(/\s*\(exemplo\)/i, '');
  m.fixos.forEach(f => L.push({ id: 'f:' + f.nome, nome: cl(f.nome), valor: f.valor }));
  const as = m.assin.reduce((a, x) => a + x.valor, 0); if (as > 0) L.push({ id: 'a:todas', nome: 'Assinaturas', valor: as, hint: 'ADOBE|ASSINAT|FIGMA|CLAUDE|CRUNCHY' });
  m.parc.forEach(x => L.push({ id: 'p:' + x.nome, nome: cl(x.nome), valor: x.valor, sub: `${cl(x.nome)} (parcela ${x.i}/${x.n})` }));
  m.pont.forEach(x => { if (x.valor > 0) L.push({ id: 'x:' + x.nome, nome: cl(x.nome), valor: x.valor }); });
  const VN = { mercado: ['Alimentação', 'ALIMENT|MERCADO'], gasolina: ['Gasolina', 'GASOLINA|COMBUST|TRANSP'], lazer: ['Lazer', 'LAZER'] };
  m.vars.forEach(v => { const t = VN[v.nome] || [v.nome, '']; if (v.plan > 0) L.push({ id: 'v:' + v.nome, nome: t[0], valor: v.plan, hint: t[1] }); });
  if (m.colch > 0) L.push({ id: 'c:colchao', nome: 'Reserva de emergência', valor: m.colch, hint: 'RESERVA|COLCH' });
  return { linhas: L, renda: m.renda };
}
async function planoPost(mo, apply, zerar, opt) {
  const x = planoLinhas(mo), d = dinS(), ult = Object.assign({}, (d.pushed || {})[mo] || {}), body = { action: 'plano', month: mo, renda: x.renda, linhas: x.linhas, apply, zerar: !!zerar && mo > dkey().slice(0, 7) };
  if (opt && opt.respeitar) { body.respeitar = true; body.ultimo = ult; }
  const r = await fetch(planUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': S.settings.sync.key }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  const j = await r.json();
  if (apply) { d.pushed = d.pushed || {}; const o = {}; x.linhas.forEach(l => { o[l.id] = l.valor; }); o.renda = x.renda; d.pushed[mo] = o; save(); }
  return j;
}
/* puxa da planilha: o que você mudou lá (valores, pagos, linhas novas) passa a valer no app */
async function planoPull(mo) {
  const d = dinS(); if (!S.settings.sync.key || !dinPlanOk() || !(d.pushed || {})[mo]) return false;
  const j = await planoPost(mo, false, false, { respeitar: true }), pu = d.pushed[mo]; let ch = false;
  d.shOv = d.shOv || {}; d.shOv[mo] = d.shOv[mo] || {}; d.paid[mo] = d.paid[mo] || {};
  (j.casados || []).forEach(c => {
    if (!c.id) return;
    if (!/^v:|^c:/.test(c.id) && pu[c.id] != null && Math.abs(c.sheet - num(pu[c.id])) > 0.004) { d.shOv[mo][c.id] = c.sheet; pu[c.id] = c.sheet; ch = true; }
    if (/^[fpxa]:/.test(c.id) && !!d.paid[mo][c.id] !== !!c.pago) { if (c.pago) d.paid[mo][c.id] = 1; else delete d.paid[mo][c.id]; ch = true; }
  });
  if (j.sheetRenda != null && pu.renda != null && Math.abs(j.sheetRenda - num(pu.renda)) > 0.004) { d.shOv[mo].renda = j.sheetRenda; pu.renda = j.sheetRenda; ch = true; }
  d.shExtra = d.shExtra || {}; const ex = (j.soPlanilha || []).map(x => ({ nome: x.nome, valor: x.valor })); if (JSON.stringify(d.shExtra[mo] || []) !== JSON.stringify(ex)) { d.shExtra[mo] = ex; ch = true; }
  if (ch) save(); return ch;
}
async function planMarcar(k, mo, paid) {
  const sy = S.settings.sync; if (!sy.key || !/^[fpx]:/.test(k)) return;
  try { await fetch(planUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': sy.key }, body: JSON.stringify({ action: 'marcar', month: mo, desc: k.slice(2), paid }) }); } catch (e) { }
}
Object.assign(A, {
  planenviar: async mo => {
    if (!S.settings.sync.key) { toast('Ligue a sincronização primeiro.'); return false; }
    const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog');
    m.innerHTML = '<div class="sheet"><h3 class="px">Plano do app → planilha</h3><div class="mut">Conferindo a planilha…</div></div>'; document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.dataset.x !== undefined) m.remove(); });
    try {
      const zr = () => { const c = m.querySelector('[data-zr]'); return c ? c.checked : S.din && S.din.zerar !== false; };
      const j = await planoPost(mo, false, S.din && S.din.zerar !== false), up = j.atualizar, nv = j.novas, tot = up.length + nv.length + (j.renda ? 1 : 0) + (j.saem || []).length;
      const li = (a, b) => `<div class="row sp"><span>${esc(a)}</span><span class="mut">${b}</span></div>`;
      m.querySelector('.sheet').innerHTML = `<h3 class="px">Plano do app → planilha</h3><div class="mut">${esc(j.tab)} · ${tot ? tot + ' mudança(s). Nada é apagado.' : 'A planilha já está igual ao plano.'}</div>${j.renda ? li('Salário', `${brl(j.renda.de)} → <b>${brl(j.renda.para)}</b>`) : ''}${up.length ? '<div class="grp">Valores que mudam</div>' + up.map(u => li(u.nome, `${brl(u.de)} → <b>${brl(u.para)}</b>${u.pago ? ' · já pago' : ''}`)).join('') : ''}${nv.length ? '<div class="grp">Linhas novas</div>' + nv.map(n => li(n.nome, `<b>${brl(n.para)}</b>`)).join('') : ''}${(j.saem || []).length || (j.troca || []).length ? '<div class="grp">Linhas antigas que saem do mês</div>' + (j.saem || []).concat(j.troca || []).map(u => li(u.nome, `<span class="neg">${brl(u.valor)}</span>`)).join('') : ''}${j.semLugar.length ? `<div class="banner warn"><span>Sem linha livre para: ${esc(j.semLugar.join(', '))}. Inclua na planilha.</span></div>` : ''}${j.soPlanilha.length ? `<div class="grp">Só na planilha (não mexo)</div>` + j.soPlanilha.map(u => li(u.nome, brl(u.valor))).join('') : ''}${mo > dkey().slice(0, 7) ? `<label class="row"><input type="checkbox" data-zr ${S.din.zerar !== false ? 'checked' : ''}><span>Limpar da planilha as linhas antigas que não estão no plano (nunca as já pagas)</span></label>` : ''}<div class="row act"><button class="btn ghost" data-x>Fechar</button>${tot ? '<button class="btn" data-ok>Enviar este mês</button><button class="btn" data-ok3>Deste mês até dezembro</button>' : ''}</div>`;
      const go = async n => {
        const zz = (S.din || {}).zerar !== false; if (S.din) { S.din.autoPlano = n > 1; save(); }
        const out = []; m.querySelector('.sheet').innerHTML = '<h3 class="px">Enviando…</h3>';
        for (let i = 0; i < n; i++) { const mm = addMo(mo, i); try { const r = await planoPost(mm, true, zz); out.push(`${r.tab}: ${r.atualizar.length + r.novas.length + (r.renda ? 1 : 0)} mudança(s)`); } catch (e) { out.push(`${mm}: ${String(e.message || e).slice(0, 80)}`); } }
        m.querySelector('.sheet').innerHTML = `<h3 class="px">Pronto</h3>${out.map(o => `<div class="mut">${esc(o)}</div>`).join('')}<div class="row act"><button class="btn" data-x>Fechar</button></div>`; planLoad(mo, true);
      };
      const zc = m.querySelector('[data-zr]'); if (zc) zc.onchange = () => { S.din.zerar = zc.checked; save(); m.remove(); A.planenviar(mo); };
      const ok = m.querySelector('[data-ok]'), ok3 = m.querySelector('[data-ok3]'); if (ok) ok.onclick = () => go(1); if (ok3) ok3.onclick = () => go(Math.max(1, 13 - +mo.slice(5, 7)));
    } catch (e) { m.querySelector('.sheet').innerHTML = `<h3 class="px">Não deu</h3><div class="banner warn"><span>${esc(String(e.message || e))}</span></div><div class="row act"><button class="btn" data-x>Fechar</button></div>`; }
    return false;
  }
});

/* envio automático do plano para a planilha (1x por dia, só depois que o Miranda aprovar "Deste mês até dezembro") */
async function planoAuto(force) {
  const d = S.din; if (!d || !d.autoPlano || !S.settings.sync.key || !dinPlanOk()) return;
  const t = dkey(); if (!force && d.autoPlanoDia === t) return; d.autoPlanoDia = t; save();
  const mo = t.slice(0, 7);
  for (let m = +mo.slice(5, 7); m <= 12; m++) { const mm = mo.slice(0, 4) + '-' + String(m).padStart(2, '0'); try { await planoPull(mm); await planoPost(mm, true, false, { respeitar: true }); } catch (e) { } }
  try { await fetch(planUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': S.settings.sync.key }, body: JSON.stringify({ action: 'padronizar', month: mo }) }); } catch (e) { } /* CAIXA ALTA + linha verde quando PAGO */
  planLoad(ui.mo, true); anoLoad(+ui.mo.slice(0, 4), true); render();
}
setTimeout(planoAuto, 4000);


/* ---------- avisos no iPhone (Web Push) ---------- */
const pushUrl = () => ((S.settings.sync.url || '/.netlify/functions/sync').replace(/sync$/, 'push'));
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushCall = async (method, body) => { const r = await fetch(pushUrl(), { method, headers: { 'content-type': 'application/json', 'x-app-key': S.settings.sync.key }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(t.slice(0, 160)); try { return JSON.parse(t); } catch (e) { return {}; } };
function pushCard() {
  const on = S.settings.push && S.settings.push.on, k = S.settings.sync.key;
  const msg = !k ? 'Primeiro coloque a chave do app no card do Notion.' : !pushSupported() ? 'Para receber avisos, abra o app pelo ícone da tela inicial (iPhone com iOS 16.4 ou mais novo).' : on ? 'Ligados. Eu aviso no dia certo: lembretes pessoais, Roadmap do Notion, dia do pagamento, fatura, contas e metas.' + (S.settings.push.err ? ' Último erro: ' + esc(S.settings.push.err) : '') : 'Desligados. Ligue para eu te lembrar das contas nos dias que importam.';
  return `<div class="card"><div class="set"><div class="grow"><b>Avisos no iPhone</b><div class="mut">${msg}</div></div></div>${k && pushSupported() ? (on ? `<div class="row wrap"><button class="btn" data-a="pushtest">${ic('bell')}Enviar aviso de teste</button><button class="btn ghost" data-a="pushoff">Desligar</button></div>` : `<button class="btn full" data-a="pushon">${ic('bell')}Ligar avisos</button>`) : ''}</div>`;
}
const b64u8 = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, '+').replace(/_/g, '/'), r = atob(b); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
async function pushOn() {
  if (!S.settings.sync.key) { toast('Primeiro coloque a chave do app.'); return; }
  if (!pushSupported()) { alert('Abra o app pelo ícone da tela inicial. Precisa de iPhone com iOS 16.4 ou mais novo.'); return; }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { alert('O iPhone não deixou. Vá em Ajustes > Notificações > Meu Dia e ligue.'); return; }
    const reg = await navigator.serviceWorker.ready, k = await pushCall('GET');
    let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(k.pub) });
    await pushCall('POST', { action: 'sub', sub: sub.toJSON() });
    S.settings.push = { on: true, err: '' }; save(); await pushAgenda(true); await pushCall('POST', { action: 'teste' }); toast('Avisos ligados. Mandei um teste.');
  } catch (e) { S.settings.push = { on: false, err: String(e.message || e) }; save(); alert('Não consegui ligar os avisos: ' + (e.message || e)); }
  render();
}
/* tudo que merece aviso nos próximos dias; o servidor manda no dia certo */
function agendaAvisos() {
  const out = [], today = dkey(), d = dinS(), plan = d.plan && !d.plan.exemplo;
  const add = (id, date, at, title, body) => out.push({ id, date, at: typeof at === 'number' ? pad(at) + ':00' : at, title, body });
  const rel = (dt, k) => Math.round((new Date(dt + 'T12:00') - new Date(k + 'T12:00')) / 864e5);
  for (let i = 0; i < 10; i++) {
    const k = dkey(addD(new Date(today + 'T12:00'), i)), mo = k.slice(0, 7);
    if (k === payDay(mo)) {
      const f = plan ? dinMonth(mo).fixos.filter(x => x.pri === 1 && !((d.paid[mo] || {})['f:' + x.nome])).map(x => `${x.nome} (${brl(x.valor)})`) : [];
      add('pay:' + mo, k, 8, 'Dia do pagamento', f.length ? 'Pague primeiro: ' + f.join(', ') + '.' : 'Separe o que vai para as metas e pague as contas principais.');
    }
    if (plan && !d.fat[mo]) { const df = rel(`${mo}-${pad(dinCardCfg().vence)}`, k); if (df === 1 || df === 0) add('fat:' + mo + ':' + df, k, 8, 'Fatura do cartão', df ? 'Vence amanhã.' : 'Vence hoje.'); }
    const bp = S.billPaid[mo] || {}; S.bills.forEach(b => { if (bp[b.id]) return; const df = rel(billDue(b, mo), k); if (df === 1 || df === 0) add('b:' + b.id + ':' + mo + ':' + df, k, 8, b.title, (df ? 'Vence amanhã' : 'Vence hoje') + ` (${brl(num(b.amount))}).`); });
    Object.values(pdays()).forEach(p => { const pc = (planCache(mo) || {}).despesas, row = pc && pc.find(x => pkey(x.desc) === pkey(p.t)); if (row && (row.pago || !row.valor)) return; const df = rel(billDue({ day: p.day }, mo), k); if (df === 1 || df === 0) add('pd:' + pkey(p.t) + ':' + mo + ':' + df, k, 8, p.t, df ? 'Vence amanhã.' : 'Vence hoje.'); });
  }
  (S.reminders || []).filter(r => !r.done && r.date >= today && r.date <= dkey(addD(new Date(today + 'T12:00'), 9))).forEach(r => add('rem:' + r.id, r.date, r.time || '09:00', r.title, r.note || 'Lembrete do Meu Dia.'));
  (roadLoad().items || []).filter(x => x.status !== 'Concluído' && !roadOff(x.id) && x.date >= today && x.date <= dkey(addD(new Date(today + 'T12:00'), 9))).forEach(x => add('road:' + x.id, x.date, '08:00', 'Roadmap: ' + x.title, [x.tipo,x.cat,x.crit].filter(Boolean).join(' · ') || 'Tarefa do Roadmap no Notion.'));
  // Old content reminders superseded by commercial plan; personal/financial reminders preserved.
  const seen = new Set(); return out.filter(x => !seen.has(x.id) && seen.add(x.id));
}
async function pushAgenda(quiet) {
  if (!(S.settings.push && S.settings.push.on) || !S.settings.sync.key) return;
  try { await pushCall('POST', { action: 'agenda', items: agendaAvisos().filter(x => !FOCO() || !/^(road|c):/.test(x.id)) }); S.settings.push.err = ''; } catch (e) { S.settings.push.err = String(e.message || e); if (!quiet) toast('Avisos: ' + S.settings.push.err); }
}
Object.assign(A, {
  pushon: () => { pushOn(); return false; },
  pushtest: async () => { try { await pushAgenda(true); const r = await pushCall('POST', { action: 'teste' }); toast(r.enviados ? 'Aviso de teste enviado.' : 'Nenhum aparelho recebeu. Desligue e ligue de novo.'); } catch (e) { toast('Teste: ' + (e.message || e)); } return false; },
  pushoff: async () => { try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) { await pushCall('POST', { action: 'off', endpoint: sub.endpoint }); await sub.unsubscribe(); } } catch (e) { } S.settings.push = { on: false, err: '' }; save(); toast('Avisos desligados.'); return true; }
});
setTimeout(() => pushAgenda(true), 6000);


/* ---------- rotina de conteúdo (atualizada em 27/10/2026): lembretes da semana e do ciclo de cada vídeo ---------- */
const CICLO = [{ ep: 'Ep.1: Plano de carreira em UX/UI', escrever: '2026-11-14', produzir: '2026-11-21', gravar: '2026-11-26', publicar: '2026-11-28' }];
function conteudoAvisos(today, add) {
  for (let i = 0; i < 10; i++) {
    const dt = addD(new Date(today + 'T12:00'), i), k = dkey(dt), dow = dt.getDay(), dm = dt.getDate();
    const ev = CICLO.map(c => ({ c, etapa: k === c.escrever ? 'Escrever' : k === c.produzir ? 'Produzir' : k === c.publicar ? 'Publicar' : '' })).find(x => x.etapa);
    if (dow === 6) {
      add('c:li:' + k, k, '08:30', 'LinkedIn', 'Criar e agendar os posts da semana.');
      add('c:et:' + k, k, '10:45', ev ? ev.etapa + ': ' + ev.c.ep : 'YouTube ou ANIMAE', ev ? (ev.etapa === 'Publicar' ? 'Só publique se estiver bom. Se não, fica para 05/12.' : 'Etapa de hoje do vídeo.') : 'Etapa de hoje: vídeo (semana de vídeo) ou ANIMAE (semana sem vídeo).');
      add('c:nt:' + k, k, '11:45', 'Notion', 'Atualize o status e feche o sábado.');
    }
    if (dow === 5) add('c:cand:' + k, k, '18:00', 'Candidaturas', 'As 5 candidaturas da semana foram enviadas? Se não, o bloco das 10:45 de sábado vira candidatura.');
    if (dm === 1) add('c:vidiq:' + k, k, '09:00', 'Pesquisa do mês', 'Fazer a pesquisa mensal no vidIQ.');
    CICLO.forEach(c => {
      const ant = dkey(addD(dt, 1));
      if (ant === c.gravar) add('c:g1:' + k, k, '20:00', 'Amanhã é dia de gravar', 'Roteiro, telas, lapela e casa livre. ' + c.ep);
      if (k === c.gravar) { add('c:g0:' + k, k, '06:45', 'Gravação em 15 min', c.ep); add('c:gb:' + k, k, '09:30', 'Depois de gravar', 'Faça o backup do vídeo e marque o status "Gravado".'); }
      if (k === c.publicar) add('c:com:' + k, k, '14:00', 'Se publicou hoje', 'Responda os comentários do vídeo.');
      if (k === dkey(addD(new Date(c.publicar + 'T12:00'), 7))) add('c:ret:' + k, k, '09:00', 'Resultado do vídeo', 'Veja taxa de clique e retenção no YouTube Studio.');
    });
  }
}

function healthRoutineInit(){
 if(S.flags.healthRoutine3)return;
 S.flags.healthRoutine3=1;
 (S.habits||[]).forEach(h=>{if(/^Treino/i.test(h.title))h.days=[1,3,5];});
 [1,2,3,4,5].forEach(d=>(S.schedule[d]||[]).forEach(b=>{
 if(b.s==='17:00'&&(/^(Treino|Fim do expediente)/i.test(b.t))){b.t=[1,3,5].includes(d)?'Treino corpo inteiro + esteira (50–55 min)':'Descanso ou caminhada leve (15–20 min)';b.type='flex';}
 }));
}

/* Health overview. Personal entries are stored only via existing local state. */
function healthHomeCard(k, expanded=false) {
 const h=(S.healthDaily||{})[k]||{}, dow=new Date(k+'T12:00:00').getDay();
 const ms=S.meals[k]||[], meals=new Set(ms.map(x=>x.meal));
 const weights=[...(S.weights||[])].filter(x=>num(x.kg)>0).sort((a,b)=>b.date.localeCompare(a.date));
 const current=weights[0], target=num(S.settings.calc.target);
 const weekStart=dkey(wkStart()), weekEnd=dkey(addD(wkStart(),6));
 const train=new Set([...(S.workouts||[]).filter(x=>x.date>=weekStart&&x.date<=weekEnd).map(x=>x.date),...((S.tr||{}).hist||[]).filter(x=>x.completed&&x.date>=weekStart&&x.date<=weekEnd).map(x=>x.date)]).size;
 const check=h.sleep||h.energy||h.hunger||h.anxiety;
 const link=(v,l)=>'<button class="btn sm ghost" data-a="healthgo" data-v="'+v+'">'+l+'</button>';
 let out='<div class="card"><div class="row sp"><h3 class="px">'+ic('heart')+'<span>Saúde · hoje</span></h3><span class="mut">'+(dow===1?'Dia de pesagem':'')+'</span></div>'+(train?'<div class="mut">'+train+' de 3 treinos nesta semana.</div>':'');
 out+='<div class="mut">'+([1,3,5].includes(dow)?'Corpo inteiro + esteira leve, conforme disposição':'Recuperação ou caminhada leve de 15–20 min')+' · Dormir às 21h30.</div><div class="row wrap">'+link('treino','Treino')+link('dieta','Alimentação e compras')+link('metas','Peso, cintura e fotos')+'</div>';
 out+='<button class="btn full ghost" data-a="healthcheck">'+(check?'Editar check-in de bem-estar':'Check-in de bem-estar')+'</button></div>';
 return out;
}
function healthActionsInit(){
 Object.assign(A,{
 healthgo:v=>{ui.tab='corpo';ui.corpo=v;if(v==='dieta')ui.md=dkey();window.scrollTo(0,0);},
 healthcheck:()=>{const k=dkey(), h=(S.healthDaily||{})[k]||{};const opts=[['','Não registrar'],['1','Muito baixa'],['2','Baixa'],['3','Moderada'],['4','Alta'],['5','Muito alta']];
 form('Bem-estar de hoje',[{k:'sleep',label:'Horas de sono',type:'number',value:h.sleep||''},...['energy','hunger','anxiety'].map((x,i)=>({k:x,label:['Energia','Fome','Ansiedade'][i],type:'select',options:opts,value:h[x]||''})),{k:'note',label:'Observação opcional',type:'textarea',value:h.note||''}],r=>{if(r.sleep!==''&&(!Number.isFinite(Number(r.sleep))||Number(r.sleep)<0||Number(r.sleep)>24))r.sleep='';(S.healthDaily||={})[k]=r;});return false;}
 });
}

function homeModeNav(){const week=ui.hv==='semana',simple=FOCO()&&!week,full=!FOCO()&&!week;return '<div class="chips seg" role="group" aria-label="Modo de visualização"><button class="chip '+(simple?'on':'')+'" data-a="focoon" aria-pressed="'+simple+'">Simples</button><button class="chip '+(full?'on':'')+'" data-a="focooff" aria-pressed="'+full+'">Completo</button><button class="chip '+(week?'on':'')+'" data-a="hv" data-v="semana" aria-pressed="'+week+'">Semana</button></div>';}
