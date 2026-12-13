import { describe, it, expect, vi, beforeEach } from 'vitest'
import { unwrapEmitPayload, openProductDetail } from '../../utils/event.js'

describe('unwrapEmitPayload（组件 emit 载荷跨端解包）', () => {
  it('H5 形态：载荷即对象，原样返回', () => {
    const e = { product: { id: 1 } }
    expect(unwrapEmitPayload(e)).toBe(e)
  })

  it('小程序形态：triggerEvent 外包一层 detail，解出内层', () => {
    const inner = { product: { id: 2 } }
    expect(unwrapEmitPayload({ detail: inner })).toBe(inner)
  })

  it('空值/畸形入参返回空对象', () => {
    expect(unwrapEmitPayload(null)).toEqual({})
    expect(unwrapEmitPayload(undefined)).toEqual({})
    expect(unwrapEmitPayload({})).toEqual({})
    expect(unwrapEmitPayload({ detail: null })).toEqual({})
  })
})

describe('openProductDetail（商品卡点击 → 商详）', () => {
  beforeEach(() => uni.navigateTo.mockClear())

  it('有 product.id 时跳商详', () => {
    openProductDetail({ product: { id: 42 } })
    expect(uni.navigateTo).toHaveBeenCalledTimes(1)
    expect(uni.navigateTo.mock.calls[0][0].url).toBe('/pages/product-detail/product-detail?id=42')
  })

  it('小程序 detail 形态同样可跳', () => {
    openProductDetail({ detail: { product: { id: 7 } } })
    expect(uni.navigateTo.mock.calls[0][0].url).toContain('id=7')
  })

  it('无 product.id 时静默忽略', () => {
    openProductDetail({ product: {} })
    openProductDetail(null)
    expect(uni.navigateTo).not.toHaveBeenCalled()
  })
})
