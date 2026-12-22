import assert from 'node:assert/strict'
import test from 'node:test'
import { AdaptiveQuality, bufferSize } from '../src/quality.ts'

test('uses native resolution within the pixel and hardware limits', () => {
  const size = (w, h, dpr) => bufferSize(w, h, dpr, 0, 8192)
  assert.deepEqual(size(1440, 900, 1), { width: 1440, height: 900 })
  assert.deepEqual(size(1440, 900, 2), { width: 2880, height: 1800 })
  assert.deepEqual(size(390, 844, 3), { width: 1170, height: 2532 })
  assert.deepEqual(size(5120, 1440, 1), { width: 5120, height: 1440 })
  assert.deepEqual(size(2560, 1440, 2), { width: 3840, height: 2160 })
  assert.deepEqual(bufferSize(2560, 1440, 2, 0, 2048), { width: 2048, height: 1152 })
})

function play(quality, ms, frames) {
  for (let i = 0; i < frames; i++) quality.sample(ms)
}

test('ignores startup, isolated stalls and interruptions', () => {
  const quality = new AdaptiveQuality()
  play(quality, 50, 6)
  play(quality, 16, 50)
  quality.sample(2000)
  play(quality, 16, 10)
  assert.equal(quality.level, 0)
  play(quality, 25, 30)
  quality.reset()
  play(quality, 25, 30)
  assert.equal(quality.level, 0)
})

test('steps down under load, then waits longer if recovery fails', () => {
  const quality = new AdaptiveQuality()
  play(quality, 25, 46)
  assert.equal(quality.level, 1)
  play(quality, 16, 160)
  assert.equal(quality.level, 1)
  play(quality, 16, 35)
  assert.equal(quality.level, 0)
  play(quality, 25, 46)
  play(quality, 16, 200)
  assert.equal(quality.level, 1)
  play(quality, 16, 190)
  assert.equal(quality.level, 0)
})

test('bounds sustained reductions and recovers to full detail', () => {
  const quality = new AdaptiveQuality()
  play(quality, 33, 600)
  const size = dpr => bufferSize(1280, 720, dpr, quality.level, 8192)
  assert.deepEqual(size(1), { width: 960, height: 540 })
  assert.deepEqual(size(2), { width: 1280, height: 720 })
  play(quality, 16, 1000)
  assert.equal(quality.level, 0)
})
