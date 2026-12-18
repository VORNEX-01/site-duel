import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
const baseUrl=process.env.SITE_DUEL_QA_URL || 'https://site-duel.pages.dev'
const apiUrl=process.env.SITE_DUEL_API_URL || 'https://site-duel.ethiodeploy.xyz'
const out=path.resolve(process.cwd(),'..','docs','screenshots')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox']})
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}})
  const errors=[]
  const apiRequests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('request',req=>{if(req.url().includes('/api/jobs/')||req.url().includes('/health/'))apiRequests.push(req.url())})
  await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:30000})
  await page.waitForSelector('.start-button')
  await page.waitForSelector('.arena-3d canvas',{timeout:15000})
  await page.screenshot({path:path.join(out,'landing-1440.png'),fullPage:true,animations:'disabled'})
  await page.keyboard.press('Control+k')
  await page.waitForSelector('.command-palette')
  await page.keyboard.press('Escape')
  await page.locator('input[aria-label="Your website URL"]').fill('https://example.com')
  await page.locator('input[aria-label="Rival website URL"]').fill('https://www.google.com')
  const jobResponse=page.waitForResponse(r=>r.url().includes('/api/jobs/')&&r.request().method()==='POST',{timeout:30000})
  await page.locator('.start-button').click()
  const job=await jobResponse
  if(job.status()!==202)throw new Error('Job API expected 202, got '+job.status())
  await page.waitForSelector('.weighin-overlay',{timeout:5000})
  await page.waitForFunction(()=>document.querySelector('.weighin-log p span')?.textContent?.match(/PASS|FLAG/),null,{timeout:15000})
  await page.screenshot({path:path.join(out,'weigh-in-desktop.png'),fullPage:true,animations:'disabled'})
  await page.waitForSelector('.results-section',{timeout:120000})
  await page.screenshot({path:path.join(out,'result-desktop.png'),fullPage:true,animations:'disabled'})
  await page.waitForFunction(()=>/WINS|DEAD HEAT/.test(document.querySelector('.results-heading h2')?.textContent||''),null,{timeout:15000})
  const result=JSON.parse(await page.evaluate(()=>localStorage.getItem('site-duel-last-result')||'null'))
  if(!result||result.you.rounds.length!==5||result.rival.rounds.length!==5)throw new Error('Result contract missing five scored rounds.')
  await page.locator('.text-button').filter({hasText:'OPEN EVIDENCE DRAWER'}).click()
  await page.waitForSelector('.evidence-drawer')
  await page.screenshot({path:path.join(out,'evidence-drawer.png'),fullPage:true,animations:'disabled'})
  await page.locator('#win-plan').scrollIntoViewIfNeeded()
  await page.screenshot({path:path.join(out,'win-plan.png'),fullPage:true,animations:'disabled'})
  const exports={}
  for(const [route,key] of [['og.png','image/png'],['report.pdf','application/pdf'],['badge.svg','image/svg+xml']]){
    const response=await page.request.get(apiUrl+'/api/duels/'+result.slug+'/'+route)
    exports[route]={status:response.status(),type:response.headers()['content-type']}
    if(response.status()!==200||!response.headers()['content-type'].includes(key))throw new Error('Export failed '+route)
  }
  const bgChecks=await page.evaluate(()=>{
    const selectors=['.cost-intro h2','.meter-output strong','.round-card h3','.round-pin > strong']
    return selectors.map(selector=>{const el=document.querySelector(selector);return {selector,background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}})
  })
  if(bgChecks.some(x=>x.background==='rgb(0, 0, 0)'))throw new Error('Unexpected black solid background detected on headline/card text.')
  await page.locator('.theme-toggle').click()
  await page.waitForTimeout(100)
  const darkBgChecks=await page.evaluate(()=>['.cost-intro h2','.meter-output strong','.round-card h3','.round-pin > strong'].map(selector=>{const el=document.querySelector(selector);return {selector,background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}}))
  if(darkBgChecks.some(x=>x.background==='rgb(0, 0, 0)'))throw new Error('Unexpected black solid background detected in dark theme result UI.')
  const health=await page.request.get(apiUrl+'/health/')
  if(health.status()!==200)throw new Error('health check failed '+health.status())
  const corsResponse=await page.request.get(apiUrl+'/health/',{headers:{Origin:new URL(baseUrl).origin}})
  const cors={status:corsResponse.status(),allowOrigin:corsResponse.headers()['access-control-allow-origin'] || null}
  if(cors.status!==200||!(cors.allowOrigin==='*'||cors.allowOrigin===new URL(baseUrl).origin))throw new Error('CORS origin mismatch: '+JSON.stringify(cors))
  await page.screenshot({path:path.join(out,'landing-1440-dark.png'),fullPage:true,animations:'disabled'})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('.arena-svg')
  const report={health:health.status(),jobHttp:job.status(),slug:result.slug,winner:result.winner,scores:{you:result.you.score,rival:result.rival.score},rounds:{you:result.you.rounds.map(x=>x.score),rival:result.rival.rounds.map(x=>x.score)},progressEvents:result.you.findings.length+result.rival.findings.length,exports,bgChecks,darkBgChecks,cors,apiRequests,reducedMotionSvgFallback:await page.locator('.arena-svg').count()>0,consoleErrors:errors}
  await writeFile(path.join(out,'final-functional-qa.json'),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report,null,2))
}finally{await browser.close()}
