'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const cases=new Map();
global.register=c=>{assert(!cases.has(c.id));cases.set(c.id,c)};
for(const name of ['bridge','learning','physical','trust','recovery','design'])require('../web/'+name+'.js');
assert.equal(cases.size,36);
let runs=0;
function combos([a,...rest]){return a?[...new Set([a[2],a[5],a[3]])].flatMap(x=>combos(rest).map(c=>[x,...c])):[[]]}
for(const c of cases.values()){
 assert(c.context && c.title && c.exercise && c.section);
 for (const [lab,u,min,max,step,v] of c.controls) {
  assert(v>=min && v<=max && step>0, c.id+' '+lab);
  assert(Math.abs((v-min)/step-Math.round((v-min)/step))<1e-7, c.id+' '+lab+' step mismatch');
 }
 for(const values of combos(c.controls)){
  const r=c.run([...values]);
  assert(['hold','review','pass'].includes(r.status));
  assert.equal(r.steps.length,3); assert.equal(r.metrics.length,3);
  assert(r.formula && r.note && r.reason && r.verdict);
  const p=r.plot;
  if(p.lines) {
    assert(p.labels.length>=2 && p.x && p.lines.length<=3);
    for(const [,ys] of p.lines)assert(ys.length===p.labels.length && ys.every(Number.isFinite),c.id)
  } else assert(p.bars.every(([,x])=>Number.isFinite(x)),c.id);
  assert(!/NaN|undefined|Infinity/.test(JSON.stringify(r,(_,val)=>{if(typeof val==='number')assert(Number.isFinite(val));return val})),c.id);
  runs++;
 }
}
const run=(id,...values)=>{let c=cases.get(id);return c.run(c.controls.map((f,i)=>values[i]??f[5]))};
assert.equal(run('bridge').status,'hold');
assert.equal(run('bridge',4,1.6,1.8,0).status,'review');
assert.equal(run('bridge',4,1.6,1.8,1).status,'pass');
assert.equal(run('bridge',4,1.6,.4,1).activeWeight,.7);
assert.equal(run('xai').metrics[0][1],68.5);
assert.equal(run('risk').metrics[2][1],'0.6050');
assert.equal(run('hclm').status,'hold');
assert.equal(run('hclm',.45,.6,.3,.75).status,'pass');
assert.equal(run('robot',1.5,.25,0,1).metrics[0][1],'2.125');
assert.equal(run('robot',1.5,.55,0,1).status,'hold');
assert.equal(run('fleet').metrics[0][1],895);
assert.equal(run('orders',0,8,1,0).metrics[1][1],0);
assert.equal(run('memory',1,1,1,1).metrics[2][1],0);
assert.equal(run('value',5,12,1200,1).status,'hold');
for(const file of fs.readdirSync(path.join(__dirname,'..','web'))){
 const source=fs.readFileSync(path.join(__dirname,'..','web',file),'utf8');
 assert(!/under review|in press|forthcoming|manuscript status/i.test(source),file);
}
console.log(cases.size,'cases ·',runs,'boundary/default combinations and reference checks passed.');
