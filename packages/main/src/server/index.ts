import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import {
  AddonRepository,
  CatalogRepository,
  UserRepository,
  Database,
  Logger,
} from '@streamvault/core';
import type { AddonLoader } from '../addon/AddonLoader.js';
import type { AddonRegistry } from '../addon/AddonRegistry.js';
import type { StreamResolver } from '../media/StreamResolver.js';
import { registerCatalogRoutes } from './routes/catalog.js';
import { registerAddonRoutes } from './routes/addons.js';
import { registerStreamRoutes } from './routes/stream.js';
import { registerUserRoutes } from './routes/user.js';
import { registerLiveRoutes } from './routes/live.js';

const log = Logger.forModule('Server');

export interface ServerContext {
  db: Database;
  addonRepo: AddonRepository;
  catalogRepo: CatalogRepository;
  userRepo: UserRepository;
  addonLoader: AddonLoader;
  addonRegistry: AddonRegistry;
  streamResolver: StreamResolver;
}

/**
 * Fastify API server that runs inside the Electron main process on
 * localhost:7780. The React renderer (and the Capacitor mobile WebView on
 * Android/Android TV/Fire TV) calls this API directly — no IPC involved.
 */
export async function startServer(ctx: ServerContext, port = 7780): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });

  await app.register(cors, {
    // Allow the Electron renderer (file://), Capacitor (capacitor://localhost,
    // http://localhost), and the Vite dev server
    origin: true,
  });

  app.get('/api/health', async () => ({ status: 'ok', version: '1.0.0' }));

  await registerCatalogRoutes(app, ctx);
  await registerAddonRoutes(app, ctx);
  await registerStreamRoutes(app, ctx);
  await registerUserRoutes(app, ctx);
  await registerLiveRoutes(app, ctx);

  app.setErrorHandler((err, _req, reply) => {
    log.error(`request failed: ${err.message}`);
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    void reply.status(status).send({ error: err.message });
  });

  await app.listen({ port, host: '127.0.0.1' });
  log.info(`API server listening on http://127.0.0.1:${port}`);
  return app;
}
