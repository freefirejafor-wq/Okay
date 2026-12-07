import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type SubscriptionPlan =
  | 'trial1h'
  | 'trial6h'
  | 'trial12h'
  | 'trial24h'
  | 'trial3d'
  | 'trial7d'
  | '15d'
  | '1m'
  | '2m'
  | '3m'
  | '6m'
  | '1y'
  | 'lifetime';

export interface PlanDefinition {
  id: SubscriptionPlan;
  label: string;
  durationMs: number | null; // null = lifetime
  durationDays: number | null; // fractional for hourly trials, null = lifetime
  defaultDailyLimit: number;
  defaultMinuteLimit: number;
}

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, PlanDefinition> = {
  trial1h: { id: 'trial1h', label: '1-Hour Demo', durationMs: 1 * HOUR_MS, durationDays: 1 / 24, defaultDailyLimit: 300, defaultMinuteLimit: 60 },
  trial6h: { id: 'trial6h', label: '6-Hour Trial', durationMs: 6 * HOUR_MS, durationDays: 6 / 24, defaultDailyLimit: 600, defaultMinuteLimit: 60 },
  trial12h: { id: 'trial12h', label: '12-Hour Trial', durationMs: 12 * HOUR_MS, durationDays: 12 / 24, defaultDailyLimit: 1000, defaultMinuteLimit: 60 },
  trial24h: { id: 'trial24h', label: '24-Hour Trial', durationMs: 24 * HOUR_MS, durationDays: 1, defaultDailyLimit: 2000, defaultMinuteLimit: 60 },
  trial3d: { id: 'trial3d', label: '3-Day Trial', durationMs: 3 * DAY_MS, durationDays: 3, defaultDailyLimit: 3000, defaultMinuteLimit: 80 },
  trial7d: { id: 'trial7d', label: '7-Day Trial', durationMs: 7 * DAY_MS, durationDays: 7, defaultDailyLimit: 5000, defaultMinuteLimit: 100 },
  '15d': { id: '15d', label: '15 Days (Unlimited)', durationMs: 15 * DAY_MS, durationDays: 15, defaultDailyLimit: 0, defaultMinuteLimit: 120 },
  '1m': { id: '1m', label: '1 Month (Unlimited)', durationMs: 30 * DAY_MS, durationDays: 30, defaultDailyLimit: 0, defaultMinuteLimit: 180 },
  '2m': { id: '2m', label: '2 Months (Unlimited)', durationMs: 60 * DAY_MS, durationDays: 60, defaultDailyLimit: 0, defaultMinuteLimit: 240 },
  '3m': { id: '3m', label: '3 Months (Unlimited)', durationMs: 90 * DAY_MS, durationDays: 90, defaultDailyLimit: 0, defaultMinuteLimit: 300 },
  '6m': { id: '6m', label: '6 Months (Unlimited)', durationMs: 180 * DAY_MS, durationDays: 180, defaultDailyLimit: 0, defaultMinuteLimit: 400 },
  '1y': { id: '1y', label: '1 Year (Unlimited)', durationMs: 365 * DAY_MS, durationDays: 365, defaultDailyLimit: 0, defaultMinuteLimit: 500 },
  lifetime: { id: 'lifetime', label: 'Lifetime (Unlimited)', durationMs: null, durationDays: null, defaultDailyLimit: 0, defaultMinuteLimit: 600 },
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
  remainingDaily?: number | null; // null = unlimited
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
  private lastCloudSyncAt = 0;
  private cloudRefreshPromise: Promise<void> | null = null;

  // Ephemeral in-memory rate-limit counters (never written to DB -> 0 DB pressure!)
  private minuteBuckets = new Map<string, { window: number; count: number }>();
  private dailyBuckets = new Map<string, { day: string; count: number }>();

  constructor(baseDir: string) {
    const resolvedBase = process.env.VERCEL ? '/tmp/cinepulse-data' : baseDir;
    this.dataDir = path.resolve(resolvedBase, '.data');
    this.filePath = path.resolve(this.dataDir, 'api-keys.json');
    if (!this.filePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid data directory path');
    }
    const envSecret = (process.env.SESSION_SECRET || process.env.ADMIN_API_SECRET || '').trim();
    this.sessionSecret = envSecret
      ? crypto.createHash('sha256').update(envSecret).digest()
      : crypto.randomBytes(32);

    // Lazy flush at most once every 60 seconds -> keeps Free Upstash Redis under ~1,440 writes/day even at 100k API hits!
    if (!process.env.VERCEL) {
      setInterval(() => {
        if (this.dirty) {
          void this.persistNow().catch(() => {});
        }
        this.pruneEphemeralBuckets();
      }, 60_000).unref();
    }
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
            this.lastCloudSyncAt = Date.now();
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

  async refreshFromCloudIfStale(force = false, maxAgeMs = 15_000): Promise<void> {
    const upstash = this.getUpstashConfig();
    if (!upstash) return;
    const now = Date.now();
    if (!force && now - this.lastCloudSyncAt < maxAgeMs) return;
    if (this.cloudRefreshPromise) return this.cloudRefreshPromise;

    this.cloudRefreshPromise = (async () => {
      try {
        const res = await fetch(`${upstash.url}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
          headers: { Authorization: `Bearer ${upstash.token}` },
          signal: AbortSignal.timeout(3500),
        });
        if (res.ok) {
          const json = (await res.json()) as { result?: string | null };
          if (typeof json.result === 'string' && json.result.startsWith('{')) {
            this.hydrate(JSON.parse(json.result) as PersistedRegistry);
          }
          this.lastCloudSyncAt = Date.now();
        }
      } catch {
        // Keep current in-memory registry if Redis temporarily times out
      } finally {
        this.cloudRefreshPromise = null;
      }
    })();

    return this.cloudRefreshPromise;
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
    this.lastCloudSyncAt = Date.now();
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
      '1h': 'trial1h',
      '1hr': 'trial1h',
      '1hour': 'trial1h',
      trial1h: 'trial1h',
      demo: 'trial1h',
      '6h': 'trial6h',
      '6hr': 'trial6h',
      trial6h: 'trial6h',
      '12h': 'trial12h',
      '12hr': 'trial12h',
      trial12h: 'trial12h',
      '24h': 'trial24h',
      '24hr': 'trial24h',
      '1d': 'trial24h',
      trial24h: 'trial24h',
      trial1d: 'trial24h',
      trial: 'trial24h',
      trial3d: 'trial3d',
      '3d': 'trial3d',
      trial7d: 'trial7d',
      '7d': 'trial7d',
      '15d': '15d',
      '2w': '15d',
      '1m': '1m',
      '30d': '1m',
      month: '1m',
      '2m': '2m',
      '60d': '2m',
      '3m': '3m',
      '90d': '3m',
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
    const expiresAt = planDef.durationMs ? now + planDef.durationMs : null;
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
      dailyLimit:
        input.dailyLimit === 0
          ? 0
          : typeof input.dailyLimit === 'number' && Number.isFinite(input.dailyLimit) && input.dailyLimit > 0
            ? Math.max(50, Math.min(10_000_000, Math.round(input.dailyLimit)))
            : planDef.defaultDailyLimit,
      minuteLimit:
        input.minuteLimit === 0
          ? 0
          : typeof input.minuteLimit === 'number' && Number.isFinite(input.minuteLimit) && input.minuteLimit > 0
            ? Math.max(10, Math.min(10_000, Math.round(input.minuteLimit)))
            : planDef.defaultMinuteLimit,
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
    rec.expiresAt = planDef.durationMs ? baseTime + planDef.durationMs : null;
    if (planDef.defaultDailyLimit === 0 || rec.dailyLimit === 0) {
      rec.dailyLimit = 0; // Unlimited
    } else {
      rec.dailyLimit = Math.max(rec.dailyLimit, planDef.defaultDailyLimit);
    }
    if (planDef.defaultMinuteLimit === 0 || rec.minuteLimit === 0) {
      rec.minuteLimit = 0;
    } else {
      rec.minuteLimit = Math.max(rec.minuteLimit, planDef.defaultMinuteLimit);
    }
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

  async updateKeyQuota(
    identifier: string,
    dailyLimit: number,
    minuteLimit?: number
  ): Promise<ApiKeyRecord | null> {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    rec.dailyLimit = dailyLimit <= 0 ? 0 : Math.max(50, Math.min(10_000_000, Math.round(dailyLimit)));
    if (typeof minuteLimit === 'number' && Number.isFinite(minuteLimit)) {
      rec.minuteLimit = minuteLimit <= 0 ? 0 : Math.max(10, Math.min(10_000, Math.round(minuteLimit)));
    }
    await this.persistNow();
    return rec;
  }

  resetDailyQuota(identifier: string): ApiKeyRecord | null {
    const rec = this.findByIdOrPrefix(identifier);
    if (!rec) return null;
    this.dailyBuckets.delete(rec.id);
    this.minuteBuckets.delete(rec.id);
    return rec;
  }

  async purgeExpiredKeys(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [id, rec] of this.keys.entries()) {
      if (rec.expiresAt !== null && rec.expiresAt <= now) {
        this.keys.delete(id);
        this.hashIndex.delete(rec.keyHash);
        this.dailyBuckets.delete(id);
        this.minuteBuckets.delete(id);
        removed += 1;
      }
    }
    if (removed > 0) {
      await this.persistNow();
    }
    return removed;
  }

  listExpiringSoon(withinHours = 24): Array<Omit<ApiKeyRecord, 'keyHash'> & { todayHits: number; isExpired: boolean }> {
    const now = Date.now();
    const horizon = now + Math.max(1, withinHours) * HOUR_MS;
    return this.listKeys()
      .filter((k) => k.status === 'active' && k.expiresAt !== null && k.expiresAt > now && k.expiresAt <= horizon)
      .sort((a, b) => (a.expiresAt || 0) - (b.expiresAt || 0));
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

    // Per-minute sliding counter (in-memory; 0 = unlimited)
    const nowMin = Math.floor(now / 60_000);
    const mb = this.minuteBuckets.get(rec.id);
    if (!mb || mb.window !== nowMin) {
      this.minuteBuckets.set(rec.id, { window: nowMin, count: 1 });
    } else {
      if (rec.minuteLimit > 0 && mb.count >= rec.minuteLimit) {
        return { ok: false, status: 429, error: `Rate limit exceeded (${rec.minuteLimit}/min). Slow down briefly.` };
      }
      mb.count += 1;
    }

    // Daily counter (in-memory; 0 = unlimited)
    const today = this.todayUtc();
    const db = this.dailyBuckets.get(rec.id);
    let todayCount = 1;
    if (!db || db.day !== today) {
      this.dailyBuckets.set(rec.id, { day: today, count: 1 });
    } else {
      if (rec.dailyLimit > 0 && db.count >= rec.dailyLimit) {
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
      remainingDaily: rec.dailyLimit === 0 ? null : Math.max(0, rec.dailyLimit - todayCount),
    };
  }
}
