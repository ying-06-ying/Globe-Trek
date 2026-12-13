/**
 * 收货地址接口（需登录）。
 */
import { request } from '../utils/request.js'

/** 当前用户地址簿（默认地址优先）。 */
export function fetchAddresses() {
  return request({ url: '/addresses', method: 'GET' }).then((data) => {
    const d = data || {}
    return { items: d.items || [], total: d.total || 0 }
  })
}

/** 单条地址详情，用于回填编辑页。 */
export function fetchAddress(id) {
  return request({ url: `/addresses/${id}`, method: 'GET' })
}

/**
 * 新建地址（按学校划分配送区域）。
 * @param {{contact_name: string, contact_phone: string, school_name: string,
 *          detail: string, is_default?: boolean}} payload
 */
export function createAddress(payload) {
  return request({ url: '/addresses', method: 'POST', data: payload })
}

/** 覆盖更新自己的地址。 */
export function updateAddress(id, payload) {
  return request({ url: `/addresses/${id}`, method: 'PUT', data: payload })
}

/** 删除地址。 */
export function deleteAddress(id) {
  return request({ url: `/addresses/${id}`, method: 'DELETE' })
}

/** 设为唯一默认地址。 */
export function setDefaultAddress(id) {
  return request({ url: `/addresses/${id}/default`, method: 'PUT' })
}

export default {
  fetchAddresses,
  fetchAddress,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
}
