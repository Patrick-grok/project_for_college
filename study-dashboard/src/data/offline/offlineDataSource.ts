import type { DataSource } from '../repositories'
import { NetworkError } from '../supabase/supabaseDataSource'

const WRITE_METHODS = new Set(['create', 'update', 'delete', 'createWithSubjects', 'replaceAll'])

export class OfflineWriteError extends Error {
  constructor() {
    super('Нет интернета — изменения сейчас сохранить нельзя. Просмотр работает.')
    this.name = 'OfflineWriteError'
  }
}

type AnyFn = (...args: unknown[]) => Promise<unknown>
type AnyObj = Record<string, unknown>

export interface OfflineAwareDataSource extends DataSource {
  refreshMirror(): Promise<void>
}

export function createOfflineAwareDataSource(remote: DataSource, mirror: DataSource): OfflineAwareDataSource {
  let refreshTimer: ReturnType<typeof setTimeout> | undefined

  async function refreshMirror() {
    try {
      await mirror.replaceAll(await remote.exportAll())
    } catch (e) {
      console.warn('Не удалось обновить офлайн-копию', e)
    }
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer)
    refreshTimer = setTimeout(refreshMirror, 1500)
  }

  function wrapMethod(name: string, remoteFn: AnyFn, mirrorFn: AnyFn | undefined): AnyFn {
    if (WRITE_METHODS.has(name)) {
      return async (...args) => {
        if (!navigator.onLine) throw new OfflineWriteError()
        try {
          const result = await remoteFn(...args)
          scheduleRefresh()
          return result
        } catch (e) {
          if (e instanceof NetworkError) throw new OfflineWriteError()
          throw e
        }
      }
    }
    return async (...args) => {
      try {
        return await remoteFn(...args)
      } catch (e) {
        if (e instanceof NetworkError && mirrorFn) return mirrorFn(...args)
        throw e
      }
    }
  }

  function wrapObject<T extends object>(remoteObj: T, mirrorObj: T): T {
    const wrapped: AnyObj = {}
    for (const [key, value] of Object.entries(remoteObj)) {
      const mirrorValue = (mirrorObj as AnyObj)[key]
      if (typeof value === 'function') {
        wrapped[key] = wrapMethod(key, value as AnyFn, mirrorValue as AnyFn | undefined)
      } else if (value && typeof value === 'object') {
        wrapped[key] = wrapObject(value as object, mirrorValue as object)
      }
    }
    return wrapped as T
  }

  const wrapped = wrapObject(remote, mirror)
  return {
    ...wrapped,
    async init() {
      await remote.init()
      if (navigator.onLine) void refreshMirror()
    },
    refreshMirror,
  }
}
