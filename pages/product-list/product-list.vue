<template>
  <view class="page">
    <!-- 搜索框 -->
    <view class="search-box">
      <input
        class="search-input"
        placeholder="搜索商品"
        :value="keyword"
        @input="onSearchInput"
        @confirm="onSearchConfirm"
      />
      <view class="search-btn" @tap="onSearchConfirm">搜索</view>
    </view>

    <!-- 分类筛选 -->
    <scroll-view class="chips" scroll-x>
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

    <!-- 商品列表 -->
    <view class="list">
      <product-card
        v-for="item in products"
        :key="item.id"
        :product="item"
        @click="onProductTap"
      />
    </view>

    <view v-if="!products.length" class="empty-tip">
      <view v-if="loading">加载中...</view>
      <block v-else>
        <image class="empty-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
        <view>暂无商品</view>
      </block>
    </view>
    <view v-else-if="!hasMore" class="load-more">没有更多了</view>
  </view>
</template>

<script setup>
/**
 * 商品列表页（pages/product-list）：搜索 + 分类筛选 + 分页列表。
 */
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { productApi } from '../../api/index.js'

const keyword = ref('')
const categories = ref([])
const activeCategory = ref(0)
const products = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const hasMore = ref(true)
const loading = ref(false)

onLoad((options) => {
  const opts = options || {}
  activeCategory.value = Number(opts.category_id || 0)
  keyword.value = opts.keyword || ''
  loadCategories()
  loadProducts(true)
})

onPullDownRefresh(() => {
  loadProducts(true).finally(() => uni.stopPullDownRefresh())
})

onReachBottom(() => {
  if (hasMore.value && !loading.value) {
    loadProducts(false)
  }
})

function onSearchInput(e) {
  keyword.value = (e.detail && e.detail.value) || ''
}

function onSearchConfirm() {
  loadProducts(true)
}

function onCategoryTap(categoryId) {
  const id = Number(categoryId || 0)
  if (id === activeCategory.value) return
  activeCategory.value = id
  loadProducts(true)
}

function loadCategories() {
  productApi
    .fetchCategories()
    .then((data) => {
      categories.value = (data && data.items) || []
    })
    .catch(() => {})
}

/** 加载一页商品（reset 覆盖列表）。 */
function loadProducts(reset) {
  if (loading.value) return Promise.resolve()
  loading.value = true
  const currentPage = reset ? 1 : page.value
  const params = {
    page: currentPage,
    page_size: pageSize.value,
    keyword: keyword.value,
  }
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
      hasMore.value = list.length >= pageSize.value
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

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
  padding: 20rpx;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.search-input {
  flex: 1;
  background: #fff;
  border-radius: 40rpx;
  padding: 14rpx 28rpx;
  font-size: 28rpx;
}

.search-btn {
  color: #ff6b35;
  font-size: 28rpx;
}

.chips {
  white-space: nowrap;
  margin: 24rpx 0;
}

.chip {
  display: inline-block;
  background: #fff;
  color: #666;
  border-radius: 30rpx;
  padding: 10rpx 30rpx;
  margin-right: 16rpx;
  font-size: 26rpx;
}

.chip.active {
  background: #ff6b35;
  color: #fff;
}

.load-more {
  text-align: center;
  color: #bbb;
  font-size: 24rpx;
  padding: 20rpx 0 40rpx;
}
</style>
