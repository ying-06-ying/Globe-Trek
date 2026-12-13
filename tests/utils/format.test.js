import { describe, it, expect } from 'vitest'
import { money, maskPhone, toQuery } from '../../utils/format.js'

describe('money（金额两位小数）', () => {
  it('整数与字符串数字', () => {
    expect(money(12)).toBe('12.00')
    expect(money('9.5')).toBe('9.50')
    expect(money(0)).toBe('0.00')
  })
  it('非法入参兜底 0.00', () => {
    expect(money(undefined)).toBe('0.00')
    expect(money('abc')).toBe('0.00')
    expect(money(null)).toBe('0.00')
  })
})

describe('maskPhone（手机号脱敏）', () => {
  it('11 位手机号 138****8000', () => {
    expect(maskPhone('13812348000')).toBe('138****8000')
  })
  it('非 11 位原样返回', () => {
    expect(maskPhone('123')).toBe('123')
    expect(maskPhone('')).toBe('')
    expect(maskPhone(null)).toBe('')
  })
})

describe('toQuery（查询串拼接，过滤空值）', () => {
  it('过滤空值拼接', () => {
    expect(toQuery({ page: 1, keyword: '' })).toBe('page=1')
    expect(toQuery({ a: 1, b: 'x' })).toBe('a=1&b=x')
    expect(toQuery({})).toBe('')
    expect(toQuery(null)).toBe('')
  })
})
