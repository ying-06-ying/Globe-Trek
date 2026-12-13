/**
 * 用户端鉴权接口 - 手机号 + 短信验证码登录 / 隐式注册。
 * 登录不使用微信授权：手机号即账号。
 */
import { request } from '../utils/request.js'

/**
 * 发送短信验证码。
 * @param {{phone: string}} payload
 */
export function sendSms(payload) {
  return request({ url: '/auth/send-sms', method: 'POST', data: payload })
}

/**
 * 手机号 + 验证码登录（未注册手机号自动创建账户）。
 * @param {{phone: string, code: string, nickname?: string, avatar_url?: string}} payload
 */
export function login(payload) {
  return request({ url: '/auth/login', method: 'POST', data: payload })
}

/** 退出登录并吊销当前 token。 */
export function logout() {
  return request({ url: '/auth/logout', method: 'POST' })
}

/**
 * 注册（原项目 register 页面调用；接口在骨架阶段为占位，后端未实现时返回错误由页面提示）。
 * @param {{code?: string, nickname?: string}} payload
 */
export function register(payload) {
  return request({ url: '/auth/register', method: 'POST', data: payload })
}

export default {
  sendSms,
  login,
  logout,
  register,
}
