import { AdaptiveQuality, bufferSize } from './quality'
import { reveal, pinch, split, dissolve, frames } from './scroll'
import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three'
import vertexShader from './shaders/form.vert.glsl?raw'
import fragmentShader from './shaders/metal.frag.glsl?raw'

export function createSculpture(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1.89, 1.89, 1.89, -1.89, 0.1, 10)
  camera.position.z = 5

  const pointer = new Vector2()
  const target = new Vector2()
  const time = { value: 41.5 }
  // Keep the same vertex count along every joining edge. Sample the 16
  // ridges on the middle patch more densely along its length.
  const geometry = new PlaneGeometry(1, 1, 192, 144)
  const ridged = new PlaneGeometry(1, 1, 384, 144)
  const materials = frames.map((frame, index) => {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: time, uPointer: { value: pointer }, uFrame: frame,
        uPart: { value: index }, uReveal: reveal, uPinch: pinch,
        uSplit: split, uDissolve: dissolve,
      },
    })
    scene.add(new Mesh(index === 1 ? ridged : geometry, material))
    return material
  })

  const limit = Math.min(
    context.getParameter(context.MAX_RENDERBUFFER_SIZE),
    context.getParameter(context.MAX_TEXTURE_SIZE),
    ...context.getParameter(context.MAX_VIEWPORT_DIMS),
  )
  let quality = new AdaptiveQuality()
  let dpr = window.devicePixelRatio
  let needsResize = true

  function resize() {
    needsResize = false
    const size = bufferSize(canvas.clientWidth, canvas.clientHeight, dpr, quality.level, limit)
    if (canvas.width === size.width && canvas.height === size.height) return
    renderer.setDrawingBufferSize(size.width, size.height, 1)
    quality.reset()
  }

  function track(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect()
    target.set(
      2 * (event.clientX - bounds.left) / bounds.width - 1,
      1 - 2 * (event.clientY - bounds.top) / bounds.height,
    ).clampScalar(-1, 1)
  }

  function reset() {
    target.set(0, 0)
  }

  let previous = performance.now()
  let frame: number
  function draw(now: number) {
    const elapsed = now - previous
    const delta = Math.max(0, Math.min(elapsed / 1000, 0.05))
    // Moving between displays may change pixel density without a CSS resize.
    if (dpr !== window.devicePixelRatio) {
      dpr = window.devicePixelRatio
      quality = new AdaptiveQuality()
      needsResize = true
    }
    // Resizing clears the buffer, so always draw in the same frame.
    if (needsResize || quality.sample(elapsed)) resize()
    previous = now
    time.value += delta
    pointer.lerp(target, 1 - Math.exp(-4 * delta))
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }

  function onVisibilityChange() {
    cancelAnimationFrame(frame)
    if (!document.hidden) {
      quality.reset()
      previous = performance.now()
      draw(previous)
    }
  }

  onVisibilityChange()
  const observer = new ResizeObserver(() => { needsResize = true })
  observer.observe(canvas)
  window.addEventListener('pointermove', track)
  document.addEventListener('pointerleave', reset)
  document.addEventListener('visibilitychange', onVisibilityChange)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('pointermove', track)
    document.removeEventListener('pointerleave', reset)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    geometry.dispose()
    ridged.dispose()
    materials.forEach(material => material.dispose())
    renderer.dispose()
  }
}
