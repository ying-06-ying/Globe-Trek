<template>
  <view>
    <view class="detail-page" v-if="product">
      <image v-if="product.cover" class="hero" :src="product.cover" mode="aspectFill" />
      <view v-else class="hero hero-ph">
        <image class="ph-icon-lg" src="/static/images/icons/dish.png" mode="aspectFit" />
      </view>
      <view class="card info-card">
        <view class="name">{{ product.name }}</view>
        <view class="price">
          <text class="currency">¥</text>
          <text>{{ product.price }}</text>
          <text v-if="product.original_price" class="origin">¥{{ product.original_price }}</text>
        </view>
        <view class="stats">已售 {{ product.sales || 0 }}</view>
        <view class="desc" v-if="product.description">{{ product.description }}</view>
      </view>

      <!-- 数量步进 -->
      <view class="card qty-card">
        <text>数量</text>
        <view class="stepper">
          <view class="step-btn" @tap="onMinus">-</view>
          <text class="qty">{{ quantity }}</text>
          <view class="step-btn plus" @tap="onPlus">+</view>
        </view>
      </view>
    </view>

    <view v-else class="empty-tip">
      <view v-if="loading">加载中...</view>
      <block v-else>
        <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
        <view>商品不存在</view>
      </block>
    </view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar" v-if="product">
      <view class="bar-btn cart" @tap="onAddCart">加入购物车</view>
      <view class="bar-btn buy" @tap="onBuyNow">立即点餐</view>
    </view>
  </view>
</template>

<script setup>
/**
 * 商品详情页（pages/product-detail）：数量步进 / 加入购物车 / 立即下单。
 */
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { productApi, cartApi } from '../../api/index.js'
import storage from '../../utils/storage.js'

const productId = ref(0)
const product = ref(null)
const quantity = ref(1)
const loading = ref(true)

onLoad((options) => {
  productId.value = Number((options && options.id) || 0)
  if (productId.value) loadDetail()
})

function loadDetail() {
  productApi
    .fetchProductDetail(productId.value)
    .then((data) => {
      product.value = data || null
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function onMinus() {
  if (quantity.value > 1) {
    quantity.value = quantity.value - 1
  }
}

function onPlus() {
  quantity.value = quantity.value + 1
}

/** 登录校验 -> 写入服务端购物车。 */
function onAddCart() {
  if (!storage.getToken()) {
    uni.navigateTo({ url: '/pages/login/login' })
    return
  }
  if (!product.value || quantity.value < 1) return
  cartApi
    .addItem(productId.value, quantity.value)
    .then((res) => {
      uni.showToast({ title: '已加入购物车', icon: 'success' })
      uni.showModal({
        title: '加入成功',
        content: `购物车已有 ${(res && res.total_quantity) || 0} 件商品，要去结算吗？`,
        confirmText: '去购物车',
        cancelText: '继续逛逛',
        success: (r) => {
          if (r.confirm) {
            uni.navigateTo({ url: '/pages/cart/cart' })
          }
        },
      })
    })
    .catch((err) => {
      uni.showToast({
        title: (err && err.message) || '加入购物车失败',
        icon: 'none',
      })
    })
}

/** 立即下单：登录校验 -> 确认订单页。 */
function onBuyNow() {
  if (!storage.getToken()) {
    uni.navigateTo({ url: '/pages/login/login' })
    return
  }
  if (!product.value || quantity.value < 1) return
  uni.navigateTo({
    url:
      '/pages/checkout/checkout?mode=now' +
      `&product_id=${productId.value}&quantity=${quantity.value}`,
  })
}
</script>

<style scoped>
.detail-page {
  padding-bottom: 140rpx;
}

.hero {
  width: 100%;
  height: 480rpx;
  background: #eee;
}

.hero-ph {
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-icon-lg {
  width: 220rpx;
  height: 220rpx;
  opacity: 0.9;
}

.info-card {
  margin: -40rpx 20rpx 20rpx;
  position: relative;
}

.name {
  font-size: 36rpx;
  font-weight: 600;
}

.price {
  margin-top: 12rpx;
  color: #ff6b35;
  font-size: 44rpx;
  font-weight: 700;
}

.currency {
  font-size: 28rpx;
}

.origin {
  color: #bbb;
  font-size: 26rpx;
  text-decoration: line-through;
  font-weight: 400;
  margin-left: 16rpx;
}

.stats {
  margin-top: 12rpx;
  color: #999;
  font-size: 24rpx;
}

.desc {
  margin-top: 16rpx;
  color: #666;
  line-height: 1.6;
  word-break: break-all;
}

.qty-card {
  margin: 0 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stepper {
  display: flex;
  align-items: center;
}

.step-btn {
  width: 56rpx;
  height: 56rpx;
  line-height: 52rpx;
  text-align: center;
  border-radius: 50%;
  background: #f0f0f0;
  font-size: 36rpx;
  color: #666;
}

.step-btn.plus {
  background: #ff6b35;
  color: #fff;
}

.qty {
  min-width: 80rpx;
  text-align: center;
  font-size: 32rpx;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.bar-btn {
  flex: 1;
  text-align: center;
  color: #fff;
  border-radius: 44rpx;
  line-height: 80rpx;
  font-size: 30rpx;
}

.cart {
  background: #ffb02e;
  margin-right: 20rpx;
}

.buy {
  background: #ff6b35;
}
</style>
