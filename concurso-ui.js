'use strict';
/* Meu Dia v100 — plano de estudos por etapas. Interface local, sem sobrescrever dados.
   Fonte vigente: Notion 20/12/2026. Registros locais entram no backup do Meu Dia. */
const CON_INICIO='2027-01-04',CON_PROVA='2027-03-07';
const CON_LINK_PLANO='https://app.notion.com/p/43c34785429b814e8b26c34fb5cf9da0';
const CON_LINK_BIB='https://app.notion.com/p/43d34785429b8115813ee760dafe36e7';
const CON_LINK_NOTAS='https://app.notion.com/p/43d34785429b8185afcfca84e2111f01';
const CON_LINK_ROAD='https://app.notion.com/p/031745177d054d95832de5ae4188279e';
const CON_WEEKDAYS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
function conStore(){
  if(!S.coren || typeof S.coren!=='object')S.coren={};
  if(!S.coren.done || typeof S.coren.done!=='object')S.coren.done={};
  if(!Array.isArray(S.coren.results))S.coren.results=[];
  if(!S.coren.mapped || typeof S.coren.mapped!=='object')S.coren.mapped={};
  return S.coren;
}
function conDate(k){return new Date(k+'T12:00:00');}
function conKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function conPlus(k,days){const d=conDate(k);d.setDate(d.getDate()+days);return conKey(d);}
function conWeek(k){return Math.max(0,Math.min(8,Math.floor((conDate(k)-conDate(CON_INICIO))/604800000)));}
function conRange(w){return {start:conPlus(CON_INICIO,w*7),end:conPlus(CON_INICIO,w*7+6)};}
function conFmt(k){return k.slice(8,10)+'/'+k.slice(5,7);}
function conModule(w){return 'Módulo '+(w+1)+' · teoria pp. '+(4+w*2)+'–'+(5+w*2);}
function conPhase(){const k=dkey();return k<CON_INICIO?'pre':k<=CON_PROVA?'active':'after';}
function conSlots(k){
  if(k<CON_INICIO||k>CON_PROVA)return [];
  const d=conDate(k).getDay(),w=conWeek(k),module=conModule(w);
  const s=(id,when,title,material,info)=>({id,when,title,material,info});
  if(d===0)return [];
  if(d===1)return [
    s('pt','06h–07h','Português geral','01 · Língua Portuguesa',module+' · teoria e questões'),
    s('mat','07h15–08h15','Matemática · fundamentos','02 · Matemática ORIGINAL, 44 páginas','Siga o sumário original. Use o complemento 03 quando dominar a base.')
  ];
  if(d===2)return [
    s('ing','06h–07h','Inglês com Cláudio','Inglês · aula / revisão','Horário sujeito ao combinado com Cláudio.'),
    s('adm','07h15–08h15','Administração pública e ética','06 · Administração e ética',module)
  ];
  if(d===3)return [
    s('lei','06h–07h','Legislação Cofen/Coren','09 · Legislação específica',module+' · matéria exclusiva do COREN'),
    s('atend','07h15–08h15','Atendimento, LAI, LGPD e arquivos','07 · Atendimento e arquivologia',module)
  ];
  if(d===4)return [
    s('lic','06h–07h','Licitações, contratos e materiais','08 · Licitações e contratos',module),
    s('mat30','07h15–07h45','Reforço de Matemática','02 · Matemática ORIGINAL','30 minutos: refaça questões erradas e registre dúvidas.'),
    s('pt30','07h45–08h15','Português · questões e erros','01 · Língua Portuguesa','30 minutos: corrigir questões e revisar erros.')
  ];
  if(d===5)return [
    s('ing','06h–07h','Inglês com Cláudio','Inglês · aula / revisão','Horário sujeito ao combinado com Cláudio.'),
    s('office','07h15–07h45','Office e IA','05 · Word, Excel, PowerPoint e IA',module+' · revisão e questões'),
    s('info','07h45–08h15','Informática e segurança','04 · Informática geral',module+' · revisão e questões')
  ];
  if(k==='2027-03-06')return [
    s('rev','08h30–09h','20 questões de revisão','11 · Simulados COREN','Apenas revisar o que já sabe.'),
    s('err','09h–09h30','Rever erros e fórmulas','Caderno de erros','Sem matéria nova.'),
    s('bag','09h30–10h','Conferir documentos e deslocamento','Cartão de prova e documentos','Encerrar até as 10h.')
  ];
  const simulated={'2027-01-09':1,'2027-01-30':2,'2027-02-20':3};
  if(simulated[k])return [
    s('sim','08h30–09h50','Simulado '+simulated[k]+' · 40 itens','11 · Caderno de Simulados','Sem consulta; reserve o tempo de prova.'),
    s('disc','09h50–10h50','Discursiva · estudo de caso','11 · Simulados e discursivas','20 a 30 linhas, foco nos conhecimentos específicos.'),
    s('review','10h50–12h','Correção e caderno de erros','Gabarito + controle de evolução','Registre acertos, erros, brancos e 3 dificuldades.')
  ];
  return [
    s('esp','08h30–09h30','Conhecimentos específicos','06–09 · Apostilas específicas',module+' · temas mais cobrados'),
    s('quest','09h30–10h30','Questões e raciocínio','Apostilas + caderno de questões','Resolver sem consulta e corrigir.'),
    s('disc','10h30–11h30','Discursiva · caso prático','11 · Caderno de Simulados','Treinar 20 a 30 linhas.'),
    s('review','11h30–12h','Revisar erros da semana','Registro de evolução','Escolha três erros para revisar.')
  ];
}
function conSelectedWeek(){
  const d=conWeek(dkey());
  return typeof ui.corenWeek==='number'?Math.max(0,Math.min(8,ui.corenWeek)):d;
}
function conSelectedDay(w){
  const bounds=conRange(w),k=ui.corenDay||'';
  if(k>=bounds.start&&k<=bounds.end)return k;
  const today=dkey();
  return today>=bounds.start&&today<=bounds.end?today:bounds.start;
}
function conDayDone(k){
  const slots=conSlots(k),st=conStore();
  return slots.length>0&&slots.every(x=>!!st.done[k+'|'+x.id]);
}
function conStats(){
  const st=conStore(),dates=[];
  for(let w=0;w<9;w++)for(let d=0;d<6;d++)dates.push(conPlus(CON_INICIO,w*7+d));
  const finished=dates.filter(k=>conDayDone(k)).length;
  const r=st.results,ac=r.reduce((n,x)=>n+x.correct,0),er=r.reduce((n,x)=>n+x.wrong,0),bl=r.reduce((n,x)=>n+x.blank,0);
  const bases=[...new Set(r.filter(x=>x.area==='Matemática'&&x.total===20&&x.correct>=14).map(x=>x.date))];
  const advanced=[...new Set(r.filter(x=>x.area==='Matemática'&&x.total===20&&x.correct>=16).map(x=>x.date))];
  return {finished,total:54,results:r.length,correct:ac,wrong:er,blank:bl,net:ac-er,bases:bases.length,advanced:advanced.length};
}
function conLink(url,title){return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>';}
function concursoHomeCard(){
  const phase=conPhase(),today=dkey(),st=conStats(),slots=conSlots(today);
  if(phase==='after')return '<div class="con-home card"><div class="con-home-head"><b>Próxima fase · concursos e tecnologia</b><span class="con-tag">Pós-prova</span></div><div class="mut">Base geral, próximo edital e projetos retomados gradualmente.</div><button class="btn ghost sm" data-a="conOpen">Abrir meu roadmap</button></div>';
  const title=phase==='pre'?'Preparação COREN · início 04/01':'Operação COREN · estudos de hoje';
  const sub=phase==='pre'?'A rotina de 2027 já está organizada. Até lá, separe as apostilas e preserve as férias.':
    slots.length?slots.slice(0,2).map(x=>x.when+' · '+x.title).join('  /  '):
    today===CON_PROVA?'Hoje: prova oficial. Consulte seu cartão.':'Hoje não há estudo obrigatório. Aproveite o descanso.';
  return '<div class="con-home card"><div class="con-home-head"><b>'+esc(title)+'</b><span class="con-tag">v101</span></div><p>'+esc(sub)+'</p><div class="con-home-foot"><span>'+st.finished+'/54 dias concluídos</span><button class="btn sm" data-a="conOpen">Ver plano e materiais</button></div></div>';
}
function conTimeline(w){
  const b=conRange(w);
  return '<div class="con-weeknav"><button class="btn ghost sm" data-a="conWeek" data-v="'+(w-1)+'" '+(w===0?'disabled':'')+' aria-label="Semana anterior">‹</button><div><b>Semana '+(w+1)+' de 9</b><span>'+conFmt(b.start)+'–'+conFmt(b.end)+' · '+conModule(w)+'</span></div><button class="btn ghost sm" data-a="conWeek" data-v="'+(w+1)+'" '+(w===8?'disabled':'')+' aria-label="Próxima semana">›</button></div>';
}
function conDayChoices(w,selected){
  let out='<div class="con-days" aria-label="Dias da semana">';
  for(let i=0;i<7;i++){
    const k=conPlus(CON_INICIO,w*7+i),n=conDate(k).getDay(),done=conDayDone(k),chosen=k===selected;
    out+='<button type="button" data-a="conDay" data-v="'+k+'" class="con-day '+(chosen?'is-on':'')+'" aria-pressed="'+chosen+'"><span>'+CON_WEEKDAYS[n]+'</span><b>'+k.slice(8,10)+'</b>'+(done?'<span class="con-day-mark">✓</span>':'')+'</button>';
  }
  return out+'</div>';
}
function conSlotCard(k,slot,i){
  const st=conStore(),done=!!st.done[k+'|'+slot.id],future=k>dkey();
  return '<div class="con-slot '+(done?'is-done':'')+'"><div class="con-when">'+esc(slot.when)+'</div><div class="con-slot-body"><b>'+esc(slot.title)+'</b><div class="mut">'+esc(slot.material)+'</div><div class="con-info">'+esc(slot.info)+'</div></div><button type="button" class="con-mark '+(done?'is-done':'')+'" data-a="conDone" data-v="'+k+'|'+slot.id+'" aria-label="'+esc((done?'Desmarcar':'Marcar como feito')+': '+slot.title)+'" aria-pressed="'+done+'" '+(future?'disabled title="Disponível no dia do estudo"':'')+'>'+(done?'✓':'○')+'</button></div>';
}
function conWeekContent(w){
  const k=conSelectedDay(w),slots=conSlots(k),today=dkey(),n=conDate(k).getDay(),done=conDayDone(k);
  let body='<div class="con-section-title"><div><span class="con-eyebrow">Programação</span><h2>'+CON_WEEKDAYS[n]+' · '+conFmt(k)+(k===today?' · hoje':'')+'</h2></div>'+(slots.length?'<span class="con-tag">'+slots.filter(x=>conStore().done[k+'|'+x.id]).length+'/'+slots.length+' blocos</span>':'')+'</div>';
  if(k===CON_PROVA){
    body+='<div class="con-message"><b>Prova oficial do COREN-SP</b><span>Não estude conteúdo novo. Confira o local, o horário, os documentos e o cartão individual.</span></div>';
  }else if(n===0){
    body+='<div class="con-message"><b>Domingo livre</b><span>Descanso e tempo com a Nayara. Não há tarefas obrigatórias.</span></div>';
  }else{
    if(k>today)body+='<p class="con-hint">Planejamento futuro. O registro de conclusão será liberado na data.</p>';
    body+='<div class="con-slots">'+slots.map((x,i)=>conSlotCard(k,x,i)).join('')+'</div>';
    body+='<p class="con-hint">Método sugerido: 25 min de teoria + 5 min de pausa + 25 min de questões + 5 min anotando erros. Adapte para blocos de 30 min.</p>';
  }
  return body;
}
function conGrades(){
  const st=conStats(),r=conStore().results.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const perf=st.results?('<div class="con-stat"><b>'+st.correct+'</b><span>acertos</span></div><div class="con-stat"><b>'+st.net+'</b><span>pontos líquidos</span></div>'):'<div class="con-stat"><b>—</b><span>acertos</span></div><div class="con-stat"><b>—</b><span>pontos líquidos</span></div>';
  const gate=st.bases>=2?'Base de Matemática: meta 14/20 atingida em duas listas.':'Matemática: meta inicial de 14/20 em duas listas diferentes.';
  const goal=st.advanced>=2?'Meta seguinte de 16/20 atingida em duas listas.':'Depois da base: buscar 16/20 em duas listas diferentes.';
  const rows=r.map(x=>'<div class="con-result"><div><b>'+esc(x.area)+'</b><span>'+conFmt(x.date)+' · '+x.correct+'/'+x.total+' acertos · '+(x.correct-x.wrong)+' líquidos</span></div><button class="btn ghost sm" data-a="conDelete" data-v="'+esc(x.id)+'" aria-label="Excluir resultado de '+esc(x.area)+'">Remover</button></div>').join('');
  return '<section class="con-panel"><div class="con-section-title"><div><span class="con-eyebrow">Evolução real</span><h2>Questões e simulados</h2></div></div><div class="con-metrics">'+perf+'</div><p class="con-hint">'+esc(gate)+' '+esc(goal)+'</p>'+ (r.length?rows:'<p class="con-empty">Nenhum resultado lançado. As notas começam em branco, sem valores estimados.</p>')+
    '<button class="btn full" data-a="conScore" '+(dkey()<CON_INICIO?'disabled title="Disponível a partir de 04/01"':'')+'>Registrar resultado</button><div class="con-info">Os registros ficam neste aparelho e no backup do Meu Dia; a base do Notion precisa ser preenchida separadamente. '+conLink(CON_LINK_NOTAS,'Abrir controle de desempenho')+'</div></section>';
}
function conAfter(){
 const step=[
  ['08/03–14/03','Avaliar o COREN, identificar erros e definir o próximo edital.'],
  ['15/03–21/03','Reaproveitar Português, Matemática e Informática gerais.'],
  ['22/03–28/03','Retomar Python e Front-end com prática pequena, sem sobrecarga.'],
  ['29/03–04/04','Planejar Study Guild / PIM e próximos concursos com base nos editais.']
 ];
 return '<div class="con-shell"><section class="con-hero"><span class="con-eyebrow">Meu Dia · Plano de evolução</span><h2>Escadinha de concursos</h2><p>Depois do COREN: a base geral continua. Escolha o próximo concurso antes de adicionar matérias específicas.</p></section><section class="con-panel"><h2>'+(dkey()>'2027-04-04'?'Transição inicial · histórico':'Primeiras quatro semanas')+'</h2><div class="con-list">'+step.map(x=>'<div class="con-step"><b>'+x[0]+'</b><p>'+x[1]+'</p></div>').join('')+'</div><div class="con-message"><b>Prioridade de longo prazo</b><span>Nível médio / bancos e conselhos → técnico ou analista de TI, conforme diploma → controle, auditoria ou perícia com os requisitos do edital.</span></div>'+conLink(CON_LINK_BIB,'Base geral, apostilas e competências')+'</section><section class="con-panel"><h2>Histórico preservado do COREN</h2><p class="con-hint">Dias de estudo completos: '+conStats().finished+'/54. Resultados registrados podem ser consultados e corrigidos abaixo.</p></section>'+conGrades()+'<section class="con-panel"><h2>Minhas tarefas reais</h2>'+roadCard()+'</section></div>';
}
function vConcurso(){
  const phase=conPhase();
  if(phase==='after')return conAfter();
  const st=conStats(),w=conSelectedWeek(),day=conSelectedDay(w),diff=Math.ceil((conDate(CON_PROVA)-conDate(dkey()))/86400000);
  const intro=phase==='pre'?'Seu planejamento de janeiro já pode ser consultado. Início dos estudos: 04/01. As férias seguem livres.':'Acompanhe as manhãs e sábados até 07/03. Registre o que realmente concluiu.';
  const state=phase==='pre'?'Planejamento pronto':'Em preparação';
  let out='<div class="con-shell"><section class="con-hero"><div class="con-hero-top"><span class="con-eyebrow">Plano A · COREN-SP · Cargo 200</span><span class="con-pill">'+state+'</span></div><h2>Minha preparação para o concurso</h2><p>'+intro+'</p><div class="con-hero-meta"><span><b>07/03/2027</b> · Prova</span><span><b>9 semanas</b> · Ciclo</span><span><b>'+Math.max(0,diff)+'</b> dias até a prova</span></div></section>';
  out+='<section class="con-panel"><div class="con-section-title"><div><span class="con-eyebrow">Meu progresso</span><h2>Constância, sem inventar notas</h2></div><b>'+st.finished+'/54 dias</b></div><div class="con-progress" role="progressbar" aria-label="Dias de estudos completos" aria-valuemin="0" aria-valuemax="54" aria-valuenow="'+st.finished+'"><span style="width:'+(st.finished/54*100)+'%"></span></div><p class="con-hint">Dois blocos por manhã, sábado até 12h, noites livres. Português e Matemática são reforçados; específicos têm prioridade na prova.</p></section>';
  out+='<section class="con-panel">'+conTimeline(w)+conDayChoices(w,day)+conWeekContent(w)+'</section>';
  out+=conGrades();
  out+='<section class="con-panel"><div class="con-section-title"><div><span class="con-eyebrow">Materiais e estratégia</span><h2>O que consultar</h2></div></div><div class="con-links">'+
    conLink(CON_LINK_PLANO,'Cronograma de manhãs e sábados')+
    conLink(CON_LINK_BIB,'Biblioteca e guia das apostilas')+
    conLink(CON_LINK_ROAD,'Roadmap de Estudos e tarefas')+'</div>'+
    '<details class="con-more"><summary>Como usar os cadernos e medir meu avanço</summary><p>As apostilas de 45 páginas têm módulos nas páginas 4–21 (duas por semana). Questões nas páginas 24–37 e gabarito nas páginas 38–45. A Matemática original tem 44 páginas e sumário próprio.</p><p>Sábados de simulado: 09/01, 30/01 e 20/02 (40 itens + discursiva). Dia 06/03, revisão breve. Anote acertos, erros, brancos, nota líquida e três pontos fracos. Específicos 50 itens, complementares 30 e básicos 40: a prova completa não equivale ao simulado de 40.</p><p>Os PDFs não estão hospedados neste app; a biblioteca do Notion organiza os nomes. Use seus arquivos baixados ou impressos.</p></details></section>';
  out+='<section class="con-panel"><h2>Minhas tarefas do Notion</h2><p class="con-hint">O plano acima já aparece mesmo sem sincronização. Para atualizar tarefas com data pelo Notion, configure a chave em Mais → Ajustes → Notion.</p>'+roadCard()+'</section></div>';
  return out;
}
function concursoInit(){
  conStore();
  Object.assign(A,{
    conOpen:()=>{ui.tab='estudos';window.scrollTo(0,0);},
    conWeek:v=>{const n=Number(v);if(Number.isInteger(n)&&n>=0&&n<=8){ui.corenWeek=n;ui.corenDay=null;}},
    conDay:k=>{if(/^\d{4}-\d{2}-\d{2}$/.test(String(k))&&k>=CON_INICIO&&k<=CON_PROVA)ui.corenDay=k;},
    conDone:v=>{
      const [k,id]=String(v).split('|');
      if(!k||!id||k>dkey()||k<CON_INICIO||k>=CON_PROVA)return false;
      if(!conSlots(k).some(x=>x.id===id))return false;
      const st=conStore(),key=k+'|'+id;
      if(st.done[key])delete st.done[key];else st.done[key]=true;
      S.studyLog=S.studyLog||{};
      if(conDayDone(k)){
        if(!(S.studyLog[k]||{}).done){S.studyLog[k]=Object.assign({},S.studyLog[k],{done:true});st.mapped[k]=true;}
      }else if(st.mapped[k]){
        S.studyLog[k]=Object.assign({},S.studyLog[k],{done:false});delete st.mapped[k];
      }
      save();
    },
    conScore:()=>{
      if(dkey()<CON_INICIO)return false;
      const k=conSelectedDay(conSelectedWeek()),r=conStore().results;
      form('Registrar resultado real',[
        {k:'date',label:'Dia do estudo',type:'date',value:k>dkey()?dkey():k},
        {k:'area',label:'Matéria',type:'select',value:'Matemática',options:['Matemática','Português','Específicos','Office/IA','Informática','Simulado COREN','Outro']},
        {k:'total',label:'Total de itens (20 ou 40, por exemplo)',type:'number',value:20},
        {k:'correct',label:'Acertos',type:'number',value:''},
        {k:'wrong',label:'Erros',type:'number',value:''},
        {k:'blank',label:'Brancos',type:'number',value:''},
        {k:'note',label:'Dificuldades para revisar (opcional)',type:'textarea',value:''}
      ],v=>{
        const total=Number(v.total),correct=Number(v.correct),wrong=Number(v.wrong),blank=Number(v.blank);
        if(!v.correct.trim()||!v.wrong.trim()||!v.blank.trim()||!Number.isInteger(total)||total<1||total>120||
          ![correct,wrong,blank].every(n=>Number.isInteger(n)&&n>=0)||correct+wrong+blank!==total||
          v.date<CON_INICIO||v.date>CON_PROVA||v.date>dkey()){
          alert('Confira a data e as quantidades: acertos + erros + brancos devem somar o total de itens.');return;
        }
        r.push({id:uid(),date:v.date,area:v.area,total,correct,wrong,blank,note:String(v.note||'').slice(0,500)});
      });
      return false;
    },
    conDelete:id=>{
      const st=conStore();if(!st.results.some(x=>x.id===id))return false;
      if(confirm('Remover este resultado do histórico?')){st.results=st.results.filter(x=>x.id!==id);save();}
    }
  });
}
