import { expect, test } from 'vitest'
import { choose, COLORS, SWATCHES, type Choice } from '../src/opening/cloth'

test('random fabrics never hide a letter or repeat', () => {
  const seen = new Set<string>()
  let before: Choice | undefined
  for (let i = 0; i < 2000; i++) {
    const now = choose(before)
    expect(new Set([now.a, ...now.dyes]).size).toBe(6)
    expect(now.b).not.toBe(now.a)
    expect(now.dyes).not.toContain(COLORS.yellow)
    expect(now.kind).not.toBe(before?.kind)
    expect(now.a).not.toBe(before?.a)
    now.dyes.forEach((dye, j) => expect(dye).not.toBe(before?.dyes[j]))
    seen.add(now.kind)
    before = now
  }
  expect(seen.size).toBe(Object.keys(SWATCHES).length)
})
