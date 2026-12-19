/**
 * Data Store Abstraction
 *
 * Storage priority for WRITES:
 *   1. GitHub API  (GITHUB_TOKEN + GITHUB_REPO) → commits JSON to repo → Vercel auto-redeploys
 *   2. Upstash Redis (KV_REST_API_URL + KV_REST_API_TOKEN) → writes to KV store
 *   3. Filesystem → local dev only (fails silently on Vercel)
 *
 * Storage priority for READS:
 *   1. In-memory cache (populated on every write — instant feedback in admin UI)
 *   2. Upstash Redis (if configured)
 *   3. Filesystem (the JSON files bundled at build time)
 *
 * ⚠️  On Vercel, you MUST configure either:
 *     - GITHUB_TOKEN + GITHUB_REPO (recommended — changes commit to repo, trigger redeploy)
 *     - KV_REST_API_URL + KV_REST_API_TOKEN (Upstash Redis — instant persistence)
 *     Without one of these, admin changes will NOT persist between requests.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import path from "path";
import type { Project } from "@/data/projects";
import { mergeProjectDefaults } from "@/lib/project-sync";

// ── In-memory cache (reflects writes immediately within a warm instance) ──
const memStore: Record<string, unknown> = {};

// ── Redis client (lazy-loaded to avoid bundling @upstash/redis when unused) ──
let redisClient: any = null;
let redisLoadAttempted = false;

async function getRedis() {
  if (redisClient) return redisClient;
  if (redisLoadAttempted) return null;

  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    redisLoadAttempted = true;
    return null;
  }

  try {
    const { Redis } = await import("@upstash/redis");
    redisClient = new Redis({ url, token });
    return redisClient;
  } catch (err) {
    console.error("[DataStore] Failed to initialize Redis client:", err);
    redisLoadAttempted = true;
    return null;
  }
}

export const USE_KV = !!(
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
);
export const USE_GITHUB = !!(
  process.env.GITHUB_TOKEN && process.env.GITHUB_REPO
);

/**
 * Returns a human-readable description of the active storage backend.
 */
export function getStorageInfo(): {
  backend: string;
  writable: boolean;
  message: string;
} {
  if (USE_GITHUB) {
    return {
      backend: "GitHub API",
      writable: true,
      message: `Writing to ${process.env.GITHUB_REPO} → Vercel auto-redeploys`,
    };
  }
  if (USE_KV) {
    return {
      backend: "Upstash Redis/KV",
      writable: true,
      message: "Persisting to Redis — changes are instant",
    };
  }
  // Filesystem — only works locally
  return {
    backend: "Filesystem",
    writable: false,
    message:
      "⚠️  No persistent storage configured. Admin changes will NOT survive redeployments. Add GITHUB_TOKEN + GITHUB_REPO or KV_REST_API_URL + KV_REST_API_TOKEN to your Vercel env vars.",
  };
}

// ── KV key prefix ──────────────────────────────────────────
const KEY_PREFIX = "portfolio:";

// ── Local file paths ───────────────────────────────────────
const DATA_DIR = path.join(process.cwd(), "data");

const SECTION_FILES: Record<string, string> = {
  services: path.join(DATA_DIR, "services.json"),
  faq: path.join(DATA_DIR, "faq.json"),
  projects: path.join(DATA_DIR, "projects.json"),
  testimonials: path.join(DATA_DIR, "testimonials.json"),
  process: path.join(DATA_DIR, "process.json"),
  advantages: path.join(DATA_DIR, "advantages.json"),
  jobs: path.join(DATA_DIR, "jobs.json"),
};

const AVAILABILITY_PATH = path.join(DATA_DIR, "availability.json");
const CONTENT_PATH = path.join(DATA_DIR, "site-content.json");
const CONTACT_SUBMISSIONS_PATH = path.join(DATA_DIR, "contact-submissions.json");

// ── GitHub repo file paths (relative to repo root) ─────────
const GITHUB_FILE_PATHS: Record<string, string> = {
  services: "data/services.json",
  faq: "data/faq.json",
  projects: "data/projects.json",
  testimonials: "data/testimonials.json",
  process: "data/process.json",
  advantages: "data/advantages.json",
  jobs: "data/jobs.json",
  availability: "data/availability.json",
  content: "data/site-content.json",
  contact_submissions: "data/contact-submissions.json",
};

export const SECTION_KEYS = Object.keys(SECTION_FILES);

// ── Filesystem helpers ─────────────────────────────────────
function ensureDir(dir: string) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function readFsJson<T>(filePath: string, fallback: T): T {
  try {
    if (!existsSync(filePath)) return fallback;
    return JSON.parse(readFileSync(filePath, "utf-8"));
  } catch {
    return fallback;
  }
}

function writeFsJson(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath));
  writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// ── KV helpers ─────────────────────────────────────────────
async function kvGet<T>(key: string): Promise<T | null> {
  const redis = await getRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(`${KEY_PREFIX}${key}`);
    if (raw === null || raw === undefined) return null;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (err) {
    console.error(`[DataStore] KV get failed for ${key}:`, err);
    return null;
  }
}

async function kvSet(key: string, value: unknown): Promise<void> {
  const redis = await getRedis();
  if (!redis) return;
  try {
    await redis.set(`${KEY_PREFIX}${key}`, JSON.stringify(value));
  } catch (err) {
    console.error(`[DataStore] KV set failed for ${key}:`, err);
  }
}

// ── GitHub API write ───────────────────────────────────────
async function githubWriteFile(
  section: string,
  data: unknown
): Promise<{ ok: boolean; reason?: string }> {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";
  const filePath = GITHUB_FILE_PATHS[section];

  if (!token || !repo) {
    return { ok: false, reason: "GITHUB_TOKEN or GITHUB_REPO not set" };
  }

  // Non-file sections (bot_status, bot_enabled) — memStore only
  if (!filePath) return { ok: true };

  const contentBase64 = Buffer.from(
    JSON.stringify(data, null, 2)
  ).toString("base64");
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  // Fetch current SHA (required by GitHub to update an existing file)
  let sha: string | undefined;
  try {
    const getRes = await fetch(`${apiUrl}?ref=${branch}`, { headers });
    if (getRes.ok) {
      const fileData: any = await getRes.json();
      sha = fileData.sha;
    }
  } catch {
    /* file may not exist yet */
  }

  // Commit the updated file
  const body: Record<string, unknown> = {
    message: `admin: update ${filePath}`,
    content: contentBase64,
    branch,
  };
  if (sha) body.sha = sha;

  try {
    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });

    if (!putRes.ok) {
      const err: any = await putRes.json().catch(() => ({}));
      console.error("[DataStore] GitHub API write error:", err);
      return {
        ok: false,
        reason: `GitHub API error: ${err.message || putRes.statusText}`,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: `GitHub request failed: ${String(err)}`,
    };
  }
}

function resolveFilePath(section: string): string | null {
  if (section === "availability") return AVAILABILITY_PATH;
  if (section === "content") return CONTENT_PATH;
  if (section === "contact_submissions") return CONTACT_SUBMISSIONS_PATH;
  return SECTION_FILES[section] || null;
}

// ══════════════════════════════════════════════════════════════
// PUBLIC API
// ══════════════════════════════════════════════════════════════

/**
 * Read data for a section.
 * 1 → in-memory cache  2 → Redis  3 → bundled filesystem JSON
 */
export async function readData<T>(section: string, fallback: T): Promise<T> {
  // 1. In-memory (reflects writes made in this warm instance)
  if (memStore[section] !== undefined) {
    return memStore[section] as T;
  }

  // 2. Redis / KV
  if (USE_KV) {
    const kvData = await kvGet<T>(section);
    if (kvData !== null) return kvData;

    // seed KV from bundled file on first read
    const filePath = resolveFilePath(section);
    if (filePath) {
      const fsData = readFsJson<T>(filePath, fallback);
      if (fsData !== fallback) {
        await kvSet(section, fsData);
        return fsData;
      }
    }
    return fallback;
  }

  // 3. Filesystem
  const filePath = resolveFilePath(section);
  if (filePath) return readFsJson<T>(filePath, fallback);
  return fallback;
}

/**
 * Sync the curated project list once per storage instance. Keep the original
 * value as a backup and compare its hash before writing so an admin save made
 * during the sync cannot be overwritten.
 */
export async function syncStoredProjects(defaults: Project[]): Promise<void> {
  if (!USE_KV) return;
  const redis = await getRedis();
  if (!redis) return;

  const key = `${KEY_PREFIX}projects`;
  const marker = `${KEY_PREFIX}projects:gallery-sync-v1`;
  const backup = `${KEY_PREFIX}projects:before-gallery-sync-v1`;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const snapshot = await redis.eval(
        "if redis.call('EXISTS',KEYS[2]) == 1 then return {} end local v=redis.call('GET',KEYS[1]); if not v then return {} end return {redis.sha1hex(v),v}",
        [key, marker], []
      ) as [string, unknown] | [];
      if (!snapshot.length) return;
      const [hash, raw] = snapshot;
      const saved = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(saved) || !saved.length || !saved.every((item) => item && typeof item.id === "string")) return;
      const merged = mergeProjectDefaults(saved as Project[], defaults);
      const result = await redis.eval(
        "if redis.call('EXISTS',KEYS[2]) == 1 then return 1 end local v=redis.call('GET',KEYS[1]); if not v or redis.sha1hex(v) ~= ARGV[1] then return 0 end redis.call('SET',KEYS[3],v,'NX'); redis.call('SET',KEYS[1],ARGV[2]); redis.call('SET',KEYS[2],'1'); return 1",
        [key, marker, backup], [hash, JSON.stringify(merged)]
      );
      if (result === 1) return;
    }
  } catch (error) {
    console.error("[DataStore] Project sync failed:", error);
  }
}

/**
 * Write data for a section.
 * Always updates memStore first so the admin UI sees changes immediately.
 * 1 → GitHub API  2 → Redis  3 → filesystem (local dev)
 */
export async function writeData<T>(
  section: string,
  data: T
): Promise<{ ok: boolean; reason?: string }> {
  // Always cache in memory for immediate read-back
  memStore[section] = data;

  // 1. GitHub (commits to repo → Vercel auto-redeploys ~60s later)
  if (USE_GITHUB) {
    return await githubWriteFile(section, data);
  }

  // 2. Redis / KV
  if (USE_KV) {
    try {
      await kvSet(section, data);
      return { ok: true };
    } catch (err) {
      console.error(`[DataStore] KV write failed for ${section}:`, err);
      return { ok: false, reason: "Redis write failed" };
    }
  }

  // 3. Local filesystem (dev only — fails on Vercel)
  const filePath = resolveFilePath(section);
  if (filePath) {
    try {
      writeFsJson(filePath, data);
      return { ok: true };
    } catch {
      return { ok: false, reason: "Filesystem write failed" };
    }
  }

  return {
    ok: false,
    reason:
      "No persistent storage configured. Add GITHUB_TOKEN + GITHUB_REPO or KV_REST_API_URL + KV_REST_API_TOKEN to your Vercel environment variables.",
  };
}

/**
 * Read all section data at once (for the /api/content endpoint).
 */
export async function readAllSections(): Promise<Record<string, unknown[]>> {
  const data: Record<string, unknown[]> = {};
  for (const key of Object.keys(SECTION_FILES)) {
    data[key] = await readData<unknown[]>(key, []);
  }
  return data;
}
