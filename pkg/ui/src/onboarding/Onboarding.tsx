'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useIam } from '@hanzo/iam/react'
import { useAnalytics } from '@hanzo/event/react'
import {
  API,
  DEFAULT_PROVIDERS,
  account,
  catalog,
  isNew,
  providers as loadProviders,
  reachable,
  sendCode,
  settings as loadSettings,
  signup,
  subscribe,
  type Interval,
  type Provider,
  type Row,
  type Settings,
} from './api'
import { Card } from './Card'
import { OFFER, offers, price, slugFor, type Offer, type PlanId } from './plans'

/** The funnel, by the names @hanzo/events catalogs. */
const EV = {
  viewed: 'onboarding_viewed',
  submitted: 'signup_submitted',
  created: 'signup_completed',
  login: 'login_completed',
  planViewed: 'plan_viewed',
  planSelected: 'plan_selected',
  planSkipped: 'plan_skipped',
  checkoutStarted: 'checkout_started',
  checkoutCompleted: 'checkout_completed',
  checkoutFailed: 'checkout_failed',
} as const

/** How onboarding ended. */
export interface Result {
  /** `free` when the plan step was skipped or never shown; else the plan bought. */
  plan: 'free' | PlanId
  interval: Interval
  /** Whether the account was made in this visit. */
  created: boolean
}

export interface OnboardingProps {
  /** Which door opens first. Default `signup`. */
  start?: 'signup' | 'login'
  /** The paid plans offered right after an account is made. Default Dev and Max. */
  offer?: readonly PlanId[]
  /** The API host. Default https://api.hanzo.ai. */
  api?: string
  /** The product's name, in the heading. Default `Hanzo`. */
  brand?: string
  /** Called once when the visitor is signed in and finished: paid, skipped, or logged in. Land them here. */
  onDone: (result: Result) => void
  /** Called just before this page hands the visitor to a provider in the same window (a blocked popup). Write down where to return. */
  onLeave?: () => void
  /** Extra copy under the heading. */
  children?: ReactNode
}

type Step = 'account' | 'plan' | 'pay'

/** `loginPopup` passes its argument to the SDK's `signinPopup`, which takes the authorize URL's extra parameters. */
type Popup = (params: { additionalParams: Record<string, string> }) => Promise<void>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const key = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`

/** The mark of a provider this component knows how to draw. */
function Mark({ type }: { type: string }) {
  const path =
    type === 'GitHub'
      ? 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z'
      : type === 'Google'
        ? 'M12.24 10.29v3.84h5.39c-.23 1.4-1.66 4.1-5.39 4.1a6.2 6.2 0 0 1 0-12.4c1.98 0 3.3.84 4.06 1.57l2.76-2.66A9.9 9.9 0 0 0 12.24 2a10 10 0 1 0 0 20c5.77 0 9.6-4.05 9.6-9.76 0-.66-.07-1.16-.16-1.66h-9.44Z'
        : ''
  if (!path) return null
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d={path} fill="currentColor" />
    </svg>
  )
}

/**
 * Sign in, or make an account, on the page that asked, then offer a plan.
 *
 * Every credential is IAM's. This draws the form and calls IAM's `/v1/iam`
 * endpoints through `@hanzo/iam`; it keeps no password, mints no token and never
 * sends the visitor to hanzo.id. Sign-in is `loginWithPassword` /
 * `loginWithCode`, GitHub and Google open in a popup that comes back to this
 * page's own callback, and the account is made with `POST /v1/iam/signup` once
 * IAM has emailed the code that proves the address.
 *
 * Right after an account is made the plan step opens, with a way to stay free
 * that is as large as the ways to pay. A card is entered in the processor's own
 * frame and charged by commerce (`/v1/billing/subscribe/card`); the visitor then
 * lands where `onDone` sends them. A returning sign-in skips the plan step.
 *
 * Needs `<IamProvider>` and, for the funnel, `<AnalyticsProvider>` above it. The
 * host's `/auth/callback` route must call `completePopupSignin()` first.
 */
export function Onboarding({ start = 'signup', offer = OFFER, api = API, brand = 'Hanzo', onDone, onLeave, children }: OnboardingProps) {
  const { sdk, config, handleCallback, loginPopup, isAuthenticated, isLoading, accessToken } = useIam()
  const events = useAnalytics()
  const [step, setStep] = useState<Step>('account')
  const [mode, setMode] = useState<'signup' | 'login'>(start)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  // The stage of the account form: the fields, the code IAM emailed, or a code sign-in.
  const [stage, setStage] = useState<'fields' | 'verify' | 'code-in'>('fields')
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState<string | null>(null)
  const [interval, setInterval_] = useState<Interval>('month')
  const [chosen, setChosen] = useState<Offer | null>(null)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [list, setList] = useState<Provider[]>(DEFAULT_PROVIDERS)
  // Whether IAM lets this origin send a password or a code: null until asked.
  const [open, setOpen] = useState<{ login: boolean | null; signup: boolean | null }>({ login: null, signup: null })
  const [pay, setPay] = useState<Settings | null>(null)
  const [tokenize, setTokenize] = useState<(() => Promise<string>) | null>(null)
  const made = useRef(false)
  const attempt = useRef(key())
  const done = useRef(false)

  const realm = useMemo(
    () => ({
      clientId: config.clientId,
      application: config.application ?? config.clientId,
      organization: config.organization ?? 'hanzo',
    }),
    [config],
  )
  const plans = useMemo(() => offers(rows, offer), [rows, offer])

  const finish = useCallback(
    (result: Result) => {
      if (done.current) return
      done.current = true
      onDone(result)
    },
    [onDone],
  )

  // The funnel starts when the door is drawn, once.
  useEffect(() => {
    events.capture(EV.viewed, { mode: start })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A session this browser already holds ends onboarding without a page load:
  // ask IAM on this site's own API host who the token is, and go on. Only the
  // session present when the page opened counts; one made here is handled below.
  const checked = useRef(false)
  useEffect(() => {
    if (isLoading || checked.current) return
    checked.current = true
    if (!isAuthenticated) return
    let live = true
    account(api, accessToken).then((who) => {
      if (live && who) finish({ plan: 'free', interval: 'month', created: false })
    })
    return () => {
      live = false
    }
  }, [isLoading, isAuthenticated, accessToken, api, finish])

  useEffect(() => {
    let live = true
    loadProviders(api, config.clientId).then((got) => live && setList(got))
    catalog(api).then((got) => live && setRows(got))
    reachable(api, '/v1/iam/login').then((ok) => live && setOpen((o) => ({ ...o, login: ok })))
    reachable(api, '/v1/iam/signup').then((ok) => live && setOpen((o) => ({ ...o, signup: ok })))
    return () => {
      live = false
    }
  }, [api, config.clientId])

  /** The account exists and this browser holds its token: a new one is offered a plan, a returning one goes on. */
  const signedIn = useCallback(
    async (created: boolean) => {
      made.current = created
      events.capture(created ? EV.created : EV.login)
      if (!created) {
        finish({ plan: 'free', interval: 'month', created: false })
        return
      }
      events.capture(EV.planViewed)
      setStep('plan')
    },
    [events, finish],
  )

  /** A code URL from IAM becomes tokens in this browser. */
  const enter = useCallback(
    async (url: string, created: boolean) => {
      await handleCallback(url)
      await signedIn(created)
    },
    [handleCallback, signedIn],
  )

  const provider = async (p: Provider) => {
    if (busy) return
    setBusy(true)
    setWrong(null)
    const method = p.type.toLowerCase() || p.name.replace(/^provider-/, '')
    if (mode === 'signup') events.capture(EV.submitted, { method })
    try {
      // The provider is named on the authorize URL; the provider's popup hands its
      // code to this page, and the IAM provider records the session it makes.
      await (loginPopup as Popup)({ additionalParams: { provider: p.name } })
      const who = await account(api, sdk.getAccessToken())
      await signedIn(mode === 'signup' && isNew(who))
    } catch (e) {
      const said = e instanceof Error ? e.message : ''
      if (/popup/i.test(said) && /blocked/i.test(said)) {
        onLeave?.()
        await sdk.signinRedirect({ additionalParams: { provider: p.name } }).catch(() => undefined)
        return
      }
      setWrong(said && !/closed before/i.test(said) ? said : null)
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const address = email.trim()
    if (!EMAIL.test(address)) return setWrong('Enter your email address.')
    setBusy(true)
    setWrong(null)
    try {
      if (mode === 'login') {
        if (stage === 'code-in') return await enter(await sdk.loginWithCode(address, code.trim()), false)
        return await enter(await sdk.loginWithPassword(address, password), false)
      }
      if (password.length < 8) return setWrong('Use at least 8 characters for the password.')
      if (stage === 'fields') events.capture(EV.submitted, { method: 'email' })
      const made_ = await signup(api, realm, address, password, stage === 'verify' ? code.trim() : undefined)
      if (!made_.ok && made_.needsCode) {
        const sent = await sendCode(api, realm.application, address)
        if (!sent.ok) return setWrong(sent.error ?? 'The code could not be sent.')
        setCode('')
        return setStage('verify')
      }
      if (!made_.ok) {
        if (made_.taken) setMode('login')
        return setWrong(made_.error)
      }
      await enter(await sdk.loginWithPassword(address, password), true)
    } catch (err) {
      setWrong(err instanceof Error ? err.message : 'That did not work. Try again.')
    } finally {
      setBusy(false)
    }
  }

  // A six-digit code needs no button: the sixth digit sends it.
  const verifying = stage === 'verify' || stage === 'code-in'
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (verifying && /^\d{6}$/.test(code.trim()) && !busy) form.current?.requestSubmit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])

  const codeIn = async () => {
    const address = email.trim()
    if (!EMAIL.test(address)) return setWrong('Enter your email address.')
    setBusy(true)
    setWrong(null)
    try {
      await sdk.sendLoginCode(address)
      setCode('')
      setStage('code-in')
    } catch (err) {
      setWrong(err instanceof Error ? err.message : 'The code could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  const skip = () => {
    events.capture(EV.planSkipped)
    finish({ plan: 'free', interval: 'month', created: true })
  }

  const choose = async (o: Offer) => {
    events.capture(EV.planSelected, { plan: o.id, interval })
    setChosen(o)
    setWrong(null)
    const token = sdk.getAccessToken()
    if (!token) return setWrong('Sign in again to continue.')
    events.capture(EV.checkoutStarted, { plan: o.id, interval })
    attempt.current = key()
    setStep('pay')
    try {
      setPay(await loadSettings(api, token))
    } catch (err) {
      events.capture(EV.checkoutFailed, { reason: 'settings' })
      setWrong(err instanceof Error ? err.message : 'Payments could not load.')
    }
  }

  const charge = async () => {
    if (!chosen || !tokenize || busy) return
    const token = sdk.getAccessToken()
    if (!token) return setWrong('Sign in again to continue.')
    setBusy(true)
    setWrong(null)
    try {
      const source = await tokenize()
      await subscribe(api, token, slugFor(rows, chosen, interval), source, attempt.current)
      events.capture(EV.checkoutCompleted, { plan: chosen.id, interval })
      finish({ plan: chosen.id, interval, created: true })
    } catch (err) {
      const status = (err as { status?: number }).status
      events.capture(EV.checkoutFailed, { reason: status ? `http_${status}` : 'card' })
      attempt.current = key()
      setWrong(err instanceof Error ? err.message : 'The payment did not go through.')
    } finally {
      setBusy(false)
    }
  }

  const signup_ = mode === 'signup'
  // The email form is drawn unless IAM has said it cannot be reached from here.
  const emailOpen = (signup_ ? open.signup : open.login) !== false

  if (step === 'account')
    return (
      <section className="hz-onb" data-step="account" aria-label={signup_ ? `Create your ${brand} account` : `Log in to ${brand}`}>
        <h1>{signup_ ? `Create your ${brand} account` : `Log in to ${brand}`}</h1>
        {children}
        <div className="hz-onb-social">
          {list.map((p) => (
            <button key={p.name} type="button" className="hz-onb-btn" disabled={busy} onClick={() => provider(p)}>
              <Mark type={p.type} />
              Continue with {p.label}
            </button>
          ))}
        </div>
        {emailOpen ? (
          <>
        <div className="hz-onb-or" role="separator">
          <span>or</span>
        </div>
        <form ref={form} onSubmit={submit} noValidate>
          <input
            className="hz-onb-field"
            type="email"
            name="email"
            autoComplete="email"
            aria-label="Email"
            placeholder="Email"
            value={email}
            disabled={verifying}
            onChange={(e) => setEmail(e.target.value)}
          />
          {verifying ? (
            <>
              <p className="hz-onb-note" role="status">
                We sent a 6-digit code to {email.trim()}.
              </p>
              <input
                className="hz-onb-field"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Code"
                placeholder="6-digit code"
                maxLength={6}
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </>
          ) : (
            <input
              className="hz-onb-field"
              type="password"
              name="password"
              autoComplete={signup_ ? 'new-password' : 'current-password'}
              aria-label="Password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          <button type="submit" className="hz-onb-btn hz-onb-primary" disabled={busy}>
            {verifying ? 'Verify' : signup_ ? 'Create account' : 'Log in'}
          </button>
        </form>
          </>
        ) : (
          <p className="hz-onb-note">
            Email {signup_ ? 'sign-up' : 'sign-in'} is not open on this site yet. Continue with a provider above.
          </p>
        )}
        {wrong ? (
          <p role="alert" className="hz-onb-wrong">
            {wrong}
          </p>
        ) : null}
        <p className="hz-onb-note">
          {signup_ ? 'Have an account? ' : 'New here? '}
          <button
            type="button"
            className="hz-onb-link"
            onClick={() => {
              setMode(signup_ ? 'login' : 'signup')
              setStage('fields')
              setWrong(null)
            }}
          >
            {signup_ ? 'Log in' : 'Create an account'}
          </button>
          {!signup_ && stage === 'fields' && emailOpen ? (
            <>
              {' · '}
              <button type="button" className="hz-onb-link" disabled={busy} onClick={codeIn}>
                Email me a code
              </button>
            </>
          ) : null}
        </p>
      </section>
    )

  if (step === 'plan')
    return (
      <section className="hz-onb hz-onb-wide" data-step="plan" aria-label="Choose a plan">
        <h1>Choose a plan</h1>
        <p className="hz-onb-note">Your account is ready. Upgrade now, or stay free.</p>
        <div className="hz-onb-toggle" role="group" aria-label="Billing">
          <button type="button" aria-pressed={interval === 'month'} onClick={() => setInterval_('month')}>
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={interval === 'year'}
            aria-disabled={!plans.every((p) => p.yearly)}
            title={plans.every((p) => p.yearly) ? undefined : 'Annual billing opens soon'}
            onClick={() => plans.every((p) => p.yearly) && setInterval_('year')}
          >
            Annual
          </button>
        </div>
        <div className="hz-onb-plans">
          {plans.map((o) => (
            <article key={o.id} className="hz-onb-plan" aria-label={o.name}>
              <h2>{o.name}</h2>
              <p className="hz-onb-price">
                {price(interval === 'year' ? o.annual : o.monthly)}
                <span> / month</span>
              </p>
              <ul>
                {o.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <button type="button" className="hz-onb-btn hz-onb-primary" onClick={() => choose(o)}>
                Get {o.name}
              </button>
            </article>
          ))}
        </div>
        <button type="button" className="hz-onb-skip" onClick={skip}>
          Skip — stay free (chat only)
        </button>
      </section>
    )

  return (
    <section className="hz-onb" data-step="pay" aria-label="Payment">
      <h1>Pay for {chosen?.name}</h1>
      <p className="hz-onb-note">
        {chosen ? `${price(interval === 'year' ? chosen.annual : chosen.monthly)} per month${interval === 'year' ? ', billed yearly' : ''}.` : null}
      </p>
      {pay ? <Card settings={pay} onReady={setTokenize} onError={setWrong} /> : null}
      {wrong ? (
        <p role="alert" className="hz-onb-wrong">
          {wrong}
        </p>
      ) : null}
      <button type="button" className="hz-onb-btn hz-onb-primary" disabled={!tokenize || busy} onClick={charge}>
        {busy ? 'Paying' : `Pay ${chosen ? price(interval === 'year' ? chosen.annual * 12 : chosen.monthly) : ''}`}
      </button>
      <button type="button" className="hz-onb-link" onClick={() => setStep('plan')}>
        Back to plans
      </button>
      <button type="button" className="hz-onb-skip" onClick={skip}>
        Skip — stay free (chat only)
      </button>
    </section>
  )
}
