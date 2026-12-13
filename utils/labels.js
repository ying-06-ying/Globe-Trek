/**
 * 展示文案映射（原 utils/labels.wxs）。
 *
 * wxs 是微信小程序专有模板脚本，uni-app 跨端不支持，改为普通 JS 模块，
 * 在 Vue 模板中通过方法调用使用（App / H5 / 小程序行为一致）。
 */
const ORDER_STATUS = {
  pending_pay: '待付款',
  paid: '已支付',
  preparing: '制作中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '退款中',
  refunded: '已退款',
}

const PAY_TYPE = {
  wechat_pay: '微信支付',
  wxpay: '微信支付',
}

export function orderStatus(value) {
  return ORDER_STATUS[value] || value
}

export function payType(value) {
  return PAY_TYPE[value] || value
}

export default {
  orderStatus,
  payType,
}
