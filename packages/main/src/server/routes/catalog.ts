import type { FastifyInstance } from 'fastify';
import type { ContentItem } from '@streamvault/core';
import type { ServerContext } from '../index.js';

/**
 * Catalog endpoints.
 *
 * GET /api/catalog?addon=&genre=&sort=&page=
 *   Returns an aggregated list of ContentItem[] from enabled add-ons
 *   that implement the 'catalog' capability. If ?addon=... is provided,
 *   only that add-on is queried.
 *
 * GET /api/catalog/featured
 *   Returns up to 5 items for the Home page hero banner.
 *
 * GET /api/catalog/:id
 *   Returns a single item from the catalog cache by its add-on-namespaced ID.
 */
export async function registerCatalogRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get<{
    Querystring: { addon?: string; genre?: string; sort?: string; page?: string; pageSize?: string };
  }>('/api/catalog', async (req) => {
    const { addon: addonId, genre, sort, page, pageSize } = req.query;
    const options = {
      ...(genre !== undefined ? { genre } : {}),
      ...(sort !== undefined ? { sort: sort as 'popular' | 'new' | 'alphabetical' } : {}),
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
    };

    const addons = addonId
      ? [ctx.addonRegistry.get(addonId)].filter((a): a is NonNullable<typeof a> => a !== null)
      : ctx.addonRegistry.listByCapability('catalog');

    const rows: Array<{ addonId: string; addonName: string; items: ContentItem[] }> = [];
    for (const addon of addons) {
      if (!addon.getCatalog) continue;
      try {
        const result = await addon.getCatalog(options);
        // Persist to the catalog cache so search and detail lookups work
        for (const item of result.items) {
          ctx.catalogRepo.upsert(item);
        }
        rows.push({
          addonId: addon.manifest.id,
          addonName: addon.manifest.name,
          items: result.items,
        });
      } catch (err) {
        req.log.error(`catalog fetch failed for ${addon.manifest.id}: ${String(err)}`);
      }
    }

    return { rows };
  });

  app.get('/api/catalog/featured', async () => {
    const addons = ctx.addonRegistry.listByCapability('catalog');
    const featured: ContentItem[] = [];
    for (const addon of addons) {
      if (!addon.getCatalog) continue;
      try {
        const result = await addon.getCatalog({ sort: 'popular', pageSize: 2 });
        featured.push(...result.items);
        if (featured.length >= 5) break;
      } catch {
        // Skip failed add-ons silently for the hero banner
      }
    }
    return { items: featured.slice(0, 5) };
  });

  app.get<{ Params: { id: string } }>('/api/catalog/:id', async (req, reply) => {
    // Unique to our namespacing scheme: "<addonId>:<nativeId>"
    const id = decodeURIComponent(req.params.id);
    const cached = ctx.catalogRepo.findById(id);
    if (cached) return cached;
    return reply.status(404).send({ error: 'not found' });
  });

  app.get<{ Querystring: { q: string; type?: string } }>('/api/search', async (req) => {
    const { q, type } = req.query;
    if (!q || q.trim().length === 0) return { items: [] };

    // First query the local FTS cache
    const cached = ctx.catalogRepo.search(q, 50);
    const items = [...cached];

    // Then ask each add-on that implements 'search' for fresh results
    for (const addon of ctx.addonRegistry.listByCapability('search')) {
      if (!addon.search) continue;
      try {
        const fresh = await addon.search(q, type ? { type: type as ContentItem['type'] } : {});
        for (const item of fresh) {
          ctx.catalogRepo.upsert(item);
          if (!items.find((i) => i.id === item.id)) items.push(item);
        }
      } catch (err) {
        req.log.error(`search failed for ${addon.manifest.id}: ${String(err)}`);
      }
    }

    return { items };
  });
}
