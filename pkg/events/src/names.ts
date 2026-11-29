// The ONE product-analytics vocabulary. Every Hanzo surface emits these exact
// names so funnels, goals, and cohorts line up across console/chat/app/site/admin.
// Pageviews use the reserved "$pageview" name (emitted by analytics.pageview()),
// matching the server read lens.
//
// Naming is a closed convention, not a style preference (see TAXONOMY.md):
//   • snake_case, `<object>_<verb-in-past-tense>` — signup_completed, plan_clicked.
//   • Names are CONSTANTS, never interpolated. A dimension (framework, model,
//     plan, source) is a PROPERTY, never part of the name. `deploy_succeeded`
//     with {framework:'static'} — never `deploy_static_succeeded`.
//   • One name per user-visible moment, shared by every surface. The surface is
//     already on the wire as `product`, so a name is never product-prefixed.

export const EVENTS = {
  // Signup funnel: view -> submit -> verify -> completed -> first action.
  SIGNUP_VIEWED: 'signup_viewed',
  SIGNUP_SUBMITTED: 'signup_submitted',
  SIGNUP_VERIFIED: 'signup_verified',
  SIGNUP_COMPLETED: 'signup_completed',
  /** A RETURNING user authenticated — the non-signup half of the IAM callback.
   *  Keeping it distinct is what stops returning logins from inflating signups. */
  LOGIN_COMPLETED: 'login_completed',
  LOGOUT_COMPLETED: 'logout_completed',
  /** A sign-in or sign-up refused, by the kind of refusal (`reason`), never its words. */
  SIGNIN_FAILED: 'signin_failed',
  /** Activation: the first moment of real value. ONE event for every product —
   *  the product-specific moment is the `action` property (api_call, app_live,
   *  chat_reply), never a new event name. */
  FIRST_ACTION: 'first_action',
  /** Founders launch: the first time the app is opened after install — activation
   *  on the app surface, distinct from FIRST_ACTION by where it happens. */
  FIRST_APP_OPEN: 'first_app_open',

  // Waitlist + referral.
  WAITLIST_JOINED: 'waitlist_joined',
  WAITLIST_SHARED: 'waitlist_shared',
  REFERRAL_USED: 'referral_used',
  REFERRAL_CLAIMED: 'referral_claimed',

  // Upgrade-intent + purchase.
  PRICING_VIEWED: 'pricing_viewed',
  PLAN_CLICKED: 'plan_clicked',
  PLAN_SELECTED: 'plan_selected',
  PLAN_SKIPPED: 'plan_skipped',
  PLAN_CHANGED: 'plan_changed',
  UPGRADE_CLICKED: 'upgrade_clicked',
  /** The card step shown with its plan and price to a visitor not signed in yet;
   *  the same visitor signed in there is CHECKOUT_STARTED. */
  CHECKOUT_VIEWED: 'checkout_viewed',
  CHECKOUT_STARTED: 'checkout_started',
  PAYMENT_INFO_ADDED: 'payment_info_added',
  CHECKOUT_ABANDONED: 'checkout_abandoned',
  CHECKOUT_FAILED: 'checkout_failed',
  ORDER_COMPLETED: 'order_completed',
  /** Founders launch: the Commerce-confirmed purchase on the launch page. Same
   *  money semantics as ORDER_COMPLETED — server-stated only. */
  PURCHASE_COMPLETED: 'purchase_completed',
  SUBSCRIPTION_CHANGED: 'subscription_changed',
  SUBSCRIPTION_CANCELED: 'subscription_canceled',
  ORDER_REFUNDED: 'order_refunded',
  /** Founders launch: a refund against a launch purchase. Same money semantics
   *  as ORDER_REFUNDED. */
  REFUND: 'refund',
  SALES_CONTACTED: 'sales_contacted',

  // Marketing: what the site's audiences are built from. A product, model or
  // service page seen, a search asked, a call to action pressed, and the three
  // ways in short of an account — the newsletter, a beta application, a research
  // access request. The page or product is a property, never part of the name.
  PRODUCT_VIEWED: 'product_viewed',
  /** Founders launch: any page view outside the reserved $pageview path — e.g. a
   *  launch test page. The page is a property, never part of the name. */
  PAGE_VIEW: 'page_view',
  SEARCH_PERFORMED: 'search_performed',
  CTA_CLICKED: 'cta_clicked',
  NEWSLETTER_SUBSCRIBED: 'newsletter_subscribed',
  BETA_SUBMITTED: 'beta_submitted',
  RESEARCH_ACCESS_APPLIED: 'research_access_applied',

  // Onboarding, after sign-in: how it will be used, the team, the notice, the
  // name, the role, the first prompt.
  USAGE_SELECTED: 'usage_selected',
  TEAM_CREATED: 'team_created',
  FIRST_CHAT_NOTICE_ACCEPTED: 'first_chat_notice_accepted',
  NAME_SET: 'name_set',
  ROLE_SELECTED: 'role_selected',
  STARTER_PROMPT_USED: 'starter_prompt_used',
  OWN_TOPIC_CHOSEN: 'own_topic_chosen',

  // Feature usage — generic + the common key surfaces across products.
  FEATURE_USED: 'feature_used',
  API_KEY_CREATED: 'api_key_created',
  APP_CREATED: 'app_created',
  PROJECT_CREATED: 'project_created',
  AGENT_CREATED: 'agent_created',
  CHAT_STARTED: 'chat_started',
  CHAT_MESSAGE_SENT: 'chat_message_sent',
  /** The user switched model/endpoint — the single strongest quality signal a
   *  chat surface emits (a switch usually follows a bad answer). */
  MODEL_SWITCHED: 'model_switched',
  TASK_STARTED: 'task_started',
  TASK_COMPLETED: 'task_completed',

  // Build → ship. `build_*` is a MODEL producing an artifact; `deploy_*` is that
  // artifact going live. Intent (build_started) is never the same event as the
  // artifact existing (app_created) — conflating them makes the funnel lie.
  BUILD_STARTED: 'build_started',
  /** A model finished producing an artifact (an app build, a chat reply, an agent
   *  run). Carries `durationMs` — the outcome event owns its own duration, so no
   *  paired start event is needed. */
  GENERATION_COMPLETED: 'generation_completed',
  GENERATION_FAILED: 'generation_failed',
  DEPLOY_STARTED: 'deploy_started',
  DEPLOY_SUCCEEDED: 'deploy_succeeded',
  DEPLOY_FAILED: 'deploy_failed',
} as const

export type EventName = (typeof EVENTS)[keyof typeof EVENTS]

/** The reserved event name a pageview is stored under (server + read lens). */
export const PAGEVIEW = '$pageview'

/** The reserved name every captured exception is emitted under. Error Tracking
 *  reads exactly this name; an exception emitted under its own message instead
 *  makes every distinct message a permanent entry in the event taxonomy. */
export const EXCEPTION = '$exception'
