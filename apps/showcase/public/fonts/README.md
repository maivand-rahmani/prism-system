# Showcase fonts

Self-hosted latin subsets used by the showcase so System A renders its real type
identity without a network request at runtime.

| File                            | Family                              | License                   |
| ------------------------------- | ----------------------------------- | ------------------------- |
| `instrument-sans-latin.woff2`   | Instrument Sans (variable, 400-700) | SIL Open Font License 1.1 |
| `newsreader-latin.woff2`        | Newsreader (variable, 300-600)      | SIL Open Font License 1.1 |
| `ibm-plex-mono-400-latin.woff2` | IBM Plex Mono 400                   | SIL Open Font License 1.1 |
| `ibm-plex-mono-500-latin.woff2` | IBM Plex Mono 500                   | SIL Open Font License 1.1 |

The `@font-face` declarations live in `apps/showcase/app/fonts.css`. Consumers of
`@prism-system/ui-system-a` load the same families themselves; the package ships no
font binaries.
