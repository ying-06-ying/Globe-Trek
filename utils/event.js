/**
 * 组件 emit 载荷跨端解包与常用跳转（从 pages/index、pages/product-list 提取）。
 *
 * H5 下 emit 的载荷就是对象本身；小程序端 triggerEvent 会再包一层 detail，
 * 解包契约见 component-guidelines.md，实现收拢到此，页面不再各自复制。
 *
 * 页面侧优先用 openProductDetail(e)（跳商详的完整成品）；
 * unwrapEmitPayload(e) 是底层解包，仅当页面需要自定义载荷处理时才直接调用。
 */
export function unwrapEmitPayload(e) {
  return e && e.product ? e : (e && e.detail) || {}
}

/** 商品卡点击 -> 商详页（无 product.id 时静默忽略）。页面侧跳商详统一绑这个。 */
export function openProductDetail(e) {
  const payload = unwrapEmitPayload(e)
  const product = payload.product
  if (product && product.id) {
    uni.navigateTo({ url: `/pages/product-detail/product-detail?id=${product.id}` })
  }
}
