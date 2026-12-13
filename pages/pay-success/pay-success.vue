<template>
  <view class="result-page">
    <image class="icon" src="/static/images/icons/success.png" mode="aspectFit" />
    <view class="title">支付成功</view>
    <view class="desc">支付完成，订单已生成</view>
    <view class="order-no" v-if="orderNo">订单号：{{ orderNo }}</view>

    <view class="actions">
      <button class="act-btn primary" @tap="goOrder">查看订单</button>
      <button class="act-btn" @tap="goHome">返回首页</button>
    </view>
  </view>
</template>

<script setup>
/**
 * 支付成功页（pages/pay-success）。
 *
 * 收银台在后端确认已支付后跳转过来，用户也可能从网关 return_url 直接进入，
 * 因此进入时与每次 onShow 都会轮询一次 /pay/result，保证展示状态同步。
 */
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { payApi } from '../../api/index.js'

const orderNo = ref('')
const orderId = ref(0)
const result = ref(null)

onLoad((options) => {
  const opts = options || {}
  orderNo.value = opts.order_no || ''
  orderId.value = Number(opts.id || 0)
  pollResult()
})

onShow(() => {
  pollResult()
})

function pollResult() {
  if (!orderNo.value) return
  payApi
    .fetchPayResult(orderNo.value)
    .then((data) => {
      result.value = data || null
    })
    .catch(() => {})
}

function goOrder() {
  const id = (result.value && result.value.order_id) || Number(orderId.value || 0)
  if (id) {
    uni.redirectTo({ url: `/pages/order-detail/order-detail?id=${id}` })
    return
  }
  uni.switchTab({ url: '/pages/order-list/order-list' })
}

function goHome() {
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style scoped>
.result-page {
  padding: 160rpx 60rpx 0;
  text-align: center;
}

.icon {
  width: 180rpx;
  height: 180rpx;
  margin: 0 auto;
  display: block;
}

.title {
  margin-top: 36rpx;
  font-size: 40rpx;
  font-weight: 700;
}

.desc {
  margin-top: 16rpx;
  color: #999;
  font-size: 26rpx;
}

.order-no {
  margin-top: 24rpx;
  color: #bbb;
  font-size: 24rpx;
}

.actions {
  margin-top: 80rpx;
}

.act-btn {
  width: 100%;
  border-radius: 44rpx;
  margin-top: 24rpx;
  background: #fff;
  color: #666;
  border: 2rpx solid #ddd;
  font-size: 30rpx;
}

.act-btn::after {
  border: none;
}

.act-btn.primary {
  background: #ff6b35;
  color: #fff;
  border: none;
}
</style>
