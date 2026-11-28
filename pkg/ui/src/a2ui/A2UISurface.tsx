'use client'

/**
 * @hanzo/ui/a2ui/A2UISurface — Reactive Google A2UI 1.0 surface renderer.
 *
 * Accepts raw JSON/JSONL/markdown payloads, `A2UIMessage[]`, or pre-parsed
 * `A2UISurfaceState` objects. Maintains per-surface local `dataModel` state
 * (preserving user edits across progressive streaming updates), validates
 * `checks` before dispatching zero-trust `onAction` events, and supports
 * custom domain catalog extensions.
 */

import * as React from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { defaultA2UICatalog, type A2UICatalog } from './catalog'
import {
  HANZO_A2UI_CATALOG_ID,
  parseA2UI,
  resolveA2UIAction,
  setPointer,
  validateSurface,
  type A2UIAction,
  type A2UIActionEvent,
  type A2UIMessage,
  type A2UISurfaceState,
} from './protocol'

const MAX_TREE_DEPTH = 48

// ── Props ────────────────────────────────────────────────────────────────────

export interface A2UISurfaceProps {
  /** Raw JSON/JSONL/markdown string, A2UI message(s), or pre-parsed surface state(s). */
  payload: string | A2UIMessage | A2UIMessage[] | A2UISurfaceState | A2UISurfaceState[]
  /** Zero-trust action callback invoked with ONLY explicitly declared context values. */
  onAction?: (event: A2UIActionEvent) => void
  /** Optional custom or override components merged on top of `defaultA2UICatalog`. */
  catalog?: Partial<A2UICatalog>
  /** Disable all interactive inputs and action triggers. */
  readOnly?: boolean
  /** Optional CSS class on the outer container. */
  className?: string
  /** Optional inline styles on the outer container. */
  style?: React.CSSProperties
  /** Optional callback fired whenever a surface's local `dataModel` changes. */
  onDataModelChange?: (surfaceId: string, dataModel: Record<string, unknown>) => void
  /** Show a subtle badge for unknown component types instead of silently omitting them. */
  showUnknownFallback?: boolean
}

// ── Single Surface Renderer ──────────────────────────────────────────────────

interface SingleSurfaceProps {
  surface: A2UISurfaceState
  catalog: A2UICatalog
  onAction?: (event: A2UIActionEvent) => void
  onDataModelChange?: (surfaceId: string, dataModel: Record<string, unknown>) => void
  readOnly?: boolean
  showUnknownFallback?: boolean
}

function SingleA2UISurface({
  surface,
  catalog,
  onAction,
  onDataModelChange,
  readOnly,
  showUnknownFallback,
}: SingleSurfaceProps) {
  const [dataModel, setDataModel] = useState<Record<string, unknown>>(() => surface.dataModel)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [lastAction, setLastAction] = useState<A2UIActionEvent | null>(null)

  // Preserve user-edited paths while still applying incoming server dataModel updates during streaming.
  const prevServerModelRef = useRef<string>(JSON.stringify(surface.dataModel))
  const dirtyPathsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const serialized = JSON.stringify(surface.dataModel)
    if (serialized === prevServerModelRef.current) return
    prevServerModelRef.current = serialized

    setDataModel((prev) => {
      if (dirtyPathsRef.current.size === 0) return surface.dataModel
      // Merge incoming server model under any user-edited keys unless server explicitly changed them
      return { ...surface.dataModel, ...prev }
    })
  }, [surface.dataModel])

  const setData = useCallback(
    (path: string, value: unknown) => {
      dirtyPathsRef.current.add(path)
      setDataModel((prev) => {
        const next = setPointer(prev, path, value)
        onDataModelChange?.(surface.surfaceId, next)
        return next
      })
      setFieldErrors((prev) => (Object.keys(prev).length > 0 ? {} : prev))
    },
    [onDataModelChange, surface.surfaceId],
  )

  const dispatchAction = useCallback(
    (action: A2UIAction, sourceComponentId: string, basePath?: string) => {
      if (!action.skipValidation) {
        const validation = validateSurface(surface, dataModel)
        if (!validation.valid) {
          setFieldErrors(validation.fieldErrors)
          return
        }
      }
      setFieldErrors({})
      const event = resolveA2UIAction(action, surface.surfaceId, dataModel, {
        sendDataModel: surface.sendDataModel,
        basePath,
        sourceComponentId,
      })
      setLastAction(event)
      onAction?.(event)
    },
    [dataModel, onAction, surface],
  )

  const renderNode = useCallback(
    (componentId: string, scopedBasePath?: string, visited?: Set<string>, depth = 0): React.ReactNode => {
      if (depth > MAX_TREE_DEPTH) return null
      const node = surface.components[componentId]
      if (!node) return null

      const cycleKey = `${componentId}@${scopedBasePath ?? ''}`
      const seen = visited ? new Set(visited) : new Set<string>()
      if (seen.has(cycleKey)) return null
      seen.add(cycleKey)

      const Component = catalog[node.type]
      if (!Component) {
        if (!showUnknownFallback) return null
        return (
          <span
            data-slot="a2ui-unknown"
            data-a2ui-type={node.type}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              fontSize: 'var(--text-xs, 0.75rem)',
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              color: 'var(--muted-foreground)',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--radius-sm, 0.375rem)',
              padding: '0.15rem 0.5rem',
            }}
          >
            Unsupported component: {node.type}
          </span>
        )
      }

      return (
        <Component
          node={node}
          surfaceId={surface.surfaceId}
          dataModel={dataModel}
          basePath={scopedBasePath}
          readOnly={readOnly}
          errors={fieldErrors[node.id]}
          renderChild={(childId, nextBasePath) =>
            renderNode(childId, nextBasePath ?? scopedBasePath, seen, depth + 1)
          }
          setData={setData}
          dispatchAction={dispatchAction}
        />
      )
    },
    [catalog, dataModel, dispatchAction, fieldErrors, readOnly, setData, showUnknownFallback, surface.components, surface.surfaceId],
  )

  if (!surface.rootId || !surface.components[surface.rootId]) return null

  return (
    <div
      data-slot="a2ui-surface"
      data-surface-id={surface.surfaceId}
      data-catalog-id={surface.catalogId}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2, 0.5rem)',
        width: '100%',
        minWidth: 0,
      }}
    >
      {renderNode(surface.rootId)}
      {lastAction ? (
        <A2UIActionSummary event={lastAction} />
      ) : null}
    </div>
  )
}

// ── Main Multi-Surface Component ─────────────────────────────────────────────

export function A2UISurface({
  payload,
  onAction,
  catalog,
  readOnly,
  className,
  style,
  onDataModelChange,
  showUnknownFallback = false,
}: A2UISurfaceProps) {
  const surfaces = useMemo(() => parseA2UI(payload), [payload])

  const mergedCatalog = useMemo<A2UICatalog>(() => {
    if (!catalog) return defaultA2UICatalog
    const merged: A2UICatalog = { ...defaultA2UICatalog }
    for (const [key, comp] of Object.entries(catalog)) {
      if (comp) merged[key] = comp
    }
    return merged
  }, [catalog])

  if (surfaces.length === 0) return null

  return (
    <div
      data-slot="a2ui-root"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3, 0.75rem)',
        width: '100%',
        minWidth: 0,
        ...style,
      }}
    >
      {surfaces.map((surface) => (
        <SingleA2UISurface
          key={surface.surfaceId}
          surface={surface}
          catalog={mergedCatalog}
          onAction={onAction}
          onDataModelChange={onDataModelChange}
          readOnly={readOnly}
          showUnknownFallback={showUnknownFallback}
        />
      ))}
    </div>
  )
}

// ── Action Feedback Summary & Agent Round-Trip Helpers ───────────────────────

export interface A2UIActionSummaryProps {
  event: A2UIActionEvent
  className?: string
}

export function A2UIActionSummary({ event, className }: A2UIActionSummaryProps) {
  const entries = Object.entries(event.context)
  return (
    <div
      data-slot="a2ui-action-feedback"
      role="status"
      aria-live="polite"
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 'var(--space-1, 0.25rem)',
        alignSelf: 'flex-start',
        padding: '0.2rem 0.6rem',
        borderRadius: 'var(--radius-sm, 0.375rem)',
        border: '1px solid var(--border)',
        backgroundColor: 'var(--muted)',
        color: 'var(--muted-foreground)',
        fontSize: 'var(--text-xs, 0.75rem)',
        fontFamily: 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)',
      }}
    >
      <span style={{ color: 'var(--state-success)', fontWeight: 600 }}>✓</span>
      <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>{event.name}</span>
      {entries.length > 0 ? (
        <span style={{ fontFamily: 'var(--font-mono, ui-monospace, monospace)' }}>
          ({entries.map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`).join(', ')})
        </span>
      ) : null}
    </div>
  )
}

/**
 * Format a dispatched A2UI action event as a clean structured message that chat
 * hosts (`@hanzo/app`, `@hanzo/dev`, Studio, Team, Bot) can send back to an agent.
 */
export function formatA2UIActionMessage(event: A2UIActionEvent): string {
  const pairs = Object.entries(event.context)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join(', ')
  return pairs
    ? `[A2UI Action "${event.name}" on surface "${event.surfaceId}"] ${pairs}`
    : `[A2UI Action "${event.name}" on surface "${event.surfaceId}"]`
}

// ── Agent Catalog Description & System Prompt ────────────────────────────────

export const A2UI_CATALOG_DESCRIPTION = {
  catalogId: HANZO_A2UI_CATALOG_ID,
  version: 'v1.0',
  components: [
    'Card',
    'Column',
    'Row',
    'List',
    'Tabs',
    'Modal',
    'Divider',
    'Text',
    'Image',
    'Icon',
    'Badge',
    'Progress',
    'Button',
    'TextField',
    'DateTimeInput',
    'CheckBox',
    'Switch',
    'ChoicePicker',
    'Slider',
  ],
  functions: [
    'formatCurrency',
    'formatDate',
    'formatNumber',
    'join',
    'concat',
    'coalesce',
    'not',
    'eq',
    'neq',
    'gt',
    'gte',
    'lt',
    'lte',
    'and',
    'or',
    'if',
    'len',
    'upper',
    'lower',
  ],
} as const

export const HANZO_A2UI_SYSTEM_PROMPT = `You may render native interactive UI surfaces using Google A2UI 1.0 JSONL inside a \`\`\`a2ui code fence.
Catalog ID: ${HANZO_A2UI_CATALOG_ID}
Envelopes (one JSON object per line):
- {"version":"v1.0","createSurface":{"surfaceId":"s1","catalogId":"${HANZO_A2UI_CATALOG_ID}","root":"root","components":[...],"dataModel":{...}}}
- {"version":"v1.0","updateComponents":{"surfaceId":"s1","components":[...]}}
- {"version":"v1.0","updateDataModel":{"surfaceId":"s1","path":"/key","value":...,"op":"replace"}}
- {"version":"v1.0","deleteSurface":{"surfaceId":"s1"}}
Components: Card, Column, Row, List, Tabs, Modal, Divider, Text, Image, Icon, Badge, Progress, Button, TextField, DateTimeInput, CheckBox, Switch, ChoicePicker, Slider.
Bindings: literal values, {"@path":"/json/pointer"} (RFC 6901), or {"@call":{"name":"formatCurrency","args":[{"@path":"/price"},"USD"]}}.
Actions: {"event":{"name":"submit_booking","context":{"date":{"@path":"/date"}}}} — declare only the exact keys needed (zero-trust).`
