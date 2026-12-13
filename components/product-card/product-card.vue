<template>
  <view class="product-card" @tap="onTap">
    <image v-if="product.cover" class="cover" :src="product.cover" mode="aspectFill" lazy-load />
    <view v-else class="cover placeholder-cover">
      <image class="ph-icon" src="/static/images/icons/dish.png" mode="aspectFit" />
    </view>
    <view class="info">
      <view class="name">{{ product.name }}</view>
      <view class="desc">{{ product.description }}</view>
      <view class="bottom">
        <view class="price">
          <text class="currency">¥</text>
          <text>{{ product.price }}</text>
        </view>
        <view class="buy">去点</view>
      </view>
    </view>
  </view>
</template>

<script setup>
/**
 * 横向商品卡片（components/product-card）。
 * 仅负责展示，点击通过 emit('click') 交给页面决定路由。
 * 目录符合 components/组件名/组件名.vue，easycom 自动导入，页面无需注册。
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
.product-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
  display: flex;
  padding: 20rpx;
}

.cover {
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}

.placeholder-cover {
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-icon {
  width: 120rpx;
  height: 120rpx;
}

.info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desc {
  font-size: 24rpx;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 8rpx;
}

.bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
}

.price {
  color: #ff6b35;
  font-size: 36rpx;
  font-weight: 600;
}

.currency {
  font-size: 24rpx;
}

.buy {
  background: #ff6b35;
  color: #fff;
  font-size: 24rpx;
  padding: 8rpx 28rpx;
  border-radius: 30rpx;
}
</style>
