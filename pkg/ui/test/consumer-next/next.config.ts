import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

const require = createRequire(import.meta.url)
const withGui = require('@hanzo/ui/next') as (config: NextConfig, rootDir: string) => NextConfig

export default withGui(
  {
    output: 'export',
  },
  dirname(fileURLToPath(import.meta.url)),
)
