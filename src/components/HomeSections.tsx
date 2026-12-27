import Link from "next/link";
import type { AppItem } from "@/lib/types";

const PILLARS = [
  {
    title: "Đúng nhu cầu thực tế",
    desc: "Xây riêng cho soạn giáo án CV 5512, quản lý phòng máy, bốc thăm và xử lý PDF.",
  },
  {
    title: "Tiếng Việt thân thiện",
    desc: "Giao diện thoáng, nút bấm rõ ràng, mở lên dùng ngay không cần học phức tạp.",
  },
  {
    title: "Nhẹ & chạy Offline",
    desc: "Dữ liệu giáo án, bảng điểm lưu trực tiếp trên máy cá nhân, không sợ mất mạng.",
  },
  {
    title: "Cập nhật liên tục",
    desc: "Lắng nghe góp ý thực tế từ giáo viên và cập nhật hoàn toàn miễn phí.",
  },
];

function formatDateVi(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return isoDate;
}

export function HomeSections({ apps }: { apps: AppItem[] }) {
  const recentUpdates = apps
    .flatMap((app) =>
      (app.changelog ?? []).slice(0, 1).map((entry) => ({
        slug: app.slug,
        name: app.name,
        version: entry.version,
        date: entry.date,
        note: entry.notes[0] ?? app.tagline,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 pb-10 sm:px-6">
      {/* Why QuannSoft */}
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-slate-950 sm:text-xl dark:text-white">
          Vì sao chọn QuannSoft?
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          Tập trung vào trải nghiệm thực tế của thầy cô và người làm văn phòng
        </p>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 dark:border-white/8 dark:bg-white/[0.03]"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Updates (Auto from Changelog) */}
      {recentUpdates.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-950 sm:text-xl dark:text-white">
            Cập nhật mới nhất
          </h2>
          <div className="mt-3.5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 dark:border-white/8 dark:bg-[#0D1526]/70">
            {recentUpdates.map((u, idx) => (
              <Link
                key={`${u.slug}-${u.version}`}
                href={`/apps/${u.slug}`}
                className={`grid gap-1.5 px-5 py-3.5 text-xs transition hover:bg-slate-50 sm:grid-cols-[200px_110px_1fr] sm:items-center sm:gap-4 dark:hover:bg-white/[0.04] ${
                  idx > 0 ? "border-t border-slate-100 dark:border-white/6" : ""
                }`}
              >
                <span className="font-semibold text-slate-900 dark:text-white">
                  {u.name}{" "}
                  <span className="font-mono text-[11px] font-normal text-slate-400">
                    v{u.version}
                  </span>
                </span>
                <span className="font-mono text-[11px] font-medium text-blue-600 dark:text-sky-400">
                  {formatDateVi(u.date)}
                </span>
                <span className="text-slate-600 dark:text-slate-300">{u.note}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
