import { chromium } from 'playwright'
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox']})
try{
 const page=await browser.newPage()
 let calls=0
 await page.route('**/api/leaderboard/',async route=>{
  calls+=1
  if(calls===1)await route.fulfill({status:502,contentType:'text/html',body:'<html><body>cold start gateway</body></html>'})
  else await route.fulfill({status:200,contentType:'application/json',body:'[]'})
 })
 await page.goto('http://127.0.0.1:5173',{waitUntil:'domcontentloaded',timeout:30000})
 await page.waitForTimeout(2500)
 if(calls<2)throw new Error('Expected HTML 502 retry; observed '+calls+' calls')
 console.log(JSON.stringify({test:'fetch retry handles non-JSON HTML gateway error',firstResponse:'502 text/html',retryResponse:'200 application/json',calls,reactDevStrictModeExtraRequest:calls>2,result:'PASS'}))
}finally{await browser.close()}
