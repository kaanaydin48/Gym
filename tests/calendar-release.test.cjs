const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {boot,setRemote,setFail}=require('./sync-harness.cjs');
async function fixture(){
 setRemote(null);setFail(false);const a=boot();await a.ctx.gymReady;
 vm.runInContext(fs.readFileSync('workout-metrics.js','utf8'),a.ctx);
 a.run(`state.days={'2026-12-01':{kind:'workout',name:'Done',finished:3600001,started:1,exercises:[{name:'Bench',muscle:'Göğüs',type:'external',factor:2,logs:[{done:true,kg:50,reps:10,rir:2},{done:false,kg:100,reps:10}]}]},'2026-12-02':{kind:'workout',name:'Plan',exercises:[]},'2026-12-03':{kind:'rest'},'2026-12-04':{kind:'workout',name:'Progress',started:1,exercises:[]},'2026-12-05':{kind:'workout',name:'Legacy',exercises:[{name:'Dips',muscle:'Arka kol',type:'body',logs:[{done:true,kg:0,reps:10}]}]}};state.settings.unit='kg';state.settings.week='monday';month=new Date(2026,11,1);selected='2026-12-04'`);
 return a;
}
test('calendar markers, accessible labels, explicit rest and legacy active set',async()=>{
 const a=await fixture(),before=a.run('JSON.stringify(state)'),html=a.run('calendarView()');
 assert.match(html,/1 Aralık 2026 · Tamamlandı[^>]*class="day [^"]*work"/);
 assert.match(html,/2 Aralık 2026 · Planlandı[^>]*class="day [^"]*planned"/);
 assert.match(html,/3 Aralık 2026 · Dinlenme[^>]*class="day [^"]*manual-rest"/);
 assert.match(html,/4 Aralık 2026 · Devam ediyor[^>]*class="day [^"]*planned"/);
 assert.match(html,/5 Aralık 2026 · Devam ediyor[^>]*class="day [^"]*planned"/);
 assert.match(html,/class="badge">Devam ediyor/);assert.match(html,/calendar-planned-dot/);
 assert.match(html,/Bu hafta dağılımı/);assert.equal(a.run('JSON.stringify(state)'),before);
 if(process.env.CALENDAR_PREVIEW)fs.writeFileSync(process.env.CALENDAR_PREVIEW,html);
});
test('volume display uses kg/lb without changing weights; edits update calendar and home flow',async()=>{
 const a=await fixture();a.run("selected='2026-12-01'");
 const before=a.run('JSON.stringify(state.days)');
 assert.match(a.run('calendarView()'),/1\.000<\/strong><small>kg hacim/);
 a.run("state.settings.unit='lb'");
 assert.match(a.run('calendarView()'),/2\.205<\/strong><small>lb hacim/);
 assert.equal(a.run('JSON.stringify(state.days)'),before);
 a.run("state.days['2026-12-01'].exercises[0].logs[0].kg=60");
 assert.match(a.run('calendarView()'),/2\.646<\/strong><small>lb hacim/);
 a.run(`state.days['2026-12-01'].exercises.push({name:'Dips',muscle:'Arka kol',type:'body',logs:[{done:true,kg:0,reps:10}]})`);
 assert.equal(a.run("calendarFlowData().movements.find(e=>e.name==='Dips').volume"),0);
 a.run("state.days['2026-12-01'].exercises[1].logs[0].kg=70");
 assert.equal(a.run("calendarFlowData().movements.find(e=>e.name==='Dips').volume"),700);
 assert.equal(a.run('calendarFlowData().volume'),1900);
});
test('week preference and completed totals follow the selected start day',async()=>{
 const a=await fixture();
 assert.equal(a.run("dateKey(calendarWeekStart(new Date(2026,11,31,12),'monday'))"),'2026-12-28');
 assert.equal(a.run("dateKey(calendarWeekStart(new Date(2026,11,31,12),'sunday'))"),'2026-12-27');
 a.run(`state.days={};const sunday=calendarWeekStart(new Date(today+'T12:00:00'),'sunday');const monday=calendarWeekStart(new Date(today+'T12:00:00'),'monday');for(const date of [dateKey(sunday),dateKey(monday)])state.days[date]={kind:'workout',name:'Done',finished:2,started:1,exercises:[]};month=new Date(today+'T12:00:00');month.setDate(1);selected=today`);
 for(const start of ['sunday','monday']){
  a.run("state.settings.week='"+start+"'");
  const expected=a.run("Object.keys(state.days).filter(k=>k>=dateKey(calendarWeekStart(new Date(today+'T12:00:00'),state.settings.week))&&k<=today).length");
  assert.match(a.run('calendarView()'),new RegExp('<small>Bu hafta</small><strong>'+expected+'</strong>'));
 }
});
test('leap year and month navigation preserve all account data',async()=>{
 const a=await fixture(),before=a.run('JSON.stringify(state)');
 a.run('month=new Date(2028,1,1)');assert.match(a.run('calendarView()'),/2028-02-29/);
 a.run('shiftMonth(1)');assert.match(a.run('calendarView()'),/2028-03-31/);
 a.run('shiftMonth(-2)');assert.match(a.run('calendarView()'),/2028-01-31/);
 assert.equal(a.run('JSON.stringify(state)'),before);
});
test('PWA versioned assets agree and prior static-only cache behavior is preserved',()=>{
 const html=fs.readFileSync('index.html','utf8'),auth=fs.readFileSync('auth-guard.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
 const version=auth.match(/app\.js\?v=([\w-]+)/)?.[1];assert(version);
 for(const file of ['style.css','auth-guard.js'])assert(html.includes(file+'?v='+version)&&sw.includes(file+'?v='+version));
 assert(sw.includes('app.js?v='+version));
 assert.match(html,/updateViaCache:'none'/);assert.match(sw,/gym-tracker-cache-v\d+-[\w-]+/);
 assert.match(sw,/request.method!=='GET'\|\|!staticUrls.has\(request.url\)/);
 assert.match(sw,/cache:'reload'/);
 assert.match(sw,/cacheName:CACHE/);
});
test('service worker upgrades only its own cache and uses cached static files when offline',async()=>{
 const listeners={},deleted=[],installed=[],claimed=[],skipped=[];
 const sw=fs.readFileSync('sw.js','utf8'),cacheName=sw.match(/const CACHE='([^']+)'/)[1],version=sw.match(/app\.js\?v=([\w-]+)/)[1],base='https://test.invalid/Gym/';
 let offline=false;
 const context={
  URL,Set,Promise,Request,Response,
  self:{location:{href:base+'sw.js'},addEventListener:(type,fn)=>{listeners[type]=fn},skipWaiting:async()=>skipped.push(true),clients:{claim:async()=>claimed.push(true)}},
  caches:{open:async(name)=>({addAll:async requests=>{assert.equal(name,cacheName);installed.push(...requests)}}),keys:async()=>['gym-tracker-cache-v27-calendar',cacheName,'other-app'],delete:async name=>deleted.push(name),match:async(req,opts)=>{assert.equal(opts.cacheName,cacheName);return new Response('cached:'+req.url)}},
  fetch:async request=>{if(offline)throw Error('offline');return new Response('network:'+request.url)}
 };
 vm.createContext(context);vm.runInContext(fs.readFileSync('sw.js','utf8'),context);
 let pending;
 listeners.install({waitUntil:p=>{pending=p}});await pending;
 assert(installed.some(r=>r.url===base+'app.js?v='+version&&r.cache==='reload'));
 assert.equal(skipped.length,1);
 listeners.activate({waitUntil:p=>{pending=p}});await pending;
 assert.deepEqual(deleted,['gym-tracker-cache-v27-calendar']);assert.equal(claimed.length,1);
 const request=new Request(base+'app.js?v='+version);
 listeners.fetch({request,respondWith:p=>{pending=p}});assert.match(await (await pending).text(),/^network:/);
 offline=true;
 listeners.fetch({request,respondWith:p=>{pending=p}});assert.match(await (await pending).text(),/^cached:/);
 let intercepted=false;listeners.fetch({request:new Request(base+'login.html'),respondWith:()=>{intercepted=true}});
 assert.equal(intercepted,false);
});
