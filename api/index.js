/**
 * 全部接口模块聚合出口。
 * 与小程序保持一致：页面只 import { xxxApi } from '@/api/index.js'。
 */
import authApi from './auth.js'
import homeApi from './home.js'
import productApi from './product.js'
import cartApi from './cart.js'
import orderApi from './order.js'
import payApi from './pay.js'
import userApi from './user.js'
import settingsApi from './settings.js'
import addressApi from './address.js'
import schoolApi from './schools.js'

export {
  authApi,
  homeApi,
  productApi,
  cartApi,
  orderApi,
  payApi,
  userApi,
  settingsApi,
  addressApi,
  schoolApi,
}

export default {
  authApi,
  homeApi,
  productApi,
  cartApi,
  orderApi,
  payApi,
  userApi,
  settingsApi,
  addressApi,
  schoolApi,
}
