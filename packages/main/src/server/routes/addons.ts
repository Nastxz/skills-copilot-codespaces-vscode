import type { FastifyInstance } from 'fastify';
import type { ServerContext } from '../index.js';

/**
 * Add-on management endpoints. The renderer hits these from the
 * Settings → Add-ons page to install, enable, configure, and remove
 * add-ons without any Electron IPC coupling.
 */
export async function registerAddonRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get('/api/addons', async () => {
    const rows = ctx.addonRepo.listAll();
    return {
      addons: rows.map((r) => ({
        id: r.id,
        name: r.name,
        version: r.version,
        status: r.status,
        manifest: r.manifest,
        config: r.config,
        errorMessage: r.error_message,
      })),
    };
  });

  app.post<{ Body: { path: string } }>('/api/addons/install', async (req, reply) => {
    const { path } = req.body;
    if (!path) return reply.status(400).send({ error: 'path is required' });
    try {
      const manifest = await ctx.addonLoader.installFromDirectory(path);
      return { manifest };
    } catch (err) {
      return reply.status(400).send({ error: (err as Error).message });
    }
  });

  app.put<{ Params: { id: string } }>('/api/addons/:id/enable', async (req, reply) => {
    try {
      await ctx.addonLoader.enable(req.params.id);
      return { status: 'enabled' };
    } catch (err) {
      return reply.status(500).send({ error: (err as Error).message });
    }
  });

  app.put<{ Params: { id: string } }>('/api/addons/:id/disable', async (req) => {
    await ctx.addonLoader.disable(req.params.id);
    return { status: 'disabled' };
  });

  app.put<{
    Params: { id: string };
    Body: { config: Record<string, string | boolean> };
  }>('/api/addons/:id/config', async (req, reply) => {
    const { id } = req.params;
    const { config } = req.body;
    const row = ctx.addonRepo.findById(id);
    if (!row) return reply.status(404).send({ error: 'add-on not found' });
    ctx.addonRepo.setConfig(id, config);
    // If the add-on is currently enabled, reload it with the new config
    if (row.status === 'enabled') {
      await ctx.addonLoader.disable(id);
      await ctx.addonLoader.enable(id);
    }
    return { status: 'updated' };
  });

  app.delete<{ Params: { id: string } }>('/api/addons/:id', async (req) => {
    await ctx.addonLoader.uninstall(req.params.id);
    ctx.catalogRepo.deleteByAddon(req.params.id);
    return { status: 'removed' };
  });
}
