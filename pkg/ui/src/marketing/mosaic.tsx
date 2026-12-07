'use client'

/**
 * A page made of full-screen panes with a thin gutter.
 *
 *   Mosaic  the page's frame: 6px of margin on every side and 6px between rows
 *   Course  one row of panes: a grid with a 6px gap that fills the screen
 *   Slab    one pane: a rounded surface that holds a screen's worth of content
 *
 * A Course is one column, the panes stacked in source order, until the viewport
 * is 896px (56rem) wide. From there it is at least one screen tall less the
 * frame (`100svh - 12px`) and may grow with its content; `tracks` names how the
 * panes divide the width:
 *
 *   whole    1fr                     one pane across
 *   halves   1fr 1fr                 two equal panes
 *   fifths   2fr 3fr                 a narrow pane beside a wide one
 *   mast     max(392px, 25vw) 1fr    a side column that is a quarter of the screen
 *                                    and never under 392px, then the rest
 *
 * `fr` tracks split the width left after the gap, so at 1440 wide `fifths` is
 * 568.8 and 853.2. A Slab may be narrower than its content (`minWidth` 0), so a
 * long word wraps inside its pane and never stretches the track.
 *
 * A Slab sits on the card ground with the hairline edge every card draws, so it
 * reads against the page in both themes, and rounds with the corner a Leaf
 * does. Its content is inset 24px, and 65px from 896 up; `media` removes the
 * inset and clips what is inside to the corner, for a picture or a video that
 * runs to the edge. There is no motion in any of it.
 *
 * `$wide` is the 896px query the config names (`src/gui-config.ts`); a caller
 * can answer it the way it answers `$lg`.
 */
import { View, type ViewProps } from '@hanzo/gui'

import { slot } from '../backends/gui/slot'
import type { Loose } from './loose'

export type MosaicProps = Loose<Omit<ViewProps, 'render'>> & {
  render?: ViewProps['render']
}

/** The margin round the page and the gap between panes, in px. */
const GUTTER = 6

const TRACKS = {
  whole: '1fr',
  halves: '1fr 1fr',
  fifths: '2fr 3fr',
  mast: 'max(392px, 25vw) 1fr',
} as const

export type Tracks = keyof typeof TRACKS

export type CourseProps = MosaicProps & {
  /** How the panes divide the width from 896px up. Below it there is one column. */
  tracks?: Tracks
}

export type SlabProps = MosaicProps & {
  /** No inset, and what is inside is clipped to the corner. */
  media?: boolean
}

/** The page's frame. */
const Mosaic = ({ render, ...p }: MosaicProps) => (
  <View
    {...slot('mosaic')}
    {...(render === undefined ? null : { render })}
    flexDirection="column"
    p={GUTTER}
    gap={GUTTER}
    {...(p as object)}
  />
)

/** One row of panes. */
const Course = ({ render, tracks = 'whole', ...p }: CourseProps) => (
  <View
    {...slot('course')}
    {...(render === undefined ? null : { render })}
    display="grid"
    gridTemplateColumns="1fr"
    gap={GUTTER}
    $wide={{ gridTemplateColumns: TRACKS[tracks], minH: `calc(100svh - ${2 * GUTTER}px)` }}
    {...(p as object)}
  />
)

/** One pane. */
const Slab = ({ render, media = false, ...p }: SlabProps) => (
  <View
    {...slot('slab')}
    {...(render === undefined ? null : { render })}
    minW={0}
    rounded="var(--radius-xl)"
    bg="var(--surface-card)"
    boxShadow={'inset 0 0 0 1px var(--border)' as never}
    {...(media ? { overflow: 'hidden' } : { p: 24, $wide: { p: 65 } })}
    {...(p as object)}
  />
)

export { Mosaic, Course, Slab }
