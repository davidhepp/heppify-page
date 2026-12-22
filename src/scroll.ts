const root = document.documentElement
const stage = document.querySelector<HTMLElement>('.stage')!
const logo = document.querySelector('h1')!
const tagline = document.querySelector<HTMLElement>('.tagline')!
const lines = tagline.querySelectorAll<HTMLElement>(':scope > *')
const labels = document.querySelectorAll<HTMLElement>('.disciplines span')
const closing = document.querySelectorAll<HTMLElement>('.finale h2 > *')
const sculpture = document.querySelector<HTMLElement>('.sculpture')!
const loop = document.querySelector<HTMLElement>('.loop')!
const pieces = [...document.querySelectorAll<HTMLElement>('.piece')]
const orbit = document.querySelector<HTMLElement>('.orbit')!
const down = document.querySelector<HTMLAnchorElement>('.down')!
const up = document.querySelector<HTMLAnchorElement>('.up')!
const contact = document.querySelector<HTMLAnchorElement>('.contact')!

// Each panel is one unit of scroll. The shader receives the same eased
// progress and layout as the type, including when scrolling backwards.
export const reveal = { value: 0 }
export const pinch = { value: 0 }
export const split = { value: 0 }
export const dissolve = { value: 0 }
export const frames = pieces.map(() => ({ value: new Float32Array(4) }))

function smooth(start: number, end: number, value: number) {
  const x = Math.min(1, Math.max(0, (value - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

function mix(a: number, b: number, amount: number) {
  return a + (b - a) * amount
}

function measure() {
  const { width, height, left, top } = stage.getBoundingClientRect()
  const wordmarkWidth = Math.max(96, Math.min(180, width * .1))

  // Centre and size in clip space. The static artwork doubles as layout
  // guides for the meshes, so the responsive rules only live in CSS.
  function frame(element: HTMLElement) {
    const rect = element.getBoundingClientRect()
    return [
      (2 * (rect.left - left) + rect.width) / width - 1,
      1 - (2 * (rect.top - top) + rect.height) / height,
      rect.width / width,
      rect.height / height,
    ]
  }

  return {
    distance: Math.max(1, root.scrollHeight - root.clientHeight),
    logoX: tagline.offsetLeft - (width - wordmarkWidth) / 2,
    logoY: -.416 * height,
    logoScale: wordmarkWidth / logo.offsetWidth,
    intro: [0, 0, sculpture.offsetWidth / width, sculpture.offsetHeight / height],
    loop: frame(loop),
    pieces: pieces.map(frame),
    ring: frame(orbit),
  }
}

function fade(element: HTMLElement, opacity: number) {
  element.style.opacity = String(opacity)
  element.style.visibility = opacity > 0 ? 'visible' : 'hidden'
}

function lift(element: HTMLElement, enter: number, exit = 0, distance = 50) {
  element.style.transform = `translateY(${(1 - enter - exit) * distance}%)`
  fade(element, enter * (1 - exit))
}

const destinations = ['statement', 'disciplines', 'contact']

function showNavigation(progress: number) {
  const index = Math.min(destinations.length - 1, Math.round(progress))
  const hash = '#' + destinations[index]
  if (down.hash !== hash) {
    down.setAttribute('href', hash)
    down.ariaLabel = 'Scroll to ' + destinations[index]
  }
  fade(down, 1 - smooth(.08, .31, Math.abs(progress - index)))
  fade(up, smooth(2.8, 2.98, progress))
}

function updateForms(progress: number, layout: ReturnType<typeof measure>) {
  reveal.value = smooth(0, .94, progress)
  split.value = smooth(1.2, 1.8, progress)
  dissolve.value = smooth(2.18, 2.88, progress)
  pinch.value = smooth(1.08, 1.2, progress) - smooth(1.8, 1.94, progress)
    + smooth(2.05, 2.18, progress) - smooth(2.88, 2.97, progress)
  const settle = smooth(2.16, 2.77, progress)
  const portrait = layout.loop[1] > .1
  const travel = smooth(0, portrait ? .53 : .76, progress)
  const swell = (portrait ? .025 : .1) * Math.sin(Math.PI * travel)
  frames.forEach(({ value }, i) => {
    for (let k = 0; k < 4; k++) {
      const first = mix(layout.intro[k], layout.loop[k], travel) + (k >= 2 ? swell : 0)
      const separated = mix(first, layout.pieces[i][k], split.value)
      value[k] = mix(separated, layout.ring[k], settle)
    }
  })

  // Crossfade the stills when WebGL is unavailable.
  sculpture.style.opacity = String(1 - reveal.value)
  loop.style.opacity = String(reveal.value * (1 - split.value))
  pieces.forEach(piece => piece.style.opacity = String(split.value * (1 - dissolve.value)))
  orbit.style.setProperty('--ring', String(dissolve.value))
}

export function animateScroll() {
  root.classList.add('scrolling')
  let layout = measure()
  let progress = 0
  let frame = 0
  let previous = 0

  function paint() {
    const retreat = smooth(0, .64, progress)
    const scale = mix(1, layout.logoScale, retreat)
    const x = layout.logoX * retreat
    const y = layout.logoY * retreat
    logo.style.transform = `translate(${x}px, ${y}px) scale(${scale})`

    updateForms(progress, layout)

    lines.forEach((line, i) => {
      const start = .26 + .14 * i
      lift(line, smooth(start, start + .36, progress), smooth(1.09, 1.35, progress - .04 * i))
    })
    labels.forEach((label, i) => {
      lift(label, smooth(1.54, 1.8, progress - .06 * i), smooth(2.07, 2.35, progress))
    })
    closing.forEach((line, i) => lift(line, smooth(2.48, 2.82, progress - .12 * i), 0, 15))

    const finale = smooth(2.74, 2.96, progress)
    contact.style.transform = `translateY(${12 * (1 - finale)}px)`
    fade(contact, finale)
    showNavigation(progress)
  }

  function scrollPosition() {
    return Math.min(3, Math.max(0, 3 * window.scrollY / layout.distance))
  }

  // Ease toward the actual scroll position without intercepting input.
  function tick(now: number) {
    const target = scrollPosition()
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
    progress = scrollPosition()
    paint()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  observer.observe(orbit)
  progress = scrollPosition()
  paint()
  window.addEventListener('scroll', follow)
  window.addEventListener('resize', resize)
  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', follow)
    window.removeEventListener('resize', resize)
    cancelAnimationFrame(frame)
    root.classList.remove('scrolling')
    showNavigation(0)
    for (const element of [logo, sculpture, loop, ...pieces, ...labels, ...lines, ...closing, orbit, down, up, contact]) {
      element.removeAttribute('style')
    }
  }
}
