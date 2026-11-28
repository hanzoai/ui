/**
 * @hanzo/ui/a2ui/codegen — Deterministic Google A2UI 1.0 -> @hanzo/ui TSX compiler.
 *
 * Pure TypeScript, zero React/DOM dependencies, SSR & Node safe.
 *
 * Compiles any validated `A2UISurfaceState` into clean, idiomatic, reviewable
 * React/TSX code using `@hanzo/ui` primitives (built on `@hanzo/gui` +
 * `@hanzo/design`), wiring `useState` for the `dataModel`, two-way handlers for
 * RFC 6901 `@path` bindings, and zero-trust `onAction` dispatch for declared
 * `action.event.context` keys only.
 */

import {
  extractBindingPath,
  isSafeImageUrl,
  joinPointer,
  resolveBoolean,
  resolveNumber,
  resolveString,
  resolveValue,
  type A2UIAction,
  type A2UIActionContextEntry,
  type A2UIComponentNode,
  type A2UISurfaceState,
} from './protocol'

const MAX_TREE_DEPTH = 48

export interface CompileA2UIToJSXOptions {
  /** Generated React component name (sanitized to a valid PascalCase identifier). */
  componentName?: string
}

// ── Safe Serialization & Sanitization Helpers ────────────────────────────────

function sanitizeComponentName(raw?: string): string {
  if (!raw || typeof raw !== 'string') return 'GeneratedSurface'
  const parts = raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'GeneratedSurface'
  const joined = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('')
  const safe = /^[A-Za-z]/.test(joined) ? joined : `Surface${joined}`
  return safe.replace(/[^A-Za-z0-9]/g, '') || 'GeneratedSurface'
}

/** Serialize any JS string literal safely (escapes </script>, quotes, newlines, U+2028/2029). */
function jsString(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/** Serialize an arbitrary JSON-safe value safely inside TSX source. */
function jsValue(value: unknown, indent = 0): string {
  const json = JSON.stringify(value ?? null, null, 2)
  const safe = (json ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  if (indent <= 0 || !safe.includes('\n')) return safe
  const pad = ' '.repeat(indent)
  return safe
    .split('\n')
    .map((line, i) => (i === 0 ? line : `${pad}${line}`))
    .join('\n')
}

/** Render a string expression safely inside JSX children (`{...}`). */
function jsxText(expr: string, isLiteral: boolean, literalValue?: string): string {
  if (isLiteral && literalValue !== undefined) {
    // Plain safe text when no JSX-special characters exist; otherwise JS string expression
    if (
      literalValue.length > 0 &&
      !/[{}`<>\\]/.test(literalValue) &&
      !/[\r\n]/.test(literalValue) &&
      literalValue.trim() === literalValue
    ) {
      return literalValue
    }
    return `{${jsString(literalValue)}}`
  }
  return `{${expr}}`
}

function isDynamicBinding(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const obj = v as Record<string, unknown>
  return '@path' in obj || 'path' in obj || '@call' in obj || 'call' in obj
}

function extractExplicitChildren(props: Record<string, unknown>): string[] {
  const out: string[] = []
  if (typeof props.child === 'string') out.push(props.child)
  const raw = props.children
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') out.push(item)
    }
  } else if (raw && typeof raw === 'object') {
    const explicit = (raw as Record<string, unknown>).explicitList
    if (Array.isArray(explicit)) {
      for (const item of explicit) {
        if (typeof item === 'string') out.push(item)
      }
    }
  }
  return out
}

function extractTemplateSpec(
  props: Record<string, unknown>,
): { componentId: string; path: string } | null {
  const raw = props.children
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const tpl = (raw as Record<string, unknown>).template
    if (tpl && typeof tpl === 'object') {
      const t = tpl as Record<string, unknown>
      const componentId =
        typeof t.componentId === 'string'
          ? t.componentId
          : typeof t.child === 'string'
            ? t.child
            : ''
      const path =
        typeof t.path === 'string'
          ? t.path
          : typeof t.dataBinding === 'string'
            ? t.dataBinding
            : ''
      if (componentId && path) return { componentId, path }
    }
  }
  if (props.template && typeof props.template === 'object') {
    const t = props.template as Record<string, unknown>
    const componentId = typeof t.componentId === 'string' ? t.componentId : ''
    const path =
      typeof t.path === 'string'
        ? t.path
        : typeof t.dataBinding === 'string'
          ? t.dataBinding
          : ''
    if (componentId && path) return { componentId, path }
  }
  return null
}

function resolveGapToken(raw: unknown, fallback: string): string {
  const map: Record<string, string> = {
    none: '$0',
    xs: '$1',
    sm: '$2',
    md: '$3',
    lg: '$4',
    xl: '$6',
  }
  if (typeof raw === 'string' && raw in map) return map[raw]!
  return fallback
}

// ── Compiler Context ─────────────────────────────────────────────────────────

interface CompilerContext {
  surface: A2UISurfaceState
  uiImports: Set<string>
  needsUseState: boolean
  needsGetPath: boolean
  needsSetPath: boolean
  needsAction: boolean
  modalStateVars: Array<{ varName: string; id: string }>
  tabStateVars: Array<{ varName: string; id: string; initial: string }>
}

function makeScopedPathExpr(rawPath: string, itemBaseVar?: string): string {
  if (!itemBaseVar || rawPath.startsWith('/')) {
    return jsString(rawPath)
  }
  const cleaned = rawPath.startsWith('./') ? rawPath.slice(2) : rawPath
  return `${itemBaseVar} + ${jsString(`/${cleaned}`)}`
}

function compileBindingExpr(
  ctx: CompilerContext,
  binding: unknown,
  fallback: string,
  itemBaseVar?: string,
  basePath?: string,
): { expr: string; isLiteral: boolean; literal?: string } {
  const path = extractBindingPath(binding, basePath)
  if (path) {
    ctx.needsGetPath = true
    const rawRel =
      binding && typeof binding === 'object'
        ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
        : undefined
    const pathExpr =
      itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
        ? makeScopedPathExpr(rawRel, itemBaseVar)
        : jsString(path)
    return {
      expr: `String(getPath(data, ${pathExpr}) ?? ${jsString(fallback)})`,
      isLiteral: false,
    }
  }
  const resolved = resolveString(binding ?? fallback, ctx.surface.dataModel, basePath)
  return { expr: jsString(resolved), isLiteral: true, literal: resolved }
}

function compileNumberBindingExpr(
  ctx: CompilerContext,
  binding: unknown,
  fallback: number,
  itemBaseVar?: string,
  basePath?: string,
): string {
  const path = extractBindingPath(binding, basePath)
  if (path) {
    ctx.needsGetPath = true
    const rawRel =
      binding && typeof binding === 'object'
        ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
        : undefined
    const pathExpr =
      itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
        ? makeScopedPathExpr(rawRel, itemBaseVar)
        : jsString(path)
    return `Number(getPath(data, ${pathExpr}) ?? ${fallback})`
  }
  const resolved = resolveNumber(binding, ctx.surface.dataModel, basePath) ?? fallback
  return String(resolved)
}

function compileBooleanBindingExpr(
  ctx: CompilerContext,
  binding: unknown,
  fallback: boolean,
  itemBaseVar?: string,
  basePath?: string,
): string {
  const path = extractBindingPath(binding, basePath)
  if (path) {
    ctx.needsGetPath = true
    const rawRel =
      binding && typeof binding === 'object'
        ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
        : undefined
    const pathExpr =
      itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
        ? makeScopedPathExpr(rawRel, itemBaseVar)
        : jsString(path)
    return `Boolean(getPath(data, ${pathExpr}) ?? ${fallback})`
  }
  return String(resolveBoolean(binding, ctx.surface.dataModel, basePath, fallback))
}

function compileActionHandler(
  ctx: CompilerContext,
  action: A2UIAction,
  sourceId: string,
  itemBaseVar?: string,
  basePath?: string,
): string {
  ctx.needsAction = true
  const spec = action.event ?? { name: action.name ?? 'action', context: action.context }
  const actionName = typeof spec.name === 'string' && spec.name ? spec.name : 'action'
  const rawContext = spec.context

  const contextEntries: Array<[string, string]> = []
  if (Array.isArray(rawContext)) {
    for (const entry of rawContext as A2UIActionContextEntry[]) {
      if (!entry || typeof entry.key !== 'string') continue
      const p = extractBindingPath(entry.value, basePath)
      if (p) {
        ctx.needsGetPath = true
        const rawRel =
          entry.value && typeof entry.value === 'object'
            ? (entry.value as Record<string, unknown>)['@path'] ??
              (entry.value as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(p)
        contextEntries.push([entry.key, `getPath(data, ${pathExpr})`])
      } else {
        const val = resolveValue(entry.value, ctx.surface.dataModel, basePath)
        contextEntries.push([entry.key, jsValue(val)])
      }
    }
  } else if (rawContext && typeof rawContext === 'object') {
    for (const [k, v] of Object.entries(rawContext)) {
      const p = extractBindingPath(v, basePath)
      if (p) {
        ctx.needsGetPath = true
        const rawRel =
          v && typeof v === 'object'
            ? (v as Record<string, unknown>)['@path'] ?? (v as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(p)
        contextEntries.push([k, `getPath(data, ${pathExpr})`])
      } else {
        const val = resolveValue(v, ctx.surface.dataModel, basePath)
        contextEntries.push([k, jsValue(val)])
      }
    }
  }

  const contextObj =
    contextEntries.length === 0
      ? '{}'
      : `{ ${contextEntries.map(([k, v]) => `${jsString(k)}: ${v}`).join(', ')} }`

  const dataModelProp = ctx.surface.sendDataModel ? ', dataModel: data' : ''

  return `() => onAction?.({ surfaceId: ${jsString(ctx.surface.surfaceId)}, name: ${jsString(actionName)}, context: ${contextObj}, timestamp: new Date().toISOString(), sourceComponentId: ${jsString(sourceId)}${dataModelProp} })`
}

// ── Node Compiler ────────────────────────────────────────────────────────────

function compileNode(
  ctx: CompilerContext,
  componentId: string,
  depth: number,
  indentLevel: number,
  visited: Set<string>,
  itemBaseVar?: string,
  basePath?: string,
): string {
  if (depth > MAX_TREE_DEPTH) return ''
  const node: A2UIComponentNode | undefined = ctx.surface.components[componentId]
  if (!node) return ''
  if (visited.has(componentId)) return ''
  const nextVisited = new Set(visited)
  nextVisited.add(componentId)

  const pad = '  '.repeat(indentLevel)
  const childPad = '  '.repeat(indentLevel + 1)

  const renderChildren = (ids: string[], nextIndent = indentLevel + 1): string[] =>
    ids
      .map((id) => compileNode(ctx, id, depth + 1, nextIndent, nextVisited, itemBaseVar, basePath))
      .filter(Boolean)

  switch (node.type) {
    case 'Card': {
      ctx.uiImports.add('Card')
      const title =
        node.props.title !== undefined
          ? compileBindingExpr(ctx, node.props.title, '', itemBaseVar, basePath)
          : null
      const subtitle =
        node.props.subtitle !== undefined
          ? compileBindingExpr(ctx, node.props.subtitle, '', itemBaseVar, basePath)
          : null
      const childIds = extractExplicitChildren(node.props)
      const children = renderChildren(childIds, indentLevel + 1)
      const headerLines: string[] = []
      if (title || subtitle) {
        ctx.uiImports.add('YStack')
        ctx.uiImports.add('Text')
        headerLines.push(`${childPad}<YStack gap="$1">`)
        if (title) {
          headerLines.push(
            `${childPad}  <Text fontSize="$4" fontWeight="600">${jsxText(title.expr, title.isLiteral, title.literal)}</Text>`,
          )
        }
        if (subtitle) {
          headerLines.push(
            `${childPad}  <Text fontSize="$2" color="$color10">${jsxText(subtitle.expr, subtitle.isLiteral, subtitle.literal)}</Text>`,
          )
        }
        headerLines.push(`${childPad}</YStack>`)
      }
      const body = [...headerLines, ...children]
      if (body.length === 0) return `${pad}<Card p="$4" gap="$3" />`
      return `${pad}<Card p="$4" gap="$3">\n${body.join('\n')}\n${pad}</Card>`
    }

    case 'Column': {
      ctx.uiImports.add('YStack')
      const gap = resolveGapToken(node.props.gap, '$3')
      const children = renderChildren(extractExplicitChildren(node.props), indentLevel + 1)
      if (children.length === 0) return `${pad}<YStack gap=${jsString(gap)} />`
      return `${pad}<YStack gap=${jsString(gap)}>\n${children.join('\n')}\n${pad}</YStack>`
    }

    case 'Row': {
      ctx.uiImports.add('XStack')
      const gap = resolveGapToken(node.props.gap, '$2')
      const wrap = node.props.wrap === false ? '' : ' flexWrap="wrap"'
      const children = renderChildren(extractExplicitChildren(node.props), indentLevel + 1)
      if (children.length === 0) return `${pad}<XStack gap=${jsString(gap)} items="center"${wrap} />`
      return `${pad}<XStack gap=${jsString(gap)} items="center"${wrap}>\n${children.join('\n')}\n${pad}</XStack>`
    }

    case 'List': {
      const horizontal = node.props.direction === 'horizontal'
      const stack = horizontal ? 'XStack' : 'YStack'
      ctx.uiImports.add(stack)
      const gap = resolveGapToken(node.props.gap, '$2')
      const tpl = extractTemplateSpec(node.props)
      if (tpl) {
        ctx.needsGetPath = true
        const listPath =
          basePath && !tpl.path.startsWith('/') ? joinPointer(basePath, tpl.path) : tpl.path
        const idxVar = `idx_${depth}`
        const baseVar = `itemPath_${depth}`
        const itemCode = compileNode(
          ctx,
          tpl.componentId,
          depth + 1,
          indentLevel + 2,
          nextVisited,
          baseVar,
          undefined,
        )
        return [
          `${pad}<${stack} gap=${jsString(gap)} role="list">`,
          `${childPad}{((getPath(data, ${jsString(listPath)}) as unknown[]) ?? []).map((_, ${idxVar}) => {`,
          `${childPad}  const ${baseVar} = ${jsString(listPath.replace(/\/+$/, ''))} + '/' + ${idxVar}`,
          `${childPad}  return (`,
          `${childPad}    <div key={${baseVar}} role="listitem">`,
          itemCode || `${childPad}      {null}`,
          `${childPad}    </div>`,
          `${childPad}  )`,
          `${childPad}})}`,
          `${pad}</${stack}>`,
        ].join('\n')
      }
      const children = renderChildren(extractExplicitChildren(node.props), indentLevel + 1)
      if (children.length === 0) return `${pad}<${stack} gap=${jsString(gap)} role="list" />`
      return `${pad}<${stack} gap=${jsString(gap)} role="list">\n${children.join('\n')}\n${pad}</${stack}>`
    }

    case 'Tabs': {
      ctx.uiImports.add('Tabs')
      ctx.needsUseState = true
      const rawTabs = Array.isArray(node.props.tabItems)
        ? node.props.tabItems
        : Array.isArray(node.props.tabs)
          ? node.props.tabs
          : []
      const tabs = rawTabs
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t, idx) => ({
          value: typeof t.value === 'string' ? t.value : `tab-${idx}`,
          label: resolveString(t.title ?? t.label ?? `Tab ${idx + 1}`, ctx.surface.dataModel, basePath),
          childId: typeof t.child === 'string' ? t.child : '',
        }))
      if (tabs.length === 0) return ''
      const varName = `tab_${ctx.tabStateVars.length}`
      ctx.tabStateVars.push({ varName, id: node.id, initial: tabs[0]!.value })
      const setVar = `set${varName.charAt(0).toUpperCase()}${varName.slice(1)}`
      const triggers = tabs
        .map(
          (t) =>
            `${childPad}  <Tabs.Tab value=${jsString(t.value)}>${jsxText(jsString(t.label), true, t.label)}</Tabs.Tab>`,
        )
        .join('\n')
      const contents = tabs
        .map((t) => {
          const body = t.childId
            ? compileNode(ctx, t.childId, depth + 1, indentLevel + 2, nextVisited, itemBaseVar, basePath)
            : ''
          return body
            ? `${childPad}<Tabs.Content value=${jsString(t.value)}>\n${body}\n${childPad}</Tabs.Content>`
            : `${childPad}<Tabs.Content value=${jsString(t.value)} />`
        })
        .join('\n')
      return [
        `${pad}<Tabs value={${varName}} onValueChange={${setVar}} orientation="horizontal" flexDirection="column" gap="$3">`,
        `${childPad}<Tabs.List>`,
        triggers,
        `${childPad}</Tabs.List>`,
        contents,
        `${pad}</Tabs>`,
      ].join('\n')
    }

    case 'Modal': {
      ctx.uiImports.add('Button')
      ctx.uiImports.add('Card')
      ctx.uiImports.add('YStack')
      ctx.uiImports.add('XStack')
      ctx.uiImports.add('Text')
      ctx.needsUseState = true
      const varName = `modalOpen_${ctx.modalStateVars.length}`
      ctx.modalStateVars.push({ varName, id: node.id })
      const setVar = `set${varName.charAt(0).toUpperCase()}${varName.slice(1)}`
      const title =
        node.props.title !== undefined
          ? resolveString(node.props.title, ctx.surface.dataModel, basePath)
          : 'Details'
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
      const triggerCode = triggerId
        ? compileNode(ctx, triggerId, depth + 1, indentLevel + 2, nextVisited, itemBaseVar, basePath)
        : `${childPad}  <Button variant="outline" onPress={() => ${setVar}(true)}>${jsxText(jsString(title), true, title)}</Button>`
      const contentCode = contentId
        ? compileNode(ctx, contentId, depth + 1, indentLevel + 3, nextVisited, itemBaseVar, basePath)
        : ''
      return [
        `${pad}<YStack gap="$2">`,
        `${childPad}<div onClick={() => ${setVar}(true)}>`,
        triggerCode,
        `${childPad}</div>`,
        `${childPad}{${varName} ? (`,
        `${childPad}  <Card p="$4" gap="$3" role="dialog" aria-modal="true">`,
        `${childPad}    <XStack justify="space-between" items="center">`,
        `${childPad}      <Text fontSize="$4" fontWeight="600">${jsxText(jsString(title), true, title)}</Text>`,
        `${childPad}      <Button variant="ghost" size="sm" onPress={() => ${setVar}(false)}>Close</Button>`,
        `${childPad}    </XStack>`,
        contentCode || `${childPad}    {null}`,
        `${childPad}  </Card>`,
        `${childPad}) : null}`,
        `${pad}</YStack>`,
      ].join('\n')
    }

    case 'Divider': {
      ctx.uiImports.add('Separator')
      const vertical = node.props.axis === 'vertical' || node.props.orientation === 'vertical'
      return vertical ? `${pad}<Separator vertical />` : `${pad}<Separator />`
    }

    case 'Text': {
      ctx.uiImports.add('Text')
      const hint = String(node.props.usageHint ?? node.props.variant ?? 'body')
      const binding = compileBindingExpr(ctx, node.props.text ?? node.props.value, '', itemBaseVar, basePath)
      const propsByHint: Record<string, string> = {
        h1: 'fontSize="$7" fontWeight="600"',
        h2: 'fontSize="$6" fontWeight="600"',
        h3: 'fontSize="$5" fontWeight="600"',
        h4: 'fontSize="$4" fontWeight="600"',
        h5: 'fontSize="$3" fontWeight="600"',
        body: 'fontSize="$3"',
        caption: 'fontSize="$2" color="$color10"',
        label: 'fontSize="$2" fontWeight="500" color="$color10"',
        code: 'fontFamily="$mono" fontSize="$2" bg="$color3" px="$2" py="$1" rounded="$2"',
      }
      const attrs = propsByHint[hint] ?? propsByHint.body
      return `${pad}<Text ${attrs}>${jsxText(binding.expr, binding.isLiteral, binding.literal)}</Text>`
    }

    case 'Image': {
      const urlBinding = node.props.url ?? node.props.src
      const rawUrl = resolveString(urlBinding ?? '', ctx.surface.dataModel, basePath)
      if (!isDynamicBinding(urlBinding) && !isSafeImageUrl(rawUrl)) {
        return `${pad}{/* Image omitted: unsafe URL */}`
      }
      const alt = resolveString(node.props.alt ?? node.props.description ?? '', ctx.surface.dataModel, basePath)
      const srcExpr = isDynamicBinding(urlBinding)
        ? `{${compileBindingExpr(ctx, urlBinding, '', itemBaseVar, basePath).expr}}`
        : jsString(rawUrl)
      return `${pad}<img src=${srcExpr} alt=${jsString(alt)} loading="lazy" referrerPolicy="no-referrer" style={{ maxWidth: '100%', borderRadius: 'var(--radius-md, 8px)', objectFit: 'cover' }} />`
    }

    case 'Icon': {
      ctx.uiImports.add('Text')
      const name = resolveString(node.props.name ?? node.props.icon ?? 'sparkles', ctx.surface.dataModel, basePath)
      return `${pad}<Text fontFamily="$mono" fontSize="$2" color="$color10" aria-hidden="true">${jsxText(jsString(name), true, name)}</Text>`
    }

    case 'Badge':
    case 'Tag': {
      ctx.uiImports.add('Badge')
      const binding = compileBindingExpr(
        ctx,
        node.props.text ?? node.props.label ?? node.props.value,
        '',
        itemBaseVar,
        basePath,
      )
      const variant = String(node.props.variant ?? node.props.tone ?? 'secondary')
      const mapped =
        variant === 'destructive' || variant === 'outline' || variant === 'secondary'
          ? variant
          : 'secondary'
      return `${pad}<Badge variant=${jsString(mapped)}>${jsxText(binding.expr, binding.isLiteral, binding.literal)}</Badge>`
    }

    case 'Progress': {
      ctx.uiImports.add('Progress')
      ctx.uiImports.add('YStack')
      const valExpr = compileNumberBindingExpr(ctx, node.props.value, 0, itemBaseVar, basePath)
      const max = resolveNumber(node.props.max, ctx.surface.dataModel, basePath)
      const pctExpr =
        max !== undefined && max > 0
          ? `Math.round(Math.max(0, Math.min(100, (${valExpr} / ${max}) * 100)))`
          : `Math.round(Math.max(0, Math.min(100, ${valExpr} <= 1 && ${valExpr} > 0 ? ${valExpr} * 100 : ${valExpr})))`
      const label =
        node.props.label !== undefined
          ? compileBindingExpr(ctx, node.props.label, '', itemBaseVar, basePath)
          : null
      if (label) {
        ctx.uiImports.add('XStack')
        ctx.uiImports.add('Text')
        return [
          `${pad}<YStack gap="$1" width="100%">`,
          `${childPad}<XStack justify="space-between">`,
          `${childPad}  <Text fontSize="$2" color="$color10">${jsxText(label.expr, label.isLiteral, label.literal)}</Text>`,
          `${childPad}  <Text fontFamily="$mono" fontSize="$2" color="$color10">{${pctExpr}}%</Text>`,
          `${childPad}</XStack>`,
          `${childPad}<Progress value={${pctExpr}} />`,
          `${pad}</YStack>`,
        ].join('\n')
      }
      return `${pad}<Progress value={${pctExpr}} />`
    }

    case 'Button': {
      ctx.uiImports.add('Button')
      const isPrimary = node.props.primary === true || node.props.variant === 'primary'
      const variant = isPrimary ? 'default' : String(node.props.variant ?? 'outline')
      const allowed = new Set(['default', 'secondary', 'outline', 'ghost', 'destructive'])
      const mappedVariant = allowed.has(variant) ? variant : 'outline'
      const childId = typeof node.props.child === 'string' ? node.props.child : undefined
      const label = compileBindingExpr(
        ctx,
        node.props.label ?? node.props.text ?? 'Action',
        'Action',
        itemBaseVar,
        basePath,
      )
      const action =
        node.props.action && typeof node.props.action === 'object'
          ? (node.props.action as A2UIAction)
          : undefined
      const onPressProp = action
        ? ` onPress={${compileActionHandler(ctx, action, node.id, itemBaseVar, basePath)}}`
        : ''
      if (childId) {
        const inner = compileNode(ctx, childId, depth + 1, indentLevel + 1, nextVisited, itemBaseVar, basePath)
        return `${pad}<Button variant=${jsString(mappedVariant)}${onPressProp}>\n${inner}\n${pad}</Button>`
      }
      return `${pad}<Button variant=${jsString(mappedVariant)}${onPressProp}>${jsxText(label.expr, label.isLiteral, label.literal)}</Button>`
    }

    case 'TextField': {
      ctx.uiImports.add('YStack')
      ctx.uiImports.add('Input')
      const binding = node.props.text ?? node.props.value
      const path = extractBindingPath(binding, basePath)
      const val = compileBindingExpr(ctx, binding, '', itemBaseVar, basePath)
      const label =
        node.props.label !== undefined
          ? compileBindingExpr(ctx, node.props.label, '', itemBaseVar, basePath)
          : null
      const placeholder =
        node.props.placeholder !== undefined
          ? resolveString(node.props.placeholder, ctx.surface.dataModel, basePath)
          : undefined
      if (label) ctx.uiImports.add('Label')
      let onChangeAttr = ''
      if (path) {
        ctx.needsSetPath = true
        const rawRel =
          binding && typeof binding === 'object'
            ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(path)
        onChangeAttr = ` onChangeText={(next) => setData((prev) => setPath(prev, ${pathExpr}, next))}`
      }
      const placeholderAttr = placeholder ? ` placeholder=${jsString(placeholder)}` : ''
      const valueAttr = val.isLiteral ? ` defaultValue=${val.expr}` : ` value={${val.expr}}`
      const lines = [`${pad}<YStack gap="$1" width="100%">`]
      if (label) {
        lines.push(`${childPad}<Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`)
      }
      lines.push(`${childPad}<Input${valueAttr}${placeholderAttr}${onChangeAttr} />`)
      lines.push(`${pad}</YStack>`)
      return lines.join('\n')
    }

    case 'DateTimeInput': {
      ctx.uiImports.add('YStack')
      const binding = node.props.value
      const path = extractBindingPath(binding, basePath)
      const val = compileBindingExpr(ctx, binding, '', itemBaseVar, basePath)
      const enableDate = resolveBoolean(node.props.enableDate, ctx.surface.dataModel, basePath, true)
      const enableTime = resolveBoolean(node.props.enableTime, ctx.surface.dataModel, basePath, false)
      const inputType = enableDate && enableTime ? 'datetime-local' : enableTime ? 'time' : 'date'
      const label =
        node.props.label !== undefined
          ? compileBindingExpr(ctx, node.props.label, '', itemBaseVar, basePath)
          : null
      if (label) ctx.uiImports.add('Label')
      let onChangeAttr = ''
      if (path) {
        ctx.needsSetPath = true
        const rawRel =
          binding && typeof binding === 'object'
            ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(path)
        onChangeAttr = ` onChange={(e) => setData((prev) => setPath(prev, ${pathExpr}, e.target.value))}`
      }
      const valueAttr = val.isLiteral ? ` defaultValue=${val.expr}` : ` value={${val.expr}}`
      const lines = [`${pad}<YStack gap="$1" width="100%">`]
      if (label) {
        lines.push(`${childPad}<Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`)
      }
      lines.push(
        `${childPad}<input type=${jsString(inputType)}${valueAttr}${onChangeAttr} style={{ padding: '0.45rem 0.75rem', borderRadius: 'var(--radius-sm, 6px)', border: '1px solid var(--border-control)', background: 'var(--background)', color: 'var(--foreground)' }} />`,
      )
      lines.push(`${pad}</YStack>`)
      return lines.join('\n')
    }

    case 'CheckBox':
    case 'Checkbox': {
      ctx.uiImports.add('XStack')
      ctx.uiImports.add('Checkbox')
      ctx.uiImports.add('Label')
      const binding = node.props.value ?? node.props.checked
      const path = extractBindingPath(binding, basePath)
      const checkedExpr = compileBooleanBindingExpr(ctx, binding, false, itemBaseVar, basePath)
      const label = compileBindingExpr(ctx, node.props.label ?? '', '', itemBaseVar, basePath)
      let onChangeAttr = ''
      if (path) {
        ctx.needsSetPath = true
        const rawRel =
          binding && typeof binding === 'object'
            ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(path)
        onChangeAttr = ` onCheckedChange={(next) => setData((prev) => setPath(prev, ${pathExpr}, Boolean(next)))}`
      }
      return [
        `${pad}<XStack items="center" gap="$2">`,
        `${childPad}<Checkbox checked={${checkedExpr}}${onChangeAttr} />`,
        `${childPad}<Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`,
        `${pad}</XStack>`,
      ].join('\n')
    }

    case 'Switch': {
      ctx.uiImports.add('XStack')
      ctx.uiImports.add('Switch')
      ctx.uiImports.add('Label')
      const binding = node.props.value ?? node.props.checked
      const path = extractBindingPath(binding, basePath)
      const checkedExpr = compileBooleanBindingExpr(ctx, binding, false, itemBaseVar, basePath)
      const label = compileBindingExpr(ctx, node.props.label ?? '', '', itemBaseVar, basePath)
      let onChangeAttr = ''
      if (path) {
        ctx.needsSetPath = true
        const rawRel =
          binding && typeof binding === 'object'
            ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(path)
        onChangeAttr = ` onCheckedChange={(next) => setData((prev) => setPath(prev, ${pathExpr}, Boolean(next)))}`
      }
      return [
        `${pad}<XStack items="center" gap="$2">`,
        `${childPad}<Switch checked={${checkedExpr}}${onChangeAttr} />`,
        `${childPad}<Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`,
        `${pad}</XStack>`,
      ].join('\n')
    }

    case 'ChoicePicker':
    case 'MultipleChoice': {
      ctx.uiImports.add('YStack')
      ctx.uiImports.add('XStack')
      ctx.uiImports.add('Button')
      const binding = node.props.selections ?? node.props.value
      const path = extractBindingPath(binding, basePath)
      const maxAllowed = resolveNumber(node.props.maxAllowedSelections, ctx.surface.dataModel, basePath)
      const isMultiple =
        node.props.selectionMode === 'multiple' ||
        node.props.variant === 'multipleSelection' ||
        node.props.variant === 'chips' ||
        (maxAllowed !== undefined && maxAllowed > 1) ||
        (node.type === 'MultipleChoice' && maxAllowed !== 1 && node.props.selectionMode !== 'single')

      const rawOptions = Array.isArray(node.props.options) ? node.props.options : []
      const options = rawOptions
        .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === 'object'))
        .map((o) => ({
          value: String(resolveValue(o.value, ctx.surface.dataModel, basePath) ?? ''),
          label: resolveString(o.label ?? o.value ?? '', ctx.surface.dataModel, basePath),
        }))
      const label =
        node.props.label !== undefined
          ? compileBindingExpr(ctx, node.props.label, '', itemBaseVar, basePath)
          : null
      if (label) ctx.uiImports.add('Label')
      if (path) {
        ctx.needsGetPath = true
        ctx.needsSetPath = true
      }
      const rawRel =
        binding && typeof binding === 'object'
          ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
          : undefined
      const pathExpr =
        path && itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
          ? makeScopedPathExpr(rawRel, itemBaseVar)
          : path
            ? jsString(path)
            : null

      const lines = [`${pad}<YStack gap="$2">`]
      if (label) {
        lines.push(`${childPad}<Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`)
      }
      lines.push(`${childPad}<XStack flexWrap="wrap" gap="$2">`)
      for (const opt of options) {
        const selectedExpr = pathExpr
          ? isMultiple
            ? `Array.isArray(getPath(data, ${pathExpr})) && (getPath(data, ${pathExpr}) as string[]).includes(${jsString(opt.value)})`
            : `getPath(data, ${pathExpr}) === ${jsString(opt.value)}`
          : 'false'
        const onPressExpr = pathExpr
          ? isMultiple
            ? `() => setData((prev) => { const cur = (getPath(prev, ${pathExpr}) as string[] | undefined) ?? []; const next = cur.includes(${jsString(opt.value)}) ? cur.filter((x) => x !== ${jsString(opt.value)}) : [...cur, ${jsString(opt.value)}]; return setPath(prev, ${pathExpr}, next) })`
            : `() => setData((prev) => setPath(prev, ${pathExpr}, ${jsString(opt.value)}))`
          : undefined
        lines.push(
          `${childPad}  <Button size="sm" variant={${selectedExpr} ? 'secondary' : 'outline'}${onPressExpr ? ` onPress={${onPressExpr}}` : ''}>${jsxText(jsString(opt.label), true, opt.label)}</Button>`,
        )
      }
      lines.push(`${childPad}</XStack>`)
      lines.push(`${pad}</YStack>`)
      return lines.join('\n')
    }

    case 'Slider': {
      ctx.uiImports.add('YStack')
      ctx.uiImports.add('XStack')
      ctx.uiImports.add('Slider')
      ctx.uiImports.add('Text')
      const min = resolveNumber(node.props.min ?? node.props.minValue, ctx.surface.dataModel, basePath) ?? 0
      const max = resolveNumber(node.props.max ?? node.props.maxValue, ctx.surface.dataModel, basePath) ?? 100
      const step = resolveNumber(node.props.step, ctx.surface.dataModel, basePath) ?? 1
      const binding = node.props.value
      const path = extractBindingPath(binding, basePath)
      const valExpr = compileNumberBindingExpr(ctx, binding, min, itemBaseVar, basePath)
      const unit = node.props.unit !== undefined ? resolveString(node.props.unit, ctx.surface.dataModel, basePath) : ''
      const label =
        node.props.label !== undefined
          ? compileBindingExpr(ctx, node.props.label, '', itemBaseVar, basePath)
          : null
      if (label) ctx.uiImports.add('Label')
      let onChangeAttr = ''
      if (path) {
        ctx.needsSetPath = true
        const rawRel =
          binding && typeof binding === 'object'
            ? (binding as Record<string, unknown>)['@path'] ?? (binding as Record<string, unknown>).path
            : undefined
        const pathExpr =
          itemBaseVar && typeof rawRel === 'string' && !rawRel.startsWith('/')
            ? makeScopedPathExpr(rawRel, itemBaseVar)
            : jsString(path)
        onChangeAttr = ` onValueChange={([next]) => { if (next !== undefined) setData((prev) => setPath(prev, ${pathExpr}, next)) }}`
      }
      const lines = [
        `${pad}<YStack gap="$1" width="100%">`,
        `${childPad}<XStack justify="space-between" items="center">`,
        label
          ? `${childPad}  <Label>${jsxText(label.expr, label.isLiteral, label.literal)}</Label>`
          : `${childPad}  <span />`,
        `${childPad}  <Text fontFamily="$mono" fontSize="$2" color="$color10">{${valExpr}}${unit ? jsxText(jsString(unit), true, unit) : ''}</Text>`,
        `${childPad}</XStack>`,
        `${childPad}<Slider min={${min}} max={${max}} step={${step}} value={[${valExpr}]}${onChangeAttr} />`,
        `${pad}</YStack>`,
      ]
      return lines.join('\n')
    }

    default:
      return `${pad}{/* Custom A2UI component: ${node.type.replace(/\*\//g, '*\\/')} (${node.id.replace(/\*\//g, '*\\/')}) */}`
  }
}

// ── Main Compiler Entrypoint ─────────────────────────────────────────────────

/**
 * Deterministically compile a validated A2UI 1.0 `A2UISurfaceState` into clean,
 * idiomatic, reviewable `@hanzo/ui` React/TSX component source code.
 */
export function compileA2UIToJSX(
  surface: A2UISurfaceState,
  opts?: CompileA2UIToJSXOptions,
): string {
  const componentName = sanitizeComponentName(opts?.componentName ?? surface.surfaceId)
  const ctx: CompilerContext = {
    surface,
    uiImports: new Set<string>(),
    needsUseState: false,
    needsGetPath: false,
    needsSetPath: false,
    needsAction: false,
    modalStateVars: [],
    tabStateVars: [],
  }

  const rootCode =
    surface.rootId && surface.components[surface.rootId]
      ? compileNode(ctx, surface.rootId, 0, 2, new Set<string>())
      : '    null'

  const hasDataModel =
    ctx.needsGetPath || ctx.needsSetPath || Object.keys(surface.dataModel).length > 0
  if (hasDataModel) ctx.needsUseState = true

  const lines: string[] = []
  lines.push(`'use client'`)
  lines.push('')

  if (ctx.needsUseState) {
    lines.push(`import { useState } from 'react'`)
  }

  const sortedUiImports = [...ctx.uiImports].sort()
  if (sortedUiImports.length > 0) {
    lines.push(`import { ${sortedUiImports.join(', ')} } from '@hanzo/ui'`)
  }

  const protoImports: string[] = []
  if (ctx.needsGetPath) protoImports.push('getPointer as getPath')
  if (ctx.needsSetPath) protoImports.push('setPointer as setPath')
  if (ctx.needsAction) protoImports.push('type A2UIActionEvent')
  if (protoImports.length > 0) {
    lines.push(`import { ${protoImports.join(', ')} } from '@hanzo/ui/a2ui/protocol'`)
  }

  lines.push('')

  const propsSignature = ctx.needsAction
    ? `{ onAction }: { onAction?: (event: A2UIActionEvent) => void }`
    : ''

  lines.push(`export function ${componentName}(${propsSignature}) {`)

  if (hasDataModel) {
    const initialJson = jsValue(surface.dataModel, 2)
    lines.push(`  const [data, setData] = useState<Record<string, unknown>>(${initialJson})`)
  }
  for (const t of ctx.tabStateVars) {
    const setVar = `set${t.varName.charAt(0).toUpperCase()}${t.varName.slice(1)}`
    lines.push(`  const [${t.varName}, ${setVar}] = useState(${jsString(t.initial)})`)
  }
  for (const m of ctx.modalStateVars) {
    const setVar = `set${m.varName.charAt(0).toUpperCase()}${m.varName.slice(1)}`
    lines.push(`  const [${m.varName}, ${setVar}] = useState(false)`)
  }

  lines.push('')
  lines.push('  return (')
  lines.push(rootCode)
  lines.push('  )')
  lines.push('}')
  lines.push('')

  return lines.join('\n')
}
