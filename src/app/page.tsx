import { SITE } from "@/config/site";
import { getPublicRoadmap, getPublishedApps, getStoreData } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { HomeHero } from "@/components/HomeHero";
import { AppShowcase } from "@/components/AppShowcase";
import { HomeSections } from "@/components/HomeSections";
import { RoadmapStrip } from "@/components/RoadmapStrip";
import { SupportStrip } from "@/components/SupportStrip";
import { SiteFooter } from "@/components/SiteFooter";

export const revalidate = 60;

export default async function HomePage() {
  const [apps, store, roadmap] = await Promise.all([
    getPublishedApps(),
    getStoreData(),
    getPublicRoadmap(),
  ]);
  const baseUrl = SITE.url.replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE.name,
        url: baseUrl,
        logo: `${baseUrl}/icon.svg`,
        founder: { "@type": "Person", name: SITE.author },
      },
      {
        "@type": "WebSite",
        name: SITE.name,
        description: SITE.description,
        url: baseUrl,
        inLanguage: "vi",
        publisher: { "@type": "Organization", name: SITE.name, url: baseUrl },
      },
    ],
  };

  return (
    <div className="studio-backdrop flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {store.settings.announcementActive && store.settings.announcement && (
        <div className="border-b border-blue-200/70 bg-blue-600 px-4 py-2 text-center text-xs font-medium text-white dark:border-white/10 dark:bg-blue-600/90">
          {store.settings.announcement}
        </div>
      )}

      <Navbar apps={apps} />

      <main className="flex-1">
        <HomeHero apps={apps} />
        <AppShowcase apps={apps} hideSpotlight />
        <HomeSections apps={apps} />
        <RoadmapStrip initialItems={roadmap} apps={apps} />
        <SupportStrip apps={apps} />
      </main>

      <SiteFooter />
    </div>
  );
}
