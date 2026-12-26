import type { AppItem, StoreData } from "@/lib/types";

export const SITE = {
  name: "QuannSoft",
  tagline: "Phần mềm tinh gọn cho giáo viên & văn phòng",
  description:
    "Hệ sinh thái công cụ miễn phí, nhẹ và an toàn do QuoccQuann phát triển — phục vụ quản lý lớp học, soạn giảng, tổ chức giải đấu và làm việc văn phòng hằng ngày.",
  author: "QuoccQuann",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  zaloContact: "0773 028 365",
} as const;

export const CATEGORY_LABELS = {
  all: "Tất cả",
  teacher: "Giáo viên",
  office: "Văn phòng",
  webapp: "Web App",
} as const;

export const DEFAULT_APPS: AppItem[] = [
  {
    slug: "classt",
    name: "ClassT",
    tagline: "Quản lí phòng máy tin học & trắc nghiệm AI qua mạng LAN",
    description:
      "Giải pháp quản lý phòng máy học sinh toàn diện cho giáo viên tin học: giám sát màn hình, gửi/thu bài nộp tự động theo tên học sinh, điều khiển máy trạm qua mạng nội bộ LAN và tích hợp tạo đề trắc nghiệm AI nhanh chóng.",
    category: "teacher",
    platform: "Windows (LAN)",
    version: "5.0.0",
    fileSize: "55.3 MB",
    badge: "Phổ biến",
    downloadUrl:
      "https://github.com/quocquan2705/quannsoft/releases/download/v1.0.0/ClassT_Setup.exe",
    liveUrl: "",
    githubRepo: "",
    sha256:
      "818C82ABFC63E243832ACF201CED72BCFEC6DADEB2ACBCE4F7B54EE9372D9835",
    virustotalUrl: "",
    requirements: "Windows 10/11 (64-bit), kết nối cùng mạng LAN",
    features: [
      "Giám sát và điều khiển trực tiếp máy học sinh qua mạng LAN không cần Internet",
      "Tự động phát đề và thu bài nộp tập trung về máy giáo viên",
      "Tích hợp tạo câu hỏi trắc nghiệm thông minh bằng AI",
      "Tách riêng bộ chạy Máy Giáo Viên và Máy Học Sinh, cài đặt nhanh bằng 1 click",
    ],
    changelog: [
      {
        version: "5.0.0",
        date: "2026-12-05",
        notes: [
          "Hoàn thiện bộ cài đặt tự động và nhận diện thương hiệu ClassT mới",
          "Tối ưu tốc độ thu bài nộp và tự động lưu trạng thái lớp học",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-05T10:00:00.000Z",
  },
  {
    slug: "boctham",
    name: "Bốc Thăm – Sơ đồ thi đấu",
    tagline: "Tổ chức bốc thăm, lập bảng đấu & phát trực tiếp qua Wi-Fi",
    description:
      "Ứng dụng desktop siêu nhẹ viết bằng Go giúp giáo viên thể chất và ban tổ chức dễ dàng bốc thăm, tạo sơ đồ loại trực tiếp hoặc vòng bảng, tự sao lưu an toàn và chia sẻ bảng đấu trực tiếp lên điện thoại người xem qua Wi-Fi hoặc Cloudflare Tunnel.",
    category: "teacher",
    platform: "Windows / macOS",
    version: "4.0.1",
    fileSize: "8.3 MB",
    badge: "Chuẩn Inno Setup",
    downloadUrl:
      "https://github.com/quocquan2705/quannsoft/releases/download/v1.0.0/BocTham-Setup-4.0.1.exe",
    liveUrl: "",
    githubRepo: "",
    sha256:
      "74564447FEEDDE5E834979523FB0CFD14A6156D353E0DC802E2B64A88445E5A9",
    virustotalUrl: "",
    requirements: "Windows 10/11 hoặc macOS 12+, không cần cài thêm thư viện",
    features: [
      "Hỗ trợ đầy đủ thể thức loại trực tiếp, vòng bảng và chia cặp ngẫu nhiên công bằng",
      "Phát bảng đấu trực tiếp cho khán giả/học sinh xem trên điện thoại qua Wi-Fi hoặc Tunnel",
      "Tự động sao lưu xoay vòng 20 bản dữ liệu, chống mất dữ liệu khi cúp điện",
      "Bộ cài đặt Wizard tiếng Việt chuẩn Windows kèm mã kiểm chứng SHA-256",
    ],
    changelog: [
      {
        version: "1.2.0",
        date: "2026-12-10",
        notes: [
          "Bổ sung bộ cài đặt chuẩn hóa Inno Setup 6 kèm gỡ cài đặt sạch",
          "Tối ưu chia sẻ xem trực tiếp qua LAN và Cloudflare Tunnel",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-10T08:00:00.000Z",
  },
  {
    slug: "converter-studio-pro",
    name: "Converter Studio Pro",
    tagline: "Chuyển đổi định dạng, xử lý PDF & hỗ trợ soạn giảng chuyên nghiệp",
    description:
      "Bộ công cụ văn phòng tốc độ cao giúp chuyển đổi tài liệu, ghép/tách/nén PDF và xử lý nhanh các định dạng phục vụ soạn giáo án, báo cáo. Giao diện hiện đại với 8 bảng màu tinh tế, chạy native cực mượt trên Windows.",
    category: "office",
    platform: "Windows",
    version: "15.1.0",
    fileSize: "0.85 MB",
    badge: "Mới nhất",
    downloadUrl:
      "https://github.com/quocquan2705/quannsoft/releases/download/v1.0.0/Converter_Studio_Pro_Setup.exe",
    liveUrl: "",
    githubRepo: "",
    sha256:
      "D05BEA1CC6BC8A24D35FD3D77F659FBD91E4C64C995B95C3A519BB0E3419900C",
    virustotalUrl: "",
    requirements: "Windows 10/11 (64-bit), .NET Framework 4.8+",
    features: [
      "Chuyển đổi tài liệu và xử lý file PDF hàng loạt cực nhanh, hoạt động 100% offline",
      "Hỗ trợ các tác vụ phục vụ soạn giảng và xử lý văn bản văn phòng hằng ngày",
      "Giao diện hiện đại với hệ thống chủ đề chuyển màu mượt mà",
      "Gọn nhẹ, khởi động tức thì, bảo mật dữ liệu hoàn toàn trên máy cá nhân",
    ],
    changelog: [
      {
        version: "15.1.0",
        date: "2026-12-16",
        notes: [
          "Nâng cấp bộ giao diện Luxury Theme Engine với 8 bảng màu hài hòa",
          "Cải thiện tốc độ chuyển đổi PDF và đóng gói bộ cài đặt Setup mới",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-16T07:00:00.000Z",
  },
  {
    slug: "personal-office",
    name: "Bộ Office Cá Nhân",
    tagline: "Soạn Word, Excel, PowerPoint siêu nhẹ ngay trên trình duyệt",
    description:
      "Bộ ứng dụng văn phòng tối giản chạy trực tiếp trên trình duyệt mà không cần cài đặt Microsoft Office. Hỗ trợ tạo mới, mở và xuất trực tiếp các định dạng chuẩn .docx, .xlsx, .pptx, tự động lưu cục bộ và in ra PDF chỉ bằng 1 nút bấm.",
    category: "webapp",
    platform: "Trình duyệt / Offline",
    version: "1.0.0",
    fileSize: "< 1 MB",
    badge: "Chạy ngay",
    downloadUrl: "",
    liveUrl: "/office/index.html",
    githubRepo: "",
    sha256: "",
    virustotalUrl: "",
    requirements: "Chrome, Edge, Safari hoặc Firefox phiên bản mới",
    features: [
      "Soạn thảo đầy đủ Word (.docx), bảng tính Excel (.xlsx) và trình chiếu PowerPoint (.pptx)",
      "Mở file có sẵn trên máy và xuất ngược lại file chuẩn Office tương thích cao",
      "Tự động lưu tài liệu liên tục trên máy, hỗ trợ tìm kiếm nhanh và in ra PDF",
      "Không cần cài đặt, không cần đăng nhập, chạy mượt cả khi mất mạng",
    ],
    changelog: [
      {
        version: "1.0.0",
        date: "2026-12-25",
        notes: [
          "Ra mắt phiên bản đầu tiên hỗ trợ đủ 3 định dạng Word, Excel và PowerPoint",
          "Tích hợp sẵn ngay trên hệ thống QuannSoft để dùng trực tuyến tức thì",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-25T10:00:00.000Z",
  },
];

export function createInitialStore(): StoreData {
  return {
    apps: DEFAULT_APPS.map((a) => ({ ...a })),
    feedback: [],
    settings: {
      announcement:
        "Tất cả công cụ trên QuannSoft đều miễn phí tải về — luôn kiểm tra mã SHA-256 trước khi cài đặt.",
      announcementActive: true,
      updatedAt: new Date().toISOString(),
    },
  };
}
