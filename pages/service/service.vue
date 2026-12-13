<template>
  <view class="service-page">
    <view class="hero">
      <view class="hero-title">联系客服</view>
      <view class="hero-sub">如需帮助，欢迎在客服工作时间联系我们</view>
    </view>

    <block v-if="!loading">
      <!-- 电话卡片（配置了号码才显示） -->
      <view class="card" v-if="contact.phone">
        <view class="row-title">客服电话</view>
        <view class="phone" user-select>{{ contact.phone }}</view>
        <button class="call-btn" hover-class="call-btn-hover" @tap="onCall">拨打客服电话</button>
      </view>

      <!-- 工作时间（可选） -->
      <view class="card" v-if="contact.hours">
        <view class="row-title">客服上班时间</view>
        <text class="hours-text" user-select>{{ contact.hours }}</text>
      </view>

      <!-- 未配置 -->
      <view class="empty-tip" v-if="!contact.phone && !contact.hours">
        客服信息暂未配置，如有需要请稍后再试或到店咨询
      </view>
    </block>

    <view v-else class="empty-tip">加载中...</view>
  </view>
</template>

<script setup>
/**
 * 联系客服页（pages/service）：展示后台配置的客服电话与工作时间。
 */
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { settingsApi } from '../../api/index.js'

const loading = ref(true)
const contact = reactive({ phone: '', hours: '' })

onLoad(() => {
  loadContact()
})

function loadContact() {
  settingsApi
    .fetchContact()
    .then((data) => {
      const d = data || { phone: '', hours: '' }
      contact.phone = d.phone || ''
      contact.hours = d.hours || ''
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

/** 一键拨号；未配置号码时提示。 */
function onCall() {
  const phone = String((contact && contact.phone) || '').replace(/\s+/g, '')
  if (!phone) {
    uni.showToast({ title: '客服暂未提供电话', icon: 'none' })
    return
  }
  uni.makePhoneCall({
    phoneNumber: phone,
    fail: () => uni.showToast({ title: '拨号失败，请稍后重试', icon: 'none' }),
  })
}
</script>

<style scoped>
.service-page {
  padding: 24rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32rpx 0 36rpx;
}

.hero-title {
  font-size: 40rpx;
  font-weight: 600;
  color: #333;
}

.hero-sub {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #999;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}

.row-title {
  font-size: 24rpx;
  color: #999;
}

.phone {
  margin-top: 10rpx;
  font-size: 40rpx;
  font-weight: 600;
  color: #ff6b35;
  word-break: break-all;
}

.call-btn {
  margin-top: 24rpx;
  height: 84rpx;
  padding: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 44rpx;
  background: #ff6b35;
  color: #fff;
  font-size: 30rpx;
  line-height: 1;
}

.call-btn::after {
  border: none;
}

.call-btn-hover {
  opacity: 0.85;
}

.hours-text {
  display: block;
  margin-top: 10rpx;
  font-size: 28rpx;
  color: #333;
  line-height: 1.7;
  white-space: pre-line;
}

.empty-tip {
  padding: 80rpx 0;
  text-align: center;
  color: #bbb;
  font-size: 26rpx;
  line-height: 1.8;
}
</style>
