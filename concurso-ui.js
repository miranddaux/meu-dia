'use strict';
/* Meu Dia v102 — plano de estudos por etapas. Interface local, sem sobrescrever dados.
   Fonte vigente: Painel geral do Notion, 22/12/2026. Páginas e questões vêm das Notas do Roadmap. Registros locais entram no backup do Meu Dia. */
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
    s('ing','06h–07h','Inglês com o Claude','Inglês · aula / revisão','Aula com o Claude, no chat. Sem horário a combinar.'),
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
    s('ing','06h–07h','Inglês com o Claude','Inglês · aula / revisão','Aula com o Claude, no chat. Sem horário a combinar.'),
    s('office','07h15–08h','Office e IA','05 · Word, Excel, PowerPoint e IA',module+' · revisão e questões'),
    s('info','08h–08h15','Informática e segurança','04 · Informática geral',module+' · revisão e questões')
  ];
  if(k==='2027-03-06')return [
    s('rev','08h30–09h','20 questões de revisão','11 · Simulados COREN','Apenas revisar o que já sabe.'),
    s('err','09h–09h30','Rever erros e fórmulas','Caderno de erros','Sem matéria nova.'),
    s('bag','09h30–10h','Conferir documentos e deslocamento','Cartão de prova e documentos','Encerrar até as 10h.')
  ];
  const provas={
    '2027-01-09':['Simulado 1 · aquecimento','PDF 11, Q001–040, pp. 3–16. Sem consulta.'],
    '2027-01-30':['Prova real Quadrix · CRBio-1','40 itens. Link no Complemento. Sem consulta.'],
    '2027-02-20':['Prova real Quadrix · CRO-SP','Básicos, itens 1–40. Link no Complemento.'],
    '2027-02-27':['Prova real Quadrix · Coren-AC','Legislação, itens 41–70. Link no Complemento.']
  };
  if(k==='2027-02-27')return [
    s('sim','08h30–09h30',provas[k][0],provas[k][1],''),
    s('review','09h30–10h30','Corrigir + Lista B de Matemática','PDF 02, pp. 39–42',''),
    s('disc','10h30–12h','Discursiva · caso 6 e correção','PDF 11, 20 a 30 linhas','')
  ];
  if(provas[k])return [
    s('sim','08h30–09h50',provas[k][0],provas[k][1],''),
    s('disc','09h50–10h50','Discursiva · estudo de caso','PDF 11, 20 a 30 linhas',''),
    s('review','10h50–12h','Correção e caderno de erros','Acertos, erros, brancos e 3 pontos fracos','')
  ];
  return [
    s('esp','08h30–09h30','Conhecimentos específicos','06–09 · Apostilas específicas',module+' · temas mais cobrados'),
    s('quest','09h30–10h30','30 min Matemática + 30 min Office','Caderno de erros e computador',''),
    s('disc','10h30–11h30','Discursiva · caso prático','11 · Caderno de Simulados','Treinar 20 a 30 linhas.'),
    s('review','11h30–12h','Revisar erros da semana','Registro de evolução','Escolha três erros para revisar.')
  ];
}
/* v102: rotina depois da prova (Painel geral, 22/12). Serve à Home e à aba Estudos. */
function conPosSlots(k){
  if(k<=CON_PROVA)return [];
  const s=(id,when,title)=>({id:'pos-'+id,when,title,material:'',info:''});
  return ({
    1:[s('a','06h–07h','Matemática e lógica'),s('b','07h15–08h15','Python')],
    2:[s('a','06h–07h','Inglês com o Claude'),s('b','07h15–08h15','Português ou edital')],
    3:[s('a','06h–07h','Front-end'),s('b','07h15–08h15','UI/UX · portfólio')],
    4:[s('a','06h–07h','Direito e edital'),s('b','07h15–08h15','Python')],
    5:[s('a','06h–07h','Inglês com o Claude'),s('b','07h15–08h15','Informática e TI')],
    6:[s('a','08h30–10h','Questões de concurso'),s('b','10h15–11h30','Projeto ou PIM'),s('c','11h30–12h','Plano da semana')]
  })[conDate(k).getDay()]||[];
}
const conDaySlots=k=>k>CON_PROVA?conPosSlots(k):conSlots(k);
/* a sessão do dia no Roadmap do Notion: título, nota (páginas e questões) e id */
function conRoad(k){return ((roadLoad().items)||[]).find(x=>x.date===k&&/^(COREN · \d|PÓS-PROVA · \d)/.test(x.title||''))||null;}
/* "06h: PDF 08… 07h15: PDF 03…" vira {'06h':'PDF 08…','07h15':'PDF 03…'} */
function conNota(k){
  const r=conRoad(k),o={};if(!r||!r.nota)return o;
  const t=r.nota.replace(/\s*\[[^\]]*\]\s*$/,''),rx=/(?:^|\s)(\d{2}h\d{0,2})(?:\s\([^)]*\))?:\s/g,m=[...t.matchAll(rx)];
  m.forEach((x,i)=>{o[x[1]]=t.slice(x.index+x[0].length,i+1<m.length?m[i+1].index:t.length).trim();});
  return o;
}
const conDetalhe=(k,slot)=>{const t=conNota(k)[slot.when.split('–')[0]]||slot.material||'';if(t.replace(/\.$/,'')===slot.title)return '';return t.charAt(0).toUpperCase()+t.slice(1);};
/* Tarefa concluída no Notion (pelo Claude ou pelo celular) marca os blocos de hoje sozinha, uma vez. */
function conFromNotion(){
  const k=dkey(),r=conRoad(k);if(!r||r.status!=='Concluído')return;
  const st=conStore();st.doNotion=st.doNotion||{};if(st.doNotion[k]||conDayDone(k))return;
  conDaySlots(k).forEach(x=>{st.done[k+'|'+x.id]=true;});st.doNotion[k]=true;save();
}
function conDoneSet(k,id){
  if(k>dkey()||k<CON_INICIO||k===CON_PROVA||!conDaySlots(k).some(x=>x.id===id))return false;
  const st=conStore(),key=k+'|'+id,antes=conDayDone(k);
  if(st.done[key])delete st.done[key];else st.done[key]=true;
  const agora=conDayDone(k);S.studyLog=S.studyLog||{};
  if(agora&&!antes){if(!(S.studyLog[k]||{}).done){S.studyLog[k]=Object.assign({},S.studyLog[k],{done:true});st.mapped[k]=true;}}
  else if(antes&&!agora&&st.mapped[k]){S.studyLog[k]=Object.assign({},S.studyLog[k],{done:false});delete st.mapped[k];}
  save();
  /* dia completo = tarefa concluída no Notion (e o XP). Desmarcou = volta para aberta. */
  const r=conRoad(k);
  if(r&&agora!==antes&&S.settings.sync&&S.settings.sync.key){
    const envia=n=>{if(ui.roadBusy&&n>0){setTimeout(()=>envia(n-1),1500);return;}const feito=conDayDone(k),at=conRoad(k);if(at&&(at.status==='Concluído')!==feito)roadSet(at.id,feito?'Concluído':'Não iniciado');};
    setTimeout(()=>envia(5),0);
  }
  return true;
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
  const slots=conDaySlots(k),st=conStore();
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
/* v102: Home. Um card só: o que fazer hoje, na ordem do dia, com um toque por item. */
const DIA_MARCOS=[['2027-01-04','inscrição do COREN e decisão da CETESB'],['2027-01-11','último dia de inscrição: COREN e CETESB'],['2027-01-12','último dia para pagar o COREN'],['2027-02-04','fecha a Receita Federal'],['2027-02-08','decidir o TRT-MT'],['2027-02-12','fecha o TRT-MT'],['2027-03-02','local da prova do COREN'],['2027-03-07','prova do COREN'],['2027-04-17','prova de Python'],['2027-06-12','entrega do PIM'],['2027-06-30','decidir faculdade, ENEM e moradia']];
function diaMarco(k){
  const m=DIA_MARCOS.find(x=>x[0]>=k);if(!m)return '';
  const n=Math.round((conDate(m[0])-conDate(k))/864e5);
  return conFmt(m[0])+' · '+m[1]+(n===0?' (hoje)':n===1?' (amanhã)':' (em '+n+' dias)');
}
const DIA_HORA={trab:'09h–17h',trn:'17h'};
function diaCard(k,items){
  const n=conDate(k).getDay(),fer=feriado(k),ferias=g27Vacation(k),slots=ferias?[]:conDaySlots(k),st=conStore();
  const item=(on,a,v,hora,t,sub)=>({on,a,v,hora:hora||'',t,sub:sub||''});
  const l=slots.map(s=>item(!!st.done[k+'|'+s.id],'conDone',k+'|'+s.id,s.when.split('–')[0],s.title,conDetalhe(k,s)));
  
  items.forEach(x=>{
    if(x.id==='est'&&(slots.length||ferias||n===0||k===CON_PROVA))return;
    if(x.id==='trab'&&(ferias||fer||n===0||n===6))return;
    if(x.id==='trn'&&![1,3,5].includes(n))return;
    l.push(item(focoDone(x,k),'focot',x.id,DIA_HORA[x.id]||'',x.t,''));
  });
  const attr=x=>'data-a="'+x.a+'" data-v="'+esc(x.v)+'" aria-pressed="'+x.on+'"';
  const row=x=>'<button type="button" class="dia-row '+(x.on?'on':'')+'" '+attr(x)+'><span class="fck">'+(x.on?ic('check'):'')+'</span><span class="dia-tx"><b>'+esc(x.t)+'</b></span><span class="dia-h">'+esc(x.hora)+'</span></button>';
  const falta=l.filter(x=>!x.on),feitos=l.filter(x=>x.on),agora=falta[0];
  const aviso=k===CON_PROVA?'Prova do COREN à tarde. Documento com foto, caneta preta ou azul e cartão com o local.':ferias?'Férias. Sem estudo e sem cobrança.':fer?fer+': o estudo de hoje é opcional.':n===0?'Domingo livre.':'';
  let out='<div class="card dia"><h2 class="sr">Hoje</h2>'+(aviso?'<p class="dia-av">'+esc(aviso)+'</p>':'');
  if(agora)out+='<div class="dia-agora"><span class="dia-h">'+esc(agora.hora||'Hoje')+'</span><b>'+esc(agora.t)+'</b>'+(agora.sub?'<p>'+esc(agora.sub)+'</p>':'')+'<button type="button" class="btn full" '+attr(agora)+'>'+ic('check')+'Feito</button></div>';
  else if(l.length)out+='<p class="dia-fim">Tudo feito por hoje. Pode descansar.</p>';
  if(falta.length>1)out+='<div class="dia-depois">'+falta.slice(1).map(row).join('')+'</div>';
  if(k>=CON_INICIO&&k<CON_PROVA){const d=Math.round((conDate(CON_PROVA)-conDate(k))/864e5);out+='<p class="dia-info">'+(d===1?'A prova é amanhã':d+' dias para a prova')+'</p>';}
  if(feitos.length)out+='<details class="dia-feitos" data-w="feitos" '+(ui.open.feitos?'open':'')+'><summary>'+ic('check')+'<span>'+feitos.length+(feitos.length>1?' feitos':' feito')+'</span></summary>'+feitos.map(row).join('')+'</details>';
  const m=DIA_MARCOS.find(x=>x[0]>=k);
  if(m&&(conDate(m[0])-conDate(k))/864e5<=7)out+='<button type="button" class="dia-mc" data-a="conOpen">'+ic('flag')+'<span>'+esc(diaMarco(k))+'</span></button>';
  return out+'</div>';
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
  return '<div class="con-slot '+(done?'is-done':'')+'"><div class="con-when">'+esc(slot.when)+'</div><div class="con-slot-body"><b>'+esc(slot.title)+'</b>'+(conDetalhe(k,slot)?'<div class="mut">'+esc(conDetalhe(k,slot))+'</div>':'')+(slot.info&&!conRoad(k)?'<div class="con-info">'+esc(slot.info)+'</div>':'')+'</div><button type="button" class="con-mark '+(done?'is-done':'')+'" data-a="conDone" data-v="'+k+'|'+slot.id+'" aria-label="'+esc((done?'Desmarcar':'Marcar como feito')+': '+slot.title)+'" aria-pressed="'+done+'" '+(future?'disabled title="Disponível no dia do estudo"':'')+'>'+(done?'✓':'○')+'</button></div>';
}
function conWeekContent(w){
  const k=conSelectedDay(w),slots=conSlots(k),today=dkey(),n=conDate(k).getDay(),done=conDayDone(k);
  let body='<div class="con-section-title"><div><h2>'+CON_WEEKDAYS[n]+' · '+conFmt(k)+(k===today?' · hoje':'')+'</h2></div>'+(slots.length?'<span class="con-tag">'+slots.filter(x=>conStore().done[k+'|'+x.id]).length+'/'+slots.length+' blocos</span>':'')+'</div>';
  if(k===CON_PROVA){
    body+='<div class="con-message"><b>Prova oficial do COREN-SP</b><span>Não estude conteúdo novo. Confira o local, o horário, os documentos e o cartão individual.</span></div>';
  }else if(n===0){
    body+='<div class="con-message"><b>Domingo livre</b><span>Descanso e tempo com a Nayara. Não há tarefas obrigatórias.</span></div>';
  }else{
    body+='<div class="con-slots">'+slots.map((x,i)=>conSlotCard(k,x,i)).join('')+'</div>';
  }
  return body;
}
function conGrades(){
  const st=conStats(),r=conStore().results.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const perf=st.results?('<div class="con-stat"><b>'+st.correct+'</b><span>acertos</span></div><div class="con-stat"><b>'+st.net+'</b><span>pontos líquidos</span></div>'):'<div class="con-stat"><b>—</b><span>acertos</span></div><div class="con-stat"><b>—</b><span>pontos líquidos</span></div>';
  const gate=st.advanced>=2?'Matemática: 16/20 em duas listas. Meta batida.':st.bases>=2?'Matemática: 14/20 batido. Agora, 16/20 em duas listas.':'Meta de Matemática: 14/20 na Lista A (15/02) e na Lista B (22/02).';
  const rows=r.map(x=>'<div class="con-result"><div><b>'+esc(x.area)+'</b><span>'+conFmt(x.date)+' · '+x.correct+'/'+x.total+' acertos · '+(x.correct-x.wrong)+' líquidos</span></div><button class="btn ghost sm" data-a="conDelete" data-v="'+esc(x.id)+'" aria-label="Excluir resultado de '+esc(x.area)+'">Remover</button></div>').join('');
  return '<section class="con-panel"><div class="con-section-title"><h2>Resultados</h2></div><div class="con-metrics">'+perf+'</div><p class="con-hint">'+esc(gate)+'</p>'+rows+
    '<button class="btn full" data-a="conScore" '+(dkey()<CON_INICIO?'disabled title="Disponível a partir de 04/01"':'')+'>Registrar resultado</button><div class="con-info">Fica neste aparelho. '+conLink(CON_LINK_NOTAS,'Registrar também no Notion')+'</div></section>';
}
const CON_LINK_COMP='https://app.notion.com/p/43e34785429b8144bc7dc69d1a8172e5';
function conMais(){
  return '<details class="con-panel con-mais"><summary>Materiais e tarefas do Notion</summary><div class="con-links">'+conLink(CON_LINK_COMP,'Complemento: leis, Lista Zero e provas reais')+conLink(CON_LINK_BIB,'Biblioteca de apostilas')+conLink(CON_LINK_PLANO,'Plano do COREN')+conLink(CON_LINK_ROAD,'Roadmap de Estudos')+'</div>'+roadCard()+'</details>';
}
function conAfter(){
  const t=dkey(),sel=ui.corenDay&&ui.corenDay>CON_PROVA?ui.corenDay:t,seg=conPlus(t,-((conDate(t).getDay()+6)%7));
  let dias='<div class="con-days" aria-label="Dias da semana">';
  for(let i=0;i<7;i++){const k=conPlus(seg,i),on=k===sel;dias+='<button type="button" data-a="conDay" data-v="'+k+'" class="con-day '+(on?'is-on':'')+'" aria-pressed="'+on+'"><span>'+CON_WEEKDAYS[conDate(k).getDay()]+'</span><b>'+k.slice(8,10)+'</b>'+(conDayDone(k)?'<span class="con-day-mark">✓</span>':'')+'</button>';}
  dias+='</div>';
  const sl=conPosSlots(sel);
  return '<div class="con-shell"><section class="con-hero calmo"><h2>Concurso, código e design</h2><p>Só de manhã, um bloco de cada vez.</p></section><section class="con-panel">'+dias+(sl.length?'<div class="con-slots">'+sl.map((x,i)=>conSlotCard(sel,x,i)).join('')+'</div>':'<p class="con-hint">Domingo livre.</p>')+'</section>'+(conStore().results.length?conGrades():'<details class="card con-res" data-w="conres" '+(ui.open.conres?'open':'')+'><summary>Registrar resultado</summary>'+conGrades()+'</details>')+conMais()+'</div>';
}
function vConcurso(){
  if(S.settings.sync&&S.settings.sync.key)setTimeout(()=>roadFetch(false),0);
  const phase=conPhase();
  if(phase==='after')return conAfter();
  const st=conStats(),w=conSelectedWeek(),day=conSelectedDay(w),diff=Math.max(0,Math.round((conDate(CON_PROVA)-conDate(dkey()))/864e5));
  return '<div class="con-shell"><section class="con-hero calmo"><h2>'+(diff?'Um dia de cada vez':'A prova é hoje')+'</h2><p>COREN-SP · prova em 07/03'+(diff&&phase!=='pre'?' · faltam '+diff+(diff===1?' dia':' dias'):'')+(phase==='pre'?' · começa em 04/01':st.finished?' · '+st.finished+(st.finished===1?' dia feito':' dias feitos'):'')+'</p></section><section class="con-panel">'+conTimeline(w)+conDayChoices(w,day)+conWeekContent(w)+'</section>'+(conStore().results.length?conGrades():'<details class="card con-res" data-w="conres" '+(ui.open.conres?'open':'')+'><summary>Registrar resultado</summary>'+conGrades()+'</details>')+conMais()+'</div>';
}
function concursoInit(){
  conStore();
  Object.assign(A,{
    conOpen:()=>{ui.tab='estudos';window.scrollTo(0,0);},
    conWeek:v=>{const n=Number(v);if(Number.isInteger(n)&&n>=0&&n<=8){ui.corenWeek=n;ui.corenDay=null;}},
    conDay:k=>{if(/^\d{4}-\d{2}-\d{2}$/.test(String(k))&&k>=CON_INICIO)ui.corenDay=k;},
    conDone:v=>{
      const [k,id]=String(v).split('|');
      return k&&id&&conDoneSet(k,id)?undefined:false;
    },
    conScore:()=>{
      if(dkey()<CON_INICIO)return false;
      const k=conPhase()==='after'?dkey():conSelectedDay(conSelectedWeek()),r=conStore().results;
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
          v.date<CON_INICIO||v.date>dkey()){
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
