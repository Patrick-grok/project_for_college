import { lazy, type ComponentType } from 'react'

export function lazyRoute<M>(load: () => Promise<M>, exportName: keyof M) {
  return async () => ({ Component: (await load())[exportName] as ComponentType })
}

export function lazyComponent<M>(load: () => Promise<M>, exportName: keyof M) {
  return lazy(async () => ({ default: (await load())[exportName] as ComponentType }))
}
