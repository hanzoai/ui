#!/usr/bin/env node
/**
 * Generate canonical SVG icon assets + manifest JSON for all 99 Hanzo
 * first-party applications (HIP-0504).
 *
 * Outputs (under `--out <dir>`):
 *   svg/<id>.svg                 — bare monochrome 32×32 `currentColor` SVG
 *   tiles/dark/<id>.svg          — framed dark rounded-square app tile SVG
 *   tiles/light/<id>.svg         — framed light rounded-square app tile SVG
 *   sized/<size>/<id>.svg        — sized framed app tiles for each `--sizes` entry
 *   manifest.json                — machine-readable catalog & SHA-256 checksums
 *
 * Usage:
 *   node scripts/generate-app-icons.mjs --out ./dist-icons
 *   node scripts/generate-app-icons.mjs --out ./dist-icons --sizes 16,24,32,64,128,256,512,1024
 *   node scripts/generate-app-icons.mjs --out ./dist-icons --variant suite --corner-mark
 */

import { createHash } from "node:crypto"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(SCRIPT_DIR, "..")
const DIST_ENTRY = resolve(PKG_ROOT, "dist/index.mjs")

const DEFAULT_SIZES = [16, 24, 32, 64, 128, 256, 512, 1024]

function parseArgs(argv) {
  const args = {
    out: resolve(PKG_ROOT, "generated/app-icons"),
    sizes: DEFAULT_SIZES,
    variant: "monochrome",
    theme: "dark",
    cornerMark: false,
    help: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--help" || a === "-h") {
      args.help = true
    } else if (a === "--out" || a === "-o") {
      args.out = resolve(process.cwd(), argv[++i] ?? "")
    } else if (a.startsWith("--out=")) {
      args.out = resolve(process.cwd(), a.slice("--out=".length))
    } else if (a === "--sizes") {
      const raw = argv[++i] ?? ""
      args.sizes = raw
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
    } else if (a.startsWith("--sizes=")) {
      const raw = a.slice("--sizes=".length)
      args.sizes = raw
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0)
    } else if (a === "--variant") {
      args.variant = argv[++i] ?? "monochrome"
    } else if (a.startsWith("--variant=")) {
      args.variant = a.slice("--variant=".length)
    } else if (a === "--theme") {
      args.theme = argv[++i] ?? "dark"
    } else if (a.startsWith("--theme=")) {
      args.theme = a.slice("--theme=".length)
    } else if (a === "--corner-mark") {
      args.cornerMark = true
    }
  }
  return args
}

function sha256(str) {
  return createHash("sha256").update(str).digest("hex").slice(0, 16)
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log(
      [
        "Usage: node scripts/generate-app-icons.mjs [options]",
        "",
        "Options:",
        "  --out <dir>              Output directory (default: pkg/products/generated/app-icons)",
        "  --sizes <csv>            Comma-separated sizes in px (default: 16,24,32,64,128,256,512,1024)",
        "  --variant <mode>         monochrome | suite (default: monochrome)",
        "  --theme <theme>          dark | light for sized tiles (default: dark)",
        "  --corner-mark            Include subtle Hanzo micro-mark on framed tiles",
      ].join("\n"),
    )
    return 0
  }

  if (!existsSync(DIST_ENTRY)) {
    console.error(`[app-icons] ${DIST_ENTRY} not found. Run \`pnpm build\` in pkg/products first.`)
    return 1
  }

  if (args.variant !== "monochrome" && args.variant !== "suite") {
    console.error(`[app-icons] invalid --variant "${args.variant}" (expected "monochrome" or "suite")`)
    return 1
  }

  const mod = await import(pathToFileURL(DIST_ENTRY).href)
  const { APP_ICON_LIST, getAppIconSvg, normalizeAppIconGeometry } = mod

  const svgDir = resolve(args.out, "svg")
  const darkDir = resolve(args.out, "tiles/dark")
  const lightDir = resolve(args.out, "tiles/light")
  mkdirSync(svgDir, { recursive: true })
  mkdirSync(darkDir, { recursive: true })
  mkdirSync(lightDir, { recursive: true })
  for (const size of args.sizes) {
    mkdirSync(resolve(args.out, "sized", String(size)), { recursive: true })
  }

  const entries = []
  for (const def of APP_ICON_LIST) {
    const bareSvg = getAppIconSvg(def.id, {
      framed: false,
      size: 32,
      variant: args.variant,
    })
    const darkTileSvg = getAppIconSvg(def.id, {
      framed: true,
      size: 32,
      theme: "dark",
      variant: args.variant,
      cornerMark: args.cornerMark,
    })
    const lightTileSvg = getAppIconSvg(def.id, {
      framed: true,
      size: 32,
      theme: "light",
      variant: args.variant,
      cornerMark: args.cornerMark,
    })

    writeFileSync(resolve(svgDir, `${def.id}.svg`), `${bareSvg}\n`, "utf8")
    writeFileSync(resolve(darkDir, `${def.id}.svg`), `${darkTileSvg}\n`, "utf8")
    writeFileSync(resolve(lightDir, `${def.id}.svg`), `${lightTileSvg}\n`, "utf8")

    const sized = {}
    for (const size of args.sizes) {
      const sizedSvg = getAppIconSvg(def.id, {
        framed: true,
        size,
        theme: args.theme,
        variant: args.variant,
        cornerMark: args.cornerMark,
      })
      const rel = `sized/${size}/${def.id}.svg`
      writeFileSync(resolve(args.out, rel), `${sizedSvg}\n`, "utf8")
      sized[String(size)] = rel
    }

    entries.push({
      number: def.number,
      id: def.id,
      name: def.name,
      suite: def.suite,
      concept: def.concept,
      viewBox: def.viewBox,
      geometryHash: sha256(normalizeAppIconGeometry(def.id)),
      files: {
        svg: `svg/${def.id}.svg`,
        tileDark: `tiles/dark/${def.id}.svg`,
        tileLight: `tiles/light/${def.id}.svg`,
        sized,
      },
    })
  }

  const manifest = {
    schemaVersion: "1.0.0",
    standard: "HIP-0504",
    count: entries.length,
    variant: args.variant,
    theme: args.theme,
    cornerMark: args.cornerMark,
    sizes: args.sizes,
    icons: entries,
  }

  writeFileSync(resolve(args.out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8")
  console.log(
    `[app-icons] generated ${entries.length} canonical SVG icons + ${args.sizes.length} sized sets (${args.sizes.join(",")}px) → ${args.out}`,
  )
  return 0
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(`[app-icons] ${err.message}`)
    process.exit(1)
  })
