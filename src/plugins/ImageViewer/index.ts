import { createVNode, inject, render, type App, type InjectionKey, type Plugin } from 'vue'
import ImageViewer from './ImageViewer.vue'
import { viewerState } from './state'

export interface ImageViewerOptions {
  url: string | string[]
  initialIndex?: number
}

export interface ImageViewerApi {
  open: (options: ImageViewerOptions | string | string[]) => void
  close: () => void
}

export const imageViewerKey: InjectionKey<ImageViewerApi> = Symbol('ImageViewer')

function createImageViewer(): ImageViewerApi {
  let container: HTMLElement | undefined

  const mount = () => {
    if (container) return
    container = document.createElement('div')
    document.body.appendChild(container)
    render(createVNode(ImageViewer, { onClose: close }), container)
  }

  const open = (input: ImageViewerOptions | string | string[]) => {
    const options: ImageViewerOptions =
      typeof input === 'string' || Array.isArray(input) ? { url: input } : input
    const urls = Array.isArray(options.url) ? options.url : [options.url]
    if (urls.length === 0) return

    viewerState.urls = urls
    viewerState.index = Math.min(Math.max(options.initialIndex ?? 0, 0), urls.length - 1)
    viewerState.visible = true
    mount()
  }

  const close = () => {
    viewerState.visible = false
  }

  return { open, close }
}

export const imageViewer = createImageViewer()

export function useImageViewer(): ImageViewerApi {
  return inject(imageViewerKey, imageViewer)
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $imageViewer: ImageViewerApi
  }
}

const ImageViewerPlugin: Plugin = {
  install(app: App) {
    app.provide(imageViewerKey, imageViewer)
    app.config.globalProperties.$imageViewer = imageViewer
  },
}

export default ImageViewerPlugin
