/**
 * 媒体地址处理（原 utils/assets.js）。
 *
 * 后端持久化的上传路径是 "/uploads/..." 这类相对地址，管理端靠 /uploads 代理可访问，
 * 但 App / 小程序的 <image> 必须使用绝对地址，这里统一补上后端 origin。
 */
import env from '../config/env.js'

// 用独立源站常量：H5 开发态 API_BASE_URL 是代理前缀 /__api__，不能用来拼图片地址
const ORIGIN = String(env.ASSET_ORIGIN || '').replace(/\/+$/, '')

/** 已经是外链 / data URI 的原样返回。 */
export function isExternal(url) {
  if (!url) return false
  return /^(https?:)?\/\//.test(url) || /^data:/i.test(url)
}

/** 把后端相对资源路径补全为绝对 http 地址。 */
export function assetUrl(url) {
  if (!url) return ''
  if (isExternal(url)) return url
  return ORIGIN + url
}

/** 商品数据标准化：封面 + 轮播图全部补全为绝对地址。 */
export function normalizeProduct(product) {
  if (!product) return product
  return {
    ...product,
    cover: assetUrl(product.cover),
    images: (product.images || []).map((u) => assetUrl(u)),
  }
}

export default {
  assetUrl,
  normalizeProduct,
}
