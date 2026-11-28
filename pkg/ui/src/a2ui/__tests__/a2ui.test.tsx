// @vitest-environment jsdom

import * as React from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  A2UISurface,
  A2UIWorkbench,
  A2UI_CATALOG_DESCRIPTION,
  HANZO_A2UI_CATALOG_ID,
  HANZO_A2UI_SYSTEM_PROMPT,
  compileA2UIToJSX,
  deletePointer,
  extractA2UIBlocks,
  formatA2UIActionMessage,
  getPointer,
  isSafeImageUrl,
  parseA2UI,
  resolveA2UIAction,
  resolveValue,
  setPointer,
  validateChecks,
  type A2UIActionEvent,
  type A2UIComponentRenderProps,
  type A2UIMessage,
} from '../index'
import { compileA2UIToJSX as compileFromProtocol } from '../protocol'

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

let host: HTMLDivElement
let root: Root

function mount(node: React.ReactNode) {
  act(() => {
    root.render(node)
  })
}

function setNativeInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto =
    input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  setter?.call(input, value)
  act(() => {
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

// ── 1. RFC 6901 JSON Pointer & Prototype Pollution Guard ─────────────────────

describe('RFC 6901 JSON Pointer engine', () => {
  it('resolves nested paths, array indices, and ~1 / ~0 escapes', () => {
    const model = {
      'a/b': { 'c~d': ['zero', 'one'] },
      nested: { count: 42 },
    }
    expect(getPointer(model, '/a~1b/c~0d/1')).toBe('one')
    expect(getPointer(model, '/nested/count')).toBe(42)
    expect(getPointer(model, '/')).toEqual(model)
    expect(getPointer(model, 'count', '/nested')).toBe(42)
    expect(getPointer(model, './count', '/nested')).toBe(42)
  })

  it('immutably updates nested objects and arrays without mutating input', () => {
    const initial = { booking: { date: '2026-12-01', guests: 2 }, tags: ['a', 'b'] }
    const next = setPointer(initial, '/booking/date', '2026-12-05')
    expect(next.booking).toEqual({ date: '2026-12-05', guests: 2 })
    expect(initial.booking.date).toBe('2026-12-01')

    const appended = setPointer(next, '/tags/-', 'c')
    expect(appended.tags).toEqual(['a', 'b', 'c'])
    expect(next.tags).toEqual(['a', 'b'])

    const removed = deletePointer(appended, '/tags/1')
    expect(removed.tags).toEqual(['a', 'c'])
  })

  it('blocks prototype pollution vectors (__proto__, constructor, prototype)', () => {
    const initial: Record<string, unknown> = { ok: true }
    const r1 = setPointer(initial, '/__proto__/polluted', 'yes')
    const r2 = setPointer(initial, '/constructor/prototype/polluted', 'yes')
    const r3 = setPointer(initial, '/prototype/polluted', 'yes')

    expect(r1).toBe(initial)
    expect(r2).toBe(initial)
    expect(r3).toBe(initial)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(getPointer(initial, '/__proto__')).toBeUndefined()
    expect(getPointer(initial, '/toString')).toBeUndefined()
  })
})

// ── 2. Protocol Parsing: v1.0, v0.9 Compat, Streaming Partial JSONL ──────────

describe('A2UI protocol parser & extractor', () => {
  it('parses v1.0 createSurface inline + updateComponents + updateDataModel + deleteSurface', () => {
    const messages: A2UIMessage[] = [
      {
        version: 'v1.0',
        createSurface: {
          surfaceId: 's1',
          catalogId: HANZO_A2UI_CATALOG_ID,
          root: 'root',
          components: [{ id: 'root', component: 'Text', text: { '@path': '/title' } }],
          dataModel: { title: 'Initial' },
        },
      },
      {
        version: 'v1.0',
        updateComponents: {
          surfaceId: 's1',
          components: [{ id: 'badge', component: 'Badge', text: 'Live' }],
        },
      },
      {
        version: 'v1.0',
        updateDataModel: {
          surfaceId: 's1',
          path: '/title',
          value: 'Updated',
          op: 'replace',
        },
      },
      {
        version: 'v1.0',
        createSurface: {
          surfaceId: 'ephemeral',
          root: 'e1',
          components: [{ id: 'e1', component: 'Text', text: 'Temp' }],
        },
      },
      {
        version: 'v1.0',
        deleteSurface: { surfaceId: 'ephemeral' },
      },
    ]

    const surfaces = parseA2UI(messages)
    expect(surfaces).toHaveLength(1)
    expect(surfaces[0]!.surfaceId).toBe('s1')
    expect(surfaces[0]!.dataModel.title).toBe('Updated')
    expect(Object.keys(surfaces[0]!.components)).toEqual(['root', 'badge'])
  })

  it('supports v0.9 surfaceUpdate, dataModelUpdate (contents array), beginRendering & nested component wrappers', () => {
    const jsonl = [
      JSON.stringify({
        surfaceUpdate: {
          surfaceId: 'legacy',
          components: [
            { id: 'c1', component: { Card: { child: 't1' } } },
            { id: 't1', component: { Text: { text: { path: '/user/name' }, usageHint: 'h2' } } },
          ],
        },
      }),
      JSON.stringify({
        dataModelUpdate: {
          surfaceId: 'legacy',
          path: '/user',
          contents: [
            { key: 'name', valueString: 'Ada Lovelace' },
            { key: 'seats', valueNumber: 3 },
            { key: 'vip', valueBoolean: true },
            { key: 'meta', valueMap: [{ key: 'tier', valueString: 'pro' }] },
          ],
        },
      }),
      JSON.stringify({
        beginRendering: {
          surfaceId: 'legacy',
          root: 'c1',
          catalogId: 'https://a2ui.org/specification/v0_9/standard_catalog_definition.json',
        },
      }),
    ].join('\n')

    const surfaces = parseA2UI(jsonl)
    expect(surfaces).toHaveLength(1)
    const s = surfaces[0]!
    expect(s.rootId).toBe('c1')
    expect(s.components.c1?.type).toBe('Card')
    expect(s.components.t1?.type).toBe('Text')
    expect(s.dataModel).toEqual({
      user: { name: 'Ada Lovelace', seats: 3, vip: true, meta: { tier: 'pro' } },
    })
  })

  it('gracefully skips trailing incomplete JSONL line during live streaming', () => {
    const partialStream = [
      JSON.stringify({
        version: 'v1.0',
        createSurface: {
          surfaceId: 'stream-1',
          root: 'root',
          components: [{ id: 'root', component: 'Text', text: 'Loaded' }],
        },
      }),
      '{"version":"v1.0","updateDataModel":{"surfaceId":"stream-1","path":"/x","val',
    ].join('\n')

    const surfaces = parseA2UI(partialStream)
    expect(surfaces).toHaveLength(1)
    expect(surfaces[0]!.components.root?.props.text).toBe('Loaded')
  })

  it('extractA2UIBlocks splits prose markdown and fenced a2ui / json+a2ui blocks', () => {
    const md = [
      'Here is your booking card:',
      '',
      '```a2ui',
      JSON.stringify({
        version: 'v1.0',
        createSurface: {
          surfaceId: 'b1',
          root: 'root',
          components: [{ id: 'root', component: 'Text', text: 'Flight SFO -> NYC' }],
        },
      }),
      '```',
      '',
      'Let me know if you want changes.',
      '',
      '```json+a2ui',
      JSON.stringify({
        version: 'v1.0',
        createSurface: {
          surfaceId: 'b2',
          root: 'root',
          components: [{ id: 'root', component: 'Badge', text: 'Confirmed' }],
        },
      }),
      '```',
    ].join('\n')

    const segments = extractA2UIBlocks(md)
    expect(segments.map((s) => s.type)).toEqual(['markdown', 'a2ui', 'markdown', 'a2ui'])
    expect(segments[1]!.type === 'a2ui' && segments[1]!.surfaces[0]!.surfaceId).toBe('b1')
    expect(segments[3]!.type === 'a2ui' && segments[3]!.surfaces[0]!.surfaceId).toBe('b2')
  })
})

// ── 3. Computed `@call` Functions & Validation Checks ────────────────────────

describe('@call computed functions and checks validation', () => {
  const model = {
    price: 129.5,
    qty: 3,
    tags: ['gpu', 'h100', 'nvlink'],
    date: '2026-11-28T12:00:00Z',
    active: true,
    empty: '',
    label: 'Hanzo Cloud',
  }

  it('evaluates allowlisted built-in functions safely with zero eval', () => {
    expect(resolveValue({ '@call': { name: 'formatCurrency', args: [{ '@path': '/price' }, 'USD', 'en-US'] } }, model)).toBe('$129.50')
    expect(resolveValue({ '@call': { name: 'formatNumber', args: [1234.567, 1, 'en-US'] } }, model)).toBe('1,234.6')
    expect(String(resolveValue({ '@call': { name: 'formatDate', args: [{ '@path': '/date' }, 'medium', 'en-US'] } }, model))).toContain('2026')
    expect(resolveValue({ '@call': { name: 'join', args: [{ '@path': '/tags' }, ' · '] } }, model)).toBe('gpu · h100 · nvlink')
    expect(resolveValue({ '@call': { name: 'concat', args: ['Cluster: ', { '@path': '/label' }] } }, model)).toBe('Cluster: Hanzo Cloud')
    expect(resolveValue({ '@call': { name: 'coalesce', args: [{ '@path': '/empty' }, null, 'Fallback'] } }, model)).toBe('Fallback')
    expect(resolveValue({ '@call': { name: 'not', args: [{ '@path': '/active' }] } }, model)).toBe(false)
    expect(resolveValue({ '@call': { name: 'eq', args: [{ '@path': '/qty' }, 3] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'neq', args: [{ '@path': '/qty' }, 4] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'gt', args: [{ '@path': '/qty' }, 2] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'gte', args: [{ '@path': '/qty' }, 3] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'lt', args: [{ '@path': '/qty' }, 5] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'lte', args: [{ '@path': '/qty' }, 3] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'and', args: [true, { '@path': '/active' }] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'or', args: [false, { '@path': '/active' }] } }, model)).toBe(true)
    expect(resolveValue({ '@call': { name: 'if', args: [{ '@path': '/active' }, 'Online', 'Offline'] } }, model)).toBe('Online')
    expect(resolveValue({ '@call': { name: 'len', args: [{ '@path': '/tags' }] } }, model)).toBe(3)
    expect(resolveValue({ '@call': { name: 'upper', args: [{ '@path': '/label' }] } }, model)).toBe('HANZO CLOUD')
    expect(resolveValue({ '@call': { name: 'lower', args: [{ '@path': '/label' }] } }, model)).toBe('hanzo cloud')

    // Disallowed / unknown function returns undefined safely
    expect(resolveValue({ '@call': { name: 'eval', args: ['1+1'] } }, model)).toBeUndefined()
  })

  it('validates required, minLength, maxLength, regex, min, max, and email checks', () => {
    expect(validateChecks('', [{ call: 'required', message: 'Required!' }]).valid).toBe(false)
    expect(validateChecks('ab', [{ call: 'minLength', min: 3 }]).valid).toBe(false)
    expect(validateChecks('abcdef', [{ call: 'maxLength', max: 4 }]).valid).toBe(false)
    expect(validateChecks('abc', [{ call: 'regex', pattern: '^[0-9]+$' }]).valid).toBe(false)
    expect(validateChecks(5, [{ call: 'min', min: 10 }]).valid).toBe(false)
    expect(validateChecks(25, [{ call: 'max', max: 20 }]).valid).toBe(false)
    expect(validateChecks('not-an-email', [{ call: 'email' }]).valid).toBe(false)
    expect(validateChecks('ada@hanzo.ai', [{ call: 'email' }]).valid).toBe(true)
  })

  it('sanitizes Image URLs strictly', () => {
    expect(isSafeImageUrl('https://hanzo.ai/logo.png')).toBe(true)
    expect(isSafeImageUrl('http://localhost:3000/a.png')).toBe(true)
    expect(isSafeImageUrl('data:image/png;base64,AAAA')).toBe(true)
    expect(isSafeImageUrl('/assets/pic.webp')).toBe(true)
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeImageUrl('  javascript:alert(1)')).toBe(false)
    expect(isSafeImageUrl('vbscript:msgbox(1)')).toBe(false)
    expect(isSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeImageUrl('data:image/svg+xml,<svg onload=alert(1)>')).toBe(false)
    expect(isSafeImageUrl('//evil.example/x.png')).toBe(false)
  })
})

// ── 4. Zero-Trust Action Resolution ──────────────────────────────────────────

describe('Zero-trust action resolution', () => {
  it('emits ONLY explicitly declared context keys and never leaks private dataModel fields', () => {
    const model = {
      booking: { date: '2026-12-20', guests: 4 },
      secretApiKey: 'sk-super-secret-never-leak',
      internalNotes: 'private-user-draft',
    }

    const event = resolveA2UIAction(
      {
        event: {
          name: 'confirm_booking',
          context: {
            date: { '@path': '/booking/date' },
            guests: { '@path': '/booking/guests' },
          },
        },
      },
      'booking-1',
      model,
    )

    expect(event.surfaceId).toBe('booking-1')
    expect(event.name).toBe('confirm_booking')
    expect(event.context).toEqual({ date: '2026-12-20', guests: 4 })
    expect(event.dataModel).toBeUndefined()
    expect(JSON.stringify(event)).not.toContain('sk-super-secret-never-leak')
    expect(JSON.stringify(event)).not.toContain('private-user-draft')

    const withFull = resolveA2UIAction(
      { event: { name: 'confirm_booking', context: { date: { '@path': '/booking/date' } } } },
      'booking-1',
      model,
      { sendDataModel: true },
    )
    expect(withFull.dataModel).toEqual(model)
  })
})

// ── 5. Interactive Component Rendering & User Flows ──────────────────────────

describe('A2UISurface interactive rendering', () => {
  it('renders a complete interactive form, updates two-way bindings, validates, and dispatches zero-trust onAction', () => {
    const onAction = vi.fn<(ev: A2UIActionEvent) => void>()

    const payload: A2UIMessage = {
      version: 'v1.0',
      createSurface: {
        surfaceId: 'deploy-form',
        root: 'root',
        dataModel: {
          form: {
            serviceName: '',
            deployDate: '2026-12-01',
            enableAutoscaling: false,
            zeroDowntime: true,
            region: 'us-west',
            tags: ['gpu'],
            replicas: 2,
          },
          privateToken: 'DO_NOT_LEAK',
        },
        components: [
          {
            id: 'root',
            component: 'Card',
            title: 'Deploy Service',
            subtitle: 'Configure your Hanzo Cloud deployment',
            children: ['fields', 'actions'],
          },
          {
            id: 'fields',
            component: 'Column',
            children: ['nameField', 'dateField', 'autoCheck', 'zdSwitch', 'regionPick', 'tagPick', 'replicaSlider'],
          },
          {
            id: 'nameField',
            component: 'TextField',
            label: 'Service Name',
            value: { '@path': '/form/serviceName' },
            checks: [{ call: 'required', message: 'Service name is required' }],
          },
          {
            id: 'dateField',
            component: 'DateTimeInput',
            label: 'Launch Date',
            enableDate: true,
            enableTime: false,
            value: { '@path': '/form/deployDate' },
          },
          {
            id: 'autoCheck',
            component: 'CheckBox',
            label: 'Enable autoscaling',
            value: { '@path': '/form/enableAutoscaling' },
          },
          {
            id: 'zdSwitch',
            component: 'Switch',
            label: 'Zero-downtime rollout',
            value: { '@path': '/form/zeroDowntime' },
          },
          {
            id: 'regionPick',
            component: 'ChoicePicker',
            label: 'Region',
            selectionMode: 'single',
            value: { '@path': '/form/region' },
            options: [
              { label: 'US West', value: 'us-west' },
              { label: 'EU Central', value: 'eu-central' },
            ],
          },
          {
            id: 'tagPick',
            component: 'ChoicePicker',
            label: 'Tags',
            selectionMode: 'multiple',
            maxAllowedSelections: 2,
            selections: { '@path': '/form/tags' },
            options: [
              { label: 'GPU', value: 'gpu' },
              { label: 'Edge', value: 'edge' },
              { label: 'HIPAA', value: 'hipaa' },
            ],
          },
          {
            id: 'replicaSlider',
            component: 'Slider',
            label: 'Replicas',
            min: 1,
            max: 10,
            step: 1,
            value: { '@path': '/form/replicas' },
          },
          {
            id: 'actions',
            component: 'Row',
            children: ['cancelBtn', 'submitBtn'],
          },
          {
            id: 'cancelBtn',
            component: 'Button',
            label: 'Cancel',
            action: { skipValidation: true, event: { name: 'cancel' } },
          },
          {
            id: 'submitBtn',
            component: 'Button',
            label: 'Deploy',
            primary: true,
            action: {
              event: {
                name: 'deploy_service',
                context: {
                  serviceName: { '@path': '/form/serviceName' },
                  deployDate: { '@path': '/form/deployDate' },
                  enableAutoscaling: { '@path': '/form/enableAutoscaling' },
                  zeroDowntime: { '@path': '/form/zeroDowntime' },
                  region: { '@path': '/form/region' },
                  tags: { '@path': '/form/tags' },
                  replicas: { '@path': '/form/replicas' },
                },
              },
            },
          },
        ],
      },
    }

    mount(<A2UISurface payload={payload} onAction={onAction} />)

    // Outline restraint check: Cancel defaults to outline, Deploy is primary
    const cancelBtn = host.querySelector<HTMLButtonElement>('[data-a2ui-id="cancelBtn"]')!
    const submitBtn = host.querySelector<HTMLButtonElement>('[data-a2ui-id="submitBtn"]')!
    expect(cancelBtn.dataset.variant).toBe('outline')
    expect(submitBtn.dataset.variant).toBe('primary')

    // Validation blocks submit while serviceName is empty
    act(() => submitBtn.click())
    expect(onAction).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Service name is required')

    // Fill TextField
    const nameInput = host.querySelector<HTMLInputElement>('[data-a2ui-id="nameField"]')!
    setNativeInputValue(nameInput, 'zen-gateway')

    // Change DateTimeInput
    const dateInput = host.querySelector<HTMLInputElement>('[data-a2ui-id="dateField"]')!
    expect(dateInput.type).toBe('date')
    setNativeInputValue(dateInput, '2026-12-15')

    // Toggle CheckBox
    const checkbox = host.querySelector<HTMLInputElement>('[data-a2ui-id="autoCheck"] input[type="checkbox"]')!
    act(() => checkbox.click())

    // Toggle Switch
    const sw = host.querySelector<HTMLButtonElement>('[data-a2ui-id="zdSwitch"] [role="switch"]')!
    expect(sw.getAttribute('aria-checked')).toBe('true')
    act(() => sw.click())
    expect(sw.getAttribute('aria-checked')).toBe('false')

    // Single ChoicePicker -> select EU Central
    const euBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-a2ui-id="regionPick"] button')).find(
      (b) => b.textContent?.includes('EU Central'),
    )!
    act(() => euBtn.click())

    // Multi ChoicePicker -> select Edge (hits maxAllowedSelections=2), HIPAA should be disabled
    const tagButtons = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-a2ui-id="tagPick"] button'))
    const edgeBtn = tagButtons.find((b) => b.textContent?.includes('Edge'))!
    const hipaaBtn = tagButtons.find((b) => b.textContent?.includes('HIPAA'))!
    act(() => edgeBtn.click())
    expect(hipaaBtn.disabled).toBe(true)

    // Slider -> 6
    const slider = host.querySelector<HTMLInputElement>('[data-a2ui-id="replicaSlider"] input[type="range"]')!
    setNativeInputValue(slider, '6')
    expect(host.querySelector('[data-slot="a2ui-slider-value"]')?.textContent).toBe('6')

    // Now submit succeeds and sends ONLY declared context keys (privateToken never leaks!)
    act(() => submitBtn.click())
    expect(onAction).toHaveBeenCalledTimes(1)
    const ev = onAction.mock.calls[0]![0]!
    expect(ev.surfaceId).toBe('deploy-form')
    expect(ev.name).toBe('deploy_service')
    expect(ev.context).toEqual({
      serviceName: 'zen-gateway',
      deployDate: '2026-12-15',
      enableAutoscaling: true,
      zeroDowntime: false,
      region: 'eu-central',
      tags: ['gpu', 'edge'],
      replicas: 6,
    })
    expect(ev.dataModel).toBeUndefined()
    expect(JSON.stringify(ev)).not.toContain('DO_NOT_LEAK')
    expect(host.querySelector('[data-slot="a2ui-action-feedback"]')?.textContent).toContain('deploy_service')
    expect(formatA2UIActionMessage(ev)).toContain('deploy_service')
  })

  it('renders Tabs, List template iteration with scoped relative paths, Image sanitization, and custom catalog override', () => {
    const CustomModelCard = ({ node, dataModel, basePath }: A2UIComponentRenderProps) => {
      const name = resolveValue(node.props.modelName, dataModel, basePath)
      return <div data-slot="custom-model-card">Custom: {String(name)}</div>
    }

    const payload: A2UIMessage = {
      version: 'v1.0',
      createSurface: {
        surfaceId: 'rich-ui',
        root: 'tabs',
        dataModel: {
          items: [
            { name: 'Zen-5', price: 0.5 },
            { name: 'Zen-Max', price: 2.0 },
          ],
          safeImg: 'https://hanzo.ai/img.png',
          badImg: 'javascript:alert(1)',
        },
        components: [
          {
            id: 'tabs',
            component: 'Tabs',
            tabItems: [
              { title: 'Models', child: 'list' },
              { title: 'Media', child: 'mediaCol' },
            ],
          },
          {
            id: 'list',
            component: 'List',
            children: { componentId: 'itemRow', path: '/items' },
          },
          {
            id: 'itemRow',
            component: 'Row',
            children: ['itemName', 'itemPrice', 'customCard'],
          },
          { id: 'itemName', component: 'Text', text: { '@path': 'name' } },
          {
            id: 'itemPrice',
            component: 'Badge',
            text: { '@call': { name: 'formatCurrency', args: [{ '@path': 'price' }, 'USD'] } },
          },
          { id: 'customCard', component: 'HanzoModelCard', modelName: { '@path': 'name' } },
          {
            id: 'mediaCol',
            component: 'Column',
            children: ['goodImage', 'evilImage', 'unknownWidget'],
          },
          { id: 'goodImage', component: 'Image', url: { '@path': '/safeImg' }, alt: 'Safe Logo' },
          { id: 'evilImage', component: 'Image', url: { '@path': '/badImg' }, alt: 'Evil' },
          { id: 'unknownWidget', component: 'NonExistentComponent', foo: 'bar' },
        ],
      },
    }

    mount(<A2UISurface payload={payload} catalog={{ HanzoModelCard: CustomModelCard }} />)

    // Tab 1 (Models) renders template list items with scoped relative paths + custom component
    expect(host.textContent).toContain('Zen-5')
    expect(host.textContent).toContain('$0.50')
    expect(host.textContent).toContain('Zen-Max')
    expect(host.textContent).toContain('$2.00')
    expect(host.textContent).toContain('Custom: Zen-5')
    expect(host.textContent).toContain('Custom: Zen-Max')

    // Switch to Tab 2 (Media)
    const tabButtons = host.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    expect(tabButtons).toHaveLength(2)
    act(() => tabButtons[1]!.click())

    // Safe image rendered, javascript: image blocked, unknown component doesn't crash
    const imgs = host.querySelectorAll('img')
    expect(imgs).toHaveLength(1)
    expect(imgs[0]!.getAttribute('src')).toBe('https://hanzo.ai/img.png')
    expect(imgs[0]!.getAttribute('alt')).toBe('Safe Logo')
  })

  it('is SSR-safe via renderToStaticMarkup with zero GuiProvider and exports catalog prompt metadata', () => {
    const html = renderToStaticMarkup(
      <A2UISurface
        payload={{
          version: 'v1.0',
          createSurface: {
            surfaceId: 'ssr-1',
            root: 'c',
            components: [
              { id: 'c', component: 'Card', title: 'SSR Ready', children: ['p', 'i', 'd'] },
              { id: 'p', component: 'Progress', label: 'Syncing', value: 0.75 },
              { id: 'i', component: 'Icon', name: 'calendar_today' },
              { id: 'd', component: 'Divider' },
            ],
          },
        }}
      />,
    )
    expect(html).toContain('SSR Ready')
    expect(html).toContain('75%')
    expect(html).toContain('data-icon="calendar"')
    expect(A2UI_CATALOG_DESCRIPTION.catalogId).toBe(HANZO_A2UI_CATALOG_ID)
    expect(HANZO_A2UI_SYSTEM_PROMPT).toContain(HANZO_A2UI_CATALOG_ID)
  })

  it('supports Modal open + Escape close, multiline TextField, safe inline Text formatting, and preserves user input across streaming updates', () => {
    const initial: A2UIMessage = {
      version: 'v1.0',
      createSurface: {
        surfaceId: 'modal-stream',
        root: 'root',
        dataModel: { notes: '' },
        components: [
          { id: 'root', component: 'Column', children: ['intro', 'notesField', 'detailsModal'] },
          { id: 'intro', component: 'Text', text: 'Use **A2UI** with `zero-trust` actions.' },
          { id: 'notesField', component: 'TextField', textFieldType: 'longText', label: 'Notes', value: { '@path': '/notes' } },
          { id: 'detailsModal', component: 'Modal', title: 'Specs', entryPointChild: 'openBtn', contentChild: 'modalBody' },
          { id: 'openBtn', component: 'Button', label: 'View Specs' },
          { id: 'modalBody', component: 'Text', text: 'Modal content body' },
        ],
      },
    }

    mount(<A2UISurface payload={initial} />)

    // Safe inline bold & code rendered as real elements (zero raw HTML)
    expect(host.querySelector('strong')?.textContent).toBe('A2UI')
    expect(host.querySelector('code')?.textContent).toBe('zero-trust')

    // Multiline TextField renders <textarea> and preserves typed input across streaming component updates
    const textarea = host.querySelector<HTMLTextAreaElement>('textarea[data-a2ui-id="notesField"]')!
    expect(textarea).toBeTruthy()
    setNativeInputValue(textarea, 'User draft text')

    // Stream an additional component onto the same surface
    const streamed: A2UIMessage[] = [
      initial,
      {
        version: 'v1.0',
        updateComponents: {
          surfaceId: 'modal-stream',
          components: [
            { id: 'root', component: 'Column', children: ['intro', 'notesField', 'detailsModal', 'extraBadge'] },
            { id: 'extraBadge', component: 'Badge', text: 'Streamed' },
          ],
        },
      },
    ]
    mount(<A2UISurface payload={streamed} />)
    expect(host.textContent).toContain('Streamed')
    expect(host.querySelector<HTMLTextAreaElement>('textarea[data-a2ui-id="notesField"]')?.value).toBe('User draft text')

    // Open Modal and close via Escape
    const openBtn = host.querySelector<HTMLButtonElement>('[data-a2ui-id="openBtn"]')!
    act(() => openBtn.click())
    expect(host.querySelector('[role="dialog"]')?.textContent).toContain('Modal content body')
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(host.querySelector('[role="dialog"]')).toBeNull()
  })
})

// ── 7. Deterministic A2UI -> @hanzo/ui TSX Codegen ───────────────────────────

describe('compileA2UIToJSX codegen', () => {
  it('exports the same compiler from both @hanzo/ui/a2ui and @hanzo/ui/a2ui/protocol', () => {
    expect(compileA2UIToJSX).toBe(compileFromProtocol)
  })

  it('compiles all 19 catalog components cleanly with @hanzo/ui imports, @path bindings, and zero-trust onAction', () => {
    const surfaces = parseA2UI({
      version: 'v1.0',
      createSurface: {
        surfaceId: 'deploy-config',
        catalogId: HANZO_A2UI_CATALOG_ID,
        root: 'card',
        dataModel: {
          service: 'api-gateway',
          deployDate: '2026-12-01',
          canary: true,
          autoRollback: true,
          region: 'us-west',
          replicas: 4,
          progress: 82,
          items: [{ name: 'node-1' }, { name: 'node-2' }],
          internalSecret: 'never-dispatched',
        },
        components: [
          {
            id: 'card',
            component: 'Card',
            title: 'Deploy Control',
            subtitle: 'Zero-trust release form',
            children: ['col'],
          },
          {
            id: 'col',
            component: 'Column',
            children: [
              'row',
              'div',
              'img',
              'prog',
              'tabs',
              'modal',
              'serviceField',
              'dateField',
              'canaryCheck',
              'rollbackSwitch',
              'regionPicker',
              'replicasSlider',
              'list',
              'submitBtn',
            ],
          },
          { id: 'row', component: 'Row', children: ['icon', 'heading', 'badge'] },
          { id: 'icon', component: 'Icon', name: 'rocket' },
          { id: 'heading', component: 'Text', text: { '@path': '/service' }, usageHint: 'h3' },
          { id: 'badge', component: 'Badge', text: 'Ready', variant: 'secondary' },
          { id: 'div', component: 'Divider' },
          { id: 'img', component: 'Image', url: 'https://ui.hanzo.ai/og.png', alt: 'Preview' },
          { id: 'prog', component: 'Progress', label: 'Rollout', value: { '@path': '/progress' }, max: 100 },
          {
            id: 'tabs',
            component: 'Tabs',
            tabItems: [
              { value: 'overview', title: 'Overview', child: 'tabBody1' },
              { value: 'checks', title: 'Checks', child: 'tabBody2' },
            ],
          },
          { id: 'tabBody1', component: 'Text', text: 'All health checks nominal.' },
          { id: 'tabBody2', component: 'Text', text: 'Zero regressions.' },
          {
            id: 'modal',
            component: 'Modal',
            title: 'Release Notes',
            entryPointChild: 'modalTrigger',
            contentChild: 'modalText',
          },
          { id: 'modalTrigger', component: 'Button', label: 'Inspect Notes', variant: 'ghost' },
          { id: 'modalText', component: 'Text', text: 'Verified commit SHA.' },
          { id: 'serviceField', component: 'TextField', label: 'Service', value: { '@path': '/service' } },
          { id: 'dateField', component: 'DateTimeInput', label: 'Window', value: { '@path': '/deployDate' } },
          { id: 'canaryCheck', component: 'CheckBox', label: 'Canary first', value: { '@path': '/canary' } },
          { id: 'rollbackSwitch', component: 'Switch', label: 'Auto-rollback', value: { '@path': '/autoRollback' } },
          {
            id: 'regionPicker',
            component: 'ChoicePicker',
            label: 'Region',
            value: { '@path': '/region' },
            options: [
              { value: 'us-west', label: 'US West' },
              { value: 'eu-central', label: 'EU Central' },
            ],
          },
          {
            id: 'replicasSlider',
            component: 'Slider',
            label: 'Replicas',
            min: 1,
            max: 16,
            step: 1,
            value: { '@path': '/replicas' },
          },
          { id: 'list', component: 'List', children: { template: { componentId: 'listItem', path: '/items' } } },
          { id: 'listItem', component: 'Text', text: { '@path': 'name' } },
          {
            id: 'submitBtn',
            component: 'Button',
            label: 'Schedule Deploy',
            primary: true,
            action: {
              event: {
                name: 'schedule_deploy',
                context: {
                  service: { '@path': '/service' },
                  region: { '@path': '/region' },
                  replicas: { '@path': '/replicas' },
                },
              },
            },
          },
        ],
      },
    })

    const tsx = compileA2UIToJSX(surfaces[0]!, { componentName: 'DeployControlSurface' })
    expect(tsx).toContain("from '@hanzo/ui'")
    expect(tsx).toContain("from '@hanzo/ui/a2ui/protocol'")
    expect(tsx).toContain('export function DeployControlSurface(')
    expect(tsx).toContain('useState<Record<string, unknown>>')
    for (const sym of [
      'Badge',
      'Button',
      'Card',
      'Checkbox',
      'Input',
      'Label',
      'Progress',
      'Separator',
      'Slider',
      'Switch',
      'Tabs',
      'Text',
      'XStack',
      'YStack',
    ]) {
      expect(tsx).toContain(sym)
    }
    expect(tsx).toContain('setPath(prev, "/service", next)')
    expect(tsx).toContain('setPath(prev, "/canary", Boolean(next))')
    expect(tsx).toContain('setPath(prev, "/autoRollback", Boolean(next))')
    expect(tsx).toContain('name: "schedule_deploy"')
    expect(tsx).toContain('"service": getPath(data, "/service")')
    // Zero-trust: undeclared internalSecret is NOT in the action context
    expect(tsx).not.toContain('getPath(data, "/internalSecret")')
  })

  it('escapes adversarial strings and sanitizes componentName with zero injection', () => {
    const surfaces = parseA2UI({
      version: 'v1.0',
      createSurface: {
        surfaceId: 'evil-id',
        root: 'root',
        components: [
          {
            id: 'root',
            component: 'Column',
            children: ['txt', 'img'],
          },
          {
            id: 'txt',
            component: 'Text',
            text: '</script>{"} />{alert(1)}',
          },
          {
            id: 'img',
            component: 'Image',
            url: 'javascript:alert(1)',
            alt: 'bad',
          },
        ],
      },
    })

    const tsx = compileA2UIToJSX(surfaces[0]!, { componentName: '123; alert(1); // evil' })
    expect(tsx).toContain('export function Surface123Alert1Evil(')
    expect(tsx).not.toContain('</script>')
    expect(tsx).toContain('\\u003c/script\\u003e')
    expect(tsx).not.toContain('javascript:alert(1)')
    expect(tsx).toContain('Image omitted: unsafe URL')
  })
})

// ── 8. Interactive A2UIWorkbench ─────────────────────────────────────────────

describe('A2UIWorkbench', () => {
  const samplePayload = JSON.stringify(
    {
      version: 'v1.0',
      createSurface: {
        surfaceId: 'wb-release',
        catalogId: HANZO_A2UI_CATALOG_ID,
        root: 'card',
        dataModel: {
          tag: 'v8.35.1',
          channel: 'stable',
          privateSigningKey: 'kms://never-send',
        },
        components: [
          { id: 'card', component: 'Card', title: 'Release Workbench', children: ['field', 'goBtn'] },
          { id: 'field', component: 'TextField', label: 'Tag', value: { '@path': '/tag' } },
          {
            id: 'goBtn',
            component: 'Button',
            label: 'Ship Release',
            primary: true,
            action: {
              event: {
                name: 'ship_release',
                context: { tag: { '@path': '/tag' } },
              },
            },
          },
        ],
      },
    },
    null,
    2,
  )

  it('switches Preview / A2UI JSON / @hanzo/ui TSX tabs, edits live, fires zero-trust actions, saves, and resets', () => {
    const onAction = vi.fn()
    const onSave = vi.fn()
    mount(
      <A2UIWorkbench
        title="Release Scheduler"
        initialPayload={samplePayload}
        onAction={onAction}
        onSave={onSave}
      />,
    )

    // Preview tab renders live surface & dispatches scoped action
    const shipBtn = host.querySelector<HTMLButtonElement>('[data-a2ui-id="goBtn"]')!
    expect(shipBtn).toBeTruthy()
    act(() => shipBtn.click())

    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onAction.mock.calls[0]![0]).toMatchObject({
      surfaceId: 'wb-release',
      name: 'ship_release',
      context: { tag: 'v8.35.1' },
    })
    const eventJson = host.querySelector('[data-slot="a2ui-workbench-event-json"]')?.textContent ?? ''
    expect(eventJson).toContain('"ship_release"')
    expect(eventJson).toContain('"v8.35.1"')
    expect(eventJson).not.toContain('kms://never-send')

    // Switch to @hanzo/ui TSX tab
    const tsxTab = host.querySelector<HTMLButtonElement>('[data-slot="a2ui-workbench-tab-tsx"]')!
    act(() => tsxTab.click())
    const tsxCode = host.querySelector('[data-slot="a2ui-workbench-tsx-code"]')?.textContent ?? ''
    expect(tsxCode).toContain("from '@hanzo/ui'")
    expect(tsxCode).toContain('export function ReleaseScheduler(')

    // Save passes payload + compiled TSX
    const saveBtn = host.querySelector<HTMLButtonElement>('[data-slot="a2ui-workbench-save"]')!
    act(() => saveBtn.click())
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0]![1]).toContain('export function ReleaseScheduler(')

    // Switch to JSON tab, introduce syntax error, see diagnostic banner, then Reset
    const jsonTab = host.querySelector<HTMLButtonElement>('[data-slot="a2ui-workbench-tab-json"]')!
    act(() => jsonTab.click())
    const textarea = host.querySelector<HTMLTextAreaElement>('[data-slot="a2ui-workbench-textarea"]')!
    setNativeInputValue(textarea, '{broken json')
    expect(host.querySelector('[data-slot="a2ui-workbench-error"]')?.textContent).toContain('Parse error')

    const resetBtn = host.querySelector<HTMLButtonElement>('[data-slot="a2ui-workbench-reset"]')!
    act(() => resetBtn.click())
    expect(host.querySelector('[data-slot="a2ui-workbench-error"]')).toBeNull()
    expect(host.querySelector<HTMLTextAreaElement>('[data-slot="a2ui-workbench-textarea"]')?.value).toBe(samplePayload)
  })
})
