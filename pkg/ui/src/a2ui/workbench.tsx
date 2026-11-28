'use client'

/**
 * @hanzo/ui/a2ui/workbench — Canonical interactive review/edit/run workbench
 * for Google A2UI 1.0 surfaces.
 *
 * Shared across `ui.hanzo.ai`, `@hanzo/app` (Chat/Research/Editor), and
 * `@hanzo/dev`. Styled strictly through `@hanzo/design` CSS custom properties
 * (`var(--*)`), zero hardcoded hex colors, outline/ghost button restraint, and
 * works with or without `<GuiProvider>`.
 */

import * as React from 'react'
import { useCallback, useEffect, useId, useMemo, useState, type CSSProperties } from 'react'
import { A2UISurface } from './A2UISurface'
import type { A2UICatalog } from './catalog'
import { compileA2UIToJSX } from './codegen'
import { parseA2UI, type A2UIActionEvent } from './protocol'

export type A2UIWorkbenchTab = 'preview' | 'json' | 'tsx'

export interface A2UIWorkbenchProps {
  /** Initial A2UI 1.0 JSON/JSONL payload. */
  initialPayload: string
  /** Optional header title (e.g. surface or preset name). */
  title?: string
  /** Zero-trust action callback fired when a button inside the surface triggers an event. */
  onAction?: (event: A2UIActionEvent) => void
  /** Optional save callback receiving the current A2UI JSON and compiled `@hanzo/ui` TSX. */
  onSave?: (payload: string, tsx: string) => void
  /** Optional callback fired whenever the editable JSON payload changes. */
  onChange?: (payload: string) => void
  /** Optional custom or override catalog components merged on top of `defaultA2UICatalog`. */
  catalog?: Partial<A2UICatalog>
  /** Disable editing and surface controls. */
  readOnly?: boolean
  /** Initial active tab (defaults to `'preview'`). */
  defaultTab?: A2UIWorkbenchTab
  /** Optional CSS class on the outer container. */
  className?: string
  /** Optional inline styles on the outer container. */
  style?: CSSProperties
}

const FONT_SANS = 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)'
const FONT_MONO = 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)'

interface Diagnostics {
  surfaces: ReturnType<typeof parseA2UI>
  componentCount: number
  error: string | null
}

function analyzePayload(raw: string): Diagnostics {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { surfaces: [], componentCount: 0, error: 'Payload is empty.' }
  }
  const surfaces = parseA2UI(trimmed)
  if (surfaces.length === 0) {
    // Try JSON.parse to give a helpful line/syntax diagnostic
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object') {
        return {
          surfaces: [],
          componentCount: 0,
          error:
            'Valid JSON, but no A2UI surface envelope found (expected createSurface, updateComponents, or beginRendering).',
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON/JSONL'
      return { surfaces: [], componentCount: 0, error: `Parse error: ${msg}` }
    }
    return { surfaces: [], componentCount: 0, error: 'No A2UI surfaces parsed.' }
  }
  const componentCount = surfaces.reduce((sum, s) => sum + Object.keys(s.components).length, 0)
  return { surfaces, componentCount, error: null }
}

const TABS: Array<{ id: A2UIWorkbenchTab; label: string }> = [
  { id: 'preview', label: 'Preview' },
  { id: 'json', label: 'A2UI JSON' },
  { id: 'tsx', label: '@hanzo/ui TSX' },
]

export function A2UIWorkbench({
  initialPayload,
  title,
  onAction,
  onSave,
  onChange,
  catalog,
  readOnly = false,
  defaultTab = 'preview',
  className,
  style,
}: A2UIWorkbenchProps) {
  const tabsId = useId()
  const [payload, setPayload] = useState(initialPayload)
  const [activeTab, setActiveTab] = useState<A2UIWorkbenchTab>(defaultTab)
  const [lastEvent, setLastEvent] = useState<A2UIActionEvent | null>(null)
  const [liveDataModel, setLiveDataModel] = useState<Record<string, unknown> | null>(null)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [copied, setCopied] = useState(false)
  const [surfaceKey, setSurfaceKey] = useState(0)

  useEffect(() => {
    setPayload(initialPayload)
    setLastEvent(null)
    setLiveDataModel(null)
    setSurfaceKey((k) => k + 1)
  }, [initialPayload])

  const diag = useMemo(() => analyzePayload(payload), [payload])

  const compiledTsx = useMemo(() => {
    const first = diag.surfaces[0]
    if (!first) return '// Fix A2UI JSON to generate @hanzo/ui TSX.\n'
    return compileA2UIToJSX(first, {
      componentName: title ?? first.surfaceId,
    })
  }, [diag.surfaces, title])

  const handlePayloadChange = useCallback(
    (next: string) => {
      setPayload(next)
      onChange?.(next)
    },
    [onChange],
  )

  const handleAction = useCallback(
    (event: A2UIActionEvent) => {
      setLastEvent(event)
      setInspectorOpen(true)
      onAction?.(event)
    },
    [onAction],
  )

  const handleReset = useCallback(() => {
    setPayload(initialPayload)
    setLastEvent(null)
    setLiveDataModel(null)
    setSurfaceKey((k) => k + 1)
    onChange?.(initialPayload)
  }, [initialPayload, onChange])

  const handleCopy = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(compiledTsx)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }, [compiledTsx])

  const isDirty = payload !== initialPayload
  const currentModel = liveDataModel ?? diag.surfaces[0]?.dataModel ?? null

  const outlineButtonStyle: CSSProperties = {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--space-1, 0.25rem)',
    minHeight: 30,
    padding: '0 0.65rem',
    borderRadius: 'var(--radius-sm, 0.375rem)',
    border: '1px solid var(--border-control)',
    backgroundColor: 'transparent',
    color: 'var(--foreground)',
    fontSize: 'var(--text-xs, 0.75rem)',
    fontWeight: 500,
    fontFamily: FONT_SANS,
    cursor: 'pointer',
    lineHeight: 1.2,
  }

  return (
    <section
      data-slot="a2ui-workbench"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg, 0.75rem)',
        backgroundColor: 'var(--card)',
        color: 'var(--card-foreground, var(--foreground))',
        fontFamily: FONT_SANS,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Header Bar */}
      <div
        data-slot="a2ui-workbench-header"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2, 0.5rem)',
          padding: 'var(--space-3, 0.75rem) var(--space-4, 1rem)',
          borderBottom: '1px solid var(--border)',
          backgroundColor: 'var(--muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3, 0.75rem)', minWidth: 0 }}>
          {title ? (
            <span
              data-slot="a2ui-workbench-title"
              style={{
                fontSize: 'var(--text-sm, 0.8125rem)',
                fontWeight: 600,
                color: 'var(--foreground)',
              }}
            >
              {title}
            </span>
          ) : null}

          <div
            role="tablist"
            aria-label="A2UI Workbench Views"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
              padding: 2,
              borderRadius: 'var(--radius-md, 0.5rem)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--background)',
            }}
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  id={`${tabsId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabsId}-panel-${tab.id}`}
                  data-slot={`a2ui-workbench-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    appearance: 'none',
                    border: selected ? '1px solid var(--border-control)' : '1px solid transparent',
                    backgroundColor: selected ? 'var(--secondary)' : 'transparent',
                    color: selected ? 'var(--foreground)' : 'var(--muted-foreground)',
                    borderRadius: 'var(--radius-sm, 0.375rem)',
                    padding: '0.28rem 0.65rem',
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2, 0.5rem)' }}>
          <span
            data-slot="a2ui-workbench-status"
            style={{
              fontSize: 'var(--text-xs, 0.75rem)',
              fontFamily: FONT_MONO,
              color: diag.error ? 'var(--state-error)' : 'var(--muted-foreground)',
            }}
          >
            {diag.error
              ? 'Invalid JSONL'
              : `${diag.surfaces.length} surface · ${diag.componentCount} nodes`}
          </span>

          {!readOnly ? (
            <button
              type="button"
              data-slot="a2ui-workbench-reset"
              onClick={handleReset}
              disabled={!isDirty && !lastEvent}
              style={{
                ...outlineButtonStyle,
                opacity: !isDirty && !lastEvent ? 0.5 : 1,
                cursor: !isDirty && !lastEvent ? 'not-allowed' : 'pointer',
              }}
            >
              Reset
            </button>
          ) : null}

          {onSave ? (
            <button
              type="button"
              data-slot="a2ui-workbench-save"
              disabled={Boolean(diag.error)}
              onClick={() => onSave(payload, compiledTsx)}
              style={{
                ...outlineButtonStyle,
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-foreground)',
                border: '1px solid var(--primary)',
                opacity: diag.error ? 0.5 : 1,
                cursor: diag.error ? 'not-allowed' : 'pointer',
              }}
            >
              Save
            </button>
          ) : null}
        </div>
      </div>

      {/* Diagnostics Banner (when invalid) */}
      {diag.error ? (
        <div
          role="alert"
          data-slot="a2ui-workbench-error"
          style={{
            padding: 'var(--space-2, 0.5rem) var(--space-4, 1rem)',
            backgroundColor: 'var(--state-error-bg)',
            color: 'var(--state-error)',
            borderBottom: '1px solid var(--border)',
            fontSize: 'var(--text-xs, 0.75rem)',
            fontFamily: FONT_MONO,
          }}
        >
          {diag.error}
        </div>
      ) : null}

      {/* Panel: Preview */}
      {activeTab === 'preview' ? (
        <div
          id={`${tabsId}-panel-preview`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-preview`}
          data-slot="a2ui-workbench-preview"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4, 1rem)',
            padding: 'var(--space-4, 1rem)',
            minWidth: 0,
          }}
        >
          {diag.surfaces.length > 0 ? (
            <A2UISurface
              key={surfaceKey}
              payload={diag.surfaces}
              catalog={catalog}
              readOnly={readOnly}
              onAction={handleAction}
              onDataModelChange={(_, next) => setLiveDataModel(next)}
            />
          ) : (
            <div
              style={{
                padding: 'var(--space-4, 1rem)',
                borderRadius: 'var(--radius-md, 0.5rem)',
                border: '1px dashed var(--border)',
                color: 'var(--muted-foreground)',
                fontSize: 'var(--text-sm, 0.8125rem)',
              }}
            >
              Switch to the A2UI JSON tab to fix syntax and preview the rendered surface.
            </div>
          )}

          {/* Subtle Expandable Zero-Trust Action Inspector */}
          <div
            data-slot="a2ui-workbench-inspector"
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md, 0.5rem)',
              backgroundColor: 'var(--background)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              aria-expanded={inspectorOpen}
              onClick={() => setInspectorOpen((o) => !o)}
              style={{
                appearance: 'none',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-2, 0.5rem)',
                padding: 'var(--space-2, 0.5rem) var(--space-3, 0.75rem)',
                border: 'none',
                borderBottom: inspectorOpen ? '1px solid var(--border)' : 'none',
                backgroundColor: 'transparent',
                color: 'var(--foreground)',
                fontSize: 'var(--text-xs, 0.75rem)',
                fontWeight: 500,
                fontFamily: FONT_SANS,
                cursor: 'pointer',
                textAlign: 'start',
              }}
            >
              <span>
                Zero-Trust Action Inspector
                {lastEvent ? ` · ${lastEvent.name}` : ' · click an action button above'}
              </span>
              <span style={{ fontFamily: FONT_MONO, color: 'var(--muted-foreground)' }}>
                {inspectorOpen ? 'Hide' : 'Show'}
              </span>
            </button>

            {inspectorOpen ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2, 0.5rem)',
                  padding: 'var(--space-3, 0.75rem)',
                }}
              >
                <pre
                  data-slot="a2ui-workbench-event-json"
                  style={{
                    margin: 0,
                    padding: 'var(--space-2, 0.5rem) var(--space-3, 0.75rem)',
                    borderRadius: 'var(--radius-sm, 0.375rem)',
                    backgroundColor: 'var(--muted)',
                    border: '1px solid var(--border)',
                    fontFamily: FONT_MONO,
                    fontSize: 'var(--text-xs, 0.75rem)',
                    lineHeight: 1.5,
                    color: 'var(--foreground)',
                    overflowX: 'auto',
                  }}
                >
                  {lastEvent
                    ? JSON.stringify(
                        {
                          surfaceId: lastEvent.surfaceId,
                          name: lastEvent.name,
                          context: lastEvent.context,
                        },
                        null,
                        2,
                      )
                    : '// Trigger an action button to inspect the scoped { surfaceId, name, context } event.\n// Undeclared dataModel keys stay private in the browser.'}
                </pre>

                {currentModel && Object.keys(currentModel).length > 0 ? (
                  <div
                    style={{
                      fontSize: 'var(--text-xs, 0.75rem)',
                      color: 'var(--muted-foreground)',
                      fontFamily: FONT_MONO,
                    }}
                  >
                    Local dataModel keys: {Object.keys(currentModel).join(', ')}
                    {lastEvent
                      ? ` · Dispatched keys: ${Object.keys(lastEvent.context).join(', ') || '(none)'}`
                      : ''}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Panel: Editable A2UI JSON */}
      {activeTab === 'json' ? (
        <div
          id={`${tabsId}-panel-json`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-json`}
          data-slot="a2ui-workbench-json"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2, 0.5rem)',
            padding: 'var(--space-4, 1rem)',
            minWidth: 0,
          }}
        >
          <textarea
            aria-label="A2UI JSON payload"
            data-slot="a2ui-workbench-textarea"
            value={payload}
            readOnly={readOnly}
            spellCheck={false}
            rows={16}
            onChange={(e) => handlePayloadChange(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 300,
              padding: 'var(--space-3, 0.75rem)',
              borderRadius: 'var(--radius-md, 0.5rem)',
              border: `1px solid ${diag.error ? 'var(--state-error)' : 'var(--border-control)'}`,
              backgroundColor: 'var(--background)',
              color: 'var(--foreground)',
              fontFamily: FONT_MONO,
              fontSize: 'var(--text-xs, 0.75rem)',
              lineHeight: 1.55,
              resize: 'vertical',
              outline: 'none',
            }}
          />
        </div>
      ) : null}

      {/* Panel: Compiled @hanzo/ui TSX */}
      {activeTab === 'tsx' ? (
        <div
          id={`${tabsId}-panel-tsx`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-tsx`}
          data-slot="a2ui-workbench-tsx"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2, 0.5rem)',
            padding: 'var(--space-4, 1rem)',
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2, 0.5rem)' }}>
            <span style={{ fontSize: 'var(--text-xs, 0.75rem)', color: 'var(--muted-foreground)' }}>
              Compiled deterministically from A2UI 1.0 → @hanzo/ui (@hanzo/gui + @hanzo/design)
            </span>
            <button
              type="button"
              data-slot="a2ui-workbench-copy"
              onClick={handleCopy}
              style={outlineButtonStyle}
            >
              {copied ? 'Copied' : 'Copy TSX'}
            </button>
          </div>
          <pre
            data-slot="a2ui-workbench-tsx-code"
            style={{
              margin: 0,
              padding: 'var(--space-3, 0.75rem)',
              borderRadius: 'var(--radius-md, 0.5rem)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--background)',
              color: 'var(--foreground)',
              fontFamily: FONT_MONO,
              fontSize: 'var(--text-xs, 0.75rem)',
              lineHeight: 1.55,
              overflowX: 'auto',
              whiteSpace: 'pre',
            }}
          >
            <code>{compiledTsx}</code>
          </pre>
        </div>
      ) : null}
    </section>
  )
}
