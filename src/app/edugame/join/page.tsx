"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, Gamepad2, ShieldCheck } from "lucide-react";
import { backend, getStudentSessionToken } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";

function JoinRoomInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code")?.toUpperCase() ?? "");
  const [name, setName] = useState("");
  const [className, setClassName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanClass = className.trim();

    if (cleanCode.length < 4) {
      setError("Vui lòng nhập mã phòng 6 ký tự.");
      return;
    }
    if (!cleanName) {
      setError("Vui lòng nhập Họ và tên của bạn.");
      return;
    }

    setError(null);
    setJoining(true);
    try {
      const sessionToken = getStudentSessionToken(cleanCode);
      const { player } = await backend.joinRoom({
        code: cleanCode,
        name: cleanName,
        className: cleanClass,
        sessionToken,
      });
      window.localStorage.setItem(`quannsoft_player_id_${cleanCode}`, player.id);
      sound.join();
      router.push(`/edugame/play/${cleanCode}`);
    } catch (err) {
      sound.wrong();
      setError(err instanceof Error ? err.message : "Không thể vào phòng.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/90 p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center ring-1 ring-emerald-500/25">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-950 dark:text-white">
              Tham gia phòng chơi
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Không cần tạo tài khoản · Tự kết nối lại nếu rớt mạng
            </p>
          </div>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mã phòng (6 ký tự) *
            </label>
            <input
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VD: QS8K2M"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-4 py-3.5 text-center font-mono text-xl font-extrabold tracking-[0.25em] text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Họ và tên *
            </label>
            <input
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Nguyễn Minh Anh"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Lớp
            </label>
            <input
              type="text"
              maxLength={20}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="VD: 10A1"
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={joining}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer disabled:opacity-60"
          >
            {joining ? "Đang kết nối..." : "Vào phòng ngay"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-white/10">
          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>Điểm số và tiến trình được lưu tự động nếu điện thoại mất mạng tạm thời.</span>
        </div>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Đang tải...</div>}>
      <JoinRoomInner />
    </Suspense>
  );
}
