/**
 * Cache em memória com TTL, deduplicação de requisições simultâneas e
 * reaproveitamento do último valor válido (stale) quando a origem falha.
 */

interface Entry<T> {
  value: T;
  storedAt: number;
}

export interface CacheResult<T> {
  value: T;
  stale: boolean;
  storedAt: number;
}

export class TtlCache {
  private entries = new Map<string, Entry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();

  constructor(
    private clock: () => number = Date.now,
    /** Idade máxima de um valor stale que ainda pode ser servido após falha. */
    private maxStaleMs = 30 * 60_000,
  ) {}

  async get<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<CacheResult<T>> {
    const now = this.clock();
    const hit = this.entries.get(key) as Entry<T> | undefined;
    if (hit && now - hit.storedAt < ttlMs) return { value: hit.value, stale: false, storedAt: hit.storedAt };

    let pending = this.inflight.get(key) as Promise<T> | undefined;
    if (!pending) {
      pending = load().finally(() => this.inflight.delete(key));
      this.inflight.set(key, pending);
    }
    try {
      const value = await pending;
      const storedAt = this.clock();
      this.entries.set(key, { value, storedAt });
      return { value, stale: false, storedAt };
    } catch (err) {
      if (hit && now - hit.storedAt < this.maxStaleMs) return { value: hit.value, stale: true, storedAt: hit.storedAt };
      throw err;
    }
  }

  clear() {
    this.entries.clear();
  }
}
