'use client'

import { useEffect, useRef, useState } from 'react'
import { PALETTE, type Theme } from '@hanzo/pay'
import { PRODUCTION, SANDBOX, load, pin, style, type Element } from '@hanzo/pay/web'
import type { Settings } from './api'

/** The card element's id; one card is on screen at a time. */
const MOUNT = 'hz-onb-card'

/** The theme the page wears: an explicit class or attribute, else the system's. */
export function theme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  const root = document.documentElement
  const said = `${root.className} ${root.getAttribute('data-theme') ?? ''}`
  if (/\b(t_)?light\b/.test(said)) return 'light'
  if (/\b(t_)?dark\b/.test(said)) return 'dark'
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches === false ? 'light' : 'dark'
}

/**
 * The card fields, held in the processor's own frame: the number never touches
 * this page, and `tokenize` turns it into a single-use token that commerce
 * vaults and charges. `ready` is null until the frame is attached, then the
 * function that yields the token, so a caller disables rather than guesses.
 */
export function Card({
  settings,
  onReady,
  onError,
}: {
  settings: Settings
  onReady: (tokenize: (() => Promise<string>) | null) => void
  onError: (message: string | null) => void
}) {
  const card = useRef<Element | null>(null)
  const [loading, setLoading] = useState(true)
  const { applicationId, locationId, environment } = settings

  useEffect(() => {
    let stale = false
    const mode = theme()
    setLoading(true)
    onReady(null)
    pin(PALETTE[mode])
    ;(async () => {
      try {
        await load((environment ?? 'production').toLowerCase() === 'production' ? PRODUCTION : SANDBOX)
        if (stale || !window.Square) return
        const payments = await window.Square.payments(applicationId, locationId)
        if (stale) return
        const element = await payments.card({ style: style(PALETTE[mode]) })
        if (stale) {
          await element.destroy()
          return
        }
        await element.attach(`#${MOUNT}`)
        if (stale) {
          await element.destroy()
          return
        }
        card.current = element
        onError(null)
        setLoading(false)
        onReady(async () => {
          const got = await element.tokenize()
          if (got.status !== 'OK' || !got.token) throw new Error(got.errors?.[0]?.message ?? 'The card was not accepted.')
          return got.token
        })
      } catch (e) {
        if (!stale) onError(e instanceof Error ? e.message : 'The card form could not load.')
      }
    })()
    return () => {
      stale = true
      const held = card.current
      card.current = null
      onReady(null)
      if (held) void held.destroy().catch(() => undefined)
    }
  }, [applicationId, locationId, environment, onReady, onError])

  return (
    <div className="hz-onb-cardbox">
      <div id={MOUNT} aria-label="Card details" />
      {loading ? <p className="hz-onb-note">Loading the card form</p> : null}
    </div>
  )
}
