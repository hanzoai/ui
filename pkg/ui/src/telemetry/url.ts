/**
 * Deterministic websiteId & embedded URL helpers for Hanzo Analytics and
 * Hanzo Insights frames inside host workspaces.
 */

export const PROJECT_NAMESPACE = 'b8b6b4a2-3f0c-5d1e-9a7b-6c5d4e3f2a1b'

/** Orgs with beta access to embedded Analytics & Insights tabs inside projects. */
const TELEMETRY_BETA_ORGS = new Set(['admin', 'hanzo', 'hanzoai', 'hanzo-inc', 'hanzo-apps', 'platform', 'lecce'])

export function telemetryBetaEnabled(org?: string | null): boolean {
  if (!org) return false
  return TELEMETRY_BETA_ORGS.has(org.trim().toLowerCase())
}

function sha1(bytes: Uint8Array): Uint8Array {
  const len = bytes.length
  const withOne = len + 1
  const padLen = (64 - ((withOne + 8) % 64)) % 64
  const buf = new Uint8Array(withOne + padLen + 8)
  buf.set(bytes)
  buf[len] = 0x80
  const dv = new DataView(buf.buffer)
  const bitLenHi = Math.floor((len * 8) / 0x100000000)
  const bitLenLo = (len * 8) >>> 0
  dv.setUint32(buf.length - 8, bitLenHi, false)
  dv.setUint32(buf.length - 4, bitLenLo, false)

  let h0 = 0x67452301
  let h1 = 0xefcdab89
  let h2 = 0x98badcfe
  let h3 = 0x10325476
  let h4 = 0xc3d2e1f0
  const w = new Uint32Array(80)

  for (let i = 0; i < buf.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false)
    for (let j = 16; j < 80; j++) {
      const x = w[j - 3]! ^ w[j - 8]! ^ w[j - 14]! ^ w[j - 16]!
      w[j] = ((x << 1) | (x >>> 31)) >>> 0
    }
    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    for (let j = 0; j < 80; j++) {
      let f = 0
      let k = 0
      if (j < 20) {
        f = (b & c) | (~b & d)
        k = 0x5a827999
      } else if (j < 40) {
        f = b ^ c ^ d
        k = 0x6ed9eba1
      } else if (j < 60) {
        f = (b & c) | (b & d) | (c & d)
        k = 0x8f1bbcdc
      } else {
        f = b ^ c ^ d
        k = 0xca62c1d6
      }
      const temp = ((((a << 5) | (a >>> 27)) >>> 0) + f + e + k + w[j]!) >>> 0
      e = d
      d = c
      c = ((b << 30) | (b >>> 2)) >>> 0
      b = a
      a = temp
    }
    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
  }

  const out = new Uint8Array(20)
  const odv = new DataView(out.buffer)
  odv.setUint32(0, h0, false)
  odv.setUint32(4, h1, false)
  odv.setUint32(8, h2, false)
  odv.setUint32(12, h3, false)
  odv.setUint32(16, h4, false)
  return out
}

export function websiteIdOf(org: string, slug: string): string {
  const hex = PROJECT_NAMESPACE.replace(/-/g, '')
  const ns = new Uint8Array(16)
  for (let i = 0; i < 16; i++) ns[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  const name = new TextEncoder().encode(`${org}/${slug}`)
  const merged = new Uint8Array(ns.length + name.length)
  merged.set(ns)
  merged.set(name, ns.length)
  const digest = sha1(merged)
  digest[6] = (digest[6]! & 0x0f) | 0x50
  digest[8] = (digest[8]! & 0x3f) | 0x80
  const s = Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`
}

export function analyticsEmbedUrl(org: string, slug: string, embed = true): string {
  const url = new URL(
    org && slug
      ? `https://analytics.hanzo.ai/websites/${websiteIdOf(org, slug)}`
      : 'https://analytics.hanzo.ai/',
  )
  if (embed) url.searchParams.set('embed', '1')
  if (org) url.searchParams.set('org', org)
  if (slug) url.searchParams.set('project', slug)
  return url.toString()
}

export function insightsEmbedUrl(org: string, slug: string, siteUrl?: string, embed = true): string {
  const url = new URL('https://insights.hanzo.ai/')
  if (embed) url.searchParams.set('embed', '1')
  if (org) url.searchParams.set('org', org)
  if (slug) url.searchParams.set('project', slug)
  if (siteUrl) {
    try {
      url.searchParams.set('host', new URL(siteUrl).host)
    } catch {
      /* ignore non-URL site string */
    }
  }
  return url.toString()
}
