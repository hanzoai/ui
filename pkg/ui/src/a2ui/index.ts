/**
 * @hanzo/ui/a2ui — Native Google A2UI 1.0 interactive surface renderer for web.
 *
 * Pure barrel: keeps `'use client'` on interactive leaves (`catalog.tsx`,
 * `A2UISurface.tsx`) while `protocol.ts` remains pure TypeScript for server,
 * RSC, CLI, and Node consumers.
 */

export {
  A2UI_BUILTIN_FUNCTIONS,
  A2UI_PROTOCOL_VERSION,
  HANZO_A2UI_CATALOG_ID,
  STANDARD_A2UI_CATALOG_IDS,
  applyA2UIMessages,
  decodeV09DataContents,
  deletePointer,
  escapePointerSegment,
  extractA2UIBlocks,
  extractBindingPath,
  getPointer,
  isA2UIMessage,
  isSafeImageUrl,
  isSafePointer,
  isSafePointerSegment,
  joinPointer,
  normalizeComponent,
  parseA2UI,
  parsePointer,
  resolveA2UIAction,
  resolveBoolean,
  resolveNumber,
  resolveString,
  resolveValue,
  setPointer,
  unescapePointerSegment,
  validateChecks,
  validateSurface,
  type A2UIAction,
  type A2UIActionContextEntry,
  type A2UIActionEvent,
  type A2UIActionEventSpec,
  type A2UIBinding,
  type A2UICallBinding,
  type A2UICallSpec,
  type A2UICheck,
  type A2UIComponentInput,
  type A2UIComponentNode,
  type A2UICreateSurfacePayload,
  type A2UIDeleteSurfacePayload,
  type A2UIMessage,
  type A2UIPathBinding,
  type A2UISegment,
  type A2UISurfaceState,
  type A2UIUpdateComponentsPayload,
  type A2UIUpdateDataModelPayload,
  type A2UIV09BeginRenderingPayload,
  type A2UIV09DataEntry,
  type A2UIV09DataModelUpdatePayload,
  type A2UIV09SurfaceUpdatePayload,
  type A2UIValidationResult,
} from './protocol'

export {
  defaultA2UICatalog,
  type A2UICatalog,
  type A2UIComponentRenderProps,
  type A2UIComponentRenderer,
} from './catalog'

export {
  A2UIActionSummary,
  A2UISurface,
  A2UI_CATALOG_DESCRIPTION,
  HANZO_A2UI_SYSTEM_PROMPT,
  formatA2UIActionMessage,
  type A2UIActionSummaryProps,
  type A2UISurfaceProps,
} from './A2UISurface'

export {
  compileA2UIToJSX,
  type CompileA2UIToJSXOptions,
} from './codegen'

export {
  A2UIWorkbench,
  type A2UIWorkbenchProps,
  type A2UIWorkbenchTab,
} from './workbench'
