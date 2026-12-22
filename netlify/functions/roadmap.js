// GET: lê o Roadmap de Estudos no Notion (atrasados, hoje e próximos dias). POST: muda só o Status de uma tarefa.
// Usa as mesmas variáveis do sync: NOTION_TOKEN e APP_KEY. O id do Roadmap pode ser trocado por NOTION_ROADMAP_DB.
const N = 'https://api.notion.com/v1';
const ROADMAP = '031745177d054d95832de5ae4188279e';
const H = t => ({ Authorization: `Bearer ${t}`, 'Notion-Version': '2022-06-28', 'content-type': 'application/json' });
const plain = a => (a || []).map(x => x.plain_text).join('');
exports.handler = async event => {
  const { NOTION_TOKEN, APP_KEY, NOTION_ROADMAP_DB } = process.env;
  if (!NOTION_TOKEN || !APP_KEY) return { statusCode: 500, body: 'Faltam variáveis no Netlify' };
  if ((event.headers['x-app-key'] || '') !== APP_KEY) return { statusCode: 401, body: 'Chave inválida' };
  const DB = (NOTION_ROADMAP_DB || ROADMAP).replace(/-/g, '');
  if (event.httpMethod === 'POST') {
    // Muda só o Status de uma tarefa do Roadmap (Concluído, Em andamento, Não iniciado ou Cancelado). Nunca apaga nada.
    let d; try { d = JSON.parse(event.body); } catch (e) { return { statusCode: 400, body: 'JSON inválido' }; }
    if (!/^[0-9a-f-]{32,36}$/i.test(d.id || '') || !['Concluído', 'Em andamento', 'Não iniciado', 'Cancelado'].includes(d.status)) return { statusCode: 400, body: 'Pedido inválido' };
    try {
      const g = await fetch(`${N}/pages/${d.id}`, { headers: H(NOTION_TOKEN) }); const gj = await g.json();
      if (!g.ok) return { statusCode: 502, body: JSON.stringify(gj) };
      if (((gj.parent && gj.parent.database_id) || '').replace(/-/g, '') !== DB) return { statusCode: 403, body: 'Essa página não é do Roadmap' };
      const r = await fetch(`${N}/pages/${d.id}`, { method: 'PATCH', headers: H(NOTION_TOKEN), body: JSON.stringify({ properties: { Status: { select: { name: d.status } } } }) });
      if (!r.ok) return { statusCode: 502, body: await r.text() };
      return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: true }) };
    } catch (e) { return { statusCode: 500, body: String(e.message) }; }
  }
  const q = event.queryStringParameters || {};
  if (q.xp) {
    // XP total = soma da coluna XP dos tópicos Concluídos (a mesma regra da Ficha do Personagem), também por Categoria.
    try {
      let cursor, total = 0, n = 0; const cats = {};
      for (let i = 0; i < 20; i++) {
        const r = await fetch(`${N}/databases/${DB}/query`, { method: 'POST', headers: H(NOTION_TOKEN), body: JSON.stringify(Object.assign({ filter: { property: 'Status', select: { equals: 'Concluído' } }, page_size: 100 }, cursor ? { start_cursor: cursor } : {})) });
        const j = await r.json(); if (!r.ok) return { statusCode: 502, body: JSON.stringify(j) };
        for (const p of j.results || []) { const g = p.properties || {}; const x = g.XP && typeof g.XP.number === 'number' ? g.XP.number : 0; const c = g.Categoria && g.Categoria.select ? g.Categoria.select.name : 'Outros'; total += x; n++; cats[c] = (cats[c] || 0) + x; }
        if (!j.has_more) break; cursor = j.next_cursor;
      }
      return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: true, total, n, cats }) };
    } catch (e) { return { statusCode: 500, body: String(e.message) }; }
  }
  if (q.hist) {
    // Histórico só de leitura: tópicos Concluídos dos últimos 45 dias + log semanal de inglês (últimas 6 semanas).
    const EN = (process.env.NOTION_ENGLISH_DB || 'bea412d856504064860176f5e5176058').replace(/-/g, '');
    const hoje = /^\d{4}-\d{2}-\d{2}$/.test(q.date || '') ? q.date : new Date().toISOString().slice(0, 10);
    const from = new Date(hoje + 'T12:00:00Z'); from.setUTCDate(from.getUTCDate() - 45);
    const out = { ok: true, done: [], english: [], englishErr: '' };
    try {
      const r = await fetch(`${N}/databases/${DB}/query`, { method: 'POST', headers: H(NOTION_TOKEN), body: JSON.stringify({
        filter: { and: [{ property: 'Status', select: { equals: 'Concluído' } }, { property: 'Data', date: { on_or_after: from.toISOString().slice(0, 10) } }] },
        sorts: [{ property: 'Data', direction: 'descending' }], page_size: 100 }) });
      const j = await r.json(); if (!r.ok) return { statusCode: 502, body: JSON.stringify(j) };
      out.done = (j.results || []).map(p => { const g = p.properties || {}; return {
        id: p.id, url: p.url, title: plain(g['Tópico'] && g['Tópico'].title), date: g.Data && g.Data.date ? g.Data.date.start.slice(0, 10) : '',
        tipo: g.Tipo && g.Tipo.select ? g.Tipo.select.name : '', cat: g.Categoria && g.Categoria.select ? g.Categoria.select.name : '',
        xp: g.XP && typeof g.XP.number === 'number' ? g.XP.number : 0 }; }).filter(x => x.title);
    } catch (e) { return { statusCode: 500, body: String(e.message) }; }
    try {
      const r = await fetch(`${N}/databases/${EN}/query`, { method: 'POST', headers: H(NOTION_TOKEN), body: JSON.stringify({ sorts: [{ property: 'Início', direction: 'descending' }], page_size: 6 }) });
      const j = await r.json();
      if (!r.ok) out.englishErr = (j && j.code) || String(r.status);
      else out.english = (j.results || []).map(p => { const g = p.properties || {}; return {
        id: p.id, url: p.url, title: plain(g['Semana'] && g['Semana'].title), date: g['Início'] && g['Início'].date ? g['Início'].date.start.slice(0, 10) : '',
        min: g['Minutos totais'] && typeof g['Minutos totais'].number === 'number' ? g['Minutos totais'].number : 0,
        frentes: ((g.Frentes && g.Frentes.multi_select) || []).map(x => x.name), aula: !!(g['Aula 1:1'] && g['Aula 1:1'].checkbox),
        nivel: g['Nível atual'] && g['Nível atual'].select ? g['Nível atual'].select.name : '', sens: g['Sensação'] && g['Sensação'].select ? g['Sensação'].select.name : '' }; });
    } catch (e) { out.englishErr = String(e.message); }
    return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(out) };
  }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.date || '') ? q.date : new Date().toISOString().slice(0, 10);
  const lim = new Date(date + 'T12:00:00Z'); lim.setUTCDate(lim.getUTCDate() + 7);
  const until = lim.toISOString().slice(0, 10);
  try {
    const r = await fetch(`${N}/databases/${DB}/query`, {
      method: 'POST', headers: H(NOTION_TOKEN),
      body: JSON.stringify({
        filter: { and: [{ property: 'Status', select: { does_not_equal: 'Concluído' } }, { property: 'Status', select: { does_not_equal: 'Cancelado' } }, { property: 'Data', date: { on_or_before: until } }] },
        sorts: [{ property: 'Data', direction: 'descending' }], page_size: 60
      })
    });
    const j = await r.json(); if (!r.ok) return { statusCode: 502, body: JSON.stringify(j) };
    const items = (j.results || []).map(p => {
      const g = p.properties || {};
      return {
        id: p.id, url: p.url, title: plain(g['Tópico'] && g['Tópico'].title), date: g.Data && g.Data.date ? g.Data.date.start.slice(0, 10) : '',
        tipo: g.Tipo && g.Tipo.select ? g.Tipo.select.name : '', cat: g.Categoria && g.Categoria.select ? g.Categoria.select.name : '',
        status: g.Status && g.Status.select ? g.Status.select.name : '', xp: g.XP && typeof g.XP.number === 'number' ? g.XP.number : 0,
        crit: plain(g['Critério de conclusão'] && g['Critério de conclusão'].rich_text),
        nota: plain(g.Notas && g.Notas.rich_text).slice(0, 900)
      };
    }).filter(x => x.title && x.date);
    return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: true, today: date, items }) };
  } catch (e) { return { statusCode: 500, body: String(e.message) }; }
};
