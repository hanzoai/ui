import { useState } from 'react'
import { Button, Text, XStack, YStack } from '@hanzo/ui'
import { A2UISurface, A2UIWorkbench, HANZO_A2UI_CATALOG_ID, type A2UIActionEvent } from '@hanzo/ui/a2ui'

const PRESETS: Array<{ id: string; label: string; title: string; payload: string }> = [
  {
    id: 'release-scheduler',
    label: 'Release Scheduler',
    title: 'ReleaseScheduler',
    payload: JSON.stringify(
      {
        version: 'v1.0',
        createSurface: {
          surfaceId: 'release-scheduler',
          catalogId: HANZO_A2UI_CATALOG_ID,
          root: 'card',
          dataModel: {
            releaseTag: '@hanzo/ui@8.35.1',
            deployDate: '2026-12-01',
            targetEnv: 'production',
            canaryOnly: true,
            internalDeployToken: 'kms://prod/deploy-secret-never-sent',
          },
          components: [
            {
              id: 'card',
              component: 'Card',
              title: 'Schedule Release',
              subtitle: 'Card + DateTimeInput + ChoicePicker + Button · undeclared dataModel keys stay private.',
              children: ['headerRow', 'dateField', 'envPicker', 'canaryCheck', 'actions'],
            },
            {
              id: 'headerRow',
              component: 'Row',
              justify: 'spaceBetween',
              children: ['pkgText', 'statusBadge'],
            },
            { id: 'pkgText', component: 'Text', text: { '@path': '/releaseTag' }, usageHint: 'code' },
            { id: 'statusBadge', component: 'Badge', text: 'CI Green', variant: 'success' },
            {
              id: 'dateField',
              component: 'DateTimeInput',
              label: 'Rollout Date',
              enableDate: true,
              value: { '@path': '/deployDate' },
            },
            {
              id: 'envPicker',
              component: 'ChoicePicker',
              label: 'Target Environment',
              value: { '@path': '/targetEnv' },
              options: [
                { value: 'staging', label: 'Staging' },
                { value: 'canary', label: 'Canary (10%)' },
                { value: 'production', label: 'Production' },
              ],
            },
            {
              id: 'canaryCheck',
              component: 'CheckBox',
              label: 'Run smoke verification before promoting',
              value: { '@path': '/canaryOnly' },
            },
            {
              id: 'actions',
              component: 'Row',
              justify: 'end',
              children: ['dryRunBtn', 'shipBtn'],
            },
            {
              id: 'dryRunBtn',
              component: 'Button',
              label: 'Dry Run',
              variant: 'outline',
              action: {
                event: {
                  name: 'dry_run_release',
                  context: {
                    releaseTag: { '@path': '/releaseTag' },
                    targetEnv: { '@path': '/targetEnv' },
                  },
                },
              },
            },
            {
              id: 'shipBtn',
              component: 'Button',
              label: 'Approve & Schedule',
              primary: true,
              action: {
                event: {
                  name: 'schedule_release',
                  context: {
                    releaseTag: { '@path': '/releaseTag' },
                    deployDate: { '@path': '/deployDate' },
                    targetEnv: { '@path': '/targetEnv' },
                    canaryOnly: { '@path': '/canaryOnly' },
                  },
                },
              },
            },
          ],
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'model-benchmark',
    label: 'Model Benchmark',
    title: 'ModelBenchmark',
    payload: JSON.stringify(
      {
        version: 'v1.0',
        createSurface: {
          surfaceId: 'model-benchmark',
          catalogId: HANZO_A2UI_CATALOG_ID,
          root: 'card',
          dataModel: {
            suite: 'SWE-bench Verified · 500 tasks',
            selectedModel: 'zen-4-pro',
            zenScore: 78,
            flashScore: 64,
            runs: [
              { model: 'zen-4-pro · 78.4% pass · 1.2s TTFT' },
              { model: 'zen-4-flash · 64.1% pass · 0.3s TTFT' },
              { model: 'zen-4-mini · 56.8% pass · 0.18s TTFT' },
            ],
            evalClusterKey: 'kms://eval/internal-cluster-token',
          },
          components: [
            {
              id: 'card',
              component: 'Card',
              title: 'Model Benchmark Comparator',
              subtitle: { '@path': '/suite' },
              children: ['tabs', 'divider', 'footer'],
            },
            {
              id: 'tabs',
              component: 'Tabs',
              tabItems: [
                { value: 'scores', title: 'Scores', child: 'scoresCol' },
                { value: 'runs', title: 'Run Log', child: 'runsList' },
              ],
            },
            {
              id: 'scoresCol',
              component: 'Column',
              gap: 'sm',
              children: ['badges', 'p1', 'p2'],
            },
            {
              id: 'badges',
              component: 'Row',
              children: ['b1', 'b2'],
            },
            { id: 'b1', component: 'Badge', text: 'zen-4-pro · Leader', variant: 'success' },
            { id: 'b2', component: 'Badge', text: 'Zero-shot', variant: 'outline' },
            { id: 'p1', component: 'Progress', label: 'zen-4-pro pass@1', value: { '@path': '/zenScore' }, max: 100 },
            { id: 'p2', component: 'Progress', label: 'zen-4-flash pass@1', value: { '@path': '/flashScore' }, max: 100 },
            {
              id: 'runsList',
              component: 'List',
              children: { template: { componentId: 'runItem', path: '/runs' } },
            },
            { id: 'runItem', component: 'Text', text: { '@path': 'model' }, usageHint: 'code' },
            { id: 'divider', component: 'Divider' },
            {
              id: 'footer',
              component: 'Row',
              justify: 'spaceBetween',
              children: ['caption', 'promoteBtn'],
            },
            { id: 'caption', component: 'Text', text: 'Active route: zen-4-pro', usageHint: 'caption' },
            {
              id: 'promoteBtn',
              component: 'Button',
              label: 'Set Default Model',
              primary: true,
              action: {
                event: {
                  name: 'promote_model',
                  context: {
                    model: { '@path': '/selectedModel' },
                    score: { '@path': '/zenScore' },
                  },
                },
              },
            },
          ],
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'config-form',
    label: 'Config Form',
    title: 'ParameterConfigForm',
    payload: JSON.stringify(
      {
        version: 'v1.0',
        createSurface: {
          surfaceId: 'parameter-config',
          catalogId: HANZO_A2UI_CATALOG_ID,
          root: 'card',
          dataModel: {
            endpoint: 'https://api.hanzo.ai/v1',
            streaming: true,
            temperature: 0.3,
            strictSchema: true,
            apiKeyHash: 'sha256:private-never-dispatched',
          },
          components: [
            {
              id: 'card',
              component: 'Card',
              title: 'Inference Parameters',
              subtitle: 'TextField + Switch + Slider + CheckBox with two-way RFC 6901 @path bindings.',
              children: ['endpointField', 'streamSwitch', 'tempSlider', 'strictCheck', 'actions'],
            },
            {
              id: 'endpointField',
              component: 'TextField',
              label: 'Gateway Endpoint',
              value: { '@path': '/endpoint' },
              checks: [{ call: 'required', message: 'Endpoint URL is required' }],
            },
            {
              id: 'streamSwitch',
              component: 'Switch',
              label: 'Enable token streaming (SSE)',
              value: { '@path': '/streaming' },
            },
            {
              id: 'tempSlider',
              component: 'Slider',
              label: 'Temperature',
              min: 0,
              max: 2,
              step: 0.1,
              value: { '@path': '/temperature' },
            },
            {
              id: 'strictCheck',
              component: 'CheckBox',
              label: 'Enforce strict JSON Schema output',
              value: { '@path': '/strictSchema' },
            },
            {
              id: 'actions',
              component: 'Row',
              justify: 'end',
              children: ['applyBtn'],
            },
            {
              id: 'applyBtn',
              component: 'Button',
              label: 'Apply Config',
              primary: true,
              action: {
                event: {
                  name: 'apply_inference_config',
                  context: {
                    endpoint: { '@path': '/endpoint' },
                    streaming: { '@path': '/streaming' },
                    temperature: { '@path': '/temperature' },
                    strictSchema: { '@path': '/strictSchema' },
                  },
                },
              },
            },
          ],
        },
      },
      null,
      2,
    ),
  },
]

/** Interactive Workbench — switch presets, edit A2UI 1.0 JSON live, inspect zero-trust action payloads, and view compiled @hanzo/ui TSX. */
export function InteractiveWorkbench() {
  const [presetId, setPresetId] = useState(PRESETS[0]!.id)
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]!

  return (
    <YStack width="100%" gap="$3">
      <XStack flexWrap="wrap" gap="$2">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant={p.id === preset.id ? 'secondary' : 'outline'}
            onPress={() => setPresetId(p.id)}
          >
            {p.label}
          </Button>
        ))}
      </XStack>
      <A2UIWorkbench title={preset.title} initialPayload={preset.payload} />
    </YStack>
  )
}

/** Standalone Surface — render any A2UI 1.0 message directly and receive zero-trust action events. */
export function StandaloneSurface() {
  const [last, setLast] = useState<A2UIActionEvent | null>(null)
  return (
    <YStack width="100%" gap="$3">
      <A2UISurface
        payload={PRESETS[0]!.payload}
        onAction={(ev) => setLast(ev)}
      />
      {last ? (
        <Text fontFamily="$mono" fontSize="$2" color="$color11">
          {JSON.stringify({ surfaceId: last.surfaceId, name: last.name, context: last.context })}
        </Text>
      ) : null}
    </YStack>
  )
}
