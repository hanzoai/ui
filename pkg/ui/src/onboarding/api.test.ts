import { describe, expect, it, vi } from 'vitest'
import { account, catalog, isNew, providers, sendCode, settings, signup, subscribe, DEFAULT_PROVIDERS, type Fetch } from './api'

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const realm = { clientId: 'hanzo-app', application: 'hanzo-app', organization: 'hanzo' }

describe('signup', () => {
  it('posts the account to /v1/iam/signup with the client id and no code the first time', async () => {
    const f = vi.fn(async () => json({ status: 'error', msg: 'the code sent to the email address is required', data: null }))
    const made = await signup('https://api.hanzo.ai', realm, 'a@b.co', 'hunter2hunter2', undefined, f as unknown as Fetch)
    expect(made).toMatchObject({ ok: false, needsCode: true })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.hanzo.ai/v1/iam/signup?clientId=hanzo-app')
    expect(JSON.parse(init.body as string)).toEqual({ application: 'hanzo-app', organization: 'hanzo', email: 'a@b.co', password: 'hunter2hunter2' })
  })

  it('carries the code the second time, and says ok', async () => {
    const f = vi.fn(async () => json({ status: 'ok', data: { id: 'hanzo/a' } }))
    expect(await signup('https://x', realm, 'a@b.co', 'pw', '123456', f as unknown as Fetch)).toEqual({ ok: true })
    expect(JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).code).toBe('123456')
  })

  it('names a taken address so the form can turn to log in', async () => {
    const f = async () => json({ status: 'error', msg: 'email already exists' })
    expect(await signup('https://x', realm, 'a@b.co', 'pw', undefined, f as unknown as Fetch)).toMatchObject({ ok: false, taken: true })
  })

  it('says so when the browser is not allowed to reach IAM, and never navigates', async () => {
    const f = async () => {
      throw new TypeError('Failed to fetch')
    }
    const made = await signup('https://x', realm, 'a@b.co', 'pw', undefined, f as unknown as Fetch)
    expect(made).toMatchObject({ ok: false })
    expect((made as { error: string }).error).toMatch(/GitHub or Google/)
  })
})

describe('sendCode', () => {
  it('is form-encoded, because IAM reads it with FormValue', async () => {
    const f = vi.fn(async () => json({ status: 'ok', data: null }))
    expect((await sendCode('https://x', 'hanzo-app', 'a@b.co', f as unknown as Fetch)).ok).toBe(true)
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://x/v1/iam/verification-codes')
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/x-www-form-urlencoded')
    const body = new URLSearchParams(init.body as string)
    expect(Object.fromEntries(body)).toEqual({ dest: 'a@b.co', type: 'email', applicationId: 'admin/hanzo-app' })
  })
})

describe('providers', () => {
  it('draws the OAuth providers IAM lets this client sign in with', async () => {
    const f = async () =>
      json({
        status: 'ok',
        data: {
          providers: [
            { name: 'provider-github', canSignIn: true, provider: { displayName: 'GitHub', type: 'GitHub', category: 'OAuth' } },
            { name: 'provider-x', canSignIn: false, provider: { displayName: 'X', type: 'X', category: 'OAuth' } },
            { name: 'provider-smtp', canSignIn: true, provider: { displayName: 'Mail', type: 'SMTP', category: 'Email' } },
          ],
        },
      })
    expect(await providers('https://x', 'hanzo-app', f as unknown as Fetch)).toEqual([{ name: 'provider-github', label: 'GitHub', type: 'GitHub' }])
  })
  it('falls back to GitHub and Google when IAM cannot say', async () => {
    const f = async () => {
      throw new Error('offline')
    }
    expect(await providers('https://x', 'hanzo-app', f as unknown as Fetch)).toEqual(DEFAULT_PROVIDERS)
  })
})

describe('account', () => {
  it('asks IAM who holds the bearer, and answers nobody for a refusal', async () => {
    const ok = vi.fn(async () => json({ status: 'ok', data: { displayName: 'Ada', email: 'ada@x.co', createdTime: '2026-09-29T00:00:00Z' } }))
    expect(await account('https://x', 't', ok as unknown as Fetch)).toEqual({ name: 'Ada', email: 'ada@x.co', created: '2026-09-29T00:00:00Z' })
    expect((ok.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toEqual({ Authorization: 'Bearer t' })
    expect(await account('https://x', 't', (async () => json({}, 401)) as unknown as Fetch)).toBeNull()
    expect(await account('https://x', null)).toBeNull()
  })
  it('calls a person made in the last ten minutes new', () => {
    const now = Date.parse('2026-09-29T12:00:00Z')
    expect(isNew({ name: 'a', created: '2026-09-29T11:55:00Z' }, now)).toBe(true)
    expect(isNew({ name: 'a', created: '2026-09-29T11:00:00Z' }, now)).toBe(false)
    expect(isNew({ name: 'a' }, now)).toBe(false)
    expect(isNew(null, now)).toBe(false)
  })
})

describe('billing', () => {
  it('reads the catalog', async () => {
    expect(await catalog('https://x', (async () => json([{ slug: 'dev', name: 'Pro', price: 2000 }])) as unknown as Fetch)).toHaveLength(1)
    expect(await catalog('https://x', (async () => json({}, 500)) as unknown as Fetch)).toBeNull()
  })
  it('needs both ids to draw a card', async () => {
    await expect(settings('https://x', 't', (async () => json({ applicationId: 'a' })) as unknown as Fetch)).rejects.toThrow(/not set up/)
  })
  it('subscribes with a plan and a token, never an amount, once per key', async () => {
    const f = vi.fn(async () => json({ subscriptionId: 's', planId: 'dev', amountCents: 2000, currency: 'usd', status: 'active' }))
    await subscribe('https://x', 'tok', 'dev', 'cnon:1', 'k1', f as unknown as Fetch)
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://x/v1/billing/subscribe/card')
    expect(JSON.parse(init.body as string)).toEqual({ planId: 'dev', sourceId: 'cnon:1' })
    const h = init.headers as Record<string, string>
    expect(h['X-Idempotency-Key']).toBe('k1')
    expect(h.Authorization).toBe('Bearer tok')
  })
  it('carries the server sentence and status of a refusal', async () => {
    const f = async () => json({ detail: 'card declined' }, 402)
    await expect(subscribe('https://x', 't', 'dev', 's', 'k', f as unknown as Fetch)).rejects.toMatchObject({ message: 'card declined', status: 402 })
  })
})
