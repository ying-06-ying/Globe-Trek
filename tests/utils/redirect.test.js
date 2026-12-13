import { describe, it, expect } from 'vitest'
import { safeRedirect } from '../../utils/redirect.js'

describe('safeRedirect（登录回跳校验，防开放跳转）', () => {
  it('接受站内 pages 路径', () => {
    expect(safeRedirect('/pages/cart/cart')).toBe('/pages/cart/cart')
    expect(safeRedirect('/pages/order-list/order-list')).toBe('/pages/order-list/order-list')
    expect(safeRedirect('/pages/product-detail/product-detail')).toBe('/pages/product-detail/product-detail')
  })

  it('URL 编码的站内路径解码后放行', () => {
    expect(safeRedirect(encodeURIComponent('/pages/cart/cart'))).toBe('/pages/cart/cart')
  })

  it('拒绝外站与协议相对地址', () => {
    expect(safeRedirect('https://evil.com')).toBe('')
    expect(safeRedirect('http://evil.com')).toBe('')
    expect(safeRedirect('//evil.com')).toBe('')
    expect(safeRedirect('javascript:alert(1)')).toBe('')
  })

  it('拒绝带查询/锚点/点段/非 pages 前缀的拼接串', () => {
    expect(safeRedirect('/pages/foo?x=1')).toBe('')
    expect(safeRedirect('/pages/foo#x')).toBe('')
    expect(safeRedirect('/pages/../../x')).toBe('')
    expect(safeRedirect('pages/foo')).toBe('')
    expect(safeRedirect('/static/x')).toBe('')
  })

  it('空值与畸形编码返回空串（不抛异常）', () => {
    expect(safeRedirect('')).toBe('')
    expect(safeRedirect(null)).toBe('')
    expect(safeRedirect(undefined)).toBe('')
    expect(safeRedirect('%')).toBe('') // decodeURIComponent 会抛 URIError
    expect(safeRedirect('%E0%A4%A')).toBe('')
  })
})
