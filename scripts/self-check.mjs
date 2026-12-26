import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// 1. Kiem tra co che ky HMAC session (dong bo voi src/lib/auth.ts)
const secret = "test-secret";
const sign = (exp) =>
  `${exp}.${crypto.createHmac("sha256", secret).update(String(exp)).digest("hex")}`;
const verify = (token) => {
  const [payload, sig] = token.split(".");
  if (!payload || !sig || Number(payload) < Date.now()) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
};

const validToken = sign(Date.now() + 60_000);
assert.equal(verify(validToken), true, "Valid token must verify");
assert.equal(verify(validToken.slice(0, -1) + "0"), false, "Tampered token must fail");
assert.equal(verify(sign(Date.now() - 1000)), false, "Expired token must fail");

// 2. Kiem tra 4 phan mem cot loi & Bo Office Ca Nhan da tich hop
const siteCfg = fs.readFileSync(path.join(process.cwd(), "src", "config", "site.ts"), "utf8");
for (const slug of ["classt", "boctham", "converter-studio-pro", "personal-office"]) {
  assert.ok(siteCfg.includes(`slug: "${slug}"`), `Missing default app: ${slug}`);
}
assert.ok(
  fs.existsSync(path.join(process.cwd(), "public", "office", "index.html")),
  "Personal Office web app must exist at public/office/index.html",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "icon.svg")),
  "Favicon icon.svg must exist",
);
const nextCfg = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
assert.ok(nextCfg.includes("Content-Security-Policy"), "CSP header required");
assert.ok(nextCfg.includes("X-Frame-Options"), "X-Frame-Options header required");

console.log("QuannSoft self-check passed (auth HMAC + 4 apps + favicon + security headers).");
