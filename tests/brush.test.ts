import { expect, test } from 'vitest'
import { hex } from '../src/opening/brush'

test('reads a color as written and as the build shortens it', () => {
  expect(hex('#12151c')).toEqual([18, 21, 28])
  expect(hex(' #ffffff')).toEqual([255, 255, 255])
  expect(hex('#fff')).toEqual([255, 255, 255])
})
