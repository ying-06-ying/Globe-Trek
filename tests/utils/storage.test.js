import { describe, it, expect } from 'vitest'
import storage, { getSelectedAddressId, setSelectedAddressId, getToken, setToken, clearSession } from '../../utils/storage.js'

describe('storage · 地址记忆键（co_addr_id）', () => {
  it('写入统一落字符串：number id 不再与后端 string 失配', () => {
    setSelectedAddressId(123)
    expect(getSelectedAddressId()).toBe('123')
  })

  it('存储键值固定为 co_addr_id（兼容已存数据）', () => {
    setSelectedAddressId(5)
    expect(uni.setStorageSync).toHaveBeenCalledWith('co_addr_id', '5')
  })

  it('空值写入落空串，读取兜底空串', () => {
    setSelectedAddressId(null)
    expect(getSelectedAddressId()).toBe('')
    expect(getSelectedAddressId()).toBe('')
  })
})

describe('storage · 会话', () => {
  it('token 写读清', () => {
    setToken('t1')
    expect(getToken()).toBe('t1')
    clearSession()
    expect(getToken()).toBe('')
  })

  it('default 导出聚合完整', () => {
    for (const fn of ['getToken', 'setToken', 'getUser', 'setUser', 'clearSession', 'getSelectedAddressId', 'setSelectedAddressId']) {
      expect(typeof storage[fn]).toBe('function')
    }
  })
})
