/**
 * 首页聚合接口。
 * 把后端相对图片地址补全为绝对地址，保证 <image> 在 App / 小程序中可加载。
 */
import { request } from '../utils/request.js'
import { assetUrl, normalizeProduct } from '../utils/assets.js'

/**
 * 首页数据（轮播 + 推荐商品 + 公告）。
 * @returns {Promise<{banners: Array, recommend_products: Array, notice: string}>}
 */
export function fetchHomeData() {
  return request({ url: '/home', method: 'GET' }).then((data) => {
    const d = data || {}
    return {
      banners: (d.banners || []).map((b) =>
        b ? { ...b, image_url: assetUrl(b.image_url) } : b,
      ),
      notice: d.notice || '',
      recommend_products: (d.recommend_products || []).map(normalizeProduct),
    }
  })
}

export default {
  fetchHomeData,
}
