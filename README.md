<p align="center"><img src=".github/hero.svg" alt="@hanzo/ui" width="880"></p>

# @hanzo/ui

[![Open in Hanzo](https://hanzo.app/badges/open-in-hanzo.svg)](https://hanzo.app/dev/open?repo=github.com/hanzoai/ui&ref=main&action=open) [![Edit with Hanzo](https://hanzo.app/badges/edit-with-hanzo.svg)](https://hanzo.app/dev/open?repo=github.com/hanzoai/ui&ref=main&action=edit) [![Deploy with Hanzo](https://hanzo.app/badges/deploy-with-hanzo.svg)](https://hanzo.app/dev/open?repo=github.com/hanzoai/ui&ref=main&action=deploy)

**The React component library for AI applications.** 157 components on one
substrate, so the same import runs on web, native and desktop.

<p align="center">
  <a href="https://www.npmjs.com/package/@hanzo/ui"><img src="https://img.shields.io/npm/v/@hanzo/ui?color=black&label=%40hanzo%2Fui" alt="npm"></a>
  <a href="./LICENSE-APACHE"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-black" alt="Apache-2.0 OR MIT"></a>
  <a href="https://ui.hanzo.ai"><img src="https://img.shields.io/badge/docs-ui.hanzo.ai-black" alt="docs"></a>
</p>

## One substrate

Every component renders through [`@hanzo/gui`](https://github.com/hanzoai/gui)
primitives on the `@hanzo/tokens` scale. No Radix, no Tailwind, no utility
classes — style props and `$` tokens, which is what lets one import serve React,
React Native (Expo) and Tauri.

Other frameworks are their own packages, because a theme does not port:
[`@hanzo/svelte`](https://www.npmjs.com/package/@hanzo/svelte) for Svelte 5.

## Quick start

```bash
pnpm add @hanzo/ui
```

```tsx
import { Hanzo, Button, Card, CardHeader, CardTitle, CardContent, Input } from '@hanzo/ui'

export function App() {
  return (
    <Hanzo>
      <Card>
        <CardHeader><CardTitle>Welcome</CardTitle></CardHeader>
        <CardContent>
          <Input placeholder="Enter text…" />
          <Button>Submit</Button>
        </CardContent>
      </Card>
    </Hanzo>
  )
}
```

`<Hanzo>` is the whole setup — it carries the gui config, the theme and the
stylesheet. There is no CSS import and no generator step.

For Next.js (including static exports with `output: 'export'`), wrap
`next.config.ts` with `@hanzo/ui/next`:

```ts
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const withGui = createRequire(import.meta.url)('@hanzo/ui/next') as (
  config: NextConfig,
  rootDir: string,
) => NextConfig
export default withGui({ output: 'export' }, dirname(fileURLToPath(import.meta.url)))
```

## Import surface

| Import | What you get |
|---|---|
| `@hanzo/ui` | the component surface — Button, Card\*, Dialog\*, Input, Select\*, Tabs\*, Popover\*, Command\*, … |
| `@hanzo/ui/product` | charts, metrics, PageHeader, StatusTag, EmptyState, ComboBox, SlideOver, Toast |
| `@hanzo/ui/chat` | Thread, Message, Composer, Sidebar, Header, Code, Sources |
| `@hanzo/ui/chat/pure` | `sends`, `ready`, `pinned` — decisions with no React, loads in Node |
| `@hanzo/ui/models` | ModelPicker, parseModels, fetchModelCatalog, defaultModel |
| `@hanzo/ui/data` | RecordsView, DataTable, typed field editors |
| `@hanzo/ui/core` · `/tokens` | `cn`, font vars, the colour/theme/radii/spacing scale |
| `@hanzo/ui/theme.css` · `/styles.css` | tokens alone, or the complete sheet |
| `@hanzo/ui/primitives/<Name>` | one member, for hosts that modularize imports |
| `@hanzo/ui/{canvas,dashboard,usage,gitops}` | optional-peer kits |

## CLI

```bash
npx @hanzo/ui add button
npx @hanzo/ui add @aceternity/spotlight   # 35+ external registries
```

## Packages

| Package | Purpose |
|---|---|
| `@hanzo/ui` | the component library |
| `@hanzo/svelte` | the Svelte 5 kit |
| `@hanzo/react` | React primitives |
| `@hanzo/data` | records, data tables, typed field editors |
| `@hanzo/canvas` · `@hanzo/dashboard` | service/deploy canvas, dashboard kit |
| `@hanzo/commerce` · `@hanzo/checkout` · `@hanzo/shop` | commerce |
| `@hanzo/brand` · `@hanzo/tokens` | branding and design tokens |
| `@hanzo/event` | telemetry client (`POST /v1/event`) |

## Development

```bash
pnpm install
pnpm --filter @hanzo/ui... build   # the `...` builds workspace deps + dist/ first (required before tests)
```

| Command | |
|---|---|
| `pnpm --filter @hanzo/ui test:unit` | styles + render surface (expects built `dist/`) |
| `pnpm --filter @hanzo/ui test:consumer` | packs the tarball, installs it outside the repo, asserts computed styles |
| `pnpm --filter @hanzo/ui test:consumer:webpack` | packs the tarball and verifies webpack + `css-loader` resolution |
| `pnpm --filter @hanzo/ui test:consumer:next` | packs the tarball and verifies Next.js `output: 'export'` static export |
| `pnpm typecheck` · `pnpm lint` | |

The `shadcn` CLI, the component registry and the docs sites live in
[hanzoai/shadcn](https://github.com/hanzoai/shadcn).

Docs at [ui.hanzo.ai](https://ui.hanzo.ai). Licensed Apache-2.0 OR MIT, at your option.
