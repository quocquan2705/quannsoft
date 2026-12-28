import { DEFAULT_APPS, SITE } from "@/config/site";

export interface ChatAction {
  label: string;
  href: string;
  external?: boolean;
}

export interface AssistantReply {
  reply: string;
  actions: ChatAction[];
}

const ZALO_PHONE_CLEAN = SITE.zaloContact.replace(/\s+/g, "");
export const ZALO_DIRECT_URL = `https://zalo.me/${ZALO_PHONE_CLEAN}`;
export const ZALO_GROUP_URL = process.env.NEXT_PUBLIC_ZALO_GROUP_URL || "";

export function buildSystemPrompt(): string {
  const catalog = DEFAULT_APPS.map(
    (a) =>
      `- ${a.name} (slug: /apps/${a.slug}, v${a.version}, ${a.platform}, ${a.fileSize}): ${a.tagline}. Tính năng: ${a.features.slice(0, 3).join("; ")}. Yêu cầu: ${a.requirements}.`,
  ).join("\n");

  const zaloGroupLine = ZALO_GROUP_URL
    ? `- Nhóm Zalo hỗ trợ cộng đồng: ${ZALO_GROUP_URL}`
    : `- Hiện chưa có link nhóm Zalo công khai; mọi hỗ trợ kỹ thuật, báo lỗi hoặc hỏi đáp đều liên hệ trực tiếp Zalo tác giả ${SITE.author}: ${SITE.zaloContact} (${ZALO_DIRECT_URL}).`;

  return `Bạn là Trợ lý chính thức của ${SITE.name} (tác giả ${SITE.author}), hỗ trợ giáo viên và nhân viên văn phòng Việt Nam.

Phong cách trả lời:
- Tiếng Việt lịch sự, ngắn gọn, dễ hiểu (xưng "mình", gọi người dùng là "thầy/cô" hoặc "bạn").
- Trả lời thẳng vào vấn đề, dùng gạch đầu dòng ngắn gọn (tối đa 4-6 dòng).
- TUYỆT ĐỐI không bịa thêm tính năng, giá tiền, link tải hoặc thông tin không có bên dưới.

Danh sách phần mềm chính thức của ${SITE.name}:
${catalog}

Chính sách kích hoạt key bản quyền:
- Tất cả phần mềm cài đặt của ${SITE.name} đều cần kích hoạt key để sử dụng đầy đủ.
- Quy trình kích hoạt: (1) Tải và cài đặt phần mềm từ trang chính thức quannsoft.vercel.app → (2) Mở phần mềm để lấy mã máy (nếu phần mềm yêu cầu) → (3) Nhắn trực tiếp qua Zalo ${SITE.zaloContact} (${ZALO_DIRECT_URL}) kèm tên phần mềm muốn dùng để ${SITE.author} hỗ trợ cấp key kích hoạt nhanh.

Hướng dẫn cài đặt & vượt cảnh báo Windows SmartScreen:
- Vì là phần mềm độc lập, Windows Defender SmartScreen có thể hiện khung cảnh báo màu xanh khi mở lần đầu.
- Cách mở an toàn: bấm "More info" (Thông tin thêm) → bấm "Run anyway" (Vẫn chạy).
- Nếu cần kiểm tra tệp nguyên vẹn, mở mục "Kiểm chứng tệp an toàn (SHA-256)" trên trang chi tiết từng phần mềm.

Kênh liên hệ hỗ trợ:
${zaloGroupLine}`;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function detectActions(text: string): ChatAction[] {
  const q = normalize(text);
  const actions: ChatAction[] = [];

  for (const app of DEFAULT_APPS) {
    const n = normalize(app.name);
    if (
      q.includes(app.slug.replace(/-/g, " ")) ||
      q.includes(n) ||
      (app.slug === "sao-do-pro" && (q.includes("sao do") || q.includes("so doi"))) ||
      (app.slug === "boctham" && q.includes("boc tham")) ||
      (app.slug === "converter-studio-pro" && (q.includes("converter") || q.includes("pdf"))) ||
      (app.slug === "wxoffice" && (q.includes("wxoffice") || q.includes("5512") || q.includes("tron de"))) ||
      (app.slug === "classt" && (q.includes("classt") || q.includes("phong may"))) ||
      (app.slug === "edugame" && (q.includes("edugame") || q.includes("tro choi")))
    ) {
      actions.push({ label: `Xem ${app.name}`, href: `/apps/${app.slug}` });
    }
  }

  if (
    q.includes("key") ||
    q.includes("kich hoat") ||
    q.includes("ban quyen") ||
    q.includes("zalo") ||
    q.includes("lien he") ||
    q.includes("mua") ||
    q.includes("gia") ||
    q.includes("nhom")
  ) {
    actions.push({
      label: `Nhắn Zalo ${SITE.zaloContact}`,
      href: ZALO_DIRECT_URL,
      external: true,
    });
    if (ZALO_GROUP_URL) {
      actions.push({
        label: "Vào nhóm Zalo hỗ trợ",
        href: ZALO_GROUP_URL,
        external: true,
      });
    }
  }

  if (q.includes("cai dat") || q.includes("smartscreen") || q.includes("canh bao") || q.includes("loi")) {
    actions.push({ label: "Xem hướng dẫn cài đặt", href: "/huong-dan" });
  }

  return actions.slice(0, 3);
}

export function buildLocalReply(rawMessage: string): AssistantReply {
  const q = normalize(rawMessage);
  const actions = detectActions(rawMessage);

  // 1. Key / ban quyen / lien he Zalo
  if (
    q.includes("key") ||
    q.includes("kich hoat") ||
    q.includes("ban quyen") ||
    q.includes("zalo") ||
    q.includes("lien he") ||
    q.includes("nhom") ||
    q.includes("gia")
  ) {
    const reply =
      `Tất cả phần mềm cài đặt trên ${SITE.name} đều cần **kích hoạt key** để sử dụng đầy đủ tính năng.\n\n` +
      `Cách kích hoạt nhanh (3 bước):\n` +
      `1. Tải và cài đặt phần mềm bạn cần ngay trên web.\n` +
      `2. Mở phần mềm để xem mã máy (nếu phần mềm yêu cầu).\n` +
      `3. Nhắn trực tiếp Zalo **${SITE.zaloContact}** (${SITE.author}) kèm tên phần mềm để được hỗ trợ cấp key và giải đáp thắc mắc ngay.`;
    return {
      reply,
      actions:
        actions.length > 0
          ? actions
          : [{ label: `Nhắn Zalo ${SITE.zaloContact}`, href: ZALO_DIRECT_URL, external: true }],
    };
  }

  // 2. Cai dat / SmartScreen / Windows chan
  if (
    q.includes("cai dat") ||
    q.includes("smartscreen") ||
    q.includes("canh bao") ||
    q.includes("virus") ||
    q.includes("chan") ||
    q.includes("khong mo duoc")
  ) {
    return {
      reply:
        `Khi cài phần mềm trên Windows, nếu hiện bảng cảnh báo xanh **Windows protected your PC (SmartScreen)** là bình thường với phần mềm độc lập:\n\n` +
        `1. Bấm dòng **More info** (Thông tin thêm).\n` +
        `2. Bấm nút **Run anyway** (Vẫn chạy) để tiến hành cài đặt.\n` +
        `3. Nếu vẫn gặp lỗi cài đặt, thầy/cô nhắn trực tiếp Zalo **${SITE.zaloContact}** để được hỗ trợ từ xa.`,
      actions: [
        { label: "Xem hướng dẫn chi tiết", href: "/huong-dan" },
        { label: `Hỗ trợ Zalo ${SITE.zaloContact}`, href: ZALO_DIRECT_URL, external: true },
      ],
    };
  }

  // 3. Hoi cu the tung phan mem
  for (const app of DEFAULT_APPS) {
    const n = normalize(app.name);
    const matched =
      q.includes(n) ||
      q.includes(app.slug.replace(/-/g, " ")) ||
      (app.slug === "sao-do-pro" && (q.includes("sao do") || q.includes("so doi") || q.includes("thi dua"))) ||
      (app.slug === "wxoffice" && (q.includes("wxoffice") || q.includes("5512") || q.includes("tron de"))) ||
      (app.slug === "classt" && (q.includes("classt") || q.includes("phong may"))) ||
      (app.slug === "boctham" && (q.includes("boc tham") || q.includes("giai dau") || q.includes("so do"))) ||
      (app.slug === "converter-studio-pro" && (q.includes("converter") || q.includes("pdf") || q.includes("vnedu"))) ||
      (app.slug === "edugame" && (q.includes("edugame") || q.includes("tro choi")));

    if (matched) {
      const topFeatures = app.features.slice(0, 3).map((f) => `• ${f}`).join("\n");
      return {
        reply:
          `**${app.name} (v${app.version})** — ${app.tagline}.\n\n` +
          `Điểm nổi bật:\n${topFeatures}\n\n` +
          `Yêu cầu: ${app.requirements}. Sau khi tải về cài đặt, nhắn Zalo **${SITE.zaloContact}** để kích hoạt key sử dụng nhé!`,
        actions: [
          { label: `Mở trang ${app.name}`, href: `/apps/${app.slug}` },
          { label: `Kích hoạt key (Zalo)`, href: ZALO_DIRECT_URL, external: true },
        ],
      };
    }
  }

  // 4. Tu van chung
  return {
    reply:
      `Chào thầy/cô! ${SITE.name} hiện có **${DEFAULT_APPS.length} phần mềm** cho giáo viên & văn phòng:\n` +
      `• **Sao Đỏ Pro**: Quản lý thi đua Công tác Đội đa trường, thẻ Zalo 9:16, Heatmap 35 tuần.\n` +
      `• **WXOffice**: Bộ Office tiếng Việt offline tích hợp WX Giáo Viên (CV 5512, trộn đề) & NĐ 30.\n` +
      `• **ClassT**: Quản lý phòng máy tin học LAN & AI Quiz.\n` +
      `• **Bốc Thăm** (sơ đồ giải đấu), **Converter Studio Pro** (PDF & VnEdu), **EduGame** (trò chơi lớp học).\n\n` +
      `Thầy/cô muốn hỏi chi tiết phần mềm nào, cách cài đặt hay liên hệ Zalo **${SITE.zaloContact}** để kích hoạt key?`,
    actions: [
      { label: "Xem danh sách phần mềm", href: "/#san-pham" },
      { label: `Liên hệ Zalo ${SITE.zaloContact}`, href: ZALO_DIRECT_URL, external: true },
    ],
  };
}
