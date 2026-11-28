import type { LoaderProps } from 'one'
import { useLoader } from 'one'
import type { ComponentType } from 'react'

import { Module } from '~/features/module'

export async function generateStaticParams() {
  const { entries } = await import('~/catalog')
  return entries('a2ui').map((e) => ({ name: e.name }))
}

export async function loader({ params }: LoaderProps<{ name: string }>) {
  const { page } = await import('~/catalog')
  return page('a2ui', params.name)
}

const modules = import.meta.glob('../../examples/a2ui/*.tsx', { eager: true }) as Record<string, Record<string, ComponentType>>

export default function Page() {
  const doc = useLoader(loader)
  return <Module doc={doc} examples={modules[`../../examples/a2ui/${doc.name}.tsx`] ?? {}} />
}
