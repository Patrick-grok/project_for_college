import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DataSource } from '../repositories'
import { NetworkError } from '../supabase/supabaseDataSource'
import { createOfflineAwareDataSource, OfflineWriteError } from './offlineDataSource'

function fakeSource(overrides: { getAll?: () => Promise<unknown>; create?: () => Promise<unknown> }) {
  return {
    init: async () => {},
    isEmpty: async () => false,
    notes: {
      getAll: overrides.getAll ?? (async () => []),
      get: async () => undefined,
      create: overrides.create ?? (async () => ({})),
      update: async () => ({}),
      delete: async () => {},
    },
    exportAll: async () => ({}),
    replaceAll: async () => {},
  } as unknown as DataSource
}

describe('офлайн-обёртка', () => {
  beforeEach(() => vi.stubGlobal('navigator', { onLine: true }))
  afterEach(() => vi.unstubAllGlobals())

  it('онлайн — читает с сервера', async () => {
    const ds = createOfflineAwareDataSource(
      fakeSource({ getAll: async () => ['server'] }),
      fakeSource({ getAll: async () => ['mirror'] }),
    )
    expect(await ds.notes.getAll()).toEqual(['server'])
  })

  it('нет сети — читает копию с устройства', async () => {
    const ds = createOfflineAwareDataSource(
      fakeSource({
        getAll: async () => {
          throw new NetworkError()
        },
      }),
      fakeSource({ getAll: async () => ['mirror'] }),
    )
    expect(await ds.notes.getAll()).toEqual(['mirror'])
  })

  it('без сети изменения запрещены понятной ошибкой', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const create = vi.fn(async () => ({}))
    const ds = createOfflineAwareDataSource(fakeSource({ create }), fakeSource({}))
    await expect(ds.notes.create({} as never)).rejects.toBeInstanceOf(OfflineWriteError)
    expect(create).not.toHaveBeenCalled()
  })

  it('другие ошибки сервера не маскируются копией', async () => {
    const ds = createOfflineAwareDataSource(
      fakeSource({
        getAll: async () => {
          throw new Error('Ошибка сервера')
        },
      }),
      fakeSource({ getAll: async () => ['mirror'] }),
    )
    await expect(ds.notes.getAll()).rejects.toThrow('Ошибка сервера')
  })
})
