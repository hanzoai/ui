/**
 * The grip between two panes, one for every edge: the sidebar's, the side
 * panel's, a run's chat against its work. Wraps `Grip` with its `inline` bar
 * (drawn only while it is reached for), centred across the gutter so each edge
 * looks and moves the same.
 */
import { Grip, type GripProps } from './grip'

const DEFAULT_GAP = 'var(--pane-gap, 8px)'

export type GutterProps = Omit<GripProps, 'bar'> & { gap?: string | number; inset?: number }

export function Gutter({ side, gap = DEFAULT_GAP, inset = 0, ...rest }: GutterProps) {
  const g = typeof gap === 'number' ? `${gap}px` : gap
  const band = `max(8px, ${g})` as `var(--${string})`
  const at = (w: string) => `calc(-1 * (${g} + ${w}) / 2 - ${inset}px)`
  const edge = side === 'left' ? 'r' : 'l'
  return (
    <Grip
      side={side}
      bar="inline"
      justify="center"
      width={band}
      {...{ [edge]: at(band) }}
      $touchable={{ width: 44, [edge]: at('44px') }}
      {...rest}
    />
  )
}
