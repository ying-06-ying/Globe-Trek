/**
 * 批次1/2 人工冒烟自动化（Playwright + API mock）。
 * 登录/验证码接口 mock（收不了短信），其余 UI 行为真跑。
 * 用法：node .smoke/smoke.mjs（需 dev server 在 localhost:8080）
 */
import { chromium } from 'playwright'

const BASE = 'http://localhost:8080'
const results = []
const log = (name, pass, detail = '') => {
  results.push({ name, pass: !!pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`)
}

// ---- mock 状态 ----
let failProducts = false
const enc = (data) => JSON.stringify({ code: 0, message: '', data })

function apiResponse(url, method, authHeader) {
  const u = new URL(url)
  // 线上路径实测是 /__api__/mini/v1/...（代理 rewrite 加 /api），无 /api 段
  const path = u.pathname.replace('/__api__/mini/v1', '')
  const q = u.searchParams

  // 伪造的过期 token：受保护接口回 401 信封（/auth/* 除外——登录接口免鉴权，与真实后端一致）
  if (authHeader && authHeader.includes('expired-xxx') && !path.startsWith('/auth/')) {
    return { body: JSON.stringify({ code: 401, message: '登录已过期', data: null }) }
  }

  if (path === '/products' && method === 'GET') {
    if (failProducts) return { status: 500, body: JSON.stringify({ code: 500, message: '内部错误', data: null }) }
    const cat = q.get('category_id')
    const item =
      cat === '1' ? { id: 11, name: 'CAT-A-商品', price: '9.90', description: 'A', cover: '' }
      : cat === '2' ? { id: 22, name: 'CAT-B-商品', price: '8.80', description: 'B', cover: '' }
      : { id: 33, name: '默认-商品', price: '7.70', description: 'D', cover: '' }
    // 竞态测试：分类A 故意慢 600ms，分类B 快 80ms——旧响应晚到
    const delay = cat === '1' ? 600 : cat === '2' ? 80 : 0
    return { body: enc({ items: [item], total: 1 }), delay }
  }
  if (path === '/categories') return { body: enc({ items: [{ id: 1, name: '分类A' }, { id: 2, name: '分类B' }] }) }
  if (/^\/products\/\d+$/.test(path)) return { body: enc({ id: 1, name: '冒烟商品', price: '9.90', description: 'smoke', cover: '', stock: 9 }) }
  if (path === '/cart' && method === 'GET')
    return { body: enc({ items: [{ id: 7, product_id: 1, product_name: '冒烟商品', price: '9.90', quantity: 1, selected: true, valid: true, cover: '' }], total_quantity: 1 }) }
  if (path === '/cart/items' && method === 'POST') return { body: enc({ total_quantity: 2 }) }
  if (path === '/auth/send-sms') return { body: enc({}) }
  if (path === '/auth/login')
    return { body: enc({ token: 'smoke-token-abc', user: { id: 1, nickname: '冒烟用户', phone: '13800000000' }, is_new_user: false }) }
  if (path === '/orders')
    return { body: enc({ items: [{ id: 5, order_no: 'SMOKE-001', status: 'paid', item_count: 1, total_amount: '9.90', created_at: '2026-12-13' }], total: 1 }) }
  if (path === '/addresses')
    return {
      body: enc({
        items: [
          { id: 101, name: '冒烟甲', phone: '13800000000', detail: '地址甲路1号', is_default: true },
          { id: 102, name: '冒烟乙', phone: '13800000001', detail: '地址乙路2号', is_default: false },
        ],
      }),
    }
  if (path === '/user/profile') return { body: enc({ id: 1, nickname: '冒烟用户', phone: '138****0000' }) }
  return { body: enc({}) }
}

// 用系统 Edge 驱动，绕开 Playwright 自带 Chromium 的下载
const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext()
const page = await ctx.newPage()

page.on('pageerror', (e) => console.log('PAGEERROR |', e.message))

await page.route('**/__api__/**', async (route) => {
  const req = route.request()
  const r = apiResponse(req.url(), req.method(), req.headers()['authorization'] || '')
  if (r.delay) await new Promise((res) => setTimeout(res, r.delay))
  await route.fulfill({ status: r.status || 200, contentType: 'application/json', body: r.body })
})

const setToken = (t) => page.evaluate((v) => localStorage.setItem('mini_token', v), t)
async function goto(hashPath) {
  await page.goto(`${BASE}/#/${hashPath}`, { waitUntil: 'commit' })
}
async function doLogin() {
  // uni-app 的 placeholder 是独立 div，不在 input 属性上——按 uni-input 顺序定位
  await page.locator('uni-input input').nth(0).fill('13800000000')
  await page.locator('uni-input input').nth(1).fill('1234')
  await page.getByText('登录', { exact: true }).click()
}
const settle = (ms) => page.waitForTimeout(ms)

async function step(name, fn) {
  try {
    await fn()
  } catch (e) {
    log(name, false, '异常: ' + e.message.split('\n')[0])
  }
}

// ============ T1 · 401 回跳（普通页：购物车） ============
await step('T1', async () => {
  await page.goto(BASE, { waitUntil: 'commit' })
  await setToken('expired-xxx')
  await goto('pages/cart/cart')
  await page.waitForURL(/login/, { timeout: 8000 })
  const u = page.url()
  log('T1a 401→登录页且带 redirect', u.includes('pages/login/login') && u.includes('redirect='), u)
  // uni-h5 会把 reLaunch url 的 query 再编码一次（%252F），双解码还原
  log('T1b redirect 指向购物车', decodeURIComponent(decodeURIComponent(u)).includes('/pages/cart/cart'), '')
  await doLogin()
  await page.waitForURL(/#\/pages\/cart\//, { timeout: 8000 })
  // 断言只看路径部分（redirect 参数里也可能含页面名）
  const path1 = decodeURIComponent(decodeURIComponent(page.url().split('?')[0]))
  log('T1c 登录后回到购物车', path1.includes('/pages/cart/cart'), path1)
})

// ============ T2 · 401 回跳（tabBar 页：订单） ============
await step('T2', async () => {
  await setToken('expired-xxx')
  await goto('pages/order-list/order-list')
  await page.waitForURL(/login/, { timeout: 8000 })
  log('T2a 401(订单)→登录带 redirect', decodeURIComponent(decodeURIComponent(page.url())).includes('/pages/order-list/order-list'), page.url())
  await doLogin()
  await page.waitForURL(/#\/pages\/order-list\//, { timeout: 8000 })
  await settle(300)
  const path2 = decodeURIComponent(decodeURIComponent(page.url().split('?')[0]))
  log('T2b 登录后回订单页(tabBar)', path2.includes('/pages/order-list/order-list'), path2)
  await settle(500)
  log('T2c 订单状态文案(已支付)', (await page.getByText('已支付').count()) > 0, '')
})

// ============ T3 · 非法 redirect 落首页 ============
await step('T3', async () => {
  await page.goto(`${BASE}/#/pages/login/login?redirect=${encodeURIComponent('https://evil.com')}`, { waitUntil: 'commit' })
  await doLogin()
  // uni switchTab 首页的 URL 是 #/（不是 #/pages/index/index）
  await page.waitForURL(/(#\/$|pages\/index\/index)/, { timeout: 8000 })
  const u = page.url()
  log('T3a https://evil.com 被拒落首页', !u.includes('evil'), u)
  await settle(1600) // 等上一轮「登录成功」toast 消失再点
  await page.goto(`${BASE}/#/pages/login/login?redirect=${encodeURIComponent('//evil.com')}`, { waitUntil: 'commit' })
  await doLogin()
  await page.waitForURL(/(#\/$|pages\/index\/index)/, { timeout: 8000 })
  log('T3b //evil.com 被拒落首页', !page.url().includes('evil'), page.url())
})

// ============ T4 · 列表错误态 + 重试 ============
await step('T4', async () => {
  failProducts = true
  await goto('pages/product-list/product-list')
  await page.getByText('商品加载失败').waitFor({ timeout: 8000 })
  log('T4a 加载失败出错误态', true, '')
  failProducts = false
  await page.getByText('重新加载').click()
  await page.getByText('默认-商品').waitFor({ timeout: 8000 })
  log('T4b 重试恢复列表', true, '')
})

// ============ T5 · 筛选连点竞态（loadSeq） ============
await step('T5', async () => {
  await page.getByText('默认-商品').waitFor({ timeout: 8000 })
  await page.getByText('分类A', { exact: true }).click()
  await page.getByText('分类B', { exact: true }).click()
  await settle(1200) // 等分类A 的慢响应(600ms)也回来
  const hasB = await page.getByText('CAT-B-商品').count()
  const hasA = await page.getByText('CAT-A-商品').count()
  log('T5 连点后最终态=最后选择(旧响应不覆盖)', hasB > 0 && hasA === 0, `B:${hasB} A:${hasA}`)
})

// ============ B4 · 首页点商品进商详（openProductDetail） ============
await step('B4', async () => {
  await goto('pages/index/index')
  await page.getByText('默认-商品').first().waitFor({ timeout: 8000 })
  await page.getByText('默认-商品').first().click()
  await page.waitForURL(/product-detail/, { timeout: 5000 })
  log('B4 首页点商品→商详', page.url().includes('product-detail'), page.url())
})

// ============ T6/B1 · 商详加购 modal 可见 ============
await step('T6', async () => {
  await goto('pages/product-detail/product-detail?id=1')
  await page.getByText('冒烟商品').first().waitFor({ timeout: 8000 })
  await page.getByText('加入购物车', { exact: true }).click()
  await page.getByText('加入成功').waitFor({ timeout: 8000 })
  log('T6/B1 加购 modal「加入成功」可见', true, '')
})

// ============ T7/B2 · 结算防连点（同帧双击只进一次） ============
await step('T7', async () => {
  await goto('pages/cart/cart')
  await page.getByText('冒烟商品').first().waitFor({ timeout: 8000 })
  const before = await page.evaluate(() => history.length)
  const clicked = await page.evaluate(() => {
    const leaf = [...document.querySelectorAll('*')].filter((el) => el.children.length === 0 && /^去?结算/.test(el.textContent.trim()))
    if (!leaf.length) return 0
    leaf[0].click()
    leaf[0].click() // 同 tick 双击
    return leaf.length
  })
  if (!clicked) log('T7/B2 结算防连点', false, '找不到结算按钮')
  else {
    await settle(1000)
    const after = await page.evaluate(() => history.length)
    log('T7/B2 同帧双击只进一次结算', after - before === 1, `history delta=${after - before}`)
  }
})

await browser.close()

// ---- 汇总 ----
const fails = results.filter((r) => !r.pass)
console.log(`\n===== 冒烟汇总: ${results.length - fails.length}/${results.length} 通过 =====`)
if (fails.length) {
  console.log('失败项:')
  fails.forEach((f) => console.log('  -', f.name, f.detail))
  process.exit(1)
}
