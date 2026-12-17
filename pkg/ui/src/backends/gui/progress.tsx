'use client'

/**
 * Progress — a crisp, thin horizontal line/slit bar; `value` is 0–100, or
 * `null` for "working, how far unknown".
 *
 * Default (`line`): square ends (`rounded={0}`), subtle `$edge` track, `$ink`
 * fill, 3px (`sm`) or 4px (`md`) height. Pass `segments={3}` to render 3
 * horizontal slits that fill continuously by percentage across the whole flow.
 * Pass `variant="pill"` only when an explicitly rounded bar is requested.
 *
 * `value={null}` draws the indeterminate sweep: a quarter-width bar crossing
 * the track every 1.5s (`data-motion="sweep"`, stopped under reduced motion).
 */
import { Progress as GuiProgress, View } from '@hanzo/gui'
import { sx } from '../../sx'
import type { ComponentProps } from 'react'
import { slot } from './slot'

export type ProgressProps = Omit<ComponentProps<typeof GuiProgress>, 'size'> & {
  /**
   * Class for the moving bar, not the track. Callers colour the bar by
   * threshold (green/amber/red), which the track's own className cannot express
   * because they are different elements. Reaches the DOM on web; inert on
   * native, where gui paints from tokens.
   */
  indicatorClassName?: string
  /** The moving bar's colour, a theme token: a status rung where the value is a state. */
  indicatorColor?: ComponentProps<typeof GuiProgress.Indicator>['bg']
  /** `line` (default — crisp thin horizontal slit) or `pill` (explicitly rounded). */
  variant?: 'line' | 'pill'
  /** Thickness: `sm` 3px or `md` 4px (default). */
  size?: 'sm' | 'md'
  /** `line` only: `square` ends (default) or `round`. A name of its own, since `rounded` is gui's corner style. */
  ends?: 'square' | 'round'
  /** `line` only: draw the track under the bar (default `true`). */
  track?: boolean
  /** Split the horizontal bar into N equal thin slits (e.g. `3`) that fill continuously by `%`. */
  segments?: number
  /** Gap in px between slits when `segments` > 1 (default `4`). */
  segmentGap?: number
}

const HEIGHT = { sm: 3, md: 4 } as const

const Progress = ({
  value,
  indicatorClassName,
  indicatorColor,
  variant = 'line',
  size = 'md',
  ends = 'square',
  track = true,
  segments,
  segmentGap = 4,
  height,
  ...props
}: ProgressProps) => {
  const indeterminate = value === null
  const line = variant === 'line'
  const v = Math.max(0, Math.min(100, value ?? 0))
  const rounded = !line || ends === 'round'
  const barHeight = height ?? HEIGHT[size]
  const segCount = typeof segments === 'number' && Number.isFinite(segments) ? Math.floor(segments) : 0

  if (segCount > 1) {
    return (
      <View
        {...slot('progress')}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : Math.round(v)}
        data-variant={variant}
        data-segments={segCount}
        display="flex"
        flexDirection="row"
        width="100%"
        gap={segmentGap}
        {...(props as ComponentProps<typeof View>)}
      >
        {Array.from({ length: segCount }, (_, i) => {
          const fill = indeterminate
            ? 0
            : Math.max(0, Math.min(100, Math.round((v * segCount - i * 100) * 100) / 100))
          return (
            <View
              key={i}
              {...slot('progress-segment')}
              data-segment-index={i}
              flex={1}
              height={barHeight}
              bg={track ? '$edge' : 'transparent'}
              rounded={rounded ? '$10' : 0}
              overflow="hidden"
            >
              {indeterminate ? (
                <View
                  {...slot('progress-indicator')}
                  data-motion="sweep"
                  width="25%"
                  height="100%"
                  rounded={rounded ? '$10' : 0}
                  bg={indicatorColor ?? '$ink'}
                  {...sx(indicatorClassName)}
                />
              ) : (
                <View
                  {...slot('progress-indicator')}
                  height="100%"
                  rounded={rounded ? '$10' : 0}
                  bg={indicatorColor ?? '$ink'}
                  style={{ width: `${fill}%`, transition: 'width 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                  {...sx(indicatorClassName)}
                />
              )}
            </View>
          )
        })}
      </View>
    )
  }

  return (
    <GuiProgress
      {...slot('progress')}
      data-variant={variant}
      value={indeterminate ? null : v}
      height={barHeight}
      width="100%"
      bg={line ? (track ? '$edge' : 'transparent') : '$edge'}
      rounded={rounded ? '$10' : 0}
      overflow="hidden"
      {...props}
    >
      {indeterminate ? (
        <View
          {...slot('progress-indicator')}
          data-motion="sweep"
          width="25%"
          height="100%"
          rounded={rounded ? '$10' : 0}
          bg={indicatorColor ?? (line ? '$ink' : '$soft')}
          {...sx(indicatorClassName)}
        />
      ) : line ? (
        <View
          {...slot('progress-indicator')}
          height="100%"
          rounded={rounded ? '$10' : 0}
          bg={indicatorColor ?? '$ink'}
          // Inline, as Textarea's grown height is: a style prop would mint an
          // atomic class per value, and no sheet can ship a hundred of them.
          style={{ width: `${v}%`, transition: 'width 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          {...sx(indicatorClassName)}
        />
      ) : (
        <GuiProgress.Indicator
          {...slot('progress-indicator')}
          // Same reason as the slider's fill: `$ink` is the foreground rung, and
          // a type colour stretched across a bar is a lit slab. 6.93:1 over the
          // track against WCAG 1.4.11's 3:1 — legible with room to spare, and no
          // longer competing with the text beside it for attention.
          bg={indicatorColor ?? '$soft'}
          {...sx(indicatorClassName)}
        />
      )}
    </GuiProgress>
  )
}

export { Progress }
