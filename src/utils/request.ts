import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type GenericAbortSignal,
  type InternalAxiosRequestConfig,
} from 'axios'

/** 默认请求超时时间（毫秒），可通过 timeout 覆盖，设为 0 表示不超时 */
export const DEFAULT_TIMEOUT = 10_000

export type RequestErrorCode =
  | 'CANCELED'
  | 'TIMEOUT'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

export interface RequestConfig<D = unknown> extends AxiosRequestConfig<D> {
  /** 是否允许取消该请求，默认 false（不可取消） */
  cancelable?: boolean
  /** 自定义取消标识，需配合 cancelable: true 使用；不传则自动生成 */
  cancelKey?: string
}

export interface RequestPromise<T> extends Promise<T> {
  /** 取消当前请求，仅当 cancelable: true 时生效 */
  cancel: () => void
  /** 当前请求的取消标识，可传给 cancelRequest */
  cancelKey: string
}

export interface RequestFn {
  <T = unknown>(config: RequestConfig): RequestPromise<T>
  get<T = unknown>(url: string, config?: Omit<RequestConfig, 'url' | 'method'>): RequestPromise<T>
  delete<T = unknown>(
    url: string,
    config?: Omit<RequestConfig, 'url' | 'method'>,
  ): RequestPromise<T>
  post<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
  ): RequestPromise<T>
  put<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
  ): RequestPromise<T>
  patch<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
  ): RequestPromise<T>
}

export class RequestError extends Error {
  readonly code: RequestErrorCode
  readonly status?: number
  readonly config?: InternalAxiosRequestConfig
  readonly cause?: unknown

  constructor(
    code: RequestErrorCode,
    message: string,
    options: {
      status?: number
      config?: InternalAxiosRequestConfig
      cause?: unknown
    } = {},
  ) {
    super(message)
    this.name = 'RequestError'
    this.code = code
    this.status = options.status
    this.config = options.config
    this.cause = options.cause
  }
}

export interface CreateRequestOptions extends Omit<AxiosRequestConfig, 'signal'> {
  /** 响应数据解包函数，默认返回 response.data */
  unwrapResponse?: <T>(response: AxiosResponse<T>) => T | Promise<T>
}

function isTimeoutError(error: AxiosError): boolean {
  return (
    error.code === 'ETIMEDOUT' ||
    (error.code === 'ECONNABORTED' &&
      !axios.isCancel(error) &&
      /timeout|timed out|超时/i.test(error.message ?? ''))
  )
}

function normalizeError(error: unknown): RequestError {
  if (error instanceof RequestError) return error

  if (axios.isCancel(error)) {
    const axiosError = error as AxiosError
    return new RequestError('CANCELED', '请求已取消', {
      config: axiosError.config,
      cause: error,
    })
  }

  if (axios.isAxiosError(error)) {
    if (isTimeoutError(error)) {
      const timeout = error.config?.timeout
      return new RequestError(
        'TIMEOUT',
        timeout ? `请求超时（超过 ${timeout}ms），请稍后重试` : '请求超时，请稍后重试',
        {
          status: error.response?.status,
          config: error.config,
          cause: error,
        },
      )
    }

    if (error.response) {
      const { status, statusText } = error.response
      return new RequestError('HTTP_ERROR', statusText || `请求失败（HTTP ${status}）`, {
        status,
        config: error.config,
        cause: error,
      })
    }

    return new RequestError('NETWORK_ERROR', '网络异常，请检查网络连接', {
      config: error.config,
      cause: error,
    })
  }

  return new RequestError('UNKNOWN_ERROR', '请求失败，请稍后重试', { cause: error })
}

function combineSignals(
  signals: (GenericAbortSignal | undefined)[],
): GenericAbortSignal | undefined {
  const valid = signals.filter((signal): signal is GenericAbortSignal => Boolean(signal))
  if (valid.length === 0) return undefined
  if (valid.length === 1) return valid[0]
  return AbortSignal.any(valid as AbortSignal[])
}

let autoKeySeq = 0

function createAutoCancelKey(config: RequestConfig): string {
  return `${config.method?.toUpperCase() ?? 'GET'} ${config.url ?? ''}#${++autoKeySeq}`
}

export function createRequest(options: CreateRequestOptions = {}) {
  const {
    baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api',
    timeout = DEFAULT_TIMEOUT,
    unwrapResponse = <T>(response: AxiosResponse<T>) => response.data,
    ...instanceDefaults
  } = options

  const instance: AxiosInstance = axios.create({ ...instanceDefaults, baseURL, timeout })
  const pending = new Map<string, AbortController>()

  instance.interceptors.response.use(
    (response) => unwrapResponse(response),
    (error: unknown) => Promise.reject(normalizeError(error)),
  )

  /** 取消指定标识的可取消请求，返回是否命中正在进行的请求 */
  const cancelRequest = (key: string): boolean => {
    const controller = pending.get(key)
    if (!controller) return false
    pending.delete(key)
    controller.abort(new RequestError('CANCELED', '请求已取消'))
    return true
  }

  /** 取消当前实例上所有可取消请求 */
  const cancelAllRequests = (): void => {
    for (const [key, controller] of pending) {
      pending.delete(key)
      controller.abort(new RequestError('CANCELED', '请求已取消'))
    }
  }

  const request = <T = unknown>(config: RequestConfig): RequestPromise<T> => {
    const cancelKey = config.cancelKey ?? createAutoCancelKey(config)
    const controller = config.cancelable ? new AbortController() : undefined

    if (controller) {
      // 相同 cancelKey 的旧请求仍在进行时，先取消旧请求，避免悬挂
      const previous = pending.get(cancelKey)
      if (previous) {
        pending.delete(cancelKey)
        previous.abort(new RequestError('CANCELED', '请求已被相同标识的新请求取消'))
      }
      pending.set(cancelKey, controller)
    }

    const signal = combineSignals([config.signal, controller?.signal])
    const promise = instance.request<T, T>({ ...config, signal }) as RequestPromise<T>

    const cleanup = () => {
      if (controller && pending.get(cancelKey) === controller) pending.delete(cancelKey)
    }
    promise.then(cleanup, cleanup)

    promise.cancelKey = cancelKey
    promise.cancel = () => {
      if (controller) cancelRequest(cancelKey)
    }
    return promise
  }

  const requestFn: RequestFn = Object.assign(request, {
    get: <T = unknown>(url: string, config?: Omit<RequestConfig, 'url' | 'method'>) =>
      request<T>({ ...config, url, method: 'get' }),
    delete: <T = unknown>(url: string, config?: Omit<RequestConfig, 'url' | 'method'>) =>
      request<T>({ ...config, url, method: 'delete' }),
    post: <T = unknown, D = unknown>(
      url: string,
      data?: D,
      config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
    ) => request<T>({ ...config, url, method: 'post', data }),
    put: <T = unknown, D = unknown>(
      url: string,
      data?: D,
      config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
    ) => request<T>({ ...config, url, method: 'put', data }),
    patch: <T = unknown, D = unknown>(
      url: string,
      data?: D,
      config?: Omit<RequestConfig, 'url' | 'method' | 'data'>,
    ) => request<T>({ ...config, url, method: 'patch', data }),
  })

  return { instance, request: requestFn, cancelRequest, cancelAllRequests }
}

const defaultClient = createRequest()

export const http = defaultClient.instance
export const request = defaultClient.request
export const cancelRequest = defaultClient.cancelRequest
export const cancelAllRequests = defaultClient.cancelAllRequests

export default request
