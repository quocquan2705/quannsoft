import Link from "next/link";
import { SITE } from "@/config/site";

export function SiteFooter({ light = false }: { light?: boolean }) {
  return (
    <footer
      className={
        light
          ? "border-t border-slate-200 bg-white py-6 text-xs text-slate-500"
          : "border-t border-slate-200/70 bg-white/60 py-6 text-xs text-slate-500 backdrop-blur-md dark:border-white/10 dark:bg-[#070C17]/80 dark:text-slate-400"
      }
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
        <span>
          © {new Date().getFullYear()}{" "}
          <strong className={light ? "text-slate-900" : "text-slate-800 dark:text-slate-200"}>
            {SITE.name}
          </strong>{" "}
          — Zalo:{" "}
          {SITE.zaloContacts.map((c, i) => (
            <span key={c.phone}>
              {i > 0 && " • "}
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-blue-600 dark:hover:text-sky-400"
              >
                {c.phone} ({c.name})
              </a>
            </span>
          ))}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link
            href="/gioi-thieu"
            className="transition hover:text-blue-600 dark:hover:text-sky-400"
          >
            Giới thiệu
          </Link>
          <Link
            href="/huong-dan"
            className="transition hover:text-blue-600 dark:hover:text-sky-400"
          >
            Hướng dẫn
          </Link>
          <Link
            href="/chinh-sach-bao-mat"
            className="transition hover:text-blue-600 dark:hover:text-sky-400"
          >
            Chính sách bảo mật
          </Link>
          <Link
            href="/dieu-khoan-su-dung"
            className="transition hover:text-blue-600 dark:hover:text-sky-400"
          >
            Điều khoản sử dụng
          </Link>
          <Link
            href="/admin"
            className="transition hover:text-blue-600 dark:hover:text-sky-400"
          >
            Quản trị
          </Link>
        </div>
      </div>
    </footer>
  );
}
