"use client";

import * as React from "react";
import {
  TOKEN_SPECS,
  applyChanges,
  valueAt,
  type TokenChange,
  type TokenDocument,
} from "./model/document";
import {
  createSubject,
  deleteDraft,
  listNewSubjects,
  listSubjects,
  openDraft,
  saveDraft,
  type Subject,
} from "./model/drafts";
import { analyze, type Analysis } from "./model/findings";
import { commit, redo, startHistory, undo, type History } from "./model/history";
import type { StudioSources } from "./model/sources";
import type { ResolvedTokens } from "@prism-system/contract/tokens";

export type DraftChange = { path: string; before: unknown; after: unknown };
export type Apply = (changes: TokenChange[], label: string, gesture?: string) => void;

export type Studio = {
  subjects: Subject[];
  subject: Subject;
  open: (id: string) => void;
  create: (id: string, name: string, startedFrom: string, base: TokenDocument) => void;
  remove: () => void;
  document: TokenDocument;
  analysis: Analysis;
  /** The last draft that resolved, so the preview survives an invalid value. */
  tokens: ResolvedTokens | null;
  changes: DraftChange[];
  apply: Apply;
  replace: (document: TokenDocument, label: string) => void;
  undo: () => string | null;
  redo: () => string | null;
  canUndo: boolean;
  canRedo: boolean;
  notice: "restored" | "outdated" | null;
  dismissNotice: () => void;
  /** False when the browser refuses to keep a copy of the draft. */
  kept: boolean;
};

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export function useStudio(sources: StudioSources): Studio {
  const registered = React.useMemo(() => listSubjects(sources), [sources]);
  const [created, setCreated] = React.useState<Subject[]>([]);
  const [subject, setSubject] = React.useState<Subject>(registered[0] as Subject);
  const [history, setHistory] = React.useState<History>(() =>
    startHistory((registered[0] as Subject).base),
  );
  const [notice, setNotice] = React.useState<Studio["notice"]>(null);
  const [ready, setReady] = React.useState(false);
  const [kept, setKept] = React.useState(true);

  const load = React.useCallback((next: Subject) => {
    const draft = openDraft(next);
    setSubject(next);
    setHistory(startHistory(draft.document));
    setNotice(draft.outdated ? "outdated" : draft.restored && !next.isNew ? "restored" : null);
    const url = new URL(window.location.href);
    url.searchParams.set("system", next.id);
    window.history.replaceState(null, "", url);
  }, []);

  // Drafts live in the browser, so the server renders the first system and the
  // address decides the rest once the page is interactive.
  React.useEffect(() => {
    const drafts = listNewSubjects();
    setCreated(drafts);
    const wanted = new URLSearchParams(window.location.search).get("system");
    load(
      [...registered, ...drafts].find((item) => item.id === wanted) ?? (registered[0] as Subject),
    );
    setReady(true);
  }, [load, registered]);

  const { document } = history.present;
  React.useEffect(() => {
    if (ready) setKept(saveDraft(subject, document));
  }, [document, ready, subject]);

  const analysis = React.useMemo(
    () => analyze(document, subject.base, { shipsNative: subject.native !== null }),
    [document, subject],
  );
  const lastValid = React.useRef<{ id: string; tokens: ResolvedTokens } | null>(null);
  if (analysis.resolved) lastValid.current = { id: subject.id, tokens: analysis.resolved };

  const changes = React.useMemo(
    () =>
      [...TOKEN_SPECS.keys()].flatMap((path) => {
        const [before, after] = [valueAt(subject.base, path), valueAt(document, path)];
        return same(before, after) ? [] : [{ path, before, after }];
      }),
    [document, subject],
  );

  const apply = React.useCallback<Apply>((edits, label, gesture) => {
    setHistory((current) =>
      commit(current, applyChanges(current.present.document, edits), label, {
        gesture,
        at: Date.now(),
      }),
    );
  }, []);

  return {
    subjects: [...registered, ...created],
    subject,
    open: (id) => {
      const next = [...registered, ...created].find((item) => item.id === id);
      if (next && next.id !== subject.id) load(next);
    },
    create: (id, name, startedFrom, base) => {
      const next = createSubject(id, { name, startedFrom, base });
      setCreated((current) => [...current, next]);
      load(next);
    },
    remove: () => {
      if (!subject.isNew) return;
      deleteDraft(subject);
      setCreated((current) => current.filter((item) => item.id !== subject.id));
      load(registered[0] as Subject);
    },
    document,
    analysis,
    tokens: lastValid.current?.id === subject.id ? lastValid.current.tokens : null,
    changes,
    apply,
    replace: (next, label) =>
      setHistory((current) => commit(current, next, label, { at: Date.now() })),
    undo: () => {
      if (history.past.length === 0) return null;
      setHistory(undo);
      return history.present.label;
    },
    redo: () => {
      if (history.future.length === 0) return null;
      setHistory(redo);
      return history.future[0]?.label ?? null;
    },
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    notice,
    dismissNotice: () => setNotice(null),
    kept,
  };
}
