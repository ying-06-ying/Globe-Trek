/**
 * 登录回跳 redirect 校验（从 pages/login/login.vue 提取，供单测覆盖）。
 *
 * 仅接受站内 `/pages/` 路径，防开放跳转（open redirect）；
 * 契约见 quality-guidelines.md「测试规范」覆盖矩阵——401 回跳 redirect 仅收 pages/ 路径。
 */

/**
 * 校验并归一登录回跳地址。
 * @param {string} value URL 编码前/后的候选地址
 * @returns {string} 合法的站内路径，非法/畸形/为空一律返回 ''
 */
export function safeRedirect(value) {
  let url = value || ''
  try {
    url = decodeURIComponent(url)
  } catch (e) {
    return '' // 畸形编码（如 '%'）宁严勿松，落默认页
  }
  return /^\/pages\/[A-Za-z0-9_\-/]+$/.test(url) ? url : ''
}
