<template>
  <view class="cart-page">
    <!-- 加载 -->
    <view v-if="loading" class="center-tip">加载中...</view>

    <!-- 未登录 -->
    <view v-else-if="!loggedIn" class="center-tip">
      <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
      <view class="empty-text">登录后即可把心仪的美食加入购物车</view>
      <view class="empty-btn primary" @tap="onLoginTap">去登录</view>
    </view>

    <!-- 加载失败（主列表错误态，替代原 toast） -->
    <view v-else-if="loadError" class="center-tip">
      <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
      <view class="empty-text">购物车加载失败，请检查网络或服务是否可用</view>
      <view v-if="loadErrorDetail" class="error-detail">{{ loadErrorDetail }}</view>
      <view class="empty-btn primary" @tap="onRetry">重新加载</view>
    </view>

    <!-- 空购物车 -->
    <view v-else-if="!items.length" class="center-tip">
      <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
      <view class="empty-text">购物车还是空的，快去点餐吧</view>
      <view class="empty-btn primary" @tap="goHome">去逛逛</view>
    </view>

    <!-- 购物车行 -->
    <block v-else>
      <view class="cart-list">
        <view
          class="cart-item"
          :class="(item.valid ? '' : 'invalid') + ' ' + (item.selected ? 'checked' : '')"
          v-for="(item, index) in items"
          :key="item.id"
        >
          <view
            class="check"
            :class="item.selected ? 'on' : ''"
            @tap.stop="onToggleCheck(index)"
          ></view>
          <image v-if="item.cover" class="thumb" :src="item.cover" mode="aspectFill" />
          <image v-else class="thumb thumb-ph" src="/static/images/icons/dish.png" mode="aspectFit" />
          <view class="info">
            <view class="name">{{ item.product_name }}</view>
            <view v-if="!item.valid" class="invalid-tag">失效商品</view>
            <view class="row">
              <view class="price">¥{{ item.price }}</view>
              <view class="stepper">
                <view
                  class="step-btn"
                  :class="item.quantity <= 1 ? 'disabled' : ''"
                  @tap.stop="onStep(index, -1)"
                >-</view>
                <text class="qty">{{ item.quantity }}</text>
                <view class="step-btn plus" @tap.stop="onStep(index, 1)">+</view>
              </view>
            </view>
          </view>
          <view class="del" @tap.stop="onRemove(index)">删除</view>
        </view>
      </view>
      <view class="list-end">已经到底啦</view>

      <!-- 结算栏 -->
      <view class="checkout-bar">
        <view class="all-check" @tap="onToggleAll">
          <view class="check" :class="allChecked ? 'on' : ''"></view>
          <text>全选</text>
        </view>
        <view class="total">
          <text class="total-label">合计：</text>
          <text class="total-amount">¥{{ checkedAmount }}</text>
        </view>
        <view
          class="checkout-btn"
          :class="checkedCount ? '' : 'disabled'"
          @tap="goCheckout"
        >结算{{ checkedCount ? '(' + checkedCount + ')' : '' }}</view>
      </view>
    </block>
  </view>
</template>

<script setup>
/**
 * 购物车页（pages/cart）：勾选 / 全选 / 数量步进 / 删除 / 结算。
 */
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { cartApi } from '../../api/index.js'
import storage from '../../utils/storage.js'
import { money } from '../../utils/format.js'

const loggedIn = ref(false)
const loading = ref(true)
const items = ref([])
const allChecked = ref(false)
const checkedAmount = ref('0.00')
const checkedCount = ref(0)
const submitting = ref(false)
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
  // 从结算页返回时兜底复位（正常路径由 navigateTo complete 已复位）
  submitting.value = false
  bootstrap()
})

function bootstrap() {
  const isLogin = !!storage.getToken()
  loggedIn.value = isLogin
  if (isLogin) {
    loadCart()
  } else {
    loading.value = false
    items.value = []
    loadError.value = false
    loadErrorDetail.value = ''
  }
}

function loadCart() {
  loading.value = true
  cartApi
    .fetchCart()
    .then((res) => {
      items.value = (res && res.items) || []
      loadError.value = false
      loadErrorDetail.value = ''
      recalc()
    })
    .catch((err) => {
      // 主列表加载失败出错误态 + 重试（写操作失败仍走 onSyncError toast）
      loadError.value = true
      loadErrorDetail.value = describeError(err)
    })
    .finally(() => {
      loading.value = false
    })
}

/** 加载失败后手动重试。 */
function onRetry() {
  loadError.value = false
  loadErrorDetail.value = ''
  loadCart()
}

/** 由本地 items 重算勾选金额 / 数量 / 全选态。 */
function recalc() {
  const list = items.value
  let amount = 0
  let count = 0
  list.forEach((it) => {
    if (it.selected && it.valid) {
      amount += (Number(it.price) || 0) * Number(it.quantity || 0)
      count += Number(it.quantity || 0)
    }
  })
  const valid = list.filter((it) => it.valid)
  allChecked.value = valid.length > 0 && valid.every((it) => it.selected)
  checkedAmount.value = money(amount)
  checkedCount.value = count
}

/** 服务端写入失败时提示并重载最新购物车。 */
function onSyncError(err) {
  uni.showToast({
    title: (err && err.message) || '操作失败，请重试',
    icon: 'none',
  })
  loadCart()
}

/** 切换单行勾选（失效商品不可选）。 */
function onToggleCheck(index) {
  const item = items.value[index]
  if (!item) return
  if (!item.valid) {
    uni.showToast({ title: '商品已失效，请删除', icon: 'none' })
    return
  }
  const next = !item.selected
  item.selected = next
  recalc()
  cartApi.updateItem(item.id, { selected: next }).catch((err) => onSyncError(err))
}

function onToggleAll() {
  const target = !allChecked.value
  const list = items.value
  const changed = []
  list.forEach((it, idx) => {
    if (it.valid && it.selected !== target) {
      changed.push({ idx, id: it.id, selected: target })
    }
  })
  if (!changed.length && target) {
    uni.showToast({ title: '暂无可勾选的商品', icon: 'none' })
    return
  }
  changed.forEach((c) => {
    items.value[c.idx].selected = c.selected
  })
  recalc()
  Promise.all(changed.map((c) => cartApi.updateItem(c.id, { selected: c.selected }))).catch(
    (err) => onSyncError(err),
  )
}

/** 数量步进（±1），库存上限由服务端裁决。 */
function onStep(index, delta) {
  const item = items.value[index]
  if (!item || !item.valid) return
  const next = Number(item.quantity) + Number(delta)
  if (next < 1) return
  item.quantity = next
  recalc()
  cartApi
    .updateItem(item.id, { quantity: next })
    .then((res) => {
      if (res && res.quantity !== next) {
        // 服务端因库存变化修正了数量，本地对齐
        items.value[index].quantity = res.quantity
        recalc()
      }
    })
    .catch((err) => onSyncError(err))
}

function onRemove(index) {
  const item = items.value[index]
  if (!item) return
  uni.showModal({
    title: '移出购物车',
    content: `确定移除「${item.product_name}」吗？`,
    confirmColor: '#ff6b35',
    success: (r) => {
      if (!r.confirm) return
      cartApi
        .removeItem(item.id)
        .then(() => {
          const list = items.value.slice()
          list.splice(index, 1)
          items.value = list
          recalc()
        })
        .catch((err) => onSyncError(err))
    },
  })
}

/**
 * 结算勾选行 -> 确认订单页。
 * submitting 挡的是快速重复调用（同帧连点）：complete 在 navigateTo 发起后即回调，
 * 防护窗口是同帧级而非跨帧强保证；跨帧兜底由 onShow 复位承担。
 */
function goCheckout() {
  if (submitting.value) return
  const checked = items.value.filter((it) => it.selected && it.valid)
  if (!checked.length) {
    uni.showToast({ title: '请先选择要结算的商品', icon: 'none' })
    return
  }
  submitting.value = true
  uni.navigateTo({
    url: '/pages/checkout/checkout?mode=cart',
    complete: () => {
      submitting.value = false
    },
  })
}

function onLoginTap() {
  uni.navigateTo({ url: '/pages/login/login' })
}

function goHome() {
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style scoped>
.cart-page {
  min-height: 100vh;
  box-sizing: border-box;
  padding-bottom: 140rpx;
  background: #f6f6f6;
}

/* ---- 共用状态 ---- */
.center-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 140rpx 60rpx;
  background: #fff;
}

.empty-icon {
  width: 220rpx;
  height: 220rpx;
  opacity: 0.85;
}

.empty-text {
  margin-top: 20rpx;
  color: #999;
  font-size: 26rpx;
}

.error-detail {
  margin-top: 12rpx;
  padding: 0 40rpx;
  font-size: 22rpx;
  color: #b2b2b2;
  line-height: 1.6;
  word-break: break-all;
  text-align: center;
}

.empty-btn {
  margin-top: 40rpx;
  padding: 16rpx 90rpx;
  border-radius: 44rpx;
  font-size: 28rpx;
}

.empty-btn.primary {
  background: #ff6b35;
  color: #fff;
}

/* ---- 列表 ---- */
.cart-list {
  padding: 20rpx;
}

.cart-item {
  position: relative;
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 20rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 14rpx rgba(0, 0, 0, 0.04);
}

.cart-item.invalid {
  opacity: 0.55;
}

.check {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  border: 3rpx solid #d6d6d6;
  background: #fff;
  box-sizing: border-box;
  flex-shrink: 0;
  margin-right: 20rpx;
}

.check.on {
  border-color: #ff6b35;
  background: #ff6b35;
  position: relative;
}

.check.on::after {
  content: '';
  position: absolute;
  left: 10rpx;
  top: 5rpx;
  width: 10rpx;
  height: 16rpx;
  border: 3rpx solid #fff;
  border-top: none;
  border-left: none;
  transform: rotate(45deg);
}

.thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  background: #f2f2f2;
  flex-shrink: 0;
}

.thumb-ph {
  opacity: 0.8;
}

.info {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
}

.name {
  font-size: 30rpx;
  color: #222;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.invalid-tag {
  display: inline-block;
  margin-top: 8rpx;
  font-size: 20rpx;
  color: #fff;
  background: #c8c8c8;
  border-radius: 6rpx;
  padding: 2rpx 10rpx;
}

.row {
  margin-top: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.price {
  color: #ff6b35;
  font-size: 34rpx;
  font-weight: 700;
}

.stepper {
  display: flex;
  align-items: center;
}

.step-btn {
  width: 52rpx;
  height: 52rpx;
  line-height: 48rpx;
  text-align: center;
  border-radius: 50%;
  background: #f0f0f0;
  color: #666;
  font-size: 32rpx;
}

.step-btn.disabled {
  opacity: 0.4;
}

.step-btn.plus {
  background: #ff6b35;
  color: #fff;
}

.qty {
  min-width: 72rpx;
  text-align: center;
  font-size: 30rpx;
}

.del {
  align-self: flex-start;
  color: #999;
  font-size: 22rpx;
  padding: 4rpx 0 4rpx 12rpx;
  flex-shrink: 0;
}

.list-end {
  text-align: center;
  color: #bbb;
  font-size: 22rpx;
  padding: 10rpx 0 20rpx;
}

/* ---- 结算栏 ---- */
.checkout-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.all-check {
  display: flex;
  align-items: center;
  font-size: 26rpx;
  color: #666;
  margin-right: 20rpx;
}

.all-check .check {
  margin-right: 10rpx;
}

.total {
  flex: 1;
  text-align: right;
}

.total-label {
  font-size: 26rpx;
  color: #333;
}

.total-amount {
  color: #ff6b35;
  font-size: 38rpx;
  font-weight: 700;
}

.checkout-btn {
  margin-left: 20rpx;
  background: linear-gradient(135deg, #ff6b35, #ff9636);
  color: #fff;
  font-size: 28rpx;
  padding: 0 46rpx;
  height: 80rpx;
  line-height: 80rpx;
  border-radius: 40rpx;
}

.checkout-btn.disabled {
  opacity: 0.45;
}
</style>
