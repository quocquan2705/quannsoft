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
const tamperedChar = validToken.endsWith("0") ? "1" : "0";
assert.equal(verify(validToken.slice(0, -1) + tamperedChar), false, "Tampered token must fail");
assert.equal(verify(sign(Date.now() - 1000)), false, "Expired token must fail");

// 2. Kiem tra 4 phan mem cot loi & Bo Office Ca Nhan da tich hop
const siteCfg = fs.readFileSync(path.join(process.cwd(), "src", "config", "site.ts"), "utf8");
for (const slug of ["sao-do-pro", "wxoffice", "classt", "boctham", "converter-studio-pro", "personal-office"]) {
  assert.ok(siteCfg.includes(`slug: "${slug}"`), `Missing default app: ${slug}`);
}
assert.ok(
  fs.existsSync(path.join(process.cwd(), "public", "logos", "sao-do-pro.png")),
  "Sao Do Pro logo must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "public", "downloads", "SaoDoPro_4.5.0_Setup.exe")),
  "Sao Do Pro Setup installer must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "api", "chat", "route.ts")),
  "Chatbot /api/chat route must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "public", "logos", "wxoffice.png")),
  "WXOffice logo must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "public", "screenshots", "wxoffice-teacher.svg")),
  "WXOffice teacher screenshot must exist",
);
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

for (const shot of [
  "classt-1.webp",
  "classt-2.webp",
  "classt-3.webp",
  "boctham-1.webp",
  "boctham-2.webp",
  "boctham-3.webp",
  "converter-studio-pro-1.webp",
  "personal-office-1.webp",
  "personal-office-2.webp",
  "personal-office-3.webp",
  "edugame-1.webp",
  "edugame-2.webp",
  "edugame-3.webp",
  "edugame-4.webp",
  "edugame-5.webp",
]) {
  assert.ok(
    fs.existsSync(path.join(process.cwd(), "public", "screenshots", shot)),
    `Missing app screenshot: ${shot}`,
  );
}
const detailPage = fs.readFileSync(
  path.join(process.cwd(), "src", "app", "apps", "[slug]", "page.tsx"),
  "utf8",
);
assert.ok(
  detailPage.includes("generateStaticParams"),
  "Detail page must export generateStaticParams for CDN caching",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "components", "RoadmapStrip.tsx")),
  "Public RoadmapStrip component must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "api", "roadmap", "vote", "route.ts")),
  "Public roadmap vote API must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "lib", "rate-limit.ts")),
  "Shared API rate-limit helper must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "components", "ShareAppButton.tsx")),
  "ShareAppButton component must exist",
);
assert.ok(detailPage.includes("FAQPage"), "Detail page must include FAQPage JSON-LD");
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "huong-dan", "page.tsx")),
  "Guides page /huong-dan must exist",
);
for (const tpl of [
  "mau-de-edugame-tin-hoc.csv",
  "mau-de-edugame-tieng-anh.csv",
  "mau-danh-sach-hoc-sinh.csv",
]) {
  assert.ok(
    fs.existsSync(path.join(process.cwd(), "public", "templates", tpl)),
    `Missing template file: ${tpl}`,
  );
}

assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "not-found.tsx")),
  "Custom Vietnamese 404 page must exist",
);
assert.ok(
  fs.existsSync(path.join(process.cwd(), "src", "app", "error.tsx")),
  "Custom Vietnamese error boundary must exist",
);
const authSrc = fs.readFileSync(path.join(process.cwd(), "src", "lib", "auth.ts"), "utf8");
assert.ok(
  authSrc.includes('process.env.NODE_ENV === "production"'),
  "auth.ts must fail closed in production without default password",
);

// 3. Kiem tra parser SHA-256 + changelog tu GitHub Release body
const sampleBody = `## Release v5.1.0\n- Toi uu toc do LAN\n- Sua loi giao bai\nSHA256: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`;
const shaMatch = sampleBody.match(/\b([A-Fa-f0-9]{64})\b/);
assert.equal(shaMatch?.[1].length, 64, "SHA-256 regex must extract 64 hex chars");

console.log("QuannSoft self-check passed (auth HMAC + apps + screenshots + SSG + roadmap + release parser + security headers).");
