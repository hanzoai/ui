/**
 * Canonical 99 First-Party Application Icon Registry (HIP-0504).
 *
 * Pure data + standalone SVG serializer (ZERO React dependencies).
 * Every one of the 99 first-party Hanzo applications has its own hand-crafted,
 * geometrically distinct vector glyph on a unified 32×32 optical grid (live
 * area 4..28, default strokeWidth 1.75, round caps/joins, monochrome
 * `currentColor` default).
 *
 * Consumers:
 * - `@hanzo/products` (main barrel): data + `getAppIconSvg` (React-free)
 * - `@hanzo/products/app-icons`: `<AppIcon />` React component + this registry
 * - `@hanzo/products/icons`: legacy Lucide `iconComponent` map + `<AppIcon />` + this registry
 */
import { swatchHex } from "./colors"

/** Canonical viewBox for all 99 first-party application icons. */
export const APP_ICON_VIEWBOX = "0 0 32 32" as const

/** Default stroke weight on the 32×32 optical grid. */
export const APP_ICON_STROKE_WIDTH = 1.75 as const

/** Standard export sizes for web, PWA, Electron, macOS, and Windows pipelines. */
export const APP_ICON_SIZES = [16, 24, 32, 64, 128, 256, 512, 1024] as const

/** The 11 canonical Hanzo application suites (9 apps per suite = 99 apps). */
export const APP_SUITES = [
  "Intelligence",
  "Office",
  "Personal",
  "Design & Photography",
  "Film & Music",
  "Development",
  "Automation",
  "Sales & Commerce",
  "Business Operations",
  "Finance & Analytics",
  "Science & Engineering",
] as const

export type AppSuite = (typeof APP_SUITES)[number]

/**
 * Curated swatch key per suite (resolved through `swatchHex` from `./colors`).
 * Used only when a consumer explicitly opts into `variant: "suite"`; the
 * HIP-0504 default is monochrome (`currentColor`).
 */
export const SUITE_SWATCH_KEYS: Readonly<Record<AppSuite, string>> = {
  Intelligence: "cyan",
  Office: "blue",
  Personal: "sky",
  "Design & Photography": "rose",
  "Film & Music": "orange",
  Development: "teal",
  Automation: "amber",
  "Sales & Commerce": "green",
  "Business Operations": "slate",
  "Finance & Analytics": "lime",
  "Science & Engineering": "red",
}

/** Resolved hex accent per suite for `variant: "suite"`. */
export const SUITE_ACCENTS: Readonly<Record<AppSuite, string>> = Object.freeze(
  Object.fromEntries(APP_SUITES.map((suite) => [suite, swatchHex(SUITE_SWATCH_KEYS[suite])])) as Record<
    AppSuite,
    string
  >,
)

/**
 * Canonical `@hanzo/logo` 5-block geometric H mark (in 67×67 space), scaled
 * into the optional subtle corner mark on framed app tiles.
 */
export const HANZO_CORNER_MARK_PATHS = [
  "M22.21 67V44.6369H0V67H22.21Z",
  "M66.7038 22.3184H22.2534L0.0878906 44.6367H44.4634L66.7038 22.3184Z",
  "M22.21 0H0V22.3184H22.21V0Z",
  "M66.7198 0H44.5098V22.3184H66.7198V0Z",
  "M66.7198 67V44.6369H44.5098V67H66.7198Z",
] as const

/** Declarative, zero-raw-HTML SVG primitive node. */
export type AppIconElement =
  | {
      readonly tag: "path"
      readonly d: string
      readonly fill?: "none" | "currentColor"
      readonly fillOpacity?: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly strokeDasharray?: string
      readonly strokeLinecap?: "round" | "butt" | "square"
      readonly strokeLinejoin?: "round" | "miter" | "bevel"
      readonly opacity?: number
    }
  | {
      readonly tag: "circle"
      readonly cx: number
      readonly cy: number
      readonly r: number
      readonly fill?: "none" | "currentColor"
      readonly fillOpacity?: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly strokeDasharray?: string
      readonly opacity?: number
    }
  | {
      readonly tag: "rect"
      readonly x: number
      readonly y: number
      readonly width: number
      readonly height: number
      readonly rx?: number
      readonly ry?: number
      readonly fill?: "none" | "currentColor"
      readonly fillOpacity?: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly strokeDasharray?: string
      readonly transform?: string
      readonly opacity?: number
    }
  | {
      readonly tag: "line"
      readonly x1: number
      readonly y1: number
      readonly x2: number
      readonly y2: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly strokeDasharray?: string
      readonly strokeLinecap?: "round" | "butt" | "square"
      readonly opacity?: number
    }
  | {
      readonly tag: "polyline" | "polygon"
      readonly points: string
      readonly fill?: "none" | "currentColor"
      readonly fillOpacity?: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly strokeDasharray?: string
      readonly opacity?: number
    }
  | {
      readonly tag: "ellipse"
      readonly cx: number
      readonly cy: number
      readonly rx: number
      readonly ry: number
      readonly fill?: "none" | "currentColor"
      readonly fillOpacity?: number
      readonly stroke?: "none" | "currentColor"
      readonly strokeWidth?: number
      readonly transform?: string
      readonly opacity?: number
    }

/** All 99 canonical first-party application slugs in catalog order. */
export const APP_ICON_IDS = [
  // Intelligence (01-09)
  "chat",
  "bot",
  "agents",
  "models",
  "memory",
  "search",
  "knowledge",
  "voice",
  "translate",
  // Office (10-18)
  "docs",
  "sheets",
  "slides",
  "pdf",
  "notes",
  "whiteboard",
  "forms",
  "publish",
  "reader",
  // Personal (19-27)
  "mail",
  "calendar",
  "contacts",
  "tasks",
  "drive",
  "browser",
  "passwords",
  "journal",
  "budget",
  // Design & Photography (28-36)
  "studio",
  "design",
  "image",
  "photo",
  "vector",
  "draw",
  "brand",
  "fonts",
  "assets",
  // Film & Music (37-45)
  "film",
  "effects",
  "clips",
  "sound",
  "dj",
  "animate",
  "podcast",
  "stream",
  "transcribe",
  // Development (46-54)
  "dev",
  "editor",
  "terminal",
  "git",
  "api",
  "database",
  "notebook",
  "deploy",
  "cloud",
  // Automation (55-63)
  "flow",
  "auto",
  "jobs",
  "integrations",
  "mods",
  "builder",
  "monitor",
  "approvals",
  "scheduler",
  // Sales & Commerce (64-72)
  "crm",
  "commerce",
  "pos",
  "marketing",
  "campaigns",
  "social",
  "support",
  "booking",
  "sales",
  // Business Operations (73-81)
  "team",
  "projects",
  "hr",
  "recruit",
  "legal",
  "sign",
  "company",
  "captable",
  "fundraise",
  // Finance & Analytics (82-90)
  "accounting",
  "finance",
  "billing",
  "payments",
  "treasury",
  "insights",
  "erp",
  "supply",
  "data",
  // Science & Engineering (91-99)
  "research",
  "science",
  "train",
  "eval",
  "3d",
  "cad",
  "games",
  "simulate",
  "maps",
] as const

export type AppIconId = (typeof APP_ICON_IDS)[number]

export type AppIconTheme = "dark" | "light"
export type AppIconVariant = "monochrome" | "suite"

export interface AppIconSvgOptions {
  /** Wrap the glyph inside a crisp rounded-square app tile (default: false). */
  framed?: boolean
  /** Output width/height in pixels (default: 32). */
  size?: number
  /** Tile color scheme when `framed` is true (default: "dark"). */
  theme?: AppIconTheme
  /** Explicit glyph/accent color (CSS color or hex). Omit in default monochrome mode. */
  accent?: string
  /** Color mode: "monochrome" (HIP-0504 default) or "suite" (curated suite accent). */
  variant?: AppIconVariant
  /** Override base stroke width on the 32×32 grid (default: 1.75). */
  strokeWidth?: number
  /** Render the subtle Hanzo geometric micro-mark in the top-right corner of a framed tile. */
  cornerMark?: boolean
  /** Accessible `aria-label` override (default: `${name} icon`). */
  label?: string
}

export interface AppIconDef {
  readonly number: number
  readonly id: AppIconId
  readonly name: string
  readonly suite: AppSuite
  readonly concept: string
  readonly viewBox: typeof APP_ICON_VIEWBOX
  readonly strokeWidth: number
  readonly elements: readonly AppIconElement[]
  /** Convenience list of path `d` strings present in `elements`. */
  readonly paths: readonly string[]
  /** Pre-rendered bare monochrome standalone SVG string (`currentColor`, `viewBox="0 0 32 32"`). */
  readonly svg: string
}

interface RawAppIconSpec {
  readonly number: number
  readonly id: AppIconId
  readonly name: string
  readonly suite: AppSuite
  readonly concept: string
  readonly strokeWidth?: number
  readonly elements: readonly AppIconElement[]
}

const RAW_SPECS: readonly RawAppIconSpec[] = [
  // ── Intelligence (01-09) ────────────────────────────────────────────────────
  {
    number: 1,
    id: "chat",
    name: "Hanzo Chat",
    suite: "Intelligence",
    concept: "Two overlapping speech bubbles",
    elements: [
      {
        tag: "path",
        d: "M14.5 11V8.5C14.5 6.84 15.84 5.5 17.5 5.5H24.5C26.16 5.5 27.5 6.84 27.5 8.5V14.5C27.5 16.16 26.16 17.5 24.5 17.5H23.5V20.5L20 17.5",
      },
      {
        tag: "path",
        d: "M4.5 14.5C4.5 12.84 5.84 11.5 7.5 11.5H17.5C19.16 11.5 20.5 12.84 20.5 14.5V20.5C20.5 22.16 19.16 23.5 17.5 23.5H11.5L7.5 26.5V23.5C5.84 23.5 4.5 22.16 4.5 20.5V14.5Z",
        fill: "currentColor",
        fillOpacity: 0.08,
      },
    ],
  },
  {
    number: 2,
    id: "bot",
    name: "Hanzo Bot",
    suite: "Intelligence",
    concept: "Robot face with two eyes",
    elements: [
      { tag: "line", x1: 16, y1: 5.5, x2: 16, y2: 9 },
      { tag: "circle", cx: 16, cy: 4.5, r: 1.35, fill: "currentColor", stroke: "none" },
      { tag: "rect", x: 6, y: 9, width: 20, height: 17, rx: 4.5 },
      { tag: "line", x1: 3.5, y1: 15.5, x2: 6, y2: 15.5 },
      { tag: "line", x1: 26, y1: 15.5, x2: 28.5, y2: 15.5 },
      { tag: "circle", cx: 12, cy: 16.5, r: 1.75, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 20, cy: 16.5, r: 1.75, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 12.5, y1: 21.5, x2: 19.5, y2: 21.5 },
    ],
  },
  {
    number: 3,
    id: "agents",
    name: "Hanzo Agents",
    suite: "Intelligence",
    concept: "Three connected agent nodes",
    elements: [
      { tag: "circle", cx: 16, cy: 7.5, r: 3, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "circle", cx: 8, cy: 22.5, r: 3 },
      { tag: "circle", cx: 24, cy: 22.5, r: 3 },
      { tag: "line", x1: 14.5, y1: 10.2, x2: 9.5, y2: 19.8 },
      { tag: "line", x1: 17.5, y1: 10.2, x2: 22.5, y2: 19.8 },
      { tag: "line", x1: 11, y1: 22.5, x2: 21, y2: 22.5 },
      { tag: "circle", cx: 16, cy: 17.5, r: 1.25, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 4,
    id: "models",
    name: "Hanzo Models",
    suite: "Intelligence",
    concept: "Layered model blocks",
    elements: [
      { tag: "path", d: "M16 5L27 10.5L16 16L5 10.5L16 5Z", fill: "currentColor", fillOpacity: 0.14 },
      { tag: "path", d: "M5 16L16 21.5L27 16" },
      { tag: "path", d: "M5 21.5L16 27L27 21.5" },
    ],
  },
  {
    number: 5,
    id: "memory",
    name: "Hanzo Memory",
    suite: "Intelligence",
    concept: "Stylized brain with memory trace",
    elements: [
      {
        tag: "path",
        d: "M15.5 7.5C15.5 5.8 14.1 4.5 12.3 4.5C10.8 4.5 9.6 5.5 9.3 6.9C7.4 7.1 6 8.7 6 10.7C6 12 6.6 13.1 7.6 13.8C6.3 14.7 5.5 16.2 5.5 17.9C5.5 20.4 7.4 22.4 9.8 22.7C10.2 24.6 11.8 26 13.8 26C14.8 26 15.5 25.3 15.5 24.3V7.5Z",
      },
      {
        tag: "path",
        d: "M16.5 7.5C16.5 5.8 17.9 4.5 19.7 4.5C21.2 4.5 22.4 5.5 22.7 6.9C24.6 7.1 26 8.7 26 10.7C26 12 25.4 13.1 24.4 13.8C25.7 14.7 26.5 16.2 26.5 17.9C26.5 20.4 24.6 22.4 22.2 22.7C21.8 24.6 20.2 26 18.2 26C17.2 26 16.5 25.3 16.5 24.3V7.5Z",
      },
      { tag: "path", d: "M10 12.5H12.5V16H10.5" },
      { tag: "circle", cx: 10, cy: 12.5, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "path", d: "M22 18.5H19.5V14.5H22" },
      { tag: "circle", cx: 22, cy: 18.5, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 6,
    id: "search",
    name: "Hanzo Search",
    suite: "Intelligence",
    concept: "Magnifying glass",
    elements: [
      { tag: "circle", cx: 14, cy: 14, r: 8.25 },
      { tag: "path", d: "M10.5 10.5C11.4 9.6 12.6 9.1 14 9.1" },
      { tag: "line", x1: 20.1, y1: 20.1, x2: 27, y2: 27, strokeWidth: 2.2 },
    ],
  },
  {
    number: 7,
    id: "knowledge",
    name: "Hanzo Knowledge",
    suite: "Intelligence",
    concept: "Open book with connected nodes",
    elements: [
      {
        tag: "path",
        d: "M4.5 13.5C4.5 12.7 5.2 12 6 12H12.5C14.4 12 16 13.6 16 15.5V26.5C16 25.1 14.9 24 13.5 24H6C5.2 24 4.5 23.3 4.5 22.5V13.5Z",
      },
      {
        tag: "path",
        d: "M27.5 13.5C27.5 12.7 26.8 12 26 12H19.5C17.6 12 16 13.6 16 15.5V26.5C16 25.1 17.1 24 18.5 24H26C26.8 24 27.5 23.3 27.5 22.5V13.5Z",
      },
      { tag: "circle", cx: 10.5, cy: 7.5, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 16, cy: 5.2, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 21.5, cy: 7.5, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 11.9, y1: 6.9, x2: 14.6, y2: 5.8 },
      { tag: "line", x1: 17.4, y1: 5.8, x2: 20.1, y2: 6.9 },
      { tag: "line", x1: 16, y1: 6.7, x2: 16, y2: 11.8 },
    ],
  },
  {
    number: 8,
    id: "voice",
    name: "Hanzo Voice",
    suite: "Intelligence",
    concept: "Vertical sound waveform",
    elements: [
      { tag: "line", x1: 6, y1: 13.5, x2: 6, y2: 18.5, strokeWidth: 2.1 },
      { tag: "line", x1: 11, y1: 9.5, x2: 11, y2: 22.5, strokeWidth: 2.1 },
      { tag: "line", x1: 16, y1: 5.5, x2: 16, y2: 26.5, strokeWidth: 2.1 },
      { tag: "line", x1: 21, y1: 10.5, x2: 21, y2: 21.5, strokeWidth: 2.1 },
      { tag: "line", x1: 26, y1: 14, x2: 26, y2: 18, strokeWidth: 2.1 },
    ],
  },
  {
    number: 9,
    id: "translate",
    name: "Hanzo Translate",
    suite: "Intelligence",
    concept: "Two overlapping language glyphs",
    elements: [
      { tag: "line", x1: 10.5, y1: 5.5, x2: 10.5, y2: 8.2 },
      { tag: "line", x1: 5.2, y1: 8.5, x2: 15.8, y2: 8.5 },
      { tag: "path", d: "M13.5 8.5C12.8 12.8 10.2 16 6 18" },
      { tag: "path", d: "M8 11.5C9.4 13.8 11.5 15.8 14.5 17.2" },
      { tag: "path", d: "M16.5 26.5L21.2 14L26 26.5" },
      { tag: "line", x1: 18.2, y1: 22.5, x2: 24.3, y2: 22.5 },
      { tag: "path", d: "M19 7.2H24V11.2" },
    ],
  },

  // ── Office (10-18) ──────────────────────────────────────────────────────────
  {
    number: 10,
    id: "docs",
    name: "Hanzo Docs",
    suite: "Office",
    concept: "Document with horizontal text lines",
    elements: [
      { tag: "rect", x: 6.5, y: 4.5, width: 19, height: 23, rx: 2.5 },
      { tag: "line", x1: 10.5, y1: 10.5, x2: 18.5, y2: 10.5 },
      { tag: "line", x1: 10.5, y1: 15, x2: 21.5, y2: 15 },
      { tag: "line", x1: 10.5, y1: 19.2, x2: 21.5, y2: 19.2 },
      { tag: "line", x1: 10.5, y1: 23.2, x2: 16.5, y2: 23.2 },
    ],
  },
  {
    number: 11,
    id: "sheets",
    name: "Hanzo Sheets",
    suite: "Office",
    concept: "Spreadsheet grid",
    elements: [
      { tag: "rect", x: 4.5, y: 5.5, width: 23, height: 5.5, rx: 2, fill: "currentColor", fillOpacity: 0.12, stroke: "none" },
      { tag: "rect", x: 4.5, y: 5.5, width: 23, height: 21, rx: 2.5 },
      { tag: "line", x1: 4.5, y1: 11, x2: 27.5, y2: 11 },
      { tag: "line", x1: 4.5, y1: 16.25, x2: 27.5, y2: 16.25 },
      { tag: "line", x1: 4.5, y1: 21.5, x2: 27.5, y2: 21.5 },
      { tag: "line", x1: 11.5, y1: 5.5, x2: 11.5, y2: 26.5 },
      { tag: "line", x1: 19.5, y1: 5.5, x2: 19.5, y2: 26.5 },
    ],
  },
  {
    number: 12,
    id: "slides",
    name: "Hanzo Slides",
    suite: "Office",
    concept: "Presentation screen on a stand",
    elements: [
      { tag: "line", x1: 4, y1: 6.5, x2: 28, y2: 6.5 },
      { tag: "rect", x: 5.5, y: 6.5, width: 21, height: 14.5, rx: 1.75 },
      { tag: "line", x1: 9.5, y1: 11.5, x2: 15.2, y2: 11.5 },
      { tag: "line", x1: 9.5, y1: 15.5, x2: 14, y2: 15.5 },
      { tag: "rect", x: 18, y: 10.5, width: 4.5, height: 6.5, rx: 1, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "line", x1: 16, y1: 21, x2: 16, y2: 25 },
      { tag: "line", x1: 16, y1: 24.5, x2: 10.5, y2: 27.5 },
      { tag: "line", x1: 16, y1: 24.5, x2: 21.5, y2: 27.5 },
    ],
  },
  {
    number: 13,
    id: "pdf",
    name: "Hanzo PDF",
    suite: "Office",
    concept: "Folded-corner PDF document",
    elements: [
      {
        tag: "path",
        d: "M8.5 4.5H18.5L25.5 11.5V25.5C25.5 26.6 24.6 27.5 23.5 27.5H8.5C7.4 27.5 6.5 26.6 6.5 25.5V6.5C6.5 5.4 7.4 4.5 8.5 4.5Z",
      },
      { tag: "path", d: "M18.5 4.5V11.5H25.5" },
      {
        tag: "path",
        d: "M11.2 21.8C11.2 19 14.7 14 16 14C17.3 14 20.8 19 20.8 21.8C20.8 23.1 19.3 23.2 18 22.3C16.5 21.3 13.5 21.3 12 22.6",
      },
    ],
  },
  {
    number: 14,
    id: "notes",
    name: "Hanzo Notes",
    suite: "Office",
    concept: "Notepad with a pencil stroke",
    elements: [
      { tag: "path", d: "M6.5 7.5C6.5 6.4 7.4 5.5 8.5 5.5H21.5C22.6 5.5 23.5 6.4 23.5 7.5V13" },
      { tag: "path", d: "M23.5 22.5V25.5C23.5 26.6 22.6 27.5 21.5 27.5H8.5C7.4 27.5 6.5 26.6 6.5 25.5V7.5" },
      { tag: "line", x1: 10.5, y1: 4, x2: 10.5, y2: 7 },
      { tag: "line", x1: 15, y1: 4, x2: 15, y2: 7 },
      { tag: "line", x1: 19.5, y1: 4, x2: 19.5, y2: 7 },
      { tag: "line", x1: 10.5, y1: 12.8, x2: 17, y2: 12.8 },
      { tag: "line", x1: 10.5, y1: 17.2, x2: 14.5, y2: 17.2 },
      {
        tag: "path",
        d: "M16.5 22.2L24.5 14.2C25.3 13.4 26.6 13.4 27.4 14.2C28.2 15 28.2 16.3 27.4 17.1L19.4 25.1L15.4 26L16.5 22.2Z",
        fill: "currentColor",
        fillOpacity: 0.14,
      },
    ],
  },
  {
    number: 15,
    id: "whiteboard",
    name: "Hanzo Whiteboard",
    suite: "Office",
    concept: "Four arranged sticky notes",
    elements: [
      { tag: "rect", x: 5, y: 5, width: 9.5, height: 9.5, rx: 1.8 },
      {
        tag: "path",
        d: "M17.5 6.8C17.5 5.8 18.3 5 19.3 5H25.2C26.2 5 27 5.8 27 6.8V11.5L24 14.5H19.3C18.3 14.5 17.5 13.7 17.5 12.7V6.8Z",
      },
      { tag: "path", d: "M24 14.5V11.5H27" },
      { tag: "rect", x: 5, y: 17.5, width: 9.5, height: 9.5, rx: 1.8, fill: "currentColor", fillOpacity: 0.12 },
      { tag: "rect", x: 17.5, y: 17.5, width: 9.5, height: 9.5, rx: 1.8 },
    ],
  },
  {
    number: 16,
    id: "forms",
    name: "Hanzo Forms",
    suite: "Office",
    concept: "Form with radio fields",
    elements: [
      { tag: "rect", x: 5.5, y: 4.5, width: 21, height: 23, rx: 2.5 },
      { tag: "circle", cx: 10.5, cy: 10.5, r: 1.8 },
      { tag: "line", x1: 15, y1: 10.5, x2: 22.5, y2: 10.5 },
      { tag: "circle", cx: 10.5, cy: 16, r: 1.8 },
      { tag: "circle", cx: 10.5, cy: 16, r: 0.9, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 15, y1: 16, x2: 22.5, y2: 16 },
      { tag: "circle", cx: 10.5, cy: 21.5, r: 1.8 },
      { tag: "line", x1: 15, y1: 21.5, x2: 20.5, y2: 21.5 },
    ],
  },
  {
    number: 17,
    id: "publish",
    name: "Hanzo Publish",
    suite: "Office",
    concept: "Two-page publication spread",
    elements: [
      { tag: "rect", x: 4, y: 6.5, width: 12, height: 19, rx: 1.5 },
      { tag: "rect", x: 16, y: 6.5, width: 12, height: 19, rx: 1.5 },
      { tag: "rect", x: 6.5, y: 9.5, width: 7, height: 5.5, rx: 0.8, fill: "currentColor", fillOpacity: 0.15 },
      { tag: "line", x1: 6.5, y1: 18.5, x2: 13.5, y2: 18.5 },
      { tag: "line", x1: 6.5, y1: 22, x2: 12, y2: 22 },
      { tag: "line", x1: 18.5, y1: 10, x2: 25.5, y2: 10 },
      { tag: "line", x1: 18.5, y1: 14, x2: 25.5, y2: 14 },
      { tag: "line", x1: 18.5, y1: 18, x2: 25.5, y2: 18 },
      { tag: "line", x1: 18.5, y1: 22, x2: 23, y2: 22 },
    ],
  },
  {
    number: 18,
    id: "reader",
    name: "Hanzo Reader",
    suite: "Office",
    concept: "Open book with bookmark",
    elements: [
      { tag: "path", d: "M4.5 8C7.5 7 12.5 7.5 16 9.8V25.5C12.5 23.5 7.5 23 4.5 24V8Z" },
      { tag: "path", d: "M27.5 8C24.5 7 19.5 7.5 16 9.8V25.5C19.5 23.5 24.5 23 27.5 24V8Z" },
      { tag: "path", d: "M20 7.6V17.5L22.2 15.5L24.4 17.5V7.4", fill: "currentColor", fillOpacity: 0.2 },
    ],
  },

  // ── Personal (19-27) ────────────────────────────────────────────────────────
  {
    number: 19,
    id: "mail",
    name: "Hanzo Mail",
    suite: "Personal",
    concept: "Envelope",
    elements: [
      { tag: "rect", x: 4, y: 7.5, width: 24, height: 17, rx: 2.5 },
      { tag: "path", d: "M4.8 8.5L16 17.2L27.2 8.5" },
    ],
  },
  {
    number: 20,
    id: "calendar",
    name: "Hanzo Calendar",
    suite: "Personal",
    concept: "Calendar page with date",
    elements: [
      { tag: "rect", x: 5, y: 6.5, width: 22, height: 20.5, rx: 2.5 },
      { tag: "line", x1: 10.5, y1: 4, x2: 10.5, y2: 8.5 },
      { tag: "line", x1: 21.5, y1: 4, x2: 21.5, y2: 8.5 },
      { tag: "line", x1: 5, y1: 12, x2: 27, y2: 12 },
      { tag: "rect", x: 9, y: 15.5, width: 5.5, height: 5.5, rx: 1.2, fill: "currentColor", fillOpacity: 0.18 },
      { tag: "line", x1: 18.5, y1: 16.8, x2: 22.8, y2: 16.8 },
      { tag: "line", x1: 18.5, y1: 20.5, x2: 21.5, y2: 20.5 },
    ],
  },
  {
    number: 21,
    id: "contacts",
    name: "Hanzo Contacts",
    suite: "Personal",
    concept: "Contact card with portrait",
    elements: [
      { tag: "rect", x: 6.5, y: 5, width: 20.5, height: 22, rx: 2.5 },
      { tag: "line", x1: 4.5, y1: 10, x2: 6.5, y2: 10 },
      { tag: "line", x1: 4.5, y1: 16, x2: 6.5, y2: 16 },
      { tag: "line", x1: 4.5, y1: 22, x2: 6.5, y2: 22 },
      { tag: "circle", cx: 16.75, cy: 12.5, r: 3 },
      { tag: "path", d: "M11.5 22C12 18.8 14.1 17.2 16.75 17.2C19.4 17.2 21.5 18.8 22 22" },
    ],
  },
  {
    number: 22,
    id: "tasks",
    name: "Hanzo Tasks",
    suite: "Personal",
    concept: "Checked circle with task lines",
    elements: [
      { tag: "circle", cx: 10, cy: 11.5, r: 5, fill: "currentColor", fillOpacity: 0.12 },
      { tag: "path", d: "M7.8 11.6L9.4 13.2L12.6 9.8" },
      { tag: "line", x1: 18, y1: 9.8, x2: 27.5, y2: 9.8 },
      { tag: "line", x1: 18, y1: 13.5, x2: 25, y2: 13.5 },
      { tag: "circle", cx: 10, cy: 22, r: 2.6 },
      { tag: "line", x1: 16, y1: 22, x2: 27.5, y2: 22 },
    ],
  },
  {
    number: 23,
    id: "drive",
    name: "Hanzo Drive",
    suite: "Personal",
    concept: "Storage drawer",
    elements: [
      { tag: "rect", x: 5, y: 6.5, width: 22, height: 19, rx: 2.5 },
      { tag: "path", d: "M5 16.5H11.5L13 19H19L20.5 16.5H27" },
      { tag: "line", x1: 12.5, y1: 11.5, x2: 19.5, y2: 11.5 },
      { tag: "circle", cx: 23, cy: 21.5, r: 1.05, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 24,
    id: "browser",
    name: "Hanzo Browser",
    suite: "Personal",
    concept: "Compass",
    elements: [
      { tag: "circle", cx: 16, cy: 16, r: 11.5 },
      { tag: "line", x1: 16, y1: 4.5, x2: 16, y2: 6.8 },
      { tag: "line", x1: 16, y1: 25.2, x2: 16, y2: 27.5 },
      { tag: "line", x1: 4.5, y1: 16, x2: 6.8, y2: 16 },
      { tag: "line", x1: 25.2, y1: 16, x2: 27.5, y2: 16 },
      { tag: "polygon", points: "21.5,10.5 18.3,18.3 10.5,21.5 13.7,13.7", fill: "currentColor", fillOpacity: 0.14 },
      { tag: "circle", cx: 16, cy: 16, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 25,
    id: "passwords",
    name: "Hanzo Passwords",
    suite: "Personal",
    concept: "Key inside a shield",
    elements: [
      { tag: "path", d: "M16 4.5L26 8.2V15.5C26 21.4 21.6 25.8 16 27.5C10.4 25.8 6 21.4 6 15.5V8.2L16 4.5Z" },
      { tag: "circle", cx: 16, cy: 13.2, r: 2.5 },
      { tag: "line", x1: 16, y1: 15.7, x2: 16, y2: 22 },
      { tag: "line", x1: 16, y1: 19, x2: 18.6, y2: 19 },
      { tag: "line", x1: 16, y1: 21.5, x2: 18, y2: 21.5 },
    ],
  },
  {
    number: 26,
    id: "journal",
    name: "Hanzo Journal",
    suite: "Personal",
    concept: "Closed diary with ribbon",
    elements: [
      { tag: "rect", x: 7.5, y: 4.5, width: 17, height: 23, rx: 2.2 },
      { tag: "line", x1: 11.5, y1: 4.5, x2: 11.5, y2: 27.5 },
      { tag: "path", d: "M18.2 4.5V21.5L20.3 19.5L22.4 21.5V4.5", fill: "currentColor", fillOpacity: 0.16 },
      { tag: "line", x1: 22.5, y1: 15.5, x2: 25.8, y2: 15.5 },
    ],
  },
  {
    number: 27,
    id: "budget",
    name: "Hanzo Budget",
    suite: "Personal",
    concept: "Wallet with a segmented coin",
    elements: [
      { tag: "path", d: "M5 10.5C5 9.1 6.1 8 7.5 8H21.5C22.9 8 24 9.1 24 10.5V12.5" },
      { tag: "path", d: "M24 23.5V24.5C24 25.9 22.9 27 21.5 27H7.5C6.1 27 5 25.9 5 24.5V10.5" },
      { tag: "path", d: "M7.5 8V6.2C7.5 5.3 8.3 4.6 9.2 4.8L20.5 6.8" },
      { tag: "circle", cx: 22.5, cy: 18, r: 5, fill: "currentColor", fillOpacity: 0.1 },
      { tag: "path", d: "M22.5 13V18H27.5" },
      { tag: "line", x1: 22.5, y1: 18, x2: 19.2, y2: 21.7 },
    ],
  },

  // ── Design & Photography (28-36) ────────────────────────────────────────────
  {
    number: 28,
    id: "studio",
    name: "Hanzo Studio",
    suite: "Design & Photography",
    concept: "Four interlocking creative petals",
    elements: [
      { tag: "path", d: "M16 16C12.8 13.2 12.8 7.2 16 4.5C19.2 7.2 19.2 13.2 16 16Z" },
      { tag: "path", d: "M16 16C18.8 12.8 24.8 12.8 27.5 16C24.8 19.2 18.8 19.2 16 16Z", fill: "currentColor", fillOpacity: 0.12 },
      { tag: "path", d: "M16 16C19.2 18.8 19.2 24.8 16 27.5C12.8 24.8 12.8 18.8 16 16Z" },
      { tag: "path", d: "M16 16C13.2 19.2 7.2 19.2 4.5 16C7.2 12.8 13.2 12.8 16 16Z", fill: "currentColor", fillOpacity: 0.12 },
      { tag: "circle", cx: 16, cy: 16, r: 1.75, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 29,
    id: "design",
    name: "Hanzo Design",
    suite: "Design & Photography",
    concept: "Selection frame with layout blocks",
    elements: [
      { tag: "rect", x: 6.5, y: 6.5, width: 19, height: 19, rx: 0.5, strokeDasharray: "3 2.5" },
      { tag: "rect", x: 4.5, y: 4.5, width: 4, height: 4, rx: 0.6 },
      { tag: "rect", x: 23.5, y: 4.5, width: 4, height: 4, rx: 0.6 },
      { tag: "rect", x: 4.5, y: 23.5, width: 4, height: 4, rx: 0.6 },
      { tag: "rect", x: 23.5, y: 23.5, width: 4, height: 4, rx: 0.6 },
      { tag: "rect", x: 10.5, y: 10.5, width: 5, height: 11, rx: 1, fill: "currentColor", fillOpacity: 0.15 },
      { tag: "rect", x: 17.5, y: 10.5, width: 4, height: 4.5, rx: 1 },
      { tag: "rect", x: 17.5, y: 17, width: 4, height: 4.5, rx: 1 },
    ],
  },
  {
    number: 30,
    id: "image",
    name: "Hanzo Image",
    suite: "Design & Photography",
    concept: "Layered picture frames",
    elements: [
      { tag: "path", d: "M10.5 8.5V6.5C10.5 5.4 11.4 4.5 12.5 4.5H25.5C26.6 4.5 27.5 5.4 27.5 6.5V19.5C27.5 20.6 26.6 21.5 25.5 21.5H23.5" },
      { tag: "rect", x: 4.5, y: 10.5, width: 17, height: 17, rx: 2.2 },
      { tag: "circle", cx: 9.5, cy: 15.2, r: 1.6, fill: "currentColor", stroke: "none" },
      { tag: "path", d: "M5.5 25L10.8 19.8L14 22.8L17.2 19.5L21 24" },
    ],
  },
  {
    number: 31,
    id: "photo",
    name: "Hanzo Photo",
    suite: "Design & Photography",
    concept: "Camera aperture",
    elements: [
      { tag: "circle", cx: 16, cy: 16, r: 11.5 },
      { tag: "line", x1: 19.5, y1: 10, x2: 26.5, y2: 13.5 },
      { tag: "line", x1: 22, y1: 16, x2: 20.5, y2: 26.2 },
      { tag: "line", x1: 18.5, y1: 21.5, x2: 8.8, y2: 24.8 },
      { tag: "line", x1: 12.5, y1: 22, x2: 5.5, y2: 18.5 },
      { tag: "line", x1: 10, y1: 16, x2: 11.5, y2: 5.8 },
      { tag: "line", x1: 13.5, y1: 10.5, x2: 23.2, y2: 7.2 },
    ],
  },
  {
    number: 32,
    id: "vector",
    name: "Hanzo Vector",
    suite: "Design & Photography",
    concept: "Bézier curve with control points",
    elements: [
      { tag: "path", d: "M5.5 24.5C5.5 13 10.5 9.5 16 9.5C21.5 9.5 26.5 13 26.5 24.5" },
      { tag: "line", x1: 8.3, y1: 9.5, x2: 23.7, y2: 9.5 },
      { tag: "circle", cx: 6.5, cy: 9.5, r: 1.8 },
      { tag: "circle", cx: 25.5, cy: 9.5, r: 1.8 },
      { tag: "rect", x: 14.2, y: 7.7, width: 3.6, height: 3.6, rx: 0.6, fill: "currentColor", fillOpacity: 0.2 },
      { tag: "rect", x: 3.8, y: 22.7, width: 3.4, height: 3.4, rx: 0.6 },
      { tag: "rect", x: 24.8, y: 22.7, width: 3.4, height: 3.4, rx: 0.6 },
    ],
  },
  {
    number: 33,
    id: "draw",
    name: "Hanzo Draw",
    suite: "Design & Photography",
    concept: "Angled paintbrush",
    elements: [
      {
        tag: "path",
        d: "M26.5 5.5C27.4 6.4 27.4 7.8 26.5 8.7L15.8 19.4L12.6 16.2L23.3 5.5C24.2 4.6 25.6 4.6 26.5 5.5Z",
      },
      { tag: "line", x1: 14.8, y1: 14, x2: 18, y2: 17.2 },
      {
        tag: "path",
        d: "M12.6 16.2C9.8 16.6 8.2 18.8 7.8 21.5C7.5 23.6 6.2 25 4.8 25.8C7.8 27 12.2 26.8 14.5 24.2C15.8 22.7 16 20.8 15.8 19.4",
        fill: "currentColor",
        fillOpacity: 0.14,
      },
    ],
  },
  {
    number: 34,
    id: "brand",
    name: "Hanzo Brand",
    suite: "Design & Photography",
    concept: "Four geometric identity marks",
    elements: [
      { tag: "circle", cx: 9.75, cy: 9.75, r: 4.25 },
      { tag: "rect", x: 18, y: 5.5, width: 8.5, height: 8.5, rx: 1.4 },
      { tag: "polygon", points: "9.75,18 14.25,26.25 5.25,26.25" },
      { tag: "polygon", points: "22.25,17.5 27,22.25 22.25,27 17.5,22.25", fill: "currentColor", fillOpacity: 0.16 },
    ],
  },
  {
    number: 35,
    id: "fonts",
    name: "Hanzo Fonts",
    suite: "Design & Photography",
    concept: "Stylized uppercase and lowercase A",
    elements: [
      { tag: "path", d: "M4.8 24.5L10.5 7.5L16.2 24.5" },
      { tag: "line", x1: 6.8, y1: 19.2, x2: 14.2, y2: 19.2 },
      { tag: "line", x1: 3.8, y1: 24.5, x2: 6.2, y2: 24.5 },
      { tag: "line", x1: 14.8, y1: 24.5, x2: 17.2, y2: 24.5 },
      { tag: "path", d: "M20 15.2C20.9 13.8 22.5 13.2 24.2 13.5C26 13.8 27 15 27 16.8V24.5" },
      { tag: "path", d: "M27 18.8H22.2C20.3 18.8 19.2 20 19.2 21.7C19.2 23.4 20.5 24.6 22.5 24.6C24.5 24.6 26.2 23.4 27 21.8" },
    ],
  },
  {
    number: 36,
    id: "assets",
    name: "Hanzo Assets",
    suite: "Design & Photography",
    concept: "Stacked asset thumbnails",
    elements: [
      { tag: "path", d: "M11 8.5V6.5C11 5.4 11.9 4.5 13 4.5H25.5C26.6 4.5 27.5 5.4 27.5 6.5V19C27.5 20.1 26.6 21 25.5 21H23.5" },
      { tag: "path", d: "M8 11.5V9.5C8 8.4 8.9 7.5 10 7.5H22.5C23.6 7.5 24.5 8.4 24.5 9.5V22C24.5 23.1 23.6 24 22.5 24H20.5" },
      { tag: "rect", x: 4.5, y: 11, width: 16, height: 16.5, rx: 2 },
      { tag: "rect", x: 7.2, y: 14, width: 4.5, height: 4.5, rx: 0.8 },
      { tag: "rect", x: 13.3, y: 14, width: 4.5, height: 4.5, rx: 0.8, fill: "currentColor", fillOpacity: 0.16 },
      { tag: "rect", x: 7.2, y: 20.2, width: 10.6, height: 4.2, rx: 0.8 },
    ],
  },

  // ── Film & Music (37-45) ────────────────────────────────────────────────────
  {
    number: 37,
    id: "film",
    name: "Hanzo Film",
    suite: "Film & Music",
    concept: "Filmstrip",
    elements: [
      { tag: "rect", x: 4.5, y: 5.5, width: 23, height: 21, rx: 2 },
      { tag: "line", x1: 9.5, y1: 5.5, x2: 9.5, y2: 26.5 },
      { tag: "line", x1: 22.5, y1: 5.5, x2: 22.5, y2: 26.5 },
      { tag: "line", x1: 9.5, y1: 16, x2: 22.5, y2: 16 },
      { tag: "line", x1: 4.5, y1: 10.75, x2: 9.5, y2: 10.75 },
      { tag: "line", x1: 4.5, y1: 16, x2: 9.5, y2: 16 },
      { tag: "line", x1: 4.5, y1: 21.25, x2: 9.5, y2: 21.25 },
      { tag: "line", x1: 22.5, y1: 10.75, x2: 27.5, y2: 10.75 },
      { tag: "line", x1: 22.5, y1: 16, x2: 27.5, y2: 16 },
      { tag: "line", x1: 22.5, y1: 21.25, x2: 27.5, y2: 21.25 },
    ],
  },
  {
    number: 38,
    id: "effects",
    name: "Hanzo Effects",
    suite: "Film & Music",
    concept: "Orbiting particles around a star",
    elements: [
      {
        tag: "path",
        d: "M16 7.5L18.1 13.9L24.5 16L18.1 18.1L16 24.5L13.9 18.1L7.5 16L13.9 13.9L16 7.5Z",
        fill: "currentColor",
        fillOpacity: 0.14,
      },
      { tag: "path", d: "M6.8 21.5C4.2 18.2 7.2 11.8 13.4 8.5C19.6 5.2 25.8 5.6 27.2 9.5C28.4 12.8 25.2 18.5 19 22" },
      { tag: "circle", cx: 25, cy: 7, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 7.2, cy: 23.2, r: 1.4, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 24.8, cy: 22.8, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 39,
    id: "clips",
    name: "Hanzo Clips",
    suite: "Film & Music",
    concept: "Scissors over a video frame",
    elements: [
      { tag: "path", d: "M12.5 10.5H25C26.4 10.5 27.5 11.6 27.5 13V23C27.5 24.4 26.4 25.5 25 25.5H11C9.6 25.5 8.5 24.4 8.5 23V21" },
      { tag: "line", x1: 18.5, y1: 10.5, x2: 18.5, y2: 25.5, strokeDasharray: "2.5 2.5" },
      { tag: "circle", cx: 7.5, cy: 8.5, r: 2.5 },
      { tag: "circle", cx: 7.5, cy: 16.5, r: 2.5 },
      { tag: "line", x1: 9.7, y1: 9.8, x2: 20.5, y2: 17.5 },
      { tag: "line", x1: 9.7, y1: 15.2, x2: 20.5, y2: 7.5 },
    ],
  },
  {
    number: 40,
    id: "sound",
    name: "Hanzo Sound",
    suite: "Film & Music",
    concept: "Three vertical mixer faders",
    elements: [
      { tag: "line", x1: 8, y1: 5, x2: 8, y2: 9 },
      { tag: "line", x1: 8, y1: 14, x2: 8, y2: 27 },
      { tag: "rect", x: 5.2, y: 9, width: 5.6, height: 5, rx: 1.4, fill: "currentColor", fillOpacity: 0.18 },
      { tag: "line", x1: 16, y1: 5, x2: 16, y2: 17.5 },
      { tag: "line", x1: 16, y1: 22.5, x2: 16, y2: 27 },
      { tag: "rect", x: 13.2, y: 17.5, width: 5.6, height: 5, rx: 1.4, fill: "currentColor", fillOpacity: 0.18 },
      { tag: "line", x1: 24, y1: 5, x2: 24, y2: 11.5 },
      { tag: "line", x1: 24, y1: 16.5, x2: 24, y2: 27 },
      { tag: "rect", x: 21.2, y: 11.5, width: 5.6, height: 5, rx: 1.4, fill: "currentColor", fillOpacity: 0.18 },
    ],
  },
  {
    number: 41,
    id: "dj",
    name: "Hanzo DJ",
    suite: "Film & Music",
    concept: "Dual turntable platters",
    elements: [
      { tag: "rect", x: 3.5, y: 7.5, width: 25, height: 17, rx: 2.5 },
      { tag: "circle", cx: 10.5, cy: 16, r: 4.5 },
      { tag: "circle", cx: 10.5, cy: 16, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 21.5, cy: 16, r: 4.5 },
      { tag: "circle", cx: 21.5, cy: 16, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 16, y1: 10.5, x2: 16, y2: 13.5 },
      { tag: "line", x1: 14, y1: 21.5, x2: 18, y2: 21.5 },
    ],
  },
  {
    number: 42,
    id: "animate",
    name: "Hanzo Animate",
    suite: "Film & Music",
    concept: "Motion arc with keyframe diamonds",
    elements: [
      { tag: "path", d: "M6 21C8.8 11.5 16.5 8 25.5 11" },
      { tag: "polygon", points: "6,20.8 8.7,23.5 6,26.2 3.3,23.5" },
      { tag: "polygon", points: "16,7.5 19.5,11 16,14.5 12.5,11", fill: "currentColor", fillOpacity: 0.18 },
      { tag: "polygon", points: "26,8.2 28.8,11 26,13.8 23.2,11" },
      { tag: "path", d: "M11.5 24.5C15 21 20 20 24.5 21", strokeDasharray: "2.2 2.4" },
    ],
  },
  {
    number: 43,
    id: "podcast",
    name: "Hanzo Podcast",
    suite: "Film & Music",
    concept: "Studio microphone",
    elements: [
      { tag: "rect", x: 12, y: 4.5, width: 8, height: 13.5, rx: 4 },
      { tag: "line", x1: 12.2, y1: 9.5, x2: 14.8, y2: 9.5 },
      { tag: "line", x1: 12.2, y1: 12.5, x2: 14.8, y2: 12.5 },
      { tag: "line", x1: 17.2, y1: 9.5, x2: 19.8, y2: 9.5 },
      { tag: "line", x1: 17.2, y1: 12.5, x2: 19.8, y2: 12.5 },
      { tag: "path", d: "M8.5 14.5V16C8.5 20.1 11.9 23.5 16 23.5C20.1 23.5 23.5 20.1 23.5 16V14.5" },
      { tag: "line", x1: 16, y1: 23.5, x2: 16, y2: 27.5 },
      { tag: "line", x1: 11.5, y1: 27.5, x2: 20.5, y2: 27.5 },
    ],
  },
  {
    number: 44,
    id: "stream",
    name: "Hanzo Stream",
    suite: "Film & Music",
    concept: "Broadcast antenna with radiating arcs",
    elements: [
      { tag: "circle", cx: 16, cy: 13.5, r: 2, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 16, y1: 15.5, x2: 16, y2: 27.5 },
      { tag: "path", d: "M12 27.5L16 20.5L20 27.5" },
      { tag: "path", d: "M11.8 9.3C9.6 11.5 9.6 15.5 11.8 17.7" },
      { tag: "path", d: "M20.2 9.3C22.4 11.5 22.4 15.5 20.2 17.7" },
      { tag: "path", d: "M8.3 5.8C4.2 9.9 4.2 17.1 8.3 21.2" },
      { tag: "path", d: "M23.7 5.8C27.8 9.9 27.8 17.1 23.7 21.2" },
    ],
  },
  {
    number: 45,
    id: "transcribe",
    name: "Hanzo Transcribe",
    suite: "Film & Music",
    concept: "Waveform transitioning into text lines",
    elements: [
      { tag: "line", x1: 5, y1: 13, x2: 5, y2: 19 },
      { tag: "line", x1: 9, y1: 8.5, x2: 9, y2: 23.5 },
      { tag: "line", x1: 13, y1: 11.5, x2: 13, y2: 20.5 },
      { tag: "line", x1: 15.8, y1: 16, x2: 17.6, y2: 16 },
      { tag: "line", x1: 19.8, y1: 9.5, x2: 27.5, y2: 9.5 },
      { tag: "line", x1: 19.8, y1: 13.8, x2: 26, y2: 13.8 },
      { tag: "line", x1: 19.8, y1: 18.2, x2: 27.5, y2: 18.2 },
      { tag: "line", x1: 19.8, y1: 22.5, x2: 24.5, y2: 22.5 },
    ],
  },

  // ── Development (46-54) ─────────────────────────────────────────────────────
  {
    number: 46,
    id: "dev",
    name: "Hanzo Dev",
    suite: "Development",
    concept: "Code brackets with intelligence spark",
    elements: [
      { tag: "path", d: "M10.2 10L4.5 16L10.2 22" },
      { tag: "path", d: "M21.8 10L27.5 16L21.8 22" },
      {
        tag: "path",
        d: "M16 9.5L17.4 14.6L21.5 16L17.4 17.4L16 22.5L14.6 17.4L10.5 16L14.6 14.6L16 9.5Z",
        fill: "currentColor",
        fillOpacity: 0.16,
      },
    ],
  },
  {
    number: 47,
    id: "editor",
    name: "Hanzo Editor",
    suite: "Development",
    concept: "Text cursor between code lines",
    elements: [
      { tag: "line", x1: 4.5, y1: 9.5, x2: 11.2, y2: 9.5 },
      { tag: "line", x1: 4.5, y1: 16, x2: 9.8, y2: 16 },
      { tag: "line", x1: 4.5, y1: 22.5, x2: 11.2, y2: 22.5 },
      { tag: "line", x1: 20.8, y1: 9.5, x2: 27.5, y2: 9.5 },
      { tag: "line", x1: 22.2, y1: 16, x2: 27.5, y2: 16 },
      { tag: "line", x1: 20.8, y1: 22.5, x2: 27.5, y2: 22.5 },
      { tag: "line", x1: 16, y1: 6, x2: 16, y2: 26 },
      { tag: "line", x1: 13.5, y1: 6, x2: 18.5, y2: 6 },
      { tag: "line", x1: 13.5, y1: 26, x2: 18.5, y2: 26 },
    ],
  },
  {
    number: 48,
    id: "terminal",
    name: "Hanzo Terminal",
    suite: "Development",
    concept: "Command prompt chevron and underscore",
    elements: [
      { tag: "rect", x: 4, y: 6, width: 24, height: 20, rx: 3 },
      { tag: "path", d: "M9 12.5L13.5 16.5L9 20.5" },
      { tag: "line", x1: 16, y1: 20.5, x2: 23, y2: 20.5 },
    ],
  },
  {
    number: 49,
    id: "git",
    name: "Hanzo Git",
    suite: "Development",
    concept: "Branching Git graph",
    elements: [
      { tag: "line", x1: 9.5, y1: 10, x2: 9.5, y2: 22 },
      { tag: "circle", cx: 9.5, cy: 7.5, r: 2.5 },
      { tag: "circle", cx: 9.5, cy: 24.5, r: 2.5 },
      { tag: "circle", cx: 22.5, cy: 11.5, r: 2.5, fill: "currentColor", fillOpacity: 0.16 },
      { tag: "path", d: "M9.5 22C9.5 17 22.5 18 22.5 14" },
    ],
  },
  {
    number: 50,
    id: "api",
    name: "Hanzo API",
    suite: "Development",
    concept: "Two opposing API arrows",
    elements: [
      { tag: "line", x1: 6.5, y1: 11.5, x2: 25.5, y2: 11.5 },
      { tag: "path", d: "M21 7L26 11.5L21 16" },
      { tag: "circle", cx: 5.5, cy: 11.5, r: 1.25, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 25.5, y1: 20.5, x2: 6.5, y2: 20.5 },
      { tag: "path", d: "M11 16L6 20.5L11 25" },
      { tag: "circle", cx: 26.5, cy: 20.5, r: 1.25, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 51,
    id: "database",
    name: "Hanzo Database",
    suite: "Development",
    concept: "Stacked database cylinder",
    elements: [
      { tag: "ellipse", cx: 16, cy: 8, rx: 10, ry: 3.5, fill: "currentColor", fillOpacity: 0.1 },
      { tag: "path", d: "M6 8V24C6 25.9 10.5 27.5 16 27.5C21.5 27.5 26 25.9 26 24V8" },
      { tag: "path", d: "M6 13.5C6 15.4 10.5 17 16 17C21.5 17 26 15.4 26 13.5" },
      { tag: "path", d: "M6 19C6 20.9 10.5 22.5 16 22.5C21.5 22.5 26 20.9 26 19" },
    ],
  },
  {
    number: 52,
    id: "notebook",
    name: "Hanzo Notebook",
    suite: "Development",
    concept: "Notebook with executable code cell",
    elements: [
      { tag: "rect", x: 5.5, y: 4.5, width: 21, height: 23, rx: 2.5 },
      { tag: "line", x1: 9.5, y1: 9.5, x2: 18.5, y2: 9.5 },
      { tag: "rect", x: 8.5, y: 13.5, width: 15, height: 9.5, rx: 1.5, fill: "currentColor", fillOpacity: 0.1 },
      { tag: "polygon", points: "11.2,16.2 14.8,18.25 11.2,20.3", fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 17, y1: 18.25, x2: 21, y2: 18.25 },
    ],
  },
  {
    number: 53,
    id: "deploy",
    name: "Hanzo Deploy",
    suite: "Development",
    concept: "Ascending deployment rocket",
    elements: [
      { tag: "path", d: "M12.5 19.5C15.8 18.8 22.5 15.5 26.2 5.8C16.5 9.5 13.2 16.2 12.5 19.5Z" },
      { tag: "circle", cx: 19.5, cy: 12.5, r: 1.7 },
      { tag: "path", d: "M13.5 14.5L8 15.2L10.2 18.5" },
      { tag: "path", d: "M17.5 18.5L16.8 24L13.5 21.8" },
      { tag: "path", d: "M10.5 21.5C8.5 22.2 7 24 6.5 25.8C8.3 25.3 10.1 23.8 10.8 21.8", fill: "currentColor", fillOpacity: 0.2 },
    ],
  },
  {
    number: 54,
    id: "cloud",
    name: "Hanzo Cloud",
    suite: "Development",
    concept: "Cloud with internal infrastructure lines",
    elements: [
      {
        tag: "path",
        d: "M9 24.5H23C25.8 24.5 28 22.3 28 19.6C28 17.1 26.2 15.1 23.8 14.8C23.1 10.6 19.5 7.5 15.1 7.5C10.5 7.5 6.8 11 6.5 15.5C4.8 16.2 3.8 17.9 3.8 19.8C3.8 22.4 6.1 24.5 9 24.5Z",
      },
      { tag: "line", x1: 11, y1: 16, x2: 21, y2: 16 },
      { tag: "line", x1: 13, y1: 20, x2: 19, y2: 20 },
      { tag: "circle", cx: 11, cy: 16, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 21, cy: 16, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 16, cy: 20, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },

  // ── Automation (55-63) ──────────────────────────────────────────────────────
  {
    number: 55,
    id: "flow",
    name: "Hanzo Flow",
    suite: "Automation",
    concept: "Connected workflow diamonds",
    elements: [
      { tag: "polygon", points: "8.5,11.5 13,16 8.5,20.5 4,16" },
      { tag: "polygon", points: "23.5,5 28,9.5 23.5,14 19,9.5", fill: "currentColor", fillOpacity: 0.16 },
      { tag: "polygon", points: "23.5,18 28,22.5 23.5,27 19,22.5" },
      { tag: "path", d: "M13 16H16V9.5H19" },
      { tag: "path", d: "M16 16V22.5H19" },
    ],
  },
  {
    number: 56,
    id: "auto",
    name: "Hanzo Auto",
    suite: "Automation",
    concept: "Lightning bolt within a circular arrow",
    elements: [
      { tag: "path", d: "M25.2 11.2C23.4 7.8 19.9 5.5 16 5.5C10.2 5.5 5.5 10.2 5.5 16C5.5 21.8 10.2 26.5 16 26.5C21.2 26.5 25.5 22.7 26.3 17.8" },
      { tag: "path", d: "M25.5 6.8V11.5H20.8" },
      { tag: "path", d: "M17.2 10L12.2 16.8H16.2L14.8 22L19.8 15.2H15.8L17.2 10Z", fill: "currentColor", fillOpacity: 0.18 },
    ],
  },
  {
    number: 57,
    id: "jobs",
    name: "Hanzo Jobs",
    suite: "Automation",
    concept: "Stacked execution queue",
    elements: [
      { tag: "rect", x: 5, y: 5.5, width: 22, height: 5.5, rx: 1.5, fill: "currentColor", fillOpacity: 0.15 },
      { tag: "circle", cx: 8.5, cy: 8.25, r: 1.05, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 11.5, y1: 8.25, x2: 23, y2: 8.25 },
      { tag: "rect", x: 5, y: 13.25, width: 22, height: 5.5, rx: 1.5 },
      { tag: "circle", cx: 8.5, cy: 16, r: 1.05, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 11.5, y1: 16, x2: 20.5, y2: 16 },
      { tag: "rect", x: 5, y: 21, width: 22, height: 5.5, rx: 1.5 },
      { tag: "circle", cx: 8.5, cy: 23.75, r: 1.05, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 11.5, y1: 23.75, x2: 18.5, y2: 23.75 },
    ],
  },
  {
    number: 58,
    id: "integrations",
    name: "Hanzo Integrations",
    suite: "Automation",
    concept: "Interlocking electrical plugs",
    elements: [
      { tag: "line", x1: 4, y1: 13, x2: 7.5, y2: 13 },
      { tag: "path", d: "M7.5 9.5H12C13.9 9.5 15.5 11.1 15.5 13C15.5 14.9 13.9 16.5 12 16.5H7.5V9.5Z" },
      { tag: "line", x1: 15.5, y1: 11.2, x2: 19.5, y2: 11.2 },
      { tag: "line", x1: 15.5, y1: 14.8, x2: 19.5, y2: 14.8 },
      { tag: "line", x1: 28, y1: 19, x2: 24.5, y2: 19 },
      { tag: "path", d: "M24.5 15.5H20C18.1 15.5 16.5 17.1 16.5 19C16.5 20.9 18.1 22.5 20 22.5H24.5V15.5Z", fill: "currentColor", fillOpacity: 0.14 },
      { tag: "line", x1: 16.5, y1: 17.2, x2: 12.5, y2: 17.2 },
      { tag: "line", x1: 16.5, y1: 20.8, x2: 12.5, y2: 20.8 },
    ],
  },
  {
    number: 59,
    id: "mods",
    name: "Hanzo Mods",
    suite: "Automation",
    concept: "Puzzle piece",
    elements: [
      {
        tag: "path",
        d: "M7 10H12.2C12.2 8.2 13.5 6.8 15 6.8C16.5 6.8 17.8 8.2 17.8 10H22C23.1 10 24 10.9 24 12V16.2C25.8 16.2 27.2 17.5 27.2 19C27.2 20.5 25.8 21.8 24 21.8V24C24 25.1 23.1 26 22 26H7C5.9 26 5 25.1 5 24V20.8C6.8 20.8 8.2 19.5 8.2 18C8.2 16.5 6.8 15.2 5 15.2V12C5 10.9 5.9 10 7 10Z",
        fill: "currentColor",
        fillOpacity: 0.1,
      },
    ],
  },
  {
    number: 60,
    id: "builder",
    name: "Hanzo Builder",
    suite: "Automation",
    concept: "Building blocks assembling into a window",
    elements: [
      { tag: "path", d: "M18.5 7.5H6.5C5.4 7.5 4.5 8.4 4.5 9.5V24.5C4.5 25.6 5.4 26.5 6.5 26.5H23.5C24.6 26.5 25.5 25.6 25.5 24.5V15.5" },
      { tag: "line", x1: 4.5, y1: 12, x2: 18.5, y2: 12 },
      { tag: "rect", x: 7.5, y: 15, width: 6.5, height: 8.5, rx: 1.2 },
      { tag: "rect", x: 16.5, y: 17, width: 6, height: 6.5, rx: 1.2 },
      { tag: "rect", x: 21, y: 5, width: 6.5, height: 6.5, rx: 1.2, fill: "currentColor", fillOpacity: 0.18 },
    ],
  },
  {
    number: 61,
    id: "monitor",
    name: "Hanzo Monitor",
    suite: "Automation",
    concept: "Heartbeat trace inside a screen",
    elements: [
      { tag: "rect", x: 4, y: 5.5, width: 24, height: 16.5, rx: 2.5 },
      { tag: "line", x1: 16, y1: 22, x2: 16, y2: 26.5 },
      { tag: "line", x1: 11, y1: 26.5, x2: 21, y2: 26.5 },
      { tag: "path", d: "M7 14H11L13 9.5L16.5 18.5L19 12.5L21 14H25" },
    ],
  },
  {
    number: 62,
    id: "approvals",
    name: "Hanzo Approvals",
    suite: "Automation",
    concept: "Shield with checkmark",
    elements: [
      {
        tag: "path",
        d: "M16 4.2C19.4 6.4 22.8 7.2 26.2 7.5V15.2C26.2 21.3 21.8 25.8 16 27.6C10.2 25.8 5.8 21.3 5.8 15.2V7.5C9.2 7.2 12.6 6.4 16 4.2Z",
        fill: "currentColor",
        fillOpacity: 0.1,
      },
      { tag: "path", d: "M11.5 16L14.8 19.3L21 12.5" },
    ],
  },
  {
    number: 63,
    id: "scheduler",
    name: "Hanzo Scheduler",
    suite: "Automation",
    concept: "Clock with orbiting schedule markers",
    elements: [
      { tag: "circle", cx: 16, cy: 16, r: 7.2 },
      { tag: "path", d: "M16 12V16L18.8 17.6" },
      { tag: "circle", cx: 16, cy: 16, r: 11.6, strokeDasharray: "3 3.2" },
      { tag: "circle", cx: 24.2, cy: 7.8, r: 1.65, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 25.2, cy: 23, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 4.6, cy: 14, r: 1.5, fill: "currentColor", stroke: "none" },
    ],
  },

  // ── Sales & Commerce (64-72) ────────────────────────────────────────────────
  {
    number: 64,
    id: "crm",
    name: "Hanzo CRM",
    suite: "Sales & Commerce",
    concept: "Two people linked by a relationship line",
    elements: [
      { tag: "circle", cx: 9.5, cy: 12, r: 2.8 },
      { tag: "path", d: "M4.5 24C4.8 20.3 6.8 18.3 9.5 18.3C12.2 18.3 14.2 20.3 14.5 24" },
      { tag: "circle", cx: 22.5, cy: 12, r: 2.8 },
      { tag: "path", d: "M17.5 24C17.8 20.3 19.8 18.3 22.5 18.3C25.2 18.3 27.2 20.3 27.5 24" },
      { tag: "path", d: "M12.2 9.2C14.3 6.8 17.7 6.8 19.8 9.2" },
      { tag: "circle", cx: 16, cy: 7.4, r: 1.3, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 13.5, y1: 15.8, x2: 18.5, y2: 15.8 },
    ],
  },
  {
    number: 65,
    id: "commerce",
    name: "Hanzo Commerce",
    suite: "Sales & Commerce",
    concept: "Shopping bag",
    elements: [
      { tag: "path", d: "M7.5 10.5H24.5L26.2 25C26.4 26.3 25.4 27.5 24 27.5H8C6.6 27.5 5.6 26.3 5.8 25L7.5 10.5Z" },
      { tag: "path", d: "M11.8 10.5V8.5C11.8 6.2 13.7 4.5 16 4.5C18.3 4.5 20.2 6.2 20.2 8.5V10.5" },
      { tag: "line", x1: 12.5, y1: 15, x2: 19.5, y2: 15 },
    ],
  },
  {
    number: 66,
    id: "pos",
    name: "Hanzo POS",
    suite: "Sales & Commerce",
    concept: "Point-of-sale register",
    elements: [
      { tag: "rect", x: 8.5, y: 4.5, width: 15, height: 7, rx: 1.5, fill: "currentColor", fillOpacity: 0.12 },
      { tag: "path", d: "M6.5 11.5H25.5L27.5 19.5H4.5L6.5 11.5Z" },
      { tag: "rect", x: 4.5, y: 19.5, width: 23, height: 7, rx: 1.5 },
      { tag: "line", x1: 13, y1: 23, x2: 19, y2: 23 },
      { tag: "circle", cx: 11, cy: 15.5, r: 0.95, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 16, cy: 15.5, r: 0.95, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 21, cy: 15.5, r: 0.95, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 67,
    id: "marketing",
    name: "Hanzo Marketing",
    suite: "Sales & Commerce",
    concept: "Megaphone",
    elements: [
      {
        tag: "path",
        d: "M6 13.5H11L24 6.5V22.5L11 18.5H6C4.9 18.5 4 17.6 4 16.5V15.5C4 14.4 4.9 13.5 6 13.5Z",
      },
      { tag: "path", d: "M9.5 18.5L11.5 25.5C11.8 26.5 13 26.8 13.8 26.2L15 25.2L13 19.2" },
      { tag: "line", x1: 27, y1: 11, x2: 28.5, y2: 9.8 },
      { tag: "line", x1: 27, y1: 14.5, x2: 28.8, y2: 14.5 },
      { tag: "line", x1: 27, y1: 18, x2: 28.5, y2: 19.2 },
    ],
  },
  {
    number: 68,
    id: "campaigns",
    name: "Hanzo Campaigns",
    suite: "Sales & Commerce",
    concept: "Target with directional arrow",
    elements: [
      { tag: "circle", cx: 15, cy: 17, r: 10 },
      { tag: "circle", cx: 15, cy: 17, r: 5.8 },
      { tag: "circle", cx: 15, cy: 17, r: 2.1, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 15, y1: 17, x2: 26.5, y2: 5.5 },
      { tag: "path", d: "M22.8 5.5H26.5V9.2" },
    ],
  },
  {
    number: 69,
    id: "social",
    name: "Hanzo Social",
    suite: "Sales & Commerce",
    concept: "Three branching social-share dots",
    elements: [
      { tag: "circle", cx: 8, cy: 16, r: 3.2, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "circle", cx: 23.5, cy: 8, r: 3.2 },
      { tag: "circle", cx: 23.5, cy: 24, r: 3.2 },
      { tag: "line", x1: 10.8, y1: 14.5, x2: 20.6, y2: 9.5 },
      { tag: "line", x1: 10.8, y1: 17.5, x2: 20.6, y2: 22.5 },
    ],
  },
  {
    number: 70,
    id: "support",
    name: "Hanzo Support",
    suite: "Sales & Commerce",
    concept: "Customer support headset",
    elements: [
      { tag: "path", d: "M6.5 17V15C6.5 9.8 10.8 5.5 16 5.5C21.2 5.5 25.5 9.8 25.5 15V17" },
      { tag: "rect", x: 4.5, y: 15, width: 4.5, height: 7.5, rx: 2 },
      { tag: "rect", x: 23, y: 15, width: 4.5, height: 7.5, rx: 2 },
      { tag: "path", d: "M25.2 22.5V24C25.2 25.7 23.8 27 22 27H17.8" },
      { tag: "circle", cx: 16.5, cy: 27, r: 1.35, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 71,
    id: "booking",
    name: "Hanzo Booking",
    suite: "Sales & Commerce",
    concept: "Appointment ticket with clock",
    elements: [
      {
        tag: "path",
        d: "M4.5 9.5C4.5 8.4 5.4 7.5 6.5 7.5H25.5C26.6 7.5 27.5 8.4 27.5 9.5V13.2C26 13.2 24.8 14.4 24.8 16C24.8 17.6 26 18.8 27.5 18.8V22.5C27.5 23.6 26.6 24.5 25.5 24.5H6.5C5.4 24.5 4.5 23.6 4.5 22.5V18.8C6 18.8 7.2 17.6 7.2 16C7.2 14.4 6 13.2 4.5 13.2V9.5Z",
      },
      { tag: "line", x1: 11.5, y1: 8.5, x2: 11.5, y2: 23.5, strokeDasharray: "2 2.2" },
      { tag: "circle", cx: 18.5, cy: 16, r: 4.2 },
      { tag: "path", d: "M18.5 13.8V16L20.2 17" },
    ],
  },
  {
    number: 72,
    id: "sales",
    name: "Hanzo Sales",
    suite: "Sales & Commerce",
    concept: "Ascending arrow through deal stages",
    elements: [
      { tag: "rect", x: 5, y: 20.5, width: 4.5, height: 6.5, rx: 1 },
      { tag: "rect", x: 13.75, y: 16, width: 4.5, height: 11, rx: 1 },
      { tag: "rect", x: 22.5, y: 11.5, width: 4.5, height: 15.5, rx: 1, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "path", d: "M6.5 15.5L15.5 10.5L25.5 5.5" },
      { tag: "path", d: "M21 5.5H25.5V10" },
    ],
  },

  // ── Business Operations (73-81) ─────────────────────────────────────────────
  {
    number: 73,
    id: "team",
    name: "Hanzo Team",
    suite: "Business Operations",
    concept: "Two overlapping people",
    elements: [
      { tag: "circle", cx: 12.5, cy: 11, r: 3.8 },
      { tag: "path", d: "M4.5 25.5C5 20.8 8.2 18.2 12.5 18.2C16.8 18.2 20 20.8 20.5 25.5" },
      { tag: "circle", cx: 20.5, cy: 11.5, r: 3.2 },
      { tag: "path", d: "M20.2 18.5C23.8 18.8 26.8 21.1 27.5 25.5" },
    ],
  },
  {
    number: 74,
    id: "projects",
    name: "Hanzo Projects",
    suite: "Business Operations",
    concept: "Kanban board with three columns",
    elements: [
      { tag: "rect", x: 4, y: 5.5, width: 24, height: 21, rx: 2.5 },
      { tag: "rect", x: 7, y: 8.5, width: 4.5, height: 14, rx: 1 },
      { tag: "rect", x: 13.75, y: 8.5, width: 4.5, height: 9.5, rx: 1, fill: "currentColor", fillOpacity: 0.16 },
      { tag: "rect", x: 20.5, y: 8.5, width: 4.5, height: 12, rx: 1 },
    ],
  },
  {
    number: 75,
    id: "hr",
    name: "Hanzo HR",
    suite: "Business Operations",
    concept: "Person inside an organizational tree",
    elements: [
      { tag: "circle", cx: 16, cy: 8.5, r: 3 },
      { tag: "path", d: "M11.5 14.5C12.2 12.6 13.9 11.8 16 11.8C18.1 11.8 19.8 12.6 20.5 14.5" },
      { tag: "line", x1: 16, y1: 15.5, x2: 16, y2: 19.5 },
      { tag: "line", x1: 7.5, y1: 19.5, x2: 24.5, y2: 19.5 },
      { tag: "line", x1: 7.5, y1: 19.5, x2: 7.5, y2: 22.5 },
      { tag: "line", x1: 16, y1: 19.5, x2: 16, y2: 22.5 },
      { tag: "line", x1: 24.5, y1: 19.5, x2: 24.5, y2: 22.5 },
      { tag: "rect", x: 5.2, y: 22.5, width: 4.6, height: 4.2, rx: 1 },
      { tag: "rect", x: 13.7, y: 22.5, width: 4.6, height: 4.2, rx: 1, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "rect", x: 22.2, y: 22.5, width: 4.6, height: 4.2, rx: 1 },
    ],
  },
  {
    number: 76,
    id: "recruit",
    name: "Hanzo Recruit",
    suite: "Business Operations",
    concept: "Person inside a search lens",
    elements: [
      { tag: "circle", cx: 14, cy: 14, r: 9 },
      { tag: "line", x1: 20.6, y1: 20.6, x2: 27, y2: 27, strokeWidth: 2.1 },
      { tag: "circle", cx: 14, cy: 11.5, r: 2.5 },
      { tag: "path", d: "M9.5 19C10.2 16.5 11.9 15.5 14 15.5C16.1 15.5 17.8 16.5 18.5 19" },
    ],
  },
  {
    number: 77,
    id: "legal",
    name: "Hanzo Legal",
    suite: "Business Operations",
    concept: "Balanced scales",
    elements: [
      { tag: "line", x1: 16, y1: 6, x2: 16, y2: 26 },
      { tag: "line", x1: 10, y1: 26, x2: 22, y2: 26 },
      { tag: "line", x1: 6.5, y1: 10, x2: 25.5, y2: 10 },
      { tag: "circle", cx: 16, cy: 10, r: 1.25, fill: "currentColor", stroke: "none" },
      { tag: "path", d: "M8 10L5 17.5H11L8 10Z" },
      { tag: "path", d: "M4.5 17.5C4.5 19.6 6.1 21 8 21C9.9 21 11.5 19.6 11.5 17.5" },
      { tag: "path", d: "M24 10L21 17.5H27L24 10Z" },
      { tag: "path", d: "M20.5 17.5C20.5 19.6 22.1 21 24 21C25.9 21 27.5 19.6 27.5 17.5" },
    ],
  },
  {
    number: 78,
    id: "sign",
    name: "Hanzo Sign",
    suite: "Business Operations",
    concept: "Handwritten signature stroke",
    elements: [
      {
        tag: "path",
        d: "M5 20.5C7.2 14.5 10.2 7.5 12.2 7.5C14 7.5 11.5 18.5 13.5 19.5C15.2 20.3 17.5 13.5 19.2 13.5C20.6 13.5 19.8 18.8 21.8 18.8C23.4 18.8 24.8 16.5 27 16.5",
      },
      { tag: "line", x1: 5, y1: 24.5, x2: 27, y2: 24.5 },
      { tag: "circle", cx: 27, cy: 16.5, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 79,
    id: "company",
    name: "Hanzo Company",
    suite: "Business Operations",
    concept: "Building with a foundation line",
    elements: [
      { tag: "line", x1: 4, y1: 26.5, x2: 28, y2: 26.5 },
      { tag: "rect", x: 8.5, y: 5.5, width: 15, height: 21, rx: 1.5 },
      { tag: "line", x1: 12.2, y1: 10, x2: 14.4, y2: 10 },
      { tag: "line", x1: 17.6, y1: 10, x2: 19.8, y2: 10 },
      { tag: "line", x1: 12.2, y1: 14.5, x2: 14.4, y2: 14.5 },
      { tag: "line", x1: 17.6, y1: 14.5, x2: 19.8, y2: 14.5 },
      { tag: "line", x1: 12.2, y1: 19, x2: 14.4, y2: 19 },
      { tag: "line", x1: 17.6, y1: 19, x2: 19.8, y2: 19 },
      { tag: "path", d: "M14 26.5V22.5H18V26.5" },
    ],
  },
  {
    number: 80,
    id: "captable",
    name: "Hanzo CapTable",
    suite: "Business Operations",
    concept: "Segmented ownership ring",
    elements: [
      { tag: "path", d: "M16 6.5A9.5 9.5 0 0 1 25 19", strokeWidth: 3.4 },
      { tag: "path", d: "M21.5 23.7A9.5 9.5 0 0 1 7.8 20.8", strokeWidth: 3.4 },
      { tag: "path", d: "M7 13A9.5 9.5 0 0 1 11.8 7.5", strokeWidth: 3.4 },
      { tag: "circle", cx: 16, cy: 16, r: 3.2 },
    ],
  },
  {
    number: 81,
    id: "fundraise",
    name: "Hanzo Fundraise",
    suite: "Business Operations",
    concept: "Seedling growing through a capital ring",
    elements: [
      {
        tag: "path",
        d: "M21.2 12.2C23.5 13.7 25 16.2 25 19.1C25 23.7 21 27.2 16 27.2C11 27.2 7 23.7 7 19.1C7 16.2 8.5 13.7 10.8 12.2",
      },
      { tag: "line", x1: 16, y1: 22.5, x2: 16, y2: 9.2 },
      { tag: "path", d: "M16 12.5C13 12.5 10.5 10.2 10.5 6.8C13.8 6.8 16 9.3 16 12.5Z", fill: "currentColor", fillOpacity: 0.14 },
      { tag: "path", d: "M16 10.5C19 10.5 21.5 8.2 21.5 4.8C18.2 4.8 16 7.3 16 10.5Z", fill: "currentColor", fillOpacity: 0.14 },
    ],
  },

  // ── Finance & Analytics (82-90) ─────────────────────────────────────────────
  {
    number: 82,
    id: "accounting",
    name: "Hanzo Accounting",
    suite: "Finance & Analytics",
    concept: "Ledger book with debit and credit columns",
    elements: [
      { tag: "rect", x: 4.5, y: 5.5, width: 23, height: 21, rx: 2 },
      { tag: "line", x1: 16, y1: 5.5, x2: 16, y2: 26.5 },
      { tag: "line", x1: 8, y1: 10.5, x2: 12.5, y2: 10.5 },
      { tag: "line", x1: 7.5, y1: 15, x2: 13, y2: 15 },
      { tag: "line", x1: 7.5, y1: 19, x2: 13, y2: 19 },
      { tag: "line", x1: 7.5, y1: 23, x2: 12, y2: 23 },
      { tag: "line", x1: 19.5, y1: 10.5, x2: 24, y2: 10.5 },
      { tag: "line", x1: 21.75, y1: 8.25, x2: 21.75, y2: 12.75 },
      { tag: "line", x1: 19, y1: 15, x2: 24.5, y2: 15 },
      { tag: "line", x1: 19, y1: 19, x2: 24.5, y2: 19 },
      { tag: "line", x1: 19, y1: 23, x2: 23.5, y2: 23 },
    ],
  },
  {
    number: 83,
    id: "finance",
    name: "Hanzo Finance",
    suite: "Finance & Analytics",
    concept: "Line chart with projected dotted path",
    elements: [
      { tag: "path", d: "M5.5 6V26H27" },
      { tag: "path", d: "M7.5 22L12.5 17.5L16.5 19.5L20 14" },
      { tag: "circle", cx: 20, cy: 14, r: 1.65, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 21.4, y1: 12.4, x2: 25.5, y2: 8.5, strokeDasharray: "2 2.4" },
      { tag: "circle", cx: 26.5, cy: 7.5, r: 1.6 },
    ],
  },
  {
    number: 84,
    id: "billing",
    name: "Hanzo Billing",
    suite: "Finance & Analytics",
    concept: "Invoice receipt with recurring arrow",
    elements: [
      { tag: "path", d: "M7 5.5C7 4.9 7.5 4.5 8 4.5H20C20.6 4.5 21 4.9 21 5.5V15.5" },
      { tag: "path", d: "M7 5.5V26.5L9.5 24.8L12 26.5L14.5 24.8L16.2 26" },
      { tag: "line", x1: 10.5, y1: 9.5, x2: 17.5, y2: 9.5 },
      { tag: "line", x1: 10.5, y1: 13.5, x2: 17.5, y2: 13.5 },
      { tag: "line", x1: 10.5, y1: 17.5, x2: 14.2, y2: 17.5 },
      { tag: "path", d: "M26.5 21.5C26.5 24.3 24.3 26.5 21.5 26.5C19.6 26.5 17.9 25.4 17.1 23.8" },
      { tag: "path", d: "M16.5 21.5C16.5 18.7 18.7 16.5 21.5 16.5C23.4 16.5 25.1 17.6 25.9 19.2" },
      { tag: "path", d: "M26.5 16.5V19.5H23.5" },
    ],
  },
  {
    number: 85,
    id: "payments",
    name: "Hanzo Payments",
    suite: "Finance & Analytics",
    concept: "Payment card with transfer arrow",
    elements: [
      { tag: "path", d: "M4.5 9.5C4.5 8.1 5.6 7 7 7H23C24.4 7 25.5 8.1 25.5 9.5V15.5" },
      { tag: "path", d: "M15 21.5H7C5.6 21.5 4.5 20.4 4.5 19V9.5" },
      { tag: "line", x1: 4.5, y1: 12, x2: 25.5, y2: 12 },
      { tag: "rect", x: 7.5, y: 15.2, width: 4, height: 3, rx: 0.6, fill: "currentColor", fillOpacity: 0.16 },
      { tag: "line", x1: 17.5, y1: 22, x2: 27.5, y2: 22 },
      { tag: "path", d: "M24 18.5L27.5 22L24 25.5" },
    ],
  },
  {
    number: 86,
    id: "treasury",
    name: "Hanzo Treasury",
    suite: "Finance & Analytics",
    concept: "Circular vault door",
    elements: [
      { tag: "circle", cx: 16, cy: 16, r: 11.5 },
      { tag: "circle", cx: 16, cy: 16, r: 5.2 },
      { tag: "circle", cx: 16, cy: 16, r: 1.5, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 16, y1: 7.5, x2: 16, y2: 10.8 },
      { tag: "line", x1: 16, y1: 21.2, x2: 16, y2: 24.5 },
      { tag: "line", x1: 7.5, y1: 16, x2: 10.8, y2: 16 },
      { tag: "line", x1: 21.2, y1: 16, x2: 24.5, y2: 16 },
      { tag: "line", x1: 4.5, y1: 12.5, x2: 6.5, y2: 12.5 },
      { tag: "line", x1: 4.5, y1: 19.5, x2: 6.5, y2: 19.5 },
    ],
  },
  {
    number: 87,
    id: "insights",
    name: "Hanzo Insights",
    suite: "Finance & Analytics",
    concept: "Bar chart with highlighted insight point",
    elements: [
      { tag: "line", x1: 4.5, y1: 26.5, x2: 27.5, y2: 26.5 },
      { tag: "rect", x: 6.5, y: 18.5, width: 4, height: 8, rx: 1 },
      { tag: "rect", x: 14, y: 14, width: 4, height: 12.5, rx: 1 },
      { tag: "rect", x: 21.5, y: 10.5, width: 4, height: 16, rx: 1, fill: "currentColor", fillOpacity: 0.18 },
      { tag: "circle", cx: 23.5, cy: 6.5, r: 2.2 },
      { tag: "circle", cx: 23.5, cy: 6.5, r: 0.9, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 88,
    id: "erp",
    name: "Hanzo ERP",
    suite: "Finance & Analytics",
    concept: "Four interlocking operational modules",
    elements: [
      { tag: "rect", x: 5, y: 5, width: 8.5, height: 8.5, rx: 2 },
      { tag: "rect", x: 18.5, y: 5, width: 8.5, height: 8.5, rx: 2 },
      { tag: "rect", x: 5, y: 18.5, width: 8.5, height: 8.5, rx: 2 },
      { tag: "rect", x: 18.5, y: 18.5, width: 8.5, height: 8.5, rx: 2, fill: "currentColor", fillOpacity: 0.14 },
      { tag: "line", x1: 13.5, y1: 9.25, x2: 18.5, y2: 9.25 },
      { tag: "line", x1: 13.5, y1: 22.75, x2: 18.5, y2: 22.75 },
      { tag: "line", x1: 9.25, y1: 13.5, x2: 9.25, y2: 18.5 },
      { tag: "line", x1: 22.75, y1: 13.5, x2: 22.75, y2: 18.5 },
    ],
  },
  {
    number: 89,
    id: "supply",
    name: "Hanzo Supply",
    suite: "Finance & Analytics",
    concept: "Package with directional route",
    elements: [
      { tag: "path", d: "M12 5L19.5 9V17.5L12 21.5L4.5 17.5V9L12 5Z" },
      { tag: "path", d: "M4.5 9L12 13L19.5 9" },
      { tag: "line", x1: 12, y1: 13, x2: 12, y2: 21.5 },
      { tag: "path", d: "M14.5 25.5H23C24.7 25.5 26 24.2 26 22.5V16.5" },
      { tag: "path", d: "M23.5 19L26 16.5L28.5 19" },
    ],
  },
  {
    number: 90,
    id: "data",
    name: "Hanzo Data",
    suite: "Finance & Analytics",
    concept: "Three-column data transformation funnel",
    elements: [
      { tag: "line", x1: 8, y1: 5, x2: 8, y2: 9.5 },
      { tag: "line", x1: 16, y1: 5, x2: 16, y2: 9.5 },
      { tag: "line", x1: 24, y1: 5, x2: 24, y2: 9.5 },
      { tag: "path", d: "M5 10.5H27L19.5 19.5V26.5L12.5 24.5V19.5L5 10.5Z" },
      { tag: "line", x1: 12.2, y1: 10.5, x2: 14.5, y2: 19.5 },
      { tag: "line", x1: 19.8, y1: 10.5, x2: 17.5, y2: 19.5 },
    ],
  },

  // ── Science & Engineering (91-99) ───────────────────────────────────────────
  {
    number: 91,
    id: "research",
    name: "Hanzo Research",
    suite: "Science & Engineering",
    concept: "Microscope",
    elements: [
      { tag: "line", x1: 6.5, y1: 27, x2: 25.5, y2: 27 },
      { tag: "path", d: "M18.5 12C22.5 13.2 24.5 16.8 24 21C23.6 24 21.5 26.2 19 27" },
      { tag: "path", d: "M14.5 5.5L18.5 7.5L14.5 16.5L10.5 14.5L14.5 5.5Z", fill: "currentColor", fillOpacity: 0.14 },
      { tag: "line", x1: 12.5, y1: 15.5, x2: 11.5, y2: 17.8 },
      { tag: "line", x1: 7, y1: 21.5, x2: 17.5, y2: 21.5 },
      { tag: "circle", cx: 20.5, cy: 14.5, r: 1.5, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 92,
    id: "science",
    name: "Hanzo Science",
    suite: "Science & Engineering",
    concept: "Atomic orbital",
    elements: [
      { tag: "circle", cx: 16, cy: 16, r: 2.2, fill: "currentColor", stroke: "none" },
      { tag: "ellipse", cx: 16, cy: 16, rx: 12, ry: 4.8 },
      { tag: "ellipse", cx: 16, cy: 16, rx: 12, ry: 4.8, transform: "rotate(60 16 16)" },
      { tag: "ellipse", cx: 16, cy: 16, rx: 12, ry: 4.8, transform: "rotate(-60 16 16)" },
    ],
  },
  {
    number: 93,
    id: "train",
    name: "Hanzo Train",
    suite: "Science & Engineering",
    concept: "Neural network with ascending connection",
    elements: [
      { tag: "circle", cx: 7.5, cy: 11, r: 2.2 },
      { tag: "circle", cx: 7.5, cy: 22, r: 2.2 },
      { tag: "circle", cx: 16, cy: 8.5, r: 2.2 },
      { tag: "circle", cx: 16, cy: 19.5, r: 2.2 },
      { tag: "circle", cx: 24.5, cy: 9, r: 2.5, fill: "currentColor", fillOpacity: 0.18 },
      { tag: "line", x1: 9.6, y1: 10.4, x2: 13.9, y2: 9.1 },
      { tag: "line", x1: 9.6, y1: 21.3, x2: 13.9, y2: 20.1 },
      { tag: "line", x1: 9.3, y1: 20.4, x2: 14.3, y2: 10.3 },
      { tag: "line", x1: 18.2, y1: 8.7, x2: 22, y2: 8.9 },
      { tag: "line", x1: 17.6, y1: 17.8, x2: 23, y2: 11 },
      { tag: "path", d: "M17.5 25L25.5 18" },
      { tag: "path", d: "M22.2 18H25.5V21.3" },
    ],
  },
  {
    number: 94,
    id: "eval",
    name: "Hanzo Eval",
    suite: "Science & Engineering",
    concept: "Graded checklist",
    elements: [
      { tag: "rect", x: 6, y: 5.5, width: 20, height: 22, rx: 2.5 },
      { tag: "path", d: "M12 5.5V4.5C12 4 12.4 3.5 13 3.5H19C19.6 3.5 20 4 20 4.5V5.5" },
      { tag: "path", d: "M9.5 12L11 13.5L13.8 10.5" },
      { tag: "line", x1: 16.5, y1: 12, x2: 22.5, y2: 12 },
      { tag: "path", d: "M9.5 17.5L11 19L13.8 16" },
      { tag: "line", x1: 16.5, y1: 17.5, x2: 22.5, y2: 17.5 },
      { tag: "circle", cx: 11.3, cy: 23, r: 1.35, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 16.5, y1: 23, x2: 21, y2: 23 },
    ],
  },
  {
    number: 95,
    id: "3d",
    name: "Hanzo 3D",
    suite: "Science & Engineering",
    concept: "Shaded isometric cube",
    elements: [
      { tag: "path", d: "M5.5 10.5L16 16.5V27.5L5.5 21.5V10.5Z", fill: "currentColor", fillOpacity: 0.14, stroke: "none" },
      { tag: "path", d: "M26.5 10.5L16 16.5V27.5L26.5 21.5V10.5Z", fill: "currentColor", fillOpacity: 0.28, stroke: "none" },
      { tag: "path", d: "M16 4.5L26.5 10.5V21.5L16 27.5L5.5 21.5V10.5L16 4.5Z" },
      { tag: "path", d: "M5.5 10.5L16 16.5L26.5 10.5" },
      { tag: "line", x1: 16, y1: 16.5, x2: 16, y2: 27.5 },
    ],
  },
  {
    number: 96,
    id: "cad",
    name: "Hanzo CAD",
    suite: "Science & Engineering",
    concept: "Drafting compass and geometric angle",
    elements: [
      { tag: "line", x1: 16, y1: 4, x2: 16, y2: 5.3 },
      { tag: "circle", cx: 16, cy: 7.5, r: 2.2 },
      { tag: "line", x1: 14.8, y1: 9.4, x2: 8, y2: 26.5 },
      { tag: "line", x1: 17.2, y1: 9.4, x2: 24, y2: 26.5 },
      { tag: "line", x1: 11.5, y1: 16, x2: 20.5, y2: 16 },
      { tag: "path", d: "M10.5 20.5C12.2 21.6 14 22.2 16 22.2C18 22.2 19.8 21.6 21.5 20.5" },
    ],
  },
  {
    number: 97,
    id: "games",
    name: "Hanzo Games",
    suite: "Science & Engineering",
    concept: "Game controller",
    elements: [
      {
        tag: "path",
        d: "M8.5 10.5H23.5C26 10.5 27.5 12.5 27.8 15.2L28.2 20.8C28.4 23 26.8 24.5 24.8 24.5C23.4 24.5 22.2 23.6 21.4 22.2L20 19.8H12L10.6 22.2C9.8 23.6 8.6 24.5 7.2 24.5C5.2 24.5 3.6 23 3.8 20.8L4.2 15.2C4.5 12.5 6 10.5 8.5 10.5Z",
      },
      { tag: "line", x1: 10, y1: 13.5, x2: 10, y2: 17.5 },
      { tag: "line", x1: 8, y1: 15.5, x2: 12, y2: 15.5 },
      { tag: "circle", cx: 21, cy: 14.2, r: 1.15, fill: "currentColor", stroke: "none" },
      { tag: "circle", cx: 23.5, cy: 16.5, r: 1.15, fill: "currentColor", stroke: "none" },
    ],
  },
  {
    number: 98,
    id: "simulate",
    name: "Hanzo Simulate",
    suite: "Science & Engineering",
    concept: "Pendulum with trajectory curve",
    elements: [
      { tag: "line", x1: 7, y1: 6.5, x2: 25, y2: 6.5 },
      { tag: "circle", cx: 16, cy: 6.5, r: 1.35, fill: "currentColor", stroke: "none" },
      { tag: "line", x1: 16, y1: 6.5, x2: 22.3, y2: 20.2 },
      { tag: "circle", cx: 23.5, cy: 22.5, r: 2.8, fill: "currentColor", fillOpacity: 0.2 },
      { tag: "path", d: "M8.5 22.8C11 25.8 13.5 27 16 27C18 27 19.8 26.2 21.4 24.8", strokeDasharray: "2.2 2.4" },
      { tag: "circle", cx: 8.2, cy: 21.5, r: 2, strokeDasharray: "1.8 1.8" },
    ],
  },
  {
    number: 99,
    id: "maps",
    name: "Hanzo Maps",
    suite: "Science & Engineering",
    concept: "Folded map with location marker",
    elements: [
      { tag: "path", d: "M4.5 13.5L11.5 11L18.5 14L27.5 11V24.5L18.5 27.5L11.5 24.5L4.5 27V13.5Z" },
      { tag: "line", x1: 11.5, y1: 11, x2: 11.5, y2: 24.5 },
      { tag: "line", x1: 18.5, y1: 14, x2: 18.5, y2: 27.5 },
      {
        tag: "path",
        d: "M16 14.2C16 14.2 20 10.8 20 8.2C20 6 18.2 4.2 16 4.2C13.8 4.2 12 6 12 8.2C12 10.8 16 14.2 16 14.2Z",
        fill: "currentColor",
        fillOpacity: 0.16,
      },
      { tag: "circle", cx: 16, cy: 8.2, r: 1.25, fill: "currentColor", stroke: "none" },
    ],
  },
]

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

/** Serialize a single declarative `AppIconElement` into a valid SVG tag string. */
function serializeElement(el: AppIconElement, color: string, baseStrokeWidth: number): string {
  const resolvePaint = (paint: "none" | "currentColor" | undefined, fallback: string) => {
    if (paint === "none") return "none"
    if (paint === "currentColor") return color
    return fallback
  }

  const attrs: string[] = []
  switch (el.tag) {
    case "path":
      attrs.push(`d="${escapeAttr(el.d)}"`)
      break
    case "circle":
      attrs.push(`cx="${el.cx}"`, `cy="${el.cy}"`, `r="${el.r}"`)
      break
    case "rect":
      attrs.push(`x="${el.x}"`, `y="${el.y}"`, `width="${el.width}"`, `height="${el.height}"`)
      if (el.rx !== undefined) attrs.push(`rx="${el.rx}"`)
      if (el.ry !== undefined) attrs.push(`ry="${el.ry}"`)
      if (el.transform) attrs.push(`transform="${escapeAttr(el.transform)}"`)
      break
    case "line":
      attrs.push(`x1="${el.x1}"`, `y1="${el.y1}"`, `x2="${el.x2}"`, `y2="${el.y2}"`)
      break
    case "polyline":
    case "polygon":
      attrs.push(`points="${escapeAttr(el.points)}"`)
      break
    case "ellipse":
      attrs.push(`cx="${el.cx}"`, `cy="${el.cy}"`, `rx="${el.rx}"`, `ry="${el.ry}"`)
      if (el.transform) attrs.push(`transform="${escapeAttr(el.transform)}"`)
      break
  }

  const fill = el.tag === "line" ? undefined : resolvePaint(el.fill, "none")
  if (fill && fill !== "none") attrs.push(`fill="${escapeAttr(fill)}"`)
  if ("fillOpacity" in el && el.fillOpacity !== undefined) attrs.push(`fill-opacity="${el.fillOpacity}"`)

  const stroke = resolvePaint(el.stroke, color)
  if (stroke === "none") {
    attrs.push(`stroke="none"`)
  } else {
    if (stroke !== color) attrs.push(`stroke="${escapeAttr(stroke)}"`)
    const sw = el.strokeWidth ?? baseStrokeWidth
    if (sw !== baseStrokeWidth) attrs.push(`stroke-width="${sw}"`)
  }

  if ("strokeDasharray" in el && el.strokeDasharray) {
    attrs.push(`stroke-dasharray="${escapeAttr(el.strokeDasharray)}"`)
  }
  if ("strokeLinecap" in el && el.strokeLinecap) {
    attrs.push(`stroke-linecap="${el.strokeLinecap}"`)
  }
  if ("strokeLinejoin" in el && el.strokeLinejoin) {
    attrs.push(`stroke-linejoin="${el.strokeLinejoin}"`)
  }
  if (el.opacity !== undefined) {
    attrs.push(`opacity="${el.opacity}"`)
  }

  return `<${el.tag} ${attrs.join(" ")} />`
}

/**
 * Neutral monochrome tile palette for framed standalone SVGs (dark & light).
 * Strictly achromatic neutrals per HIP-0504; suite accents only appear when
 * `variant: "suite"` or `accent` is explicitly requested.
 */
export const APP_ICON_TILE_THEMES = {
  dark: {
    bg: "#111113",
    border: "rgba(255,255,255,0.14)",
    fg: "#F4F4F5",
  },
  light: {
    bg: "#FAFAFA",
    border: "rgba(9,9,11,0.12)",
    fg: "#09090B",
  },
} as const

function renderAppIconSvgFromRaw(raw: RawAppIconSpec, options: AppIconSvgOptions = {}): string {
  const framed = options.framed ?? false
  const size = options.size ?? 32
  const theme: AppIconTheme = options.theme ?? "dark"
  const variant: AppIconVariant = options.variant ?? "monochrome"
  const baseStroke = options.strokeWidth ?? raw.strokeWidth ?? APP_ICON_STROKE_WIDTH
  const label = options.label ?? `${raw.name} icon`
  const cornerMark = options.cornerMark ?? false

  const resolvedAccent =
    options.accent ?? (variant === "suite" ? SUITE_ACCENTS[raw.suite] : undefined)

  if (!framed) {
    const color = resolvedAccent ?? "currentColor"
    const body = raw.elements.map((el) => serializeElement(el, color, baseStroke)).join("")
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${APP_ICON_VIEWBOX}" ` +
      `fill="none" stroke="${escapeAttr(color)}" stroke-width="${baseStroke}" ` +
      `stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${escapeAttr(label)}">` +
      body +
      `</svg>`
    )
  }

  const palette = APP_ICON_TILE_THEMES[theme]
  const glyphColor = resolvedAccent ?? palette.fg
  const tileStroke = resolvedAccent ? resolvedAccent : palette.border
  const tileStrokeOpacity = resolvedAccent ? ` stroke-opacity="0.32"` : ""
  // Compensate stroke weight inside 0.75 scale transform so optical weight stays crisp at 16-1024px.
  const framedStroke = Number((baseStroke * 1.1).toFixed(2))
  const glyphBody = raw.elements.map((el) => serializeElement(el, glyphColor, framedStroke)).join("")

  const cornerMarkSvg = cornerMark
    ? `<g transform="translate(24.2 3.8) scale(0.056)" fill="${escapeAttr(glyphColor)}" stroke="none" opacity="0.32">` +
      HANZO_CORNER_MARK_PATHS.map((d) => `<path d="${d}" />`).join("") +
      `</g>`
    : ""

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${APP_ICON_VIEWBOX}" ` +
    `fill="none" role="img" aria-label="${escapeAttr(label)}">` +
    `<rect x="1" y="1" width="30" height="30" rx="7.5" fill="${palette.bg}" stroke="${escapeAttr(tileStroke)}"${tileStrokeOpacity} stroke-width="1" />` +
    cornerMarkSvg +
    `<g transform="translate(4 4) scale(0.75)" stroke="${escapeAttr(glyphColor)}" stroke-width="${framedStroke}" stroke-linecap="round" stroke-linejoin="round">` +
    glyphBody +
    `</g>` +
    `</svg>`
  )
}

/**
 * Canonical registry of all 99 unique first-party Hanzo application icons.
 * Keyed by canonical app slug (`AppIconId`), e.g. `APP_ICON_DEFS.chat`.
 */
export const APP_ICON_DEFS: Readonly<Record<AppIconId, AppIconDef>> = Object.freeze(
  Object.fromEntries(
    RAW_SPECS.map((raw) => {
      const strokeWidth = raw.strokeWidth ?? APP_ICON_STROKE_WIDTH
      const paths = Object.freeze(
        raw.elements.filter((el): el is Extract<AppIconElement, { tag: "path" }> => el.tag === "path").map((el) => el.d),
      )
      const def: AppIconDef = Object.freeze({
        number: raw.number,
        id: raw.id,
        name: raw.name,
        suite: raw.suite,
        concept: raw.concept,
        viewBox: APP_ICON_VIEWBOX,
        strokeWidth,
        elements: raw.elements,
        paths,
        svg: renderAppIconSvgFromRaw(raw),
      })
      return [raw.id, def]
    }),
  ) as Record<AppIconId, AppIconDef>,
)

/** Ordered list of all 99 `AppIconDef` records (1..99). */
export const APP_ICON_LIST: readonly AppIconDef[] = Object.freeze(APP_ICON_IDS.map((id) => APP_ICON_DEFS[id]))

/** Type guard: true when `id` is one of the 99 canonical first-party app slugs. */
export function hasAppIcon(id: string): id is AppIconId {
  return Object.prototype.hasOwnProperty.call(APP_ICON_DEFS, id)
}

/** Retrieve the canonical `AppIconDef` for `id`, or `undefined` when unknown. */
export function getAppIconDef(id: string): AppIconDef | undefined {
  return hasAppIcon(id) ? APP_ICON_DEFS[id] : undefined
}

/**
 * Render a standalone SVG string for any of the 99 canonical first-party apps.
 *
 * Suitable for favicons, PWA manifests, Electron/macOS/Windows icon pipelines,
 * OG images, server-side HTML, and static asset generation.
 */
export function getAppIconSvg(id: AppIconId, options: AppIconSvgOptions = {}): string {
  if (!hasAppIcon(id)) {
    throw new Error(`@hanzo/products: unknown app icon id "${String(id)}"`)
  }
  const def = APP_ICON_DEFS[id]
  return renderAppIconSvgFromRaw(
    {
      number: def.number,
      id: def.id,
      name: def.name,
      suite: def.suite,
      concept: def.concept,
      strokeWidth: def.strokeWidth,
      elements: def.elements,
    },
    options,
  )
}

/**
 * Canonical normalized geometry signature for an icon's vector elements.
 * Used by drift/uniqueness tests to prove 99/99 distinct silhouettes with zero duplicates.
 */
export function normalizeAppIconGeometry(id: AppIconId): string {
  const def = APP_ICON_DEFS[id]
  return def.elements
    .map((el) => {
      switch (el.tag) {
        case "path":
          return `P:${el.d.replace(/\s+/g, " ").trim()}`
        case "circle":
          return `C:${el.cx},${el.cy},${el.r}`
        case "rect":
          return `R:${el.x},${el.y},${el.width},${el.height},${el.rx ?? 0}`
        case "line":
          return `L:${el.x1},${el.y1},${el.x2},${el.y2}`
        case "polyline":
          return `PL:${el.points.replace(/\s+/g, " ").trim()}`
        case "polygon":
          return `PG:${el.points.replace(/\s+/g, " ").trim()}`
        case "ellipse":
          return `E:${el.cx},${el.cy},${el.rx},${el.ry},${el.transform ?? ""}`
      }
    })
    .join("|")
}
