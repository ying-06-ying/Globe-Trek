<template>
  <view class="edit-page">
    <!-- 基本资料 -->
    <view class="group-label">基本资料</view>
    <view class="card">
      <view class="cell">
        <text class="cell-label">用户名</text>
        <view class="cell-control">
          <input
            class="input"
            placeholder-class="ph"
            :value="nickname"
            maxlength="20"
            placeholder="请输入用户名"
            @input="onNicknameInput"
          />
          <button
            class="btn-ghost"
            :loading="savingProfile"
            :disabled="!nickname || savingProfile"
            @tap="saveProfile"
          >保存</button>
        </view>
      </view>
    </view>

    <!-- 收货信息 -->
    <view class="group-label">收货信息</view>
    <view class="card tap-card" hover-class="tap-hover" @tap="goAddress">
      <view class="cell">
        <text class="cell-label">收货地址</text>
        <view class="cell-control">
          <text class="cell-sub">前往管理</text>
          <text class="arrow">›</text>
        </view>
      </view>
    </view>

    <!-- 手机安全 -->
    <view class="group-label">手机安全</view>
    <view class="card">
      <view class="cell">
        <text class="cell-label">手机号</text>
        <view class="cell-control">
          <text class="cell-value">{{ hasPhone ? phoneMask : '未绑定' }}</text>
          <view class="status-pill" :class="hasPhone ? 'bound' : 'unbound'">
            {{ hasPhone ? '已绑定' : '待绑定' }}
          </view>
        </view>
      </view>

      <block v-if="hasPhone">
        <view class="cell">
          <text class="cell-label">旧手机验证码</text>
          <view class="cell-control">
            <input
              class="input"
              placeholder-class="ph"
              type="number"
              maxlength="6"
              :value="oldCode"
              placeholder="短信验证码"
              @input="onOldCodeInput"
            />
            <button
              class="btn-sms"
              :loading="sendingOld"
              :disabled="oldCountdown > 0 || sendingOld"
              @tap="sendOldCode"
            >{{ oldCountdown > 0 ? oldCountdown + 's 重发' : '获取验证码' }}</button>
          </view>
        </view>
      </block>

      <view class="cell">
        <text class="cell-label">{{ hasPhone ? '新手机号' : '手机号' }}</text>
        <view class="cell-control">
          <input
            class="input"
            placeholder-class="ph"
            type="number"
            maxlength="11"
            :value="newPhone"
            :placeholder="hasPhone ? '请输入新手机号' : '请输入手机号'"
            @input="onNewPhoneInput"
          />
        </view>
      </view>

      <view class="cell">
        <text class="cell-label">{{ hasPhone ? '新手机验证码' : '验证码' }}</text>
        <view class="cell-control">
          <input
            class="input"
            placeholder-class="ph"
            type="number"
            maxlength="6"
            :value="newCode"
            placeholder="短信验证码"
            @input="onNewCodeInput"
          />
          <button
            class="btn-sms"
            :loading="sendingNew"
            :disabled="newCountdown > 0 || sendingNew"
            @tap="sendNewCode"
          >{{ newCountdown > 0 ? newCountdown + 's 重发' : '获取验证码' }}</button>
        </view>
      </view>

      <view class="card-foot">
        <button
          class="btn-primary"
          :loading="savingPhone"
          :disabled="savingPhone"
          @tap="savePhone"
        >{{ hasPhone ? '确认更换' : '确认绑定' }}</button>
      </view>
    </view>

    <!-- 账号操作 -->
    <view class="group-label">账号操作</view>
    <button class="logout-btn" hover-class="tap-hover" @tap="onLogout">退出登录</button>
  </view>
</template>

<script setup>
/**
 * 资料编辑页（pages/profile-edit）。
 *
 * 三块可编辑内容：
 *  1. 用户名 -> PUT /user/profile；
 *  2. 收货地址 -> 跳转地址管理；
 *  3. 手机号 -> 首次绑定只需新号验证码；更换已绑定号码时额外需要旧号验证码，
 *     防止会话被劫持后静默把账号迁走。
 */
import { ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { authApi, userApi } from '../../api/index.js'
import storage from '../../utils/storage.js'
import { maskPhone } from '../../utils/format.js'

const CODE_INTERVAL_SECONDS = 60

const loading = ref(false)
const nickname = ref('')
const savingProfile = ref(false)
const hasPhone = ref(false)
const phoneMask = ref('')
const currentPhone = ref('')
const newPhone = ref('')
const newCode = ref('')
const oldCode = ref('')
const savingPhone = ref(false)
const sendingNew = ref(false)
const sendingOld = ref(false)
const newCountdown = ref(0)
const oldCountdown = ref(0)

let newTimer = null
let oldTimer = null

onLoad(() => {
  loadProfile()
})

onUnload(() => clearTimers())

function loadProfile() {
  loading.value = true
  userApi
    .fetchProfile()
    .then((data) => {
      const d = data || {}
      const phone = (d.phone || '').trim()
      nickname.value = d.nickname || ''
      hasPhone.value = Boolean(phone)
      currentPhone.value = phone
      phoneMask.value = maskPhone(phone)
      loading.value = false
    })
    .catch((err) => {
      loading.value = false
      uni.showToast({ title: (err && err.message) || '资料加载失败', icon: 'none' })
    })
}

function onNicknameInput(e) {
  nickname.value = String((e.detail && e.detail.value) || '')
}

function onNewPhoneInput(e) {
  const phone = String((e.detail && e.detail.value) || '').replace(/\D/g, '')
  newPhone.value = phone.slice(0, 11)
}

function onNewCodeInput(e) {
  newCode.value = String((e.detail && e.detail.value) || '').replace(/\D/g, '').slice(0, 6)
}

function onOldCodeInput(e) {
  oldCode.value = String((e.detail && e.detail.value) || '').replace(/\D/g, '').slice(0, 6)
}

function saveProfile() {
  const name = (nickname.value || '').trim()
  if (!name) {
    uni.showToast({ title: '请输入用户名', icon: 'none' })
    return
  }
  savingProfile.value = true
  userApi
    .updateProfile({ nickname: name })
    .then(() => {
      uni.showToast({ title: '用户名已保存', icon: 'success' })
      if (storage.getUser()) {
        storage.setUser(Object.assign({}, storage.getUser(), { nickname: name }))
      }
    })
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '保存失败', icon: 'none' })
    })
    .finally(() => {
      savingProfile.value = false
    })
}

function goAddress() {
  uni.navigateTo({ url: '/pages/address-list/address-list?mode=manage' })
}

function onLogout() {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
    confirmText: '退出',
    confirmColor: '#f56c6c',
    success(res) {
      if (!res.confirm) return
      uni.showLoading({ title: '退出中', mask: true })
      authApi
        .logout()
        .catch(() => {
          // 服务端可能离线 / 超时：仍然清理本地会话
        })
        .finally(() => {
          storage.clearSession()
          uni.hideLoading()
          uni.showToast({ title: '已退出', icon: 'none' })
          setTimeout(() => {
            uni.switchTab({ url: '/pages/user/user' })
          }, 600)
        })
    },
  })
}

// --- 倒计时（新旧手机各一个计时器） ---
function startCountdown(key, total) {
  clearTimer(key)
  if (key === 'newCountdown') {
    newCountdown.value = total
    newTimer = setInterval(() => {
      const next = newCountdown.value - 1
      if (next <= 0) {
        clearTimer(key)
        newCountdown.value = 0
        return
      }
      newCountdown.value = next
    }, 1000)
  } else {
    oldCountdown.value = total
    oldTimer = setInterval(() => {
      const next = oldCountdown.value - 1
      if (next <= 0) {
        clearTimer(key)
        oldCountdown.value = 0
        return
      }
      oldCountdown.value = next
    }, 1000)
  }
}

function clearTimer(key) {
  if (key === 'newCountdown') {
    if (newTimer) {
      clearInterval(newTimer)
      newTimer = null
    }
  } else if (oldTimer) {
    clearInterval(oldTimer)
    oldTimer = null
  }
}

function clearTimers() {
  clearTimer('newCountdown')
  clearTimer('oldCountdown')
}

/** 向新手机号发送验证码。 */
function sendNewCode() {
  if (newCountdown.value > 0 || sendingNew.value) return
  const phone = newPhone.value
  if (!/^1\d{10}$/.test(phone)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (hasPhone.value && phone === currentPhone.value) {
    uni.showToast({ title: '新手机号不能与当前手机号相同', icon: 'none' })
    return
  }
  sendingNew.value = true
  authApi
    .sendSms({ phone })
    .then(() => {
      uni.showToast({ title: '验证码已发送', icon: 'success' })
      startCountdown('newCountdown', CODE_INTERVAL_SECONDS)
    })
    .catch((err) => {
      const msg = (err && (err.message || err.errMsg)) || '验证码发送失败'
      uni.showToast({ title: msg, icon: 'none' })
    })
    .finally(() => {
      sendingNew.value = false
    })
}

/** 向当前已绑定手机号发送验证码（旧号凭证）。 */
function sendOldCode() {
  if (oldCountdown.value > 0 || sendingOld.value) return
  if (!currentPhone.value) {
    uni.showToast({ title: '当前账号未绑定手机号', icon: 'none' })
    return
  }
  sendingOld.value = true
  authApi
    .sendSms({ phone: currentPhone.value })
    .then(() => {
      uni.showToast({ title: '验证码已发送至当前手机号', icon: 'success' })
      startCountdown('oldCountdown', CODE_INTERVAL_SECONDS)
    })
    .catch((err) => {
      const msg = (err && (err.message || err.errMsg)) || '验证码发送失败'
      uni.showToast({ title: msg, icon: 'none' })
    })
    .finally(() => {
      sendingOld.value = false
    })
}

function savePhone() {
  if (savingPhone.value) return
  if (!/^1\d{10}$/.test(newPhone.value)) {
    uni.showToast({ title: '请输入正确的新手机号', icon: 'none' })
    return
  }
  if (!/^\d{4,6}$/.test(newCode.value)) {
    uni.showToast({ title: '请输入新手机号验证码', icon: 'none' })
    return
  }
  if (hasPhone.value && !/^\d{4,6}$/.test(oldCode.value)) {
    uni.showToast({ title: '请输入旧手机号验证码', icon: 'none' })
    return
  }

  savingPhone.value = true
  userApi
    .bindPhone({
      phone: newPhone.value,
      code: newCode.value,
      old_code: hasPhone.value ? oldCode.value : '',
    })
    .then(() => {
      uni.showToast({
        title: hasPhone.value ? '手机号更换成功' : '手机号绑定成功',
        icon: 'success',
      })
      clearTimers()
      hasPhone.value = true
      currentPhone.value = newPhone.value
      phoneMask.value = maskPhone(newPhone.value)
      newPhone.value = ''
      newCode.value = ''
      oldCode.value = ''
      newCountdown.value = 0
      oldCountdown.value = 0
    })
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '操作失败', icon: 'none' })
    })
    .finally(() => {
      savingPhone.value = false
    })
}
</script>

<style scoped>
.edit-page {
  padding: 8rpx 24rpx 80rpx;
  background: #f4f5f7;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 原生按钮重置 */
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  background: transparent;
  border-radius: 0;
  line-height: normal;
  overflow: visible;
  box-sizing: border-box;
}

button::after {
  border: none;
}

/* 分组标题 */
.group-label {
  font-size: 22rpx;
  color: #9096a0;
  letter-spacing: 2rpx;
  margin: 28rpx 16rpx 12rpx;
}

.group-label:first-child {
  margin-top: 16rpx;
}

/* 卡片 */
.card {
  background: #fff;
  border-radius: 18rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(31, 35, 41, 0.03);
}

/* 行 */
.cell {
  display: flex;
  align-items: center;
  padding: 20rpx 24rpx;
  position: relative;
  box-sizing: border-box;
}

.card .cell:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 24rpx;
  right: 24rpx;
  bottom: 0;
  height: 1rpx;
  background: #f2f3f5;
}

.cell-label {
  width: 150rpx;
  font-size: 25rpx;
  color: #8a8f99;
  flex-shrink: 0;
}

.cell-value {
  font-size: 28rpx;
  color: #1f2329;
  font-weight: 500;
}

.cell-sub {
  font-size: 24rpx;
  color: #9aa0a8;
}

.cell-control {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.input {
  flex: 1;
  min-width: 0;
  text-align: left;
  padding-left: 8rpx;
  font-size: 28rpx;
  color: #1f2329;
  font-weight: 500;
  height: 60rpx;
  line-height: 60rpx;
}

.ph {
  color: #c6cad1;
  font-weight: 400;
}

.arrow {
  color: #c9ced6;
  font-size: 34rpx;
  line-height: 1;
  margin-left: 10rpx;
}

/* 状态胶囊 */
.status-pill {
  margin-left: 14rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  font-size: 21rpx;
  line-height: 1.4;
}

.status-pill.bound {
  background: #e8f7ee;
  color: #0aa858;
}

.status-pill.unbound {
  background: #fff1e8;
  color: #ff6b35;
}

/* 次要按钮：发码 / 保存 */
.btn-sms,
.btn-ghost {
  flex: 0 0 auto;
  width: auto;
  min-width: 0;
  margin-left: 14rpx;
  height: 52rpx;
  padding: 0 14rpx;
  border-radius: 26rpx;
  font-size: 22rpx;
  line-height: normal;
  box-sizing: border-box;
  white-space: nowrap;
}

.btn-sms {
  border: 1rpx solid #ffd0b6;
  background: #fff;
  color: #ff6b35;
}

.btn-ghost {
  padding: 0 28rpx;
  border: 1rpx solid #e3e6ea;
  background: #fff;
  color: #57606e;
}

.btn-sms[disabled],
.btn-ghost[disabled] {
  opacity: 0.5;
  color: #b3b8bf;
  border-color: #e8eaee;
}

/* 主操作 */
.btn-primary {
  height: 64rpx;
  line-height: 64rpx;
  padding: 0 40rpx;
  border-radius: 32rpx;
  background: linear-gradient(135deg, #ff9650, #ff6b35);
  color: #fff;
  font-size: 27rpx;
  font-weight: 600;
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 53, 0.26);
}

.btn-primary[disabled] {
  opacity: 0.6;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx 24rpx 30rpx;
}

/* 可点击卡片 */
.tap-card {
  transition: background 0.15s;
}

.logout-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 368rpx;
  margin: 8rpx auto 0;
  height: 88rpx;
  background: #fff;
  color: #f56c6c;
  font-size: 30rpx;
  font-weight: 500;
  letter-spacing: 2rpx;
  border-radius: 44rpx;
  box-shadow: 0 2rpx 10rpx rgba(31, 35, 41, 0.04);
}

.tap-hover {
  background: #fafafa;
}
</style>
