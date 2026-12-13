/**
 * 通用展示格式化（从 cart / checkout / user / profile-edit 中提取的重复逻辑）。
 */

/** 金额：统一保留两位小数的字符串。 */
export function money(value) {
  const n = Number(value) || 0
  return n.toFixed(2)
}

/** 手机号脱敏：138****8000。 */
export function maskPhone(phone) {
  const value = String(phone || '')
  if (value.length !== 11) return value
  return `${value.slice(0, 3)}****${value.slice(7)}`
}

/** 把查询对象拼成 query string（过滤空值）。 */
export function toQuery(query) {
  const q = query || {}
  return Object.keys(q)
    .filter((k) => q[k] !== undefined && q[k] !== null && q[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(q[k])}`)
    .join('&')
}

export default {
  money,
  maskPhone,
  toQuery,
}
