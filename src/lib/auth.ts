import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "quannsoft_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// shortcut: fallback secret chi dung cho moi truong dev local; khi deploy production bat buoc dat ADMIN_SECRET + ADMIN_PASSWORD trong env
function getSecret(): string {
  return process.env.ADMIN_SECRET || "quannsoft-dev-secret-change-in-production";
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "quannsoft-admin";
}

export function isUsingDefaultDevPassword(): boolean {
  return !process.env.ADMIN_PASSWORD;
}

export function signSessionToken(expiresAt = Date.now() + SESSION_TTL_MS): string {
  const payload = String(expiresAt);
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyPassword(input: string): boolean {
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(getAdminPassword(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(COOKIE_NAME)?.value);
}

export async function setAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
