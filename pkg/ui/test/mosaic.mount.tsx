// The page of panes, mounted the way an app mounts it: client-side, so gui's
// atomic rules exist in the document (see `layout.mount.tsx`). Four rows, one
// per track list, then a row of the two panes that are not plain: a media pane
// and a statement. `scripts/mosaic.mjs` measures it; open it by hand with
// `?theme=light` for the other ground.
import { createRoot } from 'react-dom/client'
import { GuiProvider, View } from '@hanzo/gui'

import '../dist/theme.css'
import '../src/styles/motion.css'
import { config } from '../src/gui-config'
import { Course, Lede, Line, Mosaic, Slab, type Tracks } from '../src/marketing'

const light = new URLSearchParams(location.search).get('theme') === 'light'

const TRACKS: Tracks[] = ['halves', 'fifths', 'mast', 'whole']

createRoot(document.getElementById('root')!).render(
  <GuiProvider config={config} defaultTheme={light ? 'light' : 'dark'}>
    <Mosaic data-page>
      {TRACKS.map((tracks) => (
        <Course key={tracks} tracks={tracks} data-row={tracks}>
          <Slab data-pane>
            <Line render="p" m={0} data-text>
              {tracks}
            </Line>
          </Slab>
          {tracks === 'whole' ? null : (
            <Slab data-pane>
              <Line render="p" m={0} data-text>
                {tracks}
              </Line>
            </Slab>
          )}
        </Course>
      ))}
      <Course tracks="halves" data-row="plain">
        <Slab media data-pane="media">
          <View data-fill flex={1} minH={120} bg="var(--text-faint)" />
        </Slab>
        <Slab data-pane="statement">
          <Lede m={0} fontSize="$6" data-statement>
            <Line data-primary>One sentence in primary ink. </Line>
            The rest in secondary ink.
          </Lede>
        </Slab>
      </Course>
    </Mosaic>
  </GuiProvider>,
)
