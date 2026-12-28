<template>
  <div class="icon-selector">
    <div class="icon-selector__nav">
      <button
        v-show="scrollState.left"
        type="button"
        class="icon-selector__nav-arrow icon-selector__nav-arrow--left"
        aria-label="向左滚动分类"
        @click="scrollTabs(-240)"
      />
      <div
        ref="tabsRef"
        class="icon-selector__tabs"
        role="tablist"
        aria-label="图标分类"
        @scroll="updateScrollState"
      >
        <button
          v-for="category in categories"
          :key="category.key"
          type="button"
          role="tab"
          class="icon-selector__tab"
          :class="{ 'is-active': category.key === activeCategory }"
          :aria-selected="category.key === activeCategory"
          @click="selectCategory(category.key)"
        >
          {{ category.label }}
        </button>
        <span
          class="icon-selector__ink-bar"
          :style="{ left: `${inkBar.left}px`, width: `${inkBar.width}px` }"
        />
      </div>
      <button
        v-show="scrollState.right"
        type="button"
        class="icon-selector__nav-arrow icon-selector__nav-arrow--right"
        aria-label="向右滚动分类"
        @click="scrollTabs(240)"
      />
    </div>

    <div class="icon-selector__grid" role="tabpanel">
      <button
        v-for="icon in activeIcons"
        :key="icon.name"
        type="button"
        class="icon-selector__item"
        :class="{ 'is-selected': icon.name === model }"
        :title="`${icon.title} (${icon.name})`"
        :aria-label="icon.title"
        :aria-pressed="icon.name === model"
        @click="model = icon.name"
      >
        <Icon :icon="`icon-park-outline:${icon.name}`" class="icon-selector__svg" />
        <span class="icon-selector__label">{{ icon.title }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
// import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'

type IconItem = {
  title: string
  name: string
  category: string
  categoryCN: string
}

const iconFiles = import.meta.glob<IconItem[]>('@/assets/icons/*.json', {
  eager: true,
  import: 'default',
})

const excludedCategories = new Set([
  'Abstract',
  'Animals',
  'Baby',
  'Brand',
  'Character',
  'Clothes',
  'Constellation',
  'Emoji',
  'Energy',
  'Foods',
  'Game',
  'Graphics',
  'Hands',
  'Industry',
  'Life',
  'Makeups',
  'Measurement',
  'Music',
  'Operate',
  'Sports',
  'Travel',
  'Weather',
])

const categories = Object.entries(iconFiles)
  .map(([path, icons]) => ({
    key:
      path
        .split('/')
        .at(-1)
        ?.replace(/\.json$/, '') ?? '',
    label: icons[0]?.categoryCN ?? '',
    icons,
  }))
  .filter((category) => !excludedCategories.has(category.key))
  .sort((a, b) => a.key.localeCompare(b.key))

const activeCategory = shallowRef(categories[0]?.key ?? '')
const activeIcons = computed(
  () => categories.find((category) => category.key === activeCategory.value)?.icons ?? [],
)

const tabsRef = useTemplateRef<HTMLElement>('tabsRef')
const inkBar = shallowRef({ left: 0, width: 0 })
const scrollState = shallowRef({ left: false, right: false })
let resizeObserver: ResizeObserver | undefined

const updateInkBar = () => {
  const activeTab = tabsRef.value?.querySelector<HTMLElement>('[aria-selected="true"]')
  if (activeTab) {
    inkBar.value = { left: activeTab.offsetLeft, width: activeTab.offsetWidth }
  }
}

const updateScrollState = () => {
  const tabs = tabsRef.value
  if (!tabs) return
  scrollState.value = {
    left: tabs.scrollLeft > 0,
    right: tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 1,
  }
}

const scrollTabs = (delta: number) => {
  tabsRef.value?.scrollBy({ left: delta, behavior: 'smooth' })
}

const scrollActiveTabIntoView = () => {
  const tabs = tabsRef.value
  const activeTab = tabs?.querySelector<HTMLElement>('[aria-selected="true"]')
  if (!tabs || !activeTab) return
  const target = activeTab.offsetLeft - (tabs.clientWidth - activeTab.offsetWidth) / 2
  const maxScroll = tabs.scrollWidth - tabs.clientWidth
  tabs.scrollTo({ left: Math.max(0, Math.min(target, maxScroll)), behavior: 'smooth' })
}

const selectCategory = async (key: string) => {
  activeCategory.value = key
  await nextTick()
  updateInkBar()
  scrollActiveTabIntoView()
}

onMounted(() => {
  updateInkBar()
  updateScrollState()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      updateInkBar()
      updateScrollState()
    })
    if (tabsRef.value) resizeObserver.observe(tabsRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

const model = defineModel<string>({ default: '' })
</script>

<style scoped>
.icon-selector {
  --selector-primary: hsla(160, 100%, 37%, 1);

  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 0 16px 16px;
  background: var(--color-background);
  color: var(--color-text);
}

.icon-selector__nav {
  position: relative;
  display: flex;
  min-width: 0;
}

.icon-selector__nav-arrow {
  position: absolute;
  top: 0;
  bottom: 1px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  border: 0;
  background: var(--color-background);
  color: var(--color-text);
  opacity: 0.85;
  cursor: pointer;
  transition: opacity 0.2s;
}

.icon-selector__nav-arrow:hover {
  color: var(--selector-primary);
  opacity: 1;
}

.icon-selector__nav-arrow--left {
  left: 0;
  box-shadow: 8px 0 10px -8px rgba(0, 0, 0, 0.25);
}

.icon-selector__nav-arrow--right {
  right: 0;
  box-shadow: -8px 0 10px -8px rgba(0, 0, 0, 0.25);
}

.icon-selector__nav-arrow::after {
  content: '';
  width: 7px;
  height: 7px;
  border-top: 1.5px solid currentColor;
  border-right: 1.5px solid currentColor;
  transform: rotate(45deg);
}

.icon-selector__nav-arrow--left::after {
  transform: rotate(-135deg);
}

.icon-selector__tabs {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: nowrap;
  gap: 32px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--color-border);
}

.icon-selector__tabs::-webkit-scrollbar {
  display: none;
}

.icon-selector__tab {
  flex: 1 0 auto;
  text-align: center;
  padding: 12px 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  opacity: 0.75;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.2s,
    opacity 0.2s;
}

.icon-selector__tab:hover {
  color: var(--selector-primary);
  opacity: 1;
}

.icon-selector__tab.is-active {
  color: var(--selector-primary);
  opacity: 1;
  font-weight: 600;
}

.icon-selector__ink-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--selector-primary);
  border-radius: 2px 2px 0 0;
  pointer-events: none;
  transition:
    left 0.25s ease,
    width 0.25s ease;
}

.icon-selector__grid {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  align-content: start;
  gap: 8px;
  height: calc(76px * 3 + 8px * 2 + 4px);
  overflow-y: auto;
  padding: 2px;
}

.icon-selector__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 76px;
  padding: 8px 4px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background-soft);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s,
    transform 0.15s;
}

.icon-selector__item:hover {
  border-color: var(--color-border-hover);
  background: var(--color-background-mute);
  transform: translateY(-1px);
}

.icon-selector__item.is-selected {
  border-color: var(--selector-primary);
  background: hsla(160, 100%, 37%, 0.12);
  color: var(--selector-primary);
}

.icon-selector__svg {
  font-size: 24px;
}

.icon-selector__label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.4;
}
</style>
