<template>
  <view>
    <view class="detail-page" v-if="order">
      <!-- 状态头 -->
      <view class="status-card">
        <view class="status-text">{{ orderStatusLabel(order.status) }}</view>
        <view class="status-no">订单号：{{ order.order_no }}</view>
      </view>

      <!-- 收货信息 -->
      <view class="card addr-card" v-if="order.receiver_name">
        <view class="addr-line">
          <text>{{ order.receiver_name }}</text>
          <text class="addr-phone">{{ order.receiver_phone }}</text>
        </view>
        <view class="addr-text">{{ order.receiver_address }}</view>
      </view>

      <!-- 商品明细 -->
      <view class="card">
        <view class="card-title">商品明细</view>
        <view v-for="item in order.items" :key="item.product_id" class="item-row">
          <image class="item-img" :src="item.product_image" mode="aspectFill" />
          <view class="item-mid">
            <view class="item-name">{{ item.product_name }}</view>
            <view class="item-unit">¥{{ item.price }} × {{ item.quantity }}</view>
          </view>
          <view class="item-sub">¥{{ item.subtotal }}</view>
        </view>
        <view class="total-row">
          <text>实付</text>
          <text class="amount">¥{{ order.pay_amount || order.total_amount }}</text>
        </view>
      </view>

      <!-- 其他信息 -->
      <view class="card">
        <view class="meta-row"><text>下单时间</text><text>{{ order.created_at }}</text></view>
        <view class="meta-row" v-if="order.pay_type"><text>支付方式</text><text>{{ payTypeLabel(order.pay_type) }}</text></view>
        <view class="meta-row" v-if="order.remark"><text>备注</text><text>{{ order.remark }}</text></view>
      </view>
    </view>

    <view v-else class="empty-tip">
      <view v-if="loading">加载中...</view>
      <view v-else>订单不存在</view>
    </view>

    <!-- 底部操作 -->
    <view class="bottom-bar" v-if="order">
      <button class="bar-btn ghost" @tap="onBackHome">返回首页</button>
      <button
        v-if="order.status === 'pending_pay'"
        class="bar-btn cancel"
        @tap="onCancel"
      >取消订单</button>
      <button
        v-if="order.status === 'pending_pay'"
        class="bar-btn pay"
        @tap="onGoPay"
      >去支付</button>
    </view>
  </view>
</template>

<script setup>
/**
 * 订单详情页（pages/order-detail）。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { orderApi } from '../../api/index.js'
import { orderStatus, payType } from '../../utils/labels.js'

const orderId = ref(0)
const order = ref(null)
const loading = ref(true)

onLoad((options) => {
  orderId.value = Number((options && options.id) || 0)
  loadDetail()
})

function orderStatusLabel(value) {
  return orderStatus(value)
}

function payTypeLabel(value) {
  return payType(value)
}

function loadDetail() {
  orderApi
    .fetchOrderDetail(orderId.value)
    .then((data) => {
      order.value = data || null
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function onGoPay() {
  const current = order.value
  if (!current) return
  uni.navigateTo({
    url: `/pages/pay/pay?id=${current.id}&order_no=${encodeURIComponent(current.order_no)}`,
  })
}

function onCancel() {
  const current = order.value
  if (!current) return
  orderApi
    .cancelOrder(current.id, { reason: 'user cancelled in detail' })
    .then(() => {
      uni.showToast({ title: '已取消', icon: 'success' })
      loadDetail()
    })
    .catch(() => {
      uni.showToast({ title: '取消失败', icon: 'none' })
    })
}

function onBackHome() {
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style scoped>
.detail-page {
  padding: 20rpx 20rpx 160rpx;
}

.status-card {
  background: linear-gradient(135deg, #ff8a50, #ff6b35);
  color: #fff;
  border-radius: 16rpx;
  padding: 40rpx 32rpx;
  margin-bottom: 20rpx;
}

.status-text {
  font-size: 40rpx;
  font-weight: 700;
}

.status-no {
  margin-top: 12rpx;
  font-size: 24rpx;
  opacity: 0.9;
}

.addr-line {
  display: flex;
  align-items: center;
}

.addr-phone {
  margin-left: 20rpx;
  color: #999;
  font-size: 26rpx;
}

.addr-text {
  margin-top: 8rpx;
  color: #666;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 16rpx;
}

.item-row {
  display: flex;
  align-items: center;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f2f2f2;
}

.item-img {
  width: 100rpx;
  height: 100rpx;
  border-radius: 10rpx;
  background: #f0f0f0;
}

.item-mid {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}

.item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-unit {
  color: #999;
  font-size: 24rpx;
  margin-top: 6rpx;
}

.item-sub {
  color: #333;
  font-weight: 600;
}

.total-row {
  display: flex;
  justify-content: space-between;
  margin-top: 20rpx;
  font-size: 30rpx;
}

.amount {
  color: #ff6b35;
  font-weight: 700;
  font-size: 36rpx;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  color: #666;
  font-size: 26rpx;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  gap: 20rpx;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.bar-btn {
  flex: 1;
  border-radius: 44rpx;
  font-size: 28rpx;
  line-height: 76rpx;
  height: 76rpx;
  padding: 0;
}

.bar-btn::after {
  border: none;
}

.ghost {
  background: #fff;
  color: #666;
  border: 2rpx solid #ddd;
}

.cancel {
  background: #fff;
  color: #ff6b35;
  border: 2rpx solid #ff6b35;
}

.pay {
  background: #ff6b35;
  color: #fff;
  border: none;
}
</style>
