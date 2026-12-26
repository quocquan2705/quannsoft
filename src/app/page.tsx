import Link from "next/link";
import { SITE } from "@/config/site";
import { getPublishedApps, getStoreData } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { AppShowcase } from "@/components/AppShowcase";
import { SupportStrip } from "@/components/SupportStrip";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [apps, store] = await Promise.all([getPublishedApps(), getStoreData()]);

  return (
    <div className="flex min-h-screen flex-col">
      {store.settings.announcementActive && store.settings.announcement && (
        <div className="border-b border-teal-200/80 bg-teal-50 px-4 py-2 text-center text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/60 dark:text-teal-200">
          {store.settings.announcement}
        </div>
      )}

      <Navbar apps={apps} />

      <main className="flex-1">
        <AppShowcase apps={apps} />
        <SupportStrip apps={apps} />
      </main>

      <footer className="border-t border-zinc-200 bg-white py-5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-400">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} <strong className="text-zinc-800 dark:text-zinc-200">{SITE.name}</strong> ({SITE.author})
          </span>
          <div className="flex items-center gap-4">
            <span>Zalo: {SITE.zaloContact}</span>
            <Link href="/admin" className="hover:text-zinc-950 dark:hover:text-white">
              Quản trị
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
