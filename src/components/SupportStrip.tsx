"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AppItem, FeedbackKind } from "@/lib/types";

export function SupportStrip({ apps }: { apps: AppItem[] }) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [senderName, setSenderName] = useState("");
  const [contact, setContact] = useState("");
  const [appSlug, setAppSlug] = useState("general");
  const [kind, setKind] = useState<FeedbackKind>("feature");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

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
    <>
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/85 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0E1525]/80">
          <div className="flex flex-col items-stretch justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              aria-expanded={guideOpen}
              onClick={() => setGuideOpen((v) => !v)}
              className="inline-flex items-center gap-2.5 text-left text-xs font-semibold text-slate-700 transition hover:text-blue-700 dark:text-slate-300 dark:hover:text-sky-400"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Hướng dẫn cài đặt khi Windows hiện cảnh báo SmartScreen</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition duration-150 ${
                  guideOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setDone(false);
                setError("");
                setModalOpen(true);
              }}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-xs transition duration-150 hover:border-blue-300 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Góp ý / Đề xuất phần mềm
            </button>
          </div>

          {guideOpen && (
            <div className="grid gap-4 border-t border-slate-100 bg-slate-50/75 px-5 py-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-3 dark:border-white/8 dark:bg-white/[0.02] dark:text-slate-400">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  1. Cảnh báo xanh SmartScreen
                </p>
                <p className="mt-1">
                  Bấm <strong>More info</strong> (Thông tin thêm) → chọn{" "}
                  <strong>Run anyway</strong> (Vẫn chạy).
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  2. Kiểm tra mã SHA-256
                </p>
                <p className="mt-1">
                  Mở trang <strong>Chi tiết</strong> từng phần mềm để sao chép lệnh{" "}
                  <code>Get-FileHash</code> đối chiếu mã SHA-256 gốc.
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  3. Bảo mật dữ liệu offline
                </p>
                <p className="mt-1">
                  Tài liệu giáo án và file văn phòng được xử lý trực tiếp trên máy cá nhân của bạn.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 px-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0F1626]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
              <h2
                id="feedback-modal-title"
                className="font-display text-sm font-bold text-slate-950 dark:text-white"
              >
                Góp ý / Đề xuất phần mềm
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Đóng hộp thoại"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {done ? (
                <div className="space-y-3 py-4 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Đã gửi phản hồi thành công
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex h-9 items-center rounded-full bg-slate-950 px-5 text-xs font-semibold text-white dark:bg-white dark:text-slate-950"
                  >
                    Đóng
                  </button>
                </div>
              ) : (
                <form onSubmit={onSubmit} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="fb-name"
                        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Họ tên *
                      </label>
                      <input
                        id="fb-name"
                        type="text"
                        required
                        minLength={2}
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Tên của bạn"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:border-white/12 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fb-contact"
                        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Zalo / Email
                      </label>
                      <input
                        id="fb-contact"
                        type="text"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="Không bắt buộc"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:border-white/12 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="fb-app"
                        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Phần mềm
                      </label>
                      <select
                        id="fb-app"
                        value={appSlug}
                        onChange={(e) => setAppSlug(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-normal font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/12 dark:bg-[#0B1120] dark:text-white"
                      >
                        <option value="general">Chung / Đề xuất app mới</option>
                        {apps.map((a) => (
                          <option key={a.slug} value={a.slug}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="fb-kind"
                        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Phân loại
                      </label>
                      <select
                        id="fb-kind"
                        value={kind}
                        onChange={(e) => setKind(e.target.value as FeedbackKind)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-normal font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/12 dark:bg-[#0B1120] dark:text-white"
                      >
                        <option value="feature">Đề xuất tính năng / App mới</option>
                        <option value="bug">Báo lỗi</option>
                        <option value="question">Hỏi cách dùng</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="fb-message"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Nội dung *
                    </label>
                    <textarea
                      id="fb-message"
                      required
                      minLength={8}
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Mô tả ngắn vấn đề hoặc ý tưởng phần mềm bạn cần..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:border-white/12 dark:bg-white/5 dark:text-white"
                    />
                  </div>

                  {error && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {error}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="h-9 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/12 dark:text-slate-300"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {submitting ? "Đang gửi..." : "Gửi"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
