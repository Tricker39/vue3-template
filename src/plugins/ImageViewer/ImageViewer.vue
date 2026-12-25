<template>
  <div v-if="viewerState.visible" class="image-viewer" @click.self="close">
    <div class="image-viewer__toolbar">
      <span class="image-viewer__index">{{ viewerState.index + 1 }} / {{ viewerState.urls.length }}</span>
      <div class="image-viewer__actions">
        <button type="button" class="image-viewer__button" title="缩小" @click="zoomOut">−</button>
        <button type="button" class="image-viewer__button" title="放大" @click="zoomIn">+</button>
        <button type="button" class="image-viewer__button" title="旋转" @click="rotate">↻</button>
        <button type="button" class="image-viewer__button" title="重置" @click="reset">1:1</button>
        <button type="button" class="image-viewer__button" title="关闭" @click="close">✕</button>
      </div>
    </div>

    <div class="image-viewer__stage">
      <button
        v-if="viewerState.urls.length > 1"
        type="button"
        class="image-viewer__nav image-viewer__nav--prev"
        aria-label="上一张"
        @click="prev"
      >
        ‹
      </button>

      <img
        class="image-viewer__image"
        :src="currentUrl"
        :style="imageStyle"
        alt="预览图片"
        @wheel.prevent="onWheel"
      />

      <button
        v-if="viewerState.urls.length > 1"
        type="button"
        class="image-viewer__nav image-viewer__nav--next"
        aria-label="下一张"
        @click="next"
      >
        ›
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { viewerState } from './state'

const emit = defineEmits<{ close: [] }>()

const scale = ref(1)
const rotation = ref(0)

const currentUrl = computed(() => viewerState.urls[viewerState.index] ?? '')
const imageStyle = computed(() => ({
  transform: `scale(${scale.value}) rotate(${rotation.value}deg)`,
}))

const reset = () => {
  scale.value = 1
  rotation.value = 0
}

const close = () => emit('close')

const zoomIn = () => {
  scale.value = Math.min(scale.value + 0.25, 5)
}

const zoomOut = () => {
  scale.value = Math.max(scale.value - 0.25, 0.25)
}

const rotate = () => {
  rotation.value = (rotation.value + 90) % 360
}

const prev = () => {
  const total = viewerState.urls.length
  viewerState.index = (viewerState.index - 1 + total) % total
}

const next = () => {
  const total = viewerState.urls.length
  viewerState.index = (viewerState.index + 1) % total
}

const onWheel = (event: WheelEvent) => {
  if (event.deltaY < 0) zoomIn()
  else zoomOut()
}

const onKeydown = (event: KeyboardEvent) => {
  if (!viewerState.visible) return
  if (event.key === 'Escape') close()
  else if (event.key === 'ArrowLeft') prev()
  else if (event.key === 'ArrowRight') next()
  else if (event.key === '+' || event.key === '=') zoomIn()
  else if (event.key === '-') zoomOut()
}

watch(() => viewerState.index, reset)
watch(
  () => viewerState.visible,
  (visible) => {
    if (visible) reset()
  },
)

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.image-viewer {
  --viewer-primary: hsla(160, 100%, 37%, 1);

  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.85);
  color: #fff;
}

.image-viewer__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
}

.image-viewer__index {
  font-size: 14px;
}

.image-viewer__actions {
  display: flex;
  gap: 8px;
}

.image-viewer__button {
  min-width: 36px;
  height: 36px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 16px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    border-color 0.2s;
}

.image-viewer__button:hover {
  background: var(--viewer-primary);
  border-color: var(--viewer-primary);
}

.image-viewer__stage {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.image-viewer__image {
  max-width: 80vw;
  max-height: 78vh;
  object-fit: contain;
  transition: transform 0.2s ease;
  user-select: none;
}

.image-viewer__nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s;
}

.image-viewer__nav:hover {
  background: var(--viewer-primary);
}

.image-viewer__nav--prev {
  left: 24px;
}

.image-viewer__nav--next {
  right: 24px;
}
</style>
