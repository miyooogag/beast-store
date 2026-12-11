import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "./supabase-server";

export const OWNER_COOKIE = "beast_owner_session";
const SESSION_DAYS = 30;

function sessionSecret() {
  return process.env.BEAST_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function sign(value: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export async function createOwnerSession() {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(expires);
  const cookieStore = await cookies();
  cookieStore.set(OWNER_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearOwnerSession() {
  const cookieStore = await cookies();
  cookieStore.set(OWNER_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function isOwnerAuthenticated() {
  if (!sessionSecret()) return false;
  const cookieStore = await cookies();
  const raw = cookieStore.get(OWNER_COOKIE)?.value;
  if (!raw) return false;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Number(payload) > Date.now();
}

export function hashPin(pin: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string | null) {
  if (!stored) return false;
  const [kind, salt, hash] = stored.split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const candidate = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function verifySetupCode(code: string, storedHash: string | null) {
  if (!storedHash) return false;
  const candidate = crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
  const a = Buffer.from(candidate);
  const b = Buffer.from(storedHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function getOwnerAuthRow() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("beast_owner_auth")
    .select("pin_hash, setup_code_hash")
    .eq("id", 1)
    .maybeSingle();
  if (error) return null;
  return data;
}

export function validPin(pin: unknown): pin is string {
  return typeof pin === "string" && /^\d{4}$/.test(pin);
}
