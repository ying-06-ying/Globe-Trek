<template>
  <view class="login-page">
    <!-- 状态栏占位：页面 navigationStyle=custom，App 端需自行撑开状态栏 -->
    <view class="status-bar-placeholder"></view>

    <!-- 主体：垂直居中 -->
    <view class="main">
      <view class="card">
        <view class="title">欢迎回来</view>
        <view class="subtitle">请使用手机号登录，未注册的手机号验证通过后将自动创建账户</view>

        <view class="field">
          <image class="f-icon" src="/static/images/icons/phone.png" mode="aspectFit" />
          <input
            class="input"
            type="number"
            maxlength="11"
            placeholder="请输入手机号"
            placeholder-class="placeholder"
            :value="phone"
            @input="onPhoneInput"
          />
        </view>

        <view class="field">
          <image class="f-icon" src="/static/images/icons/sms.png" mode="aspectFit" />
          <input
            class="input"
            type="number"
            maxlength="6"
            placeholder="请输入短信验证码"
            placeholder-class="placeholder"
            :value="code"
            @input="onCodeInput"
          />
          <view
            class="code-btn"
            :class="countdown > 0 || sending ? 'is-disabled' : ''"
            @tap="onSendSms"
          >
            {{ countdown > 0 ? countdown + 's 后重发' : (sending ? '发送中…' : '获取验证码') }}
          </view>
        </view>

        <button
          class="btn-primary login-btn"
          :loading="loading"
          :disabled="loading"
          @tap="onLogin"
        >
          登录
        </button>
      </view>
    </view>

    <!-- 协议 -->
    <view class="policy" @tap="toggleAgree">
      <checkbox :checked="agreePolicy" color="#ff6b35" @tap.stop="toggleAgree" />
      <text>已阅读并同意</text>
      <text class="link">《用户协议》</text>
      <text>与</text>
      <text class="link">《隐私政策》</text>
    </view>
  </view>
</template>

<script setup>
/**
 * 登录页（pages/login）：手机号 + 短信验证码登录，未注册手机号自动开户。
 */
import { ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { authApi } from '../../api/index.js'
import storage from '../../utils/storage.js'

const CODE_INTERVAL_SECONDS = 60

const phone = ref('')
const code = ref('')
const loading = ref(false)
const sending = ref(false)
const countdown = ref(0)
const agreePolicy = ref(true)

/** 登录后要回跳的地址（由拦截跳转传入）。 */
const redirect = ref('')
let timer = null

onLoad((options) => {
  redirect.value = (options && options.redirect) || ''
})

onUnload(() => clearTimer())

function onPhoneInput(e) {
  const value = String((e.detail && e.detail.value) || '').replace(/\D/g, '')
  phone.value = value.slice(0, 11)
}

function onCodeInput(e) {
  code.value = String((e.detail && e.detail.value) || '')
}

function toggleAgree() {
  agreePolicy.value = !agreePolicy.value
}

function isPhoneValid() {
  return /^1\d{10}$/.test(phone.value)
}

/** 发送验证码并启动重发倒计时。 */
function onSendSms() {
  if (!isPhoneValid()) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (countdown.value > 0 || sending.value) return

  sending.value = true
  authApi
    .sendSms({ phone: phone.value })
    .then(() => {
      uni.showToast({ title: '验证码已发送', icon: 'success' })
      startCountdown(CODE_INTERVAL_SECONDS)
    })
    .catch((err) => {
      const msg = (err && err.message) || '验证码发送失败'
      uni.showToast({ title: msg, icon: 'none' })
    })
    .finally(() => {
      sending.value = false
    })
}

/** 提交手机号 + 验证码。 */
function onLogin() {
  if (!agreePolicy.value) {
    uni.showToast({ title: '请先同意用户协议', icon: 'none' })
    return
  }
  if (!isPhoneValid()) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (!/^\d{4,6}$/.test(code.value)) {
    uni.showToast({ title: '请输入验证码', icon: 'none' })
    return
  }

  loading.value = true
  authApi
    .login({ phone: phone.value, code: code.value })
    .then((data) => {
      const d = data || {}
      if (d.token) storage.setToken(d.token)
      if (d.user) storage.setUser(d.user)
      backAfterLogin(d.is_new_user)
    })
    .catch((err) => {
      const msg = (err && err.message) || '登录失败'
      uni.showToast({ title: msg, icon: 'none' })
    })
    .finally(() => {
      loading.value = false
    })
}

/** 仅接受站内 pages 路径，其余一律忽略（防开放跳转）。 */
function safeRedirect(value) {
  let url = value || ''
  try {
    url = decodeURIComponent(url)
  } catch (e) {
    return ''
  }
  return /^\/pages\/[A-Za-z0-9_\-/]+$/.test(url) ? url : ''
}

function startCountdown(total) {
  clearTimer()
  countdown.value = total
  timer = setInterval(() => {
    const next = countdown.value - 1
    if (next <= 0) {
      clearTimer()
      countdown.value = 0
      return
    }
    countdown.value = next
  }, 1000)
}

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function backAfterLogin(isNew) {
  uni.showToast({ title: isNew ? '注册成功' : '登录成功', icon: 'success' })
  setTimeout(() => {
    const url = safeRedirect(redirect.value)
    if (url) {
      uni.redirectTo({
        url,
        // redirectTo 不支持 tabBar 页（如订单/我的），失败时按原页 switchTab，再兜底首页
        fail: () =>
          uni.switchTab({
            url,
            fail: () => uni.switchTab({ url: '/pages/index/index' }),
          }),
      })
    } else {
      uni.switchTab({ url: '/pages/index/index' })
    }
  }, 600)
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 0 56rpx;
  padding-bottom: calc(constant(safe-area-inset-bottom) + 48rpx);
  padding-bottom: calc(env(safe-area-inset-bottom) + 48rpx);
  background: #ffffff;
}

.status-bar-placeholder {
  width: 100%;
  height: var(--status-bar-height, 0px);
}

/* 垂直居中列 */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-top: 24rpx;
  min-height: 0;
}

/* 表单 */
.card {
  padding: 8rpx 0 0;
}

.title {
  font-size: 44rpx;
  font-weight: 700;
  color: #1f2329;
  margin-bottom: 12rpx;
}

.subtitle {
  font-size: 26rpx;
  color: #8a9099;
  line-height: 1.5;
  margin-bottom: 44rpx;
}

.field {
  display: flex;
  align-items: center;
  height: 104rpx;
  padding: 0 28rpx;
  box-sizing: border-box;
  background: #f5f6f8;
  border: 2rpx solid #eceef1;
  border-radius: 26rpx;
  margin-bottom: 24rpx;
}

.f-icon {
  width: 40rpx;
  height: 40rpx;
  margin-right: 22rpx;
  flex-shrink: 0;
}

.input {
  flex: 1;
  height: 100%;
  font-size: 30rpx;
  color: #1f2329;
}

.placeholder {
  color: #b4b9c0;
}

.code-btn {
  flex-shrink: 0;
  margin-left: 20rpx;
  padding: 0 26rpx;
  height: 64rpx;
  line-height: 64rpx;
  font-size: 26rpx;
  color: #ff6b35;
  background: #fff2ec;
  border-radius: 32rpx;
}

.code-btn.is-disabled {
  color: #b4b9c0;
  background: #f0f1f3;
}

/* 主按钮 */
.login-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 480rpx;
  max-width: 100%;
  margin: 40rpx auto 0;
  height: 96rpx;
  line-height: 1;
  padding: 0;
  box-sizing: border-box;
  border-radius: 48rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
  background: #ff6b35;
  box-shadow: 0 12rpx 28rpx rgba(255, 107, 53, 0.24);
  transition: opacity 0.2s ease, transform 0.1s ease;
}

.login-btn:active {
  transform: scale(0.99);
  opacity: 0.94;
}

.login-btn::after {
  border: none;
}

.login-btn[disabled] {
  background: #ffb399;
  color: #fff;
  box-shadow: none;
}

/* 协议 */
.policy {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(constant(safe-area-inset-bottom) + 40rpx);
  bottom: calc(env(safe-area-inset-bottom) + 40rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  color: #9aa0a8;
}

.policy checkbox {
  transform: scale(0.7);
  margin-right: 10rpx;
}

.link {
  color: #ff6b35;
  margin: 0 4rpx;
}
</style>
