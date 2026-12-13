<template>
  <view class="about-page">
    <view class="hero">
      <view class="hero-title">{{ shopName }}</view>
      <view class="hero-sub">在线点餐 · 便捷省心</view>
    </view>

    <block v-if="!loading">
      <view class="card" v-if="content">
        <view class="card-title">关于我们</view>
        <text class="about-content" user-select :decode="true">{{ content }}</text>
      </view>
      <view class="card empty" v-else>
        <text class="empty-tip">介绍内容准备中，敬请期待</text>
      </view>

      <view class="footer">
        <view class="footer-text">微信点餐小程序</view>
        <view class="footer-text">Version {{ version }}</view>
      </view>
    </block>

    <view v-else class="card empty">
      <text class="empty-tip">加载中...</text>
    </view>
  </view>
</template>

<script setup>
/**
 * 关于我们（pages/about）：展示后台配置的店铺名称与介绍文案。
 * 版本号与 manifest.json 的 versionName 保持一致，修改时同步即可。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { settingsApi } from '../../api/index.js'

const FALLBACK_SHOP = '关于我们'
const APP_VERSION = '1.0.0'

const loading = ref(true)
const shopName = ref(FALLBACK_SHOP)
const content = ref('')
const version = ref(APP_VERSION)

onLoad(() => {
  loadAbout()
})

function loadAbout() {
  settingsApi
    .fetchAbout()
    .then((about) => {
      const d = about || {}
      shopName.value = (d.shop_name || '').trim() || FALLBACK_SHOP
      content.value = d.content || ''
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function onRetry() {
  loading.value = true
  loadAbout()
}
</script>

<style scoped>
.about-page {
  padding: 24rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56rpx 0 44rpx;
}

.hero-title {
  font-size: 44rpx;
  font-weight: 600;
  color: #333;
  letter-spacing: 2rpx;
}

.hero-sub {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #999;
  letter-spacing: 1rpx;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx 30rpx;
}

.card.empty {
  padding: 80rpx 30rpx;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid #f2f2f2;
  margin-bottom: 24rpx;
}

.about-content {
  display: block;
  font-size: 28rpx;
  color: #555;
  line-height: 1.9;
  white-space: pre-line;
  word-break: break-word;
}

.empty-tip {
  display: block;
  text-align: center;
  color: #bbb;
  font-size: 26rpx;
  line-height: 1.8;
}

.footer {
  margin-top: 48rpx;
  padding-bottom: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.footer-text {
  font-size: 22rpx;
  color: #bbb;
  line-height: 1.9;
}
</style>
