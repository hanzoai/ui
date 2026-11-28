'use client'

/**
 * @hanzo/ui/a2ui/catalog — Native Hanzo A2UI 1.0 Component Catalog.
 *
 * Maps every standard A2UI 1.0 component onto semantic React-DOM primitives
 * styled strictly through `@hanzo/design` CSS custom properties (`var(--*)`),
 * zero hardcoded hex colors, zero `dangerouslySetInnerHTML`, zero `@hanzo/gui`
 * provider requirement, dark & light theme automatic.
 *
 * Design discipline (`hanzoskills.com/ui.md`):
 *   - Outline / ghost button restraint: solid `primary` only when explicitly
 *     requested (`primary: true` or `variant: "primary"`).
 *   - Semantic tokens: `--card`, `--border`, `--border-control`, `--foreground`,
 *     `--muted-foreground`, `--state-error`, `--state-success`, `--state-warning`.
 *   - Accessible semantics: real `<button>`, `<input>`, `<label>`, `role="tablist"`,
 *     `role="switch"`, `role="dialog"`, `role="progressbar"`, Escape dismissal.
 */

import * as React from 'react'
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'
import {
  extractBindingPath,
  isSafeImageUrl,
  joinPointer,
  resolveBoolean,
  resolveNumber,
  resolveString,
  resolveValue,
  type A2UIAction,
  type A2UIComponentNode,
} from './protocol'

// ── Catalog Types ────────────────────────────────────────────────────────────

export interface A2UIComponentRenderProps {
  node: A2UIComponentNode
  surfaceId: string
  dataModel: Record<string, unknown>
  basePath?: string
  readOnly?: boolean
  errors?: string[]
  /** Render another component by ID (optionally scoped to a relative `basePath`). */
  renderChild: (childId: string, scopedBasePath?: string) => ReactNode
  /** Update the surface `dataModel` at an RFC 6901 JSON Pointer. */
  setData: (path: string, value: unknown) => void
  /** Dispatch a zero-trust A2UI action event. */
  dispatchAction: (action: A2UIAction, sourceComponentId: string, basePath?: string) => void
}

export type A2UIComponentRenderer = React.ComponentType<A2UIComponentRenderProps>

export type A2UICatalog = Record<string, A2UIComponentRenderer>

// ── Shared Semantic Token Styles (Zero Hardcoded Hex) ────────────────────────

const FONT_SANS = 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)'
const FONT_MONO = 'var(--font-mono, ui-monospace, monospace)'

const ALIGN_MAP: Record<string, CSSProperties['alignItems']> = {
  start: 'flex-start',
  'flex-start': 'flex-start',
  left: 'flex-start',
  top: 'flex-start',
  center: 'center',
  end: 'flex-end',
  'flex-end': 'flex-end',
  right: 'flex-end',
  bottom: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
}

const JUSTIFY_MAP: Record<string, CSSProperties['justifyContent']> = {
  start: 'flex-start',
  'flex-start': 'flex-start',
  left: 'flex-start',
  center: 'center',
  end: 'flex-end',
  'flex-end': 'flex-end',
  right: 'flex-end',
  spaceBetween: 'space-between',
  'space-between': 'space-between',
  between: 'space-between',
  spaceAround: 'space-around',
  'space-around': 'space-around',
  around: 'space-around',
  spaceEvenly: 'space-evenly',
  'space-evenly': 'space-evenly',
  evenly: 'space-evenly',
}

const GAP_MAP: Record<string, string> = {
  none: '0px',
  xs: 'var(--space-1, 0.25rem)',
  sm: 'var(--space-2, 0.5rem)',
  md: 'var(--space-3, 0.75rem)',
  lg: 'var(--space-4, 1rem)',
  xl: 'var(--space-6, 1.5rem)',
}

function resolveGap(gap: unknown, fallback = 'var(--space-3, 0.75rem)'): string {
  if (typeof gap === 'number' && Number.isFinite(gap)) return `${gap}px`
  if (typeof gap === 'string') {
    if (gap in GAP_MAP) return GAP_MAP[gap]!
    return gap
  }
  return fallback
}

function extractExplicitChildren(props: Record<string, unknown>): string[] {
  if (typeof props.child === 'string' && props.child) return [props.child]
  const raw = props.children
  if (Array.isArray(raw)) return raw.filter((x): x is string => typeof x === 'string')
  if (raw && typeof raw === 'object' && Array.isArray((raw as { explicitList?: unknown }).explicitList)) {
    return (raw as { explicitList: unknown[] }).explicitList.filter((x): x is string => typeof x === 'string')
  }
  return []
}

function extractTemplateSpec(
  props: Record<string, unknown>,
): { componentId: string; path: string } | null {
  const candidate =
    (props.template && typeof props.template === 'object' ? props.template : null) ??
    (props.children && typeof props.children === 'object' && !Array.isArray(props.children)
      ? (props.children as Record<string, unknown>).template ?? props.children
      : null)

  if (!candidate || typeof candidate !== 'object') return null
  const c = candidate as Record<string, unknown>
  const componentId = typeof c.componentId === 'string' ? c.componentId : undefined
  const path =
    typeof c.path === 'string'
      ? c.path
      : typeof c.dataBinding === 'string'
        ? c.dataBinding
        : typeof c['@path'] === 'string'
          ? c['@path']
          : undefined
  if (componentId && path) return { componentId, path }
  return null
}

// ── Safe Inline Text Emphasis (Zero HTML / Zero dangerouslySetInnerHTML) ─────

function renderSafeInlineText(text: string): ReactNode {
  // Parse only **bold** and `code` tokens into pure React elements.
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`)/g
  const parts = text.split(tokenRe)
  if (parts.length === 1) return text

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} style={{ fontWeight: 600 }}>
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          style={{
            fontFamily: FONT_MONO,
            fontSize: '0.9em',
            padding: '0.1em 0.35em',
            borderRadius: 'var(--radius-sm, 0.375rem)',
            backgroundColor: 'var(--muted)',
            border: '1px solid var(--border)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>
  })
}

// ── Lightweight Lucide-Geometry Inline SVG Icons (Provider-Free, SSR-Safe) ───

const ICON_PATHS: Record<string, ReactNode> = {
  check: <path d="M20 6 9 17l-5-5" />,
  checkcircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  x: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  calendar: (
    <>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  mail: (
    <>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  user: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </>
  ),
  alerttriangle: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  alertcircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </>
  ),
  star: (
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  ),
  heart: (
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  ),
  home: (
    <>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </>
  ),
  edit: (
    <>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </>
  ),
  copy: (
    <>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </>
  ),
  upload: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
      <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  externallink: (
    <>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  chevronright: <path d="m9 18 6-6-6-6" />,
  chevronleft: <path d="m15 18-6-6 6-6" />,
  chevronup: <path d="m18 15-6-6-6 6" />,
  chevrondown: <path d="m6 9 6 6 6-6" />,
  arrowright: (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  arrowleft: (
    <>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </>
  ),
  arrowup: (
    <>
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </>
  ),
  arrowdown: (
    <>
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </>
  ),
  lock: (
    <>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  unlock: (
    <>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </>
  ),
  code: (
    <>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </>
  ),
  terminal: (
    <>
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" x2="20" y1="19" y2="19" />
    </>
  ),
  file: (
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </>
  ),
  folder: (
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  ),
  sparkles: (
    <>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </>
  ),
  zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  mappin: (
    <>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  creditcard: (
    <>
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </>
  ),
  shoppingcart: (
    <>
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </>
  ),
  play: <polygon points="6 3 20 12 6 21 6 3" />,
  pause: (
    <>
      <rect width="4" height="16" x="6" y="4" />
      <rect width="4" height="16" x="14" y="4" />
    </>
  ),
  sliders: (
    <>
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </>
  ),
}

const ICON_ALIASES: Record<string, string> = {
  close: 'x',
  cancel: 'x',
  add: 'plus',
  remove: 'minus',
  calendartoday: 'calendar',
  event: 'calendar',
  date: 'calendar',
  schedule: 'clock',
  time: 'clock',
  email: 'mail',
  call: 'phone',
  person: 'user',
  accountcircle: 'user',
  group: 'users',
  people: 'users',
  cog: 'settings',
  warning: 'alerttriangle',
  trianglealert: 'alerttriangle',
  error: 'alertcircle',
  alert: 'alertcircle',
  success: 'checkcircle',
  done: 'check',
  favorite: 'heart',
  pencil: 'edit',
  delete: 'trash',
  trash2: 'trash',
  contentcopy: 'copy',
  openinnew: 'externallink',
  arrowforward: 'arrowright',
  arrowback: 'arrowleft',
  arrowupward: 'arrowup',
  arrowdownward: 'arrowdown',
  locationon: 'mappin',
  place: 'mappin',
  location: 'mappin',
  payment: 'creditcard',
  cart: 'shoppingcart',
  notifications: 'bell',
  refreshcw: 'refresh',
  sync: 'refresh',
  autoawesome: 'sparkles',
  bolt: 'zap',
  flash: 'zap',
  tune: 'sliders',
}

function resolveIconKey(rawName: string): string {
  const normalized = rawName.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (normalized in ICON_PATHS) return normalized
  if (normalized in ICON_ALIASES) return ICON_ALIASES[normalized]!
  return 'sparkles'
}

// ── Layout & Surface Components ──────────────────────────────────────────────

function A2UICard({ node, dataModel, basePath, renderChild }: A2UIComponentRenderProps) {
  const title = node.props.title !== undefined ? resolveString(node.props.title, dataModel, basePath) : ''
  const subtitle = node.props.subtitle !== undefined ? resolveString(node.props.subtitle, dataModel, basePath) : ''
  const childIds = extractExplicitChildren(node.props)

  return (
    <section
      data-slot="a2ui-card"
      data-a2ui-id={node.id}
      className="bg-card text-card-foreground border border-border rounded-xl p-4 flex flex-col gap-3"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--card-foreground, var(--foreground))',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg, 0.75rem)',
        padding: 'var(--space-4, 1rem)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3, 0.75rem)',
        fontFamily: FONT_SANS,
        boxSizing: 'border-box',
        minWidth: 0,
      }}
    >
      {(title || subtitle) && (
        <div
          data-slot="a2ui-card-header"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)' }}
        >
          {title ? (
            <div
              style={{
                fontSize: 'var(--text-base, 0.875rem)',
                fontWeight: 600,
                lineHeight: 1.35,
                color: 'var(--foreground)',
              }}
            >
              {title}
            </div>
          ) : null}
          {subtitle ? (
            <div
              style={{
                fontSize: 'var(--text-xs, 0.75rem)',
                color: 'var(--muted-foreground)',
                lineHeight: 1.4,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
      )}
      {childIds.map((id) => (
        <React.Fragment key={id}>{renderChild(id, basePath)}</React.Fragment>
      ))}
    </section>
  )
}

function A2UIColumn({ node, basePath, renderChild }: A2UIComponentRenderProps) {
  const childIds = extractExplicitChildren(node.props)
  const alignKey = String(node.props.align ?? node.props.alignment ?? 'stretch')
  const justifyKey = String(node.props.justify ?? node.props.distribution ?? 'start')

  return (
    <div
      data-slot="a2ui-column"
      data-a2ui-id={node.id}
      className="flex flex-col min-w-0"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: resolveGap(node.props.gap, 'var(--space-3, 0.75rem)'),
        alignItems: ALIGN_MAP[alignKey] ?? 'stretch',
        justifyContent: JUSTIFY_MAP[justifyKey] ?? 'flex-start',
        flex: node.weight !== undefined ? `${node.weight} 1 0%` : undefined,
        minWidth: 0,
      }}
    >
      {childIds.map((id) => (
        <React.Fragment key={id}>{renderChild(id, basePath)}</React.Fragment>
      ))}
    </div>
  )
}

function A2UIRow({ node, basePath, renderChild }: A2UIComponentRenderProps) {
  const childIds = extractExplicitChildren(node.props)
  const alignKey = String(node.props.align ?? node.props.alignment ?? 'center')
  const justifyKey = String(node.props.justify ?? node.props.distribution ?? 'start')
  const wrap = node.props.wrap === false ? 'nowrap' : 'wrap'

  return (
    <div
      data-slot="a2ui-row"
      data-a2ui-id={node.id}
      className="flex flex-row min-w-0"
      style={{
        display: 'flex',
        flexDirection: 'row',
        flexWrap: wrap,
        gap: resolveGap(node.props.gap, 'var(--space-2, 0.5rem)'),
        alignItems: ALIGN_MAP[alignKey] ?? 'center',
        justifyContent: JUSTIFY_MAP[justifyKey] ?? 'flex-start',
        flex: node.weight !== undefined ? `${node.weight} 1 0%` : undefined,
        minWidth: 0,
      }}
    >
      {childIds.map((id) => (
        <React.Fragment key={id}>{renderChild(id, basePath)}</React.Fragment>
      ))}
    </div>
  )
}

function A2UIList({ node, dataModel, basePath, renderChild }: A2UIComponentRenderProps) {
  const direction = node.props.direction === 'horizontal' ? 'row' : 'column'
  const gap = resolveGap(node.props.gap, 'var(--space-2, 0.5rem)')
  const template = extractTemplateSpec(node.props)

  if (template) {
    const resolvedPath =
      basePath && !template.path.startsWith('/') ? joinPointer(basePath, template.path) : template.path
    const items = resolveValue({ '@path': resolvedPath }, dataModel)
    const list = Array.isArray(items) ? items : []

    return (
      <div
        data-slot="a2ui-list"
        data-a2ui-id={node.id}
        role="list"
        className="flex min-w-0"
        style={{
          display: 'flex',
          flexDirection: direction,
          flexWrap: direction === 'row' ? 'wrap' : undefined,
          gap,
          minWidth: 0,
        }}
      >
        {list.map((_, index) => {
          const itemBasePath = joinPointer(resolvedPath, String(index))
          return (
            <div key={itemBasePath} role="listitem" style={{ minWidth: 0 }}>
              {renderChild(template.componentId, itemBasePath)}
            </div>
          )
        })}
      </div>
    )
  }

  const childIds = extractExplicitChildren(node.props)
  return (
    <div
      data-slot="a2ui-list"
      data-a2ui-id={node.id}
      role="list"
      className="flex min-w-0"
      style={{
        display: 'flex',
        flexDirection: direction,
        flexWrap: direction === 'row' ? 'wrap' : undefined,
        gap,
        minWidth: 0,
      }}
    >
      {childIds.map((id) => (
        <div key={id} role="listitem" style={{ minWidth: 0 }}>
          {renderChild(id, basePath)}
        </div>
      ))}
    </div>
  )
}

function A2UITabs({ node, dataModel, basePath, renderChild }: A2UIComponentRenderProps) {
  const rawTabs = Array.isArray(node.props.tabItems)
    ? node.props.tabItems
    : Array.isArray(node.props.tabs)
      ? node.props.tabs
      : []

  const tabs = rawTabs
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => ({
      id: typeof t.value === 'string' ? t.value : `tab-${idx}`,
      label: resolveString(t.title ?? t.label ?? `Tab ${idx + 1}`, dataModel, basePath),
      childId: typeof t.child === 'string' ? t.child : '',
    }))

  const [activeIndex, setActiveIndex] = useState(0)
  const groupId = useId()
  const safeIndex = tabs.length > 0 ? Math.min(activeIndex, tabs.length - 1) : 0

  if (tabs.length === 0) return null

  const onKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      setActiveIndex((idx + 1) % tabs.length)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setActiveIndex((idx - 1 + tabs.length) % tabs.length)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActiveIndex(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActiveIndex(tabs.length - 1)
    }
  }

  return (
    <div
      data-slot="a2ui-tabs"
      data-a2ui-id={node.id}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3, 0.75rem)', minWidth: 0 }}
    >
      <div
        role="tablist"
        aria-label={resolveString(node.props.label ?? 'Tabs', dataModel, basePath)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--space-1, 0.25rem)',
          padding: '2px',
          borderRadius: 'var(--radius-md, 0.5rem)',
          backgroundColor: 'var(--muted)',
          border: '1px solid var(--border)',
          alignSelf: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        {tabs.map((tab, idx) => {
          const selected = idx === safeIndex
          return (
            <button
              key={tab.id}
              id={`${groupId}-tab-${idx}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${groupId}-panel-${idx}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveIndex(idx)}
              onKeyDown={(e) => onKeyDown(e, idx)}
              style={{
                appearance: 'none',
                border: selected ? '1px solid var(--border-control)' : '1px solid transparent',
                backgroundColor: selected ? 'var(--card)' : 'transparent',
                color: selected ? 'var(--foreground)' : 'var(--muted-foreground)',
                borderRadius: 'var(--radius-sm, 0.375rem)',
                padding: '0.35rem 0.75rem',
                fontSize: 'var(--text-xs, 0.75rem)',
                fontWeight: selected ? 600 : 500,
                fontFamily: FONT_SANS,
                cursor: 'pointer',
                lineHeight: 1.25,
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {tabs.map((tab, idx) => {
        const selected = idx === safeIndex
        if (!selected) return null
        return (
          <div
            key={tab.id}
            id={`${groupId}-panel-${idx}`}
            role="tabpanel"
            aria-labelledby={`${groupId}-tab-${idx}`}
            style={{ minWidth: 0 }}
          >
            {tab.childId ? renderChild(tab.childId, basePath) : null}
          </div>
        )
      })}
    </div>
  )
}

function A2UIModal({ node, dataModel, basePath, renderChild }: A2UIComponentRenderProps) {
  const [open, setOpen] = useState(false)
  const triggerId =
    typeof node.props.entryPointChild === 'string'
      ? node.props.entryPointChild
      : typeof node.props.trigger === 'string'
        ? node.props.trigger
        : undefined
  const contentId =
    typeof node.props.contentChild === 'string'
      ? node.props.contentChild
      : typeof node.props.content === 'string'
        ? node.props.content
        : undefined
  const title = node.props.title !== undefined ? resolveString(node.props.title, dataModel, basePath) : ''
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div data-slot="a2ui-modal" data-a2ui-id={node.id} style={{ display: 'inline-block' }}>
      <div
        onClick={() => setOpen(true)}
        style={{ display: 'inline-flex', cursor: 'pointer' }}
      >
        {triggerId ? (
          renderChild(triggerId, basePath)
        ) : (
          <button
            type="button"
            style={{
              appearance: 'none',
              backgroundColor: 'transparent',
              color: 'var(--foreground)',
              border: '1px solid var(--border-control)',
              borderRadius: 'var(--radius-sm, 0.375rem)',
              padding: '0.4rem 0.75rem',
              fontSize: 'var(--text-sm, 0.8125rem)',
              cursor: 'pointer',
            }}
          >
            {title || 'Open'}
          </button>
        )}
      </div>

      {open ? (
        <div
          data-slot="a2ui-modal-overlay"
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            backgroundColor: 'var(--surface-scrim, rgb(0 0 0 / 0.7))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-4, 1rem)',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '32rem',
              maxHeight: '85vh',
              overflowY: 'auto',
              backgroundColor: 'var(--card)',
              color: 'var(--card-foreground, var(--foreground))',
              border: '1px solid var(--border-strong, var(--border))',
              borderRadius: 'var(--radius-lg, 0.75rem)',
              padding: 'var(--space-4, 1rem)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3, 0.75rem)',
              fontFamily: FONT_SANS,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2, 0.5rem)' }}>
              {title ? (
                <div id={titleId} style={{ fontSize: 'var(--text-base, 0.875rem)', fontWeight: 600 }}>
                  {title}
                </div>
              ) : (
                <span />
              )}
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                style={{
                  appearance: 'none',
                  border: '1px solid transparent',
                  backgroundColor: 'transparent',
                  color: 'var(--muted-foreground)',
                  borderRadius: 'var(--radius-sm, 0.375rem)',
                  padding: '0.25rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {ICON_PATHS.x}
                </svg>
              </button>
            </div>
            {contentId ? renderChild(contentId, basePath) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function A2UIDivider({ node }: A2UIComponentRenderProps) {
  const vertical = node.props.axis === 'vertical' || node.props.orientation === 'vertical'
  return (
    <hr
      data-slot="a2ui-divider"
      data-a2ui-id={node.id}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      className="border-border"
      style={
        vertical
          ? {
              border: 'none',
              borderInlineStart: '1px solid var(--border)',
              alignSelf: 'stretch',
              margin: 0,
              minHeight: '1rem',
            }
          : {
              border: 'none',
              borderTop: '1px solid var(--border)',
              width: '100%',
              margin: 0,
            }
      }
    />
  )
}

// ── Content & Display Components ─────────────────────────────────────────────

const TEXT_STYLES: Record<string, CSSProperties> = {
  h1: { fontSize: 'var(--text-2xl, 1.375rem)', fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.015em', margin: 0 },
  h2: { fontSize: 'var(--text-xl, 1.125rem)', fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.01em', margin: 0 },
  h3: { fontSize: 'var(--text-lg, 0.9375rem)', fontWeight: 600, lineHeight: 1.35, margin: 0 },
  h4: { fontSize: 'var(--text-base, 0.875rem)', fontWeight: 600, lineHeight: 1.35, margin: 0 },
  h5: { fontSize: 'var(--text-sm, 0.8125rem)', fontWeight: 600, lineHeight: 1.35, margin: 0 },
  body: { fontSize: 'var(--text-base, 0.875rem)', fontWeight: 400, lineHeight: 1.5, margin: 0 },
  caption: { fontSize: 'var(--text-xs, 0.75rem)', fontWeight: 400, lineHeight: 1.4, color: 'var(--muted-foreground)', margin: 0 },
  label: { fontSize: 'var(--text-xs, 0.75rem)', fontWeight: 500, lineHeight: 1.3, color: 'var(--muted-foreground)', margin: 0 },
  code: {
    fontFamily: FONT_MONO,
    fontSize: 'var(--text-xs, 0.75rem)',
    backgroundColor: 'var(--muted)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm, 0.375rem)',
    padding: '0.15rem 0.4rem',
    display: 'inline-block',
  },
}

function A2UIText({ node, dataModel, basePath }: A2UIComponentRenderProps) {
  const raw = resolveString(node.props.text ?? node.props.value ?? '', dataModel, basePath)
  const hint = String(node.props.usageHint ?? node.props.variant ?? 'body')
  const baseStyle: CSSProperties = {
    fontFamily: FONT_SANS,
    color: 'var(--foreground)',
    ...TEXT_STYLES[hint] ?? TEXT_STYLES.body,
  }
  const content = hint === 'code' ? raw : renderSafeInlineText(raw)

  switch (hint) {
    case 'h1':
      return <h1 data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</h1>
    case 'h2':
      return <h2 data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</h2>
    case 'h3':
      return <h3 data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</h3>
    case 'h4':
      return <h4 data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</h4>
    case 'h5':
      return <h5 data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</h5>
    case 'code':
      return <code data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</code>
    default:
      return <p data-slot="a2ui-text" data-variant={hint} style={baseStyle}>{content}</p>
  }
}

const IMAGE_HINT_STYLES: Record<string, CSSProperties> = {
  icon: { width: 24, height: 24, borderRadius: 'var(--radius-sm, 0.375rem)' },
  avatar: { width: 40, height: 40, borderRadius: 'var(--radius-full, 9999px)' },
  smallFeature: { width: 96, height: 96, borderRadius: 'var(--radius-md, 0.5rem)' },
  mediumFeature: { width: '100%', maxWidth: 280, height: 160, borderRadius: 'var(--radius-md, 0.5rem)' },
  largeFeature: { width: '100%', height: 240, borderRadius: 'var(--radius-lg, 0.75rem)' },
  header: { width: '100%', height: 180, borderRadius: 'var(--radius-lg, 0.75rem)' },
}

function A2UIImage({ node, dataModel, basePath }: A2UIComponentRenderProps) {
  const src = resolveString(node.props.url ?? node.props.src ?? '', dataModel, basePath)
  if (!isSafeImageUrl(src)) return null

  const alt = resolveString(node.props.alt ?? node.props.description ?? '', dataModel, basePath)
  const hint = String(node.props.usageHint ?? node.props.variant ?? 'mediumFeature')
  const fit = (typeof node.props.fit === 'string' ? node.props.fit : 'cover') as CSSProperties['objectFit']

  return (
    <img
      data-slot="a2ui-image"
      data-a2ui-id={node.id}
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      style={{
        display: 'block',
        objectFit: fit,
        border: '1px solid var(--border)',
        backgroundColor: 'var(--muted)',
        ...(IMAGE_HINT_STYLES[hint] ?? IMAGE_HINT_STYLES.mediumFeature),
      }}
    />
  )
}

function A2UIIcon({ node, dataModel, basePath }: A2UIComponentRenderProps) {
  const name = resolveString(node.props.name ?? node.props.icon ?? 'sparkles', dataModel, basePath)
  const size = resolveNumber(node.props.size, dataModel, basePath) ?? 16
  const key = resolveIconKey(name)

  return (
    <svg
      data-slot="a2ui-icon"
      data-icon={key}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, color: 'var(--foreground)' }}
    >
      {ICON_PATHS[key]}
    </svg>
  )
}

const BADGE_STYLES: Record<string, CSSProperties> = {
  default: {
    backgroundColor: 'var(--secondary)',
    color: 'var(--secondary-foreground, var(--foreground))',
    border: '1px solid var(--border)',
  },
  secondary: {
    backgroundColor: 'var(--muted)',
    color: 'var(--muted-foreground)',
    border: '1px solid var(--border)',
  },
  outline: {
    backgroundColor: 'transparent',
    color: 'var(--foreground)',
    border: '1px solid var(--border-control)',
  },
  success: {
    backgroundColor: 'var(--state-success-bg)',
    color: 'var(--state-success)',
    border: '1px solid var(--state-success)',
  },
  warning: {
    backgroundColor: 'var(--state-warning-bg)',
    color: 'var(--state-warning)',
    border: '1px solid var(--state-warning)',
  },
  destructive: {
    backgroundColor: 'var(--state-error-bg)',
    color: 'var(--state-error)',
    border: '1px solid var(--state-error)',
  },
}

function A2UIBadge({ node, dataModel, basePath }: A2UIComponentRenderProps) {
  const label = resolveString(node.props.text ?? node.props.label ?? node.props.value ?? '', dataModel, basePath)
  const variant = String(node.props.variant ?? node.props.tone ?? 'default')

  return (
    <span
      data-slot="a2ui-badge"
      data-variant={variant}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: 'var(--radius-full, 9999px)',
        padding: '0.125rem 0.55rem',
        fontSize: 'var(--text-xs, 0.75rem)',
        fontWeight: 500,
        lineHeight: 1.4,
        fontFamily: FONT_SANS,
        ...(BADGE_STYLES[variant] ?? BADGE_STYLES.default),
      }}
    >
      {label}
    </span>
  )
}

function A2UIProgress({ node, dataModel, basePath }: A2UIComponentRenderProps) {
  const rawVal = resolveNumber(node.props.value, dataModel, basePath) ?? 0
  const max = resolveNumber(node.props.max, dataModel, basePath)
  const pct =
    max !== undefined && max > 0
      ? Math.max(0, Math.min(100, (rawVal / max) * 100))
      : rawVal > 0 && rawVal <= 1
        ? rawVal * 100
        : Math.max(0, Math.min(100, rawVal))
  const label = node.props.label !== undefined ? resolveString(node.props.label, dataModel, basePath) : ''

  return (
    <div
      data-slot="a2ui-progress"
      data-a2ui-id={node.id}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)', width: '100%' }}
    >
      {label ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 'var(--text-xs, 0.75rem)',
            color: 'var(--muted-foreground)',
          }}
        >
          <span>{label}</span>
          <span style={{ fontFamily: FONT_MONO }}>{Math.round(pct)}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        style={{
          width: '100%',
          height: 6,
          borderRadius: 'var(--radius-full, 9999px)',
          backgroundColor: 'var(--muted)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 'var(--radius-full, 9999px)',
            backgroundColor: 'var(--foreground)',
            transition: 'width 200ms ease',
          }}
        />
      </div>
    </div>
  )
}

// ── Interactive Input & Action Components ────────────────────────────────────

function FieldWrapper({
  id,
  label,
  helperText,
  errors,
  children,
}: {
  id: string
  label?: string
  helperText?: string
  errors?: string[]
  children: ReactNode
}) {
  const hasError = Boolean(errors && errors.length > 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)', width: '100%', minWidth: 0 }}>
      {label ? (
        <label
          htmlFor={id}
          style={{
            fontSize: 'var(--text-xs, 0.75rem)',
            fontWeight: 500,
            color: 'var(--foreground)',
            fontFamily: FONT_SANS,
          }}
        >
          {label}
        </label>
      ) : null}
      {children}
      {hasError ? (
        <span
          role="alert"
          data-slot="a2ui-field-error"
          style={{
            fontSize: 'var(--text-xs, 0.75rem)',
            color: 'var(--state-error)',
            fontFamily: FONT_SANS,
          }}
        >
          {errors![0]}
        </span>
      ) : helperText ? (
        <span
          style={{
            fontSize: 'var(--text-xs, 0.75rem)',
            color: 'var(--muted-foreground)',
            fontFamily: FONT_SANS,
          }}
        >
          {helperText}
        </span>
      ) : null}
    </div>
  )
}

const BUTTON_VARIANTS: Record<string, CSSProperties> = {
  primary: {
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
    border: '1px solid var(--primary)',
  },
  secondary: {
    backgroundColor: 'var(--secondary)',
    color: 'var(--secondary-foreground, var(--foreground))',
    border: '1px solid var(--border)',
  },
  outline: {
    backgroundColor: 'transparent',
    color: 'var(--foreground)',
    border: '1px solid var(--border-control)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--foreground)',
    border: '1px solid transparent',
  },
  borderless: {
    backgroundColor: 'transparent',
    color: 'var(--foreground)',
    border: '1px solid transparent',
  },
  destructive: {
    backgroundColor: 'var(--state-error-bg)',
    color: 'var(--state-error)',
    border: '1px solid var(--state-error)',
  },
}

function A2UIButton({
  node,
  dataModel,
  basePath,
  readOnly,
  renderChild,
  dispatchAction,
}: A2UIComponentRenderProps) {
  // Outline restraint: solid primary ONLY when explicitly primary: true or variant === "primary"
  const isPrimary = node.props.primary === true || node.props.variant === 'primary'
  const variant = isPrimary ? 'primary' : String(node.props.variant ?? 'outline')
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)
  const childId = typeof node.props.child === 'string' ? node.props.child : undefined
  const label = node.props.label !== undefined
    ? resolveString(node.props.label, dataModel, basePath)
    : node.props.text !== undefined
      ? resolveString(node.props.text, dataModel, basePath)
      : ''

  const action =
    node.props.action && typeof node.props.action === 'object'
      ? (node.props.action as A2UIAction)
      : undefined

  return (
    <button
      type="button"
      data-slot="a2ui-button"
      data-variant={variant}
      data-a2ui-id={node.id}
      disabled={disabled}
      onClick={() => {
        if (disabled || !action) return
        dispatchAction(action, node.id, basePath)
      }}
      style={{
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-1, 0.25rem)',
        minHeight: 'var(--control-height, 36px)',
        padding: '0 0.875rem',
        borderRadius: 'var(--radius-sm, 0.375rem)',
        fontSize: 'var(--text-sm, 0.8125rem)',
        fontWeight: 500,
        fontFamily: FONT_SANS,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        lineHeight: 1.25,
        transition: 'opacity 120ms ease, background-color 120ms ease, border-color 120ms ease',
        ...(BUTTON_VARIANTS[variant] ?? BUTTON_VARIANTS.outline),
      }}
    >
      {childId ? renderChild(childId, basePath) : label}
    </button>
  )
}

function A2UITextField({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const inputId = useId()
  const binding = node.props.text ?? node.props.value
  const path = extractBindingPath(binding, basePath)
  const resolved = resolveString(binding, dataModel, basePath)
  const [local, setLocal] = useState(resolved)
  const value = path ? resolved : local

  const label = node.props.label !== undefined ? resolveString(node.props.label, dataModel, basePath) : undefined
  const placeholder = node.props.placeholder !== undefined ? resolveString(node.props.placeholder, dataModel, basePath) : undefined
  const helperText = node.props.helperText !== undefined ? resolveString(node.props.helperText, dataModel, basePath) : undefined
  const fieldType = String(node.props.textFieldType ?? node.props.variant ?? node.props.type ?? 'text')
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)
  const hasError = Boolean(errors && errors.length > 0)

  const handleChange = (next: string) => {
    if (path) {
      setData(path, fieldType === 'number' && next !== '' && !Number.isNaN(Number(next)) ? Number(next) : next)
    } else {
      setLocal(next)
    }
  }

  const sharedInputStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    border: `1px solid ${hasError ? 'var(--state-error)' : 'var(--border-control)'}`,
    borderRadius: 'var(--radius-sm, 0.375rem)',
    padding: '0.5rem 0.75rem',
    fontSize: 'var(--text-sm, 0.8125rem)',
    fontFamily: FONT_SANS,
    outline: 'none',
    opacity: disabled ? 0.6 : 1,
  }

  const isMultiline = fieldType === 'longText' || fieldType === 'multiline'
  const htmlType =
    fieldType === 'obscured' || fieldType === 'password'
      ? 'password'
      : fieldType === 'email'
        ? 'email'
        : fieldType === 'number'
          ? 'number'
          : fieldType === 'date'
            ? 'date'
            : 'text'

  return (
    <FieldWrapper id={inputId} label={label} helperText={helperText} errors={errors}>
      {isMultiline ? (
        <textarea
          id={inputId}
          data-slot="a2ui-textfield"
          data-a2ui-id={node.id}
          rows={typeof node.props.rows === 'number' ? node.props.rows : 3}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          onChange={(e) => handleChange(e.target.value)}
          style={{ ...sharedInputStyle, resize: 'vertical', minHeight: 72 }}
        />
      ) : (
        <input
          id={inputId}
          data-slot="a2ui-textfield"
          data-a2ui-id={node.id}
          type={htmlType}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          onChange={(e) => handleChange(e.target.value)}
          style={{ ...sharedInputStyle, minHeight: 'var(--control-height, 36px)' }}
        />
      )}
    </FieldWrapper>
  )
}

function A2UIDateTimeInput({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const inputId = useId()
  const binding = node.props.value
  const path = extractBindingPath(binding, basePath)
  const resolved = resolveString(binding, dataModel, basePath)
  const [local, setLocal] = useState(resolved)
  const value = path ? resolved : local

  const enableDate = resolveBoolean(node.props.enableDate, dataModel, basePath, true)
  const enableTime = resolveBoolean(node.props.enableTime, dataModel, basePath, false)
  const label = node.props.label !== undefined ? resolveString(node.props.label, dataModel, basePath) : undefined
  const min = node.props.min !== undefined ? resolveString(node.props.min, dataModel, basePath) : undefined
  const max = node.props.max !== undefined ? resolveString(node.props.max, dataModel, basePath) : undefined
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)
  const hasError = Boolean(errors && errors.length > 0)

  const inputType = enableDate && enableTime ? 'datetime-local' : enableTime ? 'time' : 'date'

  const handleChange = (next: string) => {
    if (path) setData(path, next)
    else setLocal(next)
  }

  return (
    <FieldWrapper id={inputId} label={label} errors={errors}>
      <input
        id={inputId}
        data-slot="a2ui-datetime"
        data-a2ui-id={node.id}
        type={inputType}
        value={value}
        min={min || undefined}
        max={max || undefined}
        disabled={disabled}
        aria-invalid={hasError || undefined}
        onChange={(e) => handleChange(e.target.value)}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          minHeight: 'var(--control-height, 36px)',
          backgroundColor: 'var(--background)',
          color: 'var(--foreground)',
          border: `1px solid ${hasError ? 'var(--state-error)' : 'var(--border-control)'}`,
          borderRadius: 'var(--radius-sm, 0.375rem)',
          padding: '0.45rem 0.75rem',
          fontSize: 'var(--text-sm, 0.8125rem)',
          fontFamily: FONT_SANS,
          opacity: disabled ? 0.6 : 1,
        }}
      />
    </FieldWrapper>
  )
}

function A2UICheckBox({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const inputId = useId()
  const binding = node.props.value ?? node.props.checked
  const path = extractBindingPath(binding, basePath)
  const resolved = resolveBoolean(binding, dataModel, basePath, false)
  const [local, setLocal] = useState(resolved)
  const checked = path ? resolved : local

  const label = resolveString(node.props.label ?? '', dataModel, basePath)
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)

  const handleChange = (next: boolean) => {
    if (path) setData(path, next)
    else setLocal(next)
  }

  return (
    <div data-slot="a2ui-checkbox" data-a2ui-id={node.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)' }}>
      <label
        htmlFor={inputId}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--space-2, 0.5rem)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          fontSize: 'var(--text-sm, 0.8125rem)',
          color: 'var(--foreground)',
          fontFamily: FONT_SANS,
        }}
      >
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => handleChange(e.target.checked)}
          style={{
            width: 16,
            height: 16,
            accentColor: 'var(--primary)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            margin: 0,
          }}
        />
        <span>{label}</span>
      </label>
      {errors && errors.length > 0 ? (
        <span role="alert" style={{ fontSize: 'var(--text-xs, 0.75rem)', color: 'var(--state-error)' }}>
          {errors[0]}
        </span>
      ) : null}
    </div>
  )
}

function A2UISwitch({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const switchId = useId()
  const binding = node.props.value ?? node.props.checked
  const path = extractBindingPath(binding, basePath)
  const resolved = resolveBoolean(binding, dataModel, basePath, false)
  const [local, setLocal] = useState(resolved)
  const checked = path ? resolved : local

  const label = resolveString(node.props.label ?? '', dataModel, basePath)
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)

  const toggle = () => {
    if (disabled) return
    const next = !checked
    if (path) setData(path, next)
    else setLocal(next)
  }

  return (
    <div data-slot="a2ui-switch" data-a2ui-id={node.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2, 0.5rem)' }}>
        <button
          id={switchId}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={toggle}
          style={{
            appearance: 'none',
            position: 'relative',
            width: 36,
            height: 20,
            borderRadius: 'var(--radius-full, 9999px)',
            border: `1px solid ${checked ? 'var(--primary)' : 'var(--border-control)'}`,
            backgroundColor: checked ? 'var(--primary)' : 'var(--muted)',
            padding: 2,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: checked ? 'flex-end' : 'flex-start',
            flexShrink: 0,
            transition: 'background-color 120ms ease, border-color 120ms ease',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 14,
              height: 14,
              borderRadius: 'var(--radius-full, 9999px)',
              backgroundColor: checked ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
              display: 'block',
            }}
          />
        </button>
        {label ? (
          <label
            htmlFor={switchId}
            onClick={toggle}
            style={{
              fontSize: 'var(--text-sm, 0.8125rem)',
              color: 'var(--foreground)',
              fontFamily: FONT_SANS,
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            {label}
          </label>
        ) : null}
      </div>
      {errors && errors.length > 0 ? (
        <span role="alert" style={{ fontSize: 'var(--text-xs, 0.75rem)', color: 'var(--state-error)' }}>
          {errors[0]}
        </span>
      ) : null}
    </div>
  )
}

function A2UIChoicePicker({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const groupId = useId()
  const binding = node.props.selections ?? node.props.value
  const path = extractBindingPath(binding, basePath)
  const resolvedRaw = resolveValue(binding, dataModel, basePath)

  const maxAllowed = resolveNumber(node.props.maxAllowedSelections, dataModel, basePath)
  const isMultiple =
    node.props.selectionMode === 'multiple' ||
    node.props.variant === 'multipleSelection' ||
    node.props.variant === 'chips' ||
    (maxAllowed !== undefined && maxAllowed > 1) ||
    (node.type === 'MultipleChoice' && maxAllowed !== 1 && node.props.selectionMode !== 'single')

  const toArray = (v: unknown): string[] => {
    if (Array.isArray(v)) return v.map(String)
    if (typeof v === 'string' && v !== '') return [v]
    return []
  }

  const [localSelected, setLocalSelected] = useState<string[]>(() => toArray(resolvedRaw))
  const selected = path ? toArray(resolvedRaw) : localSelected

  const rawOptions = Array.isArray(node.props.options) ? node.props.options : []
  const options = rawOptions
    .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === 'object'))
    .map((o) => ({
      value: String(resolveValue(o.value, dataModel, basePath) ?? ''),
      label: resolveString(o.label ?? o.value ?? '', dataModel, basePath),
    }))

  const label = node.props.label !== undefined ? resolveString(node.props.label, dataModel, basePath) : undefined
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)

  const commit = (nextList: string[]) => {
    const out = isMultiple ? nextList : (nextList[0] ?? '')
    if (path) setData(path, out)
    else setLocalSelected(nextList)
  }

  const toggleOption = (val: string) => {
    if (disabled) return
    if (!isMultiple) {
      commit([val])
      return
    }
    if (selected.includes(val)) {
      commit(selected.filter((x) => x !== val))
    } else {
      if (maxAllowed !== undefined && selected.length >= maxAllowed) return
      commit([...selected, val])
    }
  }

  // Dropdown select variant when single + variant === 'select'
  if (!isMultiple && node.props.variant === 'select') {
    return (
      <FieldWrapper id={groupId} label={label} errors={errors}>
        <select
          id={groupId}
          data-slot="a2ui-choice-picker"
          data-a2ui-id={node.id}
          value={selected[0] ?? ''}
          disabled={disabled}
          onChange={(e) => commit(e.target.value ? [e.target.value] : [])}
          style={{
            width: '100%',
            minHeight: 'var(--control-height, 36px)',
            backgroundColor: 'var(--background)',
            color: 'var(--foreground)',
            border: '1px solid var(--border-control)',
            borderRadius: 'var(--radius-sm, 0.375rem)',
            padding: '0.45rem 0.75rem',
            fontSize: 'var(--text-sm, 0.8125rem)',
            fontFamily: FONT_SANS,
          }}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FieldWrapper>
    )
  }

  return (
    <fieldset
      data-slot="a2ui-choice-picker"
      data-a2ui-id={node.id}
      style={{ border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-2, 0.5rem)' }}
    >
      {label ? (
        <legend
          style={{
            fontSize: 'var(--text-xs, 0.75rem)',
            fontWeight: 500,
            color: 'var(--foreground)',
            fontFamily: FONT_SANS,
            marginBottom: 'var(--space-1, 0.25rem)',
            padding: 0,
          }}
        >
          {label}
        </legend>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2, 0.5rem)' }}>
        {options.map((opt) => {
          const isSelected = selected.includes(opt.value)
          const atLimit = isMultiple && !isSelected && maxAllowed !== undefined && selected.length >= maxAllowed
          const optDisabled = disabled || atLimit
          return (
            <button
              key={opt.value}
              type="button"
              role={isMultiple ? 'checkbox' : 'radio'}
              aria-checked={isSelected}
              disabled={optDisabled}
              onClick={() => toggleOption(opt.value)}
              style={{
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-1, 0.25rem)',
                padding: '0.35rem 0.75rem',
                minHeight: 'var(--control-height-sm, 32px)',
                borderRadius: 'var(--radius-full, 9999px)',
                border: `1px solid ${isSelected ? 'var(--border-selected, var(--foreground))' : 'var(--border-control)'}`,
                backgroundColor: isSelected ? 'var(--secondary)' : 'transparent',
                color: 'var(--foreground)',
                fontSize: 'var(--text-xs, 0.75rem)',
                fontWeight: isSelected ? 600 : 400,
                fontFamily: FONT_SANS,
                cursor: optDisabled ? 'not-allowed' : 'pointer',
                opacity: optDisabled ? 0.5 : 1,
              }}
            >
              {isSelected ? (
                <svg
                  width={12}
                  height={12}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {ICON_PATHS.check}
                </svg>
              ) : null}
              <span>{opt.label}</span>
            </button>
          )
        })}
      </div>
      {errors && errors.length > 0 ? (
        <span role="alert" style={{ fontSize: 'var(--text-xs, 0.75rem)', color: 'var(--state-error)' }}>
          {errors[0]}
        </span>
      ) : null}
    </fieldset>
  )
}

function A2UISlider({
  node,
  dataModel,
  basePath,
  readOnly,
  errors,
  setData,
}: A2UIComponentRenderProps) {
  const inputId = useId()
  const min = resolveNumber(node.props.min ?? node.props.minValue, dataModel, basePath) ?? 0
  const max = resolveNumber(node.props.max ?? node.props.maxValue, dataModel, basePath) ?? 100
  const step = resolveNumber(node.props.step, dataModel, basePath) ?? 1

  const binding = node.props.value
  const path = extractBindingPath(binding, basePath)
  const resolved = resolveNumber(binding, dataModel, basePath)
  const [local, setLocal] = useState<number>(resolved ?? min)
  const value = path ? (resolved ?? min) : local

  const label = node.props.label !== undefined ? resolveString(node.props.label, dataModel, basePath) : undefined
  const unit = node.props.unit !== undefined ? resolveString(node.props.unit, dataModel, basePath) : ''
  const disabled = Boolean(readOnly) || resolveBoolean(node.props.disabled, dataModel, basePath, false)

  const handleChange = (next: number) => {
    if (path) setData(path, next)
    else setLocal(next)
  }

  return (
    <div data-slot="a2ui-slider" data-a2ui-id={node.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1, 0.25rem)', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2, 0.5rem)' }}>
        {label ? (
          <label
            htmlFor={inputId}
            style={{ fontSize: 'var(--text-xs, 0.75rem)', fontWeight: 500, color: 'var(--foreground)', fontFamily: FONT_SANS }}
          >
            {label}
          </label>
        ) : (
          <span />
        )}
        <span
          data-slot="a2ui-slider-value"
          style={{ fontSize: 'var(--text-xs, 0.75rem)', fontFamily: FONT_MONO, color: 'var(--muted-foreground)' }}
        >
          {value}{unit}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => handleChange(Number(e.target.value))}
        style={{
          width: '100%',
          accentColor: 'var(--primary)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          margin: 0,
        }}
      />
      {errors && errors.length > 0 ? (
        <span role="alert" style={{ fontSize: 'var(--text-xs, 0.75rem)', color: 'var(--state-error)' }}>
          {errors[0]}
        </span>
      ) : null}
    </div>
  )
}

// ── Default Hanzo A2UI 1.0 Catalog Registry ──────────────────────────────────

export const defaultA2UICatalog: A2UICatalog = {
  // Layout & Surfaces
  Card: A2UICard,
  Column: A2UIColumn,
  Row: A2UIRow,
  List: A2UIList,
  Tabs: A2UITabs,
  Modal: A2UIModal,
  Divider: A2UIDivider,

  // Content & Display
  Text: A2UIText,
  Image: A2UIImage,
  Icon: A2UIIcon,
  Badge: A2UIBadge,
  Tag: A2UIBadge,
  Progress: A2UIProgress,

  // Interactive Inputs & Actions
  Button: A2UIButton,
  TextField: A2UITextField,
  DateTimeInput: A2UIDateTimeInput,
  CheckBox: A2UICheckBox,
  Checkbox: A2UICheckBox,
  Switch: A2UISwitch,
  ChoicePicker: A2UIChoicePicker,
  MultipleChoice: A2UIChoicePicker,
  Slider: A2UISlider,
}
