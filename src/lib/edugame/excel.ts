import * as XLSX from "xlsx";
import { AnswerLog, Question, Quiz, Room, RoomPlayer, generateId } from "./types";

const LETTER_TO_INDEX: Record<string, 0 | 1 | 2 | 3> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  "1": 0,
  "2": 1,
  "3": 2,
  "4": 3,
};

const INDEX_TO_LETTER = ["A", "B", "C", "D"] as const;

export function downloadQuizTemplateXlsx(): void {
  const rows = [
    {
      "Câu hỏi": "Giao thức nào giúp mã hóa dữ liệu trang web an toàn?",
      "Đáp án A": "HTTP",
      "Đáp án B": "HTTPS",
      "Đáp án C": "FTP",
      "Đáp án D": "SMTP",
      "Đáp án đúng (A/B/C/D)": "B",
      "Giải thích": "HTTPS sử dụng TLS/SSL để mã hóa kết nối.",
      "Thời gian (giây)": 20,
    },
    {
      "Câu hỏi": "Thủ đô của Việt Nam là thành phố nào?",
      "Đáp án A": "TP. Hồ Chí Minh",
      "Đáp án B": "Đà Nẵng",
      "Đáp án C": "Hà Nội",
      "Đáp án D": "Huế",
      "Đáp án đúng (A/B/C/D)": "C",
      "Giải thích": "Hà Nội là thủ đô của nước CHXHCN Việt Nam.",
      "Thời gian (giây)": 15,
    },
  ];

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 46 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 36 },
    { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "MauCauHoi");
  XLSX.writeFile(wb, "QuannSoft_Mau_Bo_Cau_Hoi.xlsx");
}

function pickCell(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    for (const rowKey of Object.keys(row)) {
      if (rowKey.trim().toLowerCase() === key.toLowerCase()) {
        const val = row[rowKey];
        if (val !== undefined && val !== null) return String(val).trim();
      }
    }
  }
  return "";
}

export async function parseQuizXlsx(file: File): Promise<{ questions: Question[]; errors: string[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) {
    return { questions: [], errors: ["File Excel không có trang tính (sheet) nào."] };
  }

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
    defval: "",
  });

  const questions: Question[] = [];
  const errors: string[] = [];

  rawRows.forEach((row, idx) => {
    const lineNum = idx + 2;
    const prompt = pickCell(row, ["Câu hỏi", "Cau hoi", "Question", "Nội dung"]);
    const a = pickCell(row, ["Đáp án A", "Dap an A", "A", "Option A"]);
    const b = pickCell(row, ["Đáp án B", "Dap an B", "B", "Option B"]);
    const c = pickCell(row, ["Đáp án C", "Dap an C", "C", "Option C"]);
    const d = pickCell(row, ["Đáp án D", "Dap an D", "D", "Option D"]);
    const correctRaw = pickCell(row, [
      "Đáp án đúng (A/B/C/D)",
      "Đáp án đúng",
      "Dap an dung",
      "Correct",
      "Đáp án",
    ]).toUpperCase();
    const explanation = pickCell(row, ["Giải thích", "Giai thich", "Explanation"]);
    const timeRaw = Number(pickCell(row, ["Thời gian (giây)", "Thoi gian", "Time"]));

    if (!prompt && !a && !b && !c && !d) return; // skip blank line
    if (!prompt || !a || !b || !c || !d) {
      errors.push(`Dòng ${lineNum}: thiếu nội dung câu hỏi hoặc 1 trong 4 đáp án A–D.`);
      return;
    }

    const correctIndex = LETTER_TO_INDEX[correctRaw.charAt(0)];
    if (correctIndex === undefined) {
      errors.push(`Dòng ${lineNum}: cột Đáp án đúng "${correctRaw}" không hợp lệ (chỉ nhận A, B, C, D).`);
      return;
    }

    questions.push({
      id: generateId("q"),
      prompt,
      options: [a, b, c, d],
      correctIndex,
      explanation: explanation || undefined,
      timeLimitSec: Number.isFinite(timeRaw) && timeRaw >= 5 && timeRaw <= 120 ? Math.round(timeRaw) : 20,
    });
  });

  return { questions, errors };
}

/**
 * Parses quick-pasted text blocks separated by blank lines.
 * Supports either:
 *   Câu 1: ...
 *   A. ...
 *   *B. ...  (star marks correct answer)
 *   C. ...
 *   D. ...
 *   Giải thích: ...
 * OR an explicit line `Đáp án: B`.
 */
export function parseQuickPaste(raw: string): { questions: Question[]; errors: string[] } {
  const blocks = raw
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const questions: Question[] = [];
  const errors: string[] = [];

  blocks.forEach((block, idx) => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 5) {
      errors.push(`Khối ${idx + 1}: cần tối thiểu 1 dòng câu hỏi và 4 dòng đáp án A–D.`);
      return;
    }

    const prompt = lines[0].replace(/^(câu\s*\d+[:.)-]?\s*|\d+[:.)-]\s*)/i, "").trim();
    const options: string[] = ["", "", "", ""];
    let correctIndex: 0 | 1 | 2 | 3 | undefined = undefined;
    let explanation = "";

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const ansMatch = line.match(/^(đáp\s*án|dap\s*an|answer)\s*[:=-]\s*([A-D])/i);
      if (ansMatch) {
        correctIndex = LETTER_TO_INDEX[ansMatch[2].toUpperCase()];
        continue;
      }
      const expMatch = line.match(/^(giải\s*thích|giai\s*thich|explanation)\s*[:=-]\s*(.+)$/i);
      if (expMatch) {
        explanation = expMatch[2].trim();
        continue;
      }
      const optMatch = line.match(/^(\*?)\s*([A-D])\s*[.):-]\s*(.+)$/i);
      if (optMatch) {
        const isStarred = optMatch[1] === "*";
        const optIdx = LETTER_TO_INDEX[optMatch[2].toUpperCase()];
        options[optIdx] = optMatch[3].trim();
        if (isStarred) correctIndex = optIdx;
      }
    }

    if (!prompt || options.some((o) => !o)) {
      errors.push(`Khối ${idx + 1}: chưa đủ 4 đáp án A, B, C, D rõ ràng.`);
      return;
    }

    questions.push({
      id: generateId("q"),
      prompt,
      options: options as [string, string, string, string],
      correctIndex: correctIndex ?? 0,
      explanation: explanation || undefined,
      timeLimitSec: 20,
    });
  });

  return { questions, errors };
}

export function exportQuizJson(quiz: Quiz): void {
  const blob = new Blob([JSON.stringify(quiz, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${quiz.title.replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 48)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseQuizJson(text: string): { quiz?: Partial<Quiz>; error?: string } {
  try {
    const parsed = JSON.parse(text);
    const rawQuestions = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      return { error: "File JSON không chứa mảng câu hỏi hợp lệ." };
    }
    const questions: Question[] = [];
    for (const q of rawQuestions) {
      if (
        typeof q?.prompt === "string" &&
        Array.isArray(q?.options) &&
        q.options.length === 4 &&
        typeof q?.correctIndex === "number" &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3
      ) {
        questions.push({
          id: typeof q.id === "string" && q.id ? q.id : generateId("q"),
          prompt: q.prompt.trim(),
          options: q.options.map((o: unknown) => String(o).trim()) as [string, string, string, string],
          correctIndex: q.correctIndex as 0 | 1 | 2 | 3,
          explanation: typeof q.explanation === "string" ? q.explanation.trim() : undefined,
          timeLimitSec: typeof q.timeLimitSec === "number" ? q.timeLimitSec : 20,
        });
      }
    }
    if (questions.length === 0) {
      return { error: "Không tìm thấy câu hỏi nào đúng định dạng trong file JSON." };
    }
    return {
      quiz: {
        title: typeof parsed?.title === "string" ? parsed.title : "Bộ câu hỏi nhập từ JSON",
        subject: typeof parsed?.subject === "string" ? parsed.subject : "Tổng hợp",
        description: typeof parsed?.description === "string" ? parsed.description : "",
        questions,
      },
    };
  } catch {
    return { error: "Không thể đọc file JSON. Vui lòng kiểm tra cú pháp." };
  }
}

export function exportReportXlsx(
  room: Room,
  quiz: Quiz | null,
  players: RoomPlayer[],
  logs: AnswerLog[]
): void {
  const sortedPlayers = [...players]
    .filter((p) => !p.isKicked)
    .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);

  const playerRows = sortedPlayers.map((p, idx) => {
    const total = p.correctCount + p.wrongCount;
    const accuracy = total > 0 ? Math.round((p.correctCount / total) * 100) : 0;
    return {
      "Hạng": idx + 1,
      "Họ và tên": p.name,
      "Lớp": p.className,
      "Điểm số": p.score,
      "Số câu đúng": p.correctCount,
      "Số câu sai": p.wrongCount,
      "Tỉ lệ đúng (%)": `${accuracy}%`,
      "Trạng thái": p.status === "finished" ? "Đã hoàn thành" : "Đang tham gia",
    };
  });

  const qStatsMap = new Map<string, { correct: number; wrong: number }>();
  for (const log of logs) {
    const cur = qStatsMap.get(log.questionId) ?? { correct: 0, wrong: 0 };
    if (log.isCorrect) cur.correct += 1;
    else cur.wrong += 1;
    qStatsMap.set(log.questionId, cur);
  }

  const questionRows = (quiz?.questions ?? [])
    .map((q, idx) => {
      const stat = qStatsMap.get(q.id) ?? { correct: 0, wrong: 0 };
      const total = stat.correct + stat.wrong;
      const wrongRate = total > 0 ? Math.round((stat.wrong / total) * 100) : 0;
      return {
        "STT": idx + 1,
        "Câu hỏi": q.prompt,
        "Đáp án đúng": `${INDEX_TO_LETTER[q.correctIndex]}. ${q.options[q.correctIndex]}`,
        "Lượt trả lời đúng": stat.correct,
        "Lượt trả lời sai": stat.wrong,
        "Tỉ lệ sai (%)": `${wrongRate}%`,
      };
    })
    .sort((a, b) => b["Lượt trả lời sai"] - a["Lượt trả lời sai"]);

  const wb = XLSX.utils.book_new();
  const wsPlayers = XLSX.utils.json_to_sheet(
    playerRows.length > 0 ? playerRows : [{ "Thông báo": "Chưa có học sinh nào tham gia" }]
  );
  wsPlayers["!cols"] = [
    { wch: 8 },
    { wch: 24 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPlayers, "KetQuaHocSinh");

  const wsQuestions = XLSX.utils.json_to_sheet(
    questionRows.length > 0 ? questionRows : [{ "Thông báo": "Chưa có dữ liệu thống kê câu hỏi" }]
  );
  wsQuestions["!cols"] = [
    { wch: 6 },
    { wch: 48 },
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsQuestions, "ThongKeCauHoi");

  XLSX.writeFile(wb, `BaoCao_${room.code}_${room.mode}.xlsx`);
}
