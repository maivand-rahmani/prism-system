/**
 * `ops/prism` against a scripted Docker: settings, domains, update, undo, and
 * rollback. Every case works on its own temporary git remote and checkout; no
 * container, network, or real settings file is touched. The real containers are
 * checked by hand, see ops/README.md.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = mkdtempSync(join(tmpdir(), "prism-ops-"));
after(() => rmSync(work, { recursive: true, force: true }));

// Remembers built images and what runs in files under $FAKE. A version whose
// checkout holds a file named broken-build or broken-start fails there.
const FAKE_DOCKER = `#!/usr/bin/env bash
echo "$PRISM_IMAGE_TAG $*" >>"$FAKE/log"
args=" $* "
service="\${!#}"
repo="$FAKE/../server/app"
case "$1 $2" in
  "image inspect")
    image="\${!#}"
    [[ -e "$FAKE/images/$image" ]] || exit 1
    echo "$image" ;;
  "image ls") ls "$FAKE/images" ;;
  "image rm") rm "$FAKE/images/$3" ;;
  "inspect -f")
    case "$3" in
      *Health*) [[ -e "$repo/broken-start" ]] && echo "running unhealthy" || echo "running healthy" ;;
      *Image*) echo "$(cat "$FAKE/running-\${4#id-}" 2>/dev/null) true" ;;
      *) echo true ;;
    esac ;;
  "compose version" | "info "*) ;;
  "compose "*)
    case "$args" in
      *" ps -q caddy "*) echo id-caddy ;;
      *" ps -q "*) [[ ! -e "$FAKE/running-$service" ]] || echo "id-$service" ;;
      *" build "*)
        [[ ! -e "$repo/broken-build" ]] || exit 1
        touch "$FAKE/images/prism-$service:$PRISM_IMAGE_TAG" ;;
      *" --validate "*) ! grep -q broken "$FAKE"/../server/state/caddy/sites/*.caddy 2>/dev/null || { echo "error: broken" >&2; exit 1; } ;;
      *" up "*--no-build*) echo "prism-$service:$PRISM_IMAGE_TAG" >"$FAKE/running-$service" ;;
    esac ;;
esac
exit 0
`;

let serial = 0;

function server({ proxy = "none" } = {}) {
  const home = join(work, String(++serial));
  const [fake, origin, dev, app] = ["fake", "origin.git", "dev", "server/app"].map((name) =>
    join(home, name),
  );
  mkdirSync(join(fake, "images"), { recursive: true });
  mkdirSync(join(fake, "bin"));
  writeFileSync(join(fake, "bin", "docker"), FAKE_DOCKER);
  writeFileSync(join(fake, "bin", "curl"), "#!/bin/sh\nprintf 200\n");
  for (const name of ["docker", "curl"]) chmodSync(join(fake, "bin", name), 0o755);

  const env = {
    PATH: `${join(fake, "bin")}:${process.env.PATH}`,
    HOME: home,
    FAKE: fake,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t",
    GIT_AUTHOR_EMAIL: "t@example.test",
    GIT_COMMITTER_NAME: "t",
    GIT_COMMITTER_EMAIL: "t@example.test",
  };
  const run = (command, args, options = {}) => {
    const result = spawnSync(command, args, { encoding: "utf8", env, ...options });
    return { code: result.status, text: `${result.stdout}${result.stderr}` };
  };
  const git = (cwd, ...args) => {
    const result = run("git", args, { cwd });
    assert.equal(result.code, 0, result.text);
    return result.text.trim();
  };

  git(work, "init", "-q", "--bare", "-b", "main", origin);
  git(work, "clone", "-q", origin, dev);
  git(dev, "checkout", "-q", "-B", "main");
  cpSync(join(root, "ops"), join(dev, "ops"), { recursive: true });
  cpSync(join(root, ".gitignore"), join(dev, ".gitignore"));
  const publish = (file, { without } = {}) => {
    if (file) writeFileSync(join(dev, file), "");
    if (without) rmSync(join(dev, without));
    git(dev, "add", "-A");
    git(dev, "commit", "-q", "-m", file || "start");
    git(dev, "push", "-q", "-u", "origin", "main");
    return git(dev, "rev-parse", "HEAD").slice(0, 12);
  };
  const first = publish();
  git(work, "clone", "-q", origin, app);

  const prism = (...args) =>
    run(join(app, "ops", "prism"), args, {
      cwd: app,
      env: { ...env, PRISM_PROXY: proxy, PRISM_TLS: "internal" },
    });
  return {
    app,
    first,
    git: (...args) => git(app, ...args),
    prism,
    publish,
    read: (path) => readFileSync(join(home, path), "utf8"),
    state: join(home, "server", "state"),
    running: () => readFileSync(join(fake, "running-showcase"), "utf8").trim().split(":")[1],
    release: (name) => readFileSync(join(home, "server", "state", name), "utf8").trim(),
  };
}

const linux = { skip: process.platform !== "linux" && "ops/prism runs on Linux servers" };

test("the first start needs no answers and keeps the settings private", linux, () => {
  const { app, first, prism, running, release, git } = server();
  const result = prism("start");
  assert.equal(result.code, 0, result.text);
  assert.equal(statSync(join(app, ".env")).mode & 0o777, 0o600);
  assert.equal(running(), first);
  assert.equal(release("current"), first);
  assert.equal(git("status", "--porcelain"), "", "the server files stay out of git");
});

test("a domain is accepted as pasted, redirected to, and refused when wrong", linux, () => {
  const { prism, read, state } = server({ proxy: "caddy" });
  assert.equal(prism("start").code, 0);
  assert.match(read("server/state/caddy/Caddyfile"), /^:80 \{/m);

  assert.equal(prism("domain", "set", "https://Prism.Example.test/").code, 0);
  assert.equal(prism("domain", "add", "www.prism.example.test").code, 0);
  const caddyfile = read("server/state/caddy/Caddyfile");
  assert.match(caddyfile, /^prism\.example\.test \{/m);
  assert.match(caddyfile, /^www\.prism\.example\.test \{\n\tredir https:\/\/prism\.example\.test/m);

  const settings = read("server/app/.env");
  for (const wrong of ["localhost", "a b.test", "10.0.0.1", "x.test;import", "-a.test"]) {
    assert.equal(prism("domain", "set", wrong).code, 1, wrong);
  }
  assert.equal(prism("domain", "add", "prism.example.test").code, 1, "the same domain twice");
  writeFileSync(join(state, "caddy", "sites", "other.caddy"), "broken");
  assert.equal(prism("domain", "set", "new.example.test").code, 1);
  assert.equal(read("server/app/.env"), settings, "a refused change saves nothing");
  assert.equal(read("server/state/caddy/Caddyfile"), caddyfile);
  assert.ok(!existsSync(join(state, "caddy", "Caddyfile.new")));
});

test("an update switches versions, and a failed one is undone", linux, () => {
  const { first, git, prism, publish, release, running } = server();
  assert.equal(prism("start").code, 0);

  const second = publish("a");
  assert.equal(prism("update").code, 0);
  assert.deepEqual([running(), release("current"), release("previous")], [second, second, first]);

  const failures = [
    ["broken-build", undefined, /the build failed; the running site was not touched/],
    ["broken-start", "broken-build", /does not answer; the running site was not touched/],
  ];
  for (const [broken, without, reason] of failures) {
    publish(broken, { without });
    const result = prism("update");
    assert.equal(result.code, 1, broken);
    assert.match(result.text, reason);
    assert.match(result.text, /failed and was undone/);
    assert.equal(git("rev-parse", "HEAD").slice(0, 12), second);
    assert.deepEqual([running(), release("current"), release("previous")], [second, second, first]);
  }

  const repaired = publish("b", { without: "broken-start" });
  assert.equal(prism("update").code, 0);
  assert.equal(running(), repaired);
});

test("rollback goes back and forth, and never drops local work", linux, () => {
  const { app, first, git, prism, publish, running } = server();
  assert.equal(prism("start").code, 0);
  assert.equal(prism("rollback").code, 1, "nothing to go back to yet");
  const second = publish("a");
  assert.equal(prism("update").code, 0);

  assert.equal(prism("rollback").code, 0);
  assert.equal(running(), first);
  assert.equal(prism("rollback").code, 0);
  assert.equal(running(), second);

  writeFileSync(join(app, "mine"), "");
  for (const command of ["update", "rollback"]) assert.equal(prism(command).code, 1, command);
  git("add", "mine");
  git("commit", "-q", "-m", "mine");
  const mine = git("rev-parse", "HEAD");
  assert.equal(prism("rollback").code, 1);
  assert.equal(git("rev-parse", "HEAD"), mine);
  assert.equal(running(), second);
});

test("both apps can be built as the server image expects", () => {
  for (const app of ["showcase", "reference-app"]) {
    const config = readFileSync(join(root, "apps", app, "next.config.mjs"), "utf8");
    assert.match(config, /output: process\.env\.PRISM_STANDALONE === "1" \? "standalone"/, app);
  }
});
