<template>
  <view class="result-page">
    <image class="icon" src="/static/images/icons/fail.png" mode="aspectFit" />
    <view class="title">支付失败</view>
    <view class="desc">您的订单尚未支付，可重新发起支付</view>
    <view class="order-no" v-if="orderNo">订单号：{{ orderNo }}</view>

    <view class="actions">
      <button class="act-btn primary" @tap="retryPay">重新支付</button>
      <button class="act-btn" @tap="goOrders">查看订单</button>
      <button class="act-btn" @tap="goHome">返回首页</button>
    </view>
  </view>
</template>

<script setup>
/**
 * 支付失败页（pages/pay-fail）。
 *
 * 用户在收银台付款前关闭、后端返回非成功状态、或网关取消时到达此页。
 * 进入时会轮询一次：若用户其实已完成支付，则自动跳到成功页。
 */
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { payApi } from '../../api/index.js'

const orderNo = ref('')
const orderId = ref(0)

onLoad((options) => {
  const opts = options || {}
  orderNo.value = opts.order_no || ''
  orderId.value = Number(opts.id || 0)
})

onShow(() => {
  if (!orderNo.value) return
  payApi
    .fetchPayResult(orderNo.value)
    .then((data) => {
      if (data && ['paid', 'preparing', 'delivering', 'completed'].indexOf(data.status) !== -1) {
        uni.redirectTo({
          url:
            `/pages/pay-success/pay-success?order_no=${encodeURIComponent(orderNo.value)}` +
            `&id=${data.order_id || orderId.value || 0}`,
        })
      }
    })
    .catch(() => {})
})

/** 重试：带着 order_no 回到收银台。 */
function retryPay() {
  if (!orderNo.value) {
    uni.switchTab({ url: '/pages/order-list/order-list' })
    return
  }
  uni.redirectTo({
    url: `/pages/pay/pay?id=${orderId.value || 0}&order_no=${encodeURIComponent(orderNo.value)}`,
  })
}

function goOrders() {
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
