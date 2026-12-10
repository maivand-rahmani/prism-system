# Reference app fonts

App-owned copy of the self-hosted latin subsets the reference app needs to render
System A's declared type identity (Instrument Sans, Newsreader, IBM Plex Mono)
without a runtime network request and without importing assets from another app
package.

| File                            | Family                              | License                   |
| ------------------------------- | ----------------------------------- | ------------------------- |
| `instrument-sans-latin.woff2`   | Instrument Sans (variable, 400-700) | SIL Open Font License 1.1 |
| `newsreader-latin.woff2`        | Newsreader (variable, 300-600)      | SIL Open Font License 1.1 |
| `ibm-plex-mono-400-latin.woff2` | IBM Plex Mono 400                   | SIL Open Font License 1.1 |
| `ibm-plex-mono-500-latin.woff2` | IBM Plex Mono 500                   | SIL Open Font License 1.1 |

The `@font-face` declarations live in `apps/reference-app/app/fonts.css`. The
design-system package ships no font binaries.
