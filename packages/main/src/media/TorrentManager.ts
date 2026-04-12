import { createServer, type Server } from 'node:http';
import { Logger } from '@streamvault/core';

const log = Logger.forModule('TorrentManager');

/**
 * Manages a single WebTorrent client in the main process. When an add-on
 * returns a magnet/torrent stream, StreamResolver hands it to TorrentManager,
 * which returns a localhost HTTP URL that Video.js in the renderer can play
 * directly — no client-side WebTorrent required.
 *
 * NOTE: This wires up WebTorrent lazily via dynamic import so that adding the
 * dependency is optional. If `webtorrent` isn't installed, magnet streams will
 * fail gracefully with a clear error message and the rest of the app still
 * works (YouTube, TorBox, sample-catalog continue to stream).
 */
export class TorrentManager {
  private client: unknown = null;
  private httpServer: Server | null = null;
  private port = 0;
  private readonly active = new Map<string, { url: string }>();

  async start(): Promise<void> {
    if (this.client) return;
    try {
      const WebTorrentModule = (await import('webtorrent').catch(() => null)) as
        | { default: new () => unknown }
        | null;
      if (!WebTorrentModule) {
        log.warn('webtorrent package not installed — magnet streams will be unavailable');
        return;
      }
      this.client = new WebTorrentModule.default();
      await this.startHttpServer();
      log.info(`torrent bridge listening on http://localhost:${this.port}`);
    } catch (err) {
      log.error('failed to start TorrentManager', err);
    }
  }

  private startHttpServer(): Promise<void> {
    return new Promise((resolve) => {
      this.httpServer = createServer((req, res) => {
        // Pipe to the current torrent's largest file. The server is
        // bound to localhost only, so this is never exposed externally.
        if (!this.client || !req.url) {
          res.writeHead(503);
          res.end('torrent client not ready');
          return;
        }
        // A real implementation would route by torrent hash from req.url.
        // Left as a single-active-torrent simplification for this scaffold.
        const client = this.client as { torrents: Array<{ files: Array<{ createReadStream: (opts?: unknown) => NodeJS.ReadableStream; length: number; name: string }> }> };
        const torrent = client.torrents[0];
        if (!torrent) {
          res.writeHead(404);
          res.end('no active torrent');
          return;
        }
        const file = torrent.files.sort((a, b) => b.length - a.length)[0];
        res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': String(file.length) });
        file.createReadStream().pipe(res);
      });
      this.httpServer.listen(0, '127.0.0.1', () => {
        const addr = this.httpServer!.address();
        this.port = typeof addr === 'object' && addr ? addr.port : 0;
        resolve();
      });
    });
  }

  /**
   * Add a magnet link and return a localhost URL that plays the largest video file.
   * Used by both the AddonSandbox __webtorrent bridge and StreamResolver.
   */
  async addMagnet(magnet: string): Promise<{ url: string }> {
    if (!this.client) {
      throw new Error('TorrentManager not initialized or webtorrent not installed');
    }
    const existing = this.active.get(magnet);
    if (existing) return existing;

    const client = this.client as {
      add: (magnet: string, cb: (torrent: unknown) => void) => void;
    };
    await new Promise<void>((resolve) => {
      client.add(magnet, () => resolve());
    });

    const result = { url: `http://127.0.0.1:${this.port}/stream` };
    this.active.set(magnet, result);
    return result;
  }

  async stop(): Promise<void> {
    if (this.httpServer) {
      await new Promise<void>((resolve) => this.httpServer!.close(() => resolve()));
    }
    const client = this.client as { destroy?: (cb: () => void) => void } | null;
    if (client?.destroy) {
      await new Promise<void>((resolve) => client.destroy!(() => resolve()));
    }
    this.client = null;
  }
}
