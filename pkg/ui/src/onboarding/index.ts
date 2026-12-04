/**
 * Sign in, make an account, choose a plan and pay, all on the host's own page.
 * See `Onboarding`. The hooks and calls under it are exported for a host that
 * draws its own screens.
 */
export { Onboarding, type OnboardingProps, type Result } from './Onboarding'
export { OFFER, offers, price, slugFor, type Offer, type PlanId } from './plans'
export { API, account, catalog, isNew, providers, sendCode, settings, signup, subscribe, type Account, type Interval, type Provider, type Row } from './api'
