const noop = () => undefined

export function createCanvas(
  width: number,
  height: number,
): HTMLCanvasElement {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas
  }

  const canvas = {} as HTMLCanvasElement
  const context = new Proxy(
    {},
    {
      get: (_target, property) => {
        if (property === 'canvas') return canvas
        if (property === 'createImageData') {
          return (w: number, h: number) => ({
            data: new Uint8ClampedArray(w * h * 4),
            width: w,
            height: h,
          })
        }
        return noop
      },
      set: () => true,
    },
  )

  Object.assign(canvas, {
    width,
    height,
    getContext: () => context,
  })

  return canvas
}
