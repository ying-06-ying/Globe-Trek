<template>
  <view class="user-page">
    <!-- 资料头 -->
    <view class="profile-bar">
      <block v-if="loggedIn && profile">
        <image class="avatar" :src="profile.avatar_url || defaultAvatarUrl" mode="aspectFill" />
        <view class="profile-info">
          <view class="nickname">{{ profile.nickname || '微信用户' }}</view>
          <view class="phone">{{ profile.phone_mask || '未绑定手机号' }}</view>
        </view>
        <view class="edit-link" @tap="onEditProfile">编辑</view>
      </block>
      <block v-else>
        <view class="avatar placeholder" @tap="onLoginTap" hover-class="tap-hover">
          <image class="avatar-icon" src="/static/images/tabbar/user-active.png" mode="aspectFit" />
        </view>
        <button class="login-btn" @tap="onLoginTap">去登录</button>
      </block>
    </view>

    <!-- 订单计数 -->
    <view class="card counter-card">
      <view class="counter-item" @tap="goAllOrders">
        <view class="num">{{ loggedIn ? counters.pending_pay + counters.completed : 0 }}</view>
        <view class="label">全部订单</view>
      </view>
      <view class="counter-item" @tap="goOrders('pending_pay')">
        <view class="num">{{ loggedIn ? counters.pending_pay : 0 }}</view>
        <view class="label">待付款</view>
      </view>
      <view class="counter-item" @tap="goOrders('completed')">
        <view class="num">{{ loggedIn ? counters.completed : 0 }}</view>
        <view class="label">已完成</view>
      </view>
    </view>

    <!-- 菜单 -->
    <view class="card menu-card">
      <view class="menu-item" @tap="onMenuTap('address')">
        <view class="mi-left">
          <image class="mi-icon" src="/static/images/icons/location.png" mode="aspectFit" />
          <text>地址管理</text>
        </view>
        <view class="mi-arrow"></view>
      </view>
      <view class="menu-item" @tap="onMenuTap('service')">
        <view class="mi-left">
          <image class="mi-icon" src="/static/images/icons/service.png" mode="aspectFit" />
          <text>联系客服</text>
        </view>
        <view class="mi-arrow"></view>
      </view>
      <view class="menu-item" @tap="onMenuTap('about')">
        <view class="mi-left">
          <image class="mi-icon" src="/static/images/icons/about.png" mode="aspectFit" />
          <text>关于我们</text>
        </view>
        <view class="mi-arrow"></view>
      </view>
    </view>
  </view>
</template>

<script setup>
/**
 * 个人中心（pages/user，tabBar 页面）：资料头 + 订单计数 + 菜单。
 */
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { userApi } from '../../api/index.js'
import storage from '../../utils/storage.js'
import { maskPhone } from '../../utils/format.js'

const loggedIn = ref(false)
const profile = ref(null)
const defaultAvatarUrl = '/static/images/tx/user1.jpeg'
const counters = reactive({
  pending_pay: 0,
  paid: 0,
  completed: 0,
})

onShow(() => {
  const isLogin = Boolean(storage.getToken())
  loggedIn.value = isLogin
  if (isLogin) loadProfile()
})

/** 资料 + 订单计数。 */
function loadProfile() {
  userApi
    .fetchProfile()
    .then((data) => {
      const d = data || {}
      profile.value = Object.assign({}, d, { phone_mask: maskPhone(d.phone || '') })
      Object.assign(counters, d.order_counters || {})
    })
    .catch(() => {})
}

function onLoginTap() {
  uni.navigateTo({ url: '/pages/login/login' })
}

/** 订单列表是 tabBar 页面，只能 switchTab 进入，状态筛选由列表页自身承载。 */
function goOrders() {
  uni.switchTab({ url: '/pages/order-list/order-list' })
}

function goAllOrders() {
  uni.switchTab({ url: '/pages/order-list/order-list' })
}

function onMenuTap(key) {
  if (key === 'service') {
    uni.navigateTo({ url: '/pages/service/service' })
    return
  }
  if (key === 'about') {
    uni.navigateTo({ url: '/pages/about/about' })
    return
  }
  if (key === 'address') {
    if (!storage.getToken()) {
      uni.showToast({ title: '请先登录', icon: 'none' })
      uni.navigateTo({ url: '/pages/login/login' })
      return
    }
    uni.navigateTo({ url: '/pages/address-list/address-list?mode=manage' })
    return
  }
  // eslint-disable-next-line no-console
  console.warn('[user] menu placeholder ->', key)
}

function onEditProfile() {
  uni.navigateTo({ url: '/pages/profile-edit/profile-edit' })
}
</script>

<style scoped>
.user-page {
  padding: 20rpx;
}

.profile-bar {
  background: #ffffff;
  border: 2rpx solid #f0f1f3;
  border-radius: 20rpx;
  box-shadow: 0 6rpx 24rpx rgba(31, 35, 41, 0.04);
  padding: 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #1f2329;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  flex-shrink: 0;
}

.avatar.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f6f8;
  border: 2rpx solid #eceef1;
}

.avatar-icon {
  width: 72rpx;
  height: 72rpx;
  opacity: 0.85;
}

.tap-hover {
  opacity: 0.75;
}

.profile-info {
  flex: 1;
  margin-left: 24rpx;
  min-width: 0;
}

.nickname {
  font-size: 34rpx;
  font-weight: 600;
  color: #1f2329;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.phone {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #9aa0a8;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.edit-link {
  flex-shrink: 0;
  font-size: 24rpx;
  color: #ff6b35;
}

.login-btn {
  flex-shrink: 0;
  width: 191rpx;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ff6b35;
  color: #fff;
  font-size: 24rpx;
  font-weight: 500;
  border-radius: 30rpx;
  height: 60rpx;
  padding: 0;
  margin: 0;
  box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.2);
}

.login-btn::after {
  border: none;
}

.counter-card {
  display: flex;
  margin-top: 20rpx;
  padding: 30rpx 0;
}

.counter-item {
  flex: 1;
  text-align: center;
}

.num {
  font-size: 36rpx;
  font-weight: 700;
  color: #333;
}

.label {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #999;
}

.menu-card {
  padding: 0 24rpx;
}

.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
  font-size: 28rpx;
}

.menu-item:last-child {
  border-bottom: none;
}

.mi-left {
  display: flex;
  align-items: center;
}

.mi-icon {
  width: 44rpx;
  height: 44rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.mi-arrow {
  width: 16rpx;
  height: 16rpx;
  border-top: 4rpx solid #c8cdd4;
  border-right: 4rpx solid #c8cdd4;
  transform: rotate(45deg);
  flex-shrink: 0;
}
</style>
