// ipc.ts
import type { ChildProcess } from 'node:child_process'

type Handler<TArgs extends any[] = any[], TResult = any> = (...args: TArgs) => TResult | Promise<TResult>

export interface Ipc<Channels extends Record<string, Handler>> {
  handle: <K extends keyof Channels>(channel: K, handler: Channels[K]) => void
  invoke: <K extends keyof Channels>(channel: K, ...args: Parameters<Channels[K]>) => Promise<Awaited<ReturnType<Channels[K]>>>
}

export function createIpc<Channels extends Record<string, Handler>>(
  endpoint: ChildProcess | NodeJS.Process,
): Ipc<Channels> {
  const handlers = new Map<string, Handler>()
  // eslint-disable-next-line ts/no-unsafe-function-type
  const pending = new Map<number, { resolve: Function, reject: Function }>()
  let requestId = 0

  function handle(channel: string, handler: Handler) {
    handlers.set(channel, handler)
  }

  function invoke(channel: string, ...args: any[]) {
    return new Promise((resolve, reject) => {
      const id = ++requestId
      pending.set(id, { resolve, reject })
      ;(endpoint as any).send?.({ type: 'ipc:invoke', id, channel, args })
    })
  }

  endpoint.on('message', async (msg: any) => {
    if (!msg || typeof msg !== 'object')
      return

    // 收到调用请求
    if (msg.type === 'ipc:invoke') {
      const { id, channel, args } = msg
      const handler = handlers.get(channel)
      if (!handler) {
        ;(endpoint as any).send?.({
          type: 'ipc:response',
          id,
          error: `No handler for channel "${channel}"`,
        })
        return
      }
      try {
        const result = await handler(...args)
        ;(endpoint as any).send?.({ type: 'ipc:response', id, result })
      }
      catch (err: any) {
        ;(endpoint as any).send?.({
          type: 'ipc:response',
          id,
          error: err?.message || String(err),
        })
      }
    }

    // 收到调用响应
    if (msg.type === 'ipc:response') {
      const { id, result, error } = msg
      const req = pending.get(id)
      if (!req)
        return
      pending.delete(id)
      if (error)
        req.reject(new Error(error))
      else req.resolve(result)
    }
  })

  return { handle, invoke } as Ipc<Channels>
}
