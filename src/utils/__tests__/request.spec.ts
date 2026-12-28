import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { describe, expect, it } from 'vitest'

import { createRequest, DEFAULT_TIMEOUT, RequestError } from '../request'

function createMockAdapter(options: { delay?: number; neverResolve?: boolean } = {}) {
  const received: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = (config) =>
    new Promise<AxiosResponse>((resolve, reject) => {
      received.push(config)
      let timeoutTimer: ReturnType<typeof setTimeout> | undefined
      let responseTimer: ReturnType<typeof setTimeout> | undefined

      const cleanup = () => {
        if (timeoutTimer) clearTimeout(timeoutTimer)
        if (responseTimer) clearTimeout(responseTimer)
        config.signal?.removeEventListener?.('abort', onAbort)
      }

      const onAbort = () => {
        cleanup()
        reject(new AxiosError('canceled', 'ERR_CANCELED', config))
      }

      if (config.signal?.aborted) {
        onAbort()
        return
      }

      config.signal?.addEventListener?.('abort', onAbort)

      if (config.timeout && config.timeout > 0) {
        timeoutTimer = setTimeout(() => {
          cleanup()
          reject(new AxiosError(`timeout of ${config.timeout}ms exceeded`, 'ECONNABORTED', config))
        }, config.timeout)
      }

      if (!options.neverResolve) {
        responseTimer = setTimeout(() => {
          cleanup()
          resolve({
            data: { ok: true, url: config.url },
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
          })
        }, options.delay ?? 0)
      }
    })

  return { adapter, received }
}

describe('request', () => {
  it('applies the default timeout and unwraps response data', async () => {
    const { adapter, received } = createMockAdapter()
    const { request } = createRequest({ adapter })

    const data = await request.get<{ ok: boolean; url?: string }>('/users')

    expect(data).toEqual({ ok: true, url: '/users' })
    expect(received[0]?.timeout).toBe(DEFAULT_TIMEOUT)
  })

  it('allows overriding timeout per request and normalizes timeout errors', async () => {
    const { adapter } = createMockAdapter({ delay: 50 })
    const { request } = createRequest({ adapter })

    await expect(request.get('/slow', { timeout: 10 })).rejects.toMatchObject({
      name: 'RequestError',
      code: 'TIMEOUT',
      message: '请求超时（超过 10ms），请稍后重试',
    })
  })

  it('does not allow canceling a request by default', async () => {
    const { adapter } = createMockAdapter({ delay: 10, neverResolve: false })
    const { request, cancelRequest } = createRequest({ adapter })

    const promise = request.get('/default')
    promise.cancel()
    expect(cancelRequest(promise.cancelKey)).toBe(false)

    await expect(promise).resolves.toEqual({ ok: true, url: '/default' })
  })

  it('cancels a cancelable request via promise.cancel()', async () => {
    const { adapter } = createMockAdapter({ neverResolve: true })
    const { request, cancelRequest } = createRequest({ adapter })

    const promise = request.get('/search', { cancelable: true, cancelKey: 'search' })
    promise.cancel()

    await expect(promise).rejects.toBeInstanceOf(RequestError)
    await expect(promise).rejects.toMatchObject({ code: 'CANCELED', message: '请求已取消' })
    expect(cancelRequest('search')).toBe(false)
  })

  it('cancels only cancelable requests via cancelAllRequests()', async () => {
    const { adapter } = createMockAdapter({ delay: 10 })
    const { request, cancelAllRequests } = createRequest({ adapter })

    const cancelable = request.get('/a', { cancelable: true })
    const nonCancelable = request.get('/b', { timeout: 0 })

    cancelAllRequests()

    await expect(cancelable).rejects.toMatchObject({ code: 'CANCELED' })
    await expect(nonCancelable).resolves.toEqual({ ok: true, url: '/b' })
  })

  it('cancels the previous in-flight request when reusing the same cancelKey', async () => {
    const { adapter } = createMockAdapter({ neverResolve: true })
    const { request } = createRequest({ adapter })

    const first = request.get('/search', { cancelable: true, cancelKey: 'search' })
    const second = request.get('/search', { cancelable: true, cancelKey: 'search' })

    await expect(first).rejects.toMatchObject({ code: 'CANCELED' })
    second.cancel()
    await expect(second).rejects.toMatchObject({ code: 'CANCELED' })
  })
})
