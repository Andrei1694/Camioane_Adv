import { vi } from 'vitest'

function createContext() {
  return { fillStyle: '', imageSmoothingQuality: 'low', fillRect: vi.fn(), drawImage: vi.fn() }
}

export function installCanvas() {
  const contexts = new WeakMap<HTMLCanvasElement, ReturnType<typeof createContext>>()
  function context(canvas: HTMLCanvasElement) {
    if (!contexts.has(canvas)) contexts.set(canvas, createContext())
    return contexts.get(canvas)!
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    return kind === '2d' ? context(this) as unknown as CanvasRenderingContext2D : null
  })
  const pending = new Map<number, FrameRequestCallback>()
  let sequence = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++sequence, callback)
    return sequence
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  function step() {
    const callbacks = Array.from(pending.values())
    pending.clear()
    callbacks.forEach((callback) => callback(performance.now()))
  }
  return { context, step, pending }
}
