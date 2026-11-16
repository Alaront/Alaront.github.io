import { RETRO_BOOT_DURATION } from './constants'

const FONT = '"Ubuntu Mono", monospace'

export function scan(context: CanvasRenderingContext2D): void {
  context.fillStyle = 'rgba(0,0,0,.25)'
  for (let y = 0; y < 192; y += 3) context.fillRect(0, y, 256, 1)
}

export function drawRetro(context: CanvasRenderingContext2D): void {
  for (let index = 0; index < 24; index++) {
    const amount = index / 23
    context.fillStyle = `rgb(${(58 + amount * 150) | 0},${(141 + amount * 91) | 0},${(222 + amount * 33) | 0})`
    context.fillRect(0, index * 5, 256, 6)
  }

  context.fillStyle = 'rgba(255,255,255,.85)'
  const clouds: Array<[number, number, number]> = [
    [150, 26, 9],
    [160, 22, 11],
    [172, 26, 9],
    [163, 30, 9],
  ]
  clouds.forEach(([x, y, radius]) => {
    context.beginPath()
    context.arc(x, y, radius, 0, 6.283)
    context.fill()
  })

  context.fillStyle = '#4aa63a'
  context.beginPath()
  context.moveTo(0, 128)
  context.bezierCurveTo(50, 98, 120, 138, 256, 104)
  context.lineTo(256, 172)
  context.lineTo(0, 172)
  context.fill()

  context.fillStyle = '#2f8a2c'
  context.beginPath()
  context.moveTo(0, 152)
  context.bezierCurveTo(70, 130, 150, 172, 256, 140)
  context.lineTo(256, 172)
  context.lineTo(0, 172)
  context.fill()

  context.fillStyle = '#f2c94c'
  context.fillRect(14, 18, 22, 15)
  context.fillRect(14, 14, 10, 5)

  context.fillStyle = '#9aa7b0'
  context.fillRect(17, 60, 16, 18)
  context.fillStyle = '#c9d3da'
  context.fillRect(15, 57, 20, 4)

  context.fillStyle = '#d8d8d0'
  context.fillRect(14, 96, 22, 16)
  context.fillStyle = '#3a8dde'
  context.fillRect(16, 98, 18, 11)
  context.fillStyle = '#d8d8d0'
  context.fillRect(22, 112, 6, 3)
  context.fillRect(18, 115, 14, 2)

  context.font = `8px ${FONT}`
  const icons: Array<[string, number, number]> = [
    ['Docs', 14, 44],
    ['Bin', 16, 88],
    ['Computer', 10, 126],
  ]
  icons.forEach(([text, x, y]) => {
    context.fillStyle = '#000'
    context.fillText(text, x + 1, y + 1)
    context.fillStyle = '#fff'
    context.fillText(text, x, y)
  })

  context.fillStyle = '#ece9d8'
  context.fillRect(84, 44, 118, 64)
  context.fillStyle = '#0a56d4'
  context.fillRect(84, 44, 118, 12)
  context.strokeStyle = '#0a3fa8'
  context.strokeRect(84, 44, 118, 64)

  context.fillStyle = '#fff'
  context.font = `bold 8px ${FONT}`
  context.fillText('Welcome', 90, 53)
  context.fillStyle = '#d9533d'
  context.fillRect(190, 46, 10, 8)

  context.fillStyle = '#222'
  context.font = `8px ${FONT}`
  context.fillText('Hello, alexander!', 94, 72)
  context.fillText('Nostalgia OS is ready.', 94, 84)

  context.fillStyle = '#f4f2e8'
  context.fillRect(150, 92, 40, 12)
  context.strokeStyle = '#555'
  context.strokeRect(150, 92, 40, 12)
  context.fillStyle = '#222'
  context.fillText('OK', 164, 101)

  context.fillStyle = '#245edb'
  context.fillRect(0, 172, 256, 20)
  context.fillStyle = '#3b7cf0'
  context.fillRect(0, 172, 256, 2)
  context.fillStyle = '#3c9a2e'
  context.fillRect(0, 172, 50, 20)
  context.fillStyle = '#fff'
  context.font = `italic bold 11px ${FONT}`
  context.fillText('start', 10, 186)
  context.fillStyle = '#1a8fe3'
  context.fillRect(206, 172, 50, 20)
  context.fillStyle = '#fff'
  context.font = `8px ${FONT}`
  context.fillText('9:41 AM', 214, 185)

  scan(context)
}

export function drawRetroBoot(
  context: CanvasRenderingContext2D,
  time: number,
  t0: number,
): void {
  const progress = Math.min(1, (time - t0) / RETRO_BOOT_DURATION)
  context.fillStyle = '#000'
  context.fillRect(0, 0, 256, 192)

  if (progress < 0.12) {
    if (Math.floor(time / 300) % 2 === 0) {
      context.fillStyle = '#bbb'
      context.fillRect(8, 10, 6, 10)
    }
  } else {
    context.textAlign = 'center'
    context.fillStyle = '#fff'
    context.font = `bold 20px ${FONT}`
    context.fillText('Nostalgia', 112, 86)
    context.fillStyle = '#4a9be8'
    context.font = `bold 11px ${FONT}`
    context.fillText('OS', 172, 86)
    context.font = `7px ${FONT}`
    context.fillStyle = '#889'
    context.fillText('(c) alaront', 128, 184)
    context.textAlign = 'left'

    context.strokeStyle = '#7f93b8'
    context.strokeRect(78, 108, 100, 9)
    context.fillStyle = '#2a63d6'
    const position = (time / 120) % 16
    for (let index = 0; index < 3; index++) {
      const x = 80 + ((position + index * 1.4) % 16) * 6
      if (x < 172) context.fillRect(x, 110, 6, 5)
    }
  }

  if (progress > 0.94) {
    context.globalAlpha = (progress - 0.94) / 0.06
    drawRetro(context)
    context.globalAlpha = 1
  }

  context.textAlign = 'left'
  scan(context)
}
