<template>
  <view class="page">
    <!-- 搜索入口 -->
    <view class="search-bar" @tap="onSearchTap">
      <image class="search-icon" src="/static/images/icons/search.png" mode="aspectFit" />
      <text class="search-text">搜索美食</text>
      <view class="search-go">搜索</view>
      <view class="cart-entry" @tap.stop="onCartTap">
        <text class="cart-label">购物车</text>
        <view v-if="cartCount > 0" class="cart-badge">{{ cartCount > 99 ? '99+' : cartCount }}</view>
      </view>
    </view>

    <!-- 店铺公告 -->
    <view v-if="notice" class="notice">{{ notice }}</view>

    <!-- 轮播 -->
    <view v-if="banners.length" class="banner-wrap">
      <swiper
        class="banner-swiper"
        :indicator-dots="true"
        indicator-active-color="#ff6b35"
        :autoplay="true"
        :circular="true"
        interval="4000"
      >
        <swiper-item
          v-for="(item, index) in banners"
          :key="item.id"
          @tap="onBannerTap(index)"
        >
          <image class="banner-img" :src="item.image_url" mode="aspectFill" />
        </swiper-item>
      </swiper>
    </view>

    <!-- 今日推荐 -->
    <block v-if="recommendProducts.length">
      <view class="section-head">
        <text class="section-title">今日推荐</text>
        <text class="section-more" @tap.stop="onMoreTap">全部商品 ›</text>
      </view>
      <scroll-view class="recommend-scroll" scroll-x :show-scrollbar="false">
        <view class="recommend-track">
          <view
            class="recommend-item"
            v-for="item in recommendProducts"
            :key="item.id"
          >
            <product-grid-card :product="item" @click="onProductTap" />
          </view>
        </view>
      </scroll-view>
    </block>

    <!-- 分类筛选 -->
    <scroll-view class="chips" scroll-x :show-scrollbar="false">
      <view
        class="chip"
        :class="activeCategory === 0 ? 'active' : ''"
        @tap="onCategoryTap(0)"
      >全部</view>
      <view
        v-for="item in categories"
        :key="item.id"
        class="chip"
        :class="activeCategory === item.id ? 'active' : ''"
        @tap="onCategoryTap(item.id)"
      >{{ item.name }}</view>
    </scroll-view>

    <!-- 全部商品 -->
    <view class="grid-head">
      <text class="grid-title">全部商品</text>
      <text v-if="total" class="grid-count">共 {{ total }} 款</text>
    </view>

    <view class="product-grid">
      <view class="grid-cell" v-for="item in products" :key="item.id">
        <product-grid-card :product="item" @click="onProductTap" />
      </view>
    </view>

    <!-- 列表状态 -->
    <view v-if="!products.length" class="empty-tip">
      <view v-if="loading">加载中...</view>
      <block v-else-if="loadError">
        <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
        <view>商品加载失败，请检查网络或服务是否可用</view>
        <view v-if="loadErrorDetail" class="error-detail">{{ loadErrorDetail }}</view>
        <view class="retry-btn" @tap="onRetry">重新加载</view>
      </block>
      <block v-else>
        <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
        <view>{{ activeCategory ? '该分类暂无商品' : '暂无商品' }}</view>
      </block>
    </view>
    <view v-else-if="!hasMore && products.length" class="load-more">已经到底啦</view>
    <view v-else-if="loading && products.length" class="load-more">加载中...</view>
  </view>
</template>

<script setup>
/**
 * 首页（pages/index）：搜索入口 / 公告 / 轮播 / 今日推荐 / 分类筛选 / 全部商品分页。
 */
import { ref } from 'vue'
import { onLoad, onShow, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { homeApi, productApi, cartApi } from '../../api/index.js'
import storage from '../../utils/storage.js'

const PAGE_SIZE = 10

const loading = ref(false)
const banners = ref([])
const notice = ref('')
const recommendProducts = ref([])
const categories = ref([])
const activeCategory = ref(0)
const products = ref([])
const page = ref(1)
const total = ref(0)
const hasMore = ref(true)
const cartCount = ref(0)
const loadError = ref(false)
const loadErrorDetail = ref('')

/** 把请求层的错误压成一行可读文本，便于在真机/浏览器上直接定位问题。 */
function describeError(err) {
  if (!err) return ''
  const msg = err.message || err.errMsg || ''
  const url = err.url || ''
  if (msg && url) return `${msg} · ${url}`
  return msg || url
}

onLoad(() => {
  loadHome()
  loadCategories()
  loadProducts(true)
  refreshCartCount()
})

onShow(() => {
  refreshCartCount()
})

/** 购物车角标（未登录不发请求）。 */
function refreshCartCount() {
  if (!storage.getToken()) {
    cartCount.value = 0
    return Promise.resolve()
  }
  return cartApi
    .fetchSummary()
    .then((d) => {
      cartCount.value = (d && d.total_quantity) || 0
    })
    .catch(() => {
      cartCount.value = 0
    })
}

function onCartTap() {
  if (!storage.getToken()) {
    uni.navigateTo({ url: '/pages/login/login' })
    return
  }
  uni.navigateTo({ url: '/pages/cart/cart' })
}

onPullDownRefresh(() => {
  Promise.all([loadHome(), loadCategories(), loadProducts(true)]).finally(() =>
    uni.stopPullDownRefresh(),
  )
})

onReachBottom(() => {
  if (hasMore.value && !loading.value) {
    loadProducts(false)
  }
})

/** 轮播 / 公告 / 推荐位。 */
function loadHome() {
  return homeApi
    .fetchHomeData()
    .then((data) => {
      const d = data || {}
      banners.value = d.banners || []
      notice.value = d.notice || ''
      recommendProducts.value = d.recommend_products || []
    })
    .catch(() => {
      // 首页保留上一次数据，服务不可达不致命
    })
}

/** 分类筛选条。 */
function loadCategories() {
  return productApi
    .fetchCategories()
    .then((data) => {
      categories.value = (data && data.items) || []
    })
    .catch(() => {})
}

/** 商品流：reset=true 重置列表，否则追加下一页。 */
function loadProducts(reset) {
  if (!reset && loading.value) return Promise.resolve()
  const currentPage = reset ? 1 : page.value
  loading.value = true

  const params = { page: currentPage, page_size: PAGE_SIZE }
  if (activeCategory.value) {
    params.category_id = activeCategory.value
  }

  return productApi
    .fetchProducts(params)
    .then((data) => {
      const d = data || {}
      const list = d.items || []
      products.value = reset ? list : products.value.concat(list)
      total.value = d.total || 0
      page.value = currentPage + 1
      hasMore.value = list.length >= PAGE_SIZE
      loadError.value = false
      loadErrorDetail.value = ''
    })
    .catch((err) => {
      // 分页失败保留当前列表；整页刷新失败时给出可重试提示
      if (reset) {
        loadError.value = true
        loadErrorDetail.value = describeError(err)
      }
    })
    .finally(() => {
      loading.value = false
    })
}

/** 加载失败后手动重试整页数据。 */
function onRetry() {
  loadError.value = false
  loadErrorDetail.value = ''
  Promise.all([loadHome(), loadCategories(), loadProducts(true)])
}

function onSearchTap() {
  uni.navigateTo({ url: '/pages/product-list/product-list' })
}

function onMoreTap() {
  uni.navigateTo({ url: '/pages/product-list/product-list' })
}

function onCategoryTap(categoryId) {
  const id = Number(categoryId || 0)
  if (id === activeCategory.value) return
  activeCategory.value = id
  loadProducts(true)
}

/** 轮播点击：按 link_type 分发。 */
function onBannerTap(index) {
  const banner = banners.value[index]
  if (!banner) return
  const type = banner.link_type || ''
  const value = banner.link_value || ''
  if (type === 'product' && value) {
    uni.navigateTo({ url: `/pages/product-detail/product-detail?id=${value}` })
  } else if (type === 'category' && value) {
    uni.navigateTo({ url: `/pages/product-list/product-list?category_id=${value}` })
  } else if (type === 'url' && value) {
    uni.setClipboardData({
      data: value,
      success: () => uni.showToast({ title: '链接已复制', icon: 'none' }),
    })
  }
}

/** 推荐位与宫格统一下发，参数来自组件 emit。 */
function onProductTap(e) {
  // H5 下 emit 的载荷就是对象本身；小程序端 triggerEvent 会再包一层 detail
  const payload = e && e.product ? e : (e && e.detail) || {}
  const product = payload.product
  if (product && product.id) {
    uni.navigateTo({ url: `/pages/product-detail/product-detail?id=${product.id}` })
  }
}
</script>

<style scoped>
.page {
  padding: 20rpx 20rpx 40rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

/* ---- search ---- */
.search-bar {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 40rpx;
  padding: 14rpx 14rpx 14rpx 28rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.search-icon {
  width: 34rpx;
  height: 34rpx;
  margin-right: 14rpx;
  flex-shrink: 0;
}

.search-text {
  flex: 1;
  color: #999;
  font-size: 26rpx;
}

.search-go {
  background: linear-gradient(135deg, #ff6b35, #ff9636);
  color: #fff;
  font-size: 24rpx;
  padding: 8rpx 26rpx;
  border-radius: 30rpx;
  flex-shrink: 0;
}

.cart-entry {
  position: relative;
  margin-left: 14rpx;
  flex-shrink: 0;
  background: #fff6ee;
  border: 2rpx solid #ffe0cc;
  color: #ff6b35;
  font-size: 24rpx;
  line-height: 1;
  padding: 13rpx 18rpx;
  border-radius: 30rpx;
}

.cart-badge {
  position: absolute;
  top: -14rpx;
  right: -8rpx;
  min-width: 30rpx;
  height: 30rpx;
  line-height: 30rpx;
  padding: 0 6rpx;
  border-radius: 20rpx;
  background: #ff4d2e;
  color: #fff;
  font-size: 20rpx;
  text-align: center;
  box-sizing: border-box;
}

/* ---- notice ---- */
.notice {
  margin-top: 20rpx;
  background: #fff7e6;
  color: #b36b00;
  padding: 14rpx 24rpx;
  border-radius: 12rpx;
  font-size: 24rpx;
}

/* ---- banner ---- */
.banner-wrap {
  margin-top: 20rpx;
  border-radius: 20rpx;
  overflow: hidden;
}

.banner-swiper {
  height: 300rpx;
}

.banner-img {
  width: 100%;
  height: 300rpx;
}

/* ---- section heads ---- */
.section-head {
  margin: 30rpx 4rpx 18rpx;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.section-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #222;
}

.section-title::before {
  content: '';
  display: inline-block;
  width: 8rpx;
  height: 30rpx;
  border-radius: 4rpx;
  background: linear-gradient(180deg, #ff6b35, #ff9636);
  margin-right: 12rpx;
  vertical-align: -4rpx;
}

.section-more {
  font-size: 24rpx;
  color: #999;
}

/* ---- recommend strip ---- */
.recommend-scroll {
  width: 100%;
}

.recommend-track {
  display: flex;
  padding: 4rpx 0 6rpx;
}

.recommend-item {
  width: 300rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
  box-shadow: 0 6rpx 18rpx rgba(0, 0, 0, 0.05);
  border-radius: 16rpx;
}

.recommend-item:last-child {
  margin-right: 0;
}

/* ---- category chips ---- */
.chips {
  margin-top: 24rpx;
  white-space: nowrap;
  width: 100%;
}

.chip {
  display: inline-block;
  padding: 12rpx 34rpx;
  margin-right: 18rpx;
  border-radius: 32rpx;
  background: #fff;
  color: #555;
  font-size: 26rpx;
  border: 2rpx solid #f0f0f0;
}

.chip.active {
  background: #fff1ea;
  color: #ff6b35;
  border-color: #ff6b35;
  font-weight: 600;
}

/* ---- all product grid ---- */
.grid-head {
  margin: 28rpx 4rpx 18rpx;
  display: flex;
  align-items: baseline;
}

.grid-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #222;
}

.grid-count {
  margin-left: 12rpx;
  font-size: 22rpx;
  color: #bbb;
}

.product-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.grid-cell {
  width: 344rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 6rpx 18rpx rgba(0, 0, 0, 0.05);
  border-radius: 16rpx;
}

/* ---- footer states ---- */
.empty-tip {
  margin-top: 60rpx;
  text-align: center;
  color: #999;
  font-size: 26rpx;
}

.empty-icon {
  width: 160rpx;
  height: 160rpx;
  margin: 0 auto 16rpx;
  opacity: 0.55;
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
  padding: 24rpx 0;
  text-align: center;
  color: #bbb;
  font-size: 24rpx;
}
</style>
