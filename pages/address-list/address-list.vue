<template>
  <view class="page-wrap">
    <view v-if="mode === 'select'" class="select-bar">
      点击选择本次下单使用的收货地址
    </view>

    <view v-if="loading" class="state-tip">加载中...</view>

    <block v-else-if="addresses.length">
      <view
        class="addr-item"
        :class="item.is_default ? 'is-default' : ''"
        v-for="(item, index) in addresses"
        :key="item.id"
        @tap="onItemTap(index)"
        hover-class="tap-hover"
      >
        <view class="head">
          <view class="head-left">
            <text class="name">{{ item.contact_name }}</text>
            <text class="phone">{{ item.contact_phone }}</text>
          </view>
          <view class="head-right">
            <text v-if="item.is_default" class="tag">默认</text>
            <text
              v-else-if="mode === 'manage'"
              class="set-link"
              @tap.stop="onSetDefault(index)"
            >设为默认</text>
          </view>
        </view>
        <view class="address" user-select>{{ item.full_address }}</view>
        <view v-if="mode === 'manage'" class="ops">
          <view class="op" @tap.stop="onEdit(index)">编辑</view>
          <view class="op del" @tap.stop="onDelete(index)">删除</view>
        </view>
      </view>
      <view v-if="mode === 'manage'" class="hint">
        下单时将优先使用默认地址，结算时也可随时切换其他地址
      </view>
    </block>

    <view v-else-if="!loading" class="empty-box">
      <view class="empty-text">还没有收货地址</view>
      <view class="empty-sub">添加收货地址后才能下单，可保存多个地址随时切换使用</view>
    </view>

    <view class="add-bar" @tap="onAdd">+ 新增收货地址</view>
  </view>
</template>

<script setup>
/**
 * 收货地址列表（pages/address-list）。
 *
 * 两种进入模式：
 *  - manage：从个人中心进入，支持编辑 / 删除 / 设为默认；
 *  - select：从结算页进入，点击行即选中该地址并回退。
 */
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { addressApi } from '../../api/index.js'
import { setSelectedAddressId } from '../../utils/storage.js'

const mode = ref('manage')
const loading = ref(true)
const addresses = ref([])

onLoad((options) => {
  mode.value = (options && options.mode === 'select') ? 'select' : 'manage'
})

onShow(() => {
  loadAddresses()
})

function loadAddresses() {
  loading.value = true
  addressApi
    .fetchAddresses()
    .then((res) => {
      addresses.value = (res && res.items) || []
    })
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '地址加载失败', icon: 'none' })
    })
    .finally(() => {
      loading.value = false
    })
}

function itemAt(index) {
  return addresses.value[Number(index)]
}

/** manage：打开编辑；select：选中并回退。 */
function onItemTap(index) {
  const item = itemAt(index)
  if (!item) return
  if (mode.value === 'select') {
    setSelectedAddressId(item.id)
    uni.navigateBack()
    return
  }
  uni.navigateTo({ url: `/pages/address-edit/address-edit?id=${item.id}&from=manage` })
}

function onSetDefault(index) {
  const item = itemAt(index)
  if (!item || item.is_default) return
  addressApi
    .setDefaultAddress(item.id)
    .then(() => loadAddresses())
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '操作失败', icon: 'none' })
    })
}

function onEdit(index) {
  const item = itemAt(index)
  if (!item) return
  uni.navigateTo({ url: `/pages/address-edit/address-edit?id=${item.id}&from=manage` })
}

function onDelete(index) {
  const item = itemAt(index)
  if (!item) return
  uni.showModal({
    title: '删除地址',
    content: `确定删除「${item.contact_name} · ${item.contact_phone}」的地址吗？`,
    confirmColor: '#ff6b35',
    success: (r) => {
      if (!r.confirm) return
      addressApi
        .deleteAddress(item.id)
        .then(() => {
          uni.showToast({ title: '已删除', icon: 'none' })
          loadAddresses()
        })
        .catch((err) => {
          uni.showToast({ title: (err && err.message) || '删除失败', icon: 'none' })
        })
    },
  })
}

function onAdd() {
  // select 模式下编辑器保存后直接回到结算页，新增的地址即为本单使用地址
  const from = mode.value === 'select' ? 'select' : 'manage'
  uni.navigateTo({ url: `/pages/address-edit/address-edit?from=${from}` })
}
</script>

<style scoped>
.page-wrap {
  padding: 24rpx 24rpx 200rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.select-bar {
  background: #fff4ee;
  color: #ff6b35;
  font-size: 24rpx;
  text-align: center;
  padding: 16rpx 20rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}

.state-tip {
  text-align: center;
  color: #bbb;
  padding: 120rpx 0;
  font-size: 26rpx;
}

.addr-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 26rpx 28rpx;
  margin-bottom: 20rpx;
  border-left: 8rpx solid transparent;
}

.addr-item.is-default {
  border-left-color: #ff6b35;
}

.tap-hover {
  background: #fafafa;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.head-left {
  display: flex;
  align-items: baseline;
}

.name {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  margin-right: 20rpx;
}

.phone {
  font-size: 26rpx;
  color: #666;
}

.head-right {
  display: flex;
  align-items: center;
}

.tag {
  font-size: 20rpx;
  color: #ff6b35;
  background: #fff1e8;
  border: 1rpx solid #ffd9c4;
  border-radius: 6rpx;
  padding: 2rpx 10rpx;
}

.set-link {
  font-size: 24rpx;
  color: #ff6b35;
}

.address {
  margin-top: 16rpx;
  font-size: 27rpx;
  color: #555;
  line-height: 1.7;
  word-break: break-all;
}

.ops {
  margin-top: 18rpx;
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.op {
  font-size: 25rpx;
  color: #666;
  margin-left: 44rpx;
  padding: 6rpx 0;
}

.op.del {
  color: #e54d42;
}

.hint {
  text-align: center;
  color: #bbb;
  font-size: 22rpx;
  margin: 10rpx 0 20rpx;
}

.empty-box {
  text-align: center;
  padding: 150rpx 40rpx;
}

.empty-text {
  font-size: 30rpx;
  color: #666;
}

.empty-sub {
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #aaa;
  line-height: 1.7;
}

.add-bar {
  position: fixed;
  left: 24rpx;
  right: 24rpx;
  bottom: calc(24rpx + env(safe-area-inset-bottom));
  height: 92rpx;
  border-radius: 46rpx;
  background: linear-gradient(135deg, #ff8a50, #ff6b35);
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(255, 107, 53, 0.3);
}
</style>
