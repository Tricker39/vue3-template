<template>
  <div class="about">
    <h1>This is an about page</h1>
    <Icon icon="mdi:home" />
    <button @click="changeIcon">change icon</button>
    <Icon :icon="icon" />
    <button @click="toggleIcon">变化</button>
    <div id="test" style="width: 560px; font-size: 26px; vertical-align: middle">
      <IconSelector v-model="selectedIcon" />
      <p>当前选中的图标：{{ selectedIcon }} <Icon :icon="category + ':' + selectedIcon" /></p>
      <button
        uno-bg="blue-700 hover:blue-500 dark:orange-500 dark:hover:orange-600"
        uno-text="12px white"
        uno-font="mono light"
        uno-p="y-2 x-4"
        uno-border="blue-200"
        uno-rounded="8px"
      >
        Button
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'
// import IconSelector from '@/components/IconSelector.vue'
const selectedIcon = ref('')
const icon = ref('')
const category = ref('icon-park-outline')
const changeIcon = () => {
  icon.value = icon.value === 'icon-park-outline:eyes' ? 'mdi:account' : 'icon-park-outline:eyes'
}
const toggleIcon = () => {
  category.value = category.value === 'icon-park-outline' ? 'icon-park-solid' : 'icon-park-outline'
  icon.value = category.value + ':eyes'
}
</script>
<style lang="scss">
@media (min-width: 1024px) {
  .about {
    min-height: 100vh;
    display: flex;
    align-items: center;
  }
}
#test {
  color: $primary-color;
}
</style>
