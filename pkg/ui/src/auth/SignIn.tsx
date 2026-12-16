'use client'

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { phrase } from '@hanzo/i18n'
import { useI18n } from '@hanzo/i18n/react'
import * as Iam from '@hanzo/iam'
import { IAM, SecondFactor, type Methods } from '@hanzo/iam'
import { useIam } from '@hanzo/iam/react'
import { HanzoMark } from '@hanzogui/shell'
import { ArrowLeft } from '@hanzogui/lucide-icons-2'
import { SiApple, SiGithub } from '@icons-pack/react-simple-icons'
import { Button } from '../backends/gui/button'
import { Card, CardContent } from '../backends/gui/card'
import { Field, FieldError, FieldLabel, FieldSeparator } from '../backends/gui/field'
import { Input } from '../backends/gui/input'
import { Anchor, Heading, Paragraph, SizableText, XStack, YStack } from '../backends/gui/layout'
import { CreateAccount } from '../onboarding/account'
import type { Policy } from '../onboarding/state'
import { mirror } from '../backends/gui/dir'

/**
 * Signing in and signing up, drawn on the host site's own page.
 *
 * IAM is the authority and the only one: it checks the password or the code,
 * creates the account, mints the PKCE-bound code and, at the callback, the
 * tokens. This component is where the person types, and nothing more: no
 * password is kept and no session is made here.
 *
 *   a social provider   a top-level hop through IAM to the provider and back to
 *                       the callback. IAM's own page is never drawn; the
 *                       provider's is, because only the provider can ask.
 *   email, password     `loginWithPassword`: the credential goes to IAM, a code
 *                       comes back, the browser goes to the callback.
 *   email, a code       `sendLoginCode`, then `loginWithCode`.
 *   a new account       `sendLoginCode` proves the address, then `signup`.
 *
 * The credential calls go to `via` (this origin by default), which answers
 * IAM's /v1/iam routes, so no IAM route is opened cross-origin. An account with
 * a second factor finishes on the issuer's page: IAM holds that ceremony in a
 * cookie on the issuer.
 *
 * Drawn from @hanzo/ui components in the theme's tokens: the host mounts
 * `<Hanzo>` (or its own GuiProvider) and imports no stylesheet.
 */

export type Mode = 'login' | 'signup'

type Step = 'email' | 'password' | 'code' | 'create' | 'terms'

export interface Provider {
  name: string
  type: string
}

export interface SignInProps {
  mode?: Mode
  /**
   * Draw the card alone, for a page that has its own brand, headline and other-mode
   * line (a hero): no outer padding or minimum height, no brand row, no heading and
   * no "New to Hanzo?" line. Default true.
   */
  frame?: boolean
  /**
   * The versions of the Terms and the Acceptable Use Policy. An address proved by a
   * code that holds no account is asked to accept them on "Let's create your
   * account" before IAM makes the account. Without it, that address is refused as
   * it always was.
   */
  policy?: Policy
  aupPath?: string
  /** The product's name on the card: `Hanzo`. */
  site?: string
  /** Where IAM sends the browser with the code. Default `/auth/callback`. */
  callbackPath?: string
  /** What is offered until IAM says. Default: Google and GitHub, the two Hanzo runs. */
  providers?: Provider[]
  /** The origin that answers IAM's credential calls. Default: this page's origin. */
  via?: string
  /** Where the login page is, for the other-mode link. */
  loginPath?: string
  /** Where the sign-up page is. Empty for a surface nobody signs up to (an operator console): no "New to" line. */
  signupPath?: string
  termsPath?: string
  privacyPath?: string
  /** A step the stream should hear: `signup_submitted{method}`, `signup_viewed{mode}`. */
  track?: (name: string, props?: Record<string, unknown>) => void
  /** Decorates an address the browser is about to leave for (the visitor rides along). */
  authorize?: (url: string) => string
  /** The way in the person chose, kept for the callback. */
  onMethod?: (method: string, mode: Mode) => void
  /** The card is drawn (once). */
  onShown?: () => void
}

const FIRST: Methods = {
  password: true,
  code: true,
  signup: true,
  providers: [
    { name: 'provider-google', type: 'Google' },
    { name: 'provider-github', type: 'GitHub' },
  ],
}

/** IAM's answer to a proven code for an address with no account (the SDK's typed `SignupRequired`). */
const signupRequired = (err: unknown): boolean => {
  const kind = (Iam as Record<string, unknown>).SignupRequired
  return (typeof kind === 'function' && err instanceof (kind as new (...args: never[]) => Error)) || (err as { name?: string } | null)?.name === 'SignupRequired'
}

/** The SDK call that makes the account with the code and the accepted versions; absent from an SDK that predates it. */
type Creating = { createAccountWithCode: (email: string, code: string, policy: Policy) => Promise<string | void> }
const creates = (client: unknown): client is Creating => typeof (client as Partial<Creating>).createAccountWithCode === 'function'

/** IAM's message, drawn as given, or ours, marked (`phrase`) and drawn through `t` by `Wrong`. */
const said = (err: unknown): string => (err instanceof Error && err.message ? err.message : phrase('Something went wrong. Try again.'))

/** The providers in the order they are offered: Google, Apple, GitHub, then any others as IAM lists them. */
const RANK = ['google', 'apple', 'github']
const rank = (p: Provider): number => {
  const i = RANK.indexOf(p.type.toLowerCase())
  return i < 0 ? RANK.length : i
}
export const inOrder = (providers: Provider[]): Provider[] => [...providers].sort((a, b) => rank(a) - rank(b))

/** What IAM's auth/methods says beyond the SDK's own reading: a phone sign-in. */
interface Extras {
  phone: boolean
}

async function readMethods(serverUrl: string, clientId: string): Promise<{ methods: Methods; extras: Extras }> {
  const url = new URL(`${serverUrl.replace(/\/+$/, '')}/v1/iam/auth/methods`)
  url.searchParams.set('clientId', clientId)
  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  const body = (await res.json()) as { status?: string; data?: Record<string, unknown> } & Record<string, unknown>
  if (!res.ok) throw new Error('could not read the sign-in methods')
  const data = (body.status ? body.data : body) ?? {}
  const oauth = (Array.isArray(data.oauth) ? data.oauth : []) as Record<string, unknown>[]
  const named = oauth.filter((p) => typeof p.name === 'string' && typeof p.type === 'string')
  return {
    methods: { password: data.password === true, code: data.code === true, signup: data.signup === true, providers: named.map((p) => ({ name: p.name as string, type: p.type as string })) },
    extras: { phone: data.phone === true || data.sms === true },
  }
}

const PHONE = /^\+?[\d\s().-]{7,}$/

export function SignIn({
  mode = 'login',
  frame = true,
  policy,
  aupPath = '/aup',
  site = 'Hanzo',
  callbackPath = '/auth/callback',
  providers,
  via,
  loginPath = '/login',
  signupPath = '/signup',
  termsPath = '/terms',
  privacyPath = '/privacy',
  track,
  authorize = (u) => u,
  onMethod,
  onShown,
}: SignInProps) {
  const { t } = useI18n()
  const { config, sdk } = useIam()
  const [methods, setMethods] = useState<Methods>(providers ? { ...FIRST, providers } : FIRST)
  const [extras, setExtras] = useState<Extras>({ phone: false })
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState<string | null>(null)

  const origin = via ?? (typeof window === 'undefined' ? '' : window.location.origin)
  const iam = useMemo(
    () => new IAM({ ...config, proxyBaseUrl: origin || undefined, redirectUri: origin ? `${origin}${callbackPath}` : config.redirectUri }),
    [config, origin, callbackPath],
  )

  useEffect(() => {
    let current = true
    readMethods(config.serverUrl, config.clientId)
      .then((m) => {
        // A list with no provider in it is IAM saying none; one that failed to
        // arrive keeps the ones Hanzo runs.
        if (!current) return
        setMethods(m.methods)
        setExtras(m.extras)
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [config.serverUrl, config.clientId])

  useEffect(() => {
    track?.('signup_viewed', { mode })
    onShown?.()
    // Once, when the card first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signup = mode === 'signup'

  function commit(method: string) {
    onMethod?.(method, mode)
    if (signup) track?.('signup_submitted', { method })
  }

  /** The issuer's page, for what cannot be typed here, with the address filled in. */
  const issuer = async () => {
    window.location.replace(authorize(await sdk.getSigninUrl({ additionalParams: { login_hint: email.trim(), ...(signup ? { signup: 'true' } : {}) } })))
  }

  async function run(call: () => Promise<string | void>) {
    setBusy(true)
    setWrong(null)
    try {
      const to = await call()
      if (to) window.location.assign(authorize(to))
      else setBusy(false)
    } catch (err) {
      if (err instanceof SecondFactor) {
        await issuer()
        return
      }
      setWrong(said(err))
      setBusy(false)
    }
  }

  function social(provider: string, kind: string) {
    commit(kind.toLowerCase())
    setBusy(true)
    void sdk
      .getSigninUrl({ additionalParams: { provider } })
      .then((u) => window.location.replace(authorize(u)))
      .catch((err: unknown) => {
        setWrong(said(err))
        setBusy(false)
      })
  }

  async function sendCode() {
    await run(async () => {
      await iam.sendLoginCode(email.trim())
      setCode('')
      setStep('code')
    })
  }

  function next(e: FormEvent) {
    e.preventDefault()
    const address = email.trim()
    // An address gets an emailed code; digits get a texted one, where IAM offers a phone sign-in.
    if (!address.includes('@') && !(extras.phone && PHONE.test(address))) {
      setWrong(extras.phone ? t('Enter your email address or phone number.') : t('Enter your email address.'))
      return
    }
    // A sign-up whose SDK cannot make an account from a code keeps the password form.
    if (signup && !creates(iam)) {
      void run(async () => {
        await iam.sendLoginCode(address)
        setStep('create')
      })
      return
    }
    setWrong(null)
    if (methods.code) void sendCode()
    else setStep('password')
  }

  function finish(e: FormEvent) {
    e.preventDefault()
    const address = email.trim()
    if (step === 'password') {
      commit('password')
      void run(() => iam.loginWithPassword(address, password))
    } else if (step === 'code') {
      commit('code')
      void run(async () => {
        try {
          return await iam.loginWithCode(address, code.trim())
        } catch (err) {
          // The code is good and the address has no account: ask for the terms before making one.
          if (!signupRequired(err) || !policy || !creates(iam)) throw err
          setStep('terms')
        }
      })
    } else if (step === 'create') {
      commit('email')
      void run(() => iam.signup({ email: address, password, code: code.trim(), name: name.trim() || undefined }))
    }
  }

  const back = () => {
    setStep('email')
    setWrong(null)
    setPassword('')
    setCode('')
  }

  const query = typeof window === 'undefined' ? '' : window.location.search
  if (step === 'terms' && policy && creates(iam)) {
    return (
      <YStack position="fixed" t={0} l={0} r={0} b={0} z={1000} bg="$background" overflow="scroll">
        <CreateAccount
          site={site}
          email={email.trim()}
          busy={busy}
          wrong={wrong}
          termsPath={termsPath}
          aupPath={aupPath}
          onOther={back}
          onCreate={() => {
            commit('email')
            track?.('terms_accepted', { method: 'email-code' })
            void run(() => iam.createAccountWithCode(email.trim(), code.trim(), policy))
          }}
        />
      </YStack>
    )
  }
  const title = signup ? t('Create your {site} account', { site }) : t('Log in to {site}', { site })
  const one = busy ? t('One moment…') : null

  return (
    <YStack render="section" aria-label={signup ? t('Sign up') : t('Log in')} items="center" gap="$5" {...(frame ? { minH: 560, pt: 112, pb: 96, px: '$4' } : {})}>
      <Card width="100%" maxW={400}>
        <CardContent gap="$5">
          {frame ? (
            <>
              <XStack items="center" gap="$2.5">
                <HanzoMark size={20} />
                <SizableText size="$5" fontWeight="500" color="$ink">
                  {site}
                </SizableText>
              </XStack>
              <Heading render="h1" size="$8" fontWeight="500" color="$ink" m={0}>
                {title}
              </Heading>
            </>
          ) : null}

          {step === 'email' ? (
            <>
              {methods.providers.length ? (
                <YStack gap="$2.5">
                  {inOrder(methods.providers).map((p) => (
                    <Button key={p.name} type="button" variant="secondary" size="lg" rounded="$10" width="100%" disabled={busy} onClick={() => social(p.name, p.type)}>
                      <Brand kind={p.type.toLowerCase()} />
                      {t('Continue with {provider}', { provider: p.type })}
                    </Button>
                  ))}
                </YStack>
              ) : null}
              {methods.providers.length ? <FieldSeparator>{t('or')}</FieldSeparator> : null}
              <YStack render={<form onSubmit={next} noValidate />} gap="$4">
                <Field gap="$2">
                  <FieldLabel htmlFor="hanzo-email">{extras.phone ? t('Email or phone') : t('Email')}</FieldLabel>
                  <Input
                    id="hanzo-email"
                    type={extras.phone ? 'text' : 'email'}
                    name="email"
                    autoComplete={signup ? 'email' : 'username'}
                    value={email}
                    onChangeText={setEmail}
                    placeholder={extras.phone ? t('{email} or {phone}', { email: 'you@company.com', phone: '+1 555 010 0100' }) : 'you@company.com'}
                    autoFocus
                  />
                </Field>
                <Wrong text={wrong} />
                <Go busy={busy}>{one ?? t('Continue')}</Go>
              </YStack>
            </>
          ) : (
            <YStack render={<form onSubmit={finish} noValidate />} gap="$4">
              <XStack items="center" gap="$2" minW={0}>
                <Button type="button" variant="ghost" size="icon" aria-label={extras.phone ? t('Use another email or phone') : t('Use another email')} onClick={back}>
                  <ArrowLeft {...mirror} size={16} />
                </Button>
                <SizableText size="$2" color="$ink" numberOfLines={1} flex={1} minW={0}>
                  {email.trim()}
                </SizableText>
              </XStack>
              {step === 'password' ? (
                <Field gap="$2">
                  <FieldLabel htmlFor="hanzo-password">{t('Password')}</FieldLabel>
                  <Input id="hanzo-password" type="password" name="password" autoComplete="current-password" value={password} onChangeText={setPassword} autoFocus />
                </Field>
              ) : (
                <>
                  <Paragraph size="$2" color="$quiet" m={0}>
                    {`${t('We sent a code to {email}.', { email: email.trim() })} ${t('It is good for a few minutes.')}`}
                  </Paragraph>
                  <Field gap="$2">
                    <FieldLabel htmlFor="hanzo-code">{t('Code')}</FieldLabel>
                    <Input id="hanzo-code" name="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChangeText={setCode} autoFocus />
                  </Field>
                </>
              )}
              {step === 'create' ? (
                <>
                  <Field gap="$2">
                    <FieldLabel htmlFor="hanzo-name">{t('Your name')}</FieldLabel>
                    <Input id="hanzo-name" name="name" autoComplete="name" value={name} onChangeText={setName} />
                  </Field>
                  <Field gap="$2">
                    <FieldLabel htmlFor="hanzo-new-password">{t('Password')}</FieldLabel>
                    <Input id="hanzo-new-password" type="password" name="password" autoComplete="new-password" value={password} onChangeText={setPassword} />
                  </Field>
                </>
              ) : null}
              <Wrong text={wrong} />
              <Go busy={busy}>{one ?? (step === 'create' ? t('Create account') : t('Continue'))}</Go>
              {step === 'password' && methods.code ? (
                <Button type="button" variant="linkMuted" size="lg" disabled={busy} onClick={() => void sendCode()}>
                  {t('Email me a code instead')}
                </Button>
              ) : null}
              {step !== 'password' ? (
                <Button type="button" variant="linkMuted" size="lg" disabled={busy} onClick={() => void sendCode()}>
                  {t('Send a new code')}
                </Button>
              ) : null}
              {step === 'code' && methods.password && !signup ? (
                <Button type="button" variant="linkMuted" size="lg" disabled={busy} onClick={() => setStep('password')}>
                  {t('Use a password instead')}
                </Button>
              ) : null}
            </YStack>
          )}

          {signup ? (
            <Paragraph size="$1" color="$quiet" m={0}>
              {t('By creating an account you agree to the {terms} and the {privacy}.', {
                terms: (
                  <Anchor href={termsPath} color="$ink" textDecorationLine="underline">
                    {t('Terms')}
                  </Anchor>
                ),
                privacy: (
                  <Anchor href={privacyPath} color="$ink" textDecorationLine="underline">
                    {t('Privacy Policy')}
                  </Anchor>
                ),
              })}
            </Paragraph>
          ) : null}
        </CardContent>
      </Card>
      {frame && (signup || signupPath) ? (
        <Paragraph size="$2" color="$quiet" m={0}>
          {`${signup ? t('Have an account?') : t('New to {site}?', { site })} `}
          <Anchor href={`${signup ? loginPath : signupPath}${query}`} color="$ink" textDecorationLine="underline">
            {signup ? t('Log in') : t('Create an account')}
          </Anchor>
        </Paragraph>
      ) : null}
    </YStack>
  )
}

function Brand({ kind }: { kind: string }) {
  if (kind === 'google') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#EA4335" d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.48-3.48C18.08 1.32 15.3 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4.06 3.15C6.29 6.89 8.91 5.04 12 5.04Z" />
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.02 3.66-5 3.66-8.73Z" />
        <path fill="#FBBC05" d="M5.33 14.24A7.12 7.12 0 0 1 4.95 12c0-.78.14-1.53.38-2.24L1.27 6.61A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.06-3.15Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.76-2.91c-1.08.72-2.45 1.16-4.17 1.16-3.09 0-5.71-1.85-6.67-4.72l-4.06 3.15C3.25 21.31 7.31 24 12 24Z" />
      </svg>
    )
  }
  return kind === 'apple' ? <SiApple size={16} /> : kind === 'github' ? <SiGithub size={16} /> : null
}

/** The primary action of a step: filled with the ink, full width. */
function Go({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" rounded="$10" width="100%" bg="$ink" color="$background" borderColor="$ink" hoverStyle={{ opacity: 0.92 }} disabled={busy}>
      {children}
    </Button>
  )
}

/** What went wrong: IAM's words as given, ours in the reader's language. */
function Wrong({ text }: { text: string | null }) {
  const { t } = useI18n()
  return text ? <FieldError>{t(text)}</FieldError> : null
}
