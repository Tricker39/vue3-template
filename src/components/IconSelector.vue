<template>
  <div class="icon-selector">
    <div class="icon-selector__tabs" role="tablist" aria-label="图标分类">
      <button
        v-for="category in categories"
        :key="category.key"
        type="button"
        role="tab"
        class="icon-selector__tab"
        :class="{ 'is-active': category.key === activeCategory }"
        :aria-selected="category.key === activeCategory"
        @click="activeCategory = category.key"
      >
        {{ category.label }}
      </button>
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
import { computed, shallowRef } from 'vue'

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

const categories = Object.entries(iconFiles)
  .map(([path, icons]) => ({
    key: path.split('/').at(-1)?.replace(/\.json$/, '') ?? '',
    label: icons[0]?.categoryCN ?? '',
    icons,
  }))
  .sort((a, b) => a.key.localeCompare(b.key))

const activeCategory = shallowRef(categories[0]?.key ?? '')
const activeIcons = computed(
  () => categories.find((category) => category.key === activeCategory.value)?.icons ?? [],
)

const model = defineModel<string>({ default: '' })
</script>

<style scoped>
.icon-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 12px;
  background: var(--color-background);
  color: var(--color-text);
}

.icon-selector__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--color-border);
}

.icon-selector__tab {
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 5px 10px;
  background: var(--color-background-soft);
  color: var(--color-text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    border-color 0.2s,
    color 0.2s;
}

.icon-selector__tab:hover {
  background: var(--color-background-mute);
  border-color: var(--color-border-hover);
}

.icon-selector__tab.is-active {
  background: var(--color-heading);
  color: var(--color-background);
}

.icon-selector__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 8px;
  max-height: 420px;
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
  border-color: #409eff;
  background: rgba(64, 158, 255, 0.12);
  color: #409eff;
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
