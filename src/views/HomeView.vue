<script setup lang="ts">
import TheWelcome from '../components/TheWelcome.vue'
import { useImageViewer } from '@/plugins/ImageViewer'
const viewer = useImageViewer()
viewer.open('https://example.com/a.png')
// viewer.open({ url: ['a.png', 'b.png'], initialIndex: 0 })
// viewer.close()
</script>

<template>
  <main>
    <TheWelcome />

  </main>
</template>
