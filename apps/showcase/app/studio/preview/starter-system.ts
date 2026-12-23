/** The components `pnpm ds:create` puts into a new package, rendered for preview. */
import "../../../.generated/packages/starter/src/styles/index.css";
import * as starter from "../../../.generated/packages/starter/src/index";
import manifest from "../../../.generated/packages/starter/design-system.json";
import type { RegisteredSystem } from "../../registry";
import { STARTER_ID } from "../model/drafts";

export const starterSystem = {
  ...starter.DesignSystem,
  id: STARTER_ID,
  uiClass: "maivand-starter-ui",
  tokens: starter.starterTokens,
  manifest,
} as unknown as RegisteredSystem;
