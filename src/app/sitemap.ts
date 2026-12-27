import type { MetadataRoute } from "next";
import { DEFAULT_APPS, SITE } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE.url.replace(/\/+$/, "");
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/huong-dan`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/gioi-thieu`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/chinh-sach-bao-mat`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/dieu-khoan-su-dung`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    ...DEFAULT_APPS.map((app) => ({
      url: `${base}/apps/${app.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
