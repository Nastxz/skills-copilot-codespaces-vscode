import type { Stream, ContentType } from '@streamvault/core';
import { Logger } from '@streamvault/core';
import type { AddonRegistry } from '../addon/AddonRegistry.js';
import type { TorrentManager } from './TorrentManager.js';

const log = Logger.forModule('StreamResolver');

/**
 * Takes a content ID, asks the owning add-on for stream URLs, and performs
 * any post-processing (e.g., converting a magnet: URL into a localhost
 * HTTP URL via TorrentManager) before returning the result to the UI.
 */
export class StreamResolver {
  constructor(
    private readonly registry: AddonRegistry,
    private readonly torrentManager: TorrentManager,
  ) {}

  async resolve(addonId: string, contentId: string, type: ContentType = 'movie'): Promise<Stream[]> {
    const addon = this.registry.get(addonId);
    if (!addon) {
      throw new Error(`add-on not found or disabled: ${addonId}`);
    }
    if (!addon.getStreams) {
      throw new Error(`add-on ${addonId} does not implement getStreams`);
    }

    const raw = await addon.getStreams(contentId, type);
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new Error(`no streams returned for ${contentId}`);
    }

    // Convert magnet: URLs into localhost HTTP URLs
    const resolved: Stream[] = [];
    for (const stream of raw) {
      if (stream.format === 'magnet' || stream.url.startsWith('magnet:')) {
        try {
          const { url } = await this.torrentManager.addMagnet(stream.url);
          resolved.push({ ...stream, url, format: 'mp4' });
        } catch (err) {
          log.error(`failed to resolve magnet for ${contentId}`, err);
          // Skip this stream but continue with the rest
        }
      } else {
        resolved.push(stream);
      }
    }

    if (resolved.length === 0) {
      throw new Error(`all streams failed to resolve for ${contentId}`);
    }
    return resolved;
  }
}
