/**
 * 统一请求封装（原 utils/request.js，wx.request -> uni.request）。
 *
 * 职责：
 *   1. 拼接后端 base url + /api/mini/v1 路由组；
 *   2. 附加身份与动态密钥头（X-Identity / X-Access-Key），由 utils/security.js 生成；
 *   3. 有会话 token 时附加 Authorization: Bearer <token>；
 *   4. 返回 Promise：业务 code === 0 时 resolve 后端 data，其余 reject；
 *      code === 401 / HTTP 401 时清空会话并跳转登录页。
 *
 * 所有页面与 api 模块都走这一个出口，服务器地址与安全策略只在 config/env.js 配置。
 */
import env from '../config/env.js'
import security from './security.js'
import storage from './storage.js'

const LOGIN_PAGE = '/pages/login/login'

/** 防止并发 401 时重复 reLaunch。 */
let reLaunching = false

/** 取当前页面路由（不同端字段不同，做兼容）。 */
function currentRoute() {
  try {
    const pages = getCurrentPages()
    const current = pages.length ? pages[pages.length - 1] : null
    if (!current) return ''
    return current.route || (current.$page && current.$page.path) || ''
  } catch (e) {
    return ''
  }
}

/** 丢弃过期会话并跳转登录页（携带站内回跳路径，登录成功后回原页）。 */
function redirectToLogin() {
  storage.clearSession()
  if (reLaunching) return
  const route = currentRoute()
  if (route === 'pages/login/login') return
  reLaunching = true
  let url = LOGIN_PAGE
  if (route && route.indexOf('pages/') === 0) {
    // 只带站内路径；strip 掉 query（currentRoute 如含查询串）
    const path = '/' + route.split('?')[0]
    url += '?redirect=' + encodeURIComponent(path)
  }
  uni.reLaunch({
    url,
    complete: () => {
      reLaunching = false
    },
  })
}

/**
 * 发起一次请求，resolve 后端信封中的 data。
 * @param {{url:string, method?:string, data?:object}} options
 */
function request(options) {
  const url = env.API_BASE_URL + env.API_PREFIX + options.url
  const accessKey = security.generateAccessKey()
  const token = storage.getToken()

  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'X-Identity': env.API_IDENTITY,
        'X-Access-Key': accessKey,
        // TODO(security): 发送前签名 / 加密载荷
        // 'X-Key-Sign': security.buildSign(accessKey, options.data),
        Authorization: token ? `Bearer ${token}` : '',
      },
      success(res) {
        const body = res.data
        // devServer 代理未生效时，/__api__/... 会返回 index.html（HTTP 200 的 HTML），
        // 这里识别出来，避免被当成空数据导致页面静默空白。
        if (typeof body === 'string' && body.trim().charAt(0) === '<') {
          reject({
            code: -1,
            message: '接口返回了非 JSON 内容（HTML），代理地址可能不可用（注意 vite.config.js 改了之后需重启）',
            url,
            data: body,
          })
          return
        }
        if (body && typeof body.code !== 'undefined') {
          if (body.code === 0) {
            resolve(body.data)
            return
          }
          if (body.code === 401) {
            redirectToLogin()
          }
          reject(body)
          return
        }
        if (res.statusCode === 401) {
          redirectToLogin()
          reject({ code: 401, message: '登录已过期，请重新登录', data: body })
          return
        }
        if (res.statusCode >= 400) {
          const detail = body && typeof body.detail === 'string' ? body.detail : ''
          reject({
            code: res.statusCode,
            message: detail || '请求失败，请稍后再试',
            data: body,
          })
          return
        }
        resolve(body)
      },
      fail(err) {
        // 带上实际请求地址：真机 / 浏览器排查时一眼能看出打到了哪里
        reject({
          code: -1,
          message: (err && err.errMsg) || '网络请求失败',
          url,
        })
      },
    })
  })
}

export { request }
export default { request }
