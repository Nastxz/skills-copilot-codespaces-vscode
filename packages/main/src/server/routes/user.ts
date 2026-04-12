import type { FastifyInstance } from 'fastify';
import type { ServerContext } from '../index.js';

export async function registerUserRoutes(app: FastifyInstance, ctx: ServerContext): Promise<void> {
  app.get('/api/profiles', async () => ({ profiles: ctx.userRepo.listProfiles() }));

  app.post<{
    Body: { name: string; avatar?: string; isKidsProfile?: boolean; language?: string };
  }>('/api/profiles', async (req, reply) => {
    if (!req.body?.name?.trim()) {
      return reply.status(400).send({ error: 'name is required' });
    }
    const profile = ctx.userRepo.createProfile({
      name: req.body.name,
      ...(req.body.avatar !== undefined ? { avatar: req.body.avatar } : {}),
      ...(req.body.isKidsProfile !== undefined ? { isKidsProfile: req.body.isKidsProfile } : {}),
      ...(req.body.language !== undefined ? { language: req.body.language } : {}),
    });
    return { profile };
  });

  app.get<{ Params: { id: string } }>('/api/profiles/:id', async (req, reply) => {
    const profile = ctx.userRepo.findProfile(req.params.id);
    if (!profile) return reply.status(404).send({ error: 'not found' });
    const preferences = ctx.userRepo.getPreferences(req.params.id);
    return { profile, preferences };
  });

  app.delete<{ Params: { id: string } }>('/api/profiles/:id', async (req) => {
    ctx.userRepo.deleteProfile(req.params.id);
    return { status: 'removed' };
  });

  // ─── Watch history ────────────────────────────────────────────────────

  app.get<{ Params: { id: string } }>('/api/profiles/:id/history', async (req) => ({
    history: ctx.userRepo.getHistory(req.params.id),
  }));

  app.post<{
    Params: { id: string };
    Body: {
      contentId: string;
      addonId: string;
      position: number;
      duration?: number;
      completed?: boolean;
    };
  }>('/api/profiles/:id/progress', async (req) => {
    ctx.userRepo.saveProgress({
      profileId: req.params.id,
      contentId: req.body.contentId,
      addonId: req.body.addonId,
      position: req.body.position,
      ...(req.body.duration !== undefined ? { duration: req.body.duration } : {}),
      ...(req.body.completed !== undefined ? { completed: req.body.completed } : {}),
    });
    return { status: 'saved' };
  });

  // ─── Watchlist ────────────────────────────────────────────────────────

  app.get<{ Params: { id: string } }>('/api/profiles/:id/watchlist', async (req) => {
    const contentIds = ctx.userRepo.getWatchlist(req.params.id);
    const items = contentIds
      .map((id) => ctx.catalogRepo.findById(id))
      .filter((item): item is NonNullable<typeof item> => item !== null);
    return { items };
  });

  app.post<{ Params: { id: string }; Body: { contentId: string } }>(
    '/api/profiles/:id/watchlist',
    async (req) => {
      ctx.userRepo.addToWatchlist(req.params.id, req.body.contentId);
      return { status: 'added' };
    },
  );

  app.delete<{ Params: { id: string; contentId: string } }>(
    '/api/profiles/:id/watchlist/:contentId',
    async (req) => {
      ctx.userRepo.removeFromWatchlist(req.params.id, decodeURIComponent(req.params.contentId));
      return { status: 'removed' };
    },
  );
}
