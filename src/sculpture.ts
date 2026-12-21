import { reveal } from './scroll'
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
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uTime: time, uReveal: reveal, uPointer: { value: pointer } },
  })
  // The vertex shader maps this UV grid onto the entire closed surface.
  const geometry = new PlaneGeometry(1, 1, 384, 128)
  const sculpture = new Mesh(geometry, material)
  scene.add(sculpture)

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    const density = Math.min(window.devicePixelRatio, 1.65, 1800 / Math.max(width, height))
    renderer.setDrawingBufferSize(width, height, density)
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
    const delta = Math.max(0, Math.min((now - previous) / 1000, 0.05))
    previous = now
    time.value += delta
    pointer.lerp(target, 1 - Math.exp(-4 * delta))
    sculpture.position.set(pointer.x * 0.065, pointer.y * 0.065, 0)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }

  function onVisibilityChange() {
    cancelAnimationFrame(frame)
    if (!document.hidden) {
      previous = performance.now()
      draw(previous)
    }
  }

  resize()
  onVisibilityChange()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', track)
  document.addEventListener('pointerleave', reset)
  document.addEventListener('visibilitychange', onVisibilityChange)

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', track)
    document.removeEventListener('pointerleave', reset)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    geometry.dispose()
    material.dispose()
    renderer.dispose()
  }
}
