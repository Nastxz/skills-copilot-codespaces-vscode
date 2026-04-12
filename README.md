# StreamVault

Free, open-source media center application — a Netflix-style hub for movies,
TV shows, and live content powered by an add-on system. Runs on Windows, macOS,
Linux, Android, Android TV, and Amazon Fire TV Stick from a single codebase.

## Features

- **Netflix-style UI** — hero banner, content carousels, hover previews,
  dark cinematic theme, D-pad navigation for TV remotes
- **Add-on system** — sandboxed plugins provide content from any source
  (YouTube, TorBox, torrent indexers, IPTV providers, sample catalog, …)
- **Cross-platform** — Electron shell for desktop; Capacitor wrapper for Android /
  Android TV / Fire TV; same React UI on every platform
- **Local-first** — SQLite metadata cache, FTS5 full-text search, watch history
  and watchlist live on-device
- **Video.js player** — HLS.js for adaptive streaming, DASH, direct MP4/MKV
- **User profiles** — per-profile watch history, watchlist, preferences

## Project Layout

```
streamvault/
├── packages/
│   ├── core/       Shared types, SQLite DB, repositories, utilities
│   ├── main/       Electron main process + embedded Fastify API server
│   │               + add-on sandbox + torrent manager
│   ├── renderer/   React + TypeScript + Tailwind UI
│   └── mobile/     Capacitor Android wrapper (phone / TV / Fire TV)
└── addons/
    ├── sample-catalog/   Public-domain classics (no config required)
    ├── youtube/          YouTube browser via yt-dlp
    └── torbox/           TorBox cloud debrid integration
```

## Architecture

```
┌──────────────────┐    HTTP/JSON     ┌────────────────────┐
│ React Renderer   │◄────────────────►│ Fastify API server │
│ (Electron window │                  │ on localhost:7780  │
│  or Capacitor    │                  │                    │
│  WebView)        │                  │  ┌──────────────┐  │
└──────────────────┘                  │  │ AddonRegistry│  │
                                      │  └──────┬───────┘  │
                                      │         ▼          │
                                      │  ┌──────────────┐  │
                                      │  │ vm sandbox   │  │
                                      │  │ (per add-on) │  │
                                      │  └──────────────┘  │
                                      │         │          │
                                      │         ▼          │
                                      │  ┌──────────────┐  │
                                      │  │ SQLite (WAL) │  │
                                      │  └──────────────┘  │
                                      └────────────────────┘
```

The Electron main process embeds a Fastify REST API on `localhost:7780`.
Both the desktop renderer and the Capacitor mobile WebView call this API —
no IPC code path differences between platforms.

Add-ons run inside `vm.createContext` sandboxes in the main process. Each
add-on declares its required permissions (`network`, `shell`, `torrent`) in
its manifest; the sandbox injects only the APIs that match granted permissions.

## Getting Started

```bash
pnpm install
pnpm dev         # Launches electron-vite dev server + Electron window
```

First launch will:

1. Create `streamvault.db` in the Electron user data directory
2. Scan `addons/` and install every bundled add-on in the "disabled" state
3. Open Settings → Add-ons in the UI to enable them

## Add-on System

Every add-on is a directory containing `manifest.json` and `index.js`. The
manifest declares capabilities (`catalog`, `stream`, `search`, `live`,
`subtitle`) and permissions. The `index.js` default-exports an object
implementing the `AddonAPI` interface from `@streamvault/core/types`.

See [`addons/sample-catalog/`](./addons/sample-catalog/) for a minimal example,
[`addons/torbox/`](./addons/torbox/) for a realistic network add-on, and
[`addons/youtube/`](./addons/youtube/) for an add-on that uses the `shell`
permission to call out to yt-dlp.

## License

MIT
