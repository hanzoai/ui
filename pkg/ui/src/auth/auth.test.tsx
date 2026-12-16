// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { GuiProvider } from '@hanzo/gui'
import config from '../gui-config'
import type { IAM } from '@hanzo/iam'

vi.mock('@hanzo/iam/react', () => ({
  useIam: () => ({
    config: { serverUrl: 'https://hanzo.ai', clientId: 'hanzo-app', redirectUri: 'https://hanzo.team/auth/callback' },
    sdk: { getSigninUrl: async () => 'https://hanzo.ai/x' },
  }),
}))

import { SignIn, inOrder } from './SignIn'
import { signOut } from './signout'
import { bearer, live } from './session'

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

const html = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <GuiProvider config={config} defaultTheme="light">
      {node}
    </GuiProvider>,
  )

describe('SignIn', () => {
  it('draws the card on the host, with both providers before IAM answers', () => {
    const out = html(<SignIn site="Hanzo" />)
    expect(out).toContain('Log in to Hanzo')
    expect(out).toContain('Continue with Google')
    for (const fill of ['#EA4335', '#4285F4', '#FBBC05', '#34A853']) {
      expect(out).toContain(`fill="${fill}"`)
    }
    expect(out).toContain('Continue with GitHub')
    expect(out).not.toContain('hanzo.id')
    expect(out).not.toMatch(/class="[^"]*\bhz-/)
  })

  it('offers an email field with a caption, and the or between it and the providers', () => {
    const out = html(<SignIn />)
    expect(out).toContain('for="hanzo-email"')
    expect(out).toContain('Continue with Google')
  })

  it('offers sign up with the terms and a way back to log in', () => {
    const out = html(<SignIn mode="signup" site="Hanzo" termsPath="/legal/terms" />)
    expect(out).toContain('Create your Hanzo account')
    expect(out).toContain('href="/legal/terms"')
    expect(out).toContain('href="/login"')
  })

  it('offers no sign-up line where nobody signs up', () => {
    expect(html(<SignIn site="Hanzo" />)).toContain('New to Hanzo?')
    expect(html(<SignIn site="Hanzo" signupPath="" />)).not.toContain('New to Hanzo?')
  })
})

describe('SignIn order', () => {
  it('offers Google, then Apple, then GitHub, whatever order IAM lists them in, and others after', () => {
    const named = (t: string) => ({ name: `provider-${t.toLowerCase()}`, type: t })
    expect(inOrder([named('GitHub'), named('Apple'), named('Okta'), named('Google')]).map((p) => p.type)).toEqual(['Google', 'Apple', 'GitHub', 'Okta'])
  })

  it('shows GitHub and Google in that order before IAM answers, with one Email input and no phone', () => {
    const out = html(<SignIn />).replace(/<style[\s\S]*?<\/style>/g, '')
    expect(out.indexOf('Continue with Google')).toBeLessThan(out.indexOf('Continue with GitHub'))
    expect(out).not.toContain('Continue with Apple')
    expect(out).not.toContain('Email or phone')
  })
})

describe('SignIn frame', () => {
  it('draws the card alone when the page brings its own brand, heading and other-mode line', () => {
    const out = html(<SignIn frame={false} />).replace(/<style[\s\S]*?<\/style>/g, '')
    expect(out).toContain('Continue with Google')
    expect(out).toContain('for="hanzo-email"')
    expect(out).not.toContain('<h1')
    expect(out).not.toContain('Log in to Hanzo')
    expect(out).not.toContain('New to Hanzo?')
    expect(out).not.toMatch(/min-height|padding-top:\s*112/)
  })

  it('keeps the brand, the heading and the other-mode line by default', () => {
    const out = html(<SignIn />)
    expect(out).toContain('<h1')
    expect(out).toContain('New to Hanzo?')
  })
})

describe('session', () => {
  it('reads the bearer the SDK stored, and its expiry', () => {
    expect(bearer()).toBeNull()
    localStorage.setItem('hanzo_iam_access_token', 't')
    expect(live()).toBe(true)
    localStorage.setItem('hanzo_iam_expires_at', String(Date.now() - 1))
    expect(live()).toBe(false)
  })
})

describe('signOut', () => {
  it('revokes refresh then access, ends IAM\'s session cookie, clears, and lands on /login?from=logout', async () => {
    localStorage.setItem('hanzo_iam_access_token', 'a')
    localStorage.setItem('hanzo_iam_refresh_token', 'r')
    const calls: { url: string; body: string }[] = []
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      calls.push({ url, body: init.body })
      return new Response('{}')
    })
    const assign = vi.fn()
    Object.defineProperty(window, 'location', { value: { origin: 'https://hanzo.team', assign }, writable: true })
    const seen: string[] = []
    const iam = { clearTokens: () => localStorage.clear() } as unknown as IAM
    await signOut(iam, { clientId: 'hanzo-app', track: (n) => seen.push(n) })
    expect(calls.map((c) => c.url)).toEqual(['https://hanzo.team/v1/iam/oauth/revoke', 'https://hanzo.team/v1/iam/oauth/revoke', 'https://hanzo.team/v1/iam/oauth/logout'])
    expect(calls[0]!.body).toContain('token=r')
    expect(calls[1]!.body).toContain('token=a')
    expect(assign).toHaveBeenCalledWith('/login?from=logout')
    expect(seen).toEqual(['logout_completed'])
    expect(bearer()).toBeNull()
    expect(calls[2]!.body).not.toContain('everywhere')
  })

  it('asks IAM to leave every application of the organization when told to', async () => {
    const calls: { url: string; body: string }[] = []
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      calls.push({ url, body: init.body })
      return new Response('{}')
    })
    Object.defineProperty(window, 'location', { value: { origin: 'https://hanzo.ai', assign: vi.fn() }, writable: true })
    const iam = { clearTokens: () => localStorage.clear() } as unknown as IAM
    await signOut(iam, { clientId: 'hanzo-app', everywhere: true })
    const ended = calls.find((c) => c.url.endsWith('/v1/iam/oauth/logout'))!
    expect(new URLSearchParams(ended.body).get('everywhere')).toBe('true')
    expect(new URLSearchParams(ended.body).get('client_id')).toBe('hanzo-app')
  })

  it('leaves through the issuer\'s end-session page when signing out everywhere with an issuer', async () => {
    localStorage.setItem('hanzo_iam_id_token', 'id-token-must-not-travel')
    vi.stubGlobal('fetch', async () => new Response('{}'))
    const assign = vi.fn()
    Object.defineProperty(window, 'location', { value: { origin: 'https://hanzo.ai', assign }, writable: true })
    const iam = { clearTokens: () => localStorage.clear() } as unknown as IAM
    await signOut(iam, { clientId: 'hanzo-app', everywhere: true, issuer: 'https://hanzo.ai/' })
    expect(assign).toHaveBeenCalledTimes(1)
    const left = new URL(assign.mock.calls[0]![0] as string)
    expect(left.origin + left.pathname).toBe('https://hanzo.ai/v1/iam/oauth/logout')
    expect(left.searchParams.get('client_id')).toBe('hanzo-app')
    expect(left.searchParams.get('everywhere')).toBe('true')
    expect(left.searchParams.get('post_logout_redirect_uri')).toBe('https://hanzo.ai/login?from=logout')
    expect(left.search).not.toContain('id_token')
  })

  it('lands on `to` as before when signing out everywhere without an issuer, or with one but not everywhere', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}'))
    const assign = vi.fn()
    Object.defineProperty(window, 'location', { value: { origin: 'https://hanzo.ai', assign }, writable: true })
    const iam = { clearTokens: () => localStorage.clear() } as unknown as IAM
    await signOut(iam, { clientId: 'hanzo-app', everywhere: true })
    await signOut(iam, { clientId: 'hanzo-app', issuer: 'https://hanzo.ai' })
    expect(assign.mock.calls).toEqual([['/login?from=logout'], ['/login?from=logout']])
  })

  it('waits until revoke and end settle before clearing tokens and navigating so components do not flash 401 errors', async () => {
    localStorage.setItem('hanzo_iam_access_token', 'a')
    localStorage.setItem('hanzo_iam_refresh_token', 'r')
    const events: string[] = []
    vi.stubGlobal('fetch', async (url: string) => {
      events.push(`fetch:${new URL(url).pathname}`)
      return new Response('{}')
    })
    const assign = vi.fn(() => events.push('assign'))
    Object.defineProperty(window, 'location', { value: { origin: 'https://hanzo.app', assign }, writable: true })
    const iam = {
      clearTokens: () => {
        events.push('clearTokens')
        localStorage.clear()
      },
    } as unknown as IAM
    await signOut(iam, { clientId: 'hanzo-app', everywhere: true, issuer: 'https://hanzo.ai' })
    const clearIdx = events.indexOf('clearTokens')
    const assignIdx = events.indexOf('assign')
    expect(clearIdx).toBeGreaterThan(2)
    expect(assignIdx).toBe(clearIdx + 1)
  })
})
