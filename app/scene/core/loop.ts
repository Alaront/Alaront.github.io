export function startLoop(render: (time: number) => void): () => void {
  let frame = 0

  const tick = (time: number) => {
    if (typeof document === 'undefined' || !document.hidden) render(time)
    frame = requestAnimationFrame(tick)
  }

  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
