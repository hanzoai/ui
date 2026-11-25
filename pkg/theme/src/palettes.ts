import {
  BUILT_IN_THEME_IDS,
  LEGACY_THEME_ID_ALIASES,
  MOBILE_DEFAULT_THEME_ID,
  MOBILE_THEME_IDS,
  RESERVED_THEME_IDS,
  THEME_COLOR_ROLES,
  UNPUBLISHABLE_THEME_IDS,
  ZEN_DARK_DESKTOP_TOKENS,
  ZEN_LIGHT_DESKTOP_TOKENS,
  resolveLegacyThemeId,
  type BuiltInThemeId,
  type MobileThemeId,
  type ThemeAppearance,
  type ThemeColorRole,
  type ThemeColors,
  type ThemeDefinition,
  type ThemeVariants,
} from "@hanzo/tokens/desktop"

import {
  CLAY_THEME,
  HANZO_CHAT_THEME,
  HANZO_DEV_DARK_THEME_COLORS,
  HANZO_DEV_LIGHT_THEME_COLORS,
  ZEN_THEME,
} from "./palettes-core"
import { EMBER_THEME, GROVE_THEME, IRIS_THEME, OCEAN_THEME } from "./palettes-pigments"

export {
  BUILT_IN_THEME_IDS,
  LEGACY_THEME_ID_ALIASES,
  MOBILE_DEFAULT_THEME_ID,
  MOBILE_THEME_IDS,
  RESERVED_THEME_IDS,
  THEME_COLOR_ROLES,
  UNPUBLISHABLE_THEME_IDS,
  ZEN_DARK_DESKTOP_TOKENS,
  ZEN_LIGHT_DESKTOP_TOKENS,
  resolveLegacyThemeId,
  HANZO_DEV_LIGHT_THEME_COLORS,
  HANZO_DEV_DARK_THEME_COLORS,
  ZEN_THEME,
  CLAY_THEME,
  HANZO_CHAT_THEME,
  GROVE_THEME,
  OCEAN_THEME,
  EMBER_THEME,
  IRIS_THEME,
}

export type {
  BuiltInThemeId,
  MobileThemeId,
  ThemeAppearance,
  ThemeColorRole,
  ThemeColors,
  ThemeDefinition,
  ThemeVariants,
}

export const BUILT_IN_THEMES: ReadonlyArray<ThemeDefinition> = [
  ZEN_THEME,
  CLAY_THEME,
  HANZO_CHAT_THEME,
  GROVE_THEME,
  OCEAN_THEME,
  EMBER_THEME,
  IRIS_THEME,
]

const THEME_BY_ID: ReadonlyMap<string, ThemeDefinition> = new Map(
  BUILT_IN_THEMES.map((t) => [t.id, t]),
)

/** Resolve a built-in `ThemeDefinition` by id (including retired legacy aliases). */
export function getBuiltInTheme(themeId: string): ThemeDefinition | null {
  const canonical = resolveLegacyThemeId(themeId.trim().toLowerCase())
  return THEME_BY_ID.get(canonical) ?? null
}

/**
 * Return the `ThemeColors` for a `ThemeDefinition` (or built-in theme id) and `appearance`.
 * Compatible with Hanzo Dev's `getThemeColorsForAppearance(theme, appearance)` signature.
 */
export function getThemeColorsForAppearance(
  theme: ThemeDefinition | string,
  appearance: ThemeAppearance,
): ThemeColors | null {
  const def = typeof theme === "string" ? getBuiltInTheme(theme) : theme
  if (!def) {
    if (theme === "dark") return ZEN_THEME.variants?.dark ?? HANZO_DEV_DARK_THEME_COLORS
    if (theme === "light") return ZEN_THEME.colors
    return null
  }
  if (def.appearance === appearance) return def.colors
  return def.variants?.[appearance] ?? null
}

/**
 * Always resolves a complete `ThemeColors` object for any theme identifier or object,
 * defaulting to canonical `ZEN_THEME` (`dark` or `light`) when unknown.
 */
export function resolveDesktopThemeColors(
  themeOrId: ThemeDefinition | ThemeColors | string = "zen",
  appearance: ThemeAppearance = "dark",
): ThemeColors {
  if (typeof themeOrId === "object" && themeOrId !== null) {
    if ("colors" in themeOrId && "id" in themeOrId) {
      const def = themeOrId as ThemeDefinition
      return getThemeColorsForAppearance(def, appearance) ?? def.colors
    }
    return themeOrId as ThemeColors
  }
  const normalized = themeOrId.trim().toLowerCase()
  if (normalized === "hanzo-dev") {
    return appearance === "dark" ? HANZO_DEV_DARK_THEME_COLORS : HANZO_DEV_LIGHT_THEME_COLORS
  }
  const resolved = getThemeColorsForAppearance(normalized, appearance)
  if (resolved) return resolved
  return (
    getThemeColorsForAppearance(ZEN_THEME, appearance) ??
    (appearance === "dark" ? HANZO_DEV_DARK_THEME_COLORS : HANZO_DEV_LIGHT_THEME_COLORS)
  )
}
