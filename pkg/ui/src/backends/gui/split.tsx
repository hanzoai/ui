/**
 * Host-agnostic resizable side-panel split layout primitive (`SideProvider`,
 * `useSide`, `useSplit`). Zero React re-renders during drag; persists settled
 * widths via optional `onSaveWidth` callback.
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

const FLOOR = 240
const WIDTH = 480
const MAIN = 360
const QUIET = 400

export interface Side {
  main: string
  hidden: boolean
  show: () => void
  full: boolean
  fill: (on: boolean) => void
}

const Context = createContext<Side | null>(null)

export const SideProvider = Context.Provider

export const useSide = (): Side | null => useContext(Context)

function look(width: number, hidden: boolean): Record<string, string> {
  return hidden
    ? { width: 'auto', flexGrow: '1', flexShrink: '1', minWidth: '0px', maxWidth: 'none', marginInlineStart: '0px', gridColumnStart: 'pane' }
    : { width: `${width}px`, flexGrow: '', flexShrink: '0', minWidth: `${FLOOR}px`, maxWidth: `calc(100vw - ${MAIN}px)`, marginInlineStart: '', gridColumnStart: '' }
}

const FULL: Record<string, string> = {
  position: 'fixed',
  inset: '0px',
  zIndex: '60',
  width: 'auto',
  maxWidth: 'none',
  minWidth: '0px',
  marginInlineStart: '0px',
  borderRadius: '0px',
  backgroundColor: 'var(--background)',
  backdropFilter: 'none',
}

const write = (el: HTMLElement | null, style: Record<string, string>) => {
  for (const [k, v] of Object.entries(style)) el?.style.setProperty(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), v)
}

export interface Split {
  side: Side
  main: (el: unknown) => void
  aside: (el: unknown) => void
  grip: { side: 'left' | 'right'; span: number; floor: number; ceil: number; reset: number; onSpan: (n: number) => void; onKeep: (n: number) => void; onShut: () => void } | null
}

export interface SplitOptions {
  initialWidth?: number
  onSaveWidth?: (width: number) => void | Promise<unknown>
  dir?: 'ltr' | 'rtl'
}

export function useSplit(open: boolean, main: string, onShut: () => void, options?: SplitOptions): Split {
  const dir = options?.dir ?? 'ltr'
  const kept = options?.initialWidth
  const [width, setWidth] = useState(() => Math.max(FLOOR, kept ?? WIDTH))
  const [hidden, setHidden] = useState(false)
  const [full, setFull] = useState(false)
  const [room, setRoom] = useState(0)
  const [els, setEls] = useState<{ main: HTMLElement | null; aside: HTMLElement | null }>({ main: null, aside: null })
  const now = useRef({ width, room: 0, gap: 0, hidden })
  now.current.width = width
  now.current.hidden = hidden
  const saving = useRef<{ timer: ReturnType<typeof setTimeout> | undefined; width: number }>({ timer: undefined, width: 0 })
  const onSaveRef = useRef(options?.onSaveWidth)
  onSaveRef.current = options?.onSaveWidth

  const paint = useCallback(
    (n: number, pulled = true) => {
      const { room: curRoom, gap } = now.current
      if (!curRoom) return { hide: false, drawn: n }
      const hide = pulled && curRoom - gap - n < MAIN / 2
      const drawn = hide ? curRoom : Math.max(FLOOR, Math.min(n, curRoom - gap - MAIN))
      write(els.aside, look(drawn, hide))
      if (els.main) els.main.style.display = hide ? 'none' : ''
      return { hide, drawn }
    },
    [els],
  )

  useEffect(() => {
    const { main: m, aside: a } = els
    if (!m || !a || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      if (a.style.position === 'fixed') return
      const shown = m.style.display !== 'none'
      if (shown) now.current.gap = parseFloat(getComputedStyle(a).marginInlineStart) || 0
      const total = Math.round((shown ? m.getBoundingClientRect().width + now.current.gap : 0) + a.getBoundingClientRect().width)
      if (Math.abs(total - now.current.room) < 2) return
      now.current.room = total
      setRoom(total)
      if (shown) paint(now.current.width, false)
    }
    const watch = new ResizeObserver(measure)
    watch.observe(m)
    watch.observe(a)
    return () => watch.disconnect()
  }, [els, paint])

  useEffect(() => {
    if (kept && kept !== now.current.width) setWidth(Math.max(FLOOR, kept))
  }, [kept])

  const flush = useCallback(() => {
    const s = saving.current
    if (s.timer === undefined) return
    clearTimeout(s.timer)
    s.timer = undefined
    void Promise.resolve(onSaveRef.current?.(s.width)).catch(() => {})
  }, [])

  const save = useCallback(
    (n: number) => {
      clearTimeout(saving.current.timer)
      saving.current = { width: n, timer: onSaveRef.current ? setTimeout(flush, QUIET) : undefined }
    },
    [flush],
  )

  useEffect(() => flush, [flush])

  const keep = useCallback(
    (n: number) => {
      const { hide, drawn } = paint(n)
      setHidden(hide)
      if (hide) return
      setWidth(drawn)
      save(drawn)
    },
    [paint, save],
  )

  useEffect(() => {
    if (open) return
    setHidden(false)
    setFull(false)
  }, [open])

  useEffect(() => {
    if (!full) return
    const leave = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      setFull(false)
    }
    window.addEventListener('keydown', leave)
    return () => window.removeEventListener('keydown', leave)
  }, [full])

  const show = useCallback(() => {
    setHidden(false)
    const curRoom = now.current.room
    if (curRoom) paint(Math.min(now.current.width, curRoom - now.current.gap - MAIN))
  }, [paint])

  const side = useMemo<Side>(() => ({ main, hidden: open && hidden, show, full: open && full, fill: setFull }), [main, open, hidden, full, show])
  const mainRef = useCallback((el: unknown) => setEls((was) => (was.main === el ? was : { ...was, main: el instanceof HTMLElement ? el : null })), [])
  const asideRef = useCallback((el: unknown) => setEls((was) => (was.aside === el ? was : { ...was, aside: el instanceof HTMLElement ? el : null })), [])

  const across = room ? Math.max(FLOOR, Math.min(width, room - now.current.gap - MAIN)) : width
  useLayoutEffect(() => {
    const fullStyle = Object.fromEntries(Object.entries(FULL).map(([k, v]) => [k, side.full ? v : '']))
    write(els.aside, { ...fullStyle, ...look(across, side.hidden), ...(side.full ? FULL : null) })
    if (els.main) els.main.style.display = side.hidden ? 'none' : ''
  }, [els, across, side.hidden, side.full])

  return {
    side,
    main: mainRef,
    aside: asideRef,
    grip: side.full
      ? null
      : { side: dir === 'rtl' ? 'left' : 'right', span: side.hidden ? room : across, floor: FLOOR, ceil: Math.max(FLOOR, room), reset: WIDTH, onSpan: (n) => void paint(n), onKeep: keep, onShut },
  }
}
