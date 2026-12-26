"use client";

import { useState } from "react";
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
      <section className="mx-auto max-w-5xl px-4 pb-14 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex flex-col items-stretch justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="inline-flex items-center gap-2.5 text-left text-xs font-semibold text-zinc-700 transition hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
              <span>Hướng dẫn cài đặt khi Windows hiện cảnh báo SmartScreen</span>
              <ChevronDown
                className={`h-4 w-4 text-zinc-400 transition duration-150 ${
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
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-semibold text-zinc-800 transition duration-150 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Gửi góp ý / Báo lỗi
            </button>
          </div>

          {guideOpen && (
            <div className="grid gap-3 border-t border-zinc-100 bg-zinc-50/70 p-4 text-xs leading-relaxed text-zinc-600 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  1. Cảnh báo xanh SmartScreen
                </p>
                <p className="mt-1">
                  Bấm <strong>More info</strong> (Thông tin thêm) → chọn{" "}
                  <strong>Run anyway</strong> (Vẫn chạy).
                </p>
              </div>
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  2. Kiểm tra mã SHA-256
                </p>
                <p className="mt-1">
                  Mở trang <strong>Chi tiết</strong> từng phần mềm để đối chiếu mã SHA-256 hoặc xem link VirusTotal.
                </p>
              </div>
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  3. Bảo mật dữ liệu offline
                </p>
                <p className="mt-1">
                  Toàn bộ giáo án, bảng điểm và file văn phòng được xử lý trực tiếp trên máy của bạn.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 px-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
              <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                Gửi góp ý / Báo lỗi
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
                aria-label="Đóng hộp thoại"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {done ? (
                <div className="space-y-3 py-4 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-teal-600 dark:text-teal-400" />
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Đã gửi phản hồi thành công
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white dark:bg-white dark:text-zinc-950"
                  >
                    Đóng
                  </button>
                </div>
              ) : (
                <form onSubmit={onSubmit} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Họ tên *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Tên của bạn"
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm outline-none focus:border-teal-600 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Zalo / Email
                      </label>
                      <input
                        type="text"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="Không bắt buộc"
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm outline-none focus:border-teal-600 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Phần mềm
                      </label>
                      <select
                        value={appSlug}
                        onChange={(e) => setAppSlug(e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium outline-none focus:border-teal-600 dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        <option value="general">Chung / QuannSoft</option>
                        {apps.map((a) => (
                          <option key={a.slug} value={a.slug}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Phân loại
                      </label>
                      <select
                        value={kind}
                        onChange={(e) => setKind(e.target.value as FeedbackKind)}
                        className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium outline-none focus:border-teal-600 dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        <option value="feature">Đề xuất tính năng</option>
                        <option value="bug">Báo lỗi</option>
                        <option value="question">Hỏi cách dùng</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Nội dung *
                    </label>
                    <textarea
                      required
                      minLength={8}
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Mô tả ngắn vấn đề hoặc góp ý..."
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm outline-none focus:border-teal-600 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950"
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
                      className="h-9 rounded-lg border border-zinc-200 px-3.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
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
