// @vitest-environment jsdom

/**
 * The funnel as a person walks it, on a page that is not hanzo.id: the account,
 * then the plan right after, then the way out. IAM and commerce are a table of
 * answers; the SDK is a set of spies, so a test can say what was NEVER called
 * (a redirect) as well as what was.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IamContext, type IamContextValue } from '@hanzo/iam/react'

const capture = vi.fn()
vi.mock('@hanzo/event/react', () => ({ useAnalytics: () => ({ capture }) }))
vi.mock('@hanzo/pay/web', () => ({ PRODUCTION: 'p', SANDBOX: 's', load: async () => undefined, pin: () => undefined, style: () => ({}) }))

import { Onboarding, type Result } from './Onboarding'

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

interface Sdk {
  loginWithPassword: ReturnType<typeof vi.fn>
  loginWithCode: ReturnType<typeof vi.fn>
  sendLoginCode: ReturnType<typeof vi.fn>
  signinRedirect: ReturnType<typeof vi.fn>
  getAccessToken: ReturnType<typeof vi.fn>
}

function harness(over: { authenticated?: boolean } = {}) {
  const sdk: Sdk = {
    loginWithPassword: vi.fn(async () => 'https://hanzo.team/auth/callback?code=c&state=s'),
    loginWithCode: vi.fn(async () => 'https://hanzo.team/auth/callback?code=c&state=s'),
    sendLoginCode: vi.fn(async () => undefined),
    signinRedirect: vi.fn(async () => undefined),
    getAccessToken: vi.fn(() => 'tok'),
  }
  const handleCallback = vi.fn(async () => ({}))
  const loginPopup = vi.fn(async () => undefined)
  const value = {
    sdk,
    config: { serverUrl: 'https://hanzo.id', clientId: 'hanzo-app', redirectUri: 'https://hanzo.team/auth/callback', organization: 'hanzo' },
    user: null,
    isAuthenticated: over.authenticated ?? false,
    isLoading: false,
    accessToken: over.authenticated ? 'tok' : null,
    login: vi.fn(),
    loginPopup,
    handleCallback,
    logout: vi.fn(),
    error: null,
  } as unknown as IamContextValue
  const done: Result[] = []
  const ui = (
    <IamContext.Provider value={value}>
      <Onboarding onDone={(r) => done.push(r)} brand="Hanzo Team" />
    </IamContext.Provider>
  )
  return { sdk, handleCallback, loginPopup, done, ui }
}

/** The network: IAM, commerce, and a log of every URL asked. */
function network(routes: Record<string, (init?: RequestInit) => Response>) {
  const asked: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      asked.push(url)
      const path = new URL(url).pathname
      const route = routes[path]
      return route ? route(init) : json({}, 404)
    }),
  )
  return asked
}

const base = {
  '/v1/iam/auth/application': () => json({ status: 'ok', data: { providers: [] } }),
  '/v1/billing/plans': () => json([{ slug: 'dev', name: 'Pro', price: 2000, priceAnnual: 1667 }, { slug: 'max-5x', name: 'Max', price: 10000, priceAnnual: 8333 }]),
}

beforeEach(() => capture.mockClear())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const events = () => capture.mock.calls.map((c) => c[0])

describe('the account step', () => {
  it('opens on Create account with GitHub, Google and the email form, and counts the view', async () => {
    network(base)
    const h = harness()
    render(h.ui)
    expect(screen.getByRole('heading', { name: 'Create your Hanzo Team account' })).toBeTruthy()
    expect(screen.getByText('Continue with GitHub')).toBeTruthy()
    expect(screen.getByText('Continue with Google')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeTruthy()
    expect(events()).toEqual(['onboarding_viewed'])
    await act(async () => undefined)
  })

  it('makes the account on the page: signup, the emailed code, sign in, then the plan step, with no redirect', async () => {
    let signups = 0
    const asked = network({
      ...base,
      '/v1/iam/signup': (init) =>
        init?.method === 'OPTIONS'
          ? json({})
          : ++signups === 1 ? json({ status: 'error', msg: 'the code sent to the email address is required' }) : json({ status: 'ok', data: { id: 'hanzo/ada' } }),
      '/v1/iam/verification-codes': () => json({ status: 'ok', data: null }),
    })
    const h = harness()
    render(h.ui)
    type('Email', 'ada@example.com')
    type('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByLabelText('Code')
    type('Code', '123456') // the sixth digit sends it: no second click
    await screen.findByRole('heading', { name: 'Choose a plan' })

    expect(h.sdk.loginWithPassword).toHaveBeenCalledWith('ada@example.com', 'correct horse battery')
    expect(h.handleCallback).toHaveBeenCalledWith('https://hanzo.team/auth/callback?code=c&state=s')
    expect(h.sdk.signinRedirect).not.toHaveBeenCalled()
    expect(asked.some((u) => u.includes('hanzo.id'))).toBe(false)
    expect(events()).toEqual(['onboarding_viewed', 'signup_submitted', 'signup_completed', 'plan_viewed'])
    expect(capture.mock.calls[1][1]).toEqual({ method: 'email' })
    expect(h.done).toEqual([])
  })

  it('logs a returning person in and lands them without a plan step', async () => {
    network(base)
    const h = harness()
    render(h.ui)
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    type('Email', 'ada@example.com')
    type('Password', 'pw-pw-pw-pw')
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(h.done).toEqual([{ plan: 'free', interval: 'month', created: false }]))
    expect(screen.queryByRole('heading', { name: 'Choose a plan' })).toBeNull()
    expect(events()).toEqual(['onboarding_viewed', 'login_completed'])
  })

  it('signs in by an emailed code as well', async () => {
    network(base)
    const h = harness()
    render(h.ui)
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    type('Email', 'ada@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Email me a code' }))
    await screen.findByLabelText('Code')
    type('Code', '654321')
    await waitFor(() => expect(h.sdk.loginWithCode).toHaveBeenCalledWith('ada@example.com', '654321'))
    await waitFor(() => expect(h.done).toHaveLength(1))
  })

  it('turns a taken address into the log in door instead of an error wall', async () => {
    network({ ...base, '/v1/iam/signup': () => json({ status: 'error', msg: 'email already exists' }) })
    const h = harness()
    render(h.ui)
    type('Email', 'ada@example.com')
    type('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByRole('heading', { name: 'Log in to Hanzo Team' })
    expect(screen.getByRole('alert').textContent).toMatch(/already has an account/)
  })

  it('opens GitHub in a popup, and a brand new account meets the plan step', async () => {
    network({
      ...base,
      '/v1/iam/account': () => json({ status: 'ok', data: { displayName: 'Ada', createdTime: new Date().toISOString() } }),
    })
    const h = harness()
    render(h.ui)
    fireEvent.click(screen.getByText('Continue with GitHub'))
    await screen.findByRole('heading', { name: 'Choose a plan' })
    expect(h.loginPopup).toHaveBeenCalledWith({ additionalParams: { provider: 'provider-github' } })
    expect(events()).toEqual(['onboarding_viewed', 'signup_submitted', 'signup_completed', 'plan_viewed'])
    expect(capture.mock.calls[1][1]).toEqual({ method: 'github' })
  })

  it('never draws a form for a session the browser already holds', async () => {
    network({ ...base, '/v1/iam/account': () => json({ status: 'ok', data: { displayName: 'Ada' } }) })
    const h = harness({ authenticated: true })
    render(h.ui)
    await waitFor(() => expect(h.done).toEqual([{ plan: 'free', interval: 'month', created: false }]))
    expect(h.sdk.signinRedirect).not.toHaveBeenCalled()
  })
})

describe('where IAM does not let this origin send a credential', () => {
  it('draws the providers and says the email form is not open, instead of a form that cannot work', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'OPTIONS') throw new TypeError('Failed to fetch') // a refused preflight
        return json({ status: 'ok', data: { providers: [] } })
      }),
    )
    const h = harness()
    render(h.ui)
    await screen.findByText(/Email sign-up is not open on this site yet/)
    expect(screen.getByText('Continue with GitHub')).toBeTruthy()
    expect(screen.queryByLabelText('Password')).toBeNull()
  })
})

describe('the plan step', () => {
  async function planStep() {
    const asked = network({
      ...base,
      '/v1/iam/signup': () => json({ status: 'ok', data: { id: 'hanzo/ada' } }),
      '/v1/billing/settings': () => json({ applicationId: 'sq0idp-x', locationId: 'L1', environment: 'production' }),
    })
    const h = harness()
    render(h.ui)
    type('Email', 'ada@example.com')
    type('Password', 'correct horse battery')
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByRole('heading', { name: 'Choose a plan' })
    capture.mockClear()
    return { h, asked }
  }

  it('shows the paid plans at the catalog price, and a Skip as prominent as the ways to pay', async () => {
    await planStep()
    expect(screen.getByRole('article', { name: 'Pro' }).textContent).toContain('$20')
    expect(screen.getByRole('article', { name: 'Max 5x' }).textContent).toContain('$100')
    expect(screen.getByRole('button', { name: 'Skip — stay free (chat only)' })).toBeTruthy()
    const annual = screen.getByRole('button', { name: 'Annual' })
    expect(annual.getAttribute('aria-disabled')).toBe('true') // the catalog sells no year yet
  })

  it('lands a skip on the free tier', async () => {
    const { h } = await planStep()
    fireEvent.click(screen.getByRole('button', { name: 'Skip — stay free (chat only)' }))
    expect(h.done).toEqual([{ plan: 'free', interval: 'month', created: true }])
    expect(events()).toEqual(['plan_skipped'])
  })

  it('asks for payment in the processor frame, never charging until the card is tokenized', async () => {
    const { h, asked } = await planStep()
    fireEvent.click(screen.getByRole('button', { name: 'Get Pro' }))
    await screen.findByLabelText('Card details')
    expect(events()).toEqual(['plan_selected', 'checkout_started'])
    expect(capture.mock.calls[0][1]).toEqual({ plan: 'dev', interval: 'month' })
    expect(asked.some((u) => u.endsWith('/v1/billing/settings'))).toBe(true)
    expect(asked.some((u) => u.endsWith('/v1/billing/subscribe/card'))).toBe(false)
    expect((screen.getByRole('button', { name: /^Pay/ }) as HTMLButtonElement).disabled).toBe(true)
    expect(h.done).toEqual([])
  })
})
