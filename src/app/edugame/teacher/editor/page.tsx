"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileJson,
  FileSpreadsheet,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { Question, Quiz, generateId } from "@/lib/edugame/types";
import { getLocalQuizById, saveLocalQuiz } from "@/lib/edugame/quiz-storage";
import {
  downloadQuizTemplateXlsx,
  exportQuizJson,
  parseQuickPaste,
  parseQuizJson,
  parseQuizXlsx,
} from "@/lib/edugame/excel";
import { sound } from "@/lib/edugame/sound";

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function createEmptyQuestion(): Question {
  return {
    id: generateId("q"),
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    explanation: "",
    timeLimitSec: 20,
  };
}

function QuizEditorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [quizId, setQuizId] = useState<string>(() => editId || generateId("quiz"));
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Tin học");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<Question[]>([createEmptyQuestion()]);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const xlsxInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editId) return;
    const found = getLocalQuizById(editId);
    if (found) {
      setQuizId(found.id);
      setTitle(found.title);
      setSubject(found.subject);
      setDescription(found.description);
      setQuestions(found.questions.length > 0 ? found.questions : [createEmptyQuestion()]);
    }
  }, [editId]);

  const updateQuestion = (index: number, patch: Partial<Question>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        nextOpts[optIndex] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleImportXlsx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const res = await parseQuizXlsx(file);
    if (res.questions.length > 0) {
      setQuestions((prev) => {
        const cleaned = prev.filter((q) => q.prompt.trim() !== "");
        return [...cleaned, ...res.questions];
      });
      if (!title.trim()) setTitle(file.name.replace(/\.(xlsx|xls)$/i, ""));
      sound.correct();
      setStatusMsg({
        type: "ok",
        text: `Đã nhập ${res.questions.length} câu hỏi từ Excel.${
          res.errors.length > 0 ? ` (${res.errors.length} dòng bỏ qua)` : ""
        }`,
      });
    } else {
      sound.wrong();
      setStatusMsg({
        type: "err",
        text: res.errors[0] || "Không đọc được câu hỏi nào từ file Excel.",
      });
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    const res = parseQuizJson(text);
    if (res.quiz?.questions) {
      if (res.quiz.title && !title.trim()) setTitle(res.quiz.title);
      if (res.quiz.subject) setSubject(res.quiz.subject);
      if (res.quiz.description && !description.trim()) setDescription(res.quiz.description);
      setQuestions(res.quiz.questions);
      sound.correct();
      setStatusMsg({
        type: "ok",
        text: `Đã nhập ${res.quiz.questions.length} câu hỏi từ file JSON.`,
      });
    } else {
      sound.wrong();
      setStatusMsg({ type: "err", text: res.error || "File JSON không hợp lệ." });
    }
  };

  const handleApplyQuickPaste = () => {
    const res = parseQuickPaste(pasteText);
    if (res.questions.length > 0) {
      setQuestions((prev) => {
        const cleaned = prev.filter((q) => q.prompt.trim() !== "");
        return [...cleaned, ...res.questions];
      });
      sound.correct();
      setShowPasteModal(false);
      setPasteText("");
      setStatusMsg({
        type: "ok",
        text: `Đã thêm ${res.questions.length} câu hỏi từ dán nhanh.${
          res.errors.length > 0 ? ` (${res.errors.length} khối lỗi)` : ""
        }`,
      });
    } else {
      sound.wrong();
      setStatusMsg({
        type: "err",
        text: res.errors[0] || "Không nhận diện được câu hỏi nào. Hãy tách mỗi câu bằng 1 dòng trống.",
      });
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
      sound.wrong();
      setStatusMsg({ type: "err", text: "Vui lòng nhập tên bộ câu hỏi." });
      return;
    }
    const validQuestions = questions.filter(
      (q) => q.prompt.trim() && q.options.every((o) => o.trim())
    );
    if (validQuestions.length === 0) {
      sound.wrong();
      setStatusMsg({
        type: "err",
        text: "Cần ít nhất 1 câu hỏi hoàn chỉnh (đủ nội dung và 4 đáp án A–D).",
      });
      return;
    }

    const now = new Date().toISOString();
    const quiz: Quiz = {
      id: quizId,
      title: title.trim(),
      subject: subject.trim() || "Tổng hợp",
      description: description.trim(),
      questions: validQuestions,
      createdAt: now,
      updatedAt: now,
    };
    saveLocalQuiz(quiz);
    sound.correct();
    router.push("/edugame/teacher");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/edugame/teacher"
            className="h-9 w-9 rounded-full border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-white/5 flex items-center justify-center hover:border-sky-400 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
              {editId ? "Chỉnh sửa bộ câu hỏi" : "Tạo bộ câu hỏi mới"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hỗ trợ nhập tay, dán nhanh nhiều câu, import Excel (.xlsx) và JSON
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/25 ring-1 ring-white/25 hover:brightness-110 transition cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Lưu bộ câu hỏi ({questions.length} câu)
        </button>
      </div>

      {/* Metadata Card */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tên bộ câu hỏi *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Ôn tập giữa kỳ Tin học 10"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Môn học
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="VD: Tin học, Tiếng Anh..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Mô tả ngắn (không bắt buộc)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ghi chú nội dung ôn tập cho lớp..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {/* Import/Export Toolbar */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center gap-2">
          <input
            ref={xlsxInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImportXlsx}
            className="hidden"
          />
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => xlsxInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30 px-3.5 py-2 text-xs font-semibold hover:bg-emerald-500/25 transition cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Import Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => {
              sound.click();
              downloadQuizTemplateXlsx();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Tải file mẫu Excel
          </button>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setShowPasteModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Dán nhanh nhiều câu
          </button>

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Nhập JSON
          </button>

          <button
            type="button"
            onClick={() =>
              exportQuizJson({
                id: quizId,
                title: title || "Bo_Cau_Hoi",
                subject,
                description,
                questions,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5" />
            Xuất JSON
          </button>
        </div>
      </section>

      {statusMsg && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border ${
            statusMsg.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-4">
        {questions.map((q, qIdx) => (
          <div
            key={q.id}
            className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                CÂU {qIdx + 1}
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  Thời gian:
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={q.timeLimitSec ?? 20}
                    onChange={(e) =>
                      updateQuestion(qIdx, { timeLimitSec: Number(e.target.value) || 20 })
                    }
                    className="w-14 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-2 py-1 text-center font-mono text-xs"
                  />
                  s
                </label>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-500 hover:text-rose-500 hover:border-rose-400 transition cursor-pointer"
                    title="Xóa câu này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <textarea
              rows={2}
              value={q.prompt}
              onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
              placeholder="Nhập nội dung câu hỏi..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {OPTION_LABELS.map((letter, optIdx) => {
                const isCorrect = q.correctIndex === optIdx;
                return (
                  <div
                    key={letter}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${
                      isCorrect
                        ? "border-emerald-500/60 bg-emerald-500/10"
                        : "border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-slate-950/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        sound.click();
                        updateQuestion(qIdx, { correctIndex: optIdx as 0 | 1 | 2 | 3 });
                      }}
                      title={`Chọn ${letter} là đáp án đúng`}
                      className={`h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold transition cursor-pointer ${
                        isCorrect
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : letter}
                    </button>
                    <input
                      type="text"
                      value={q.options[optIdx]}
                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                      placeholder={`Đáp án ${letter}...`}
                      className="w-full bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>

            <input
              type="text"
              value={q.explanation ?? ""}
              onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
              placeholder="Giải thích đáp án (hiện khi học sinh trả lời sai)..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-950/40 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => {
            sound.click();
            setQuestions((prev) => [...prev, createEmptyQuestion()]);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-dashed border-sky-500/50 bg-sky-500/10 px-5 py-2.5 text-xs sm:text-sm font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Thêm câu hỏi mới
        </button>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-2.5 text-xs sm:text-sm font-bold text-slate-950 shadow-sm shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Lưu & Quay lại
        </button>
      </div>

      {/* Quick Paste Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1120] p-6 space-y-4 shadow-2xl animate-pop">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Dán nhanh nhiều câu hỏi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Mỗi câu cách nhau 1 dòng trống. Đánh dấu đáp án đúng bằng dấu <code className="font-mono font-bold text-emerald-500">*</code> trước chữ cái (ví dụ <code className="font-mono">*B.</code>) hoặc thêm dòng <code className="font-mono">Đáp án: B</code>.
            </p>
            <textarea
              rows={9}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Câu 1: Thủ đô của Việt Nam là gì?\nA. Đà Nẵng\n*B. Hà Nội\nC. Huế\nD. Cần Thơ\nGiải thích: Hà Nội là thủ đô của Việt Nam.`}
              className="w-full rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/80 p-3.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="rounded-full border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleApplyQuickPaste}
                className="rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Phân tích & Thêm câu hỏi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuizEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
          Đang tải trình soạn câu hỏi...
        </div>
      }
    >
      <QuizEditorInner />
    </Suspense>
  );
}
