/**
 * 商品浏览接口。
 */
import { request } from '../utils/request.js'
import { assetUrl, normalizeProduct } from '../utils/assets.js'
import { toQuery } from '../utils/format.js'

/**
 * 在售商品分页列表。
 * @param {{page?: number, page_size?: number, keyword?: string, category_id?: number}} params
 */
export function fetchProducts(params) {
  const qs = toQuery(params)
  return request({ url: `/products${qs ? `?${qs}` : ''}`, method: 'GET' }).then((data) => {
    const d = data || {}
    return { ...d, items: (d.items || []).map(normalizeProduct) }
  })
}

/** 商品详情。 */
export function fetchProductDetail(productId) {
  return request({ url: `/products/${productId}`, method: 'GET' }).then(normalizeProduct)
}

/** 启用的分类（筛选条）。 */
export function fetchCategories() {
  return request({ url: '/categories', method: 'GET' }).then((data) => {
    const d = data || {}
    return {
      ...d,
      items: (d.items || []).map((c) => (c ? { ...c, icon_url: assetUrl(c.icon_url) } : c)),
    }
  })
}

export default {
  fetchProducts,
  fetchProductDetail,
  fetchCategories,
}
