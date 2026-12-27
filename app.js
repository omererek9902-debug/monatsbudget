'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const ico=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${ICONS[name]}</svg>`;
const btn=(a,label,c='',extra='')=>`<button type="button" data-do="${a}" class="${c}" ${extra}>${label}</button>`;
const iconBtn=(a,icon,title,c='',extra='')=>btn(a,ico(icon),'icon '+c,`title="${esc(title)}" aria-label="${esc(title)}" ${extra}`);
const opted=(a,b)=>a===b?' selected':'';
const checked=b=>b?' checked':'';
const active=b=>b?' active':'';
const titleOf=(i)=>i.group?'Ausgabe':'Einnahme';
const moneyFmt=new Intl.NumberFormat('de-CH',{minimumFractionDigits:2,maximumFractionDigits:2});
const roundFmt=new Intl.NumberFormat('de-CH',{maximumFractionDigits:0});
const money=(n,digits=true)=>hide?'••••':(digits?moneyFmt:roundFmt).format(n/100).replace('-','−');
const amount=n=>`${money(n)} <small>CHF</small>`;
const signed=n=>(!hide&&n>0?'+':'')+money(n);
const inputMoney=n=>(n/100).toFixed(2);
const period=()=>mo(year,month);
const dateText=d=>d.split('-').reverse().join('.');
const now=new Date();
const today=mo(now.getFullYear(),now.getMonth())+'-'+String(now.getDate()).padStart(2,'0');
const storeKey='saldo-v1-'+location.pathname.replace(/index\.html$/,'');
const dialog=$('#modal');
let data,stored=null,broken=false,unavailable=false;
try{
  stored=localStorage.getItem(storeKey);
  if(stored!==null){
    const parsed=JSON.parse(stored);
    if(valid(parsed))data=parsed;
    else broken=true;
  }
}catch(e){if(stored!==null)broken=true;else unavailable=true;}
data??=window.initialBudget||example();
let year=data.start,month=0,page='home',mode='plan',chart='balance',hide=false,filter='',search='',cat='',books,byId,toastTimer,editorHandler;
const views={home:['LayoutDashboard','Übersicht'],entries:['ArrowLeftRight','Buchungen'],plan:['Wallet','Budget'],year:['ChartColumn','Jahresblick']};
try{
  const saved=JSON.parse(localStorage.getItem(storeKey+'-view'));
  if(saved&&saved.year>=data.start&&saved.year<=2199&&Number.isInteger(saved.year)&&saved.month>=0&&saved.month<=11&&Number.isInteger(saved.month)){
    year=saved.year;month=saved.month;hide=!!saved.hide;mode=saved.mode==='actual'?'actual':'plan';
  }
}catch{}
function toast(message){
  clearTimeout(toastTimer);
  $('#toast').textContent=message;$('#toast').classList.add('on');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),3400);
}
function problem(message){
  if(dialog.open)$('#error').textContent=message;
  else modal('Hinweis',`<p>${esc(message)}</p>${btn('close','Schliessen','primary')}`);
}
function commit(next,msg,after=()=>{},replacing=false){
  if(!valid(next))return problem('Daten ungültig. Prüfe die Beträge, Bezeichnungen und Daten.');
  if(broken&&!replacing)return problem('Der bisherige Speicher ist beschädigt. Sichere ihn zuerst über „Daten“ und lade eine gültige Sicherung.');
  try{
    if(localStorage.getItem(storeKey)!==stored)return problem('In einem anderen Tab wurden Änderungen gespeichert. Bitte diese Seite neu laden.');
    const raw=JSON.stringify(next);
    localStorage.setItem(storeKey,raw);
    stored=raw;
  }catch{
    if(!unavailable)return problem('Speichern fehlgeschlagen. Bitte freien Browserspeicher prüfen und eine Sicherung exportieren.');
    msg='Nur für diese Sitzung geändert. Bitte jetzt eine Sicherung exportieren.';
  }
  data=next;broken=false;dialog.close();after();render();toast(msg);
}
function navigate(dest,tag=''){
  page=dest;cat=tag;search=filter='';render();window.scrollTo(0,0);
}
function changePeriod(y,m){
  if(y<data.start||y>2199)return;
  year=y;month=m;cat='';dialog.close();render();
}
function move(dir){
  if(page==='year')return changePeriod(year+dir,month);
  const dt=new Date(year,month+dir,1);
  changePeriod(dt.getFullYear(),dt.getMonth());
}
function header(){
  $('#top').innerHTML=`<div class="brand">${btn('go:home','<img src="logo.svg" alt="" width="35" height="35">Saldo','wordmark')}${data.demo?btn('data','Demo','demo','title="Beispieldaten · Eigene Daten einrichten"'):''}</div>
    <nav>${Object.entries(views).map(([id,[icon,label]])=>btn('go:'+id,ico(icon,17)+label,active(page===id),page===id?'aria-current="page"':'')).join('')}</nav>
    <div class="tools">${iconBtn('hide',hide?'EyeOff':'Eye',hide?'Beträge anzeigen':'Beträge ausblenden')}
      ${btn('data',ico('Database',16)+'Daten'+ico('ChevronDown',14),'outline')}${data.demo?btn('import',ico('Upload',16)+'<span>Importieren</span>','outline import','aria-label="Budget importieren"'):''}</div>`;
}
function toolbar(){
  const yearly=page==='year';
  const pick=btn('pick',(yearly?'Jahr ':MONTHS[month]+' ')+year+ico('ChevronDown',19),'period','aria-label="Zeitraum wählen"');
  const arrows=`<div class="arrows">${iconBtn('prev','ChevronLeft',yearly?'Vorjahr':'Vorheriger Monat','',year===data.start&&(yearly||month===0)?'disabled':'')}${iconBtn('next','ChevronRight',yearly?'Folgejahr':'Nächster Monat','',year===2199&&(yearly||month===11)?'disabled':'')}</div>`;
  const toggle=`<div class="seg" role="group" aria-label="Ansicht">${btn('mode:plan','Geplant',active(mode==='plan'),'aria-pressed="'+(mode==='plan')+'"')}${btn('mode:actual','Gebucht',active(mode==='actual'),'aria-pressed="'+(mode==='actual')+'"')}</div>`;
  return `<div class="toolbar"><div class="switcher"><h1>${pick}</h1>${arrows}</div><div class="actions">${page==='home'||yearly?toggle:''}${page==='plan'?btn('position',ico('Plus')+'Position','primary'):btn('add',ico('Plus')+'Buchung','primary')}</div></div>`;
}
function cards(){
  const book=books[mode][month],plan=books.plan[month],real=books.actual[month];
  const ac=mode==='actual';
  function metric(income){
    const field=income?'income':'expense',v=book[field],budget=plan[field],spent=real[field];
    const pct=budget?Math.round(100*spent/budget):null;
    const over=!income&&spent>budget;
    return `<button data-do="detail:${field}" class="panel metric ${income?'in':'out'}">
      <span class="cap"><i>${ico(income?'ArrowDownLeft':'ArrowUpRight',19)}</i>${income?'Einnahmen':'Ausgaben'}${ico('ChevronRight',17)}</span>
      <strong>${amount(v)}</strong>
      <span class="bar"><b style="width:${Math.min(100,pct??(spent?100:0))}%"></b></span>
      <span class="sub"><span>${ac?'Geplant':'Gebucht'} &nbsp; ${money(ac?budget:spent)} CHF</span><b class="${over?'negative':''}">${hide?'':pct===null?(over?'Ungeplant':'–'):pct+' %'}</b></span>
    </button>`;
  }
  return `<div class="cards"><button class="hero panel" data-do="balance">
      <span class="cap">${ico('Wallet',20)} Kontostand Ende ${MONTHS[month]} ${ico('Info',15)}</span>
      <strong>${amount(book.end)}</strong>
      <span class="delta">${ico(book.net<0?'TrendingDown':'TrendingUp',16)} ${signed(book.net)} CHF</span><span class="delta-label">Monatssaldo</span></button>
      ${metric(true)}${metric(false)}</div>`;
}
function plot(){
  const rows=books[mode],flow=chart==='flow',comp=chart==='compare';
  const sets=flow?[rows.map(x=>x.income),rows.map(x=>x.expense)]:comp?[books.plan.map(x=>x.end),books.reference.map(x=>x.end)]:[rows.map(x=>x.end)];
  const all=sets.flat(),min=Math.min(0,...all),max=Math.max(0,...all);
  const labels=flow?['Einnahmen','Ausgaben']:comp?['Geplant','Stand jetzt']:['Kontostand'];
  const rough=Math.max(1,(max-min||40000)/4),unit=10**Math.floor(Math.log10(rough)),step=Math.ceil(rough/unit)*unit;
  const low=Math.floor(min/step)*step,high=Math.ceil((max|| (min?0:step*4))/step)*step;
  const x=i=>25+i*50,y=v=>Math.min(190,Math.max(0,190-(v-low)/(high-low)*190));
  let grid='',paths='',ticks='',buttons='';
  for(let tick=low;tick<=high+step*.01;tick+=step){
    const yy=y(tick);
    grid+=`<path d="M0 ${yy} H600" stroke="#dfe6e3" stroke-dasharray="${tick===0?'0':'4 4'}" vector-effect="non-scaling-stroke"/>`;
    ticks+=`<span style="top:${yy/1.9}%">${money(tick,step<100)}</span>`;
  }
  const colors=['#098268','#ea9067'];
  sets.forEach((values,k)=>{
    if(flow){
      paths+=values.map((v,i)=>`<rect x="${x(i)-16+17*k}" y="${y(v)}" width="14" height="${y(0)-y(v)}" rx="3" fill="${colors[k]}"/>`).join('');
    }else{
      const line=values.map((v,i)=>`${i?'L':'M'}${x(i)} ${y(v)}`).join(' ');
      if(!k)paths+=`<path d="${line} V190 H25 Z" fill="url(#tint)"/>`;
      paths+=`<path d="${line}" fill="none" stroke="${colors[k]}" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" ${k?'stroke-dasharray="6 5"':''}/>`;
    }
  });
  for(let i=0;i<12;i++){
    const desc=labels.map((l,k)=>l+' '+money(sets[k][i])+' CHF').join(' · ');
    const dots=flow?'':sets.map((s,k)=>`<i class="dot" style="--c:${colors[k]};top:${y(s[i])/1.9}%"></i>`).join('');
    buttons+=`<button data-do="month:${i}" aria-label="${MONTHS[i]}, ${desc}" class="point${active(i===month)}" style="--left:${i*100/11}%">${dots}<span>${SHORT[i]}</span><b><em>${MONTHS[i]}</em>${labels.map((l,k)=>`<strong>${labels.length>1?l+' ':''}${money(sets[k][i])} CHF</strong>`).join('')}</b></button>`;
  }
  if(!all.some(v=>v))return empty('ChartColumn','Noch keine Werte',mode==='actual'?'Erfasse die erste Buchung.':'Lege eine Budgetposition an.',mode==='actual'?'add':'position',mode==='actual'?'Buchung':'Position');
  return `<div class="plot ${sets.length>1?'withkey':''}"><div class="ticks">${ticks}</div><div class="graph"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 600 190" preserveAspectRatio="none">
    <defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="#4ab392" stop-opacity=".29"/><stop offset="1" stop-color="#84cdb4" stop-opacity=".03"/></linearGradient></defs>
    ${grid}${paths}</svg><div class="points">${buttons}</div></div></div>
    ${sets.length>1?`<div class="key">${labels.map((l,i)=>`<span><i style="background:${colors[i]}"></i>${l}</span>`).join('')}</div>`:''}`;
}
function hasRef(){return year===data.start&&data.items.some(t=>t.reference);}
function trend(){
  if(chart==='compare'&&!hasRef())chart='balance';
  return `<section class="panel trend"><div class="section-title"><h2>Jahresverlauf <span>${year}</span></h2><label class="select">${ico('ChevronDown',14)}<select aria-label="Diagramm" id="chart"><option value="balance">Kontostand</option><option value="flow"${opted(chart,'flow')}>Einnahmen &amp; Ausgaben</option>${hasRef()?'<option value="compare"'+opted(chart,'compare')+'>Planvergleich</option>':''}</select></label></div>${plot()}</section>`;
}
function pie(){
  const m=books[mode][month],parts=breakdown(data,m);
  let offset=0;
  const pie=parts.map(([label,n],i)=>{
    const size=n/m.expense*100,gap=parts.length===1?0:Math.min(.68,size*.22);
    const s=`<circle cx="60" cy="60" r="51" pathLength="100" fill="none" stroke="${COLORS[i]}" stroke-width="16" stroke-dasharray="${size-gap} ${100-size+gap}" stroke-dashoffset="${-offset}" />`;offset+=size;return s;
  }).join('');
  const key=parts.map(([label,n],i)=>btn('slice:'+i,`<i style="background:${COLORS[i]}"></i><span>${label}</span><b>${money(n,n%100!==0)}</b>`,'legend','title="'+label+' anzeigen"')).join('');
  return `<section class="panel pie"><div class="section-title"><h2>Ausgaben nach Kategorie</h2><span class="muted">CHF</span></div>
    ${m.expense?`<div class="distribution"><button data-do="detail:expense" class="ring" aria-label="Alle Ausgaben"><svg viewBox="0 0 120 120">${pie}</svg><span>Total<b>${money(m.expense,m.expense%100!==0)}</b></span></button><div class="legends">${key}</div></div>`:empty('ChartPie','Keine Ausgaben','Hier siehst du die Verteilung deiner Ausgaben.',mode==='actual'?'add':'position',mode==='actual'?'Buchung':'Position')}</section>`;
}
function empty(icon,h,p,a='',label=''){
  return `<div class="empty">${ico(icon,26)}<h3>${h}</h3><p>${p}</p>${a?btn(a,ico('Plus',16)+label,'outline'):''}</div>`;
}
function tagIcon(t){
  const color=t.group===0?'mint':({Wohnen:'sky',Lebensmittel:'mint',Freizeit:'orange',Gesundheit:'rose',Abgaben:'violet',Shopping:'rose',Raten:'orange',Mobilität:'sky'})[t.tag]||'slate';
  return `<i class="tag ${color}">${ico(TAGS[t.tag])}</i>`;
}
function matches(t,note=''){
  return (!filter||(filter==='income'?t.group===0:filter==='expense'?t.group>0:t.group===+filter))&&(!cat||cat.split('|').includes(t.tag))&&[note,t.name,t.tag].join(' ').toLowerCase().includes(search.trim().toLowerCase());
}
function filters(plan){
  const gr=plan?GROUPS.map((g,i)=>[String(i),g]):[['income','Einnahmen'],['expense','Ausgaben']];
  const cats=[...new Set(data.items.map(t=>t.tag))].sort();
  return `<div class="filters"><label class="search">${ico('Search',17)}<input aria-label="Suchen" placeholder="Suchen …" type="search" id="search" value="${esc(search)}"></label>
  <select aria-label="Art" id="filter"><option value="">Alle Arten</option>${gr.map(([k,l])=>`<option value="${k}"${opted(filter,k)}>${l}</option>`).join('')}</select>
  <select id="cat" aria-label="Kategorie"><option value="">Alle Kategorien</option>${cat.includes('|')?'<option selected value="'+esc(cat)+'">Weitere</option>':''}${cats.map(l=>`<option${opted(l,cat)}>${l}</option>`).join('')}</select></div>`;
}
function entryRows(short=false){
  const list=data.entries.filter(e=>e.date.startsWith(period())&&(short||matches(byId.get(e.item),e.note))).reverse().sort((a,b)=>b.date.localeCompare(a.date));
  if(!list.length)return empty('BookOpen','Keine Buchungen',filter||cat||search?'Prüfe die Filter oder wähle einen anderen Monat.':'Erfasse eine Buchung oder übernimm einen Betrag aus deinem Budget.','add','Buchung');
  return `<div class="erow tablehead"><span>Buchung</span><span>Kategorie</span><span>Datum</span><span>Betrag in CHF</span><span></span></div>`+list.slice(0,short?5:undefined).map(e=>{
    const t=byId.get(e.item);
    return btn('edit:'+e.id,`<span class="label">${tagIcon(t)}<span>${esc(e.note||t.name)}<small>${dateText(e.date)} · ${esc(t.tag)}</small></span></span><span>${esc(t.tag)}</span><span>${dateText(e.date)}</span><b class="${t.group?'':'positive'}">${hide?'':t.group?'−':'+'}${money(e.amount)}</b>${ico('ChevronRight',16)}`,'erow row');
  }).join('');
}
function entries(short=false){
  return `<section class="panel list"><div class="section-title"><h2>${short?'Letzte Buchungen':'Buchungen'}</h2>${short?btn('go:entries','Alle anzeigen'+ico('ArrowRight',16),'link'):btn('csv',ico('Download',16)+'CSV','outline')}</div>${short?'':filters(false)}<div id="rows">${entryRows(short)}</div></section>`;
}
function planRows(short=false){
  const p=books.plan[month],r=books.actual[month];
  let items=data.items.filter(t=>short?p.values.has(t.id):matches(t)).sort((a,b)=>a.group-b.group);
  if(!items.length)return empty('Wallet','Keine Positionen',filter||cat||search?'Prüfe deine Filter.':'Plane Einnahmen und Ausgaben für diesen Monat.','position','Position');
  let html=`<div class="prow tablehead"><span>Position</span><span>Geplant</span><span>Gebucht</span><span>Restbetrag</span><span></span></div>`;
  let group=-1;
  for(const t of (short?items.slice(0,6):items)){
    if(t.group!==group&&!short){
      group=t.group;
      const sub=items.filter(x=>x.group===group);
      const plan=sum(sub,x=>p.values.get(x.id)||0),act=sum(sub,x=>r.values.get(x.id)||0);
      html+=`<div class="prow group"><span>${GROUPS[group]}</span><span>${money(plan)}</span><span>${money(act)}</span><span>${money(plan-act)}</span></div>`;
    }
    const plan=p.values.get(t.id)||0,act=r.values.get(t.id)||0,diff=plan-act;
    html+=`<div class="prow row">${btn('position:'+t.id,tagIcon(t)+'<span>'+esc(t.name)+'<small>'+t.tag+'</small></span>','label','title="Position bearbeiten"')}
      <span>${money(plan)}</span><span>${money(act)}</span><b class="${diff<0?(t.group?'negative':'positive'):''}">${money(diff)}</b>
      <div class="rowtools">${iconBtn('position:'+t.id,'Pencil','Position bearbeiten')}${iconBtn('post:'+t.id,'CirclePlus','Buchung erfassen','addrow')}</div></div>`;
  }
  return html;
}
function planList(short=false){
  return `<section class="panel list"><div class="section-title"><h2>${short?'Monatsplan':'Budget'} <span>CHF</span></h2>${short?btn('go:plan','Zum Budget'+ico('ArrowRight',16),'link'):btn('balance',ico('Wallet',16)+'Anfangsbestand','outline')}</div>
    ${short?'':'<p class="plan-tip">Tippe auf eine Position, um den Planbetrag zu ändern. Mit dem Plus daneben erfasst du eine Buchung.</p>'+filters(true)}<div id="rows">${planRows(short)}</div></section>`;
}
function annual(){
  const rows=books[mode],inc=sum(rows,r=>r.income),exp=sum(rows,r=>r.expense);
  const snapshot=[['Einnahmen',inc],['Ausgaben',exp],['Jahressaldo',inc-exp],['Ende Dezember',rows[11].end]];
  const ref=hasRef();
  const cell=(x)=>`<span class="${x<0?'negative':''}">${money(x)}</span>`;
  const row=(r,i)=>btn('month:'+i,`<span>${MONTHS[i]}</span>${cell(r.income)}${cell(r.expense)}${cell(r.net)}<b>${money(r.end)}</b>${ref?cell(books.reference[i].end):''}`,'annual row'+active(i===month));
  return `<div class="totals panel">${snapshot.map(([label,n])=>`<div><span>${label}</span><strong class="${n<0?'negative':''}">${amount(n)}</strong></div>`).join('')}</div>
    ${trend()}<section class="panel list"><div class="section-title"><h2>Monatsvergleich <span>CHF</span></h2>${btn('balance',ico('Wallet',16)+'Anfangsbestand','outline')}</div>
    <div class="scroll ${ref?'reference':''}"><div class="annual tablehead"><span>Monat</span><span>Einnahmen</span><span>Ausgaben</span><span>Saldo</span><span>Konto Ende</span>${ref?'<span>Stand jetzt*</span>':''}</div>${rows.map(row).join('')}</div>
    ${ref?'<p class="note">* „Stand jetzt“ zeigt den Kontostand am Monatsende im ursprünglichen Vergleichsplan. Er bleibt beim Bearbeiten des Budgets unverändert.</p>':''}</section>`;
}
function render(){
  books=ledger(data,year);byId=new Map(data.items.map(t=>[t.id,t]));
  header();
  const recent=data.entries.some(e=>e.date.startsWith(period()));
  const notices=broken?'Lokale Daten konnten nicht gelesen werden. Bitte über „Daten“ sichern.':unavailable?'Der Browserspeicher ist deaktiviert. Änderungen bleiben nur bis zum Neuladen erhalten.':'';
  $('#main').innerHTML=(notices?'<p class="warning">'+notices+'</p>':'')+toolbar()+(page==='home'?cards()+'<div class="charts">'+trend()+pie()+'</div>'+(recent?entries(true):planList(true)):page==='entries'?entries():page==='plan'?planList():annual());
  $('#foot').innerHTML=`<span>${ico('Monitor',15)} ${data.demo?'Beispieldaten · Demo':unavailable?'Nur diese Sitzung':'Lokal in diesem Browser'} · CHF</span>${btn('data',ico('Database',15)+'Daten verwalten','link')}`;
  try{localStorage.setItem(storeKey+'-view',JSON.stringify({year,month,hide,mode}));}catch{}
}
function modal(title,body,submit=null){
  editorHandler=submit;
  dialog.innerHTML=`<form id="editor"><div class="dialog-title"><h2 id="dialogTitle">${title}</h2>${iconBtn('close','X','Schliessen')}</div>${body}<div role="alert" id="error"></div></form>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('[autofocus]')?.focus();
}
const controls=(save='Speichern',del='')=>`<div class="controls">${del?iconBtn(del,'Trash2','Löschen','red'):''}${btn('close','Abbrechen','outline')}<button class="primary" type="submit">${save}</button></div>`;
const field=(name,label,value='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const price=(value,label='Betrag in CHF')=>field('amount',label,value===null?'':inputMoney(value),'inputmode="decimal" placeholder="0.00" required');
const select=(name,label,options,value)=>`<label>${label}<select name="${name}" id="${name}">${options.map(([v,t])=>`<option value="${esc(v)}"${opted(v,value)}>${esc(t)}</option>`).join('')}</select></label>`;
const tagSelect=(tag='Sonstiges')=>select('tag','Kategorie',Object.keys(TAGS).map(t=>[t,t]),tag);
const groupSelect=(group=2)=>select('group','Art',GROUPS.map((l,i)=>[i,l]),group);
const demoNote=()=>data.demo?'<p class="demoNote">Du bearbeitest die Demo. Über „Daten“ kannst du dein eigenes Budget einrichten.</p>':'';
function confirmChange(title,description,save,exec){
  modal(title,'<p>'+esc(description)+'</p>'+controls(save),exec);
}
function pick(){
  let y=year;
  const html=()=>`<div class="yearPicker">${iconBtn('yearBack','ChevronLeft','Vorjahr','outline',y===data.start?'disabled':'')}<b>${y}</b>${iconBtn('yearNext','ChevronRight','Folgejahr','outline',y===2199?'disabled':'')}</div>
    <div class="months">${MONTHS.map((name,i)=>btn('jump:'+y+'-'+i,name,active(y===year&&i===month))).join('')}</div>`;
  function draw(){
    modal('Zeitraum wählen',html());
    dialog.querySelector('[data-do=yearBack]').onclick=()=>{y--;draw();};
    dialog.querySelector('[data-do=yearNext]').onclick=()=>{y++;draw();};
  }
  draw();
}
function balances(){
  const m=books[mode][month];
  const cols=[['Anfang '+MONTHS[month],m.start],['Einnahmen',m.income],['Ausgaben',-m.expense],['Ende '+MONTHS[month],m.end]];
  modal('Kontostand',`<p>${MONTHS[month]} ${year} · ${mode==='plan'?'Geplant':'Gebucht'}</p>
    <div class="calc">${cols.map(([n,v])=>`<div><span>${n}</span><b>${money(v)} CHF</b></div>`).join('')}</div>
    <p>Der Kontostand ergibt sich aus dem Anfangsbestand und allen ${mode==='plan'?'geplanten Beträgen':'Buchungen'} seit Januar ${data.start}. Änderungen am Anfangsbestand gelten für alle Monate und Varianten.</p>
    ${price(data.opening,'Anfangsbestand am 01.01.'+data.start+' in CHF')}${controls()}`,v=>{
      const opening=cents(v.amount,true);
      if(isNaN(opening))return problem('Bitte einen gültigen Anfangsbestand angeben.');
      commit({...data,opening},'Anfangsbestand gespeichert');
    });
}
function position(id){
  const t=byId.get(id),paid=data.entries.some(e=>e.item===id);
  const planned=t?.plan[period()]??null;
  const scope=[['month','Nur '+MONTHS[month]+' '+year]];
  if(month<11)scope.push(['future',MONTHS[month]+' bis Dezember '+year]);
  if(month>0)scope.push(['year','Ganzes Jahr '+year]);
  modal(t?'Position bearbeiten':'Neue Budgetposition',
    `${demoNote()}${field('name','Bezeichnung',t?.name??'','required maxlength="100" placeholder="z. B. Miete" autofocus')}
    <div class="fields">${groupSelect(t?.group)}${tagSelect(t?.tag)}</div>
    ${price(planned,'Geplant in CHF')}${select('scope','Betrag übernehmen für',scope,'month')}
    <p class="hint">Mit 0.00 entfernst du den Planbetrag für den gewählten Zeitraum. Bezeichnung, Art und Kategorie gelten für alle Monate.</p>
    ${controls('Speichern',t?'deleteItem:'+id:'')}`,v=>{
      const n=cents(v.amount);
      if(!v.name.trim()||isNaN(n))return problem('Bezeichnung und einen positiven Betrag oder 0.00 eingeben.');
      if((paid||t?.reference)&&!!t.group!==!!Number(v.group))return problem('Für diese Position bestehen Buchungen oder Vergleichswerte. Die Zahlungsrichtung lässt sich deshalb nicht ändern.');
      const next=structuredClone(data);
      const obj=t?next.items.find(i=>i.id===id):{id:uid(),plan:{}};
      if(!t)next.items.push(obj);
      Object.assign(obj,{name:v.name.trim(),group:+v.group,tag:v.tag});
      const from=v.scope==='year'?0:month,end=v.scope==='month'?month:11;
      for(let m=from;m<=end;m++)obj.plan[mo(year,m)]=n;
      commit(next,'Budget gespeichert',()=>{filter=cat=search='';if(page==='home')mode='plan';});
    });
  $('#group').onchange=()=>{if($('#group').value==='0')$('#tag').value='Einkommen';else if($('#tag').value==='Einkommen')$('#tag').value='Sonstiges';};
}
function booking(eid,tid){
  const e=data.entries.find(x=>x.id===eid);
  const t=byId.get(e?.item||tid);
  const rem=t?(books.plan[month].values.get(t.id)||0)-(books.actual[month].values.get(t.id)||0):0;
  const day=e?.date||(today.startsWith(period())?today:period()+'-01');
  modal(e?'Buchung bearbeiten':'Neue Buchung',`
    ${demoNote()}
    <div class="radios">${['Ausgabe','Einnahme'].map((s,i)=>`<label><input type="radio" name="kind" value="${i}"${checked(i===(t?.group===0?1:0))}>${ico(i?'ArrowDownLeft':'ArrowUpRight',17)}${s}</label>`).join('')}</div>
    <div id="choices"></div><div id="newItem"></div>
    <div class="fields">${price(e?.amount??(rem>0?rem:null))}${field('date','Datum',day,'type="date" min="'+data.start+'-01-01" max="2199-12-31" required')}</div>
    ${field('note','Notiz (optional)',e?.note||'','maxlength="140" placeholder="z. B. Wocheneinkauf"')}
    ${controls(e?'Speichern':'Buchen',e?'deleteEntry:'+eid:'')}`,v=>{
      const n=cents(v.amount);
      if(isNaN(n)||n<=0)return problem('Gib einen Betrag grösser als 0 mit höchstens zwei Nachkommastellen ein.');
      const next=structuredClone(data);
      let item=v.item;
      if(!item){
        if(!v.name?.trim())return problem('Bitte die neue Position benennen.');
        item=uid();
        next.items.push({id:item,name:v.name.trim(),group:v.kind==='1'?0:2,tag:v.tag,plan:{}});
      }
      const obj={item,date:v.date,amount:n,note:v.note.trim(),id:e?.id||uid()};
      if(e)next.entries[next.entries.findIndex(x=>x.id===eid)]=obj;
      else next.entries.push(obj);
      commit(next,e?'Buchung aktualisiert':'Buchung gespeichert',()=>{
        year=+obj.date.slice(0,4);month=+obj.date.slice(5,7)-1;
        cat=filter=search='';if(page!=='plan')mode='actual';
        if(chart==='compare')chart='balance';
      });
    });
  function choices(){
    const incoming=dialog.querySelector(':checked').value==='1';
    const items=data.items.filter(i=>(i.group===0)===incoming);
    const opts=items.map(i=>[i.id,i.name]);
    opts.push(['','+ Neue Position']);
    $('#choices').innerHTML=select('item','Budgetposition',opts,t?.id??'');
    if(!items.some(i=>i.id===t?.id)&&items.length){
      $('#item').insertAdjacentHTML('afterbegin','<option value="pick" disabled>Position wählen</option>');
      $('#item').value='pick';
    }
    function details(){
      const item=$('#item').value;
      const cost=books.plan[month].values.get(item)||0;
      const paid=books.actual[month].values.get(item)||0;
      $('#newItem').innerHTML=item===''?`<div class="fields">${field('name','Bezeichnung','','maxlength="100" required')}${tagSelect(incoming?'Einkommen':'Sonstiges')}</div>`:item==='pick'?'':`<p class="hint">${MONTHS[month]} · ${money(cost)} geplant · ${money(paid)} CHF gebucht</p>`;
    }
    $('#item').onchange=details;details();
  }
  dialog.querySelectorAll('[name=kind]').forEach(el=>el.onchange=choices);choices();
  if(t)dialog.querySelector('[name=amount]').select();
  else $('#item').focus();
}
function dataMenu(){
  const line=(act,icon,label,sub)=>btn(act,`${ico(icon,21)}<span>${label}<small>${sub}</small></span>${ico('ChevronRight',16)}`,'dataLine');
  modal('Daten verwalten',`<p>${data.demo?'Du siehst frei erfundene Beispieldaten. ':''}Deine Eingaben bleiben in diesem Browser. Es gibt keine Synchronisierung. Wenn du die Browserdaten löschst, gehen deine Änderungen verloren.</p>
   ${line('import','Upload','Budget importieren','Lokale JSON-Datei einlesen')}
   ${line('backup','Download','Sicherung speichern','Alle Jahre, Pläne und Buchungen als JSON')}
   ${line('csv','FileSpreadsheet','Buchungen exportieren','Alle Buchungen für '+year+' als CSV')}
   ${line('balance','Landmark','Anfangsbestand','Kontostand zu Beginn von '+data.start)}
   ${line('fresh','CirclePlus','Neues Budget','Ohne Beispieldaten starten')}
   <p class="hint">Browserdaten und Sicherungen sind unverschlüsselt. Bewahre Sicherungen an einem privaten Ort auf. Importierte Daten werden nicht an GitHub gesendet.</p>`);
}
function replaceAll(d,msg){
  commit(d,msg,()=>{
    year=d.start;month=0;page='home';chart='balance';mode='plan';search=filter=cat='';
  },true);
}
function startBlank(){
  modal('Neues Budget',`<p>${data.demo?'Damit ersetzt du die Beispieldaten.':'Das ersetzt alle lokalen Jahre und Buchungen. Speichere vorher eine Sicherung.'}</p>
    ${field('year','Startjahr',year,'type="number" min="1900" max="2199" required')}${price(0,'Anfangsbestand in CHF')}${controls('Neu starten')}`,v=>{
      const opening=cents(v.amount,true);
      if(isNaN(opening))return problem('Bitte den Anfangsbestand prüfen.');
      replaceAll(blank(+v.year,opening),'Neues Budget erstellt');
    });
}
function download(text,type,name){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function csv(){
  const rows=data.entries.filter(e=>e.date.startsWith(year+'-')).sort((a,b)=>a.date.localeCompare(b.date));
  if(!rows.length)return problem('Für '+year+' gibt es noch keine Buchungen.');
  const quote=v=>'"'+String(v).replace(/^(?=\s*[=+@\-\t\r])/,"'").replaceAll('"','""')+'"';
  const text=rows.map(e=>{
    const t=byId.get(e.item);
    return [e.date,titleOf(t),t.name,t.tag,e.note].map(quote).join(';')+';'+inputMoney(e.amount);
  }).join('\r\n');
  download('\uFEFFDatum;Art;Position;Kategorie;Notiz;Betrag CHF\r\n'+text,'text/csv;charset=utf-8','Buchungen-'+year+'.csv');
}
$('#file').onchange=async ev=>{
  const file=ev.target.files[0];ev.target.value='';
  if(!file)return;
  try{
    if(file.size>12000000)throw Error();
    const parsed=JSON.parse(await file.text());
    if(!valid(parsed))throw Error();
    modal('Budget importieren',`<p><strong>${esc(file.name)}</strong></p><div class="calc"><div><span>Startjahr</span><b>${parsed.start}</b></div><div><span>Positionen</span><b>${parsed.items.length}</b></div><div><span>Buchungen</span><b>${parsed.entries.length}</b></div></div>
      <p>${data.demo?'Die Datei ersetzt die Demo in diesem Browser.':'Das ersetzt alle bisherigen lokalen Daten. Sichere sie bei Bedarf vor dem Import.'} Die Datei wird nur lokal gelesen.</p>${controls('Importieren')}`,()=>replaceAll(parsed,'Budget importiert'));
  }catch{problem('Diese Datei ist keine gültige Saldo-Sicherung. Wähle eine Budgetdatei im JSON-Format.');}
};
dialog.onsubmit=ev=>{
  ev.preventDefault();
  const v=Object.fromEntries(new FormData(ev.target));
  if(dialog.querySelector('#item')?.value==='pick')return problem('Wähle eine Budgetposition oder lege eine neue an.');
  $('#error').textContent='';editorHandler?.(v);
};
function refreshRows(){
  $('#rows').innerHTML=page==='plan'?planRows():entryRows();
}
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;refreshRows();}});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='chart'){chart=el.value;if(chart==='compare')mode='plan';render();}
  if(el.id==='filter'){filter=el.value;refreshRows();}
  if(el.id==='cat'){cat=el.value;refreshRows();}
});
document.addEventListener('click',ev=>{
  const button=ev.target.closest('button[data-do]');
  if(!button)return;
  const [action,id]=button.dataset.do.split(':');
  switch(action){
    case 'close':dialog.close();break;
    case 'go':navigate(id);break;
    case 'pick':pick();break;
    case 'prev':move(-1);break;
    case 'next':move(1);break;
    case 'mode':mode=id;if(chart==='compare')chart='balance';render();break;
    case 'jump':changePeriod(...id.split('-').map(Number));break;
    case 'month':month=+id;if(page==='year')navigate('home');else render();break;
    case 'hide':hide=!hide;render();break;
    case 'balance':balances();break;
    case 'data':dataMenu();break;
    case 'add':booking();break;
    case 'post':booking(null,id);break;
    case 'edit':booking(id);break;
    case 'position':position(id);break;
    case 'detail':filter=id;cat=search='';page=mode==='actual'?'entries':'plan';render();window.scrollTo(0,0);break;
    case 'slice':{
      const [label,,more]=breakdown(data,books[mode][month])[+id];
      page=mode==='actual'?'entries':'plan';filter='expense';search='';cat=more?more.join('|'):label;render();window.scrollTo(0,0);break;
    }
    case 'deleteItem':{
      const t=byId.get(id);
      if(data.entries.some(e=>e.item===id))return problem('Diese Position hat Buchungen. Du kannst ihren Planbetrag auf 0 setzen.');
      if(t.reference)return problem('Die Position gehört zum Vergleichsplan. Setze ihren Planbetrag auf 0, um sie aus der Planung zu nehmen.');
      confirmChange('Position löschen?','„'+t.name+'“ und alle zugehörigen Planbeträge in allen Jahren entfernen?','Löschen',()=>commit({...data,items:data.items.filter(t=>t.id!==id)},'Position gelöscht'));break;
    }
    case 'deleteEntry':{
      const e=data.entries.find(e=>e.id===id);
      confirmChange('Buchung löschen?',byId.get(e.item).name+' vom '+dateText(e.date)+' über '+money(e.amount)+' CHF entfernen?','Löschen',()=>commit({...data,entries:data.entries.filter(x=>x.id!==id)},'Buchung gelöscht'));break;
    }
    case 'backup':download(broken?stored:JSON.stringify(data,null,2),'application/json','Saldo-'+today+'.json');break;
    case 'csv':csv();break;
    case 'import':$('#file').click();break;
    case 'fresh':startBlank();break;
  }
});
render();
