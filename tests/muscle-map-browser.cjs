const {chromium,webkit}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const moduleCode=fs.readFileSync('muscle-map.js','utf8'),metrics=fs.readFileSync('workout-metrics.js','utf8'),app=fs.readFileSync('app.js','utf8'),glue=app.slice(app.indexOf('// Kas Anatomisi V1:'));
const css=fs.readFileSync('style.css','utf8')+'\n'+fs.readFileSync('themes.css','utf8');
const fixture=`
const $=id=>document.getElementById(id),today='2026-12-31',state={settings:{unit:'kg'}};
const fmtDate=x=>x,validWorkoutSets=GymWorkoutMetrics.validSets;
const rows=[['2026-12-28',{kind:'workout',finished:1,exercises:[{name:'Dumbbell Bench Press',muscle:'Göğüs',factor:2,logs:[{done:true,kg:35.5,reps:8}]},{name:'Lat Pulldown',muscle:'Sırt',logs:[{done:true,kg:50,reps:10}]}]}],['2026-11-01',{kind:'workout',finished:1,exercises:[{name:'Dumbbell Curl',muscle:'Ön kol',logs:[{done:true,kg:12,reps:10}]}]}]];
const growthRows=()=>[...rows].sort(([a],[b])=>a.localeCompare(b)),growthBounds=p=>({start:p==='all'?'2026-11-01':p==='month'?'2026-12-01':'2026-12-28',end:today});
function show(html){$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
function toast(message){throw Error(message)}
`;
(async()=>{
 for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch(name==='chromium'?{args:['--no-sandbox']}:{});
  try{
   for(const width of [320,390,430])for(const theme of ['classic-white','liquid-glass','instagram-minimal-v3']){
    const page=await browser.newPage({viewport:{width,height:844}});
    try{
     await page.setContent(`<html data-theme="${theme}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body><main><section class="card period-flow-card"><div class="home-flow-heading"><h2>Hacim akışı</h2><div class="home-flow-actions"><button class="link home-muscle-map-button" onclick="openMuscleMap()">Kas haritası</button><button class="link home-history-button">↻</button></div></div></section></main><dialog id="modal"><div id="modalBody"></div><button class="secondary" onclick="document.getElementById('modal').close()">Kapat</button></dialog></body></html>`);
     await page.addScriptTag({content:metrics});await page.addScriptTag({content:moduleCode});await page.addScriptTag({content:fixture+'\n'+glue});
     await page.getByRole('button',{name:'Kas haritası'}).click();
     assert.equal(await page.locator('.mm-figure').count(),2);assert.equal(await page.locator('[data-mm-period="week"]').getAttribute('aria-pressed'),'true');
     assert(await page.locator('.mm-total').innerText().then(s=>s.includes('2 tamamlanan set')));
     const sizes=await page.evaluate(()=>{const d=document.querySelector('dialog'),p=document.querySelector('.mm-panel');return {page:document.documentElement.scrollWidth,viewport:innerWidth,dialog:d.scrollWidth,dialogClient:d.clientWidth,panel:p.scrollWidth,panelClient:p.clientWidth}});assert(sizes.page<=sizes.viewport&&sizes.dialog<=sizes.dialogClient+1&&sizes.panel<=sizes.panelClient+1,`${name}/${width}/${theme}: overflow ${JSON.stringify(sizes)}`);
     const back=page.locator('svg[aria-label="Arka görünüm"] [data-muscle="back"]');
     await back.focus();await page.keyboard.press('Enter');
     assert.equal(await page.locator('[data-mm-group="back"]').getAttribute('aria-pressed'),'true');
     await page.locator('[data-mm-exercise="0"]').click();await page.locator('[data-mm-mode="volume"]').click();
     assert.match(await page.locator('.mm-chart').innerText(),/Hacim \(kg\)/);
     await page.locator('[data-mm-period="all"]').click();await page.locator('[data-mm-group="biceps"]').click();assert.match(await page.locator('.mm-detail').innerText(),/Dumbbell Curl/);
     await page.locator('[data-mm-group="legs"]').click();assert.match(await page.locator('.mm-detail').innerText(),/tamamlanmış set yok/);
     await page.locator('[data-mm-period="week"]').click();await page.locator('[data-mm-group="chest"]').click();
     if(width===390)await page.screenshot({path:`muscle-map-${name}-${theme}.png`,fullPage:true});
     await page.getByRole('button',{name:'Kapat',exact:true}).click();assert.equal(await page.locator('dialog').evaluate(d=>d.open),false);
     console.log(`PASS ${name} ${width} ${theme}`);
    }finally{await page.close()}
   }
  }finally{await browser.close()}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
