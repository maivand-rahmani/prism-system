/**
 * Drafts kept in this browser. Nothing here writes a project file: a draft
 * leaves the browser only when someone exports it.
 */
import { resolveTokenSource, tokenFingerprint } from "@prism-system/contract/tokens";
import { newSystemNames } from "./naming";
import type { ArtifactTarget } from "./artifacts";
import type { TokenDocument } from "./document";
import type { StudioSources } from "./sources";

const PREFIX = "prism-studio:v1:";

type StoredDraft = {
  document: TokenDocument;
  /** Fingerprint of the version the draft started from. */
  baseFingerprint: string;
  /** Present only for a system that does not exist yet. */
  created?: { name: string; startedFrom: string; base: TokenDocument };
};

/** What the editor works on: a registered system or a new one. */
export type Subject = ArtifactTarget & {
  /** The published source, or the source a new system started from. */
  base: TokenDocument;
  baseLabel: string;
  /** The system whose components the preview renders. */
  previewId: string;
  nativeComponents: string[] | null;
};

export const STARTER_ID = "starter";

export const fingerprint = (document: TokenDocument) =>
  tokenFingerprint(resolveTokenSource(document));

function read(id: string): StoredDraft | null {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PREFIX + id) ?? "null");
    // Anything on this origin can write here, so a copy without tokens is no draft.
    return typeof stored?.document === "object" && stored.document ? (stored as StoredDraft) : null;
  } catch {
    return null;
  }
}

function write(id: string, draft: StoredDraft | null): boolean {
  try {
    if (draft) window.localStorage.setItem(PREFIX + id, JSON.stringify(draft));
    else window.localStorage.removeItem(PREFIX + id);
    return true;
  } catch {
    // Private mode or a full quota: the session still works, only without a copy.
    return false;
  }
}

function describeNew(id: string, created: NonNullable<StoredDraft["created"]>): Subject {
  return {
    id,
    name: created.name,
    isNew: true,
    ...newSystemNames(id),
    native: null,
    nativeComponents: null,
    base: created.base,
    baseLabel: `Start (${created.startedFrom})`,
    previewId: STARTER_ID,
  };
}

export function listSubjects(sources: StudioSources): Subject[] {
  return sources.systems.map(
    ({ source, native, version, components: _components, ...system }): Subject => ({
      ...system,
      isNew: false,
      native: native && { package: native.package, tokensExport: native.tokensExport },
      nativeComponents: native?.components ?? null,
      base: source,
      baseLabel: `Published v${version}`,
      previewId: system.id,
    }),
  );
}

export function listNewSubjects(): Subject[] {
  try {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .sort()
      .flatMap((key) => {
        const id = key.slice(PREFIX.length);
        const created = read(id)?.created;
        return created ? [describeNew(id, created)] : [];
      });
  } catch {
    return [];
  }
}

export function createSubject(
  id: string,
  created: { name: string; startedFrom: string; base: TokenDocument },
): Subject {
  write(id, { document: created.base, baseFingerprint: fingerprint(created.base), created });
  return describeNew(id, created);
}

export type OpenedDraft = {
  document: TokenDocument;
  restored: boolean;
  /** The package changed after this draft was started. */
  outdated: boolean;
};

export function openDraft(subject: Subject): OpenedDraft {
  const stored = read(subject.id);
  if (!stored) return { document: subject.base, restored: false, outdated: false };
  return {
    document: stored.document,
    restored: JSON.stringify(stored.document) !== JSON.stringify(subject.base),
    outdated: !subject.isNew && stored.baseFingerprint !== fingerprint(subject.base),
  };
}

/** Keep the draft, or forget it once it equals the published version again. */
export function saveDraft(subject: Subject, document: TokenDocument): boolean {
  const stored = read(subject.id);
  const unchanged = JSON.stringify(document) === JSON.stringify(subject.base);
  if (unchanged && !subject.isNew) return write(subject.id, null);
  return write(subject.id, {
    ...stored,
    document,
    baseFingerprint: stored?.baseFingerprint ?? fingerprint(subject.base),
  });
}

export const deleteDraft = (subject: Subject) => write(subject.id, null);
