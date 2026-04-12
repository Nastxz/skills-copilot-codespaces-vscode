import type { FastifyInstance } from 'fastify';
import type { LiveChannel } from '@streamvault/core';
import type { ServerContext } from '../index.js';

/**
 * GET /api/live — aggregated live TV channels from every enabled add-on
 * that implements the 'live' capability.
 */
export async function registerLiveRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get('/api/live', async (req) => {
    const addons = ctx.addonRegistry.listByCapability('live');
    const channels: Array<LiveChannel & { addonId: string }> = [];
    for (const addon of addons) {
      if (!addon.getLiveChannels) continue;
      try {
        const list = await addon.getLiveChannels();
        for (const ch of list) {
          channels.push({ ...ch, addonId: addon.manifest.id });
        }
      } catch (err) {
        req.log.error(`live channels failed for ${addon.manifest.id}: ${String(err)}`);
      }
    }
    return { channels };
  });
}
