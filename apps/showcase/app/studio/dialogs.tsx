"use client";

import {
  Alert,
  AlertDialog,
  Button,
  Checkbox,
  Dialog,
  FormField,
  Input,
  Select,
  Tabs,
  Textarea,
} from "@prism-system/ui-system-a";
import * as React from "react";
import { buildArtifacts, exportCommands, type Artifact } from "./model/artifacts";
import { importDocument, type TokenDocument } from "./model/document";
import type { Subject } from "./model/drafts";
import { idFromName, idProblem } from "./model/naming";
import type { StudioSources } from "./model/sources";

type OpenProps = { open: boolean; onOpenChange: (open: boolean) => void };

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  React.useEffect(() => setState("idle"), [text]);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setState("copied"),
          () => setState("failed"),
        )
      }
    >
      <span role="status">
        {state === "copied" ? "Copied" : state === "failed" ? "Select and copy by hand" : label}
      </span>
    </Button>
  );
}

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function ExportDialog({
  open,
  onOpenChange,
  subject,
  document,
  valid,
  errors,
  warnings,
  onReview,
}: OpenProps & {
  subject: Subject;
  document: TokenDocument;
  valid: boolean;
  errors: number;
  warnings: number;
  onReview: () => void;
}) {
  // A new system usually starts on both platforms; an existing one keeps what it has.
  const [addNative, setAddNative] = React.useState(subject.isNew);
  React.useEffect(() => setAddNative(subject.isNew), [subject.id, subject.isNew]);
  const artifacts = React.useMemo<Artifact[]>(
    () => (open && valid ? buildArtifacts(document, subject, { addNative }) : []),
    [addNative, document, open, subject, valid],
  );
  const [source] = artifacts;
  const commands = exportCommands(subject, { addNative }).join("\n");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="studio-dialog studio-dialog--wide">
        <Dialog.Header>
          <Dialog.Title>Export {subject.name}</Dialog.Title>
          <Dialog.Description>
            Studio changes no project file. Save the token source, then run the commands.
          </Dialog.Description>
        </Dialog.Header>
        <div className="studio-dialog-body">
          {errors > 0 && (
            <Alert variant="danger">
              <Alert.Title>
                {valid ? "Generation will stop" : "This draft cannot be exported yet"}
              </Alert.Title>
              <Alert.Description>
                {errors === 1 ? "One value needs" : `${errors} values need`} a fix first.
              </Alert.Description>
            </Alert>
          )}
          {errors === 0 && warnings > 0 && (
            <Alert variant="warning">
              <Alert.Title>
                {warnings === 1 ? "One new warning" : `${warnings} new warnings`}
              </Alert.Title>
              <Alert.Description>
                The files are valid, and the warnings go with them.
              </Alert.Description>
            </Alert>
          )}
          {source && (
            <>
              <div className="studio-details-actions">
                <Button
                  type="button"
                  onClick={() => download(`${subject.id}.tokens.source.json`, source.content)}
                >
                  Save tokens.source.json
                </Button>
                {(errors > 0 || warnings > 0) && (
                  <Button type="button" variant="outline" onClick={onReview}>
                    Review problems
                  </Button>
                )}
              </div>
              {!subject.native && (
                <Checkbox
                  checked={addNative}
                  onCheckedChange={(checked) => setAddNative(checked === true)}
                >
                  Also make the React Native package
                </Checkbox>
              )}
              <div className="studio-code">
                <div className="studio-code-head">
                  <span>In the Prism repository</span>
                  <CopyButton text={commands} label="Copy commands" />
                </div>
                <pre tabIndex={0} aria-label="Commands">
                  {commands}
                </pre>
              </div>
              <Tabs defaultValue="source">
                <Tabs.List aria-label="Generated files">
                  {artifacts.map((artifact) => (
                    <Tabs.Trigger key={artifact.id} value={artifact.id}>
                      {artifact.label}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
                {artifacts.map((artifact) => (
                  <Tabs.Content key={artifact.id} value={artifact.id}>
                    <div className="studio-code">
                      <div className="studio-code-head">
                        <span dir="ltr">{artifact.path}</span>
                        <CopyButton text={artifact.content} label="Copy" />
                      </div>
                      <pre tabIndex={0} aria-label={artifact.label}>
                        {artifact.content}
                      </pre>
                    </div>
                  </Tabs.Content>
                ))}
              </Tabs>
            </>
          )}
          {!valid && (
            <Button type="button" variant="outline" onClick={onReview}>
              Review problems
            </Button>
          )}
        </div>
      </Dialog.Content>
    </Dialog>
  );
}

export function ImportDialog({
  open,
  onOpenChange,
  onImport,
}: OpenProps & { onImport: (document: TokenDocument, problems: number) => void }) {
  const [text, setText] = React.useState("");
  const [reasons, setReasons] = React.useState<string[]>([]);
  React.useEffect(() => {
    if (open) return;
    setText("");
    setReasons([]);
  }, [open]);
  const accept = (content: string) => {
    const result = importDocument(content);
    if (!result.ok) {
      setText(content);
      setReasons(result.reasons);
      return;
    }
    onImport(result.document, result.problems);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="studio-dialog">
        <Dialog.Header>
          <Dialog.Title>Import tokens</Dialog.Title>
          <Dialog.Description>
            A tokens.source.json file replaces the current draft. You can undo it.
          </Dialog.Description>
        </Dialog.Header>
        <div className="studio-dialog-body">
          <FormField id="studio-import-file">
            <FormField.Label>File</FormField.Label>
            <FormField.Control asChild>
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) void file.text().then(accept);
                }}
              />
            </FormField.Control>
          </FormField>
          <FormField id="studio-import-text" invalid={reasons.length > 0}>
            <FormField.Label>Or paste the JSON</FormField.Label>
            <FormField.Control asChild>
              <Textarea
                rows={8}
                dir="ltr"
                spellCheck={false}
                value={text}
                onChange={(event) => {
                  setText(event.currentTarget.value);
                  setReasons([]);
                }}
              />
            </FormField.Control>
          </FormField>
          {reasons.length > 0 && (
            <Alert variant="danger" role="alert">
              <Alert.Title>This file does not fit the token format</Alert.Title>
              <ul>
                {reasons.slice(0, 8).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
                {reasons.length > 8 && <li>And {reasons.length - 8} more.</li>}
              </ul>
            </Alert>
          )}
        </div>
        <Dialog.Footer>
          <Dialog.Close asChild>
            <Button type="button" variant="ghost">
              Cancel
            </Button>
          </Dialog.Close>
          <Button type="button" disabled={text.trim() === ""} onClick={() => accept(text)}>
            Import
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

const TEMPLATE = "template";

export function NewSystemDialog({
  open,
  onOpenChange,
  sources,
  takenIds,
  onCreate,
}: OpenProps & {
  sources: StudioSources;
  takenIds: string[];
  onCreate: (id: string, name: string, startedFrom: string, base: TokenDocument) => void;
}) {
  const [name, setName] = React.useState("");
  const [ownId, setOwnId] = React.useState<string | null>(null);
  const [from, setFrom] = React.useState(TEMPLATE);
  const [submitted, setSubmitted] = React.useState(false);
  React.useEffect(() => {
    if (open) return;
    setName("");
    setOwnId(null);
    setFrom(TEMPLATE);
    setSubmitted(false);
  }, [open]);
  const id = ownId ?? idFromName(name);
  const nameError = name.trim() === "" ? "Give the system a name." : null;
  const idError = idProblem(id, takenIds);
  const start =
    from === TEMPLATE
      ? { label: "Prism template", document: sources.template.source }
      : (() => {
          const system = sources.systems.find((item) => item.id === from);
          return system ? { label: system.name, document: system.source } : null;
        })();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="studio-dialog">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (nameError || idError || !start) return;
            onCreate(id, name.trim(), start.label, start.document);
            onOpenChange(false);
          }}
        >
          <Dialog.Header>
            <Dialog.Title>New design system</Dialog.Title>
            <Dialog.Description>
              It starts with the components of the Prism template, as pnpm ds:create makes them. You
              choose the platforms when you export it.
            </Dialog.Description>
          </Dialog.Header>
          <div className="studio-dialog-body">
            <FormField id="studio-new-name" required invalid={submitted && nameError !== null}>
              <FormField.Label>Name</FormField.Label>
              <FormField.Control asChild>
                <Input
                  autoComplete="off"
                  value={name}
                  onChange={(event) => setName(event.currentTarget.value)}
                />
              </FormField.Control>
              {submitted && nameError && <FormField.Error>{nameError}</FormField.Error>}
            </FormField>
            <FormField id="studio-new-id" required invalid={submitted && idError !== null}>
              <FormField.Label>Id</FormField.Label>
              <FormField.Control asChild>
                <Input
                  autoComplete="off"
                  spellCheck={false}
                  dir="ltr"
                  value={id}
                  onChange={(event) => setOwnId(event.currentTarget.value)}
                />
              </FormField.Control>
              <FormField.Description>
                Becomes the package name @prism-system/ui-{id || "…"}
              </FormField.Description>
              {submitted && idError && <FormField.Error>{idError}</FormField.Error>}
            </FormField>
            <FormField id="studio-new-from">
              <FormField.Label>Starting tokens</FormField.Label>
              <Select value={from} onValueChange={setFrom}>
                <FormField.Control asChild>
                  <Select.Trigger>
                    <Select.Value>{start?.label}</Select.Value>
                  </Select.Trigger>
                </FormField.Control>
                <Select.Content>
                  <Select.Item value={TEMPLATE}>Prism template</Select.Item>
                  {sources.systems.map((system) => (
                    <Select.Item key={system.id} value={system.id}>
                      {system.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </FormField>
          </div>
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </Dialog.Close>
            <Button type="submit">Create draft</Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  action,
  onConfirm,
}: OpenProps & { title: string; text: string; action: string; onConfirm: () => void }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{text}</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          <AlertDialog.Action onClick={onConfirm}>{action}</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog>
  );
}
