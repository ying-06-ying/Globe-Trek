<script setup>
/**
 * 应用根组件。
 * 原小程序 app.js 的 globalData / onLaunch 迁移到这里；
 * 原 app.wxss 的全局样式迁移到下方 <style>（非 scoped，作用于所有页面）。
 */
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { getToken, getUser } from './utils/storage.js'

onLaunch(() => {
  // 冷启动时把本地会话读入内存，便于页面首屏判断是否已登录。
  const token = getToken()
  const user = getUser()
  if (token) {
    // eslint-disable-next-line no-console
    console.log('[app] session restored', user ? user.nickname || '' : '')
  }
})

onShow(() => {})

onHide(() => {})
</script>

<style>
/* ===== 全局样式（原 app.wxss） ===== */
page,
body {
  background-color: #f6f6f6;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
}

.container {
  padding: 24rpx;
  box-sizing: border-box;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.price {
  color: #ff6b35;
  font-weight: 600;
}

.btn-primary {
  background: #ff6b35;
  color: #fff;
  border-radius: 44rpx;
}

button::after {
  border: none;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 100rpx 0 60rpx;
}

.empty-icon {
  width: 132rpx;
  height: 132rpx;
  margin: 0 auto 16rpx;
  display: block;
  opacity: 0.95;
}

/* ===== 跨端基础适配 ===== */
/* uni-app 提供的 CSS 变量：状态栏高度 / 窗口高度，App 与 H5 均有效 */
.status-bar-placeholder {
  width: 100%;
  height: var(--status-bar-height, 0px);
}
</style>
