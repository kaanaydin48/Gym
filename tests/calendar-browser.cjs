const {chromium,webkit}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),os=require('node:os'),path=require('node:path');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gym-calendar-')),file=path.join(dir,'preview.html');
 try{
  execFileSync(process.execPath,['--test','tests/calendar-release.test.cjs'],{env:{...process.env,CALENDAR_PREVIEW:file}});
  const html=fs.readFileSync(file,'utf8'),css=fs.readFileSync('style.css','utf8')+'\n'+fs.readFileSync('themes.css','utf8');
  for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
   const browser=await engine.launch(name==='chromium'?{args:['--no-sandbox']}:{});
   try{
    for(const width of [320,390,430])for(const theme of ['classic-white','liquid-glass','instagram-minimal-v3']){
     const page=await browser.newPage({viewport:{width,height:844}});
     try{
      await page.setContent(`<html data-theme="${theme}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body><main>${html}</main></body></html>`);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name}/${width}/${theme} overflow`);
      assert.equal(await page.locator('.day.planned').count(),3);
      assert.equal(await page.locator('.day.work').count(),1);
      assert.equal(await page.locator('.day.manual-rest').count(),1);
      const marker=await page.locator('.day.planned').first().evaluate(e=>{const css=getComputedStyle(e,'::after');return [css.backgroundColor,css.borderTopStyle,parseFloat(css.borderTopWidth)]});
      assert.equal(marker[0],'rgba(0, 0, 0, 0)');assert.equal(marker[1],'solid');assert(marker[2]>0);
      assert.equal(await page.getByRole('button',{name:'4 Aralık 2026 · Devam ediyor'}).getAttribute('aria-pressed'),'true');
     }finally{await page.close()}
    }
   }finally{await browser.close()}
   console.log(`${name}: 3 widths x 3 themes passed`);
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
