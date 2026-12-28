// uno.config.ts
import { defineConfig, presetAttributify, presetWind4 } from 'unocss'
import presetAnimations from 'unocss-preset-animations'
import { presetShadcn } from 'unocss-preset-shadcn'

export default defineConfig({
  // ...UnoCSS options
  presets: [
    presetWind4({
      dark: 'class',
    }),
    presetAnimations(),
    presetShadcn(),
    presetAttributify({
      prefix: 'uno-',
      prefixedOnly: true,
    }),
  ],
  content: {
    filesystem: [
      './src/components/ui/**/*.{js,ts,vue}',
      './src/lib/**/*.{js,ts}',
    ],
    pipeline: {
      include: [
        // 默认提取规则
        /\.(vue|svelte|[jt]sx|mdx?|astro|elm|php|phtml|html)($|\?)/,
        // 必须包含 shadcn 组件目录，以便提取类名
        './src/components/ui/**/*.{js,ts,vue}',
        './src/lib/**/*.{js,ts}',
      ],
    },
  },
  theme: {
    colors: {
      // primary: '#00bd7e',
      // secondary: 'var(--uno-color-secondary)',
      // destructive: 'var(--uno-color-destructive)',
      // background: 'var(--uno-color-background)',
      // input: 'var(--uno-color-input)',
      // accent: 'var(--uno-color-accent)',
    },
  },
})
