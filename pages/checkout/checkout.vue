<template>
  <view class="checkout-page">
    <!-- 加载 -->
    <view v-if="loading" class="state-tip">加载中...</view>

    <block v-else>
      <!-- 地址卡片 -->
      <view class="addr-card" @tap="onChangeAddress" hover-class="tap-hover">
        <view v-if="current" class="addr-has">
          <view class="addr-head">
            <view class="addr-top">
              <text class="addr-name">{{ current.contact_name }}</text>
              <text class="addr-phone">{{ current.contact_phone }}</text>
              <text v-if="current.is_default" class="addr-tag">默认</text>
            </view>
            <text class="addr-detail" user-select>{{ current.full_address }}</text>
          </view>
          <view class="addr-more">
            <text>切换地址</text>
            <text class="addr-arrow">›</text>
          </view>
        </view>
        <view v-else class="addr-empty">
          <view class="addr-empty-main">+ 添加收货地址</view>
          <view class="addr-empty-sub">下单前必须填写收货地址，点击添加</view>
        </view>
      </view>

      <!-- 商品清单 -->
      <view v-if="lines.length" class="card">
        <view class="section-title">商品清单</view>
        <view class="line" v-for="(item, index) in lines" :key="index">
          <image v-if="item.cover" class="line-thumb" :src="item.cover" mode="aspectFill" />
          <image v-else class="line-thumb thumb-ph" src="/static/images/icons/dish.png" mode="aspectFit" />
          <view class="line-info">
            <view class="line-name">{{ item.name }}</view>
            <view class="line-price">¥{{ item.price }}</view>
          </view>
          <view class="line-qty">×{{ item.quantity }}</view>
        </view>
        <view class="total-row">
          <text class="total-label">合计</text>
          <text class="total-amount">¥{{ totalAmount }}</text>
        </view>
      </view>
      <view v-else class="card empty-card">
        <view class="empty-text">没有可结算的商品</view>
        <view class="empty-btn" @tap="goShopping">返回重新选购</view>
      </view>

      <!-- 备注 -->
      <view class="card">
        <view class="section-title">订单备注</view>
        <textarea
          class="remark"
          placeholder="选填：口味偏好、餐具数量等"
          placeholder-class="ph"
          :value="remark"
          @input="onRemark"
          maxlength="255"
        />
      </view>
    </block>

    <!-- 提交栏 -->
    <view class="submit-bar" v-if="!loading">
      <view class="bar-total">
        <text class="bar-label">应付：</text>
        <text class="bar-amount">¥{{ totalAmount }}</text>
      </view>
      <view class="submit-btn" :class="canSubmit ? '' : 'disabled'" @tap="onSubmit">
        {{ submitting ? '提交中...' : '提交订单' }}
      </view>
    </view>
  </view>
</template>

<script setup>
/**
 * 确认订单页（pages/checkout）。
 *
 * 两种下单入口：
 *  - mode=cart：结算购物车中已勾选的行；
 *  - mode=now：从商品详情直接下单的单品。
 *
 * 收货地址是必填项：顶部卡片展示当前使用地址（记忆选择 > 默认 > 最新），
 * 可进入地址列表切换；无地址时引导新增，新增完成前不可提交。
 */
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { addressApi, cartApi, productApi, orderApi } from '../../api/index.js'
import { money } from '../../utils/format.js'
import { getSelectedAddressId, setSelectedAddressId } from '../../utils/storage.js'

const mode = ref('cart')
const productId = ref(0)
const quantity = ref(1)
const loading = ref(true)
const current = ref(null)
const lines = ref([])
const itemCount = ref(0)
const totalAmount = ref('0.00')
const productIds = ref([])
const remark = ref('')
const submitting = ref(false)

const canSubmit = computed(() => !!current.value && !!lines.value.length && !submitting.value)

onLoad((options) => {
  const opts = options || {}
  mode.value = opts.mode === 'now' ? 'now' : 'cart'
  productId.value = Number(opts.product_id || 0)
  quantity.value = Math.max(1, Number(opts.quantity || 1))
})

onShow(() => {
  loadData()
})

function loadData() {
  loading.value = true
  Promise.all([loadAddresses(), loadGoods()])
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

/** 选中在用地址：记忆选择 > 默认 > 最新。 */
function loadAddresses() {
  return addressApi
    .fetchAddresses()
    .then((res) => {
      const list = (res && res.items) || []
      let target = null
      const remembered = getSelectedAddressId()
      if (remembered) {
        // 两侧 String 归一：兼容历史上以 number 存入的 remembered 与后端 number id
        target = list.find((a) => String(a.id) === String(remembered)) || null
      }
      if (!target) target = list.find((a) => a.is_default) || null
      if (!target) target = list[0] || null
      if (target) setSelectedAddressId(target.id)
      current.value = target
    })
    .catch(() => {
      current.value = null
    })
}

function loadGoods() {
  if (mode.value === 'now') return loadNowLine()
  return cartApi.fetchCart().then((res) => {
    const items = (res && res.items) || []
    const checked = items.filter((it) => it.selected && it.valid)
    const amount = checked.reduce(
      (sum, it) => sum + (Number(it.price) || 0) * Number(it.quantity || 0),
      0,
    )
    lines.value = checked.map((it) => ({
      id: it.product_id,
      name: it.product_name,
      cover: it.cover,
      price: it.price,
      quantity: it.quantity,
    }))
    itemCount.value = checked.reduce((sum, it) => sum + Number(it.quantity || 0), 0)
    productIds.value = checked.map((it) => it.product_id)
    totalAmount.value = money(amount)
  })
}

/** 立即购买：从服务端取该商品的最新价格。 */
function loadNowLine() {
  const pid = productId.value
  if (!pid) {
    lines.value = []
    totalAmount.value = '0.00'
    productIds.value = []
    return Promise.reject(new Error('缺少商品参数'))
  }
  return productApi.fetchProductDetail(pid).then((p) => {
    if (!p) throw new Error('商品不存在或已下架')
    const qty = quantity.value
    lines.value = [
      {
        id: pid,
        name: p.name,
        cover: p.cover,
        price: p.price,
        quantity: qty,
      },
    ]
    itemCount.value = qty
    productIds.value = [pid]
    totalAmount.value = money((Number(p.price) || 0) * qty)
  })
}

/** 打开地址选择器；列表为空时引导新增。 */
function onChangeAddress() {
  uni.navigateTo({ url: '/pages/address-list/address-list?mode=select' })
}

function onRemark(e) {
  remark.value = (e.detail && e.detail.value) || ''
}

function onSubmit() {
  if (submitting.value) return
  const address = current.value
  if (!address) {
    uni.showToast({ title: '请先添加收货地址', icon: 'none' })
    onChangeAddress()
    return
  }
  if (!lines.value.length) {
    uni.showToast({ title: '下单商品为空，请返回重新选择', icon: 'none' })
    return
  }
  submitting.value = true
  const payload = {
    items: lines.value.map((l) => ({ product_id: l.id, quantity: l.quantity })),
    remark: (remark.value || '').trim(),
    receiver_name: address.contact_name,
    receiver_phone: address.contact_phone,
    receiver_address: address.full_address,
  }
  orderApi
    .createOrder(payload)
    .then((data) => {
      // 清理已下单的购物车行（尽力而为，不阻塞支付）
      const clear =
        mode.value === 'cart' && productIds.value.length
          ? cartApi.removeByProducts(productIds.value).catch(() => null)
          : Promise.resolve(null)
      return clear.then(() => data)
    })
    .then((data) => {
      if (!data || !data.order_no) throw new Error('下单失败，请重试')
      uni.navigateTo({
        url:
          `/pages/pay/pay?id=${data.id || 0}` +
          `&order_no=${encodeURIComponent(data.order_no)}`,
      })
    })
    .catch((err) => {
      uni.showToast({
        title: (err && err.message) || '下单失败，请重试',
        icon: 'none',
      })
    })
    .finally(() => {
      submitting.value = false
    })
}

function goShopping() {
  uni.navigateBack({
    fail: () => uni.switchTab({ url: '/pages/index/index' }),
  })
}
</script>

<style scoped>
.checkout-page {
  padding: 24rpx 24rpx 200rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.state-tip {
  text-align: center;
  color: #bbb;
  padding: 140rpx 0;
  font-size: 26rpx;
}

/* ----- 地址卡片 ----- */
.addr-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  border-left: 8rpx solid #ff6b35;
}

.tap-hover {
  background: #fafafa;
}

.addr-has {
  flex: 1;
  min-width: 0;
}

.addr-top {
  display: flex;
  align-items: baseline;
}

.addr-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  margin-right: 20rpx;
}

.addr-phone {
  font-size: 26rpx;
  color: #666;
}

.addr-tag {
  font-size: 20rpx;
  color: #ff6b35;
  background: #fff1e8;
  border: 1rpx solid #ffd9c4;
  border-radius: 6rpx;
  padding: 2rpx 10rpx;
  margin-left: 14rpx;
}

.addr-detail {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  color: #555;
  line-height: 1.7;
  word-break: break-all;
}

.addr-more {
  margin-left: 20rpx;
  color: #999;
  font-size: 24rpx;
  flex-shrink: 0;
  text-align: right;
}

.addr-arrow {
  margin-left: 6rpx;
}

.addr-empty {
  flex: 1;
}

.addr-empty-main {
  font-size: 30rpx;
  color: #ff6b35;
  font-weight: 600;
}

.addr-empty-sub {
  margin-top: 10rpx;
  font-size: 23rpx;
  color: #999;
}

/* ----- 商品卡片 ----- */
.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 26rpx 28rpx;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid #f4f4f4;
  margin-bottom: 6rpx;
}

.line {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
}

.line-thumb {
  width: 96rpx;
  height: 96rpx;
  border-radius: 10rpx;
  background: #f6f6f6;
  flex-shrink: 0;
}

.thumb-ph {
  padding: 10rpx;
  box-sizing: border-box;
}

.line-info {
  flex: 1;
  min-width: 0;
  margin: 0 20rpx;
}

.line-name {
  font-size: 28rpx;
  color: #333;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.line-price {
  margin-top: 12rpx;
  font-size: 26rpx;
  color: #ff6b35;
}

.line-qty {
  font-size: 26rpx;
  color: #999;
  flex-shrink: 0;
}

.total-row {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  padding-top: 16rpx;
  border-top: 1rpx solid #f4f4f4;
}

.total-label {
  font-size: 26rpx;
  color: #666;
  margin-right: 14rpx;
}

.total-amount {
  font-size: 36rpx;
  font-weight: 600;
  color: #ff6b35;
}

.empty-card {
  padding: 60rpx 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-text {
  color: #999;
  font-size: 26rpx;
}

.empty-btn {
  margin-top: 24rpx;
  color: #ff6b35;
  font-size: 26rpx;
  border: 1rpx solid #ff6b35;
  border-radius: 34rpx;
  padding: 12rpx 40rpx;
}

/* ----- 备注 ----- */
.remark {
  width: 100%;
  margin-top: 16rpx;
  min-height: 88rpx;
  font-size: 27rpx;
  line-height: 1.6;
  box-sizing: border-box;
}

.ph {
  color: #bbb;
}

/* ----- 提交栏 ----- */
.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.bar-total {
  display: flex;
  align-items: baseline;
}

.bar-label {
  font-size: 26rpx;
  color: #333;
}

.bar-amount {
  font-size: 40rpx;
  font-weight: 600;
  color: #ff6b35;
}

.submit-btn {
  height: 88rpx;
  padding: 0 56rpx;
  border-radius: 44rpx;
  background: linear-gradient(135deg, #ff8a50, #ff6b35);
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 20rpx rgba(255, 107, 53, 0.3);
}

.submit-btn.disabled {
  opacity: 0.55;
  box-shadow: none;
}
</style>
