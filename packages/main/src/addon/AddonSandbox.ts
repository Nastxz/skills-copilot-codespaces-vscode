import vm from 'node:vm';
import { spawn } from 'node:child_process';
import type { AddonAPI, AddonManifest, AddonPermission } from '@streamvault/core';
import { Logger } from '@streamvault/core';

const log = Logger.forModule('AddonSandbox');

const EXECUTION_TIMEOUT_MS = 10_000;

interface SandboxGlobals {
  console: typeof console;
  setTimeout: typeof setTimeout;
  clearTimeout: typeof clearTimeout;
  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;
  URL: typeof URL;
  URLSearchParams: typeof URLSearchParams;
  fetch?: typeof fetch;
  __ytdlp?: (url: string, args: string[]) => Promise<unknown>;
  __webtorrent?: (magnet: string) => Promise<{ url: string }>;
  module: { exports: unknown };
  exports: unknown;
}

/**
 * Creates a vm.Context-isolated execution environment for an add-on.
 * The sandbox does NOT provide true security isolation (an add-on with the
 * 'shell' permission can still spawn arbitrary processes), but it:
 *   1. Prevents accidental access to Electron internals and Node globals
 *   2. Gives a single place to enforce the permission model
 *   3. Provides a timeout mechanism around each addon call
 */
export class AddonSandbox {
  /**
   * Load an add-on module inside a fresh vm.Context and return its default export.
   */
  static async load(
    manifest: AddonManifest,
    source: string,
    torrentBridge?: (magnet: string) => Promise<{ url: string }>,
  ): Promise<AddonAPI> {
    const permissions = new Set(manifest.permissions);
    const sandbox = AddonSandbox.buildGlobals(permissions, torrentBridge);

    const context = vm.createContext(sandbox, { name: `addon:${manifest.id}` });

    // Wrap ES module syntax in a CommonJS-style shim so we can read module.exports
    const wrapped = `
      (function() {
        ${AddonSandbox.transformEsExportDefault(source)}
      })();
    `;

    try {
      const script = new vm.Script(wrapped, { filename: `${manifest.id}/index.js` });
      script.runInContext(context, { timeout: EXECUTION_TIMEOUT_MS });
    } catch (err) {
      log.error(`Failed to execute add-on ${manifest.id}`, err);
      throw new Error(
        `Add-on "${manifest.id}" failed to load: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const exported = (sandbox.module.exports as { default?: AddonAPI }).default ?? sandbox.module.exports;
    if (!exported || typeof exported !== 'object') {
      throw new Error(`Add-on "${manifest.id}" must export an AddonAPI object`);
    }

    // Attach the manifest reference and wrap each capability method with a timeout
    const api = exported as AddonAPI;
    (api as { manifest: AddonManifest }).manifest = manifest;
    return AddonSandbox.wrapWithTimeouts(api);
  }

  /**
   * Rough ESM → CommonJS transform: replaces `export default X` with
   * `module.exports.default = X`. Add-ons must not use named exports or
   * import statements — the sandbox has no module resolver.
   */
  private static transformEsExportDefault(source: string): string {
    return source.replace(/export\s+default\s+/g, 'module.exports.default = ');
  }

  private static buildGlobals(
    permissions: Set<AddonPermission>,
    torrentBridge?: (magnet: string) => Promise<{ url: string }>,
  ): SandboxGlobals {
    const module = { exports: {} as Record<string, unknown> };
    const globals: SandboxGlobals = {
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      URL,
      URLSearchParams,
      module,
      exports: module.exports,
    };

    if (permissions.has('network')) {
      globals.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        log.debug(`addon network request: ${String(input)}`);
        return globalThis.fetch(input, init);
      }) as typeof fetch;
    }

    if (permissions.has('shell')) {
      globals.__ytdlp = (url: string, args: string[]) => AddonSandbox.runYtDlp(url, args);
    }

    if (permissions.has('torrent') && torrentBridge) {
      globals.__webtorrent = torrentBridge;
    }

    return globals;
  }

  /**
   * Spawn yt-dlp as a subprocess. Returns parsed JSON output (one object per line).
   * yt-dlp must be installed on the host system; the `shell` permission is required.
   */
  private static runYtDlp(url: string, args: string[]): Promise<unknown[]> {
    return new Promise((resolve, reject) => {
      const child = spawn('yt-dlp', [...args, url], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';

      const timeoutId = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('yt-dlp timed out after 30s'));
      }, 30_000);

      child.stdout.on('data', (chunk: Buffer) => {
        stdout += chunk.toString();
      });
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
      });
      child.on('error', (err) => {
        clearTimeout(timeoutId);
        reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
      });
      child.on('close', (code) => {
        clearTimeout(timeoutId);
        if (code !== 0) {
          reject(new Error(`yt-dlp exited with code ${code}: ${stderr}`));
          return;
        }
        try {
          const lines = stdout.trim().split('\n').filter(Boolean);
          resolve(lines.map((l) => JSON.parse(l)));
        } catch (err) {
          reject(new Error(`yt-dlp output parse failed: ${String(err)}`));
        }
      });
    });
  }

  /**
   * Wrap each capability method so that any single call is bounded by a
   * timeout. Prevents a misbehaving add-on from hanging the API server.
   */
  private static wrapWithTimeouts(api: AddonAPI): AddonAPI {
    const methods: (keyof AddonAPI)[] = [
      'initialize',
      'getCatalog',
      'getStreams',
      'search',
      'getLiveChannels',
      'getSubtitles',
    ];
    for (const m of methods) {
      const original = api[m] as ((...args: unknown[]) => Promise<unknown>) | undefined;
      if (typeof original !== 'function') continue;
      (api as unknown as Record<string, unknown>)[m] = async (...args: unknown[]) => {
        return Promise.race([
          original.apply(api, args),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error(`addon ${api.manifest.id}.${String(m)} timed out`)),
              EXECUTION_TIMEOUT_MS,
            ),
          ),
        ]);
      };
    }
    return api;
  }
}
