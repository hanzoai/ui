import { defineConfig } from "tsup"

// Three entry points, one concern each:
//   index     — pure data + types + logic + client + docs nav gen + 99 app icon SVG registry (ZERO React).
//   app-icons — React `<AppIcon />` renderer + 99 app icon registry (ZERO Lucide).
//   icons     — Lucide `iconKey -> @hanzogui/lucide-icons-2` map + re-exports of `app-icons`.
// Keeping React components out of the main barrel means static consumers
// (docs/site/pricing) that import from "." never pull React into their bundle.
export default defineConfig({
  entry: ["src/index.ts", "src/icons.ts", "src/app-icons.tsx"],
  format: ["cjs", "esm"],
  dts: false, // tsc emits these — rollup-plugin-dts cannot load on TS7,
  clean: true,
  sourcemap: true,
  // Inline the checked-in snapshot JSON so the fallback ships inside the bundle.
  loader: { ".json": "json" },
})
