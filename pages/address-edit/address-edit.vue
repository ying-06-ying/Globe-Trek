<template>
  <view class="edit-page">
    <view class="card">
      <view class="row">
        <view class="label">收货人</view>
        <input
          class="input"
          placeholder="请填写收货人姓名"
          placeholder-class="ph"
          :value="form.contact_name"
          @input="onInput('contact_name', $event)"
          maxlength="20"
        />
      </view>

      <view class="row">
        <view class="label">联系电话</view>
        <input
          class="input"
          type="number"
          placeholder="请填写手机号"
          placeholder-class="ph"
          :value="form.contact_phone"
          @input="onInput('contact_phone', $event)"
          maxlength="11"
        />
      </view>

      <picker
        mode="selector"
        :range="schools"
        range-key="name"
        :value="schoolIndex"
        :disabled="schoolLoading || !schools.length"
        @change="onSchoolChange"
      >
        <view class="row picker-row">
          <view class="label">所在学校</view>
          <view class="pick-value" :class="schoolName ? '' : 'ph'">
            {{ schoolName || (schoolLoading ? '加载中...' : '请选择所在学校') }}
          </view>
          <view class="arrow">›</view>
        </view>
      </picker>
      <view v-if="!schoolLoading && !schools.length" class="school-hint">
        暂无可选学校，请联系商家在管理后台「区域管理」中添加
      </view>

      <view class="row area-row">
        <view class="label">详细地址</view>
        <textarea
          class="textarea"
          placeholder="楼栋、楼层、房间号等（必填）"
          placeholder-class="ph"
          :value="form.detail"
          @input="onInput('detail', $event)"
          maxlength="120"
          auto-height
        />
      </view>

      <view class="row switch-row">
        <view class="switch-label">设为默认地址</view>
        <switch :checked="isDefault" color="#ff6b35" @change="onDefaultChange" />
      </view>
    </view>

    <view class="save-btn" :class="saving ? 'disabled' : ''" @tap="onSave">
      {{ saving ? '保存中...' : '保存地址' }}
    </view>
  </view>
</template>

<script setup>
/**
 * 新增 / 编辑收货地址（pages/address-edit，按学校划分配送区域）。
 *
 * 「所在地区」已改为「所在学校」：选项来自后台区域管理（GET /schools，仅启用项），
 * 提交时发送 school_name。保存成功后把地址 id 写入结算共享 key，
 * 从 select 列表进入时回退两级，直接回到结算页。
 */
import { ref, reactive } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { addressApi, schoolApi } from '../../api/index.js'
import { setSelectedAddressId } from '../../utils/storage.js'

const id = ref(0)
const from = ref('manage')
const saving = ref(false)
const form = reactive({ contact_name: '', contact_phone: '', detail: '' })
const isDefault = ref(false)
const schools = ref([])
const schoolLoading = ref(true)
const schoolIndex = ref(-1)
const schoolName = ref('')

onLoad((options) => {
  const opts = options || {}
  id.value = Number(opts.id || 0)
  from.value = opts.from || 'manage'
  if (id.value) loadAddress(id.value)
})

onShow(() => {
  loadSchools()
})

function loadAddress(addressId) {
  addressApi
    .fetchAddress(addressId)
    .then((d) => {
      if (!d) return
      form.contact_name = d.contact_name || ''
      form.contact_phone = d.contact_phone || ''
      form.detail = d.detail || ''
      isDefault.value = !!d.is_default
      schoolName.value = d.school_name || ''
      syncSchoolSelection()
    })
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '地址加载失败', icon: 'none' })
    })
}

function loadSchools() {
  schoolApi
    .fetchSchools()
    .then((res) => {
      const list = (res && res.items) || []
      schools.value = list
      schoolLoading.value = false
      syncSchoolSelection()
    })
    .catch(() => {
      schoolLoading.value = false
    })
}

/** 已保存的学校若仍在启用列表中，则对齐 picker 选中项。 */
function syncSchoolSelection() {
  const name = schoolName.value
  if (!name || !schools.value.length) return
  const index = schools.value.findIndex((s) => s.name === name)
  if (index >= 0 && index !== schoolIndex.value) {
    schoolIndex.value = index
  }
}

function onInput(field, e) {
  if (!field) return
  form[field] = (e.detail && e.detail.value) || ''
}

function onSchoolChange(e) {
  const index = Number(e.detail.value)
  const school = schools.value[index]
  if (!school) return
  schoolIndex.value = index
  schoolName.value = school.name
}

function onDefaultChange(e) {
  isDefault.value = !!e.detail.value
}

function onSave() {
  if (saving.value) return
  const name = (form.contact_name || '').trim()
  const phone = (form.contact_phone || '').trim()
  const school = (schoolName.value || '').trim()
  const detail = (form.detail || '').trim()
  if (!name) {
    uni.showToast({ title: '请填写收货人姓名', icon: 'none' })
    return
  }
  if (!/^\d{5,20}$/.test(phone)) {
    uni.showToast({ title: '请填写正确的联系电话', icon: 'none' })
    return
  }
  if (!school) {
    uni.showToast({
      title: schools.value.length ? '请选择所在学校' : '暂无可选学校，请联系商家配置',
      icon: 'none',
    })
    return
  }
  if (!detail) {
    uni.showToast({ title: '请填写详细地址', icon: 'none' })
    return
  }

  const payload = {
    contact_name: name,
    contact_phone: phone,
    school_name: school,
    detail,
    is_default: isDefault.value,
  }
  saving.value = true
  const promise = id.value
    ? addressApi.updateAddress(id.value, payload)
    : addressApi.createAddress(payload)
  promise
    .then((res) => {
      const savedId = (res && res.id) || id.value
      setSelectedAddressId(savedId)
      uni.showToast({ title: '保存成功', icon: 'success' })
      // select 来源：一次回退列表 + 编辑器共两级，直接回到结算页
      const delta = from.value === 'select' ? 2 : 1
      setTimeout(() => uni.navigateBack({ delta }), 400)
    })
    .catch((err) => {
      uni.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' })
    })
    .finally(() => {
      saving.value = false
    })
}
</script>

<style scoped>
.edit-page {
  padding: 24rpx 24rpx 160rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 0 28rpx;
}

.row {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid #f4f4f4;
}

.row:last-child {
  border-bottom: none;
}

.label {
  width: 150rpx;
  font-size: 28rpx;
  color: #333;
  flex-shrink: 0;
}

.input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
}

.ph {
  color: #bbb;
}

.picker-row {
  position: relative;
}

.pick-value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.arrow {
  font-size: 34rpx;
  color: #ccc;
  margin-left: 10rpx;
  line-height: 1;
}

.area-row {
  align-items: flex-start;
}

.textarea {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  min-height: 72rpx;
  line-height: 1.6;
}

.switch-row {
  justify-content: space-between;
}

.switch-label {
  font-size: 28rpx;
  color: #333;
}

.save-btn {
  margin-top: 48rpx;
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

.save-btn.disabled {
  opacity: 0.6;
}

.school-hint {
  font-size: 24rpx;
  color: #ff6b35;
  padding: 16rpx 0 4rpx 150rpx;
  line-height: 1.5;
}
</style>
