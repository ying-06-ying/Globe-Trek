/**
 * 公开设置接口（无需登录）。
 */
import { request } from '../utils/request.js'

/**
 * 联系客服信息（后台 系统设置 → 联系客服管理）。
 * @returns {Promise<{phone: string, hours: string}>}
 */
export function fetchContact() {
  return request({ url: '/settings/contact', method: 'GET' }).then((data) => {
    const d = data || {}
    return d.contact || { phone: '', hours: '' }
  })
}

/**
 * 关于我们文案（后台 系统设置 → 店铺基础设置 / 关于我们管理）。
 * @returns {Promise<{shop_name: string, content: string}>}
 */
export function fetchAbout() {
  return request({ url: '/settings/about', method: 'GET' }).then((data) => {
    const d = data || {}
    return d.about || { shop_name: '', content: '' }
  })
}

export default {
  fetchContact,
  fetchAbout,
}
