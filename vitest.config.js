import { defineConfig } from 'vitest/config'

// 独立配置：不加载 vite.config.js（uni 插件与构建强绑定，测试不需要）。
// vitest 不经 uni CLI，无需 UNI_INPUT_DIR。
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup.js'],
  },
})
