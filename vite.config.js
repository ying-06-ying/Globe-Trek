import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

/**
 * HBuilderX 5.26（vue3 vite 模式）只读取本 vite.config.js，不会合并
 * manifest.json -> h5.devServer.proxy，因此跨域代理必须写在这里。
 *
 * /__api__ -> https://www.ppokdss.top/api/mini/v1/...  由 config/env.js 配合
 *   （H5 dev 时 base 改为 /__api__，prefix 改为 /mini/v1）。
 *
 * 用 Vite 5 推荐的 `rewrite` 函数而不是 `pathRewrite` 对象：实测在 HBuilderX
 * 内置的 http-proxy 版本里，`pathRewrite: { '^/__api__': '/api' }` 不会被应用，
 * 请求路径会原样发到目标主机，导致 nginx 把 /__api__/* 回退到管理后台 SPA。
 *
 * ⚠️ 不能用 /api 作为代理前缀：项目根目录有 api/ 源码目录，Vite 对 /api/xxx
 *   的模块请求会被代理拦截，导致首页报
 *   "Failed to fetch dynamically imported module"。
 *
 * 路径故意用 /__api__ 这种少见的写法：浏览器可能曾经把 SPA 兜底返回的
 * index.html 缓存在 /devapi/... 这个 URL 上，导致后续请求一直被本地缓存服务、
 * 看不到真实后端错误。改成一个全新路径就彻底绕开了这个缓存问题，H5 浏览器
 * 重新获得的响应就是手机端直连后端会看到的那个。
 */
export default defineConfig({
  plugins: [uni()],
  server: {
    // port / https 等仍由 manifest.json -> h5.devServer 控制，避免重复。
    proxy: {
      '/__api__': {
        target: 'https://www.ppokdss.top',
        changeOrigin: true,
        secure: false,
        rewrite: (p) => p.replace(/^\/__api__/, '/api'),
      },
    },
  },
})
