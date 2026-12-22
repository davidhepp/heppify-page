// A 4K pixel budget keeps MSAA and depth buffers bounded on large displays.
// Use physical pixels first, including 3x phones that fit within the budget.
const maxPixels = 3840 * 2160
const steps = 4
const recoverySeconds = 3

export function bufferSize(width: number, height: number, dpr: number, level: number, limit: number) {
  const best = Math.min(dpr, 3, limit / Math.max(width, height), Math.sqrt(maxPixels / (width * height)))
  const floor = Math.min(best, Math.max(best * .5, .75))
  const density = best - (best - floor) * level / steps
  return {
    width: Math.max(1, Math.round(width * density)),
    height: Math.max(1, Math.round(height * density)),
  }
}

// Use real frame intervals, independent of the animation clock's delta cap.
// One slow second lowers quality. Recovery needs several smooth seconds,
// with a longer wait if a higher resolution repeatedly proves too costly.
export class AdaptiveQuality {
  level = 0
  private elapsed = 0
  private frames = 0
  private stable = 0
  private recovery = recoverySeconds
  private probing = false
  private warmup = 6

  reset() {
    this.elapsed = this.frames = this.stable = 0
    this.warmup = 6
  }

  sample(ms: number) {
    if (ms <= 0) return false
    if (this.warmup > 0) {
      this.warmup--
      return false
    }
    // A single tab switch or long main-thread task cannot trigger a downgrade.
    this.elapsed += Math.min(ms, 50)
    this.frames++
    if (this.elapsed < 1000) return false

    const average = this.elapsed / this.frames
    this.elapsed = this.frames = 0
    this.stable = average < 17.6 ? this.stable + 1 : 0
    if (this.probing && this.stable >= recoverySeconds) {
      this.probing = false
      this.recovery = recoverySeconds
    }

    if (average > 19.5 && this.level < steps) {
      this.level++
      if (this.probing) this.recovery = Math.min(24, this.recovery * 2)
      this.probing = false
    } else if (this.level > 0 && this.stable >= this.recovery) {
      this.level--
      this.probing = true
    } else {
      return false
    }
    this.reset()
    return true
  }
}
