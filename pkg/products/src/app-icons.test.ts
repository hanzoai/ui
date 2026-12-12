import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"

vi.mock("@hanzogui/lucide-icons-2", () => ({
  Box: () => null,
  Network: () => null,
}))

import {
  APP_ICON_DEFS,
  APP_ICON_IDS,
  APP_ICON_LIST,
  APP_ICON_SIZES,
  APP_ICON_VIEWBOX,
  APP_SUITES,
  AppIcon,
  SUITE_ACCENTS,
  getAppIconDef,
  getAppIconSvg,
  hasAppIcon,
  normalizeAppIconGeometry,
  type AppIconId,
} from "./app-icons"

/** Canonical 99 first-party app slugs from hanzoai/hips/app-catalog.json (schema 1.1.0). */
const CANONICAL_99_IDS = [
  "chat",
  "bot",
  "agents",
  "models",
  "memory",
  "search",
  "knowledge",
  "voice",
  "translate",
  "docs",
  "sheets",
  "slides",
  "pdf",
  "notes",
  "whiteboard",
  "forms",
  "publish",
  "reader",
  "mail",
  "calendar",
  "contacts",
  "tasks",
  "drive",
  "browser",
  "passwords",
  "journal",
  "budget",
  "studio",
  "design",
  "image",
  "photo",
  "vector",
  "draw",
  "brand",
  "fonts",
  "assets",
  "film",
  "effects",
  "clips",
  "sound",
  "dj",
  "animate",
  "podcast",
  "stream",
  "transcribe",
  "dev",
  "editor",
  "terminal",
  "git",
  "api",
  "database",
  "notebook",
  "deploy",
  "cloud",
  "flow",
  "auto",
  "jobs",
  "integrations",
  "mods",
  "builder",
  "monitor",
  "approvals",
  "scheduler",
  "crm",
  "commerce",
  "pos",
  "marketing",
  "campaigns",
  "social",
  "support",
  "booking",
  "sales",
  "team",
  "projects",
  "hr",
  "recruit",
  "legal",
  "sign",
  "company",
  "captable",
  "fundraise",
  "accounting",
  "finance",
  "billing",
  "payments",
  "treasury",
  "insights",
  "erp",
  "supply",
  "data",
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

const HEX_COLOR_RE = /#[0-9a-fA-F]{3,8}\b/
const SVG_PATH_D_VALID_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex")
}

/** Lightweight structural XML/SVG well-formedness check (zero external parser deps). */
function assertValidSvgMarkup(svg: string, context: string): void {
  expect(svg.startsWith("<svg "), `${context}: must start with <svg`).toBe(true)
  expect(svg.endsWith("</svg>"), `${context}: must end with </svg>`).toBe(true)
  expect(svg, `${context}: must declare xmlns`).toContain('xmlns="http://www.w3.org/2000/svg"')
  expect(svg, `${context}: must declare valid viewBox`).toContain(`viewBox="${APP_ICON_VIEWBOX}"`)
  expect(svg, `${context}: must be accessible`).toContain('role="img"')
  expect(svg, `${context}: must have aria-label`).toMatch(/aria-label="[^"]+"/)
  expect(svg, `${context}: must not contain NaN/undefined/null`).not.toMatch(/\b(NaN|undefined|null)\b/)

  // Verify every tag is either self-closing or properly balanced.
  const stack: string[] = []
  const tagRe = /<\/?([a-zA-Z][\w:-]*)(?:\s[^<>]*?)?(\/?)>/g
  let match: RegExpExecArray | null
  let tagCount = 0
  while ((match = tagRe.exec(svg)) !== null) {
    tagCount++
    const [full, tagName, selfClosing] = match
    if (full.startsWith("</")) {
      const opened = stack.pop()
      expect(opened, `${context}: mismatched closing </${tagName}>`).toBe(tagName)
    } else if (!selfClosing) {
      stack.push(tagName)
    }
  }
  expect(tagCount, `${context}: must contain SVG elements`).toBeGreaterThan(1)
  expect(stack, `${context}: unclosed SVG tags`).toEqual([])
}

describe("99 First-Party Application Icons — catalog completeness", () => {
  it("contains exactly all 99 canonical app IDs (0 missing, 0 extra)", () => {
    const actualIds = Object.keys(APP_ICON_DEFS)
    expect(actualIds).toHaveLength(99)
    expect(APP_ICON_IDS).toHaveLength(99)
    expect(APP_ICON_LIST).toHaveLength(99)

    const actualSet = new Set(actualIds)
    const expectedSet = new Set<string>(CANONICAL_99_IDS)
    const missing = CANONICAL_99_IDS.filter((id) => !actualSet.has(id))
    const extra = actualIds.filter((id) => !expectedSet.has(id))

    expect(missing).toEqual([])
    expect(extra).toEqual([])
    expect(actualIds).toEqual([...CANONICAL_99_IDS])
  })

  it("covers all 11 suites with 9 apps per suite and sequential numbers 1..99", () => {
    expect(APP_SUITES).toHaveLength(11)
    const counts = new Map<string, number>()
    APP_ICON_LIST.forEach((def, idx) => {
      expect(def.number).toBe(idx + 1)
      expect(def.concept.length).toBeGreaterThan(3)
      expect(def.name.startsWith("Hanzo ")).toBe(true)
      counts.set(def.suite, (counts.get(def.suite) ?? 0) + 1)
    })
    for (const suite of APP_SUITES) {
      expect(counts.get(suite), `suite ${suite} count`).toBe(9)
      expect(SUITE_ACCENTS[suite]).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it("matches hanzoai/hips/app-catalog.json 1-to-1 when available locally", () => {
    const catalogPath = process.env.HANZO_APP_CATALOG ?? "/Users/z/work/hanzo/hips/app-catalog.json"
    if (!existsSync(catalogPath)) return

    const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as {
      apps: Array<{ number: number; id: string; name: string; suite: string }>
    }
    expect(catalog.apps).toHaveLength(99)
    for (const app of catalog.apps) {
      expect(hasAppIcon(app.id), `missing catalog app ${app.id}`).toBe(true)
      const def = getAppIconDef(app.id)!
      expect(def.number).toBe(app.number)
      expect(def.name).toBe(app.name)
      expect(def.suite).toBe(app.suite)
    }
  })
})

describe("99 First-Party Application Icons — geometry uniqueness & SVG validity", () => {
  it("has 99/99 unique normalized SVG geometries (zero duplicates)", () => {
    const byHash = new Map<string, AppIconId[]>()
    for (const id of APP_ICON_IDS) {
      const normalized = normalizeAppIconGeometry(id)
      expect(normalized.length, `${id}: empty geometry`).toBeGreaterThan(0)
      const hash = sha256(normalized)
      const list = byHash.get(hash) ?? []
      list.push(id)
      byHash.set(hash, list)
    }
    const duplicates = [...byHash.values()].filter((ids) => ids.length > 1)
    expect(duplicates, `duplicate geometries: ${JSON.stringify(duplicates)}`).toEqual([])
    expect(byHash.size).toBe(99)
  })

  it("has 99/99 unique bare SVG strings, all well-formed and valid", () => {
    const svgSet = new Set<string>()
    for (const def of APP_ICON_LIST) {
      expect(def.viewBox).toBe(APP_ICON_VIEWBOX)
      expect(def.elements.length, `${def.id}: must have at least 1 vector element`).toBeGreaterThan(0)

      for (const el of def.elements) {
        if (el.tag === "path") {
          expect(el.d.trim().length, `${def.id}: empty path d`).toBeGreaterThan(0)
          expect(SVG_PATH_D_VALID_RE.test(el.d), `${def.id}: invalid path syntax "${el.d}"`).toBe(true)
          expect(el.d.trim().startsWith("M") || el.d.trim().startsWith("m"), `${def.id}: path must start with M`).toBe(
            true,
          )
        }
      }

      assertValidSvgMarkup(def.svg, def.id)
      svgSet.add(def.svg)
    }
    expect(svgSet.size).toBe(99)
  })

  it("contains zero hardcoded non-semantic brand hex colors in default monochrome mode", () => {
    for (const id of APP_ICON_IDS) {
      const bare = getAppIconSvg(id)
      expect(bare, `${id}: monochrome bare SVG must use currentColor`).toContain('stroke="currentColor"')
      expect(bare, `${id}: monochrome bare SVG must not hardcode hex colors`).not.toMatch(HEX_COLOR_RE)
    }
  })

  it("gives closely related app pairs unmistakably distinct silhouettes", () => {
    const pairs: Array<[AppIconId, AppIconId]> = [
      ["chat", "bot"],
      ["sound", "voice"],
      ["flow", "auto"],
      ["finance", "accounting"],
      ["research", "science"],
      ["docs", "pdf"],
      ["knowledge", "reader"],
      ["crm", "team"],
      ["passwords", "approvals"],
    ]

    for (const [a, b] of pairs) {
      const geomA = normalizeAppIconGeometry(a)
      const geomB = normalizeAppIconGeometry(b)
      expect(geomA, `${a} vs ${b} must differ`).not.toBe(geomB)

      // Also verify primitive tag profiles differ or share zero identical path strings.
      const pathsA = new Set(APP_ICON_DEFS[a].paths)
      const pathsB = new Set(APP_ICON_DEFS[b].paths)
      const sharedPaths = [...pathsA].filter((p) => pathsB.has(p))
      expect(sharedPaths, `${a} and ${b} must not share identical paths`).toEqual([])
    }

    // Specific silhouette invariants for the 5 key pairs:
    // chat (2 speech bubble paths) vs bot (rect head + circular eyes)
    expect(APP_ICON_DEFS.chat.elements.every((e) => e.tag === "path")).toBe(true)
    expect(APP_ICON_DEFS.bot.elements.some((e) => e.tag === "rect")).toBe(true)
    expect(APP_ICON_DEFS.bot.elements.filter((e) => e.tag === "circle").length).toBeGreaterThanOrEqual(2)

    // voice (5 vertical waveform lines, zero rects) vs sound (3 fader slider rects + rails)
    expect(APP_ICON_DEFS.voice.elements.every((e) => e.tag === "line")).toBe(true)
    expect(APP_ICON_DEFS.sound.elements.filter((e) => e.tag === "rect")).toHaveLength(3)

    // flow (3 diamond polygons) vs auto (circular arrow path + lightning bolt path, zero polygons)
    expect(APP_ICON_DEFS.flow.elements.filter((e) => e.tag === "polygon")).toHaveLength(3)
    expect(APP_ICON_DEFS.auto.elements.every((e) => e.tag === "path")).toBe(true)

    // accounting (ledger book rect + debit/credit lines) vs finance (line chart + dotted projection + inflection circles)
    expect(APP_ICON_DEFS.accounting.elements.some((e) => e.tag === "rect")).toBe(true)
    expect(APP_ICON_DEFS.finance.elements.some((e) => "strokeDasharray" in e && Boolean(e.strokeDasharray))).toBe(true)

    // research (microscope path/lines, zero ellipses) vs science (3 atomic orbital ellipses + nucleus circle)
    expect(APP_ICON_DEFS.research.elements.some((e) => e.tag === "ellipse")).toBe(false)
    expect(APP_ICON_DEFS.science.elements.filter((e) => e.tag === "ellipse")).toHaveLength(3)
  })
})

describe("getAppIconSvg — rendering modes, sizing, theming & errors", () => {
  it("renders framed dark and light rounded-square tiles across all standard optical sizes", () => {
    for (const size of APP_ICON_SIZES) {
      const dark = getAppIconSvg("studio", { framed: true, size, theme: "dark" })
      const light = getAppIconSvg("studio", { framed: true, size, theme: "light" })
      assertValidSvgMarkup(dark, `studio dark ${size}`)
      assertValidSvgMarkup(light, `studio light ${size}`)
      expect(dark).toContain(`width="${size}" height="${size}"`)
      expect(dark).toContain('rx="7.5"')
      expect(dark).toContain('fill="#111113"')
      expect(light).toContain('fill="#FAFAFA"')
    }
  })

  it("supports suite variant tint, custom accent, and optional Hanzo corner mark", () => {
    const suiteSvg = getAppIconSvg("dev", { framed: true, variant: "suite", cornerMark: true })
    assertValidSvgMarkup(suiteSvg, "dev suite framed cornerMark")
    expect(suiteSvg).toContain(SUITE_ACCENTS.Development)
    expect(suiteSvg).toContain("M22.21 67V44.6369H0V67H22.21Z")

    const customAccent = getAppIconSvg("chat", { accent: "#22C3C3" })
    assertValidSvgMarkup(customAccent, "chat custom accent")
    expect(customAccent).toContain('stroke="#22C3C3"')
  })

  it("throws a descriptive error on unknown app IDs and guards with hasAppIcon/getAppIconDef", () => {
    expect(hasAppIcon("chat")).toBe(true)
    expect(hasAppIcon("3d")).toBe(true)
    expect(hasAppIcon("nonexistent")).toBe(false)
    expect(getAppIconDef("nonexistent")).toBeUndefined()
    expect(() => getAppIconSvg("nonexistent" as AppIconId)).toThrow(/unknown app icon id/)
  })
})

describe("<AppIcon /> React component & @hanzo/products/icons re-exports", () => {
  it("renders bare monochrome and framed suite React SVG elements with accessible attributes", () => {
    const bare = AppIcon({ id: "chat", size: 24 })
    expect(bare.type).toBe("svg")
    const bareProps = bare.props as Record<string, unknown>
    expect(bareProps.width).toBe(24)
    expect(bareProps.height).toBe(24)
    expect(bareProps.viewBox).toBe(APP_ICON_VIEWBOX)
    expect(bareProps.role).toBe("img")
    expect(bareProps["aria-label"]).toBe("Hanzo Chat icon")
    expect(bareProps.stroke).toBe("var(--hanzo-app-icon-fg, currentColor)")
    expect(bareProps["data-hanzo-app-icon"]).toBe("chat")

    const framed = AppIcon({ id: "finance", size: 32, framed: true, variant: "suite", cornerMark: true })
    expect(framed.type).toBe("svg")
    const framedProps = framed.props as Record<string, unknown>
    expect(framedProps.width).toBe(32)
    expect(framedProps["data-framed"]).toBe("true")
    expect(framedProps["data-variant"]).toBe("suite")
    expect(framedProps["aria-label"]).toBe("Hanzo Finance icon")

    const decorative = AppIcon({ id: "3d", decorative: true })
    const decProps = decorative.props as Record<string, unknown>
    expect(decProps["aria-hidden"]).toBe(true)
    expect(decProps.role).toBeUndefined()
  })

  it("re-exports AppIcon, APP_ICON_DEFS, and getAppIconSvg from @hanzo/products/icons without breaking Lucide exports", async () => {
    const iconsMod = await import("./icons")
    expect(typeof iconsMod.iconComponent).toBe("function")
    expect(typeof iconsMod.hasIcon).toBe("function")
    expect(typeof iconsMod.iconComponentOr).toBe("function")
    expect(typeof iconsMod.AppIcon).toBe("function")
    expect(typeof iconsMod.getAppIconSvg).toBe("function")
    expect(Object.keys(iconsMod.APP_ICON_DEFS)).toHaveLength(99)
  })
})


describe("Refined creative glyphs", () => {
  it("uses a single cursor outline for Design and an un-underlined handwritten mark for eSign", () => {
    expect(APP_ICON_DEFS.design.concept).toBe("Selection cursor")
    expect(APP_ICON_DEFS.design.elements).toHaveLength(1)
    expect(APP_ICON_DEFS.sign.concept).toBe("Handwritten cursive L without underline")
    expect(APP_ICON_DEFS.sign.elements).toHaveLength(1)
    expect(APP_ICON_DEFS.sign.elements[0].tag).toBe("path")
  })
})
