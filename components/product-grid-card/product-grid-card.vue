<template>
  <view class="pg-card" @tap="onTap">
    <view class="pg-img-box">
      <image v-if="product.cover" class="pg-img" :src="product.cover" mode="aspectFill" lazy-load />
      <view v-else class="pg-img pg-placeholder">
        <image class="pg-ph-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
      </view>
      <view v-if="product.is_recommend" class="pg-badge">荐</view>
    </view>
    <view class="pg-body">
      <view class="pg-name">{{ product.name }}</view>
      <view v-if="product.sales" class="pg-sales">已售{{ product.sales }}</view>
      <view class="pg-bottom">
        <view class="pg-price">
          <text class="pg-currency">¥</text>
          <text>{{ product.price }}</text>
        </view>
        <view class="pg-add">＋</view>
      </view>
    </view>
  </view>
</template>

<script setup>
/**
 * 纵向商品卡片（components/product-grid-card）。
 * 用于首页「今日推荐」横滑条与「全部商品」两列宫格，点击同样交回页面处理。
 */
const props = defineProps({
  product: {
    type: Object,
    default: () => ({}),
  },
})

// 注意：事件名必须是 click，不能是 tap。
// uni-app 的 vue3 编译器会把模板里的 @tap 统一编译成 onClick，
// 所以父组件监听 @tap / @click 最终拿到的都是 onClick；
// 子组件若 emit('tap')，Vue 会去找 onTap 属性，永远匹配不上，点击就会静默失效。
const emit = defineEmits(['click'])

function onTap() {
  emit('click', { product: props.product })
}
</script>

<style scoped>
.pg-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  width: 100%;
}

.pg-img-box {
  position: relative;
  width: 100%;
  height: 300rpx;
  background: #f4f4f4;
}

.pg-img {
  width: 100%;
  height: 300rpx;
  border-radius: 16rpx 16rpx 0 0;
  background: #f4f4f4;
}

.pg-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}

.pg-ph-icon {
  width: 140rpx;
  height: 140rpx;
  opacity: 0.5;
}

.pg-badge {
  position: absolute;
  top: 12rpx;
  left: 12rpx;
  background: linear-gradient(135deg, #ff6b35, #ff9636);
  color: #fff;
  font-size: 20rpx;
  padding: 4rpx 14rpx;
  border-radius: 20rpx;
}

.pg-body {
  padding: 16rpx 20rpx 20rpx;
}

.pg-name {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  min-height: 78rpx;
}

.pg-sales {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: #b2b2b2;
}

.pg-bottom {
  margin-top: 12rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pg-price {
  color: #ff6b35;
  font-size: 34rpx;
  font-weight: 700;
}

.pg-currency {
  font-size: 22rpx;
  font-weight: 600;
}

.pg-add {
  width: 48rpx;
  height: 48rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff6b35, #ff9636);
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  text-align: center;
  line-height: 46rpx;
}
</style>
