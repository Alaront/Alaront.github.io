type YandexMetrika = ((...args: unknown[]) => void) & {
  a?: unknown[]
  l?: number
}

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const ymId = config.public.ymId

  if (!ymId) return

  let started = false

  const load = () => {
    if (started) return
    started = true

    const target = window as Window & { ym?: YandexMetrika }

    if (!target.ym) {
      const queue = ((...args: unknown[]) => {
        queue.a = queue.a || []
        queue.a.push(args)
      }) as YandexMetrika
      queue.l = Date.now()
      target.ym = queue
    }

    const script = document.createElement('script')
    script.src = 'https://mc.yandex.ru/metrika/tag.js'
    script.async = true
    script.onload = () => {
      target.ym?.(ymId, 'init', {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: true,
      })
    }
    document.head.appendChild(script)
  }

  const onFirstAction = () => {
    for (const event of ['pointerdown', 'keydown', 'touchstart']) {
      window.removeEventListener(event, onFirstAction)
    }
    load()
  }

  for (const event of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(event, onFirstAction, {
      once: true,
      passive: true,
    })
  }
})
