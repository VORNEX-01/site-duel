import { chromium } from 'playwright'
const baseUrl=process.env.SITE_DUEL_QA_URL || 'https://site-duel.pages.dev'
const apiUrl=process.env.SITE_DUEL_API_URL || 'https://site-duel.ethiodeploy.xyz'
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'})
 await page.locator('input[aria-label="Your website URL"]').fill('https://example.com')
 await page.locator('input[aria-label="Rival website URL"]').fill('https://www.google.com')
 await page.locator('.third-link').click()
 await page.locator('input[aria-label="Third website URL"]').fill('https://www.wikipedia.org')
 await page.locator('.public-opt-in input').check()
 const create=page.waitForResponse(r=>r.url().includes('/api/jobs/')&&r.request().method()==='POST',{timeout:30000})
 await page.locator('.start-button').click()
 const response=await create
 if(response.status()!==202)throw new Error('Job POST expected 202')
 await page.waitForSelector('.results-section',{timeout:120000})
 if(await page.locator('.score-tile').count()!==3)throw new Error('Three-site scoreboard not rendered')
 if(await page.locator('.triple-podium').count()!==1)throw new Error('Triple Threat podium missing')
 const result=JSON.parse(await page.evaluate(()=>localStorage.getItem('site-duel-last-result')))
 const saved=await page.request.get(apiUrl+'/api/duels/'+result.slug+'/')
 const payload=await saved.json()
 if(payload.third===null)throw new Error('Third audit missing in persisted result')
 const board=await page.request.get(apiUrl+'/api/leaderboard/')
 const entries=await board.json()
 if(!entries.some(item=>item.slug===result.slug))throw new Error('Opt-in public duel absent from upset leaderboard')
 const events=await page.request.get(apiUrl+'/api/jobs/'+(await response.json()).id+'/events/')
 const stream=await events.text()
 if(!stream.includes('event: progress')||!stream.includes('event: done'))throw new Error('SSE progress/completion events missing')
 await page.screenshot({path:'../docs/screenshots/triple-threat.png',fullPage:true,animations:'disabled'})
 console.log(JSON.stringify({test:'Triple Threat + opt-in public upset leaderboard + persisted job SSE',jobStatus:response.status(),scoreTiles:3,podium:true,publicOptIn:true,leaderboardEntry:true,sseProgress:stream.includes('event: progress'),sseDone:stream.includes('event: done'),scores:[result.you.score,result.rival.score,result.third.score],winner:result.winner,result:'PASS'},null,2))
}finally{await browser.close()}
