<template>
  <view class="webview-page">
    <!-- App / 小程序编译为原生 web-view，H5 端编译为 iframe；用于打开第三方支付网关 -->
    <web-view :src="url" @load="onLoaded" @error="onError"></web-view>
    <view v-if="loading" class="webview-mask">
      <view class="loading-text">正在打开收银台…</view>
    </view>
  </view>
</template>

<script setup>
/**
 * 通用 web-view 容器（pages/webview）。
 *
 * 收银台用它打开第三方支付网关，也是网关同步 return_url 的落点。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'

const url = ref('')
const loading = ref(true)

onLoad((options) => {
  const raw = (options && options.url) || ''
  url.value = decodeURIComponent(raw)
  loading.value = !!raw
  if (!raw) {
    uni.showToast({ title: '收银台地址缺失', icon: 'none' })
  }
})

/** 加载完成，隐藏遮罩。 */
function onLoaded() {
  loading.value = false
}

function onError(e) {
  loading.value = false
  // eslint-disable-next-line no-console
  console.warn('[webview] load error', e && e.detail)
  uni.showToast({ title: '收银台加载失败，请重试', icon: 'none' })
}
</script>

<style scoped>
.webview-page {
  position: relative;
  width: 100%;
  height: 100vh;
}

.webview-mask {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.92);
  pointer-events: none;
  transition: opacity 0.4s ease;
}

.loading-text {
  font-size: 28rpx;
  color: #666;
}
</style>
