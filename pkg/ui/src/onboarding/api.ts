/**
 * What onboarding says to Hanzo, and nothing else. Every call is a `/v1` path on
 * one host and every function takes the fetch it uses, so a test hands it a
 * table instead of a network.
 *
 * IAM owns every credential. This file names no password store, mints no token
 * and keeps none: sign-in is `@hanzo/iam`'s (`loginWithPassword`, then
 * `handleCallback`), and this file only asks IAM to make the account and to send
 * the code that proves the address.
 */

/** The one API host. */
export const API = 'https://api.hanzo.ai'

export type Fetch = typeof fetch

/** How a plan is billed. */
export type Interval = 'month' | 'year'

/** IAM's answer to a request: `{status:'ok'|'error', msg, data}`. */
interface Envelope<T = unknown> {
  status?: string
  msg?: string
  data?: T
}

async function envelope<T = unknown>(res: Response): Promise<Envelope<T>> {
  try {
    return (await res.json()) as Envelope<T>
  } catch {
    return { status: 'error', msg: `HTTP ${res.status}` }
  }
}

/** The organization and application an account is made in: `IamProvider`'s config. */
export interface Realm {
  clientId: string
  application: string
  organization: string
}

/** What a sign-up attempt came to. */
export type Made =
  | { ok: true }
  | { ok: false; error: string; needsCode?: true; taken?: true }

const CODE_REQUIRED = 'the code sent to the email address is required'
const TAKEN = 'email already exists'

/**
 * `POST /v1/iam/signup`. The first call carries no code: IAM checks the password
 * policy and whether the address is taken, then asks for the code that proves
 * the address (`needsCode`). The second carries it. Signup mints no session;
 * the caller signs in with the same password.
 */
export async function signup(
  api: string,
  realm: Realm,
  email: string,
  password: string,
  code?: string,
  f: Fetch = fetch,
): Promise<Made> {
  const url = `${api}/v1/iam/signup?clientId=${encodeURIComponent(realm.clientId)}`
  let res: Response
  try {
    res = await f(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        application: realm.application,
        organization: realm.organization,
        email,
        password,
        ...(code ? { code } : {}),
      }),
    })
  } catch {
    return { ok: false, error: 'Sign-up could not be reached from this page. Continue with GitHub or Google.' }
  }
  const body = await envelope(res)
  if (res.ok && body.status !== 'error') return { ok: true }
  const msg = body.msg ?? `HTTP ${res.status}`
  if (msg === CODE_REQUIRED) return { ok: false, error: msg, needsCode: true }
  if (msg === TAKEN) return { ok: false, error: 'That address already has an account. Log in instead.', taken: true }
  return { ok: false, error: msg }
}

/**
 * `POST /v1/iam/verification-codes`: IAM emails a code to the address. It is the
 * one call in this file that is form-encoded, because IAM reads it with
 * FormValue and a JSON body leaves every field unread.
 */
export async function sendCode(
  api: string,
  application: string,
  email: string,
  f: Fetch = fetch,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await f(`${api}/v1/iam/verification-codes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ dest: email, type: 'email', applicationId: `admin/${application}` }).toString(),
    })
    const body = await envelope(res)
    if (res.ok && body.status !== 'error') return { ok: true }
    return { ok: false, error: body.msg ?? `HTTP ${res.status}` }
  } catch {
    return { ok: false, error: 'The code could not be sent from this page.' }
  }
}

/**
 * Whether this page's origin may call an IAM path at all. IAM decides by origin
 * who may send a credential from a browser, so a page asks before it draws a
 * form that cannot work: the preflight either comes back allowed or the browser
 * refuses the call, which is a thrown TypeError and nothing else.
 */
export async function reachable(api: string, path: '/v1/iam/login' | '/v1/iam/signup', f: Fetch = fetch): Promise<boolean> {
  try {
    await f(`${api}${path}`, { method: 'OPTIONS' })
    return true
  } catch {
    return false
  }
}

/** A way in that IAM offers this client. */
export interface Provider {
  /** IAM's record name, e.g. `provider-github`; it is what the authorize URL names. */
  name: string
  label: string
  /** `GitHub`, `Google`: the mark to draw. */
  type: string
}

/** Used until IAM answers, and when it cannot: the two providers the estate runs. */
export const DEFAULT_PROVIDERS: Provider[] = [
  { name: 'provider-github', label: 'GitHub', type: 'GitHub' },
  { name: 'provider-google', label: 'Google', type: 'Google' },
]

interface Application {
  providers?: { name: string; canSignIn?: boolean; provider?: { displayName?: string; type?: string; category?: string } }[]
}

/** The providers IAM will let a person sign in with here (`GET /v1/iam/auth/application`). */
export async function providers(api: string, clientId: string, f: Fetch = fetch): Promise<Provider[]> {
  try {
    const res = await f(`${api}/v1/iam/auth/application?clientId=${encodeURIComponent(clientId)}`)
    if (!res.ok) return DEFAULT_PROVIDERS
    const body = await envelope<Application>(res)
    const list = (body.data?.providers ?? [])
      .filter((p) => p.canSignIn && p.provider?.category === 'OAuth')
      .map((p) => ({ name: p.name, label: p.provider?.displayName || p.name, type: p.provider?.type ?? '' }))
    return list.length > 0 ? list : DEFAULT_PROVIDERS
  } catch {
    return DEFAULT_PROVIDERS
  }
}

/** The signed-in person, as far as onboarding reads them. */
export interface Account {
  name: string
  email?: string
  /** When the account was made; a person seconds old is a new account. */
  created?: string
}

/**
 * `GET /v1/iam/account` with the bearer: the same-site question "who is this
 * browser?", asked without navigating anywhere. `null` is "nobody": an expired
 * token, a refusal, or no network are all the same answer to a page that only
 * needs to know whether to draw a form.
 */
export async function account(api: string, token: string | null, f: Fetch = fetch): Promise<Account | null> {
  if (!token) return null
  try {
    const res = await f(`${api}/v1/iam/account`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return null
    const body = await envelope<Record<string, unknown>>(res)
    const row = body.data
    if (!row || body.status === 'error') return null
    const s = (k: string): string | undefined => (typeof row[k] === 'string' && row[k] ? (row[k] as string) : undefined)
    return {
      name: s('displayName') ?? s('name') ?? s('email') ?? 'You',
      email: s('email'),
      created: s('createdTime') ?? s('createdAt'),
    }
  } catch {
    return null
  }
}

/** A person made in the last ten minutes made their account on the way in. */
export function isNew(a: Account | null, now: number = Date.now()): boolean {
  if (!a?.created) return false
  const at = Date.parse(a.created)
  return Number.isFinite(at) && now - at < 10 * 60 * 1000
}

/** A row of `GET /v1/billing/plans`, the part onboarding reads. Prices are cents. */
export interface Row {
  slug: string
  name: string
  price: number
  priceAnnual?: number
  interval?: string
  currency?: string
}

/** The price catalog. Server-authoritative: commerce charges from the same rows. */
export async function catalog(api: string, f: Fetch = fetch): Promise<Row[] | null> {
  try {
    const res = await f(`${api}/v1/billing/plans`)
    if (!res.ok) return null
    const rows = (await res.json()) as Row[]
    return Array.isArray(rows) ? rows : null
  } catch {
    return null
  }
}

/** The card processor's public settings (`GET /v1/billing/settings`). */
export interface Settings {
  applicationId: string
  locationId: string
  environment?: string
}

export async function settings(api: string, token: string, f: Fetch = fetch): Promise<Settings> {
  const res = await f(`${api}/v1/billing/settings`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Payments answered ${res.status}`)
  const s = (await res.json()) as Partial<Settings>
  if (!s.applicationId || !s.locationId) throw new Error('Card payments are not set up here yet.')
  return { applicationId: s.applicationId, locationId: s.locationId, environment: s.environment }
}

/** What a subscription came to. */
export interface Subscribed {
  subscriptionId: string
  planId: string
  amountCents: number
  currency: string
  status: string
}

/**
 * `POST /v1/billing/subscribe/card`: commerce vaults the card token, charges the
 * first period at the catalog price and starts the subscription. No amount goes
 * on the wire; the price is the plan's, always. `key` is stable per attempt, so
 * a double submit is one charge.
 */
export async function subscribe(
  api: string,
  token: string,
  planId: string,
  sourceId: string,
  key: string,
  f: Fetch = fetch,
): Promise<Subscribed> {
  const res = await f(`${api}/v1/billing/subscribe/card`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'X-Idempotency-Key': key },
    body: JSON.stringify({ planId, sourceId }),
  })
  if (!res.ok) {
    let detail = ''
    try {
      const b = (await res.json()) as { detail?: string; msg?: string; title?: string }
      detail = b.detail ?? b.msg ?? b.title ?? ''
    } catch {
      /* an HTML error page proves nothing worth showing */
    }
    throw Object.assign(new Error(detail || `Payment answered ${res.status}`), { status: res.status })
  }
  return (await res.json()) as Subscribed
}
