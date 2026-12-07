'use client'

/**
 * The page of panes, specimen by specimen: each track list a Course takes, the
 * pane, the media pane that runs to its corner, and the statement — one
 * paragraph, its first sentence in primary ink and the rest in secondary ink at
 * one size, which the type roles compose without a role of their own.
 *
 * Every pane's words say what it is. A Course is a screen tall from 896px up, so
 * this section is tall by design.
 */
import { View } from '@hanzo/gui'

import { Course, Lede, Line, Mosaic, Slab, type Tracks } from '../marketing'
import { Section } from './section'

const TRACKS: readonly { tracks: Tracks; list: string }[] = [
  { tracks: 'whole', list: '1fr' },
  { tracks: 'halves', list: '1fr 1fr' },
  { tracks: 'fifths', list: '2fr 3fr' },
  { tracks: 'mast', list: 'max(392px, 25vw) 1fr' },
]

export const Mosaics = () => (
  <Section name="mosaic">
    <Mosaic width="100%">
      {TRACKS.map(({ tracks, list }) => (
        <Course key={tracks} tracks={tracks}>
          <Slab>
            <Line render="p" m={0}>
              tracks="{tracks}": {list}
            </Line>
          </Slab>
          {tracks === 'whole' ? null : (
            <Slab>
              <Line render="p" m={0}>
                second pane
              </Line>
            </Slab>
          )}
        </Course>
      ))}
      <Course tracks="halves">
        <Slab media data-specimen="media">
          <View flex={1} minH={160} bg="var(--text-faint)">
            <Line render="p" m={16}>
              media: no inset, clipped to the corner
            </Line>
          </View>
        </Slab>
        <Slab data-specimen="statement">
          <Lede m={0} fontSize="$6">
            <Line data-specimen="primary">A statement is one paragraph. </Line>
            Its first sentence is set in primary ink and the rest in secondary ink, at one size.
          </Lede>
        </Slab>
      </Course>
    </Mosaic>
  </Section>
)
