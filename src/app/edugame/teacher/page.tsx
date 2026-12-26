"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  BarChart3,
  Castle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Pencil,
  Plus,
  Radio,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { GAME_MODES, GameMode, HOMEWORK_GAME_MODES, LIVE_GAME_MODES, Quiz, Room } from "@/lib/edugame/types";
import { deleteLocalQuiz, loadLocalQuizzes } from "@/lib/edugame/quiz-storage";
import { downloadQuizTemplateXlsx, exportQuizJson } from "@/lib/edugame/excel";
import { backend, saveHostToken } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";

export default function TeacherPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [recentRooms, setRecentRooms] = useState<Room[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // Live room modal
  const [liveQuiz, setLiveQuiz] = useState<Quiz | null>(null);
  const [liveMode, setLiveMode] = useState<GameMode>("treasure");
  const [durationMin, setDurationMin] = useState<number>(5);
  const [creating, setCreating] = useState(false);

  // Homework picker & share modal
  const [hwQuiz, setHwQuiz] = useState<Quiz | null>(null);
  const [hwMode, setHwMode] = useState<GameMode>("tower");
  const [hwRoom, setHwRoom] = useState<Room | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setQuizzes(loadLocalQuizzes());
    backend.listRecentRooms().then(setRecentRooms).catch(() => {});
  }, []);

  const handleDelete = (quiz: Quiz) => {
    if (!window.confirm(`Xóa bộ câu hỏi "${quiz.title}"?`)) return;
    sound.click();
    setQuizzes(deleteLocalQuiz(quiz.id));
    setNotice(`Đã xóa bộ câu hỏi "${quiz.title}".`);
  };

  const handleCreateLiveRoom = async () => {
    if (!liveQuiz) return;
    setCreating(true);
    try {
      const room = await backend.createRoom({
        quiz: liveQuiz,
        mode: liveMode,
        sessionType: "live",
        durationSec: durationMin * 60,
      });
      if (room.hostToken) saveHostToken(room.code, room.hostToken);
      sound.correct();
      router.push(`/edugame/host/${room.code}`);
    } catch (err) {
      sound.wrong();
      setNotice(err instanceof Error ? err.message : "Không thể tạo phòng.");
    } finally {
      setCreating(false);
    }
  };

  const handleCreateHomework = async (quiz: Quiz, mode: GameMode) => {
    setCreating(true);
    try {
      const room = await backend.createRoom({
        quiz,
        mode,
        sessionType: "homework",
        durationSec: 0,
      });
      if (room.hostToken) saveHostToken(room.code, room.hostToken);
      sound.correct();
      setHwQuiz(null);
      setHwRoom(room);
      setRecentRooms((prev) => [room, ...prev]);
    } catch (err) {
      sound.wrong();
      setNotice(err instanceof Error ? err.message : "Không thể tạo link giao bài.");
    } finally {
      setCreating(false);
    }
  };

  const getJoinUrl = (code: string) =>
    typeof window !== "undefined" ? `${window.location.origin}/edugame/join?code=${code}` : `/edugame/join?code=${code}`;

  const handleCopyLink = (code: string) => {
    const url = getJoinUrl(code);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    sound.click();
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Khu vực Giáo viên
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Quản lý bộ câu hỏi trắc nghiệm, nhập từ Excel/JSON và tổ chức phòng chơi trực tiếp hoặc
            giao bài về nhà.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sound.click();
              downloadQuizTemplateXlsx();
              setNotice("Đã tải xuống file mẫu Excel: QuannSoft_Mau_Bo_Cau_Hoi.xlsx");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-emerald-400/60 transition cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            Tải file mẫu Excel (.xlsx)
          </button>

          <Link
            href="/edugame/teacher/editor"
            onClick={() => sound.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 ring-1 ring-white/25 hover:brightness-110 transition"
          >
            <Plus className="h-4 w-4" />
            Tạo bộ câu hỏi mới
          </Link>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* Quiz List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {quizzes.map((quiz) => (
          <article
            key={quiz.id}
            className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/90 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-full bg-blue-50 dark:bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-sky-300 ring-1 ring-blue-600/15">
                    {quiz.subject || "Tổng hợp"}
                  </span>
                  {quiz.isSample && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      Bộ đề mẫu
                    </span>
                  )}
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {quiz.questions.length} câu
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Link
                    href={`/edugame/teacher/editor?id=${quiz.id}`}
                    title="Chỉnh sửa"
                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-500 transition"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    title="Xuất JSON"
                    onClick={() => {
                      sound.click();
                      exportQuizJson(quiz);
                    }}
                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-500 transition cursor-pointer"
                  >
                    <FileJson className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Xóa bộ đề"
                    onClick={() => handleDelete(quiz)}
                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-500 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white leading-snug">
                {quiz.title}
              </h2>
              {quiz.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {quiz.description}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={creating}
                onClick={() => {
                  sound.click();
                  setLiveMode("treasure");
                  setLiveQuiz(quiz);
                }}
                className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/25 hover:brightness-110 transition cursor-pointer disabled:opacity-60"
              >
                <Radio className="h-3.5 w-3.5" />
                Mở phòng Live ({LIVE_GAME_MODES.length} trò)
              </button>

              <button
                type="button"
                disabled={creating}
                onClick={() => {
                  sound.click();
                  setHwMode("tower");
                  setHwQuiz(quiz);
                }}
                className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer disabled:opacity-60"
              >
                <Castle className="h-3.5 w-3.5" />
                Giao bài về nhà ({HOMEWORK_GAME_MODES.length} trò)
              </button>
            </div>
          </article>
        ))}

        {quizzes.length === 0 && (
          <div className="md:col-span-2 rounded-3xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center space-y-3">
            <Trophy className="h-8 w-8 mx-auto text-slate-400" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Chưa có bộ câu hỏi nào. Hãy tạo mới hoặc nhập từ file Excel.
            </p>
            <div className="flex justify-center gap-2">
              <Link
                href="/edugame/teacher/editor"
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Tạo bộ đề đầu tiên
              </Link>
              <button
                type="button"
                onClick={() => downloadQuizTemplateXlsx()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Download className="h-4 w-4" /> Tải mẫu Excel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Rooms & Homework */}
      {recentRooms.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            Phòng chơi & Bài giao gần đây
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentRooms.slice(0, 6).map((room) => (
              <div
                key={room.id}
                className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold tracking-widest text-sky-600 dark:text-sky-400">
                      {room.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        room.sessionType === "live"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {room.sessionType === "live" ? "Live tại lớp" : "Bài về nhà"}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                    {room.quizTitle}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {(GAME_MODES[room.mode] ?? GAME_MODES.treasure).name} ·{" "}
                    {room.status === "lobby"
                      ? "Đang ở sảnh chờ"
                      : room.status === "playing"
                        ? "Đang mở"
                        : room.status === "paused"
                          ? "Tạm dừng"
                          : "Đã kết thúc"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {room.sessionType === "live" ? (
                    <Link
                      href={`/edugame/host/${room.code}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 px-3 py-1.5 text-xs font-bold hover:bg-sky-500/25 transition"
                    >
                      Mở máy chiếu
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setHwRoom(room)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold hover:bg-emerald-500/25 transition cursor-pointer"
                    >
                      Link / QR
                    </button>
                  )}
                  <Link
                    href={`/edugame/report/${room.code}`}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-sky-400 transition"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Báo cáo
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal: Configure Live Room */}
      {liveQuiz && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1120] p-6 space-y-5 shadow-2xl animate-pop">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                  Mở phòng Multiplayer Realtime ({LIVE_GAME_MODES.length} trò chơi)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {liveQuiz.title} ({liveQuiz.questions.length} câu)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLiveQuiz(null)}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chọn chế độ trò chơi Realtime tại lớp:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {LIVE_GAME_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      sound.click();
                      setLiveMode(m.id);
                    }}
                    className={`overflow-hidden rounded-2xl text-left border transition cursor-pointer ${
                      liveMode === m.id
                        ? "border-sky-500 ring-2 ring-sky-500/30 bg-sky-500/15 text-sky-900 dark:text-sky-100"
                        : "border-slate-200 dark:border-white/15 hover:border-sky-400/50"
                    }`}
                  >
                    <img src={m.art} alt={m.name} className="w-full h-16 object-cover" />
                    <div className="p-2.5">
                      <div className="text-xs font-extrabold truncate">
                        {m.order}. {m.name}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {m.badge}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Thời lượng trận đấu:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[3, 5, 7, 10].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => {
                      sound.click();
                      setDurationMin(min);
                    }}
                    className={`rounded-xl py-2.5 text-xs font-bold border transition cursor-pointer ${
                      durationMin === min
                        ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                        : "border-slate-200 dark:border-white/15 hover:border-sky-400/50"
                    }`}
                  >
                    {min} phút
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setLiveQuiz(null)}
                className="rounded-full border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={handleCreateLiveRoom}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 cursor-pointer disabled:opacity-60"
              >
                <Radio className="h-3.5 w-3.5" />
                {creating ? "Đang tạo phòng..." : "Tạo phòng & Chiếu QR"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Pick Homework Game Mode */}
      {hwQuiz && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1120] p-6 space-y-5 shadow-2xl animate-pop">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                  Giao bài về nhà ({HOMEWORK_GAME_MODES.length} trò chơi cá nhân)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {hwQuiz.title} ({hwQuiz.questions.length} câu)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHwQuiz(null)}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {HOMEWORK_GAME_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    sound.click();
                    setHwMode(m.id);
                  }}
                  className={`overflow-hidden rounded-2xl text-left border transition cursor-pointer ${
                    hwMode === m.id
                      ? "border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-500/15 text-emerald-900 dark:text-emerald-100"
                      : "border-slate-200 dark:border-white/15 hover:border-emerald-400/50"
                  }`}
                >
                  <img src={m.art} alt={m.name} className="w-full h-16 object-cover" />
                  <div className="p-2.5">
                    <div className="text-xs font-extrabold truncate">
                      {m.order}. {m.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {m.badge}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHwQuiz(null)}
                className="rounded-full border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => handleCreateHomework(hwQuiz, hwMode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-md cursor-pointer disabled:opacity-60"
              >
                <Castle className="h-3.5 w-3.5" />
                {creating ? "Đang tạo link..." : "Sinh Link & Mã QR giao bài"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Share Homework Link + QR */}
      {hwRoom && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1120] p-6 space-y-5 shadow-2xl animate-pop text-center">
            <div className="flex items-start justify-between text-left">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                  Link giao bài về nhà
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {(GAME_MODES[hwRoom.mode] ?? GAME_MODES.tower).name} · Mã bài:{" "}
                  <span className="font-mono font-bold">{hwRoom.code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHwRoom(null)}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto w-fit rounded-2xl bg-white p-4 shadow-inner border border-slate-200">
              <QRCodeSVG value={getJoinUrl(hwRoom.code)} size={180} level="M" />
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-xs font-mono">
              <span className="truncate flex-1 text-left">{getJoinUrl(hwRoom.code)}</span>
              <button
                type="button"
                onClick={() => handleCopyLink(hwRoom.code)}
                className="inline-flex items-center gap-1 rounded-full bg-sky-500 text-white px-3 py-1 text-[11px] font-sans font-bold cursor-pointer shrink-0"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? "Đã chép" : "Chép link"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/edugame/join?code=${hwRoom.code}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-xs font-bold text-slate-950"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Mở thử như học sinh
              </Link>
              <Link
                href={`/edugame/report/${hwRoom.code}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 px-4 py-2.5 text-xs font-bold"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Bảng thống kê
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
