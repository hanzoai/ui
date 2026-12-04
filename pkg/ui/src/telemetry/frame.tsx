'use client'

import { SizableText, XStack, YStack } from '@hanzo/gui'
import { ExternalLink, RefreshCcw } from '@hanzogui/lucide-icons-2'
import { useEffect, useMemo, useRef, useState } from 'react'
import { analyticsEmbedUrl, insightsEmbedUrl } from './url'

export interface ProjectTelemetryFrameProps {
  kind: 'analytics' | 'insights'
  org: string
  slug: string
  siteUrl?: string
  token?: string | (() => string | null) | null
}

export function ProjectTelemetryFrame({ kind, org, slug, siteUrl, token }: ProjectTelemetryFrameProps) {
  const [turn, setTurn] = useState(0)
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const src = useMemo(
    () => (kind === 'analytics' ? analyticsEmbedUrl(org, slug, true) : insightsEmbedUrl(org, slug, siteUrl, true)),
    [kind, org, slug, siteUrl],
  )
  const externalHref = useMemo(
    () => (kind === 'analytics' ? analyticsEmbedUrl(org, slug, false) : insightsEmbedUrl(org, slug, siteUrl, false)),
    [kind, org, slug, siteUrl],
  )
  const hostOrigin = kind === 'analytics' ? 'https://analytics.hanzo.ai' : 'https://insights.hanzo.ai'

  const postHost = () => {
    const win = frameRef.current?.contentWindow
    if (!win) return
    const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    const resolvedToken = typeof token === 'function' ? token() : token
    try {
      win.postMessage(
        {
          type: 'hanzo:host',
          theme: dark ? 'dark' : 'light',
          org,
          project: slug,
          ...(siteUrl ? { siteUrl } : {}),
          ...(resolvedToken ? { token: resolvedToken } : {}),
        },
        hostOrigin,
      )
    } catch {
      /* ignore detached frame */
    }
  }

  useEffect(() => {
    postHost()
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== hostOrigin || e.source !== frameRef.current?.contentWindow) return
      const data = e.data as { type?: unknown } | null
      if (data?.type === 'hanzo:ready') postHost()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org, slug, siteUrl, token, hostOrigin])

  return (
    <YStack flex={1} minH={0} bg="$background" data-slot={`project-${kind}-pane`}>
      <XStack items="center" justify="space-between" px="$3" py="$2" borderBottomWidth={1} borderColor="$borderColor" shrink={0}>
        <SizableText size="$2" color="$color11">
          {kind === 'analytics' ? `Hanzo Analytics · ${org || 'org'}/${slug || 'project'}` : `Hanzo Insights · ${org || 'org'}/${slug || 'project'}`}
        </SizableText>
        <XStack items="center" gap="$2">
          <XStack render="button" aria-label="Reload" onClick={() => setTurn((n) => n + 1)} p="$1.5" rounded="$2">
            <RefreshCcw size={14} />
          </XStack>
          <a
            href={externalHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in new tab"
            style={{ display: 'inline-flex', alignItems: 'center', color: 'inherit', padding: 4 }}
          >
            <ExternalLink size={14} />
          </a>
        </XStack>
      </XStack>
      <iframe
        key={`${kind}:${src}:${turn}`}
        ref={frameRef}
        title={kind === 'analytics' ? `Hanzo Analytics (${org}/${slug})` : `Hanzo Insights (${org}/${slug})`}
        src={src}
        allow="clipboard-read; clipboard-write; fullscreen"
        onLoad={postHost}
        style={{ width: '100%', height: '100%', border: 0, flex: 1 }}
      />
    </YStack>
  )
}
