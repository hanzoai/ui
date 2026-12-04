import { describe, expect, it } from 'vitest'
import { offers, price, slugFor } from './plans'

describe('offers', () => {
  it('seeds the personal paid plans from @hanzo/plans', () => {
    const [dev, max] = offers(null)
    expect(dev).toMatchObject({ id: 'dev', slug: 'dev', yearly: false })
    expect(max).toMatchObject({ id: 'max-5x', slug: 'max-5x' })
    expect(dev.monthly).toBeGreaterThan(0)
    expect(max.monthly).toBeGreaterThan(dev.monthly)
    expect(dev.annual).toBeLessThan(dev.monthly)
  })
  it('takes the live catalog price, because commerce charges from it', () => {
    const rows = [
      { slug: 'dev', name: 'Pro', price: 2000, priceAnnual: 1667 },
      { slug: 'max-5x', name: 'Max 5x', price: 10000, priceAnnual: 8333 },
      { slug: 'team', name: 'Team', price: 2500 },
    ]
    const [dev, max] = offers(rows)
    expect(dev).toMatchObject({ monthly: 20, annual: 16.67, slug: 'dev', yearly: false })
    expect(max).toMatchObject({ monthly: 100, annual: 83.33, slug: 'max-5x' })
  })
  it('can buy a year only when the catalog sells it as a row of its own', () => {
    const rows = [
      { slug: 'dev', name: 'Pro', price: 2000, priceAnnual: 1667, interval: 'month' },
      { slug: 'dev-annual', name: 'Pro', price: 20000, interval: 'year' },
    ]
    const [dev] = offers(rows, ['dev'])
    expect(dev.yearly).toBe(true)
    expect(slugFor(rows, dev, 'year')).toBe('dev-annual')
    expect(slugFor(rows, dev, 'month')).toBe('dev')
  })
  it('formats dollars', () => {
    expect(price(19)).toBe('$19')
    expect(price(16.58)).toBe('$16.58')
  })
})
