import { STOP_FRACTIONS } from '~/scene/camera/fractions'

export const SCENE_STOP_FRACTIONS = [0, ...STOP_FRACTIONS, 1]

export function scrollToSceneFraction(fraction: number): void {
  if (typeof document === 'undefined') return

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  window.scrollTo({
    top: Math.max(0, Math.min(1, fraction)) * Math.max(0, maxScroll),
    behavior: 'smooth',
  })
}

export function scrollToSceneStop(index: number): void {
  const fraction = STOP_FRACTIONS[index]
  if (fraction === undefined) return
  scrollToSceneFraction(fraction)
}

export function scrollToOverview(): void {
  scrollToSceneFraction(0)
}

export function scrollToSceneEdge(edge: 'start' | 'end'): void {
  scrollToSceneFraction(edge === 'start' ? 0 : 1)
}
