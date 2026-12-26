<template>
  <div ref="galleryRef" class="image-viewer-gallery" @click="onGalleryClick">
    <slot />
  </div>

  <Teleport to="body">
    <div v-if="visible" class="image-viewer" @click.self="close">
      <div class="image-viewer__toolbar">
        <span class="image-viewer__index">{{ index + 1 }} / {{ images.length }}</span>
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
          v-if="images.length > 1"
          type="button"
          class="image-viewer__nav image-viewer__nav--prev"
          aria-label="上一张"
          @click="prev"
        >
          ‹
        </button>

        <img
          class="image-viewer__image"
          :src="currentSrc"
          :style="imageStyle"
          alt="预览图片"
          @wheel.prevent="onWheel"
        />

        <button
          v-if="images.length > 1"
          type="button"
          class="image-viewer__nav image-viewer__nav--next"
          aria-label="下一张"
          @click="next"
        >
          ›
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
// import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'

const visible = defineModel<boolean>({ default: false })
const galleryRef = useTemplateRef<HTMLElement>('galleryRef')

const images = ref<string[]>([])
const index = ref(0)
const scale = ref(1)
const rotation = ref(0)

const currentSrc = computed(() => images.value[index.value] ?? '')
const imageStyle = computed(() => ({
  transform: `scale(${scale.value}) rotate(${rotation.value}deg)`,
}))

const getImageSrc = (child: Element): string => {
  const explicit = child.getAttribute('data-src')
  if (explicit) return explicit
  const img = child instanceof HTMLImageElement ? child : child.querySelector('img')
  return img?.getAttribute('data-src') ?? img?.getAttribute('src') ?? ''
}

const onGalleryClick = (event: MouseEvent) => {
  const container = galleryRef.value
  if (!container) return
  let child: Element | null = event.target instanceof Element ? event.target : null
  while (child && child.parentElement !== container) {
    child = child.parentElement
  }
  if (!child) return

  const children = Array.from(container.children)
  const clickedIndex = children.indexOf(child)
  const urls = children.map(getImageSrc)
  if (clickedIndex < 0 || !urls[clickedIndex]) return

  images.value = urls
  index.value = clickedIndex
  visible.value = true
}

const reset = () => {
  scale.value = 1
  rotation.value = 0
}

const close = () => {
  visible.value = false
}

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
  const total = images.value.length
  index.value = (index.value - 1 + total) % total
}

const next = () => {
  const total = images.value.length
  index.value = (index.value + 1) % total
}

const onWheel = (event: WheelEvent) => {
  if (event.deltaY < 0) zoomIn()
  else zoomOut()
}

const onKeydown = (event: KeyboardEvent) => {
  if (!visible.value) return
  if (event.key === 'Escape') close()
  else if (event.key === 'ArrowLeft') prev()
  else if (event.key === 'ArrowRight') next()
  else if (event.key === '+' || event.key === '=') zoomIn()
  else if (event.key === '-') zoomOut()
}

watch(
  () => visible.value,
  (isVisible) => {
    if (isVisible) reset()
  },
)
watch(index, reset)

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.image-viewer-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.image-viewer-gallery > * {
  cursor: pointer;
}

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
