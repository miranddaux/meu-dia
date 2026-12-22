/* Guardião Comercial 2027 — local progress, not a CRM or live integration.
   Existing user records and prior study/training history are never reset. */
const G27_NOTION = 'https://app.notion.com/p/42f34785429b81ac9041e54ecb2ca04c';
const G27_STEPS = {
  Framer: ['Pesquisa e escopo','Design / Figma','Construção no Framer','Refino e QA','Documentação e publicação'],
  Shopify: ['Pesquisa e requisitos','Design / Figma','Base e componentes Liquid','Páginas e compra funcional','QA e documentação','Submissão para revisão','Aprovação e publicação']
};
const G27_CATALOG = [
 ['fr-04','Digital Studio (grátis)','Framer'],['fr-01','Beauty Studio','Framer'],['fr-02','Auto Service','Framer'],['fr-05','Food Studio (grátis)','Framer'],['fr-03','Build Studio','Framer'],
 ['sh-01','Essence Commerce','Shopify'],['sh-02','Apparel Commerce','Shopify'],['sh-03','Tech Commerce','Shopify'],['sh-04','Food Commerce','Shopify']
];
const g27Vacation = k => (k >= '2026-12-18' && k <= '2027-01-03') || (k >= '2027-07-19' && k <= '2027-08-01');
const g27Progress = p => Math.round(100 * Math.min(p.done.length,G27_STEPS[p.platform].length)/G27_STEPS[p.platform].length);
const g27State = () => {
  if (!S.commercial2027 || !Array.isArray(S.commercial2027.projects)) {
    S.commercial2027 = {activeId:null, projects:G27_CATALOG.map(([id,name,platform])=>({id,name,platform,done:[],history:[]}))};
  }
  return S.commercial2027;
};
function g27Routine() {
  // Only migrate recognisable built-in blocks; retain custom blocks and historic logs.
  const f=S.flags||(S.flags={}); if(f.guardiao2027Routine) return;
  const schedule=S.schedule||{}, study=S.study||{};
  const overlap=(x,s,e)=>x && tm(x.s)<tm(e)&&tm(s)<tm(x.e);
  for (const day of [1,2,3,4,5]) {
    const a=schedule[day]; if(!Array.isArray(a)) continue;
    const free=a.find(x=>x.s==='13:00'&&x.e==='13:45'&&x.t==='Descanso livre');
    if(free&&!a.some(x=>x!==free&&overlap(x,'13:05','13:25'))){
      free.e='13:05'; a.push(b('13:05','13:25','Prospecção / follow-up comercial','flex',{g27:1}),b('13:25','13:45','Descanso livre','livre',{g27:1}));
    }
    if(day===2||day===5){
      for(const x of a) if(x.study===2&&x.s==='20:00'&&x.e==='21:00'){
        x.t=day===2?'Terça à noite: livre':'Sexta à noite: livre (Nayara)';x.type='livre';delete x.study;
      }
    }
    if(day===3){
      const content=a.find(x=>x.s==='15:00'&&x.e==='17:00'&&/^Conte[úu]do: gravar/.test(x.t));
      const work=a.find(x=>x.s==='14:00'&&x.e==='15:00'&&x.t==='Trabalho');
      if(content&&work&&!a.some(x=>x!==content&&x!==work&&overlap(x,'14:00','17:00'))){
        work.e='17:00';a.splice(a.indexOf(content),1);
      }
    }
    if(day===4){
      const en=a.find(x=>x.study===2&&x.s==='20:00'&&x.e==='21:00');
      // Keep dinner and personal blocks intact; no extra hour or forced overlap.
      if(en) en.t='ENEM: rodízio Natureza / Humanas';
    }
    if(day===5){
      const gym=a.find(x=>x.s==='17:00'&&/^Treino/i.test(x.t));
      const flex=a.find(x=>x.s==='18:40'&&x.e==='19:15'&&x.type==='livre');
      if(gym&&gym.e==='18:40'&&flex&&!a.some(x=>x!==gym&&x!==flex&&overlap(x,'17:00','19:15'))){
        gym.s='17:30';gym.e='19:10';flex.s='19:10';
        a.push(b('17:00','17:30','Disconnect / encerramento Disco','fixo',{g27:1}));
      }
    }
    a.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  const sat=schedule[6];
  if(Array.isArray(sat)){
    const py=sat.find(x=>x.s==='09:00'&&x.e==='10:00'&&/^Python Guanabara/.test(x.t));
    const pause=sat.find(x=>x.s==='10:00'&&x.e==='10:15'&&x.t==='Pausa');
    const pf=sat.find(x=>x.s==='10:15'&&/^Portfólio e candidaturas/.test(x.t));
    const rev=sat.find(x=>x.s==='11:30'&&x.e==='12:00'&&/^Revisão dos erros do ENEM/.test(x.t));
    const morn=sat.find(x=>x.s==='08:00'&&x.e==='09:00'&&/^Acordar/.test(x.t));
    const known=[py,pause,pf,rev,morn].filter(Boolean);
    if(py&&pause&&pf&&rev&&morn&&!sat.some(x=>!known.includes(x)&&overlap(x,'08:30','12:00'))){
      morn.e='08:30';py.s='08:30';py.e='09:45';pause.s='09:45';pause.e='10:00';pf.s='10:00';pf.e='12:00';pf.t='Oficina: hardware e eletrônica';sat.splice(sat.indexOf(rev),1);
    }
    const afternoon=sat.find(x=>x.s==='13:30'&&x.e==='23:59'&&/^Tarde e noite livres/.test(x.t));
    if(afternoon) afternoon.t='Tarde livre; freela OU template 14h–17h somente se combinado';
    sat.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  const defaultsOld = /^(Produto e UX: livro|Produto\/UX|UI Boost)/i;
  if(study[1]&&defaultsOld.test(study[1].theme||'')) study[1].theme='Produto/UX + candidaturas (30 min cada)';
  if(study[2]&&/^Português/i.test(study[2].night||'')) study[2].night='';
  if(study[3]&&/^Matemática/i.test(study[3].night||'')) study[3].night='Português / redação';
  if(study[6]&&/^Python.*portfólio/i.test(study[6].theme||'')) study[6].theme='Python (75 min) + Oficina (120 min)';
  for(const h of S.habits||[]){
    if(/^Treino \(o treino guiado/.test(h.title)) h.days=[1,3,5];
    if(h.title==='Python: aula + desafio (sábado)'&&h.at==='09:00') h.at='08:30';
    if(h.title==='Portfólio/candidaturas (sábado)'&&h.days.join()==='6') {h.title='Candidaturas (segunda)';h.days=[1];h.at='06:30';}
    if(h.title==='Atualizar status no Notion'&&h.days.join()==='6'){h.days=[5];h.at='06:50';}
    if(h.title==='ANIMAE (bloco flexível)'&&h.days.join()==='2,4') h.days=[];
  }
  if(!(S.habits||[]).some(h=>h.title==='Oficina (sábado)')) S.habits.push(hb('Oficina (sábado)','m',[6],1,0,6,'10:00'));
  f.guardiao2027Routine=1;
}
/* 08/12/2026 (v97): rotina nova. Só mexe em blocos padrão reconhecidos; blocos criados por mim e históricos ficam como estão. */
function g27Rotina0812() {
  const f=S.flags||(S.flags={}); if(f.rotina0812) return; f.rotina0812=1;
  const sc=S.schedule||{}, study=S.study||{};
  const at=(a,s,e,re)=>a.find(x=>x.s===s&&x.e===e&&(!re||re.test(x.t)));
  for (const day of [1,2,3,4,5]) {
    const a=sc[day]; if(!Array.isArray(a)) continue;
    /* almoço: prospecção antes do cochilo (12h30–12h50) */
    const lunch=at(a,'12:00','12:45',/^Almo/), nap=at(a,'12:45','13:00',/^Cochilo/), d1=at(a,'13:00','13:05',/^Descanso/), pr=at(a,'13:05','13:25',/^Prospec/), d2=at(a,'13:25','13:45',/^Descanso/);
    if(lunch&&nap&&d1&&pr&&d2){ lunch.e='12:30'; pr.s='12:30'; pr.e='12:50'; nap.s='12:50'; nap.e='13:05'; d1.s='13:05'; d1.e='13:45'; a.splice(a.indexOf(d2),1); }
    /* noite: estudo 19h15–20h, jantar antes, depois das 20h livre */
    if(day===1||day===3||day===4){
      const gap=at(a,'18:40','19:15'), din=at(a,'19:15','20:00',/^Banho e jantar/), st=a.find(x=>x.study===2&&x.s==='20:00'&&x.e==='21:00'), fr=at(a,'21:00','22:00');
      if(gap&&gap.type==='livre'&&din&&st){ din.s='18:40'; din.e='19:15'; a.splice(a.indexOf(gap),1); st.s='19:15'; st.e='20:00'; if(fr&&fr.type==='livre') fr.s='20:00'; else a.push(b('20:00','21:00','Tempo livre','livre',{g27:1})); }
    }
    /* sexta: treino de manhã, inglês 2 + revisão depois do café, tarde sem treino */
    if(day===5){
      const st=a.find(x=>x.study===1&&x.s==='06:00'&&x.e==='07:00'), cafe=at(a,'07:00','07:30',/^Leitura e caf/), flex=at(a,'07:30','08:00',/^Tempo flex/), hig=at(a,'08:00','09:00',/^Higiene/);
      if(st&&cafe&&flex&&hig){
        st.s='07:50'; st.e='08:50'; st.t='Inglês 2 + revisão da semana (mini prova + Anki)';
        cafe.s='07:30'; cafe.e='07:50'; cafe.t='Banho e café';
        hig.s='08:50'; hig.t='Me arrumar e preparar para trabalhar';
        a.splice(a.indexOf(flex),1);
        a.push(b('06:00','07:30','Treino (sexta de manhã)','flex',{g27:1}));
      }
      const gym=a.find(x=>/^Treino/i.test(x.t)&&tm(x.s)>=tm('16:30'));
      if(gym){ gym.t='Fim do expediente: livre'; gym.type='livre'; }
    }
    a.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  const set=(d,k,re,v)=>{ if(study[d]&&re.test(study[d][k]||'')) study[d][k]=v; };
  set(1,'theme',/^(Produto|UI Boost)/i,'Carreira: portfólio (40 min) + até 2 candidaturas (20 min)');
  set(4,'theme',/^(IA|IBM)/i,'IBM UX (40 min) + curso Claude (20 min); depois da IBM: IA (LLM, RAG, agentes)');
  set(5,'theme',/^Inglês 2/i,'Inglês 2 (leitura e escrita) + revisão: mini prova + Anki');
  for(const h of S.habits||[]){ if(h.title==='Cochilo com alarme'&&h.at==='12:45') h.at='12:50'; if(h.title==='Banho e jantar'&&h.at==='19:15') h.at='18:40'; }
}
/* 15/12/2026 (v98): concurso é o Plano A. Só troca textos e blocos padrão reconhecidos; nada seu é apagado. */
function g27Concurso1512() {
  const f=S.flags||(S.flags={}); if(f.concurso1512) return; f.concurso1512=1;
  const sc=S.schedule||{}, study=S.study||{};
  for(const day of [1,2,3,4,5]) for(const x of (Array.isArray(sc[day])?sc[day]:[])){
    if(/^Prospecção/.test(x.t)&&x.g27){ if(day===1) x.t='Prospecção: 1 por semana (opcional)'; else x.t='Descanso livre'; x.type='livre'; }
    if(/caminhada ou ANIMAE/.test(x.t)) x.t='Fim do expediente: livre ou caminhada';
    if(x.t==='Estudo da noite (ENEM, base)') x.t='Estudo da noite (concurso, base)';
    if(x.t==='Inglês 2 + revisão da semana (mini prova + Anki)') x.t='Inglês 2 + questões da semana (concurso e Anki)';
  }
  for(const x of (Array.isArray(sc[6])?sc[6]:[])){
    if(/^Python Guanabara/.test(x.t)) x.t='Python (desde 03/04, alterna com o PIM)';
    if(x.t==='Oficina: hardware e eletrônica') { x.t='Oficina (hobby, opcional)'; x.type='livre'; }
    if(/^Tarde livre; freela OU template/.test(x.t)) x.t='Tarde livre · 14h IBM até 06/02, depois 1 template até abril';
  }
  const set=(d,k,re,v)=>{ if(study[d]&&re.test(study[d][k]||'')) study[d][k]=v; };
  set(1,'theme',/^(Carreira: portf|Produto|UI Boost)/i,'UI Boost (até 06/02); depois concurso: informática e lógica');
  set(1,'night',/^Matem/i,'Matemática (concurso)');
  set(3,'night',/^Portugu/i,'Português e redação (concurso)');
  set(4,'theme',/^(IBM|IA)/i,'IBM (até 06/02); depois concurso: administração e direito');
  set(5,'theme',/^Inglês 2/i,'Inglês 2 + questões da semana (concurso e Anki)');
  set(6,'theme',/^Python/i,'Python (75 min); desde 03/04, um sábado é do PIM');
  for(const h of S.habits||[]){
    if(h.title==='Candidaturas (segunda)'&&h.days.join()==='1'&&h.at==='06:30'){ h.title='Até 2 boas candidaturas (semana)'; h.at='12:30'; h.when='t'; }
    if(h.title==='Oficina (sábado)'&&h.days.join()==='6') h.days=[];
  }
  S.tracks=S.tracks||[];
  const ia=S.tracks.find(t=>t.name==='IA e Agentes'); if(ia&&/Claude/.test(ia.now||'')) ia.now='Pausada. 1 curso do Claude, só se sobrar tempo depois da IBM';
  if(!S.tracks.some(t=>/^Concurso/.test(t.name))) S.tracks.unshift({id:uid(),group:'Formação principal',name:'Concurso público (Plano A)',link:'https://app.notion.com/p/3f634785429b81a09a1ff1585e2ff8c8',now:'COREN-SP: prova em 07/03/2027'});
}

/* v99 · Rotina COREN, 04/01-07/03/2027. Sem apagar dados e blocos pessoais. */
const COREN_INICIO='2027-01-04', COREN_PROVA='2027-03-07';
const COREN_MATERIAS={
  1:['Português geral','Matemática · apostila original e suplemento'],
  2:['Inglês com o Claude','Administração pública e ética'],
  3:['Legislação Cofen/Coren','Atendimento, LAI, LGPD e arquivo'],
  4:['Licitações, contratos e materiais','Matemática (30 min) + Português e erros (30 min)'],
  5:['Inglês com o Claude','Office/IA (45 min) + Informática (15 min)']
};
function operacaoCoren2027(){
  const f=S.flags||(S.flags={});
  if(f.operacaoCoren2027 || dkey()<COREN_INICIO)return;
  f.operacaoCoren2027=1;
  const sc=S.schedule||{},study=S.study||{};
  const overlap=(x,s,e)=>x&&tm(x.s)<tm(e)&&tm(s)<tm(x.e);
  const known=x=>/^(Oração e agradecimento|Arrumar a cama|Estudo \(1h\)|Leitura e café da manhã|Tempo flexível|Higiene, me arrumar|Inglês 2 \+|Banho e café|Me arrumar e preparar|Treino \(sexta de manhã\))/.test(x.t||'');
  for(const day of [1,2,3,4,5]){
    const a=sc[day];if(!Array.isArray(a))continue;
    const old=a.filter(x=>overlap(x,'05:30','09:00'));
    if(old.length&&old.every(known)){
      old.forEach(x=>a.splice(a.indexOf(x),1));
      const names=COREN_MATERIAS[day];
      a.push(b('05:30','06:00','Acordar e preparar o dia','flex',{coren27:1}),
        b('06:00','07:00',names[0],'flex',{study:1,corenSlot:1,coren27:1}),
        b('07:00','07:15','Pausa','livre',{coren27:1}),
        b('07:15','08:15',names[1],'flex',{corenSlot:1,coren27:1}),
        b('08:15','09:00','Café e preparação para o trabalho','flex',{coren27:1}));
    }
    for(const x of a){
      if(x.study===2&&/^(Estudo da noite|ENEM: rodízio)/.test(x.t||'')){
        delete x.study;x.t='Noite livre · descanso';x.type='livre';x.coren27=1;
      }
      if(day===5&&x.s==='17:00'&&x.e==='17:30'&&x.t==='Disconnect / encerramento Disco'){
        x.t='Treino';x.e='18:30';x.type='flex';x.coren27=1;
      }
      if(day===5&&x.s==='17:30'&&x.e==='19:10'&&x.t==='Fim do expediente: livre'){
        x.s='18:30';x.t='Tempo livre';x.coren27=1;
      }
      if([1,3,5].includes(day)&&x.s==='17:00'&&x.e==='18:40'&&/^Treino/.test(x.t||''))x.e='18:30';
      if([1,3,5].includes(day)&&x.s==='18:40'&&x.e==='19:15'&&x.type==='livre')x.s='18:30';
      if(x.s==='22:00'&&/^Dormir/.test(x.t||'')){
        const free=a.find(y=>y.e==='22:00'&&y.type==='livre');
        if(free&&free.s<='21:30'){free.e='21:30';x.s='21:30';}
      }
    }
    if(study[day]&&/^(UI Boost|Carreira:|Produto|Inglês|Front-end|IBM|IA e Agentes|Revisão)/i.test(study[day].theme||'')){
      study[day].theme=COREN_MATERIAS[day][0];
      study[day].track=[2,5].includes(day)?'Inglês':'Concurso público (Plano A)';
    }
    if(study[day]&&/^(Matemática|Português|Natureza|ENEM)/i.test(study[day].night||''))study[day].night='';
    a.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  const sat=sc[6];
  if(Array.isArray(sat)){
    const old=sat.filter(x=>overlap(x,'08:00','12:00'));
    if(old.length&&old.every(x=>/^(Acordar, oração e café|Python|Pausa|Portfólio|Oficina|Revisão dos erros do ENEM)/.test(x.t||''))){
      old.forEach(x=>sat.splice(sat.indexOf(x),1));
      for(const [s,e,t] of [['08:00','08:30','Acordar e tomar café'],['08:30','09:30','COREN: conhecimentos específicos'],['09:30','10:30','COREN: Matemática e Office, ou prova'],['10:30','11:30','COREN: discursiva (estudo de caso)'],['11:30','12:00','Corrigir erros e registrar evolução']]){
        sat.push(b(s,e,t,s==='08:00'?'livre':'flex',{corenSlot:s!=='08:00'?1:0,coren27:1}));
      }
    }
    const afternoon=sat.find(x=>x.s==='13:30'&&/^Tarde livre/.test(x.t||''));
    if(afternoon)afternoon.t='Tarde e noite livres';
    sat.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  for(const h of S.habits||[]){
    if(h.title==='Python: aula + desafio (sábado)'&&Array.isArray(h.days)&&h.days.join()==='6')h.days=[];
    if(h.title==='Treino (o treino guiado dá moedas)'&&Array.isArray(h.days)&&h.days.join()==='1,3,5')h.at='17:00';
    if(h.title==='Atualizar status no Notion'&&Array.isArray(h.days)&&h.at==='06:50')h.at='08:15';
  }
  const track=(S.tracks||[]).find(t=>t.name==='Concurso público (Plano A)');
  if(track)track.now='COREN · 04/01 a 07/03 · apostilas, simulados e discursiva no Notion';
}
function posProvaCoren2027(){
  if(dkey()<=COREN_PROVA||!S.flags||!S.flags.operacaoCoren2027||S.flags.posCoren2027)return;
  S.flags.posCoren2027=1;
  const next={1:['Matemática e lógica','Python'],
    2:['Inglês com o Claude','Português ou edital'],
    3:['Front-end','UI/UX · portfólio'],
    4:['Direito e edital','Python'],
    5:['Inglês com o Claude','Informática e TI']};
  for(const day of [1,2,3,4,5]){
    const slots=((S.schedule||{})[day]||[]).filter(x=>x.corenSlot&&x.coren27);
    if(slots.length===2){
      slots.sort((a,b)=>tm(a.s)-tm(b.s));
      slots[0].t=next[day][0];slots[1].t=next[day][1];
      if(S.study&&S.study[day]&&S.study[day].theme===COREN_MATERIAS[day][0])S.study[day].theme=next[day][0];
    }
  }
  const dia6=(S.schedule||{})[6]||[],sat=dia6.filter(x=>x.corenSlot&&x.coren27).sort((a,b)=>tm(a.s)-tm(b.s));
  if(sat.length===4){
    [['08:30','10:00','Questões de concurso'],['10:15','11:30','Projeto ou PIM'],['11:30','12:00','Plano da semana']].forEach(([s,e,t],i)=>{sat[i].s=s;sat[i].e=e;sat[i].t=t;});
    dia6.splice(dia6.indexOf(sat[3]),1);dia6.push(b('10:00','10:15','Pausa','livre',{coren27:1}));dia6.sort((x,y)=>tm(x.s)-tm(y.s));
  }
  const track=(S.tracks||[]).find(t=>t.name==='Concurso público (Plano A)');
  if(track)track.now='Próximo edital da escadinha: revisão de Português, Matemática e Informática';
}

function guard27Init(){g27State();g27Routine();g27Rotina0812();g27Concurso1512();operacaoCoren2027();posProvaCoren2027();if(typeof planoAjusteV6==='function')planoAjusteV6();if(typeof planoAjusteV7==='function')planoAjusteV7();}
function guard27Card(){
  const k=dkey(), c=g27State(), p=c.projects.find(x=>x.id===c.activeId);
  if(g27Vacation(k)||(k>='2026-12-18'&&k<=COREN_PROVA)||new Date().getDay()===0||S.hardDay[k]) return '';
  const catalog=c.projects.map(x=>{
    const status=x.done.length===G27_STEPS[x.platform].length?'Publicado (registrado)':x.id===c.activeId?'Em produção':x.done.length?'Pausado':'Backlog';
    return '<div class="item"><div class="t"><b>'+esc(x.name)+'</b><div class="mut">'+esc(x.platform)+' · '+esc(status)+' · '+g27Progress(x)+'%</div></div>'+(!c.activeId&&status!=='Publicado (registrado)'?'<button class="btn sm ghost" data-a="g27start" data-v="'+esc(x.id)+'">Iniciar</button>':'')+'</div>';
  }).join('');
  let out='<div class="card"><div class="row sp"><h3 class="px">'+ic('flag')+'<span>Template Studio</span></h3><span class="mut">Missão comercial</span></div>';
  if(p){
    const steps=G27_STEPS[p.platform],n=p.done.length,percent=g27Progress(p);
    out+='<div class="row sp"><b>'+esc(p.name)+' · '+esc(p.platform)+'</b><b>'+percent+'%</b></div><div class="bar" role="progressbar" aria-label="Etapas concluídas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"><i style="width:'+percent+'%"></i></div><div class="mut">Rank '+(n+1)+' · '+n+'/'+steps.length+' etapas verificadas</div>';
    out+=steps.map((s,i)=>'<div class="item"><span>'+ic(i<n?'check':'flag')+'</span><div class="t">'+esc(s)+(i<n?'<div class="mut">'+esc(p.done[i].evidence)+'</div>':'')+'</div><span class="mut">'+(i<n?'Feito':i===n?'Próxima':'Bloqueada')+'</span></div>').join('');
    if(n<steps.length) out+='<button class="btn full" data-a="g27done">'+ic('check')+'Concluir etapa com evidência</button>';
    if(n) out+='<button class="btn sm ghost" data-a="g27undo">Reabrir última etapa</button>';
    out+='<button class="btn sm ghost" data-a="g27pause">Pausar produto</button>';
  }else out+='<div class="mut">Nenhum produto em produção. Inicie um por vez após validar o nicho; freela pago tem precedência.</div>';
  out+='<details><summary>Catálogo · '+c.projects.length+' hipóteses</summary>'+catalog+'</details><div class="mut">Progresso manual salvo no aparelho e incluído no backup. Integração do Radar/Notion ainda pendente; nenhuma venda ou aprovação é presumida.</div><a href="'+G27_NOTION+'" target="_blank" rel="noopener">Abrir operação comercial no Notion</a></div>';
  return out;
}
function guard27ActionsInit(){
  Object.assign(A,{
    g27start:id=>{const c=g27State(),p=c.projects.find(x=>x.id===id);if(!c.activeId&&p&&g27Progress(p)<100)c.activeId=id;},
    g27pause:()=>{g27State().activeId=null;},
    g27done:()=>{const c=g27State(),p=c.projects.find(x=>x.id===c.activeId);if(!p)return false;
      const steps=G27_STEPS[p.platform],i=p.done.length;if(i>=steps.length)return false;
      form('Concluir: '+steps[i],[{k:'evidence',label:'Evidência / link / resultado do teste',type:'textarea',value:''}],r=>{
        const ev=String(r.evidence||'').trim();if(!ev){toast('Registre uma evidência antes de concluir.');return;}
        if(c.activeId!==p.id||p.done.length!==i)return;
        p.done.push({stage:i,date:dkey(),evidence:ev.slice(0,500)});
        if(p.done.length===steps.length){c.activeId=null;toast('Produto marcado como publicado. Confira o marketplace.');}
      });return false;},
    g27undo:()=>{const c=g27State(),p=c.projects.find(x=>x.id===c.activeId);if(p&&p.done.length){p.history=p.history||[];p.history.push({...p.done.pop(),reopened:dkey()});}}
  });
}
