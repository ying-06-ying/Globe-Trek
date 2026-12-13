/**
 * 运行时环境配置（原 mini-program/config/env.js）。
 *
 * uni-app 中 .env 只在 CLI（vite）构建时注入，HBuilderX 直接运行/打包时
 * 以本文件为唯一数据源，和原小程序保持一致的维护方式：改这里即可。
 *
 * 所有后端地址 / 安全相关配置集中在此，页面与 api 中不允许内联服务器地址。
 */

// 线上/真机使用的后端域名
const REMOTE_ORIGIN = 'https://www.ppokdss.top'

/** uni.getSystemInfoSync().uniPlatform 里代表 H5 的取值。 */
const H5_PLATFORMS = ['h5', 'web']

/**
 * 取 uni 运行时的平台标识（'app' / 'h5' / 'web' / 'mp-weixin' ...）。
 * 这是最可靠的判据，取不到时返回空字符串，交给下面的运行时特征兜底。
 */
function runtimePlatform() {
  try {
    if (typeof uni !== 'undefined' && typeof uni.getSystemInfoSync === 'function') {
      const info = uni.getSystemInfoSync()
      if (info && info.uniPlatform) return info.uniPlatform
    }
  } catch (e) {
    // 运行时尚未初始化，走兜底判定
  }
  return ''
}

/**
 * 页面是否由本地 Vite 开发服务器提供 —— 只有它才带 /__api__ 代理。
 *
 * 必须排除 App 的 WebView：Android 是 file://.../__uniappview.html，
 * iOS 是 http://localhost:端口/__uniappview.html。后者主机名也是 localhost，
 * 只按主机名判断会把 App 误判成开发服务器，请求就会打到不存在的 /__api__ 上。
 */
function isDevServerOrigin() {
  if (typeof window === 'undefined') return false
  const loc = window.location
  if (!loc) return false
  if (loc.protocol === 'file:') return false
  if (/__uniappview\.html/.test(loc.pathname || '')) return false
  if (typeof window.plus !== 'undefined') return false

  const host = loc.hostname
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^192\.168\./.test(host) ||
    /^10\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  )
}

/**
 * 是否走 H5 开发代理。
 * 平台标识可用时以它为准（App / 小程序一律直连正式域名，二者都没有跨域限制）；
 * 取不到时才退化为「浏览器 + 开发服务器主机」的双重判定。
 */
function detectDevProxy() {
  const platform = runtimePlatform()
  if (platform) return H5_PLATFORMS.indexOf(platform) > -1 && isDevServerOrigin()
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    isDevServerOrigin()
  )
}

const useDevProxy = detectDevProxy()

// 用同源绝对地址（http://localhost:8080/__api__）而不是相对路径 /__api__：
// 相对路径在部分 uni.request 实现里不保证可用，绝对同源地址则一定可行，
// 且仍然是同源请求，不会产生 CORS 预检。
const DEV_PROXY_BASE = useDevProxy ? window.location.origin + '/__api__' : ''

export default {
  // 后端基础地址。开发阶段可改为局域网 IP / 本地端口；生产使用正式域名。
  API_BASE_URL: useDevProxy ? DEV_PROXY_BASE : REMOTE_ORIGIN,

  // 用户端（mini）路由组前缀
  // 走代理时 /__api__ 已被重写为 /api，故这里省掉 /api
  API_PREFIX: useDevProxy ? '/mini/v1' : '/api/mini/v1',

  // 每次请求声明的身份头 X-Identity（与后台管理端隔离）
  API_IDENTITY: 'mini',

  // 与后端协商的加密算法（骨架占位）
  API_ENCRYPT_ALGO: 'AES-256-GCM',

  // 图片等静态资源的绝对源站：始终用线上域名，不受 H5 代理前缀影响
  ASSET_ORIGIN: REMOTE_ORIGIN,
}
