import { describe, it, expect, beforeEach, vi } from 'vitest'
import { request } from '../../utils/request.js'

// request.js 的 401 流程依赖 getCurrentPages 判当前页（不同端字段兼容），测试里桩掉
function setRoute(route) {
  globalThis.getCurrentPages = () => (route ? [{ route }] : [])
}

describe('request · 信封契约', () => {
  beforeEach(() => {
    setRoute('pages/index/index')
    // reLaunching 模块级标志依赖 reLaunch.complete 复位，桩成立即回调
    uni.reLaunch.mockImplementation((o) => o.complete && o.complete())
  })

  it('code===0 resolve 信封里的 data', async () => {
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 0, message: '', data: { items: [1] } } }))
    await expect(request({ url: '/products' })).resolves.toEqual({ items: [1] })
  })

  it('code!==0/401 reject 整个 body', async () => {
    const body = { code: 500, message: '内部错误', data: null }
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: body }))
    await expect(request({ url: '/products' })).rejects.toMatchObject({ code: 500, message: '内部错误' })
  })

  it('HTTP>=400 reject 带 detail 文案', async () => {
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 502, data: { detail: '网关不可用' } }))
    await expect(request({ url: '/products' })).rejects.toMatchObject({ message: '网关不可用' })
  })

  it('网络 fail：errMsg 归一进 message 并带 url', async () => {
    uni.request.mockImplementation((cfg) => cfg.fail({ errMsg: 'request:fail timeout' }))
    await expect(request({ url: '/products' })).rejects.toMatchObject({
      code: -1,
      message: 'request:fail timeout',
    })
  })

  it('HTML 兜底识别（代理失效场景）', async () => {
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: '<!DOCTYPE html><html></html>' }))
    await expect(request({ url: '/products' })).rejects.toMatchObject({ code: -1, message: expect.stringContaining('非 JSON') })
  })

  it('header 三件套：X-Identity / X-Access-Key / Bearer token', async () => {
    uni.setStorageSync('mini_token', 'tok-1')
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 0, data: {} } }))
    await request({ url: '/cart', method: 'GET' })
    const header = uni.request.mock.calls[0][0].header
    expect(header['X-Identity']).toBeTruthy()
    expect(header['X-Access-Key']).toBeTruthy()
    expect(header.Authorization).toBe('Bearer tok-1')
  })
})

describe('request · 401 流程（清会话 + 跳登录带 redirect）', () => {
  beforeEach(() => {
    uni.reLaunch.mockImplementation((o) => o.complete && o.complete())
  })

  it('业务 code=401：清会话并 reLaunch 登录页，redirect 指向当前站内页', async () => {
    setRoute('pages/cart/cart')
    uni.setStorageSync('mini_token', 'expired')
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 401, message: '登录已过期', data: null } }))

    await expect(request({ url: '/cart' })).rejects.toMatchObject({ code: 401 })
    expect(uni.getStorageSync('mini_token')).toBe('') // 会话已清
    expect(uni.reLaunch).toHaveBeenCalledTimes(1)
    const url = uni.reLaunch.mock.calls[0][0].url
    expect(url).toContain('/pages/login/login')
    expect(decodeURIComponent(url)).toContain('redirect=/pages/cart/cart')
  })

  it('HTTP 401 同样跳登录并 reject 带过期文案', async () => {
    setRoute('pages/order-list/order-list')
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 401, data: {} }))
    await expect(request({ url: '/orders' })).rejects.toMatchObject({ code: 401, message: '登录已过期，请重新登录' })
    expect(decodeURIComponent(uni.reLaunch.mock.calls[0][0].url)).toContain('redirect=/pages/order-list/order-list')
  })

  it('redirect 只拼站内 pages/ 路径（strip query）', async () => {
    setRoute('pages/cart/cart?mode=cart')
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 401, data: null } }))
    await request({ url: '/cart' }).catch(() => {})
    const url = decodeURIComponent(uni.reLaunch.mock.calls[0][0].url)
    expect(url).toContain('redirect=/pages/cart/cart')
    expect(url).not.toContain('mode=cart')
  })

  it('当前页是登录页时不重复跳', async () => {
    setRoute('pages/login/login')
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 401, data: null } }))
    await request({ url: '/cart' }).catch(() => {})
    expect(uni.reLaunch).not.toHaveBeenCalled()
  })

  it('并发 401 只跳一次（reLaunching 防抖）', async () => {
    setRoute('pages/cart/cart')
    // 本例里 reLaunch 不回调 complete，防抖标志保持 true，第二次 401 应被吞掉
    uni.reLaunch.mockImplementation(() => {})
    uni.request.mockImplementation((cfg) => cfg.success({ statusCode: 200, data: { code: 401, data: null } }))
    await Promise.all([request({ url: '/cart' }).catch(() => {}), request({ url: '/orders' }).catch(() => {})])
    expect(uni.reLaunch).toHaveBeenCalledTimes(1)
  })
})
