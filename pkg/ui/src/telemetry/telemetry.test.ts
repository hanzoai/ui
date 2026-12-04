import { describe, expect, it } from 'vitest'
import { analyticsEmbedUrl, insightsEmbedUrl, telemetryBetaEnabled, websiteIdOf } from './url'

describe('@hanzo/ui/telemetry', () => {
  it('derives the deterministic UUIDv5 websiteId matching hanzo/analytics', () => {
    expect(websiteIdOf('lecce', 'lecce')).toBe('76f7f10b-20d7-5ebe-a355-937da8e755e3')
    expect(websiteIdOf('hanzo', 'hanzo-ai')).not.toBe(websiteIdOf('lecce', 'lecce'))
  })

  it('builds org/project scoped Analytics and Insights embed URLs', () => {
    expect(analyticsEmbedUrl('lecce', 'lecce')).toBe(
      'https://analytics.hanzo.ai/websites/76f7f10b-20d7-5ebe-a355-937da8e755e3?embed=1&org=lecce&project=lecce',
    )
    expect(insightsEmbedUrl('lecce', 'lecce', 'https://lecce.hanzo.app')).toBe(
      'https://insights.hanzo.ai/?embed=1&org=lecce&project=lecce&host=lecce.hanzo.app',
    )
  })

  it('keeps embedded telemetry beta-gated to Hanzo and lecce orgs', () => {
    expect(telemetryBetaEnabled('hanzo')).toBe(true)
    expect(telemetryBetaEnabled('lecce')).toBe(true)
    expect(telemetryBetaEnabled('acme')).toBe(false)
    expect(telemetryBetaEnabled('')).toBe(false)
  })
})
