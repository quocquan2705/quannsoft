"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import type { AppItem, FeedbackKind } from "@/lib/types";

export function FeedbackForm({ apps }: { apps: AppItem[] }) {
  const [senderName, setSenderName] = useState("");
  const [contact, setContact] = useState("");
  const [appSlug, setAppSlug] = useState("general");
  const [kind, setKind] = useState<FeedbackKind>("feature");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, contact, appSlug, kind, message }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể gửi phản hồi.");
      } else {
        setDone(true);
        setSenderName("");
        setContact("");
        setMessage("");
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="gop-y" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              Hỗ trợ trực tiếp
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Góp ý &amp; Báo lỗi phần mềm
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Gặp lỗi khi cài đặt hoặc muốn đề xuất thêm tính năng mới cho thầy cô &amp; văn phòng?
              Gửi trực tiếp tại đây — tin nhắn sẽ vào thẳng trang quản trị QuannSoft.
            </p>
          </div>

          <div className="lg:col-span-3">
            {done ? (
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm font-semibold">
                  Đã nhận phản hồi của bạn! Cảm ơn bạn đã đóng góp cho QuannSoft.
                </p>
                <button
                  type="button"
                  onClick={() => setDone(false)}
                  className="text-xs font-semibold underline"
                >
                  Gửi thêm phản hồi khác
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Họ tên *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Thầy/Cô hoặc tên bạn"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Zalo / Email (không bắt buộc)
                    </label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="Để nhận phản hồi khi sửa xong"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Phần mềm liên quan
                    </label>
                    <select
                      value={appSlug}
                      onChange={(e) => setAppSlug(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="general">Chung / Trang web QuannSoft</option>
                      {apps.map((a) => (
                        <option key={a.slug} value={a.slug}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Loại phản hồi
                    </label>
                    <select
                      value={kind}
                      onChange={(e) => setKind(e.target.value as FeedbackKind)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="feature">Đề xuất tính năng mới</option>
                      <option value="bug">Báo lỗi phần mềm</option>
                      <option value="question">Hỏi cách sử dụng</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nội dung chi tiết *
                  </label>
                  <textarea
                    required
                    minLength={8}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Mô tả ngắn vấn đề hoặc ý tưởng bạn muốn bổ sung..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Đang gửi..." : "Gửi phản hồi"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
