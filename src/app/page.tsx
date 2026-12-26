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
    <div className="studio-backdrop flex min-h-screen flex-col">
      {store.settings.announcementActive && store.settings.announcement && (
        <div className="border-b border-blue-200/70 bg-blue-600 px-4 py-2 text-center text-xs font-medium text-white dark:border-white/10 dark:bg-blue-600/90">
          {store.settings.announcement}
        </div>
      )}

      <Navbar apps={apps} />

      <main className="flex-1">
        <AppShowcase apps={apps} />
        <SupportStrip apps={apps} />
      </main>

      <footer className="border-t border-slate-200/70 bg-white/60 py-5 text-xs text-slate-500 backdrop-blur-md dark:border-white/10 dark:bg-[#070B14]/70 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()}{" "}
            <strong className="text-slate-800 dark:text-slate-200">{SITE.name}</strong> —{" "}
            {SITE.author}
          </span>
          <div className="flex items-center gap-4">
            <span>Zalo: {SITE.zaloContact}</span>
            <Link href="/admin" className="hover:text-blue-600 dark:hover:text-sky-400">
              Quản trị
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
