import { animateScroll } from './scroll'

const canvas = document.querySelector('canvas')!
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let disposeScene: (() => void) | undefined
let stopScroll: (() => void) | undefined

async function start() {
  if (reducedMotion.matches || disposeScene) return
  stopScroll ??= animateScroll()
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  try {
    const { createSculpture } = await import('./sculpture')
    if (reducedMotion.matches || disposeScene || context.isContextLost()) return
    disposeScene = createSculpture(canvas, context)
    canvas.classList.add('active')
  } catch (error) {
    console.warn('Using the still artwork.', error)
  }
}

function pause() {
  canvas.classList.remove('active')
  disposeScene?.()
  disposeScene = undefined
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    stopScroll?.()
    stopScroll = undefined
    pause()
  } else {
    start()
  }
})
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  pause()
})
canvas.addEventListener('webglcontextrestored', start)
start()
