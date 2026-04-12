import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor config for Android, Android TV, and Fire TV Stick.
 *
 * The same APK serves all three — detection happens at runtime in
 * `packages/renderer/src/stores/userStore.ts` via user agent sniffing
 * (Android TV / AFT* / WebOS / Tizen) and `(pointer: none)` media query.
 *
 * The mobile build bundles the renderer's built output; the Fastify API
 * server cannot run inside a WebView, so mobile builds either:
 *   1. Connect to a StreamVault desktop instance on the same network
 *      (set apiUrl via capacitor plugin or build flag), or
 *   2. Ship a sidecar native service (future work — e.g. a Node-on-Android
 *      or Rust port of the Fastify API).
 *
 * For the initial release, option 1 is the supported path.
 */
const config: CapacitorConfig = {
  appId: 'app.streamvault.client',
  appName: 'StreamVault',
  webDir: '../renderer/dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: true, // Required to hit http://localhost for local dev
    captureInput: true, // Capture D-pad key events for TV navigation
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#141414',
    },
    Keyboard: {
      resize: 'none',
    },
  },
};

export default config;
