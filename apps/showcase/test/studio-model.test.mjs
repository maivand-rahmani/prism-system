/**
 * The Studio model without a browser: documents, history, findings, scales, and
 * exports. It runs the TypeScript sources directly, which needs Node 22.18.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

import {
  SYSTEM_ID_PATTERN,
  repoRoot,
  toPackageName,
  toTokensExport,
  toUiClass,
} from "../../../scripts/register-design-system.mjs";
import { buildTokenArtifactFiles } from "../../../packages/contract/src/tokens/render.js";
import { convertTokensToNative } from "../../../packages/contract/src/tokens/native.js";
import { parseColor } from "../../../packages/contract/src/tokens/color.js";
import {
  inspectTokenSource,
  resolveTokenSource,
} from "../../../packages/contract/src/tokens/source.js";

if (!process.features.typescript) {
  test("Studio model", { skip: "needs a Node version that reads TypeScript" });
} else {
  await run();
}

async function run() {
  // The app resolves extensionless imports through its bundler; Node does not.
  registerHooks({
    resolve: (specifier, context, next) =>
      /^\.\.?\//.test(specifier) && context.parentURL?.includes("/studio/model/")
        ? next(`${specifier}.ts`, context)
        : next(specifier, context),
  });
  const model = (name) => import(`../app/studio/model/${name}.ts`);
  const documents = await model("document");
  const history = await model("history");
  const { analyze } = await model("findings");
  const scale = await model("scale");
  const color = await model("color");
  const { buildArtifacts, exportCommands } = await model("artifacts");
  const naming = await model("naming");
  const { SECTIONS, pathsOfRow, rowsOf } = await model("sections");

  const root = repoRoot();
  const read = (path) => readFileSync(`${root}/${path}`, "utf8");
  const registry = JSON.parse(read("config/design-systems.json")).designSystems;
  const sourceText = (id) => read(`packages/${id}/tokens.source.json`);
  const sourceOf = (id) => JSON.parse(sourceText(id));

  for (const { id } of registry) {
    test(`${id}: an untouched document is written back byte for byte`, () => {
      assert.equal(documents.serializeDocument(sourceOf(id)), sourceText(id));
    });
  }

  test("an edit changes one value and leaves every other byte alone", () => {
    const next = documents.applyChanges(sourceOf("system-a"), [
      { path: "radius.md", value: "1rem" },
    ]);
    const before = sourceText("system-a").split("\n");
    const after = documents.serializeDocument(next).split("\n");
    assert.equal(after.length, before.length);
    assert.equal(after.filter((line, index) => line !== before[index]).length, 1);
  });

  test("the editor reaches every token of the canonical shape exactly once", () => {
    const rows = SECTIONS.flatMap(({ id, groups }) =>
      groups.flatMap((group) => rowsOf(id, group)),
    ).flatMap(pathsOfRow);
    assert.deepEqual([...rows].sort(), [...documents.TOKEN_SPECS.keys()].sort());
  });

  test("links resolve, list their followers, and never offer a cycle", () => {
    const [first, second, third] = ["sm", "md", "lg"].map((step) => `radius.${step}`);
    const linked = documents.applyChanges(sourceOf("system-a"), [
      { path: second, value: { $ref: first } },
      { path: third, value: { $ref: second } },
    ]);
    assert.equal(documents.literalAt(linked, third), documents.literalAt(linked, first));
    assert.deepEqual(documents.followersOf(linked, first).sort(), [third, second].sort());
    assert.equal(documents.linkTargets(linked, first).includes(third), false);
    assert.equal(inspectTokenSource(linked).issues.length, 0);
    for (const target of documents.linkTargets(linked, first)) {
      const next = documents.applyChanges(linked, [{ path: first, value: { $ref: target } }]);
      assert.deepEqual(inspectTokenSource(next).issues, [], target);
    }
  });

  test("optional tokens can be added and removed without leaving empty groups", () => {
    const base = sourceOf("system-a");
    const accent = SECTIONS[0].groups.find((group) => group.optional);
    const added = documents.applyChanges(base, accent.optional.add());
    assert.deepEqual(inspectTokenSource(added).issues, []);
    const removed = documents.applyChanges(
      added,
      accent.optional.add().map(({ path }) => ({ path, value: undefined })),
    );
    assert.deepEqual(removed, base);
  });

  test("import lets a wrong value in and refuses a wrong structure", () => {
    const wrongValue = sourceOf("system-a");
    wrongValue.radius.md = "round";
    const opened = documents.importDocument(JSON.stringify(wrongValue));
    assert.equal(opened.ok, true);
    assert.equal(opened.problems, 1);

    const { shadow: _shadow, ...wrongShape } = sourceOf("system-a");
    const refused = documents.importDocument(JSON.stringify({ ...wrongShape, extra: 1 }));
    assert.equal(refused.ok, false);
    assert.equal(refused.reasons.length, 2);
    assert.match(refused.reasons.join(" "), /shadow/);
    assert.equal(documents.importDocument("{").ok, false);
    assert.equal(documents.importDocument("[]").ok, false);
  });

  test("one drag is one undo step, and a new edit clears redo", () => {
    const base = sourceOf("system-a");
    const edit = (value) => documents.applyChanges(base, [{ path: "radius.md", value }]);
    let state = history.startHistory(base);
    state = history.commit(state, edit("1rem"), "a", { gesture: "drag", at: 100 });
    state = history.commit(state, edit("2rem"), "a", { gesture: "drag", at: 200 });
    assert.equal(state.past.length, 1);
    state = history.commit(state, edit("3rem"), "b", { gesture: "drag", at: 9000 });
    assert.equal(state.past.length, 2);
    const undone = history.undo(state);
    assert.equal(documents.literalAt(undone.present.document, "radius.md"), "2rem");
    assert.equal(history.redo(undone).present.document, state.present.document);
    assert.deepEqual(history.undo(history.undo(undone)).present.document, base);
    assert.equal(history.commit(undone, edit("4rem"), "c", { at: 9100 }).future.length, 0);
    assert.equal(history.commit(state, edit("3rem"), "same", { at: 9100 }), state);
  });

  test("colors survive the trip through lightness, chroma, and hue", () => {
    for (const literal of ["#191c18", "#ffffff", "#000000", "#0f5b52", "#ff5b4d", "#6ee7ff"]) {
      const there = color.toOklch(parseColor(literal));
      assert.equal(color.formatColor(color.fromOklch(there)), literal);
    }
    const shadow = parseColor("rgb(24 34 32 / 12%)");
    assert.deepEqual(parseColor(color.formatColor(shadow)), shadow);
  });

  for (const { id } of registry) {
    test(`${id}: every contrast fix it offers removes the warning and adds none`, () => {
      const base = sourceOf(id);
      const contrastOf = (document) =>
        analyze(document, base, { shipsNative: false }).findings.filter(
          (finding) => finding.topic === "Contrast",
        );
      for (const finding of contrastOf(base)) {
        assert.equal(finding.existing, true);
        assert.ok(finding.fix, `${finding.id} has a fix`);
        const fixed = contrastOf(documents.applyChanges(base, finding.fix.changes));
        assert.equal(
          fixed.some((other) => other.id === finding.id),
          false,
        );
        assert.ok(fixed.every((other) => contrastOf(base).some(({ id }) => id === other.id)));
      }
    });
  }

  test("findings separate invalid values, order, native conversion, and removed names", () => {
    const base = sourceOf("system-plr");
    const judge = (changes, shipsNative = true) =>
      analyze(documents.applyChanges(base, changes), base, { shipsNative });

    const invalid = judge([{ path: "radius.md", value: "round" }]);
    assert.equal(invalid.valid, false);
    assert.equal(invalid.findings[0].severity, "error");
    assert.equal(invalid.findings[0].path, "radius.md");

    const order = judge([{ path: "spacing.scale.4", value: "4rem" }]);
    assert.ok(order.findings.some(({ id }) => id === "order:spacing.scale.6"));

    const wide = [{ path: "containers.narrow", value: "90vw" }];
    const nativeOf = (analysis) => analysis.findings.find(({ topic }) => topic === "React Native");
    assert.equal(nativeOf(judge(wide)).severity, "error");
    assert.equal(nativeOf(judge(wide, false)).severity, "note");

    const removed = judge([{ path: "typography.family.handwriting", value: undefined }]);
    assert.ok(removed.findings.some(({ topic }) => topic === "Public names"));
  });

  test("a scale returns to the exact starting values and skips links", () => {
    const base = documents.applyChanges(sourceOf("system-a"), [
      { path: "spacing.semantic.stack", value: { $ref: "spacing.scale.4" } },
    ]);
    const compact = documents.applyChanges(base, scale.scaleGroup(base, base, scale.DENSITY, 0.8));
    assert.equal(scale.groupFactor(compact, base, scale.DENSITY), 0.8);
    assert.deepEqual(documents.valueAt(compact, "spacing.semantic.stack"), {
      $ref: "spacing.scale.4",
    });
    const back = documents.applyChanges(compact, scale.scaleGroup(compact, base, scale.DENSITY, 1));
    assert.deepEqual(back, base);
    const uneven = documents.applyChanges(compact, [{ path: "spacing.scale.2", value: "9px" }]);
    assert.equal(scale.groupFactor(uneven, base, scale.DENSITY), null);
  });

  test("the type scale is valid and grows", () => {
    const base = sourceOf("system-b");
    const next = documents.applyChanges(base, scale.typeScale(16, 1.25));
    const { valid, findings } = analyze(next, base, { shipsNative: false });
    assert.equal(valid, true);
    assert.equal(
      findings.some(({ topic }) => topic === "Order"),
      false,
    );
  });

  test("exported artifacts equal what the generator writes", () => {
    const entry = registry.find(({ id }) => id === "system-plr");
    const target = {
      ...entry,
      isNew: false,
      native: {
        package: "@prism-system/ui-system-plr-native",
        tokensExport: "systemPlrNativeTokens",
      },
    };
    const artifacts = buildArtifacts(sourceOf("system-plr"), target);
    assert.deepEqual(
      artifacts.map(({ path }) => path),
      [
        "packages/system-plr/tokens.source.json",
        ...buildTokenArtifactFiles({
          ...entry,
          resolvedTokens: resolveTokenSource(sourceOf("system-plr")),
        }).map(({ relativePath }) => `packages/system-plr/${relativePath}`),
        "packages/system-plr-native/src/tokens/index.ts",
      ],
    );
    for (const { path, content } of artifacts) assert.equal(content, read(path), path);
    assert.match(exportCommands(target).join("\n"), /pnpm ds:manifest system-plr --write/);
    assert.ok(convertTokensToNative(resolveTokenSource(sourceOf("system-plr"))).tokens);
  });

  test("the commands make the React Native package only when it was asked for", () => {
    const fresh = {
      ...naming.newSystemNames("harbor"),
      id: "harbor",
      name: "Harbor",
      isNew: true,
      native: null,
    };
    assert.doesNotMatch(exportCommands(fresh).join("\n"), /--platforms/);
    assert.match(exportCommands(fresh, { addNative: true })[0], /--platforms web,native /);

    const webOnly = { ...registry.find(({ id }) => id === "system-a"), isNew: false, native: null };
    assert.doesNotMatch(exportCommands(webOnly).join("\n"), /ds:create/);
    assert.match(
      exportCommands(webOnly, { addNative: true }).join("\n"),
      /ds:manifest system-a --write\npnpm ds:create system-a --platforms native\npnpm install\n/,
    );
    const nativePath = (options) =>
      buildArtifacts(sourceOf("system-a"), webOnly, options).find(({ id }) => id === "native").path;
    assert.match(nativePath(), /No native package yet/);
    assert.equal(nativePath({ addNative: true }), "packages/system-a-native/src/tokens/index.ts");
  });

  test("names of a new system match the generator's", () => {
    for (const id of ["pulse", "fancy-tech", "system-c", "a1-b2-c3"]) {
      const names = naming.newSystemNames(id);
      assert.equal(names.packageName, toPackageName(id));
      assert.equal(names.uiClass, toUiClass(id));
      assert.equal(names.tokensExport, toTokensExport(id));
    }
    for (const name of ["Harbor Light", "  Ёлка 2 ", "9 Lives", "Ünder—score_x"]) {
      const id = naming.idFromName(name);
      assert.equal(naming.idProblem(id, []) === null, SYSTEM_ID_PATTERN.test(id), name);
    }
    assert.match(naming.idProblem("core", ["core"]), /already used/);
  });

  test("a name with a quote stays one shell argument", () => {
    const [command] = exportCommands({
      ...naming.newSystemNames("odd"),
      id: "odd",
      name: "Laila's $HOME",
      isNew: true,
      native: null,
    });
    assert.ok(command.includes(`--name 'Laila'\\''s $HOME'`));
  });
}
