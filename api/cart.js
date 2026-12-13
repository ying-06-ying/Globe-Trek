/**
 * 购物车接口（服务端持久化，按登录用户隔离）。
 */
import { request } from '../utils/request.js'
import { assetUrl } from '../utils/assets.js'

function normalizeCart(payload) {
  const d = payload || {}
  return {
    ...d,
    items: (d.items || []).map((it) => (it ? { ...it, cover: assetUrl(it.cover) } : it)),
  }
}

/** 完整购物车：{ items, total_quantity, checked_amount, ... }。 */
export function fetchCart() {
  return request({ url: '/cart', method: 'GET' }).then(normalizeCart)
}

/** 轻量汇总，首页角标使用。 */
export function fetchSummary() {
  return request({ url: '/cart/summary', method: 'GET' })
}

/**
 * 加入一件商品（已存在则合并数量）。
 * @param {number} productId
 * @param {number} [quantity=1]
 */
export function addItem(productId, quantity) {
  return request({
    url: '/cart/items',
    method: 'POST',
    data: { product_id: productId, quantity: quantity || 1 },
  })
}

/**
 * 更新一行。
 * @param {number} itemId
 * @param {{quantity?: number, selected?: boolean}} patch
 */
export function updateItem(itemId, patch) {
  const data = {}
  if (typeof patch.quantity === 'number') data.quantity = patch.quantity
  if (typeof patch.selected === 'boolean') data.selected = patch.selected
  return request({ url: `/cart/items/${itemId}`, method: 'PUT', data })
}

/** 删除一行。 */
export function removeItem(itemId) {
  return request({ url: `/cart/items/${itemId}`, method: 'DELETE' })
}

/** 下单成功后按商品 id 批量清理购物车行。 */
export function removeByProducts(productIds) {
  return request({
    url: '/cart/remove',
    method: 'POST',
    data: { product_ids: (productIds || []).map(Number) },
  })
}

export default {
  fetchCart,
  fetchSummary,
  addItem,
  updateItem,
  removeItem,
  removeByProducts,
}
