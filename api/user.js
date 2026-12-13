/**
 * 个人中心接口。
 */
import { request } from '../utils/request.js'

/** 我的资料 + 计数。 */
export function fetchProfile() {
  return request({ url: '/user/profile', method: 'GET' })
}

/**
 * 更新昵称 / 头像 / 性别。
 * @param {{nickname?: string, avatar_url?: string, gender?: number}} payload
 */
export function updateProfile(payload) {
  return request({ url: '/user/profile', method: 'PUT', data: payload })
}

/**
 * 绑定 / 更换手机号（短信校验）。
 * @param {{phone: string, code: string, old_code?: string}} payload
 */
export function bindPhone(payload) {
  return request({ url: '/user/bind-phone', method: 'POST', data: payload })
}

export default {
  fetchProfile,
  updateProfile,
  bindPhone,
}
