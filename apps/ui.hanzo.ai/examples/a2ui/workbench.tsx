import { useState } from 'react'
import { Text, YStack } from '@hanzo/ui'
import { A2UIWorkbench, HANZO_A2UI_CATALOG_ID } from '@hanzo/ui/a2ui'

const PAYLOAD = JSON.stringify(
  {
    version: 'v1.0',
    createSurface: {
      surfaceId: 'cluster-scale',
      catalogId: HANZO_A2UI_CATALOG_ID,
      root: 'card',
      dataModel: {
        cluster: 'hanzo-k8s',
        replicas: 3,
        autoscale: true,
        kubeSecret: 'kms://k8s/private-token',
      },
      components: [
        {
          id: 'card',
          component: 'Card',
          title: 'Scale Workload',
          subtitle: 'Edit JSON or inspect compiled @hanzo/ui TSX across tabs.',
          children: ['clusterField', 'replicasSlider', 'autoSwitch', 'applyBtn'],
        },
        { id: 'clusterField', component: 'TextField', label: 'Cluster', value: { '@path': '/cluster' } },
        { id: 'replicasSlider', component: 'Slider', label: 'Replicas', min: 1, max: 12, step: 1, value: { '@path': '/replicas' } },
        { id: 'autoSwitch', component: 'Switch', label: 'Horizontal Pod Autoscaler', value: { '@path': '/autoscale' } },
        {
          id: 'applyBtn',
          component: 'Button',
          label: 'Apply Scaling',
          primary: true,
          action: {
            event: {
              name: 'scale_workload',
              context: {
                cluster: { '@path': '/cluster' },
                replicas: { '@path': '/replicas' },
                autoscale: { '@path': '/autoscale' },
              },
            },
          },
        },
      ],
    },
  },
  null,
  2,
)

/** Live Review, Edit & Codegen — preview the surface, edit JSONL live, and copy or save compiled @hanzo/ui TSX. */
export function Default() {
  const [savedLen, setSavedLen] = useState<number | null>(null)
  return (
    <YStack width="100%" gap="$2">
      <A2UIWorkbench
        title="ClusterScale"
        initialPayload={PAYLOAD}
        onSave={(_, tsx) => setSavedLen(tsx.length)}
      />
      {savedLen !== null ? (
        <Text fontFamily="$mono" fontSize="$2" color="$color11">
          Saved compiled TSX ({savedLen} chars)
        </Text>
      ) : null}
    </YStack>
  )
}
