<template>
  <view class="register-page">
    <view class="card">
      <view class="field-label">昵称</view>
      <input
        class="field-input"
        placeholder="请输入昵称"
        maxlength="32"
        :value="nickname"
        @input="onInput"
      />

      <button class="btn-primary submit" :loading="loading" @tap="onRegisterTap">
        注册
      </button>

      <view class="login-link" @tap="onLoginTap">已有账号，去登录</view>
    </view>

    <view class="policy" @tap="onAgreeChange">
      <checkbox :checked="agreePolicy" color="#ff6b35" @tap.stop="onAgreeChange" />
      已阅读并同意《用户协议》与《隐私政策》
    </view>
  </view>
</template>

<script setup>
/**
 * 注册页（原 mini-program/pages/register）。
 *
 * 说明：原小程序中该页面未登记进 app.json（孤儿页面），此处保留并登记，
 * 行为与原文件一致；后端暂未提供 /auth/register 时，页面会提示注册失败。
 */
import { ref } from 'vue'
import { authApi } from '../../api/index.js'
import storage from '../../utils/storage.js'

const loading = ref(false)
const nickname = ref('')
const agreePolicy = ref(true)

function onInput(e) {
  nickname.value = (e.detail && e.detail.value) || ''
}

function onAgreeChange() {
  agreePolicy.value = !agreePolicy.value
}

function onRegisterTap() {
  if (!agreePolicy.value) {
    uni.showToast({ title: '请先同意用户协议', icon: 'none' })
    return
  }
  if (!(nickname.value || '').trim()) {
    uni.showToast({ title: '请输入昵称', icon: 'none' })
    return
  }
  loading.value = true
  // App / H5 端没有 wx.login，code 传空串，与后端隐式注册逻辑保持一致。
  authApi
    .register({ code: '', nickname: nickname.value.trim() })
    .then((data) => {
      const d = data || {}
      if (d.token) storage.setToken(d.token)
      if (d.user) storage.setUser(d.user)
      uni.showToast({ title: '注册成功', icon: 'success' })
      setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 600)
    })
    .catch(() => {
      uni.showToast({ title: '注册失败', icon: 'none' })
    })
    .finally(() => {
      loading.value = false
    })
}

function onLoginTap() {
  uni.navigateBack({
    fail: () => uni.redirectTo({ url: '/pages/login/login' }),
  })
}
</script>

<style scoped>
.register-page {
  padding: 120rpx 48rpx 40rpx;
}

.field-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 12rpx;
}

.field-input {
  background: #f6f6f6;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  font-size: 30rpx;
}

.submit {
  margin-top: 60rpx;
  width: 100%;
}

.login-link {
  text-align: center;
  color: #999;
  margin-top: 28rpx;
}

.policy {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(env(safe-area-inset-bottom) + 40rpx);
  text-align: center;
  font-size: 22rpx;
  color: #999;
}
</style>
