/**
 * 支付接口（第三方网关，非微信支付）。
 *
 * 真实流程：POST /pay/create -> 后端为第三方网关（彩虹易支付 / epay 类）构造签名参数，
 * 返回 {hosted_url, submit_url, params, form_html, virtual, ...}。
 * - hosted_url：由 web-view / 浏览器打开的桥接页，该页自动 POST 签名参数到网关收银台；
 * - notify / return 由后端处理，前端只需轮询 /pay/result。
 */
import { request } from '../utils/request.js'

/**
 * 为订单发起第三方网关支付。
 * @param {{order_no: string, pay_type?: string}} payload
 */
export function createPayment(payload) {
  return request({ url: '/pay/create', method: 'POST', data: payload })
}

/** 按订单号轮询支付结果。 */
export function fetchPayResult(orderNo) {
  return request({
    url: `/pay/result?order_no=${encodeURIComponent(orderNo)}`,
    method: 'GET',
  })
}

export default {
  createPayment,
  fetchPayResult,
}
