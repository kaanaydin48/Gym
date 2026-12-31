const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {boot,setRemote,setFail}=require('./sync-harness.cjs');
const moduleCode=fs.readFileSync('muscle-map.js','utf8'),metricsCode=fs.readFileSync('workout-metrics.js','utf8');
const ctx=vm.createContext({});vm.runInContext(metricsCode,ctx);vm.runInContext(moduleCode,ctx);
const {collect,render,groupFor,color}=ctx.GymMuscleMap,valid=ctx.GymWorkoutMetrics.validSets;
const log=(kg,reps,done=true)=>({done,kg,reps,rir:2});
const ex=(name,muscle,logs,extra={})=>({name,muscle,logs,...extra});
const day=(exercises,finished=1)=>({kind:'workout',finished,exercises});
const rows=[
 ['2026-12-28',day([ex('Bench','Göğüs',[log(35.5,8),log(99,10,false),log('',8)],{factor:2}),ex('Curl','Ön kol',[log(12,10)]),ex('Dips','Arka kol',[log(0,8)],{type:'body'}),ex('Custom','Custom <muscle>',[log(10,5)])])],
 ['2026-12-29',day([ex('Bench','chest',[log(40,6)],{factor:2}),ex('Plank','Karın',[log('',45)],{duration:true}),ex('Grip','forearms',[log(4,10)]),ex('Bench','Göğüs',[log(20,10)],{equipment:'Makine'})])],
 ['2026-12-30',day([ex('Row','Sırt',[log(90,8)])],null)],
 ['2026-12-31',{kind:'rest',exercises:[ex('Row','Sırt',[log(90,8)])]}]
];
test('primary group, valid set only, completed sessions only, aliases and no double counting',()=>{
 const before=JSON.stringify(rows),m=collect(rows,valid);
 assert.equal(m.total,8);assert.equal(m.groups.chest.sets,3);assert.equal(m.groups.chest.volume,1248);
 assert.equal(m.groups.chest.movements.length,2);assert.equal(m.groups.biceps.sets,1);assert.equal(m.groups.triceps.sets,1);
 assert.equal(m.groups.triceps.volume,0);assert.equal(m.groups.core.sets,1);assert.equal(m.groups.core.volume,0);
 assert.equal(m.groups.forearm.sets,1);assert.equal(m.groups.back.sets,0);assert.equal(m.groups.other.sets,1);
 assert.equal(m.max,3);assert.equal(groupFor({muscle:'constructor'}),'other');assert.equal(JSON.stringify(rows),before);
});
test('weekly edits recalculate without modifying records; neutral empty state',()=>{
 const copy=JSON.parse(JSON.stringify(rows));copy[0][1].exercises[0].logs[0].kg=40;
 assert.equal(collect(copy,valid).groups.chest.volume,1320);
 copy[0][1].exercises[0].logs[1].done=true;assert.equal(collect(copy,valid).groups.chest.sets,4);
 const blank=collect([],valid);assert.equal(blank.total,0);assert.equal(blank.max,0);assert.equal(color(0,0),'var(--mm-neutral)');
 assert.match(render(blank,{period:'week',selected:'chest',exercise:-1,mode:'weight',unit:'kg',dateLabel:'Bu hafta'}),/Bu dönemde bu kas grubu için tamamlanmış set yok/);
});
test('front/back, focusable regions, safe labels, details, exact weights, and chart modes',()=>{
 const m=collect(rows,valid),options={period:'week',selected:'chest',exercise:0,mode:'weight',unit:'kg',dateLabel:'28–31 Aralık'};
 const html=render(m,options);
 assert.match(html,/Ön görünüm/);assert.match(html,/Arka görünüm/);assert.match(html,/tabindex="0"/);assert.match(html,/data-muscle="chest" role="button"/);assert.match(html,/35,5 kg × 8/);assert.match(html,/Tamamlanan setler/);assert.match(html,/Maks\. kg/);
 assert.match(render(m,{...options,mode:'volume',unit:'lb'}),/Hacim \(lb\)/);
 assert.match(render(m,{...options,mode:'reps'}),/Maks\. tekrar/);
 assert.match(render(m,{...options,selected:'core',exercise:0}),/En uzun set \(sn\)/);
 const unsafe=collect([['2026-01-01',day([ex('<img src=x onerror=alert(1)>','custom',[log(5,5)])])]],valid);
 assert.match(render(unsafe,{...options,selected:'other'}),/&lt;img/);
 assert(!render(unsafe,{...options,selected:'other'}).includes('<img src=x'));
});
test('app opens map with independent week period, respects completed history and preserves state',async()=>{
 setRemote(null);setFail(false);const a=boot();await a.ctx.gymReady;vm.runInContext(metricsCode,a.ctx);vm.runInContext(moduleCode,a.ctx);
 a.run(`state.days={};state.days[today]={kind:'workout',name:'Done',started:1,finished:2,exercises:[{name:'Bench',muscle:'Göğüs',logs:[{done:true,kg:35,reps:10}]}]};const earlier=new Date(today+'T12:00:00');earlier.setDate(earlier.getDate()-40);state.days[dateKey(earlier)]={kind:'workout',name:'Old',finished:2,exercises:[{name:'Curl',muscle:'Ön kol',logs:[{done:true,kg:12,reps:8}]}]};const future=new Date(today+'T12:00:00');future.setDate(future.getDate()+1);state.days[dateKey(future)]={kind:'workout',name:'Future',finished:2,exercises:[{name:'Row',muscle:'Sırt',logs:[{done:true,kg:20,reps:8}]}]};growthPeriod='month'`);
 const before=a.run('JSON.stringify(state)');assert.match(a.run('calendarFlowSummary()'),/onclick="openMuscleMap\(\)"/);
 a.run('openMuscleMap()');assert.equal(a.run('muscleMapPeriod'),'week');assert.equal(a.run('growthPeriod'),'month');
 assert.match(a.e('modalBody').innerHTML,/1 tamamlanan set/);
 a.run("setMuscleMapPeriod('all');selectMuscleMap('biceps');selectMuscleMapExercise(0);setMuscleMapChart('volume')");
 assert.match(a.e('modalBody').innerHTML,/Curl/);assert.match(a.e('modalBody').innerHTML,/Hacim \(kg\)/);
 assert.equal(a.run('JSON.stringify(state)'),before);assert.equal(a.run('growthPeriod'),'month');
 a.run("openMuscleMap()");assert.equal(a.run('muscleMapPeriod'),'week');
});
test('versioned map script is cached and optional during authenticated startup',()=>{
 const auth=fs.readFileSync('auth-guard.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
 const v=auth.match(/muscle-map\.js\?v=([\w-]+)/)?.[1];assert(v);assert(sw.includes('muscle-map.js?v='+v));
 assert(auth.indexOf('muscle-map.js?')<auth.indexOf('app.js?'));assert.match(auth,/try\{await load\('\.\/muscle-map/);
});
