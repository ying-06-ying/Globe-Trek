/**
 * 本地会话存储（原 utils/storage.js）。
 * wx.*StorageSync -> uni.*StorageSync，API 同名同签名，App / H5 / 小程序通用。
 * mini 命名空间与后台管理端完全隔离。
 */
const TOKEN_KEY = 'mini_token'
const USER_KEY = 'mini_user'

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

export default {
  getToken,
  setToken,
  getUser,
  setUser,
  clearSession,
}
