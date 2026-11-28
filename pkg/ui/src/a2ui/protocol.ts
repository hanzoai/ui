/**
 * @hanzo/ui/a2ui/protocol — Google A2UI 1.0 (with v0.9/v0.8 compat) protocol
 * types, RFC 6901 JSON Pointer engine, safe computed function evaluator,
 * progressive JSONL / markdown fence parser, zero-trust action resolver, and
 * field validator.
 *
 * Pure TypeScript, zero React/DOM dependencies, SSR & Node safe.
 */

// ── Constants ────────────────────────────────────────────────────────────────

export const A2UI_PROTOCOL_VERSION = 'v1.0' as const

export const HANZO_A2UI_CATALOG_ID = 'https://hanzo.ai/a2ui/catalog/v1' as const

export const STANDARD_A2UI_CATALOG_IDS: readonly string[] = [
  HANZO_A2UI_CATALOG_ID,
  'https://a2ui.org/specification/v1_0/basic_catalog.json',
  'https://a2ui.org/specification/v1_0/standard_catalog_definition.json',
  'https://a2ui.org/specification/v0_9/standard_catalog_definition.json',
  'https://a2ui.org/specification/v0_8/standard_catalog_definition.json',
]

const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype'])
const MAX_RESOLVE_DEPTH = 16

// ── Types ────────────────────────────────────────────────────────────────────

/** Dynamic binding in A2UI v1.0 (`@path`, `@call`) or v0.8/v0.9 (`path`, `literal*`). */
export interface A2UIPathBinding {
  '@path'?: string
  path?: string
  literalString?: string
  literalNumber?: number
  literalBoolean?: boolean
  literalArray?: unknown[]
  literal?: unknown
}

export interface A2UICallSpec {
  name: string
  args?: unknown[] | Record<string, unknown>
}

export interface A2UICallBinding {
  '@call'?: A2UICallSpec
  call?: string
  args?: unknown[] | Record<string, unknown>
}

export type A2UIBinding<T = unknown> =
  | T
  | A2UIPathBinding
  | A2UICallBinding

export interface A2UICheck {
  /** Validation rule name (`required`, `minLength`, `maxLength`, `regex`, `min`, `max`, `email`). */
  call?: string
  rule?: string
  type?: string
  /** Optional arguments or parameters for the rule. */
  args?: Record<string, unknown> | unknown[]
  value?: unknown
  min?: number
  max?: number
  pattern?: string
  /** Human-readable error message shown when check fails. */
  message?: string
}

/** A2UI v1.0 flat component (`{ id, component: "Card", ...props }`) or v0.8/0.9 nested (`{ id, component: { Card: { ... } } }`). */
export interface A2UIComponentInput {
  id: string
  component: string | Record<string, Record<string, unknown>>
  weight?: number
  checks?: A2UICheck[]
  [key: string]: unknown
}

/** Normalized internal component node. */
export interface A2UIComponentNode {
  id: string
  type: string
  props: Record<string, unknown>
  weight?: number
  checks?: A2UICheck[]
}

/** Action definition attached to interactive triggers like Button. */
export interface A2UIActionContextEntry {
  key: string
  value: unknown
}

export interface A2UIActionEventSpec {
  name: string
  context?: Record<string, unknown> | A2UIActionContextEntry[]
}

export interface A2UIAction {
  /** A2UI v1.0 nested event envelope. */
  event?: A2UIActionEventSpec
  /** A2UI v0.9 / shorthand flat action. */
  name?: string
  context?: Record<string, unknown> | A2UIActionContextEntry[]
  /** Skip form check validation before firing (e.g. Cancel/Back buttons). */
  skipValidation?: boolean
}

/** Zero-trust resolved action payload emitted to hosts. */
export interface A2UIActionEvent {
  surfaceId: string
  name: string
  context: Record<string, unknown>
  timestamp: string
  sourceComponentId?: string
  /** Included ONLY when the surface explicitly sets `sendDataModel: true`. */
  dataModel?: Record<string, unknown>
}

// ── Protocol Envelopes (v1.0 + v0.9/v0.8 compat) ─────────────────────────────

export interface A2UICreateSurfacePayload {
  surfaceId: string
  catalogId?: string
  theme?: Record<string, unknown>
  sendDataModel?: boolean
  root?: string
  components?: A2UIComponentInput[]
  dataModel?: Record<string, unknown>
}

export interface A2UIUpdateComponentsPayload {
  surfaceId: string
  components: A2UIComponentInput[]
}

export interface A2UIUpdateDataModelPayload {
  surfaceId: string
  path?: string
  value?: unknown
  op?: 'replace' | 'add' | 'remove'
}

export interface A2UIDeleteSurfacePayload {
  surfaceId: string
}

export interface A2UIV09DataEntry {
  key: string
  valueString?: string
  valueNumber?: number
  valueBoolean?: boolean
  valueMap?: A2UIV09DataEntry[]
  valueList?: unknown[]
  value?: unknown
}

export interface A2UIV09SurfaceUpdatePayload {
  surfaceId: string
  components: A2UIComponentInput[]
}

export interface A2UIV09DataModelUpdatePayload {
  surfaceId: string
  path?: string
  contents?: A2UIV09DataEntry[] | Record<string, unknown>
  value?: unknown
}

export interface A2UIV09BeginRenderingPayload {
  surfaceId: string
  root: string
  catalogId?: string
  styles?: Record<string, unknown>
}

export interface A2UIMessage {
  version?: string
  // v1.0
  createSurface?: A2UICreateSurfacePayload
  updateComponents?: A2UIUpdateComponentsPayload
  updateDataModel?: A2UIUpdateDataModelPayload
  deleteSurface?: A2UIDeleteSurfacePayload
  // v0.8 / v0.9 compat
  surfaceUpdate?: A2UIV09SurfaceUpdatePayload
  dataModelUpdate?: A2UIV09DataModelUpdatePayload
  beginRendering?: A2UIV09BeginRenderingPayload
}

/** Fully materialised state of one A2UI surface. */
export interface A2UISurfaceState {
  surfaceId: string
  version: string
  catalogId: string
  rootId: string | null
  theme?: Record<string, unknown>
  sendDataModel: boolean
  components: Record<string, A2UIComponentNode>
  componentOrder: string[]
  dataModel: Record<string, unknown>
}

export type A2UISegment =
  | { type: 'markdown'; content: string }
  | { type: 'a2ui'; raw: string; surfaces: A2UISurfaceState[] }

// ── Helpers ──────────────────────────────────────────────────────────────────

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

function cloneSafe<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map((item) => cloneSafe(item)) as unknown as T
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_SEGMENTS.has(key)) continue
    out[key] = cloneSafe((value as Record<string, unknown>)[key])
  }
  return out as T
}

function isArrayIndex(seg: string): boolean {
  return /^(0|[1-9][0-9]*)$/.test(seg)
}

// ── RFC 6901 JSON Pointer Engine ─────────────────────────────────────────────

export function isSafePointerSegment(segment: string): boolean {
  return !FORBIDDEN_SEGMENTS.has(segment)
}

export function unescapePointerSegment(segment: string): string {
  // RFC 6901 §4: transform ~1 -> / BEFORE ~0 -> ~
  return segment.replace(/~1/g, '/').replace(/~0/g, '~')
}

export function escapePointerSegment(segment: string): string {
  return segment.replace(/~/g, '~0').replace(/\//g, '~1')
}

export function joinPointer(basePath: string, relativePath: string): string {
  if (!relativePath || relativePath === '.') return basePath || '/'
  if (relativePath.startsWith('/')) return relativePath
  const cleaned = relativePath.startsWith('./') ? relativePath.slice(2) : relativePath
  if (!cleaned || cleaned === '.') return basePath || '/'
  const prefix = basePath && basePath !== '/' ? basePath.replace(/\/+$/, '') : ''
  return `${prefix}/${cleaned}`
}

/**
 * Parse an RFC 6901 JSON Pointer into unescaped path segments.
 * Returns `null` if any segment is a prototype-pollution vector.
 */
export function parsePointer(pointer: string): string[] | null {
  if (pointer === '' || pointer === '/') return []
  const normalized = pointer.startsWith('/') ? pointer.slice(1) : pointer
  const rawSegments = normalized.split('/')
  const segments: string[] = []
  for (const raw of rawSegments) {
    const decoded = unescapePointerSegment(raw)
    if (FORBIDDEN_SEGMENTS.has(decoded)) return null
    segments.push(decoded)
  }
  return segments
}

export function isSafePointer(pointer: string): boolean {
  return parsePointer(pointer) !== null
}

/**
 * Resolve an RFC 6901 JSON Pointer against `model`.
 * Supports optional `basePath` for scoped relative pointers inside `List` templates.
 * Rejects prototype-polluting segments and never reads inherited properties.
 */
export function getPointer(model: unknown, pointer: string, basePath?: string): unknown {
  const effective = basePath && !pointer.startsWith('/') ? joinPointer(basePath, pointer) : pointer
  if (effective === '' || effective === '/') return model
  const segments = parsePointer(effective)
  if (!segments) return undefined

  let cur: unknown = model
  for (const seg of segments) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    if (Array.isArray(cur)) {
      if (!isArrayIndex(seg)) return undefined
      const idx = Number(seg)
      if (idx < 0 || idx >= cur.length) return undefined
      cur = cur[idx]
    } else {
      if (!hasOwn(cur, seg)) return undefined
      cur = (cur as Record<string, unknown>)[seg]
    }
  }
  return cur
}

/**
 * Immutably set `value` at RFC 6901 JSON Pointer `pointer` in `model`.
 * Rejects prototype-polluting segments (`__proto__`, `constructor`, `prototype`)
 * by returning `model` untouched without mutating any object or prototype.
 */
export function setPointer(
  model: Record<string, unknown>,
  pointer: string,
  value: unknown,
): Record<string, unknown> {
  if (pointer === '' || pointer === '/') {
    return isPlainObject(value) ? cloneSafe(value) : model
  }
  const segments = parsePointer(pointer)
  if (!segments || segments.length === 0) return model

  function updateAt(node: unknown, depth: number): unknown {
    const seg = segments![depth]!
    const isLast = depth === segments!.length - 1
    const nextSeg = isLast ? undefined : segments![depth + 1]

    if (Array.isArray(node)) {
      const copy = node.slice()
      if (seg === '-') {
        copy.push(isLast ? cloneSafe(value) : updateAt(nextSeg && isArrayIndex(nextSeg) ? [] : {}, depth + 1))
        return copy
      }
      if (!isArrayIndex(seg)) return node
      const idx = Number(seg)
      copy[idx] = isLast
        ? cloneSafe(value)
        : updateAt(copy[idx] ?? (nextSeg && isArrayIndex(nextSeg) ? [] : {}), depth + 1)
      return copy
    }

    const source = isPlainObject(node) ? node : {}
    const copy: Record<string, unknown> = {}
    for (const k of Object.keys(source)) {
      if (!FORBIDDEN_SEGMENTS.has(k)) copy[k] = source[k]
    }
    const existing = hasOwn(source, seg) ? source[seg] : undefined
    copy[seg] = isLast
      ? cloneSafe(value)
      : updateAt(
          existing !== undefined && typeof existing === 'object' && existing !== null
            ? existing
            : nextSeg && (isArrayIndex(nextSeg) || nextSeg === '-')
              ? []
              : {},
          depth + 1,
        )
    return copy
  }

  return updateAt(model, 0) as Record<string, unknown>
}

/**
 * Immutably delete the key or array element at RFC 6901 JSON Pointer `pointer`.
 */
export function deletePointer(
  model: Record<string, unknown>,
  pointer: string,
): Record<string, unknown> {
  if (pointer === '' || pointer === '/') return {}
  const segments = parsePointer(pointer)
  if (!segments || segments.length === 0) return model

  function removeAt(node: unknown, depth: number): unknown {
    if (node === null || node === undefined || typeof node !== 'object') return node
    const seg = segments![depth]!
    const isLast = depth === segments!.length - 1

    if (Array.isArray(node)) {
      if (!isArrayIndex(seg)) return node
      const idx = Number(seg)
      if (idx < 0 || idx >= node.length) return node
      const copy = node.slice()
      if (isLast) {
        copy.splice(idx, 1)
      } else {
        copy[idx] = removeAt(copy[idx], depth + 1)
      }
      return copy
    }

    if (!hasOwn(node, seg)) return node
    const source = node as Record<string, unknown>
    const copy: Record<string, unknown> = {}
    for (const k of Object.keys(source)) {
      if (FORBIDDEN_SEGMENTS.has(k)) continue
      if (k === seg) {
        if (!isLast) copy[k] = removeAt(source[k], depth + 1)
      } else {
        copy[k] = source[k]
      }
    }
    return copy
  }

  return removeAt(model, 0) as Record<string, unknown>
}

// ── Safe URL Sanitization ────────────────────────────────────────────────────

/**
 * Allows only `https:`, `http:`, `data:image/` (non-SVG raster images), or
 * root-relative `/` paths (not protocol-relative `//`). Blocks `javascript:`,
 * `vbscript:`, `data:text/html`, `data:image/svg+xml`, etc.
 */
export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false
  // Strip leading/trailing whitespace and control characters before protocol check
  const cleaned = url.replace(/[\u0000-\u001F\u007F]+/g, '').trim()
  if (!cleaned) return false
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) return true
  const lower = cleaned.toLowerCase()
  if (lower.startsWith('https://') || lower.startsWith('http://')) return true
  if (
    lower.startsWith('data:image/png;') ||
    lower.startsWith('data:image/jpeg;') ||
    lower.startsWith('data:image/jpg;') ||
    lower.startsWith('data:image/gif;') ||
    lower.startsWith('data:image/webp;') ||
    lower.startsWith('data:image/avif;') ||
    lower.startsWith('data:image/bmp;')
  ) {
    return true
  }
  return false
}

// ── Safe Built-in Computed Functions (`@call`) ───────────────────────────────

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function normalizeArgs(rawArgs: unknown[] | Record<string, unknown> | undefined): {
  list: unknown[]
  map: Record<string, unknown>
} {
  if (Array.isArray(rawArgs)) return { list: rawArgs, map: {} }
  if (isPlainObject(rawArgs)) return { list: Object.values(rawArgs), map: rawArgs }
  return { list: [], map: {} }
}

type BuiltinFn = (args: { list: unknown[]; map: Record<string, unknown> }) => unknown

const BUILTIN_FUNCTIONS: Record<string, BuiltinFn> = {
  formatCurrency: ({ list, map }) => {
    const rawAmount = map.value ?? map.amount ?? list[0]
    const amount = toNumber(rawAmount)
    if (amount === null) return rawAmount == null ? '' : String(rawAmount)
    const currency = String(map.currency ?? list[1] ?? 'USD').toUpperCase()
    const locale = String(map.locale ?? list[2] ?? 'en-US')
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
    } catch {
      return `${currency} ${amount.toFixed(2)}`
    }
  },

  formatDate: ({ list, map }) => {
    const raw = map.value ?? map.date ?? list[0]
    if (raw == null || raw === '') return ''
    const d = raw instanceof Date ? raw : new Date(String(raw))
    if (Number.isNaN(d.getTime())) return String(raw)
    const fmt = map.format ?? map.style ?? list[1]
    const locale = String(map.locale ?? list[2] ?? 'en-US')
    let opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }
    if (typeof fmt === 'string') {
      const f = fmt.toLowerCase()
      if (f === 'short' || f === 'medium' || f === 'long' || f === 'full') {
        opts = { dateStyle: f }
      } else if (f === 'time') {
        opts = { timeStyle: 'short' }
      } else if (f === 'datetime' || f === 'date-time') {
        opts = { dateStyle: 'medium', timeStyle: 'short' }
      } else if (f === 'iso') {
        return d.toISOString()
      }
    } else if (isPlainObject(fmt)) {
      opts = fmt as Intl.DateTimeFormatOptions
    }
    try {
      return new Intl.DateTimeFormat(locale, opts).format(d)
    } catch {
      return d.toISOString().slice(0, 10)
    }
  },

  formatNumber: ({ list, map }) => {
    const raw = map.value ?? map.number ?? list[0]
    const num = toNumber(raw)
    if (num === null) return raw == null ? '' : String(raw)
    const second = map.options ?? list[1]
    const locale = String(map.locale ?? list[2] ?? 'en-US')
    let opts: Intl.NumberFormatOptions = {}
    if (typeof map.decimals === 'number') {
      opts.minimumFractionDigits = map.decimals
      opts.maximumFractionDigits = map.decimals
    } else if (typeof second === 'number') {
      opts.minimumFractionDigits = second
      opts.maximumFractionDigits = second
    } else if (isPlainObject(second)) {
      opts = second as Intl.NumberFormatOptions
    }
    try {
      return new Intl.NumberFormat(locale, opts).format(num)
    } catch {
      return String(num)
    }
  },

  join: ({ list, map }) => {
    const items = map.items ?? map.values ?? list[0]
    const sep = String(map.separator ?? map.sep ?? list[1] ?? ', ')
    if (Array.isArray(items)) {
      return items.filter((x) => x !== null && x !== undefined && x !== '').map(String).join(sep)
    }
    return items == null ? '' : String(items)
  },

  concat: ({ list, map }) => {
    const parts = Array.isArray(map.parts ?? map.values) ? (map.parts ?? map.values) as unknown[] : list
    return parts.map((p) => (p == null ? '' : String(p))).join('')
  },

  coalesce: ({ list, map }) => {
    const values = Array.isArray(map.values) ? (map.values as unknown[]) : list
    for (const v of values) {
      if (v !== null && v !== undefined && v !== '') return v
    }
    return null
  },

  not: ({ list, map }) => !(map.value ?? list[0]),

  eq: ({ list, map }) => (map.a ?? map.left ?? list[0]) === (map.b ?? map.right ?? list[1]),

  neq: ({ list, map }) => (map.a ?? map.left ?? list[0]) !== (map.b ?? map.right ?? list[1]),

  gt: ({ list, map }) => {
    const a = toNumber(map.a ?? map.left ?? list[0])
    const b = toNumber(map.b ?? map.right ?? list[1])
    return a !== null && b !== null ? a > b : false
  },

  gte: ({ list, map }) => {
    const a = toNumber(map.a ?? map.left ?? list[0])
    const b = toNumber(map.b ?? map.right ?? list[1])
    return a !== null && b !== null ? a >= b : false
  },

  lt: ({ list, map }) => {
    const a = toNumber(map.a ?? map.left ?? list[0])
    const b = toNumber(map.b ?? map.right ?? list[1])
    return a !== null && b !== null ? a < b : false
  },

  lte: ({ list, map }) => {
    const a = toNumber(map.a ?? map.left ?? list[0])
    const b = toNumber(map.b ?? map.right ?? list[1])
    return a !== null && b !== null ? a <= b : false
  },

  and: ({ list, map }) => {
    const values = Array.isArray(map.values) ? (map.values as unknown[]) : list
    return values.every(Boolean)
  },

  or: ({ list, map }) => {
    const values = Array.isArray(map.values) ? (map.values as unknown[]) : list
    return values.some(Boolean)
  },

  if: ({ list, map }) => {
    const cond = map.condition ?? map.cond ?? list[0]
    return cond ? (map.then ?? list[1]) : (map.else ?? list[2])
  },

  len: ({ list, map }) => {
    const v = map.value ?? list[0]
    if (typeof v === 'string' || Array.isArray(v)) return v.length
    if (isPlainObject(v)) return Object.keys(v).length
    return 0
  },

  upper: ({ list, map }) => {
    const v = map.value ?? list[0]
    return v == null ? '' : String(v).toUpperCase()
  },

  lower: ({ list, map }) => {
    const v = map.value ?? list[0]
    return v == null ? '' : String(v).toLowerCase()
  },
}

export const A2UI_BUILTIN_FUNCTIONS = Object.keys(BUILTIN_FUNCTIONS)

// ── Dynamic Value Binding Resolution ─────────────────────────────────────────

/** Extract the normalized JSON Pointer path from a two-way binding object, if any. */
export function extractBindingPath(binding: unknown, basePath?: string): string | undefined {
  if (!isPlainObject(binding)) return undefined
  const raw =
    typeof binding['@path'] === 'string'
      ? binding['@path']
      : typeof binding.path === 'string'
        ? binding.path
        : undefined
  if (raw === undefined) return undefined
  const resolved = basePath && !raw.startsWith('/') ? joinPointer(basePath, raw) : raw
  return isSafePointer(resolved) ? resolved : undefined
}

/**
 * Resolve any A2UI dynamic value binding against `dataModel` (and optional `basePath`
 * for scoped template items). Never uses `eval` or `Function`.
 */
export function resolveValue(
  binding: unknown,
  dataModel: Record<string, unknown>,
  basePath?: string,
  depth = 0,
): unknown {
  if (depth > MAX_RESOLVE_DEPTH) return undefined
  if (binding === null || binding === undefined) return binding
  if (typeof binding !== 'object') return binding
  if (Array.isArray(binding)) {
    return binding.map((item) => resolveValue(item, dataModel, basePath, depth + 1))
  }

  const obj = binding as Record<string, unknown>

  // 1. Computed function call: { "@call": { name, args } } or { "call": "name", "args": ... }
  if (isPlainObject(obj['@call']) && typeof obj['@call'].name === 'string') {
    const fnName = obj['@call'].name
    if (!hasOwn(BUILTIN_FUNCTIONS, fnName)) return undefined
    const rawArgs = obj['@call'].args
    const resolvedArgs = Array.isArray(rawArgs)
      ? rawArgs.map((a) => resolveValue(a, dataModel, basePath, depth + 1))
      : isPlainObject(rawArgs)
        ? resolveObjectValues(rawArgs, dataModel, basePath, depth + 1)
        : undefined
    return BUILTIN_FUNCTIONS[fnName]!(normalizeArgs(resolvedArgs))
  }

  if (typeof obj.call === 'string' && hasOwn(BUILTIN_FUNCTIONS, obj.call)) {
    const rawArgs = obj.args
    const resolvedArgs = Array.isArray(rawArgs)
      ? rawArgs.map((a) => resolveValue(a, dataModel, basePath, depth + 1))
      : isPlainObject(rawArgs)
        ? resolveObjectValues(rawArgs, dataModel, basePath, depth + 1)
        : undefined
    return BUILTIN_FUNCTIONS[obj.call]!(normalizeArgs(resolvedArgs))
  }

  // 2. JSON Pointer binding: { "@path": "/..." } or { "path": "/..." }
  const ptr =
    typeof obj['@path'] === 'string'
      ? obj['@path']
      : typeof obj.path === 'string'
        ? obj.path
        : undefined
  if (ptr !== undefined) {
    const resolved = getPointer(dataModel, ptr, basePath)
    if (resolved !== undefined) return resolved
    // v0.8/v0.9 combined path + literal fallback
    if (hasOwn(obj, 'literalString')) return obj.literalString
    if (hasOwn(obj, 'literalNumber')) return obj.literalNumber
    if (hasOwn(obj, 'literalBoolean')) return obj.literalBoolean
    if (hasOwn(obj, 'literalArray')) return obj.literalArray
    if (hasOwn(obj, 'literal')) return obj.literal
    return undefined
  }

  // 3. v0.8/v0.9 explicit literal wrappers
  if (hasOwn(obj, 'literalString')) return obj.literalString
  if (hasOwn(obj, 'literalNumber')) return obj.literalNumber
  if (hasOwn(obj, 'literalBoolean')) return obj.literalBoolean
  if (hasOwn(obj, 'literalArray')) return obj.literalArray
  if (hasOwn(obj, 'literal')) return obj.literal

  // 4. Plain object literal
  return obj
}

function resolveObjectValues(
  obj: Record<string, unknown>,
  dataModel: Record<string, unknown>,
  basePath?: string,
  depth = 0,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_SEGMENTS.has(key)) continue
    out[key] = resolveValue(obj[key], dataModel, basePath, depth + 1)
  }
  return out
}

export function resolveString(
  binding: unknown,
  dataModel: Record<string, unknown>,
  basePath?: string,
): string {
  const v = resolveValue(binding, dataModel, basePath)
  if (v === null || v === undefined) return ''
  return String(v)
}

export function resolveBoolean(
  binding: unknown,
  dataModel: Record<string, unknown>,
  basePath?: string,
  fallback = false,
): boolean {
  const v = resolveValue(binding, dataModel, basePath)
  if (typeof v === 'boolean') return v
  if (v === 'true') return true
  if (v === 'false') return false
  return fallback
}

export function resolveNumber(
  binding: unknown,
  dataModel: Record<string, unknown>,
  basePath?: string,
): number | undefined {
  const v = resolveValue(binding, dataModel, basePath)
  const n = toNumber(v)
  return n === null ? undefined : n
}

// ── Component & Data Normalizers ─────────────────────────────────────────────

/**
 * Normalize either A2UI v1.0 flat component (`{ id, component: "Card", ...props }`)
 * or v0.8/v0.9 nested wrapper (`{ id, component: { Card: { ...props } } }`).
 */
export function normalizeComponent(raw: A2UIComponentInput): A2UIComponentNode | null {
  if (!isPlainObject(raw) || typeof raw.id !== 'string' || !raw.id) return null

  let type: string | null = null
  let props: Record<string, unknown> = {}

  if (typeof raw.component === 'string') {
    type = raw.component
    for (const [k, v] of Object.entries(raw)) {
      if (k === 'id' || k === 'component' || k === 'weight' || k === 'checks') continue
      if (FORBIDDEN_SEGMENTS.has(k)) continue
      props[k] = v
    }
  } else if (isPlainObject(raw.component)) {
    const entries = Object.entries(raw.component)
    if (entries.length === 0) return null
    const [compType, compProps] = entries[0]!
    type = compType
    if (isPlainObject(compProps)) {
      for (const [k, v] of Object.entries(compProps)) {
        if (FORBIDDEN_SEGMENTS.has(k)) continue
        props[k] = v
      }
    }
  }

  if (!type) return null

  const checks = Array.isArray(raw.checks)
    ? (raw.checks as A2UICheck[])
    : Array.isArray(props.checks)
      ? (props.checks as A2UICheck[])
      : undefined

  return {
    id: raw.id,
    type,
    props,
    weight: typeof raw.weight === 'number' ? raw.weight : undefined,
    checks,
  }
}

/** Decode A2UI v0.9 `dataModelUpdate.contents` array into a plain object. */
export function decodeV09DataContents(
  contents: A2UIV09DataEntry[] | Record<string, unknown>,
): Record<string, unknown> {
  if (!Array.isArray(contents)) {
    return isPlainObject(contents) ? cloneSafe(contents) : {}
  }
  const out: Record<string, unknown> = {}
  for (const entry of contents) {
    if (!isPlainObject(entry) || typeof entry.key !== 'string') continue
    if (FORBIDDEN_SEGMENTS.has(entry.key)) continue
    out[entry.key] = decodeV09EntryValue(entry)
  }
  return out
}

function decodeV09EntryValue(entry: A2UIV09DataEntry): unknown {
  if (entry.valueString !== undefined) return entry.valueString
  if (entry.valueNumber !== undefined) return entry.valueNumber
  if (entry.valueBoolean !== undefined) return entry.valueBoolean
  if (entry.valueMap !== undefined) return decodeV09DataContents(entry.valueMap)
  if (entry.valueList !== undefined) {
    return entry.valueList.map((item) =>
      isPlainObject(item) &&
      (hasOwn(item, 'valueString') ||
        hasOwn(item, 'valueNumber') ||
        hasOwn(item, 'valueBoolean') ||
        hasOwn(item, 'valueMap') ||
        hasOwn(item, 'valueList'))
        ? decodeV09EntryValue(item as unknown as A2UIV09DataEntry)
        : cloneSafe(item),
    )
  }
  if (entry.value !== undefined) return cloneSafe(entry.value)
  return null
}

// ── State Reducer Over A2UI Messages ─────────────────────────────────────────

function ensureSurface(
  map: Map<string, A2UISurfaceState>,
  surfaceId: string,
  version: string,
  catalogId?: string,
): A2UISurfaceState {
  let s = map.get(surfaceId)
  if (!s) {
    s = {
      surfaceId,
      version,
      catalogId: catalogId || HANZO_A2UI_CATALOG_ID,
      rootId: null,
      sendDataModel: false,
      components: {},
      componentOrder: [],
      dataModel: {},
    }
    map.set(surfaceId, s)
  } else if (catalogId) {
    s.catalogId = catalogId
  }
  return s
}

function upsertComponents(surface: A2UISurfaceState, list: A2UIComponentInput[]): void {
  for (const raw of list) {
    const node = normalizeComponent(raw)
    if (!node) continue
    if (!hasOwn(surface.components, node.id)) {
      surface.componentOrder.push(node.id)
    }
    surface.components[node.id] = node
  }
  if (!surface.rootId) {
    if (hasOwn(surface.components, 'root')) {
      surface.rootId = 'root'
    } else if (surface.componentOrder.length > 0) {
      surface.rootId = surface.componentOrder[0]!
    }
  }
}

export function isA2UIMessage(value: unknown): value is A2UIMessage {
  if (!isPlainObject(value)) return false
  return (
    isPlainObject(value.createSurface) ||
    isPlainObject(value.updateComponents) ||
    isPlainObject(value.updateDataModel) ||
    isPlainObject(value.deleteSurface) ||
    isPlainObject(value.surfaceUpdate) ||
    isPlainObject(value.dataModelUpdate) ||
    isPlainObject(value.beginRendering)
  )
}

export function applyA2UIMessages(messages: A2UIMessage[]): A2UISurfaceState[] {
  const surfaces = new Map<string, A2UISurfaceState>()

  for (const msg of messages) {
    if (!isPlainObject(msg)) continue
    const version = typeof msg.version === 'string' ? msg.version : A2UI_PROTOCOL_VERSION

    // v1.0 createSurface
    if (isPlainObject(msg.createSurface) && typeof msg.createSurface.surfaceId === 'string') {
      const p = msg.createSurface as unknown as A2UICreateSurfacePayload
      const surface = ensureSurface(
        surfaces,
        p.surfaceId,
        version,
        typeof p.catalogId === 'string' ? p.catalogId : undefined,
      )
      if (isPlainObject(p.theme)) surface.theme = cloneSafe(p.theme)
      if (typeof p.sendDataModel === 'boolean') surface.sendDataModel = p.sendDataModel
      if (typeof p.root === 'string' && p.root) surface.rootId = p.root
      if (isPlainObject(p.dataModel)) surface.dataModel = cloneSafe(p.dataModel)
      if (Array.isArray(p.components)) upsertComponents(surface, p.components)
    }

    // v1.0 updateComponents
    if (isPlainObject(msg.updateComponents) && typeof msg.updateComponents.surfaceId === 'string') {
      const p = msg.updateComponents as unknown as A2UIUpdateComponentsPayload
      const surface = ensureSurface(surfaces, p.surfaceId, version)
      if (Array.isArray(p.components)) upsertComponents(surface, p.components)
    }

    // v1.0 updateDataModel
    if (isPlainObject(msg.updateDataModel) && typeof msg.updateDataModel.surfaceId === 'string') {
      const p = msg.updateDataModel as unknown as A2UIUpdateDataModelPayload
      const surface = ensureSurface(surfaces, p.surfaceId, version)
      const path = typeof p.path === 'string' ? p.path : ''
      const op = p.op ?? 'replace'
      if (op === 'remove') {
        surface.dataModel = deletePointer(surface.dataModel, path)
      } else if (!path || path === '/') {
        if (isPlainObject(p.value)) {
          surface.dataModel = op === 'add'
            ? { ...surface.dataModel, ...cloneSafe(p.value) }
            : cloneSafe(p.value)
        }
      } else {
        surface.dataModel = setPointer(surface.dataModel, path, p.value)
      }
    }

    // v1.0 deleteSurface
    if (isPlainObject(msg.deleteSurface) && typeof msg.deleteSurface.surfaceId === 'string') {
      surfaces.delete(msg.deleteSurface.surfaceId)
    }

    // v0.8 / v0.9 surfaceUpdate
    const v09Version = typeof msg.version === 'string' ? msg.version : 'v0.9'
    if (isPlainObject(msg.surfaceUpdate) && typeof msg.surfaceUpdate.surfaceId === 'string') {
      const p = msg.surfaceUpdate as unknown as A2UIV09SurfaceUpdatePayload
      const surface = ensureSurface(surfaces, p.surfaceId, v09Version)
      if (Array.isArray(p.components)) upsertComponents(surface, p.components)
    }

    // v0.8 / v0.9 dataModelUpdate
    if (isPlainObject(msg.dataModelUpdate) && typeof msg.dataModelUpdate.surfaceId === 'string') {
      const p = msg.dataModelUpdate as unknown as A2UIV09DataModelUpdatePayload
      const surface = ensureSurface(surfaces, p.surfaceId, v09Version)
      const path = typeof p.path === 'string' ? p.path : ''
      const incoming =
        p.contents !== undefined && p.contents !== null
          ? decodeV09DataContents(p.contents)
          : p.value !== undefined
            ? cloneSafe(p.value)
            : undefined
      if (incoming !== undefined) {
        if (!path || path === '/') {
          if (isPlainObject(incoming)) {
            surface.dataModel = { ...surface.dataModel, ...incoming }
          }
        } else {
          surface.dataModel = setPointer(surface.dataModel, path, incoming)
        }
      }
    }

    // v0.8 / v0.9 beginRendering
    if (isPlainObject(msg.beginRendering) && typeof msg.beginRendering.surfaceId === 'string') {
      const p = msg.beginRendering as unknown as A2UIV09BeginRenderingPayload
      const surface = ensureSurface(
        surfaces,
        p.surfaceId,
        v09Version,
        typeof p.catalogId === 'string' ? p.catalogId : undefined,
      )
      if (typeof p.root === 'string' && p.root) surface.rootId = p.root
      if (isPlainObject(p.styles)) surface.theme = cloneSafe(p.styles)
    }
  }

  // Finalize default rootId if still unset
  for (const s of surfaces.values()) {
    if (!s.rootId) {
      if (hasOwn(s.components, 'root')) s.rootId = 'root'
      else if (s.componentOrder.length > 0) s.rootId = s.componentOrder[0]!
    }
  }

  return Array.from(surfaces.values())
}

// ── Streaming-Resilient Parser & Markdown Block Extractor ────────────────────

function parseRawJsonOrJsonl(raw: string): A2UIMessage[] {
  const trimmed = raw.trim()
  if (!trimmed) return []

  // Fast path: complete single JSON object or JSON array
  try {
    const parsed: unknown = JSON.parse(trimmed)
    if (Array.isArray(parsed)) {
      return parsed.filter(isA2UIMessage)
    }
    if (isA2UIMessage(parsed)) {
      return [parsed]
    }
  } catch {
    // Fall through to progressive JSONL / multi-object parsing
  }

  // Progressive JSONL parsing: skip malformed or incomplete trailing lines cleanly
  const messages: A2UIMessage[] = []
  const lines = trimmed.split(/\r?\n/)
  let buffer = ''

  for (const line of lines) {
    const piece = line.trim()
    if (!piece) continue

    // Try single line first when buffer is empty
    if (!buffer) {
      try {
        const obj: unknown = JSON.parse(piece)
        if (Array.isArray(obj)) {
          for (const item of obj) if (isA2UIMessage(item)) messages.push(item)
        } else if (isA2UIMessage(obj)) {
          messages.push(obj)
        }
        continue
      } catch {
        // Might be multi-line pretty-printed JSON or an incomplete streaming line
        if (piece.startsWith('{') || piece.startsWith('[')) {
          buffer = piece
        }
        continue
      }
    }

    // Accumulate multi-line JSON object
    buffer += '\n' + piece
    try {
      const obj: unknown = JSON.parse(buffer)
      if (Array.isArray(obj)) {
        for (const item of obj) if (isA2UIMessage(item)) messages.push(item)
      } else if (isA2UIMessage(obj)) {
        messages.push(obj)
      }
      buffer = ''
    } catch {
      // Keep buffering until closed; if EOF reached while incomplete, silently ignored
    }
  }

  return messages
}

const FENCE_OPEN_RE = /^```(?:a2ui|json\+a2ui)\s*$/i
const FENCE_CLOSE_RE = /^```\s*$/

/**
 * Parse a single A2UI message, an array of messages, a JSON/JSONL string, or
 * markdown containing ```` ```a2ui ```` / ```` ```json+a2ui ```` fences.
 * Never throws on malformed or streaming incomplete payloads.
 */
export function parseA2UI(
  input: string | A2UIMessage | A2UIMessage[] | A2UISurfaceState | A2UISurfaceState[],
): A2UISurfaceState[] {
  if (!input) return []

  // Already parsed surface state(s)
  if (Array.isArray(input)) {
    if (input.length === 0) return []
    const first = input[0]
    if (isPlainObject(first) && typeof first.surfaceId === 'string' && isPlainObject(first.components)) {
      return input as A2UISurfaceState[]
    }
    return applyA2UIMessages(input.filter(isA2UIMessage))
  }

  if (typeof input !== 'string') {
    if (
      isPlainObject(input) &&
      typeof (input as unknown as A2UISurfaceState).surfaceId === 'string' &&
      isPlainObject((input as unknown as A2UISurfaceState).components)
    ) {
      return [input as unknown as A2UISurfaceState]
    }
    return isA2UIMessage(input) ? applyA2UIMessages([input]) : []
  }

  // Check if input contains fenced ```a2ui / ```json+a2ui blocks
  const segments = extractA2UIBlocks(input)
  const a2uiSegments = segments.filter(
    (seg): seg is Extract<A2UISegment, { type: 'a2ui' }> => seg.type === 'a2ui',
  )
  if (a2uiSegments.length > 0) {
    const allMessages: A2UIMessage[] = []
    for (const seg of a2uiSegments) {
      allMessages.push(...parseRawJsonOrJsonl(seg.raw))
    }
    return applyA2UIMessages(allMessages)
  }

  return applyA2UIMessages(parseRawJsonOrJsonl(input))
}

/**
 * Split a markdown/text stream into ordered `markdown` and `a2ui` segments.
 * Detects:
 *  - Fenced ```` ```a2ui ```` and ```` ```json+a2ui ```` blocks (including unclosed trailing streaming fences)
 *  - Standalone raw JSONL A2UI message lines outside fences
 */
export function extractA2UIBlocks(markdown: string): A2UISegment[] {
  if (!markdown) return []

  const lines = markdown.split(/\r?\n/)
  const segments: A2UISegment[] = []

  let mdLines: string[] = []
  let inFence = false
  let fenceLines: string[] = []
  let rawA2uiLines: string[] = []

  const flushMarkdown = () => {
    if (mdLines.length === 0) return
    const content = mdLines.join('\n')
    if (content.trim().length > 0) {
      segments.push({ type: 'markdown', content })
    }
    mdLines = []
  }

  const flushRawA2UI = () => {
    if (rawA2uiLines.length === 0) return
    const raw = rawA2uiLines.join('\n')
    const surfaces = applyA2UIMessages(parseRawJsonOrJsonl(raw))
    if (surfaces.length > 0) {
      segments.push({ type: 'a2ui', raw, surfaces })
    } else {
      mdLines.push(...rawA2uiLines)
    }
    rawA2uiLines = []
  }

  for (const line of lines) {
    if (inFence) {
      if (FENCE_CLOSE_RE.test(line.trim())) {
        const raw = fenceLines.join('\n')
        const surfaces = applyA2UIMessages(parseRawJsonOrJsonl(raw))
        segments.push({ type: 'a2ui', raw, surfaces })
        fenceLines = []
        inFence = false
      } else {
        fenceLines.push(line)
      }
      continue
    }

    if (FENCE_OPEN_RE.test(line.trim())) {
      flushRawA2UI()
      flushMarkdown()
      inFence = true
      fenceLines = []
      continue
    }

    // Detect standalone raw JSONL A2UI envelope line
    const trimmed = line.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (isA2UIMessage(parsed)) {
          flushMarkdown()
          rawA2uiLines.push(line)
          continue
        }
      } catch {
        // Not a complete JSON object; treat as normal markdown unless already collecting raw A2UI
      }
    }

    if (rawA2uiLines.length > 0) {
      // Allow trailing partial JSON line while streaming raw JSONL
      if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
        rawA2uiLines.push(line)
        continue
      }
      flushRawA2UI()
    }

    mdLines.push(line)
  }

  // Handle unclosed trailing fence cleanly (streaming progressive rendering!)
  if (inFence) {
    const raw = fenceLines.join('\n')
    const surfaces = applyA2UIMessages(parseRawJsonOrJsonl(raw))
    if (surfaces.length > 0) {
      segments.push({ type: 'a2ui', raw, surfaces })
    }
  }

  flushRawA2UI()
  flushMarkdown()

  return segments
}

// ── Zero-Trust Action Resolution ─────────────────────────────────────────────

/**
 * Resolve ONLY the explicitly declared `action.event.context` (or v0.9 `action.context`)
 * paths from `dataModel`. Never exposes undeclared `dataModel` keys unless the
 * surface explicitly sets `sendDataModel: true`.
 */
export function resolveA2UIAction(
  action: A2UIAction,
  surfaceId: string,
  dataModel: Record<string, unknown>,
  options?: {
    sendDataModel?: boolean
    basePath?: string
    sourceComponentId?: string
    timestamp?: string
  },
): A2UIActionEvent {
  const spec = action.event ?? action
  const name = typeof spec.name === 'string' && spec.name ? spec.name : 'action'
  const rawContext = spec.context
  const context: Record<string, unknown> = {}

  if (Array.isArray(rawContext)) {
    // v0.8/v0.9 array of { key, value }
    for (const entry of rawContext) {
      if (!isPlainObject(entry) || typeof entry.key !== 'string') continue
      if (FORBIDDEN_SEGMENTS.has(entry.key)) continue
      context[entry.key] = resolveValue(entry.value, dataModel, options?.basePath)
    }
  } else if (isPlainObject(rawContext)) {
    // v1.0 object mapping key -> literal / @path / @call
    for (const key of Object.keys(rawContext)) {
      if (FORBIDDEN_SEGMENTS.has(key)) continue
      context[key] = resolveValue(rawContext[key], dataModel, options?.basePath)
    }
  }

  const event: A2UIActionEvent = {
    surfaceId,
    name,
    context,
    timestamp: options?.timestamp ?? new Date().toISOString(),
  }

  if (options?.sourceComponentId) {
    event.sourceComponentId = options.sourceComponentId
  }

  if (options?.sendDataModel) {
    event.dataModel = cloneSafe(dataModel)
  }

  return event
}

// ── Validation (`checks`) ────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface A2UIValidationResult {
  valid: boolean
  errors: string[]
}

/** Validate a single value against an array of A2UI `checks`. */
export function validateChecks(
  value: unknown,
  checks: A2UICheck[] | undefined,
  dataModel: Record<string, unknown> = {},
  basePath?: string,
): A2UIValidationResult {
  if (!checks || checks.length === 0) return { valid: true, errors: [] }
  const errors: string[] = []

  for (const check of checks) {
    const rule = (check.call ?? check.rule ?? check.type ?? '').trim()
    if (!rule) continue

    const argsMap = isPlainObject(check.args) ? check.args : {}
    const argsList = Array.isArray(check.args) ? check.args : []
    const param = (key: string, idx = 0) =>
      argsMap[key] !== undefined
        ? resolveValue(argsMap[key], dataModel, basePath)
        : argsList[idx] !== undefined
          ? resolveValue(argsList[idx], dataModel, basePath)
          : (check as unknown as Record<string, unknown>)[key] ?? check.value

    switch (rule) {
      case 'required': {
        const empty =
          value === undefined ||
          value === null ||
          value === false ||
          (typeof value === 'string' && value.trim() === '') ||
          (Array.isArray(value) && value.length === 0)
        if (empty) errors.push(check.message ?? 'This field is required')
        break
      }

      case 'minLength': {
        const min = toNumber(param('min') ?? param('length') ?? param('value'))
        const str = value == null ? '' : String(value)
        if (min !== null && str.length < min) {
          errors.push(check.message ?? `Must be at least ${min} characters`)
        }
        break
      }

      case 'maxLength': {
        const max = toNumber(param('max') ?? param('length') ?? param('value'))
        const str = value == null ? '' : String(value)
        if (max !== null && str.length > max) {
          errors.push(check.message ?? `Must be at most ${max} characters`)
        }
        break
      }

      case 'regex':
      case 'pattern': {
        const pat = param('pattern') ?? param('regex') ?? param('value')
        if (typeof pat === 'string' && pat.length > 0 && pat.length <= 256) {
          try {
            const re = new RegExp(pat)
            const str = value == null ? '' : String(value)
            if (str !== '' && !re.test(str)) {
              errors.push(check.message ?? 'Invalid format')
            }
          } catch {
            // Invalid regex supplied by untrusted agent; skip without crashing
          }
        }
        break
      }

      case 'min': {
        const min = toNumber(param('min') ?? param('value'))
        const num = toNumber(value)
        if (min !== null && (num === null || num < min)) {
          errors.push(check.message ?? `Must be at least ${min}`)
        }
        break
      }

      case 'max': {
        const max = toNumber(param('max') ?? param('value'))
        const num = toNumber(value)
        if (max !== null && (num === null || num > max)) {
          errors.push(check.message ?? `Must be at most ${max}`)
        }
        break
      }

      case 'email': {
        const str = value == null ? '' : String(value).trim()
        if (str !== '' && !EMAIL_RE.test(str)) {
          errors.push(check.message ?? 'Enter a valid email address')
        }
        break
      }

      default:
        break
    }
  }

  return { valid: errors.length === 0, errors }
}

/** Validate all components with `checks` in a surface against the current `dataModel`. */
export function validateSurface(
  surface: A2UISurfaceState,
  dataModel: Record<string, unknown>,
): { valid: boolean; fieldErrors: Record<string, string[]> } {
  const fieldErrors: Record<string, string[]> = {}
  let valid = true

  for (const node of Object.values(surface.components)) {
    if (!node.checks || node.checks.length === 0) continue
    const binding =
      node.props.value ?? node.props.text ?? node.props.selections ?? node.props.checked
    const currentValue = resolveValue(binding, dataModel)
    const res = validateChecks(currentValue, node.checks, dataModel)
    if (!res.valid) {
      valid = false
      fieldErrors[node.id] = res.errors
    }
  }

  return { valid, fieldErrors }
}

export { compileA2UIToJSX, type CompileA2UIToJSXOptions } from './codegen'
