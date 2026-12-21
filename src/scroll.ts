const root = document.documentElement
const stage = document.querySelector<HTMLElement>('.stage')!
const logo = document.querySelector('h1')!
const tagline = document.querySelector('h2')!
const lines = tagline.querySelectorAll<HTMLElement>(':scope > *')
const sculpture = document.querySelector<HTMLElement>('.sculpture')!
const loop = document.querySelector<HTMLElement>('.loop')!
const down = document.querySelector<HTMLElement>('.down')!
const up = document.querySelector<HTMLElement>('.up')!
const contact = document.querySelector<HTMLAnchorElement>('.contact')!

// A shared uniform keeps the metal and the typography on the same timeline.
export const reveal = { value: 0 }

function smooth(start: number, end: number, value: number) {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

// Read layout only on initialisation and resize. The static second pose in
// CSS provides the destination for both portrait and landscape screens.
function measure() {
  const { width, height, left, top } = stage.getBoundingClientRect()
  const end = loop.getBoundingClientRect()
  const wordmarkWidth = Math.max(96, Math.min(180, width * .1))
  return {
    distance: Math.max(1, root.scrollHeight - root.clientHeight),
    logoX: tagline.offsetLeft - (width - wordmarkWidth) / 2,
    logoY: -.416 * height,
    logoScale: wordmarkWidth / logo.offsetWidth,
    shiftX: end.left - left + (end.width - width) / 2,
    shiftY: end.top - top + (end.height - height) / 2,
    scaleX: end.width / sculpture.offsetWidth,
    scaleY: end.height / sculpture.offsetHeight,
  }
}

function showLink(link: HTMLElement, opacity: number) {
  link.style.opacity = String(opacity)
  link.hidden = opacity === 0
}

export function animateScroll() {
  root.classList.add('scrolling')
  let layout = measure()
  let progress = 0
  let frame = 0
  let previous = 0

  function paint() {
    const retreat = smooth(0, .64, progress)
    const scale = 1 + (layout.logoScale - 1) * retreat
    const x = layout.logoX * retreat
    const y = layout.logoY * retreat
    logo.style.transform = `translate(${x}px, ${y}px) scale(${scale})`

    // Make space for the text sooner when the artwork sits above it.
    const portrait = layout.shiftY < -1
    const travel = smooth(0, portrait ? .53 : .76, progress)
    const swell = (portrait ? .025 : .1) * Math.sin(Math.PI * travel)
    const sx = 1 + (layout.scaleX - 1) * travel + swell
    const sy = 1 + (layout.scaleY - 1) * travel + swell
    const tx = layout.shiftX * travel
    const ty = layout.shiftY * travel
    sculpture.style.transform = `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`
    reveal.value = smooth(0, .97, progress)
    sculpture.style.setProperty('--turn', String(reveal.value))

    lines.forEach((line, i) => {
      const start = .29 + .14 * i
      const amount = smooth(start, start + .36, progress)
      line.style.transform = `translateY(${(1 - amount) * 56}%)`
      line.style.opacity = String(amount)
    })
    const invitation = smooth(.76, .98, progress)
    contact.style.transform = `translateY(${12 * (1 - invitation)}px)`
    showLink(contact, invitation)
    showLink(down, 1 - smooth(0, .18, progress))
    showLink(up, smooth(.87, 1, progress))
  }

  function scrollFraction() {
    return Math.min(1, Math.max(0, window.scrollY / layout.distance))
  }

  // Ease toward the actual scroll position without intercepting input.
  function tick(now: number) {
    const target = scrollFraction()
    const elapsed = Math.max(0, now - previous)
    previous = now
    progress += (target - progress) * (1 - Math.exp(-elapsed / 95))
    if (Math.abs(target - progress) < .0001) {
      progress = target
      frame = 0
    } else {
      frame = requestAnimationFrame(tick)
    }
    paint()
  }

  function follow() {
    if (frame) return
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function resize() {
    layout = measure()
    progress = scrollFraction()
    paint()
  }

  progress = scrollFraction()
  paint()
  window.addEventListener('scroll', follow)
  window.addEventListener('resize', resize)
  return () => {
    window.removeEventListener('scroll', follow)
    window.removeEventListener('resize', resize)
    cancelAnimationFrame(frame)
    root.classList.remove('scrolling')
    for (const element of [logo, sculpture, ...lines, down, up, contact]) {
      element.removeAttribute('style')
    }
    down.hidden = up.hidden = contact.hidden = false
    reveal.value = 0
  }
}
