import { subscriptionPlans } from '@hanzo/plans'
import type { Interval, Row } from './api'

/** The paid plans the step offers, in the order they are drawn. */
export const OFFER = ['dev', 'max-5x'] as const
export type PlanId = (typeof OFFER)[number]

/** A plan as the step draws it. Dollars a month, whole cents. */
export interface Offer {
  id: PlanId
  name: string
  /** The catalog row `subscribe` names for this plan at this interval. */
  slug: string
  monthly: number
  /** Per month, when a year is paid up front. */
  annual: number
  /** Whether the catalog sells the year as a row of its own. Until it does, the year cannot be bought. */
  yearly: boolean
  features: string[]
}

const dollars = (cents: number): number => Math.round(cents) / 100

/** `dev` -> `dev`; `max` -> `max-5x`, the first row the catalog names for it. */
function rowFor(rows: Row[], id: string, interval: Interval): Row | undefined {
  const year = (r: Row): boolean => /year|annual/i.test(r.interval ?? '')
  const mine = rows.filter((r) => r.slug === id || r.slug.startsWith(`${id}-`))
  return mine.find((r) => (interval === 'year') === year(r))
}

/**
 * The offer: @hanzo/plans names the plans and seeds the prices for first paint;
 * the live catalog, when it answers, replaces them, because commerce charges
 * from that catalog and a price shown must be the price charged.
 */
export function offers(rows: Row[] | null, ids: readonly PlanId[] = OFFER): Offer[] {
  const out: Offer[] = []
  for (const id of ids) {
    const seed = subscriptionPlans.find((p) => p.id === id)
    if (!seed) continue
    const month = rows ? rowFor(rows, id, 'month') : undefined
    const year = rows ? rowFor(rows, id, 'year') : undefined
    out.push({
      id,
      name: seed.name,
      slug: month?.slug ?? id,
      monthly: month ? dollars(month.price) : (seed.priceMonthly ?? 0),
      annual: month?.priceAnnual ? dollars(month.priceAnnual) : (seed.priceAnnual ?? seed.priceMonthly ?? 0),
      yearly: Boolean(year),
      features: (seed.features ?? []).slice(0, 4),
    })
  }
  return out
}

/** The catalog slug to buy: the year's own row for a year, else the month's. */
export function slugFor(rows: Row[] | null, o: Offer, interval: Interval): string {
  if (interval === 'year' && rows) return rowFor(rows, o.id, 'year')?.slug ?? o.slug
  return o.slug
}

/** `19` -> `$19`, `16.58` -> `$16.58`. */
export function price(n: number): string {
  return `$${Number.isInteger(n) ? n : n.toFixed(2)}`
}
