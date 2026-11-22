import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type SubscriptionPlan =
  | 'trial3d'
  | 'trial7d'
  | '1m'
  | '2m'
  | '6m'
  | '1y'
  | 'lifetime';

export interface PlanDefinition {
  id: SubscriptionPlan;
  label: string;
  durationDays: number | null; // null = lifetime
  defaultDailyLimit: number;
  defaultMinuteLimit: number;
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, PlanDefinition> = {
  trial3d: { id: 'trial3d', label: '3-Day Trial', durationDays: 3, defaultDailyLimit: 500, defaultMinuteLimit: 30 },
  trial7d: { id: 'trial7d', label: '7-Day Trial', durationDays: 7, defaultDailyLimit: 1000, defaultMinuteLimit: 40 },
  '1m': { id: '1m', label: '1 Month', durationDays: 30, defaultDailyLimit: 15000, defaultMinuteLimit: 90 },
  '2m': { id: '2m', label: '2 Months', durationDays: 60, defaultDailyLimit: 25000, defaultMinuteLimit: 120 },
  '6m': { id: '6m', label: '6 Months', durationDays: 180, defaultDailyLimit: 50000, defaultMinuteLimit: 180 },
  '1y': { id: '1y', label: '1 Year', durationDays: 365, defaultDailyLimit: 100000, defaultMinuteLimit: 240 },
  lifetime: { id: 'lifetime', label: 'Lifetime', durationDays: null, defaultDailyLimit: 250000, defaultMinuteLimit: 300 },
};

export interface ApiKeyRecord {
  id: string;
  prefix: string; // e.g. cp_live_a1b2c3d4
  keyHash: string; // SHA-256 hex (never store raw secret in DB)
  label: string;
  plan: SubscriptionPlan;
  status: 'active' | 'paused' | 'revoked';
  createdAt: number;
  expiresAt: number | null; // null = lifetime
  allowedDomains: string[]; // e.g. ["mysite.com"] — empty = any website
  allowedPackages: string[]; // e.g. ["com.client.app"] — empty = any APK
  dailyLimit: number;
  minuteLimit: number;
  totalHits: number;
  lastUsedAt: number | null;
}

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: number;
}

interface PersistedRegistry {
  version: 1;
  updatedAt: number;
  adminCredential: AdminCredential | null;
  keys: ApiKeyRecord[];
}

export interface KeyValidationResult {
  ok: boolean;
  status?: number;
  error?: string;
  record?: ApiKeyRecord;
  remainingDaily?: number;
}

const MAX_KEYS_STORED = 2000; // hard cap so registry JSON always stays < 500 KB
const UPSTASH_KEY = 'cinepulse:api_registry_v1';

export class ZeroBloatApiKeyStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private readonly sessionSecret: Buffer;
  private keys = new Map<string, ApiKeyRecord>(); // id -> record
  private hashIndex = new Map<string, string>(); // keyHash -> id
  private adminCredential: AdminCredential | null = null;
  private dirty = false;
  private loaded = false;

  // Ephemeral in-memory rate-limit counters (never written to DB -> 0 DB pressure!)
  private minuteBuckets = new Map<string, { window: number; count: number }>();
  private dailyBuckets = new Map<string, { day: string; count: number }>();

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    this.filePath = path.resolve(this.dataDir, 'api-keys.json');
    if (!this.filePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid data directory path');
    }
    const envSecret = (process.env.SESSION_SECRET || '').trim();
    this.sessionSecret = envSecret
      ? crypto.createHash('sha256').update(envSecret).digest()
      : crypto.randomBytes(32);

    // Lazy flush at most once every 60 seconds -> keeps Free Upstash Redis under ~1,440 writes/day even at 100k API hits!
    setInterval(() => {
      if (this.dirty) {
        void this.persistNow().catch(() => {});
      }
      this.pruneEphemeralBuckets();
    }, 60_000).unref();
  }

  private getUpstashConfig(): { url: string; token: string } | null {
    const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
    const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
    if (!url || !token || !url.startsWith('https://')) return null;
    return { url, token };
  }

  getStorageBackendLabel(): string {
    return this.getUpstashConfig() ? 'Upstash Redis REST (Free Cloud · Lazy Sync)' : 'Local JSON (.data/api-keys.json · Zero-Bloat)';
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    const upstash = this.getUpstashConfig();

    if (upstash) {
      try {
        const res = await fetch(`${upstash.url}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
          headers: { Authorization: `Bearer ${upstash.token}` },
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const json = (await res.json()) as { result?: string | null };
          if (typeof json.result === 'string' && json.result.startsWith('{')) {
            this.hydrate(JSON.parse(json.result) as PersistedRegistry);
            return;
          }
        }
      } catch (err) {
        console.warn('Upstash read skipped, falling back to local file:', (err as Error)?.message);
      }
    }

    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        if (raw.trim().startsWith('{')) {
          this.hydrate(JSON.parse(raw) as PersistedRegistry);
        }
      }
    } catch (err) {
      console.warn('Local API key file init warning:', (err as Error)?.message);
    }
  }

  private hydrate(reg: PersistedRegistry): void {
    this.keys.clear();
    this.hashIndex.clear();
    this.adminCredential = reg.adminCredential || null;
    for (const k of Array.isArray(reg.keys) ? reg.keys.slice(0, MAX_KEYS_STORED) : []) {
      if (k && typeof k.id === 'string' && typeof k.keyHash === 'string') {
        this.keys.set(k.id, k);
        this.hashIndex.set(k.keyHash, k.id);
      }
    }
  }

  private buildSnapshot(): PersistedRegistry {
    return {
      version: 1,
      updatedAt: Date.now(),
      adminCredential: this.adminCredential,
      keys: Array.from(this.keys.values()).slice(0, MAX_KEYS_STORED),
    };
  }

  async persistNow(): Promise<void> {
    this.dirty = false;
    const payload = JSON.stringify(this.buildSnapshot());
    const upstash = this.getUpstashConfig();

    if (upstash) {
      try {
        await fetch(`${upstash.url}/set/${encodeURIComponent(UPSTASH_KEY)}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${upstash.token}`,
            'Content-Type': 'text/plain; charset=utf-8',
          },
          body: payload,
          signal: AbortSignal.timeout(5000),
        });
      } catch (err) {
        console.warn('Upstash persist failed:', (err as Error)?.message);
      }
    }

    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, payload, 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Read-only serverless filesystem is fine when Upstash is configured
    }
  }

  private pruneEphemeralBuckets(): void {
    const nowMin = Math.floor(Date.now() / 60_000);
    for (const [k, v] of this.minuteBuckets) {
      if (v.window < nowMin - 1) this.minuteBuckets.delete(k);
    }
    const today = this.todayUtc();
    for (const [k, v] of this.dailyBuckets) {
      if (v.day !== today) this.dailyBuckets.delete(k);
    }
  }

  private todayUtc(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private hashKey(rawKey: string): string {
    return crypto.createHash('sha256').update(rawKey.trim()).digest('hex');
  }

  // ---- Admin Auth (Env override -> first-run scrypt claim -> HMAC Bearer Token) ----

  isAdminSetupRequired(): boolean {
    const envSecret = (process.env.ADMIN_API_SECRET || '').trim();
    if (envSecret.length > 0) return false;
    return this.adminCredential === null;
  }

  async claimFirstRunAdminPassword(password: string): Promise<{ ok: boolean; error?: string }> {
    const envSecret = (process.env.ADMIN_API_SECRET || '').trim();
    if (envSecret.length > 0) {
      return { ok: false, error: 'Admin password is already configured via ADMIN_API_SECRET.' };
    }
    if (this.adminCredential !== null) {
      return { ok: false, error: 'Admin password has already been claimed.' };
    }
    const clean = password.trim();
    if (clean.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters long.' };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
    this.adminCredential = { salt, hash: derived, claimedAt: Date.now() };
    await this.persistNow();
    return { ok: true };
  }

  verifyAdminPassword(candidate: string): boolean {
    const clean = (candidate || '').trim();
    if (!clean) return false;

    const envSecret = (process.env.ADMIN_API_SECRET || '').trim();
    if (envSecret.length > 0) {
      const a = crypto.createHash('sha256').update(clean).digest();
      const b = crypto.createHash('sha256').update(envSecret).digest();
      return crypto.timingSafeEqual(a, b);
    }

    if (!this.adminCredential) return false;
    const derived = crypto.scryptSync(clean, this.adminCredential.salt, 64);
    const stored = Buffer.from(this.adminCredential.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  issueAdminSessionToken(): { token: string; expiresAt: number } {
    const expiresAt = Date.now() + 12 * 60 * 60_000; // 12h in-memory bearer session
    const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: expiresAt })).toString('base64url');
    const sig = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  verifyAdminSessionToken(token: string): boolean {
    const parts = (token || '').trim().split('.');
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    const expected = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string; exp?: number };
      return data.role === 'admin' && typeof data.exp === 'number' && data.exp > Date.now();
    } catch {
      return false;
    }
  }

  // ---- API Key CRUD ----

  normalizePlan(raw: string): SubscriptionPlan | null {
    const low = (raw || '').trim().toLowerCase();
    const map: Record<string, SubscriptionPlan> = {
      trial: 'trial3d',
      trial3d: 'trial3d',
      '3d': 'trial3d',
      trial7d: 'trial7d',
      '7d': 'trial7d',
      '1m': '1m',
      '30d': '1m',
      month: '1m',
      '2m': '2m',
      '60d': '2m',
      '6m': '6m',
      '180d': '6m',
      '1y': '1y',
      '365d': '1y',
      year: '1y',
      lifetime: 'lifetime',
      life: 'lifetime',
      forever: 'lifetime',
    };
    return map[low] || null;
  }

  async createKey(input: {
    label: string;
    plan: SubscriptionPlan;
    allowedDomains?: string[];
    allowedPackages?: string[];
    dailyLimit?: number;
    minuteLimit?: number;
  }): Promise<{ rawKey: string; record: ApiKeyRecord }> {
    if (this.keys.size >= MAX_KEYS_STORED) {
      throw new Error(`Maximum key limit (${MAX_KEYS_STORED}) reached. Delete unused keys first.`);
    }
    const planDef = SUBSCRIPTION_PLANS[input.plan];
    const secretHex = crypto.randomBytes(20).toString('hex');
    const rawKey = `cp_live_${secretHex}`;
    const now = Date.now();
    const expiresAt = planDef.durationDays ? now + planDef.durationDays * 86_400_000 : null;
    const id = crypto.randomBytes(6).toString('hex');

    const record: ApiKeyRecord = {
      id,
      prefix: rawKey.slice(0, 16),
      keyHash: this.hashKey(rawKey),
      label: (input.label || 'Client Key').trim().slice(0, 60),
      plan: input.plan,
      status: 'active',
      createdAt: now,
      expiresAt,
      allowedDomains: (input.allowedDomains || [])
        .map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
        .filter(Boolean)
        .slice(0, 10),
      allowedPackages: (input.allowedPackages || [])
        .map((p) => p.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10),
      dailyLimit: Math.max(50, Math.min(1_000_000, Number(input.dailyLimit) || planDef.defaultDailyLimit)),
      minuteLimit: Math.max(5, Math.min(2000, Number(input.minuteLimit) || planDef.defaultMinuteLimit)),
      totalHits: 0,
      lastUsedAt: null,
    };

    this.keys.set(record.id, record);
    this.hashIndex.set(record.keyHash, record.id);
    await this.persistNow();
    return { rawKey, record };
  }

  findByIdOrPrefix(identifier: string): ApiKeyRecord | null {
    const clean = (identifier || '').trim();
    if (!clean) return null;
    const direct = this.keys.get(clean);
    if (direct) return direct;
    const byHash = this.hashIndex.get(this.hashKey(clean));
    if (byHash) return this.keys.get(byHash) || null;
    for (const rec of this.keys.values()) {
      if (rec.prefix.toLowerCase() === clean.toLowerCase() || rec.prefix.toLowerCase().startsWith(clean.toLowerCase())) {
        return rec;
      }
    }
    return null;
  }

  async renewKey(identifier: string, plan: SubscriptionPlan): Promise<ApiKeyRecord | null> {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    const planDef = SUBSCRIPTION_PLANS[plan];
    const baseTime = rec.expiresAt && rec.expiresAt > Date.now() ? rec.expiresAt : Date.now();
    rec.plan = plan;
    rec.status = 'active';
    rec.expiresAt = planDef.durationDays ? baseTime + planDef.durationDays * 86_400_000 : null;
    rec.dailyLimit = Math.max(rec.dailyLimit, planDef.defaultDailyLimit);
    rec.minuteLimit = Math.max(rec.minuteLimit, planDef.defaultMinuteLimit);
    await this.persistNow();
    return rec;
  }

  async setKeyStatus(identifier: string, status: 'active' | 'paused' | 'revoked'): Promise<ApiKeyRecord | null> {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    rec.status = status;
    await this.persistNow();
    return rec;
  }

  async rotateKey(identifier: string): Promise<{ rawKey: string; record: ApiKeyRecord } | null> {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    this.hashIndex.delete(rec.keyHash);
    const secretHex = crypto.randomBytes(20).toString('hex');
    const rawKey = `cp_live_${secretHex}`;
    rec.prefix = rawKey.slice(0, 16);
    rec.keyHash = this.hashKey(rawKey);
    rec.status = 'active';
    this.hashIndex.set(rec.keyHash, rec.id);
    await this.persistNow();
    return { rawKey, record: rec };
  }

  isValidKeyQuick(rawKey: string, originOrRefererHost: string, appPackage: string): boolean {
    const clean = (rawKey || '').trim();
    if (!clean) return false;
    const id = this.hashIndex.get(this.hashKey(clean));
    if (!id) return false;
    const rec = this.keys.get(id);
    if (!rec || rec.status !== 'active') return false;
    if (rec.expiresAt !== null && rec.expiresAt <= Date.now()) return false;
    if (rec.allowedDomains.length > 0 && originOrRefererHost) {
      const host = originOrRefererHost.toLowerCase();
      if (!rec.allowedDomains.some((d) => host === d || host.endsWith(`.${d}`))) {
        return false;
      }
    }
    if (rec.allowedPackages.length > 0) {
      const pkg = (appPackage || '').trim().toLowerCase();
      if (!pkg || !rec.allowedPackages.includes(pkg)) return false;
    }
    return true;
  }

  async deleteKey(identifier: string): Promise<boolean> {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return false;
    this.keys.delete(rec.id);
    this.hashIndex.delete(rec.keyHash);
    await this.persistNow();
    return true;
  }

  listKeys(): Array<Omit<ApiKeyRecord, 'keyHash'> & { todayHits: number; isExpired: boolean }> {
    const today = this.todayUtc();
    const now = Date.now();
    return Array.from(this.keys.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(({ keyHash: _omit, ...rest }) => {
        const db = this.dailyBuckets.get(rest.id);
        const todayHits = db && db.day === today ? db.count : 0;
        const isExpired = rest.expiresAt !== null && rest.expiresAt <= now;
        return { ...rest, todayHits, isExpired };
      });
  }

  getStats() {
    const now = Date.now();
    const all = Array.from(this.keys.values());
    const active = all.filter((k) => k.status === 'active' && (k.expiresAt === null || k.expiresAt > now)).length;
    const expired = all.filter((k) => k.expiresAt !== null && k.expiresAt <= now).length;
    const pausedOrRevoked = all.filter((k) => k.status !== 'active').length;
    const totalHits = all.reduce((acc, k) => acc + k.totalHits, 0);
    const approxBytes = Buffer.byteLength(JSON.stringify(this.buildSnapshot()), 'utf8');
    return {
      totalKeys: all.length,
      activeKeys: active,
      expiredKeys: expired,
      pausedOrRevokedKeys: pausedOrRevoked,
      totalHits,
      storageBytes: approxBytes,
      storageBackend: this.getStorageBackendLabel(),
    };
  }

  // ---- Fast O(1) Request Gate for /api/v1/* ----

  validateRequestKey(rawKey: string, originOrRefererHost: string, appPackage: string): KeyValidationResult {
    const clean = (rawKey || '').trim();
    if (!clean) {
      return { ok: false, status: 401, error: 'Missing API key. Send x-api-key header or ?api_key= parameter.' };
    }
    const id = this.hashIndex.get(this.hashKey(clean));
    if (!id) {
      return { ok: false, status: 403, error: 'Invalid API key.' };
    }
    const rec = this.keys.get(id);
    if (!rec) {
      return { ok: false, status: 403, error: 'Invalid API key.' };
    }
    if (rec.status !== 'active') {
      return { ok: false, status: 403, error: `API key is ${rec.status}. Contact admin.` };
    }
    const now = Date.now();
    if (rec.expiresAt !== null && rec.expiresAt <= now) {
      return { ok: false, status: 403, error: 'API key has expired. Please renew your plan.' };
    }

    // Optional Website Domain Lock
    if (rec.allowedDomains.length > 0 && originOrRefererHost) {
      const host = originOrRefererHost.toLowerCase();
      const matched = rec.allowedDomains.some((d) => host === d || host.endsWith(`.${d}`));
      if (!matched) {
        return { ok: false, status: 403, error: `Domain "${host}" is not authorized for this API key.` };
      }
    }

    // Optional Android APK Package Lock
    if (rec.allowedPackages.length > 0) {
      const pkg = (appPackage || '').trim().toLowerCase();
      if (!pkg || !rec.allowedPackages.includes(pkg)) {
        return { ok: false, status: 403, error: 'App package is not authorized for this API key (send X-App-Package header).' };
      }
    }

    // Per-minute sliding counter (in-memory)
    const nowMin = Math.floor(now / 60_000);
    const mb = this.minuteBuckets.get(rec.id);
    if (!mb || mb.window !== nowMin) {
      this.minuteBuckets.set(rec.id, { window: nowMin, count: 1 });
    } else {
      if (mb.count >= rec.minuteLimit) {
        return { ok: false, status: 429, error: `Rate limit exceeded (${rec.minuteLimit}/min). Slow down briefly.` };
      }
      mb.count += 1;
    }

    // Daily counter (in-memory)
    const today = this.todayUtc();
    const db = this.dailyBuckets.get(rec.id);
    let todayCount = 1;
    if (!db || db.day !== today) {
      this.dailyBuckets.set(rec.id, { day: today, count: 1 });
    } else {
      if (db.count >= rec.dailyLimit) {
        return { ok: false, status: 429, error: `Daily quota exceeded (${rec.dailyLimit}/day).` };
      }
      db.count += 1;
      todayCount = db.count;
    }

    rec.totalHits += 1;
    rec.lastUsedAt = now;
    this.dirty = true; // flushed lazily once per minute

    return {
      ok: true,
      record: rec,
      remainingDaily: Math.max(0, rec.dailyLimit - todayCount),
    };
  }
}
