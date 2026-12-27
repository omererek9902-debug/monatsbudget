// Nur synthetische Daten, keine zusätzlichen Testpakete.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const model = fs.readFileSync(__dirname+'/budget.js', 'utf8');
const {valid, example, cents, ledger, breakdown, blank} =
  vm.runInNewContext(model+';({valid,example,cents,ledger,breakdown,blank})', {crypto:require('node:crypto')});
assert.equal(cents("1’234.55"),123455);
assert.equal(cents("0,09"),9);
assert.equal(cents("-2.60",true),-260);
for(const wrong of ['-4','2.000','','1e3','CHF','3.4,1'])assert.ok(isNaN(cents(wrong)));
let d=example();
assert.ok(valid(d));
assert.ok(valid(JSON.parse(JSON.stringify(d))));
const demo=ledger(d,2027);
assert.equal(demo.plan[0].end,1133600);
assert.equal(demo.actual[0].expense,302865);
assert.equal(demo.actual[1].expense,0);
assert.equal(demo.actual[1].start,demo.actual[0].end);
assert.equal(ledger(d,2028).plan[0].start,demo.plan[11].end);
for(const key of ['actual','plan']){
  for(const month of demo[key]){
    assert.equal(breakdown(d,month).reduce((acc,row)=>acc+row[1],0),month.expense);
    assert.equal(month.start+month.income-month.expense,month.end);
  }
}
d=blank(2030,-900);
d.items.push({id:'pay',name:'Kauf',tag:'Haushalt',group:2,plan:{'2030-02':400},reference:{'2030-02':300}});
d.entries.push({id:'tx',item:'pay',date:'2030-02-28',amount:235,note:''});
assert.ok(valid(d));
let rows=ledger(d,2030);
assert.equal(rows.plan[1].end,-1300);
assert.equal(rows.actual[1].end,-1135);
assert.equal(rows.reference[1].end,-1200);
d.entries[0].date='2030-02-29';
assert.ok(!valid(d));
d.entries[0].date='2030-02-28';
d.entries[0].item='missing';
assert.ok(!valid(d));
assert.ok(!valid({}));
console.log('Tests erfolgreich');
