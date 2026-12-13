<template>
  <view class="order-page">
    <!-- 状态标签 -->
    <view class="tabs">
      <view
        v-for="item in tabs"
        :key="item.key"
        class="tab"
        :class="activeStatus === item.key ? 'active' : ''"
        @tap="onStatusTap(item.key)"
      >{{ item.label }}</view>
    </view>

    <!-- 未登录 -->
    <view v-if="!loggedIn" class="empty-tip">
      <image class="empty-icon" src="/static/images/tabbar/order.png" mode="aspectFit" />
      <view>登录后查看订单</view>
      <button class="btn-primary login-btn" @tap="onLoginTap">去登录</button>
    </view>

    <!-- 订单行 -->
    <view v-else-if="orders.length" class="order-list">
      <view
        v-for="item in orders"
        :key="item.id"
        class="card order-card"
        @tap="onOrderTap(item)"
      >
        <view class="order-head">
          <text class="order-no">{{ item.order_no }}</text>
          <text class="order-status">{{ orderStatus(item.status) }}</text>
        </view>
        <view class="order-body">
          <text v-if="item.item_count">共 {{ item.item_count }} 件</text>
          <text v-else>商品明细</text>
          <text class="amount">¥{{ item.pay_amount || item.total_amount }}</text>
        </view>
        <view class="order-foot">
          <view class="order-actions">
            <button
              v-if="item.status === 'pending_pay'"
              class="action-btn pay"
              @tap.stop="onGoPay(item)"
            >去支付</button>
            <button
              v-if="item.status === 'pending_pay'"
              class="action-btn"
              @tap.stop="onCancelOrder(item)"
            >取消</button>
          </view>
        </view>
      </view>
      <view v-if="!hasMore" class="load-more">没有更多了</view>
    </view>

    <!-- 空态 / 错误态 -->
    <view v-else class="empty-tip">
      <view v-if="loading">加载中...</view>
      <block v-else-if="loadError">
        <image class="empty-icon" src="/static/images/tabbar/order.png" mode="aspectFit" />
        <view>订单加载失败，请检查网络或服务是否可用</view>
        <view v-if="loadErrorDetail" class="error-detail">{{ loadErrorDetail }}</view>
        <view class="retry-btn" @tap="onRetry">重新加载</view>
      </block>
      <block v-else>
        <image class="empty-icon" src="/static/images/tabbar/order.png" mode="aspectFit" />
        <view>暂无订单</view>
      </block>
    </view>
  </view>
</template>

<script setup>
/**
 * 订单列表页（pages/order-list，tabBar 页面）：状态标签 + 分页列表。
 */
import { ref } from 'vue'
import { onShow, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { orderApi } from '../../api/index.js'
import storage from '../../utils/storage.js'
import { orderStatus } from '../../utils/labels.js'

// 支付完成即结束，列表只保留实际会出现的状态
const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'pending_pay', label: '待付款' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

const PAGE_SIZE = 10

const tabs = ref(STATUS_TABS)
const activeStatus = ref('')
const orders = ref([])
const page = ref(1)
const hasMore = ref(true)
const loading = ref(false)
const loggedIn = ref(false)
const loadError = ref(false)
const loadErrorDetail = ref('')

/** 把请求层的错误压成一行可读文本，便于在真机/浏览器上直接定位问题。 */
function describeError(err) {
  if (!err) return ''
  const msg = err.message || ''
  const url = err.url || ''
  if (msg && url) return `${msg} · ${url}`
  return msg || url
}

onShow(() => {
  const isLogin = Boolean(storage.getToken())
  loggedIn.value = isLogin
  if (isLogin) {
    loadOrders(true)
  }
})

onPullDownRefresh(() => {
  loadOrders(true).finally(() => uni.stopPullDownRefresh())
})

onReachBottom(() => {
  if (hasMore.value && !loading.value && loggedIn.value) {
    loadOrders(false)
  }
})

function onStatusTap(status) {
  if (status === activeStatus.value) return
  activeStatus.value = status
  loadOrders(true)
}

/** 加载一页订单（reset 覆盖列表）。
 *  守卫约定：未登录早退；追加被 loading 挡；reset 放行，用递增请求序号作废过期响应（状态 tab 连点竞态）。 */
let loadSeq = 0
function loadOrders(reset) {
  if (!loggedIn.value) return Promise.resolve()
  if (!reset && loading.value) return Promise.resolve()
  const seq = ++loadSeq
  loading.value = true
  const currentPage = reset ? 1 : page.value
  const params = { page: currentPage, page_size: PAGE_SIZE, status: activeStatus.value }
  return orderApi
    .fetchOrders(params)
    .then((data) => {
      if (seq !== loadSeq) return // 过期响应丢弃（状态 tab 连点竞态）
      const d = data || {}
      const list = d.items || []
      orders.value = reset ? list : orders.value.concat(list)
      page.value = currentPage + 1
      hasMore.value = list.length >= PAGE_SIZE
      loadError.value = false
      loadErrorDetail.value = ''
    })
    .catch((err) => {
      if (seq !== loadSeq) return
      // 分页失败保留当前列表；整页刷新失败时给出可重试提示
      if (reset) {
        loadError.value = true
        loadErrorDetail.value = describeError(err)
      }
    })
    .finally(() => {
      if (seq === loadSeq) loading.value = false
    })
}

/** 加载失败后手动重试。 */
function onRetry() {
  loadError.value = false
  loadErrorDetail.value = ''
  loadOrders(true)
}

function onOrderTap(order) {
  uni.navigateTo({ url: `/pages/order-detail/order-detail?id=${order.id}` })
}

function onGoPay(order) {
  uni.navigateTo({
    url: `/pages/pay/pay?id=${order.id}&order_no=${encodeURIComponent(order.order_no)}`,
  })
}

function onCancelOrder(order) {
  orderApi
    .cancelOrder(order.id, { reason: 'user cancelled' })
    .then(() => loadOrders(true))
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '取消失败', icon: 'none' })
    })
}

function onLoginTap() {
  uni.navigateTo({ url: '/pages/login/login' })
}
</script>

<style scoped>
.order-page {
  padding: 20rpx;
}

.tabs {
  display: flex;
  background: #fff;
  border-radius: 12rpx;
  padding: 8rpx;
  margin-bottom: 20rpx;
}

.tab {
  flex: 1;
  text-align: center;
  font-size: 26rpx;
  color: #666;
  padding: 12rpx 0;
  border-radius: 10rpx;
}

.tab.active {
  background: #ff6b35;
  color: #fff;
}

.login-btn {
  width: 240rpx;
  margin-top: 24rpx;
}

.order-card {
  padding: 24rpx;
}

.order-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.order-no {
  font-size: 24rpx;
  color: #999;
}

.order-status {
  font-size: 24rpx;
  color: #ff6b35;
}

.order-body {
  display: flex;
  justify-content: space-between;
  margin-top: 16rpx;
  color: #666;
}

.amount {
  color: #333;
  font-weight: 600;
}

.order-foot {
  display: flex;
  justify-content: flex-end;
  margin-top: 16rpx;
}

/* 紧凑操作组：两个小按钮中间一条分隔线 */
.order-actions {
  display: flex;
  align-items: center;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
  overflow: hidden;
}

.action-btn {
  height: 46rpx;
  line-height: 46rpx;
  padding: 0 26rpx;
  margin: 0;
  font-size: 22rpx;
  color: #888;
  background: #fff;
  border: none;
  border-radius: 0;
}

.action-btn + .action-btn {
  border-left: 2rpx solid #e8e8e8;
}

.action-btn.pay {
  color: #ff6b35;
  background: #fff6f0;
}

.action-btn::after {
  border: none;
}

.error-detail {
  margin-top: 12rpx;
  padding: 0 40rpx;
  font-size: 22rpx;
  color: #b2b2b2;
  line-height: 1.6;
  word-break: break-all;
}

.retry-btn {
  margin: 24rpx auto 0;
  width: 240rpx;
  background: #ff6b35;
  color: #fff;
  font-size: 26rpx;
  border-radius: 34rpx;
  padding: 12rpx 0;
}

.load-more {
  text-align: center;
  color: #bbb;
  font-size: 24rpx;
  padding: 20rpx 0;
}
</style>
