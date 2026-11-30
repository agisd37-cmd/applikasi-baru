import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycby9xFDTt4q6xE9f-8-tfIkIBDPm2uLKgfnqKIuxqobrt-LHQD6jFnxlzNRGeIdBv4s/exec';

let lastScriptHash: string | null = null;
let lastCheckedAt: string | null = null;
let cachedGasBundle: {url: string; hash: string; fetchedAt: string; bundle: unknown} | null = null;

function resolveAllowedGasUrl(candidate?: unknown): string | null {
  const raw = typeof candidate === 'string' && candidate.trim() ? candidate.trim() : DEFAULT_APPS_SCRIPT_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (
      parsed.hostname !== 'script.google.com' &&
      parsed.hostname !== 'script.googleusercontent.com'
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchGasEndpoint(gasUrl: string, queryParams: Record<string, string>, timeoutMs = 15000) {
  const target = new URL(gasUrl);
  Object.entries(queryParams).forEach(([k, v]) => target.searchParams.set(k, v));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target.toString(), {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'AZKO-Area7-Portal/2.0',
        Accept: 'application/json, text/html;q=0.9',
      },
    });
    const text = await response.text();
    return {ok: response.ok, status: response.status, text};
  } finally {
    clearTimeout(timeout);
  }
}

function tryParseJson(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENV_AUTH_USER = (process.env.APP_AUTH_USER || '').trim();
const ENV_AUTH_PASSWORD = process.env.APP_AUTH_PASSWORD || '';

type UserRole = 'AREA_MANAGER' | 'STORE_HEAD';

interface AuthSession {
  user: string;
  role: UserRole;
  storeScope: string;
  exp: number;
  jti: string;
}

interface ClaimedCredential {
  username: string;
  salt: string;
  hash: string;
}

interface VisitNoteRecord {
  id: string;
  storeId: string;
  storeName: string;
  author: string;
  status: 'Terjadwal' | 'Proses' | 'Selesai';
  note: string;
  targetDate: string;
  createdAt: string;
}

let claimedCredential: ClaimedCredential | null = null;
const revokedTokenIds = new Set<string>();
const visitNotesStore: VisitNoteRecord[] = [
  {
    id: 'vn-init-a369',
    storeId: 'A369',
    storeName: 'Living Plaza Cinere',
    author: 'Area Manager Area 7',
    status: 'Proses',
    note: 'Evaluasi display promo weekend & coaching Advisor untuk kenaikan UPT.',
    targetDate: '2026-11-30',
    createdAt: '2026-11-28T09:30:00.000Z',
  },
  {
    id: 'vn-init-a459',
    storeId: 'A459',
    storeName: 'Gandaria City',
    author: 'Area Manager Area 7',
    status: 'Terjadwal',
    note: 'Cek kesesuaian stok SLOC 1000 & percepatan clearance batch Discontinue.',
    targetDate: '2026-12-01',
    createdAt: '2026-11-28T10:15:00.000Z',
  },
];

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPasswordScrypt(password: string, saltHex: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(storedHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(payload: AuthSession): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token?: string): AuthSession | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthSession;
    if (!parsed || typeof parsed.user !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    if (revokedTokenIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerSession(req: express.Request): AuthSession | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return verifySessionToken(authHeader.slice(7).trim());
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const session = extractBearerSession(req);
  if (!session) {
    res.status(401).json({ok: false, error: 'Sesi tidak valid atau telah berakhir'});
    return;
  }
  (req as express.Request & {authSession?: AuthSession}).authSession = session;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true, service: 'azko-area7-portal', timestamp: new Date().toISOString()});
  });

  app.get('/api/auth/status', (req, res) => {
    const configured = Boolean(ENV_AUTH_PASSWORD) || Boolean(claimedCredential);
    const session = extractBearerSession(req);
    res.json({
      ok: true,
      configured,
      needsSetup: !configured,
      authenticated: Boolean(session),
      user: session?.user ?? null,
      role: session?.role ?? null,
      storeScope: session?.storeScope ?? null,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (ENV_AUTH_PASSWORD || claimedCredential) {
      res.status(409).json({ok: false, error: 'Akun sudah dikonfigurasi. Silakan masuk.'});
      return;
    }
    const body = req.body as {username?: unknown; password?: unknown} | undefined;
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!username || username.length < 3 || password.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'Username minimal 3 karakter dan kata sandi minimal 4 karakter.',
      });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    claimedCredential = {username, salt, hash};

    const session: AuthSession = {
      user: username,
      role: 'AREA_MANAGER',
      storeScope: 'ALL',
      exp: Date.now() + 12 * 3600 * 1000,
      jti: crypto.randomBytes(12).toString('hex'),
    };
    const token = signSessionToken(session);
    res.json({
      ok: true,
      token,
      user: session.user,
      role: session.role,
      storeScope: session.storeScope,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as {
      username?: unknown;
      password?: unknown;
      role?: unknown;
      storeScope?: unknown;
    } | undefined;
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!username || !password) {
      res.status(400).json({ok: false, error: 'Username dan kata sandi wajib diisi.'});
      return;
    }

    let valid = false;
    if (ENV_AUTH_PASSWORD) {
      const userMatches = ENV_AUTH_USER ? safeEqualText(username, ENV_AUTH_USER) : true;
      const passMatches = safeEqualText(password, ENV_AUTH_PASSWORD);
      valid = userMatches && passMatches;
    } else if (claimedCredential) {
      valid =
        safeEqualText(username, claimedCredential.username) &&
        verifyPasswordScrypt(password, claimedCredential.salt, claimedCredential.hash);
    } else {
      res.status(403).json({ok: false, error: 'Akun belum diaktivasi.'});
      return;
    }

    if (!valid) {
      res.status(401).json({ok: false, error: 'Username atau kata sandi salah.'});
      return;
    }

    const role: UserRole = body?.role === 'STORE_HEAD' ? 'STORE_HEAD' : 'AREA_MANAGER';
    const rawScope = typeof body?.storeScope === 'string' ? body.storeScope.trim().toUpperCase() : 'ALL';
    const storeScope =
      role === 'STORE_HEAD' && /^A\d{3}$/.test(rawScope) ? rawScope : 'ALL';

    const session: AuthSession = {
      user: username,
      role,
      storeScope,
      exp: Date.now() + 12 * 3600 * 1000,
      jti: crypto.randomBytes(12).toString('hex'),
    };
    const token = signSessionToken(session);
    res.json({
      ok: true,
      token,
      user: session.user,
      role: session.role,
      storeScope: session.storeScope,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = extractBearerSession(req);
    if (session) {
      revokedTokenIds.add(session.jti);
    }
    res.json({ok: true});
  });

  app.get('/api/notes', requireAuth, (req, res) => {
    const session = (req as express.Request & {authSession?: AuthSession}).authSession!;
    const filtered =
      session.role === 'STORE_HEAD' && session.storeScope !== 'ALL'
        ? visitNotesStore.filter((n) => n.storeId === session.storeScope)
        : visitNotesStore;
    res.json({ok: true, items: filtered});
  });

  app.post('/api/notes', requireAuth, (req, res) => {
    const session = (req as express.Request & {authSession?: AuthSession}).authSession!;
    const body = req.body as {
      storeId?: unknown;
      storeName?: unknown;
      status?: unknown;
      note?: unknown;
      targetDate?: unknown;
    } | undefined;
    const storeId = typeof body?.storeId === 'string' ? body.storeId.trim().toUpperCase() : '';
    const storeName = typeof body?.storeName === 'string' ? body.storeName.trim().slice(0, 80) : storeId;
    const noteText = typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : '';
    const status =
      body?.status === 'Proses' || body?.status === 'Selesai' ? body.status : 'Terjadwal';
    const targetDate =
      typeof body?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : new Date().toISOString().slice(0, 10);

    if (!/^A\d{3}$/.test(storeId) || !noteText) {
      res.status(400).json({ok: false, error: 'Kode toko dan catatan wajib diisi.'});
      return;
    }
    if (session.role === 'STORE_HEAD' && session.storeScope !== 'ALL' && storeId !== session.storeScope) {
      res.status(403).json({ok: false, error: 'Tidak memiliki akses ke toko ini.'});
      return;
    }

    const created: VisitNoteRecord = {
      id: `vn-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      storeId,
      storeName,
      author: session.user,
      status,
      note: noteText,
      targetDate,
      createdAt: new Date().toISOString(),
    };
    visitNotesStore.unshift(created);
    res.status(201).json({ok: true, item: created});
  });

  app.patch('/api/notes/:id', requireAuth, (req, res) => {
    const session = (req as express.Request & {authSession?: AuthSession}).authSession!;
    const item = visitNotesStore.find((n) => n.id === req.params.id);
    if (!item) {
      res.status(404).json({ok: false, error: 'Catatan tidak ditemukan.'});
      return;
    }
    if (
      session.role === 'STORE_HEAD' &&
      session.storeScope !== 'ALL' &&
      item.storeId !== session.storeScope
    ) {
      res.status(403).json({ok: false, error: 'Tidak memiliki akses ke catatan ini.'});
      return;
    }
    const body = req.body as {status?: unknown; note?: unknown} | undefined;
    if (body?.status === 'Terjadwal' || body?.status === 'Proses' || body?.status === 'Selesai') {
      item.status = body.status;
    }
    if (typeof body?.note === 'string' && body.note.trim()) {
      item.note = body.note.trim().slice(0, 500);
    }
    res.json({ok: true, item});
  });

  app.delete('/api/notes/:id', requireAuth, (req, res) => {
    const session = (req as express.Request & {authSession?: AuthSession}).authSession!;
    const idx = visitNotesStore.findIndex((n) => n.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ok: false, error: 'Catatan tidak ditemukan.'});
      return;
    }
    const target = visitNotesStore[idx];
    if (
      session.role === 'STORE_HEAD' &&
      session.storeScope !== 'ALL' &&
      target.storeId !== session.storeScope
    ) {
      res.status(403).json({ok: false, error: 'Tidak memiliki akses ke catatan ini.'});
      return;
    }
    visitNotesStore.splice(idx, 1);
    res.json({ok: true});
  });

  app.get('/api/gas-live', requireAuth, async (req, res) => {
    const gasUrl = resolveAllowedGasUrl(req.query.url);
    if (!gasUrl) {
      res.status(400).json({
        ok: false,
        mode: 'invalid_url',
        error: 'URL harus berupa HTTPS dari script.google.com',
      });
      return;
    }

    const computeBundleHash = (bundleObj: Record<string, unknown>): string => {
      const boot = bundleObj.boot as {meta?: {built?: string; dailyBuilt?: string; lastDn?: number}} | undefined;
      const hx = bundleObj.hx as {year?: number; last?: number; cur?: unknown} | undefined;
      const fingerprint = JSON.stringify({
        built: boot?.meta?.built ?? null,
        dailyBuilt: boot?.meta?.dailyBuilt ?? null,
        lastDn: boot?.meta?.lastDn ?? null,
        hxYear: hx?.year ?? null,
        hxLast: hx?.last ?? null,
        hxCur: hx?.cur ?? null,
      });
      return crypto.createHash('sha256').update(fingerprint).digest('hex').slice(0, 16);
    };

    const fetchParallelBundle = async (forceHx: boolean): Promise<Record<string, unknown> | null> => {
      const sectionNames = ['daily', 'core', 'dept', 'upt', 'seg', 'sid', 'inc', 'xm', 'inv'];
      const [bootRes, hxRes, ...secResults] = await Promise.all([
        fetchGasEndpoint(gasUrl, {api: 'boot'}, 20000).catch(() => null),
        fetchGasEndpoint(gasUrl, forceHx ? {api: 'hx', force: '1'} : {api: 'hx'}, 20000).catch(() => null),
        ...sectionNames.map((sec) =>
          fetchGasEndpoint(gasUrl, {api: 'section', name: sec}, 25000)
            .then((r) => ({sec, res: r}))
            .catch(() => ({sec, res: null})),
        ),
      ]);

      const bootJson = bootRes ? tryParseJson(bootRes.text) : null;
      if (!bootJson || (!bootJson.meta && !bootJson.settings)) {
        return null;
      }

      const bundle: Record<string, unknown> = {boot: bootJson};
      const hxJson = hxRes ? tryParseJson(hxRes.text) : null;
      if (hxJson && (hxJson.cur || hxJson.year)) {
        bundle.hx = hxJson;
      }

      for (const item of secResults) {
        if (!item.res) continue;
        const secJson = tryParseJson(item.res.text);
        if (secJson) {
          bundle[item.sec] = secJson;
        }
      }

      // Ensure essential daily/core/sid sections are present before declaring complete
      if (!bundle.daily || !bundle.core || !bundle.sid) {
        return null;
      }
      return bundle;
    };

    try {
      const force = req.query.force === '1';

      if (force) {
        try {
          await fetchGasEndpoint(gasUrl, {api: 'refresh'}, 35000);
        } catch {
          // Continue even if refresh hits lock/timeout; fresh hx + cached sections will still load
        }
      }

      let bundle = await fetchParallelBundle(force);

      // Mirror Kode.gs daily sync check: if hx has newer day than boot.meta.lastDn, trigger refresh once
      if (bundle && !force) {
        const meta = (bundle.boot as {meta?: {baseYear?: number; lastDn?: number}} | undefined)?.meta;
        const hx = bundle.hx as {year?: number; last?: number} | undefined;
        if (meta && hx?.year && typeof hx.last === 'number') {
          const baseYear = meta.baseYear || hx.year;
          const hxOff = Math.round((Date.UTC(hx.year, 0, 1) - Date.UTC(baseYear, 0, 1)) / 86400000);
          if (hxOff + hx.last > (meta.lastDn ?? -1)) {
            try {
              await fetchGasEndpoint(gasUrl, {api: 'refresh'}, 35000);
              const refreshed = await fetchParallelBundle(false);
              if (refreshed) bundle = refreshed;
            } catch {
              // Keep already-fetched parallel bundle if refresh times out
            }
          }
        }
      }

      if (bundle) {
        const hash = computeBundleHash(bundle);
        const changed = lastScriptHash !== null && lastScriptHash !== hash;
        lastScriptHash = hash;
        lastCheckedAt = new Date().toISOString();
        cachedGasBundle = {url: gasUrl, hash, fetchedAt: lastCheckedAt, bundle};
        res.json({
          ok: true,
          reachable: true,
          mode: 'live',
          changed,
          hash,
          fetchedAt: lastCheckedAt,
          bundle,
        });
        return;
      }

      // Fallback to single ?api=bundle call (up to 45s) if parallel endpoints didn't complete
      const result = await fetchGasEndpoint(
        gasUrl,
        force ? {api: 'bundle', force: '1'} : {api: 'bundle'},
        45000,
      );
      lastCheckedAt = new Date().toISOString();

      const json = tryParseJson(result.text);
      if (json && (json.boot || json.meta || json.daily || json.stores)) {
        const hash = computeBundleHash(json);
        const changed = lastScriptHash !== null && lastScriptHash !== hash;
        lastScriptHash = hash;
        cachedGasBundle = {url: gasUrl, hash, fetchedAt: lastCheckedAt, bundle: json};
        res.json({
          ok: true,
          reachable: true,
          mode: 'live',
          changed,
          hash,
          fetchedAt: lastCheckedAt,
          bundle: json,
        });
        return;
      }

      const htmlHash = crypto.createHash('sha256').update(result.text).digest('hex').slice(0, 16);
      const changed = lastScriptHash !== null && lastScriptHash !== htmlHash;
      lastScriptHash = htmlHash;
      const detectedViews = [
        'ringkasan',
        'sales',
        'dunia',
        'seg',
        'strat',
        'inc',
        'sid',
        'xmas',
        'upt',
        'inv',
        'market',
        'city',
        'setting',
      ].filter((v) => result.text.includes(v));

      res.json({
        ok: true,
        reachable: result.ok,
        mode: 'html_only',
        changed,
        hash: htmlHash,
        fetchedAt: lastCheckedAt,
        menuCount: detectedViews.length || 13,
        cachedBundle: cachedGasBundle?.url === gasUrl ? cachedGasBundle.bundle : null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghubungi Google Apps Script';
      res.status(200).json({
        ok: false,
        reachable: false,
        mode: 'offline',
        changed: false,
        hash: lastScriptHash,
        fetchedAt: lastCheckedAt || new Date().toISOString(),
        cachedBundle: cachedGasBundle?.url === gasUrl ? cachedGasBundle.bundle : null,
        error: message,
      });
    }
  });

  app.post('/api/gas-save', requireAuth, async (req, res) => {
    const body = req.body as {url?: string; action?: string; key?: string; value?: unknown} | undefined;
    const gasUrl = resolveAllowedGasUrl(body?.url);
    if (!gasUrl || !body?.action) {
      res.status(400).json({ok: false, error: 'Parameter tidak valid'});
      return;
    }

    try {
      const target = new URL(gasUrl);
      target.searchParams.set('api', body.action);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(target.toString(), {
        method: 'POST',
        redirect: 'follow',
        signal: controller.signal,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
      });
      clearTimeout(timeout);
      const text = await response.text();
      const json = tryParseJson(text);
      res.json({ok: !!json, result: json ?? null});
    } catch (error) {
      res.status(200).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Gagal menyimpan ke Apps Script',
      });
    }
  });

  app.get('/api/script-sync', requireAuth, async (req, res) => {
    const gasUrl = resolveAllowedGasUrl(req.query.url) ?? DEFAULT_APPS_SCRIPT_URL;
    try {
      const result = await fetchGasEndpoint(gasUrl, {}, 12000);
      const hash = crypto.createHash('sha256').update(result.text).digest('hex').slice(0, 16);
      const changed = lastScriptHash !== null && lastScriptHash !== hash;
      lastScriptHash = hash;
      lastCheckedAt = new Date().toISOString();

      const hasArea7Marker = result.text.includes('Area 7') || result.text.includes('AZKO Monitoring');
      const detectedViews = [
        'ringkasan',
        'sales',
        'dunia',
        'seg',
        'strat',
        'inc',
        'sid',
        'xmas',
        'upt',
        'inv',
        'market',
        'city',
        'setting',
      ].filter((v) => result.text.includes(v));

      res.json({
        reachable: result.ok,
        status: result.status,
        hash,
        changed,
        checkedAt: lastCheckedAt,
        hasArea7Marker,
        menuCount: detectedViews.length || 13,
        detectedViews,
        scriptUrl: gasUrl,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghubungi Google Apps Script';
      res.status(200).json({
        reachable: false,
        status: 0,
        hash: lastScriptHash,
        changed: false,
        checkedAt: lastCheckedAt || new Date().toISOString(),
        hasArea7Marker: false,
        menuCount: 13,
        detectedViews: [],
        scriptUrl: gasUrl,
        error: message,
      });
    }
  });

  app.get('/api/weather', requireAuth, async (_req, res) => {
    const locations = [
      {city: 'Jakarta Selatan', lat: -6.2615, lon: 106.8106},
      {city: 'Tangerang Selatan', lat: -6.2886, lon: 106.7179},
      {city: 'Depok', lat: -6.4025, lon: 106.7942},
      {city: 'Jakarta Pusat', lat: -6.1862, lon: 106.8341},
      {city: 'Bekasi', lat: -6.2383, lon: 106.9756},
    ];

    try {
      const lats = locations.map((l) => l.lat).join(',');
      const lons = locations.map((l) => l.lon).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FJakarta`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const r = await fetch(url, {signal: controller.signal});
      clearTimeout(timeout);

      if (!r.ok) {
        throw new Error(`Open-Meteo HTTP ${r.status}`);
      }
      const data = (await r.json()) as Array<{
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          precipitation?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      }>;

      const items = locations.map((loc, idx) => {
        const cur = Array.isArray(data) ? data[idx]?.current : undefined;
        return {
          city: loc.city,
          temp: cur?.temperature_2m ?? 30,
          humidity: cur?.relative_humidity_2m ?? 72,
          precipitation: cur?.precipitation ?? 0,
          weatherCode: cur?.weather_code ?? 2,
          windSpeed: cur?.wind_speed_10m ?? 11,
        };
      });

      res.json({ok: true, updatedAt: new Date().toISOString(), items});
    } catch {
      res.json({
        ok: false,
        updatedAt: new Date().toISOString(),
        items: locations.map((loc, i) => ({
          city: loc.city,
          temp: 29 + (i % 3),
          humidity: 72 + i * 2,
          precipitation: i === 2 ? 1.4 : 0,
          weatherCode: i === 2 ? 61 : 2,
          windSpeed: 10 + i,
        })),
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AZKO Area 7 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
