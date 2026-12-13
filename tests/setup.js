/**
 * 测试全局桩：uni.* 不打真实网络/存储，断言调用参数（quality-guidelines「测试规范」）。
 * 每个用例前自动清空存储桩与调用记录。
 */
import { vi, beforeEach } from 'vitest'

const store = new Map()
globalThis.__uniStore = store

globalThis.uni = {
  getStorageSync: vi.fn((k) => (store.has(k) ? store.get(k) : '')),
  setStorageSync: vi.fn((k, v) => store.set(k, v)),
  removeStorageSync: vi.fn((k) => store.delete(k)),
  navigateTo: vi.fn(),
  redirectTo: vi.fn(),
  switchTab: vi.fn(),
  reLaunch: vi.fn(),
  showToast: vi.fn(),
  showModal: vi.fn(),
  request: vi.fn(),
}

beforeEach(() => {
  store.clear()
  for (const fn of Object.values(globalThis.uni)) {
    if (fn && typeof fn.mockClear === 'function') fn.mockClear()
  }
})
