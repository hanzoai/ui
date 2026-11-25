import { defineConfig } from "tsup"

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/palettes.ts",
    "src/css.ts",
    "src/workbench.ts",
  ],
  format: ["esm", "cjs"],
  outExtension({ format }) {
    return { js: format === "cjs" ? ".cjs" : ".mjs" }
  },
  dts: false,
  clean: true,
  sourcemap: true,
})
