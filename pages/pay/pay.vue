<template>
  <view>
    <view class="pay-page">
      <!-- 金额 -->
      <view class="amount-card">
        <view class="amount-label">应付金额（元）</view>
        <view class="amount">¥{{ amount }}</view>
        <view class="order-no">订单号：{{ orderNo }}</view>
      </view>

      <!-- 支付通道（第三方网关） -->
      <view class="card">
        <view class="card-title">选择支付方式</view>
        <radio-group @change="onPayTypeChange">
          <label class="channel" v-for="item in channelOptions" :key="item.value">
            <radio :value="item.value" :checked="payType === item.value" color="#ff6b35" />
            <text class="channel-name">{{ item.label }}</text>
          </label>
        </radio-group>
      </view>

      <view class="tips">
        点击「确认支付」后将跳转至收银台，请在收银台内完成付款；支付完成后请返回本页面，系统会自动校验支付结果。
      </view>
    </view>

    <!-- 底部栏 -->
    <view class="bottom-bar">
      <button class="back-btn" @tap="onBackHome">暂不支付</button>
      <button class="confirm-btn" :loading="submitting" @tap="onConfirmPay">确认支付</button>
    </view>
  </view>
</template>

<script setup>
/**
 * 收银台（pages/pay）。
 *
 * 第三方网关流程：
 *   1. 进入时拉取订单，展示应付金额；
 *   2. 确认支付 -> payApi.createPayment() 由后端构造网关签名参数，
 *      返回 {hosted_url, submit_url, params, virtual, ...}：
 *      - virtual=true：后端已标记订单已支付，直接跳成功页；
 *      - 否则打开 hosted_url（App / 小程序为 web-view，H5 为 iframe），
 *        该桥接页自动 POST 签名参数到网关收银台；
 *   3. 网关异步 notify 由后端处理，本页在 onShow 时轮询 /pay/result 若干次。
 */
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { payApi, orderApi } from '../../api/index.js'

const PAID_STATUSES = ['paid', 'preparing', 'delivering', 'completed']

const orderNo = ref('')
const orderId = ref(0)
const order = ref(null)
// 网关通道码（易支付 / epay 的 type 字段）：只列商户已开通的通道，
// 传入未开通的编码会让网关提示「用户账户无可用收款通道」。
const payType = ref('wxpay')
const channelOptions = ref([{ value: 'wxpay', label: '微信支付' }])
const amount = ref('0.00')
const submitting = ref(false)
const loading = ref(true)

onLoad((options) => {
  const opts = options || {}
  orderNo.value = opts.order_no || ''
  orderId.value = Number(opts.id || 0)
  if (orderNo.value) loadOrder()
  else loading.value = false
})

onShow(() => {
  // 从网关返回时订单状态可能已变化，网关的异步通知会稍晚到达，故重试几次。
  if (!orderNo.value) return
  pollResult(true)
})

/** 重新拉取订单，保证金额与状态最新。 */
function loadOrder() {
  if (!orderNo.value) return
  loading.value = true
  const request =
    orderId.value > 0
      ? orderApi.fetchOrderDetail(orderId.value)
      : orderApi.fetchOrderByNo(orderNo.value)
  request
    .then((data) => {
      if (!data) return
      order.value = data
      orderNo.value = data.order_no || orderNo.value
      orderId.value = data.id || orderId.value
      amount.value = data.pay_amount || data.total_amount || '0.00'
      if (PAID_STATUSES.indexOf(data.status) !== -1) {
        routeTo('success', data.id)
        return
      }
      if (data.status !== 'pending_pay') {
        uni.showToast({ title: '订单当前状态不可支付', icon: 'none' })
      }
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function onPayTypeChange(e) {
  payType.value = e.detail.value
}

/** 让后端生成网关参数，然后交给收银台。 */
function onConfirmPay() {
  if (!orderNo.value) {
    uni.showToast({ title: '缺少订单号', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true
  payApi
    .createPayment({ order_no: orderNo.value, pay_type: payType.value })
    .then((data) => {
      if (!data) throw new Error('empty payload')

      // 虚拟支付：后端已标记已支付，直接成功
      if (data.virtual || data.status === 'completed' || data.status === 'paid') {
        uni.showToast({ title: '支付成功', icon: 'success' })
        routeTo('success', data.order_id || orderId.value)
        return
      }

      // 真实网关：web-view 只能加载 URL，不能 POST 表单，
      // 因此打开后端桥接页（GET），由该页自动提交签名参数到收银台。
      const hostedUrl = data.hosted_url || ''
      if (hostedUrl) {
        uni.navigateTo({
          url: `/pages/webview/webview?url=${encodeURIComponent(hostedUrl)}`,
        })
        return
      }

      // 没有桥接地址时的兜底（如未配置 PAY_PUBLIC_BASE_URL）：直接拼 GET 网关地址
      const params = data.params || {}
      const query = Object.keys(params)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
        .join('&')
      if (data.submit_url && query) {
        const url = `${data.submit_url}?${query}`
        uni.navigateTo({
          url: `/pages/webview/webview?url=${encodeURIComponent(url)}`,
        })
        return
      }

      uni.showModal({
        title: '无法发起支付',
        content: '支付参数缺失，请检查后端支付网关配置（PAY_PID / PAY_KEY / PAY_PUBLIC_BASE_URL）。',
        showCancel: false,
      })
      routeTo('fail')
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.warn('[pay] createPayment failed', err)
      // 展示后端真实原因（如「尚未配置支付网关商户参数」），避免 toast 一闪而过
      const reason =
        (err && (err.message || (err.data && err.data.message))) || '支付发起失败，请稍后重试'
      uni.showModal({
        title: '支付发起失败',
        content: reason,
        showCancel: false,
        success: () => routeTo('fail'),
      })
    })
    .finally(() => {
      submitting.value = false
    })
}

/**
 * 查询最新支付状态。
 * retry=true 时以 1.5s 间隔重试若干次，因为网关异步通知可能晚于用户返回。
 */
function pollResult(retry) {
  if (!orderNo.value) return
  const rest = retry ? 5 : 1

  const tick = (left) => {
    payApi
      .fetchPayResult(orderNo.value)
      .then((data) => {
        if (!data) return
        if (PAID_STATUSES.indexOf(data.status) !== -1) {
          uni.showToast({ title: '支付成功', icon: 'success' })
          routeTo('success', data.order_id || orderId.value)
          return
        }
        if (data.status === 'cancelled' || data.status === 'refunded') {
          routeTo('fail')
          return
        }
        if (left > 0) setTimeout(() => tick(left - 1), 1500)
      })
      .catch(() => {
        // 尽力而为的轮询，用户也可手动重试
        if (left > 0) setTimeout(() => tick(left - 1), 1500)
      })
  }
  tick(rest - 1)
}

/** 跳转支付结果页并保留订单标识。 */
function routeTo(result, id) {
  const targetId = id || orderId.value || 0
  const query = `order_no=${encodeURIComponent(orderNo.value)}&id=${targetId}`
  uni.redirectTo({ url: `/pages/pay-${result}/pay-${result}?${query}` })
}

function onBackHome() {
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style scoped>
.pay-page {
  padding: 20rpx 20rpx 200rpx;
}

.amount-card {
  background: linear-gradient(135deg, #ff8a50, #ff6b35);
  color: #fff;
  text-align: center;
  border-radius: 16rpx;
  padding: 50rpx 0;
}

.amount-label {
  font-size: 26rpx;
  opacity: 0.9;
}

.amount {
  font-size: 72rpx;
  font-weight: 700;
  margin-top: 10rpx;
}

.order-no {
  font-size: 22rpx;
  opacity: 0.85;
  margin-top: 14rpx;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 24rpx 8rpx;
  margin-top: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 10rpx;
}

.channel {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.channel:last-child {
  border-bottom: none;
}

.channel-name {
  margin-left: 16rpx;
  flex: 1;
  font-size: 30rpx;
}

.tips {
  margin-top: 24rpx;
  padding: 0 24rpx;
  color: #909399;
  font-size: 24rpx;
  line-height: 1.6;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
}

.confirm-btn {
  flex: 1;
  background: #ff6b35;
  color: #fff;
  border-radius: 44rpx;
  font-size: 30rpx;
  line-height: 88rpx;
  height: 88rpx;
  padding: 0;
  margin: 0;
}

.confirm-btn::after {
  border: none;
}

.back-btn {
  flex: 1;
  background: #fff;
  color: #999;
  border: 2rpx solid #ddd;
  border-radius: 44rpx;
  font-size: 30rpx;
  line-height: 88rpx;
  height: 88rpx;
  padding: 0;
  margin: 0;
}

.bottom-bar .back-btn + .confirm-btn {
  margin-left: 16rpx;
}

.back-btn::after {
  border: none;
}
</style>
