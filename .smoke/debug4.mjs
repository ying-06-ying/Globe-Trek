import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage()
await p.route('**/__api__/**', async (route) => {
  const u = new URL(route.request().url())
  console.log('PATH |', u.pathname)
  await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 0, message: '', data: { token: 'TOK-XYZ', user: {}, is_new_user: false } }) })
})
await p.goto('http://localhost:8080/#/pages/login/login', { waitUntil: 'commit' })
await p.waitForTimeout(1500)
const probe = await p.evaluate(() => {
  uni.setStorageSync('probe_key', 'PROBE-VAL')
  const keys = []
  for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i))
  return {
    viaUni: uni.getStorageSync('probe_key'),
    rawLS: localStorage.getItem('probe_key'),
    lsKeys: keys,
    rawToken: localStorage.getItem('mini_token'),
    viaUniToken: uni.getStorageSync('mini_token'),
  }
})
console.log('STORAGE |', JSON.stringify(probe))
await p.locator('uni-input input').nth(0).fill('13800000000')
await p.locator('uni-input input').nth(1).fill('1234')
await p.getByText('登录', { exact: true }).click()
await p.waitForTimeout(1500)
console.log('AFTER LOGIN |', JSON.stringify(await p.evaluate(() => ({
  raw: localStorage.getItem('mini_token'),
  uni: uni.getStorageSync('mini_token'),
}))))
await b.close()
