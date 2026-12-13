# 接口层与请求封装

> 适用范围：`api/`、`utils/request.js`、`utils/assets.js`、`utils/security.js`。改动请求头契约、信封解析或资源地址规则前必读。

## 请求出口：`utils/request.js`

所有网络请求走 `request({ url, method, data })`，返回 Promise：

- URL 拼接：`env.API_BASE_URL + env.API_PREFIX + options.url`（前缀 `/api/mini/v1`，见 `config/env.js`）。
- 请求头固定三件套：`X-Identity: mini`（与后台管理端隔离）、`X-Access-Key`（`utils/security.js` 生成）、`Authorization: Bearer <token>`（无 token 时为空串）。
- **信封契约**：后端返回 `{ code, message, data }`；`code === 0` resolve `data`，其余 reject 整个 body；`code === 401` 或 HTTP 401 统一清会话并 `reLaunch` 到 `/pages/login/login?redirect=<站内路径>`（`redirectToLogin`，防并发重复跳转；redirect 仅带 `pages/` 开头站内路径，登录页 `safeRedirect` 校验后回跳）。
- 页面拿到的 reject 形如 `{ code, message, data? }`，toast `err.message` 即可。

## api/ 域模块写法

以 `api/cart.js` 为模板：

1. `import { request } from '../utils/request.js'`——api 内部唯一请求入口。
2. 需要图片的响应在域内 `normalize`：`cover: assetUrl(it.cover)`（见 `normalizeCart`、`utils/assets.js` 的 `normalizeProduct`）。
3. 函数职责单一：`fetchCart` / `addItem` / `updateItem` / `removeItem`…，JSDoc 标注参数。
4. 末尾 `export default { ...全部函数 }` + 各函数 `export function`，与现有域文件保持一致。
5. 在 `api/index.js` 注册导出，页面才能 `import { cartApi } from '../../api/index.js'`。

```js
export function addItem(productId, quantity) {
  return request({
    url: '/cart/items',
    method: 'POST',
    data: { product_id: productId, quantity: quantity || 1 },
  })
}
```

## 资源地址：`utils/assets.js`

后端持久化的是 `/uploads/...` 相对路径，App / 小程序 `<image>` 必须绝对地址：

- `assetUrl(url)`：外链 / data URI 原样返回，相对路径补 `env.ASSET_ORIGIN`。
- 图片源站用 **`ASSET_ORIGIN`（线上域名）而不是 `API_BASE_URL`**——H5 开发态 `API_BASE_URL` 是代理前缀 `/__api__`，拼图片会拼出废地址（见 `utils/assets.js` 头注释）。
- 商品类响应统一过 `normalizeProduct`（cover + images 全补全）。

## 会话：`utils/storage.js`

token / user 存 `uni.*StorageSync`，key 为 `mini_token` / `mini_user`（与后台管理端命名空间隔离）。清会话统一 `storage.clearSession()`。**页面不得直接读写这些 key。**

## 安全骨架：`utils/security.js`

当前是占位实现（`generateAccessKey` 返回 `'DYNAMIC_KEY_PLACEHOLDER'`，签名/加解密透传）。接入真实密码学时：

- 保持 Header 契约不变（`X-Access-Key` / 预留 `X-Key-Sign`），调用方（`request.js`）无需改动。
- 与后端 `backend/app/core/security.py` 对称实现（`buildSign` / `encryptPayload` / `decryptPayload`）。
- `request.js` 中已有 `TODO(security)` 注释标记接入点。

## 反模式

- ❌ 页面里 `uni.request` / 自己拼 base url / 自己处理 401 跳转
- ❌ 用 `API_BASE_URL` 拼图片地址
- ❌ 在 api 里 `uni.showToast`——api 只 reject，展示归页面
- ❌ 改信封解析规则（`code === 0` 判定）而不改 `request.js` 单点
