/**
 * 学校 / 区域接口 - 地址选择器可选项。
 */
import { request } from '../utils/request.js'

/** 启用的学校区域（所在学校，需登录）。 */
export function fetchSchools() {
  return request({ url: '/schools', method: 'GET' }).then((d) => {
    const data = d || {}
    return { items: data.items || [] }
  })
}

export default {
  fetchSchools,
}
