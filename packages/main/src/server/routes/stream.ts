import type { FastifyInstance } from 'fastify';
import type { ContentType } from '@streamvault/core';
import type { ServerContext } from '../index.js';

/**
 * GET /api/streams/:addonId/:contentId
 *   Resolves one or more playable stream URLs for a content item.
 *   Magnet links are auto-converted to localhost HTTP URLs via TorrentManager.
 */
export async function registerStreamRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get<{
    Params: { addonId: string; contentId: string };
    Querystring: { type?: string };
  }>('/api/streams/:addonId/:contentId', async (req, reply) => {
    const addonId = decodeURIComponent(req.params.addonId);
    const contentId = decodeURIComponent(req.params.contentId);
    const type = (req.query.type ?? 'movie') as ContentType;
    try {
      const streams = await ctx.streamResolver.resolve(addonId, contentId, type);
      return { streams };
    } catch (err) {
      return reply.status(502).send({ error: (err as Error).message });
    }
  });
}
