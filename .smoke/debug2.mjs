import { chromium } from 'playwright'

const BASE = 'http://localhost:8080'
const enc = (data) => JSON.stringify({ code: 0, message: '', data })
let failProducts = false

function apiResponse(url, method, authHeader) {
  const u = new URL(url)
  const path = u.pathname.replace('/__api__/api/mini/v1', '')
  if (authHeader && authHeader.includes('expired-xxx') && !path.startsWith('/auth/')) return { body: JSON.stringify({ code: 401, message: '登录已过期', data: null }) }
  if (path === '/products') {
    if (failProducts) return { status: 500, body: JSON.stringify({ code: 500, message: '内部错误', data: null }) }
    return { body: enc({ items: [{ id: 33, name: '默认-商品', price: '7.70', description: 'D', cover: '' }], total: 1 }) }
  }
  if (path === '/categories') return { body: enc({ items: [{ id: 1, name: '分类A' }, { id: 2, name: '分类B' }] }) }
  if (path === '/orders') return { body: enc({ items: [{ id: 5, order_no: 'SMOKE-001', status: 'paid', item_count: 1, total_amount: '9.90', created_at: '2026-12-13' }], total: 1 }) }
  if (path === '/auth/login') return { body: enc({ token: 'smoke-token-abc', user: { id: 1, nickname: '冒烟用户' }, is_new_user: false }) }
  return { body: enc({}) }
}

const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage()
p.on('pageerror', (e) => console.log('PAGEERROR |', e.message))
p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE-ERR |', m.text().slice(0, 150)) })
await p.route('**/__api__/**', async (route) => {
  const req = route.request()
  const r = apiResponse(req.url(), req.method(), req.headers()['authorization'] || '')
  await route.fulfill({ status: r.status || 200, contentType: 'application/json', body: r.body })
})

const dump = async (tag) => {
  await p.waitForTimeout(1500)
  console.log(`--- ${tag} ---`)
  console.log('URL:', p.url())
  console.log('TEXT:', JSON.stringify((await p.evaluate(() => document.body.innerText)).slice(0, 250)))
}

// A) T3：非法 redirect
await p.goto(`${BASE}/#/pages/login/login?redirect=${encodeURIComponent('https://evil.com')}`, { waitUntil: 'commit' })
await p.waitForTimeout(1500)
await p.locator('uni-input input').nth(0).fill('13800000000')
await p.locator('uni-input input').nth(1).fill('1234')
await p.getByText('登录', { exact: true }).click()
await dump('T3 登录后(期望 index)')

// B) T4：列表错误态
failProducts = true
await p.goto(`${BASE}/#/pages/product-list/product-list`, { waitUntil: 'commit' })
await dump('T4 期望 商品加载失败')

// C) T2c：订单状态文案
failProducts = false
await p.goto(`${BASE}/#/pages/order-list/order-list`, { waitUntil: 'commit' })
await dump('T2c 期望 已支付')

await b.close()
