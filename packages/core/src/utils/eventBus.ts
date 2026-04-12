type Handler<T> = (payload: T) => void;

/**
 * Typed event emitter used to broadcast add-on lifecycle events
 * (addon:ready, addon:error, addon:unloaded) and playback state changes
 * between the main process modules without coupling them directly.
 */
export class EventBus<Events extends Record<string, unknown>> {
  private readonly handlers = new Map<keyof Events, Set<Handler<unknown>>>();

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => set!.delete(handler as Handler<unknown>);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const h of set) {
      try {
        (h as Handler<Events[K]>)(payload);
      } catch (err) {
        console.error(`[EventBus] handler for "${String(event)}" threw:`, err);
      }
    }
  }

  off<K extends keyof Events>(event: K, handler: Handler<Events[K]>): void {
    this.handlers.get(event)?.delete(handler as Handler<unknown>);
  }

  clear(): void {
    this.handlers.clear();
  }
}

/** Event shapes emitted by the main process */
export interface StreamVaultEvents {
  'addon:ready': { addonId: string };
  'addon:error': { addonId: string; message: string };
  'addon:unloaded': { addonId: string };
  'catalog:updated': { addonId: string; itemCount: number };
  [key: string]: unknown;
}

export const globalEventBus = new EventBus<StreamVaultEvents>();
