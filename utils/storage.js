/**
 * 本地会话存储（原 utils/storage.js）。
 * wx.*StorageSync -> uni.*StorageSync，API 同名同签名，App / H5 / 小程序通用。
 * mini 命名空间与后台管理端完全隔离。
 */
const TOKEN_KEY = 'mini_token'
const USER_KEY = 'mini_user'
const ADDRESS_SELECTED_KEY = 'co_addr_id'

export function getToken() {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

export function setToken(token) {
  uni.setStorageSync(TOKEN_KEY, token)
}

export function getUser() {
  return uni.getStorageSync(USER_KEY) || null
}

export function setUser(user) {
  uni.setStorageSync(USER_KEY, user)
}

export function clearSession() {
  uni.removeStorageSync(TOKEN_KEY)
  uni.removeStorageSync(USER_KEY)
}

/** 结算页记住的收货地址 id（address-list select / address-edit 写入，checkout 读取）。 */
export function getSelectedAddressId() {
  return uni.getStorageSync(ADDRESS_SELECTED_KEY) || ''
}

export function setSelectedAddressId(id) {
  // 统一落字符串：后端 id 可能是 number，页面里 find 的严格相等会因 number/string 混用静默失配
  uni.setStorageSync(ADDRESS_SELECTED_KEY, id == null ? '' : String(id))
}

export default {
  getToken,
  setToken,
  getUser,
  setUser,
  clearSession,
  getSelectedAddressId,
  setSelectedAddressId,
}
