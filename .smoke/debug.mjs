import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage()
await p.goto('http://localhost:8080/#/pages/login/login', { waitUntil: 'commit' })
await p.waitForTimeout(3000)
console.log('URL:', p.url())
console.log(
  'inputs:',
  JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('input')].map((i) => ({ ph: i.placeholder, visible: !!i.offsetParent, cls: i.className, type: i.type }))))
)
console.log('uni-input count:', await p.evaluate(() => document.querySelectorAll('uni-input').length))
console.log('body text sample:', JSON.stringify((await p.evaluate(() => document.body.innerText)).slice(0, 300)))
await p.screenshot({ path: '.smoke/debug.png', fullPage: true })
await b.close()
