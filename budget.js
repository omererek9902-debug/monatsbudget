'use strict';
// Beträge werden durchgängig als ganze Rappen gespeichert.
const MONTHS = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
const SHORT = 'Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez'.split(' ');
const GROUPS = ['Einnahmen','Fixkosten','Variable Kosten','Unregelmässige Kosten'];
const TAGS = {
  'Einkommen':'BriefcaseBusiness','Wohnen':'House','Lebensmittel':'ShoppingBasket',
  'Gesundheit':'HeartPulse','Mobilität':'TrainFront','Freizeit':'Coffee','Shopping':'ShoppingBag',
  'Abgaben':'ReceiptText','Versicherungen':'Shield','Kommunikation':'Smartphone','Raten':'HandCoins',
  'Haushalt':'Store','Rücklagen':'PiggyBank','Sonstiges':'CircleEllipsis'
};
const COLORS = ['#097962','#67c5a1','#f5b36b','#9b98df','#fad882','#83b4d6'];
const MAX = 9999999999;
function cents(s, signed=false){
  const str = String(s).trim().replace(/[’'\s]/g,'').replace(',','.');
  if(!/^-?\d+(\.\d{1,2})?$/.test(str)) return NaN;
  const n=Math.round(Number(str)*100);
  return Math.abs(n)<=MAX && (signed || !str.startsWith('-')) ? n : NaN;
}
const mo = (y,m)=>y+'-'+String(m+1).padStart(2,'0');
const sum=(items,fn=x=>x)=>items.reduce((acc,x)=>acc+fn(x),0);
const uid=()=>crypto.randomUUID();
const blank=(year,opening=0)=>({version:1,start:year,opening,items:[],entries:[],demo:false});
function example(){
  const d=blank(2027,845000);
  d.demo=true;
  const add=(name,group,tag,value,extra={})=>{
    const plan={};
    for(let m=0;m<12;m++) plan[mo(d.start,m)]=(value+(extra[m]||0))*100;
    d.items.push({id:uid(),name,group,tag,plan});
  };
  add('Lohn',0,'Einkommen',6400,{5:1200,11:3200});
  add('Freiberufliche Arbeit',0,'Einkommen',450,{2:620,4:230,8:750});
  add('Miete',1,'Wohnen',1860);
  add('Versicherungsprämie',1,'Versicherungen',385);
  add('Telefon und Internet',1,'Kommunikation',89);
  add('Mobilitätsabo',1,'Mobilität',245);
  add('Wocheneinkauf',2,'Lebensmittel',680);
  add('Restaurants',2,'Freizeit',320);
  add('Sport und Kultur',2,'Freizeit',185);
  add('Kleider und Schuhe',2,'Shopping',200);
  add('Nebenkosten',3,'Wohnen',0,{2:760,9:820});
  add('Steuern',3,'Abgaben',0,{1:3150,6:3100,9:2750});
  add('Ferien',3,'Freizeit',0,{3:1300,7:3560});
  for(const [i,amount,day,note] of [[0,6400,2,''],[2,1860,2,''],[3,385,4,''],[4,89,5,''],[5,245,6,''],[6,156.8,7,'Supermarkt'],[8,49,9,'Fitness'],[9,95,10,'Schuhe'],[7,36.5,13,'Mittagessen'],[1,450,15,'Designauftrag'],[6,112.35,17,'Wocheneinkauf']]){
    d.entries.push({id:uid(),item:d.items[i].id,date:'2027-01-'+String(day).padStart(2,'0'),amount:Math.round(amount*100),note});
  }
  return d;
}
function valid(data){
  const num=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX;
  const key=s=>typeof s==='string'&&/^[a-z0-9_-]{1,60}$/i.test(s);
  const label=s=>typeof s==='string'&&s.trim().length&&s.length<=100;
  const period=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&Number(s.slice(0,4))>=data.start&&Number(s.slice(0,4))<=2199;
  const dates=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([s,n])=>period(s)&&num(n));
  const day=s=>typeof s==='string'&&s.length===10&&period(s.slice(0,7))&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  if(!data||data.version!==1||!Number.isInteger(data.start)||data.start<1900||data.start>2199||!num(Math.abs(data.opening))||typeof data.opening!=='number'||typeof data.demo!=='boolean') return false;
  const items=new Set(), entries=new Set();
  if(!Array.isArray(data.items)||data.items.length>2000||!Array.isArray(data.entries)||data.entries.length>40000)return false;
  for(const t of data.items){
    if(!t||!key(t.id)||items.has(t.id)||!label(t.name)||![0,1,2,3].includes(t.group)||typeof t.tag!=='string'||!Object.hasOwn(TAGS,t.tag)||!dates(t.plan)||(t.reference!==undefined&&!dates(t.reference)))return false;
    items.add(t.id);
  }
  for(const e of data.entries){
    if(!e||!key(e.id)||entries.has(e.id)||!items.has(e.item)||!day(e.date)||!num(e.amount)||!e.amount||typeof e.note!=='string'||e.note.length>140)return false;
    entries.add(e.id);
  }
  return true;
}
// Der Kontostand führt jede Variante separat ab dem Startdatum fort.
function ledger(d,y){
  const result={};
  const byId=new Map(d.items.map(i=>[i.id,i]));
  for(const key of ['plan','actual','reference']){
    let balance=d.opening;
    const months=Array.from({length:12},(_,m)=>({month:mo(y,m),income:0,expense:0,values:new Map()}));
    function put(item,period,amount){
      const yr=Number(period.slice(0,4));
      if(yr<y)balance+=item.group?-amount:amount;
      if(yr!==y||!amount)return;
      const slot=months[Number(period.slice(5))-1];
      slot[item.group?'expense':'income']+=amount;
      slot.values.set(item.id,(slot.values.get(item.id)||0)+amount);
    }
    if(key==='actual')d.entries.forEach(e=>put(byId.get(e.item),e.date.slice(0,7),e.amount));
    else d.items.forEach(t=>Object.entries(t[key]||{}).forEach(([p,v])=>put(t,p,v)));
    for(const m of months){
      m.start=balance;
      m.net=m.income-m.expense;
      balance+=m.net;
      m.end=balance;
    }
    result[key]=months;
  }
  return result;
}
function breakdown(d,month){
  const totals=new Map();
  for(const item of d.items){
    const n=month.values.get(item.id);
    if(item.group&&n)totals.set(item.tag,(totals.get(item.tag)||0)+n);
  }
  const rows=[...totals.entries()].sort((a,b)=>b[1]-a[1]);
  if(rows.length>6){
    const rest=rows.splice(5);
    rows.push(['Weitere',sum(rest,r=>r[1]),rest.map(r=>r[0])]);
  }
  return rows;
}
