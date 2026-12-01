import { describe, expect, it } from 'vitest'
import { MEASUREMENT_TYPES } from './labels'
import { isSuspiciousChange, measurementGuide } from './measurementGuide'

describe('guia de medidas', () => {
  it('tem guia e faixa na silhueta para todas as medidas', () => {
    for (const type of MEASUREMENT_TYPES) {
      const { how, band } = measurementGuide[type]
      expect(how.length).toBeGreaterThan(10)
      expect(band.x1).toBeLessThan(band.x2)
    }
  })

  it('lado esquerdo é o espelho do direito', () => {
    const right = measurementGuide.ARM_RIGHT.band
    const left = measurementGuide.ARM_LEFT.band
    expect(left).toEqual({ y: right.y, x1: 240 - right.x2, x2: 240 - right.x1 })
  })

  it('avisa só quando a medida muda mais de 10% em relação à última', () => {
    expect(isSuspiciousChange(85, 84)).toBe(false)
    expect(isSuspiciousChange(92, 84)).toBe(false)
    expect(isSuspiciousChange(93, 84)).toBe(true)
    expect(isSuspiciousChange(8.4, 84)).toBe(true)
    expect(isSuspiciousChange(84, 0)).toBe(false)
  })
})
