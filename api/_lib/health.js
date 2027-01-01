// Apple Health, by way of an iPhone Shortcut. Health data is private, so unlike the rest of the
// app it has a key: HEALTH_KEY (a long random string, set in Vercel). The Shortcut sends it with
// every upload, and each browser unlocks once with it, keeping only a derived token in a cookie.
//
// Stored in Redis (Vercel's Upstash integration) as one hash: date → that day's summary.
import { createHash, timingSafeEqual } from "node:crypto";
import { parseCookies } from "./strava.js";

const COOKIE = "health_session";
const HASH = "orca:health:days";
const MIN_KEY = 16;

const sha = (s) => createHash("sha256").update(s).digest();
const same = (a, b) => timingSafeEqual(sha(a), sha(b));
const sessionFor = (key) => sha(`el-coyote-session:${key}`).toString("hex");

const redisUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const healthKey = () => (process.env.HEALTH_KEY || "").trim();

async function redis(...command) {
  const res = await fetch(redisUrl(), {
    method: "POST",
    headers: { Authorization: `Bearer ${redisToken()}`, "content-type": "application/json" },
    body: JSON.stringify(command),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`storage answered ${res.status}`);
  return data.result;
}

// Wraps an endpoint: checks the setup, keeps answers out of caches, and never crashes.
export const healthEndpoint = (handler) => async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const missing = [healthKey().length < MIN_KEY && "HEALTH_KEY", !(redisUrl() && redisToken()) && "storage"].filter(Boolean);
  if (missing.length) return res.status(503).json({ error: "not_set_up", missing, message: `El Coyote isn't set up for Health yet (missing: ${missing.join(", ")}).` });
  try {
    await handler(req, res);
  } catch (err) {
    console.error("Health request failed:", err.message);
    res.status(502).json({ error: "storage_unreachable", message: "El Coyote couldn't reach its storage. Try again in a minute." });
  }
};

export const keyMatches = (given) => typeof given === "string" && same(given.trim(), healthKey());
export const hasSession = (req) => same(parseCookies(req.headers.cookie)[COOKIE] || "", sessionFor(healthKey()));
export function setSession(res, on) {
  res.setHeader("Set-Cookie", `${COOKIE}=${on ? sessionFor(healthKey()) : ""}; HttpOnly; Secure; SameSite=Strict; Path=/api/health; Max-Age=${on ? 60 * 60 * 24 * 365 : 0}`);
}

export function readBody(req) {
  let body = req.body;
  if (Buffer.isBuffer(body)) body = body.toString("utf8");
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return {}; }
  }
  return body && typeof body === "object" ? body : {};
}

// ---- Storage ---------------------------------------------------------------

export async function readDays() {
  const flat = (await redis("HGETALL", HASH)) || [];
  const out = [];
  for (let i = 0; i < flat.length; i += 2) {
    try { out.push({ date: flat[i], ...JSON.parse(flat[i + 1]) }); } catch { /* skip an unreadable day */ }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

// Uploads overlap (each sends the last few days), and the oldest day in one can be cut short. So a
// day's sleep and HRV are only replaced by a fuller reading, never a thinner one.
export function mergeDay(old = {}, next) {
  const fuller = (k, size) => (!next[k] || (old[k] && size(old[k]) > size(next[k])) ? old[k] : next[k]);
  return {
    sleep: fuller("sleep", (s) => s.asleep),
    hrv: fuller("hrv", (h) => h.n),
    rhr: next.rhr ?? old.rhr,
    weight: next.weight ?? old.weight,
  };
}

export async function saveDays(days) {
  const dates = Object.keys(days);
  if (!dates.length) return;
  const before = await redis("HMGET", HASH, ...dates);
  const args = dates.flatMap((d, i) => {
    let old;
    try { old = JSON.parse(before?.[i]) || {}; } catch { old = {}; }
    return [d, JSON.stringify(mergeDay(old, days[d]))];
  });
  await redis("HSET", HASH, ...args);
}

export const deleteDays = () => redis("DEL", HASH);
