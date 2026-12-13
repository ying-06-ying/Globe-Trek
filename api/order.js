/**
 * 订单接口。
 */
import { request } from '../utils/request.js'
import { assetUrl } from '../utils/assets.js'
import { toQuery } from '../utils/format.js'

function normalizeOrder(order) {
  if (!order) return order
  return {
    ...order,
    items: (order.items || []).map((it) =>
      it ? { ...it, product_image: assetUrl(it.product_image) } : it,
    ),
  }
}

/**
 * 我的订单列表。
 * @param {{page?: number, page_size?: number, status?: string}} params
 */
export function fetchOrders(params) {
  const qs = toQuery(params)
  return request({ url: `/orders${qs ? `?${qs}` : ''}`, method: 'GET' })
}

/**
 * 创建订单。
 * @param {{items: Array<{product_id: number, quantity: number}>, remark?: string,
 *          receiver_name?: string, receiver_phone?: string, receiver_address?: string}} payload
 */
export function createOrder(payload) {
  return request({ url: '/orders', method: 'POST', data: payload })
}

/** 按数字 id 查订单详情。 */
export function fetchOrderDetail(orderId) {
  return request({ url: `/orders/${orderId}`, method: 'GET' }).then(normalizeOrder)
}

/** 按业务订单号查详情（收银台只有 order_no 时用它取金额）。 */
export function fetchOrderByNo(orderNo) {
  return request({
    url: `/orders/by-no/${encodeURIComponent(orderNo)}`,
    method: 'GET',
  }).then(normalizeOrder)
}

/**
 * 取消订单。
 * @param {number} orderId
 * @param {{reason?: string}} payload
 */
export function cancelOrder(orderId, payload) {
  return request({ url: `/orders/${orderId}/cancel`, method: 'PUT', data: payload })
}

export default {
  fetchOrders,
  createOrder,
  fetchOrderDetail,
  fetchOrderByNo,
  cancelOrder,
}
