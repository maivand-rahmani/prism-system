/** Messages between Studio and its same-origin preview frame. */
import type { ResolvedTokens } from "@prism-system/contract/tokens";
import type { ThemeMode } from "../showcase-ui/system-theme";

export type PreviewLocale = "en" | "ru" | "fa";
export type ScreenState = "ready" | "loading" | "empty" | "error";

export type PreviewState = {
  systemId: string;
  /** `null` renders the package exactly as it ships. */
  tokens: ResolvedTokens | null;
  theme: ThemeMode;
  locale: PreviewLocale;
  textScale: number;
  /** `screen:<id>` or `component:<catalog id>` or `components`. */
  view: string;
  screenState: ScreenState;
  /** Token paths whose uses are outlined. */
  highlight: string[];
};

/** What the loaded package CSS does with one token. */
export type TokenUse = {
  components: string[];
  selectors: string[];
  /** Themes in which the package CSS replaces the token with a value of its own. */
  pinned: ThemeMode[];
};
export type TokenUsage = Record<string, TokenUse>;

export type ToPreview = { source: "prism-studio"; type: "state"; state: PreviewState };
export type FromPreview =
  | { source: "prism-preview"; type: "ready" }
  | { source: "prism-preview"; type: "usage"; systemId: string; usage: TokenUsage }
  | { source: "prism-preview"; type: "fonts"; missing: string[] };

/** Listen to one side of the channel; only pages of this origin can speak on it. */
export function listen<T extends ToPreview | FromPreview>(
  isSender: (sender: MessageEventSource | null) => boolean,
  source: T["source"],
  handle: (message: T) => void,
): () => void {
  const receive = (event: MessageEvent) => {
    if (event.origin !== window.location.origin || !isSender(event.source)) return;
    const data = event.data as { source?: unknown } | null;
    if (data?.source === source) handle(event.data as T);
  };
  window.addEventListener("message", receive);
  return () => window.removeEventListener("message", receive);
}
