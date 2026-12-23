/**
 * Compile-time check: the native component map covers exactly the base set that
 * `@prism-system/contract` agreed on. Nothing here ships.
 */
import type { NativeCoreComponentName } from "@prism-system/contract";

import type { NativeComponentName } from "./components.js";

type Same<Left, Right> = [Left] extends [Right] ? ([Right] extends [Left] ? true : false) : false;

export const mapMatchesBaseSet: Same<NativeComponentName, NativeCoreComponentName> = true;
