import { chromium } from 'playwright'
import path from 'node:path'
const baseUrl=process.env.SITE_DUEL_QA_URL || 'https://site-duel.pages.dev'
const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:375,height:812},deviceScaleFactor:1})
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('.arena-svg')
 await page.locator('.arena-svg').screenshot({path:path.resolve(process.cwd(),'..','docs','screenshots','mobile-2d-arena.png')})
 console.log('Captured final 375px SVG arena fallback.')
}finally{await browser.close()}
