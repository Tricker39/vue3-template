import { reactive } from 'vue'

export interface ImageViewerState {
  visible: boolean
  urls: string[]
  index: number
}

export const viewerState = reactive<ImageViewerState>({
  visible: false,
  urls: [],
  index: 0,
})
