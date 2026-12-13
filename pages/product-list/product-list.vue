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
        @click="openProductDetail"
      />
    </view>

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
import { openProductDetail } from '../../utils/event.js'

const PAGE_SIZE = 10

const keyword = ref('')
const categories = ref([])
const activeCategory = ref(0)
const products = ref([])
const page = ref(1)
const total = ref(0)
const hasMore = ref(true)
const loading = ref(false)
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

/** 加载一页商品（reset 覆盖列表）。
 *  守卫约定：追加被 loading 挡；reset 放行，用递增请求序号作废过期响应（筛选连点竞态）。 */
let loadSeq = 0
function loadProducts(reset) {
  if (!reset && loading.value) return Promise.resolve()
  const seq = ++loadSeq
  loading.value = true
  const currentPage = reset ? 1 : page.value
  const params = {
    page: currentPage,
    page_size: PAGE_SIZE,
    keyword: keyword.value,
  }
  if (activeCategory.value) {
    params.category_id = activeCategory.value
  }
  return productApi
    .fetchProducts(params)
    .then((data) => {
      if (seq !== loadSeq) return // 过期响应丢弃（筛选连点竞态）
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
  loadProducts(true)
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
  padding: 20rpx 0 40rpx;
}
</style>
