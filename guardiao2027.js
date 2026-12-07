/* Guardião Comercial 2027 — local progress, not a CRM or live integration.
   Existing user records and prior study/training history are never reset. */
const G27_NOTION = 'https://app.notion.com/p/42f34785429b81ac9041e54ecb2ca04c';
const G27_STEPS = {
  Framer: ['Pesquisa e escopo','Design / Figma','Construção no Framer','Refino e QA','Documentação e publicação'],
  Shopify: ['Pesquisa e requisitos','Design / Figma','Base e componentes Liquid','Páginas e compra funcional','QA e documentação','Submissão para revisão','Aprovação e publicação']
};
const G27_CATALOG = [
 ['fr-01','Beauty Studio','Framer'],['fr-02','Auto Service','Framer'],['fr-03','Build Studio','Framer'],['fr-04','Digital Studio','Framer'],
 ['sh-01','Essence Commerce','Shopify'],['sh-02','Apparel Commerce','Shopify'],['sh-03','Tech Commerce','Shopify'],['sh-04','Food Commerce','Shopify']
];
const g27Vacation = k => k >= '2026-12-21' && k <= '2027-01-03';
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
function guard27Init(){g27State();g27Routine();}
function guard27Card(){
  const k=dkey(), c=g27State(), p=c.projects.find(x=>x.id===c.activeId);
  if(g27Vacation(k)||new Date().getDay()===0||S.hardDay[k]) return '';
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
