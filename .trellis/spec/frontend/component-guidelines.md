# 组件规范

> 适用范围：`components/`。现有两个组件 `product-card`（横向列表卡）与 `product-grid-card`（宫格卡），新组件照抄其骨架。

## 目录与注册

- 目录约定 `components/<name>/<name>.vue`，`pages.json` 的 `easycom.autoscan: true` 自动扫描——页面模板直接写标签，**不 import 不注册**：

```html
<product-card v-for="item in products" :key="item.id" :product="item" @click="openProductDetail" />
```

（`pages/product-list/product-list.vue`；宫格用法见 `pages/index/index.vue`）

## Props

单一 `product` Object + 默认值工厂，不用多 props 散列：

```js
const props = defineProps({
  product: { type: Object, default: () => ({}) },
})
```

数据在进入组件前应已被 api 层 normalize（图片绝对地址，见 `api-layer.md`）。

## 事件：必须 `click`，禁止 `tap`（硬约定）

两个组件同文注释的团队铁律（`components/product-card/product-card.vue`）：

```js
// 注意：事件名必须是 click，不能是 tap。
// 子组件若 emit('tap')，Vue 会去找 onTap 属性，永远匹配不上，点击就会静默失效。
emit('click', { product: props.product })
```

- 模板里元素事件用 `@tap` 没问题；**组件自定义事件对外一律 `@click` / `emit('click')`**。
- 载荷形状 `{ product }`；页面侧跨端解包统一走 `utils/event.js` 的 `unwrapEmitPayload(e)`（`e && e.product ? e : (e && e.detail) || {}`——H5 与小程序 emit 载荷有差异，此解包是兼容成品，跳商详直接用 `openProductDetail(e)`）。

## 职责边界

- 组件**只负责展示**，点击经 `emit('click')` 交给页面决定路由（组件头注释明确此边界）。
- 不在组件里 `uni.navigateTo`、不发请求、不读写 storage。
- 样式 `<style scoped>`；类名扁平 kebab-case，状态用第二类名（`.chip.active`）。

## 反模式

- ❌ `emit('tap')`（静默失效，见上）
- ❌ 组件内跳页 / 请求 / 存储
- ❌ 绕开 easycom 手动 import 注册（与现有页面风格不一致）
- ❌ 在组件里 `assetUrl` 修补图片（应在 api normalize 层完成）
