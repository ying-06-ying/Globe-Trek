import { createApp as createVueApp } from 'vue'
import App from './App.vue'

/**
 * H5 dev 是纯客户端构建（无 SSR），用 createApp 即可。
 * 用 createSSRApp 会触发 "Attempting to hydrate existing markup but
 * container is empty" 警告（无害但刷屏）。两种创建方式在 uni-app H5 上
 * 行为一致，createApp 更直观。
 *
 * 导出的 createApp 是 uni-app 约定的工厂函数名（不能改），所以把 Vue 的
 * createApp 改名为 createVueApp 避免和导出名冲突。
 */
export function createApp() {
  const app = createVueApp(App)
  return { app }
}
