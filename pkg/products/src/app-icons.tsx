/**
 * Canonical React renderer for the 99 First-Party Hanzo Application Icons (HIP-0504).
 *
 * Entry point: `@hanzo/products/app-icons` (also re-exported from `@hanzo/products/icons`).
 * Zero `@hanzogui/lucide-icons-2` dependency; zero raw HTML injection; monochrome
 * `currentColor` default with optional rounded-square tile, subtle Hanzo corner
 * mark, dark/light theme support, and CSS custom property overrides:
 *
 * - `--hanzo-app-icon-bg`     (tile background fill)
 * - `--hanzo-app-icon-border` (tile hairline border)
 * - `--hanzo-app-icon-fg`     (glyph foreground paint)
 * - `--hanzo-app-icon-accent` (suite / accent tint override)
 */
import type { ReactElement, SVGProps } from "react"
import {
  APP_ICON_DEFS,
  APP_ICON_STROKE_WIDTH,
  APP_ICON_TILE_THEMES,
  APP_ICON_VIEWBOX,
  HANZO_CORNER_MARK_PATHS,
  SUITE_ACCENTS,
  hasAppIcon,
  type AppIconElement,
  type AppIconId,
  type AppIconTheme,
  type AppIconVariant,
} from "./app-icons-registry"

export * from "./app-icons-registry"

export interface AppIconProps extends Omit<SVGProps<SVGSVGElement>, "id" | "children"> {
  /** Canonical app slug (one of the 99 first-party Hanzo applications). */
  id: AppIconId
  /** Width and height in px or CSS length (default: 24). */
  size?: number | string
  /** Wrap the glyph inside a rounded-square app tile (default: false). */
  framed?: boolean
  /** Color mode: "monochrome" (HIP-0504 default) or "suite" (curated suite tint). */
  variant?: AppIconVariant
  /** Tile color scheme when `framed` is true (default: "auto" via CSS variables). */
  theme?: AppIconTheme | "auto"
  /** Explicit accent color override (CSS color, hex, or `var(--...)`). */
  accent?: string
  /** Override base stroke width on the 32×32 optical grid (default: 1.75). */
  strokeWidth?: number
  /** Show the subtle Hanzo geometric micro-mark in the top-right corner of a framed tile. */
  cornerMark?: boolean
  /** Override accessible label (default: `${def.name} icon`). */
  label?: string
  /** Mark icon as purely decorative (`aria-hidden={true}`, omits `role="img"`). */
  decorative?: boolean
}

function renderReactElement(el: AppIconElement, index: number, color: string, baseStroke: number): ReactElement {
  const resolvePaint = (paint: "none" | "currentColor" | undefined, fallback: string) => {
    if (paint === "none") return "none"
    if (paint === "currentColor") return color
    return fallback
  }

  const stroke = resolvePaint(el.stroke, color)
  const strokeWidth = stroke === "none" ? undefined : (el.strokeWidth ?? baseStroke)
  const common = {
    stroke: stroke === color ? undefined : stroke,
    strokeWidth: strokeWidth === baseStroke ? undefined : strokeWidth,
    strokeDasharray: "strokeDasharray" in el ? el.strokeDasharray : undefined,
    strokeLinecap: "strokeLinecap" in el ? el.strokeLinecap : undefined,
    strokeLinejoin: "strokeLinejoin" in el ? el.strokeLinejoin : undefined,
    opacity: el.opacity,
  }

  switch (el.tag) {
    case "path":
      return (
        <path
          key={index}
          d={el.d}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
    case "circle":
      return (
        <circle
          key={index}
          cx={el.cx}
          cy={el.cy}
          r={el.r}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
    case "rect":
      return (
        <rect
          key={index}
          x={el.x}
          y={el.y}
          width={el.width}
          height={el.height}
          rx={el.rx}
          ry={el.ry}
          transform={el.transform}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
    case "line":
      return <line key={index} x1={el.x1} y1={el.y1} x2={el.x2} y2={el.y2} {...common} />
    case "polyline":
      return (
        <polyline
          key={index}
          points={el.points}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
    case "polygon":
      return (
        <polygon
          key={index}
          points={el.points}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
    case "ellipse":
      return (
        <ellipse
          key={index}
          cx={el.cx}
          cy={el.cy}
          rx={el.rx}
          ry={el.ry}
          transform={el.transform}
          fill={resolvePaint(el.fill, "none")}
          fillOpacity={el.fillOpacity}
          {...common}
        />
      )
  }
}

/**
 * First-party Hanzo Application Icon component.
 *
 * Renders any of the 99 canonical Hanzo app icons cleanly at any size
 * (16 / 24 / 32 / 64 / 128 / 256 / 512 / 1024px) as either a bare monochrome
 * glyph or a rounded-square app tile with dark/light theme & CSS variable support.
 */
export function AppIcon({
  id,
  size = 24,
  framed = false,
  variant = "monochrome",
  theme = "auto",
  accent,
  strokeWidth,
  cornerMark = false,
  label,
  decorative = false,
  className,
  style,
  ...rest
}: AppIconProps): ReactElement {
  if (!hasAppIcon(id)) {
    throw new Error(`@hanzo/products/app-icons: unknown app icon id "${String(id)}"`)
  }

  const def = APP_ICON_DEFS[id]
  const baseStroke = strokeWidth ?? def.strokeWidth ?? APP_ICON_STROKE_WIDTH
  const resolvedAccent =
    accent ?? (variant === "suite" ? `var(--hanzo-app-icon-accent, ${SUITE_ACCENTS[def.suite]})` : undefined)

  const ariaProps = decorative
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": label ?? `${def.name} icon` }

  if (!framed) {
    const color = resolvedAccent ?? "var(--hanzo-app-icon-fg, currentColor)"
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={APP_ICON_VIEWBOX}
        fill="none"
        stroke={color}
        strokeWidth={baseStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        style={style}
        data-hanzo-app-icon={id}
        data-suite={def.suite}
        data-variant={variant}
        {...ariaProps}
        {...rest}
      >
        {def.elements.map((el, i) => renderReactElement(el, i, color, baseStroke))}
      </svg>
    )
  }

  const fallbackTheme = theme === "light" ? APP_ICON_TILE_THEMES.light : APP_ICON_TILE_THEMES.dark
  const tileBg = `var(--hanzo-app-icon-bg, ${fallbackTheme.bg})`
  const tileBorder = resolvedAccent
    ? resolvedAccent
    : `var(--hanzo-app-icon-border, ${fallbackTheme.border})`
  const glyphColor =
    resolvedAccent ??
    (theme === "auto" ? `var(--hanzo-app-icon-fg, ${fallbackTheme.fg})` : fallbackTheme.fg)
  const framedStroke = Number((baseStroke * 1.1).toFixed(2))

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={APP_ICON_VIEWBOX}
      fill="none"
      className={className}
      style={style}
      data-hanzo-app-icon={id}
      data-suite={def.suite}
      data-variant={variant}
      data-framed="true"
      data-theme={theme}
      {...ariaProps}
      {...rest}
    >
      <rect
        x={1}
        y={1}
        width={30}
        height={30}
        rx={7.5}
        fill={tileBg}
        stroke={tileBorder}
        strokeOpacity={resolvedAccent ? 0.32 : undefined}
        strokeWidth={1}
      />
      {cornerMark ? (
        <g transform="translate(24.2 3.8) scale(0.056)" fill={glyphColor} stroke="none" opacity={0.32}>
          {HANZO_CORNER_MARK_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ) : null}
      <g
        transform="translate(4 4) scale(0.75)"
        stroke={glyphColor}
        strokeWidth={framedStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {def.elements.map((el, i) => renderReactElement(el, i, glyphColor, framedStroke))}
      </g>
    </svg>
  )
}
