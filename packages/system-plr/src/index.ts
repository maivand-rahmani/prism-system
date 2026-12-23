// A list of exports only; `tsup.config.ts` explains the client boundary.
// `./tokens` stays server-safe.
import "./styles/index.css";
export * from "./components/index.js";
export {
  DirectionProvider,
  useDirection,
  type DirectionProviderProps,
  type TextDirection,
} from "./direction/index.js";
export { systemPlrTokens, type SystemPlrTokens } from "./tokens/index.js";
export { DesignSystem } from "./design-system.js";
export type { DesignSystem as DesignSystemType } from "./design-system.js";
