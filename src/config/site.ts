import type { AppItem, StoreData } from "@/lib/types";

export const SITE = {
  name: "QuannSoft",
  tagline: "Phần mềm tinh gọn cho giáo viên & văn phòng",
  description:
    "Hệ sinh thái công cụ miễn phí, nhẹ và an toàn do QuoccQuann phát triển — phục vụ quản lý lớp học, soạn giảng, tổ chức giải đấu và làm việc văn phòng hằng ngày.",
  author: "QuoccQuann",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  zaloContact: "0773 028 365",
  zaloContacts: [
    { name: "QuoccQuann", phone: "0773 028 365", url: "https://zalo.me/0773028365" },
    { name: "Thái Nguyễn", phone: "0985 330 901", url: "https://zalo.me/0985330901" },
  ],
} as const;

export const CATEGORY_LABELS = {
  all: "Tất cả",
  teacher: "Giáo viên",
  office: "Văn phòng",
  webapp: "Web App",
} as const;

export const DEFAULT_APPS: AppItem[] = [
  {
    slug: "sao-do-pro",
    name: "Sao Đỏ Pro",
    tagline: "Quản lý Công tác Đội (Đa trường) — Sổ Sao đỏ, Thi đua Zalo 9:16 & Heatmap 35 tuần",
    description:
      "Ứng dụng desktop toàn diện cho Giáo viên Tổng phụ trách Đội và Ban thi đua trường học (hỗ trợ quản lý đa trường): chấm điểm Sổ Sao đỏ theo tuần, Sổ giờ học tốt & TKB, nhập điểm nhanh từ Excel, tự động tổng hợp thi đua (Học tập 40% + Nề nếp 40% + Phong trào 20%), xuất Studio Thẻ Zalo 9:16, phân tích Heatmap 35 tuần & cảnh báo sớm — chạy 100% offline trên Windows.",
    category: "teacher",
    platform: "Windows (64-bit)",
    version: "4.5.0",
    fileSize: "3.86 MB",
    badge: "Mới nhất v4.5",
    downloadUrl: "/downloads/SaoDoPro_4.5.0_Setup.exe",
    liveUrl: "",
    githubRepo: "",
    sha256:
      "9E5B6E8788AF004E3D0A64145819A13E90879CC788A29BC372E5ACCDEC1F1672",
    virustotalUrl: "",
    requirements: "Windows 10/11 (64-bit), chạy 100% offline",
    features: [
      "Quản lý Công tác Đội đa trường: Tổng quan & Nhắc việc, quản lý Chi đội, Đội viên và Lịch công tác Tổng phụ trách",
      "Sổ Sao đỏ theo tuần (thang 100đ, tùy chỉnh danh mục lỗi riêng từng trường), Sổ giờ học tốt & TKB, Nhập điểm nhanh từ Excel",
      "Tổng hợp Thi đua & Bình xét tự động, xuất Studio Thẻ Zalo 9:16 sắc nét, xuất Excel (.xlsx) và In chuẩn hành chính Chào cờ Thứ 2",
      "Phân tích Heatmap 35 tuần & Cảnh báo sớm học sinh/lớp sa sút nề nếp, kèm tìm kiếm nhanh Ctrl+K và sao lưu 1 chạm JSON",
    ],
    screenshots: [
      {
        src: "/screenshots/sao-do-pro-1.webp",
        caption: "Tổng quan & Nhắc việc — Quản lý đa trường, Top 5 Chi đội dẫn đầu và Lịch công tác Tổng phụ trách",
      },
      {
        src: "/screenshots/sao-do-pro-2.webp",
        caption: "Thi đua, Zalo 9:16 & Bình xét — Bảng tổng hợp điểm, Studio Thẻ Zalo 9:16, xuất Excel & In chuẩn hành chính",
      },
      {
        src: "/screenshots/sao-do-pro-3.webp",
        caption: "Phân tích Heatmap 35 tuần — Bảng nhiệt nề nếp trực quan & hệ thống Cảnh báo sớm học sinh vi phạm",
      },
      {
        src: "/screenshots/sao-do-pro-4.webp",
        caption: "Sổ Sao đỏ theo tuần — Ghi nhận lỗi trừ điểm/điểm cộng thang 100đ và tùy chỉnh danh mục lỗi riêng từng trường",
      },
    ],
    faq: [
      {
        q: "Sao Đỏ Pro có cần kết nối mạng Internet để chấm điểm thi đua không?",
        a: "Không. Ứng dụng hoạt động hoàn toàn offline trên máy tính Windows, dữ liệu được lưu trực tiếp trên máy để đảm bảo tốc độ và bảo mật.",
      },
      {
        q: "Cài đặt Sao Đỏ Pro có cần cài thêm phần mềm phụ trợ nào không?",
        a: "Không. Bạn chỉ cần tải tệp SaoDoPro_4.5.0_Setup.exe (3.86 MB) và bấm cài đặt là sử dụng được ngay trên Windows 10/11.",
      },
    ],
    relatedSlugs: ["classt", "boctham", "wxoffice"],
    changelog: [
      {
        version: "4.5.0",
        date: "2026-12-29",
        notes: [
          "Cập nhật bản cài đặt Sao Đỏ Pro v4.5.0 (SaoDoPro_4.5.0_Setup.exe — 3.86 MB) tối ưu hiệu năng và độ ổn định",
          "Cải tiến quy trình quản lý Công tác Đội, Sổ Sao đỏ theo tuần và tổng hợp thi đua liên đội",
        ],
      },
      {
        version: "4.0.0",
        date: "2026-12-28",
        notes: [
          "Phát hành chính thức Sao Đỏ Pro v4.0.0 với bộ cài đặt chuẩn Windows (SaoDoPro_4.0.0_Setup.exe)",
          "Tối ưu giao diện chấm điểm nề nếp, tổng hợp xếp hạng thi đua liên đội nhanh và gọn nhẹ",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-29T01:15:00.000Z",
  },
  {
    slug: "wxoffice",
    name: "WXOffice",
    tagline: "Bộ Office tiếng Việt offline cho giáo viên — tích hợp WX Giáo Viên & chuẩn NĐ 30",
    description:
      "Bộ phần mềm văn phòng Desktop hoàn chỉnh (Word .docx, Excel .xlsx, PowerPoint .pptx và PDF) chạy 100% offline trên Windows, giao diện tiếng Việt mặc định và không cần bản quyền Microsoft Office. Tích hợp sẵn 2 plugin độc quyền WX Giáo Viên (soạn giáo án CV 5512, trộn đề trắc nghiệm + đáp án, ký hiệu Toán–Lý–Hóa) và WX Tools (chuẩn hóa Nghị định 30/2020/NĐ-CP, đổi số thành chữ VN, tạo mã QR offline) cùng 6 mẫu tài liệu Việt Nam cài sẵn.",
    category: "teacher",
    platform: "Windows (64-bit)",
    version: "2.0.0",
    fileSize: "357.4 MB",
    badge: "Mới ra mắt v2.0",
    downloadUrl:
      "https://github.com/quocquan2705/wxoffice/releases/download/v2.0.0/WXOffice-Setup-x64.exe",
    liveUrl: "",
    githubRepo: "quocquan2705/wxoffice",
    sha256: "",
    virustotalUrl: "",
    requirements: "Windows 10/11 (64-bit), chạy 100% offline không cần Microsoft Office",
    features: [
      "Mở, soạn thảo và lưu chuẩn Word (.docx), Excel (.xlsx), PowerPoint (.pptx) & PDF hoàn toàn offline",
      "Plugin WX Giáo Viên: chèn Khung Đề Thi, Giáo án Công văn 5512, Khung Điểm & Lời phê chỉ bằng 1 click",
      "Trộn đề trắc nghiệm tự động kèm sinh bảng đáp án ngay trong tài liệu + 36 ký hiệu Toán–Lý–Hóa nhanh",
      "Plugin WX Tools: chuẩn hóa văn bản theo Nghị định 30/2020/NĐ-CP, đổi số tiền thành chữ tiếng Việt & tạo QR offline",
      "Cài sẵn 6 mẫu chuẩn Việt Nam: Sổ điểm Thông tư 22 (tự động tính ĐTB & xếp loại), Giáo án 5512, Slide bài giảng, Hợp đồng, Bảng chi tiêu, CV",
    ],
    changelog: [
      {
        version: "2.0.0",
        date: "2026-12-27",
        notes: [
          "Phát hành bản cài đặt Windows 64-bit hoàn chỉnh (WXOffice-Setup-x64.exe) với giao diện sáng sắc nét, mặc định tiếng Việt",
          "Tích hợp sẵn Plugin WX Giáo Viên (CV 5512, Trộn đề + Đáp án, 36 ký hiệu Toán–Lý–Hóa) và Plugin WX Tools (NĐ 30/2020, Đổi số thành chữ, QR offline)",
          "Cài sẵn 6 mẫu Việt Nam gồm Sổ điểm Thông tư 22/2021/TT-BGDĐT tính điểm trung bình & xếp loại tự động",
        ],
      },
    ],
    screenshots: [
      {
        src: "/screenshots/wxoffice-teacher.svg",
        caption: "Soạn Giáo án CV 5512, trộn đề trắc nghiệm & chèn ký hiệu Toán–Lý–Hóa với Plugin WX Giáo Viên",
      },
      {
        src: "/screenshots/wxoffice-spreadsheet.svg",
        caption: "Sổ điểm xếp loại học sinh tự động & Plugin WX Tools chuẩn Nghị định 30/2020/NĐ-CP",
      },
      {
        src: "/screenshots/wxoffice-templates.svg",
        caption: "Trọn bộ 4 công cụ Word • Excel • PowerPoint • PDF kèm 6 mẫu tài liệu chuẩn Việt Nam cài sẵn",
      },
    ],
    faq: [
      {
        q: "WXOffice có cần cài sẵn Microsoft Office hay mạng Internet không?",
        a: "Không. WXOffice chạy độc lập 100% offline trên Windows 10/11 (64-bit), mở và lưu trực tiếp file .docx, .xlsx, .pptx và PDF.",
      },
      {
        q: "Plugin WX Giáo Viên và WX Tools có phải cài thêm không?",
        a: "Không cần. Cả 2 plugin cùng 6 mẫu chuẩn Việt Nam (Giáo án 5512, Sổ điểm học sinh, Slide bài giảng...) đều đã được đóng gói sẵn trong bộ cài đặt.",
      },
      {
        q: "File soạn trên WXOffice gửi sang máy cài Microsoft Word/Excel có bị lỗi font không?",
        a: "Không. WXOffice dùng chuẩn định dạng OOXML (.docx, .xlsx, .pptx) và font Times New Roman chuẩn Nghị định 30/2020/NĐ-CP nên mở trên Microsoft Office giữ nguyên bố cục.",
      },
      {
        q: "Windows hiện cảnh báo xanh SmartScreen khi chạy file cài đặt thì làm sao?",
        a: "Đây là cảnh báo mặc định với phần mềm độc lập chưa mua chứng chỉ ký số. Thầy/cô bấm More info (Thông tin thêm) → Run anyway (Vẫn chạy) để cài đặt bình thường.",
      },
    ],
    relatedSlugs: ["classt", "converter-studio-pro", "personal-office"],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-27T05:00:00.000Z",
  },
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
      "Giám sát màn hình, khóa máy, che màn & chặn web/app học sinh qua mạng LAN không cần Internet",
      "Trình chiếu màn hình giáo viên, truyền tệp và tự động thu bài nộp tập trung theo tên học sinh",
      "Tích hợp tạo đề trắc nghiệm AI, ngân hàng đề, trộn đề và theo dõi bài thi trực tiếp",
      "Quản lý sơ đồ phòng máy, danh sách lớp, sổ điểm, điểm danh & tiện ích lớp học tích hợp sẵn",
      "Nhắn tin, gửi thông báo tức thì và điều khiển phím/chuột từ xa từng máy trạm",
      "Tách riêng bộ chạy Máy Giáo Viên và Máy Học Sinh, cài đặt nhanh gọn bằng 1 click",
    ],
    screenshots: [
      {
        src: "/screenshots/classt-1.webp",
        caption: "Màn hình lớp — Giám sát máy trạm, khóa máy, trình chiếu, thu bài & tạo đề AI qua mạng LAN",
      },
      {
        src: "/screenshots/classt-2.webp",
        caption: "Danh sách lớp & sổ điểm — Nhập từ Excel/Word, tự gán máy và quản lý cột điểm GKI/CKI/GKII/CKII",
      },
      {
        src: "/screenshots/classt-3.webp",
        caption: "Sơ đồ phòng máy 2.5D — Tự xếp chỗ theo danh sách, đảo chỗ thi & theo dõi bảng nề nếp trực quan",
      },
    ],
    faq: [
      {
        q: "ClassT có cần Internet để chạy trong phòng tin học không?",
        a: "Không. Toàn bộ tính năng giám sát màn hình, khóa máy, trình chiếu và thu/phát bài chạy hoàn toàn trên mạng nội bộ LAN (chỉ tính năng tạo đề bằng AI mới cần Internet).",
      },
      {
        q: "Máy học sinh không hiện trên màn hình Máy Giáo Viên thì xử lý thế nào?",
        a: "Đảm bảo cả hai máy cùng lớp mạng LAN và cho phép ClassT đi qua Windows Defender Firewall ở lần mở đầu tiên (chọn Private & Public network).",
      },
      {
        q: "Windows hiện cảnh báo xanh SmartScreen khi cài đặt có sao không?",
        a: "Đây là cảnh báo mặc định với phần mềm độc lập chưa mua chứng chỉ số đắt tiền. Bạn có thể đối chiếu mã SHA-256 ở cột bên phải, sau đó bấm More info → Run anyway.",
      },
    ],
    relatedSlugs: ["edugame", "converter-studio-pro"],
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
    screenshots: [
      {
        src: "/screenshots/boctham-1.webp",
        caption: "Sơ đồ thi đấu — Sơ đồ nhánh đối xứng sắc nét, phóng to toàn màn hình & phát QR trực tiếp",
      },
      {
        src: "/screenshots/boctham-2.webp",
        caption: "Thiết lập & Bốc thăm — Nhập danh sách từ Excel/Word, lọc trùng, tránh cùng lớp gặp sớm & bốc thăm công khai",
      },
      {
        src: "/screenshots/boctham-3.webp",
        caption: "Lịch đấu & Nhập tỷ số — Theo dõi toàn bộ trận đấu từng vòng, phân sân và in/xuất file nhanh",
      },
    ],
    faq: [
      {
        q: "Khán giả và học sinh có cần cài app để xem bảng đấu không?",
        a: "Không. Giáo viên chỉ cần bấm Xem QR trên thanh công cụ — mọi người quét mã bằng điện thoại là xem trực tiếp kết quả cập nhật theo thời gian thực trên trình duyệt.",
      },
      {
        q: "Nếu đang tổ chức giải mà mất điện thì có bị mất dữ liệu không?",
        a: "Không. Ứng dụng tự động lưu sau mỗi thao tác và giữ sẵn 20 bản sao lưu xoay vòng ngay trên máy để khôi phục bất kỳ lúc nào.",
      },
      {
        q: "Có thể tạo nhiều môn thi đấu trong cùng một giải hội thao không?",
        a: "Có. Bạn có thể quản lý nhiều giải đấu và nhiều môn (Bóng đá, Cờ vua, Cầu lông, Điền kinh...) độc lập trong cùng một giao diện.",
      },
    ],
    relatedSlugs: ["converter-studio-pro", "edugame"],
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
    version: "16.0.0",
    fileSize: "0.63 MB",
    badge: "Mới nhất",
    downloadUrl:
      "https://github.com/quocquan2705/ConverterStudioPro/releases/download/v16.0.0/Converter_Studio_Pro_Setup.exe",
    liveUrl: "",
    githubRepo: "quocquan2705/ConverterStudioPro",
    sha256:
      "3E0FD416B2A199DAE1812547F75A79D1423D5D337262C70D379300A7012F38C9",
    virustotalUrl: "",
    requirements: "Windows 10/11 (64-bit), .NET Framework 4.8+",
    features: [
      "8 công cụ chuyển đổi tốc độ cao: Word/Excel/PowerPoint ↔ PDF, Ảnh → PDF, Excel ↔ CSV chuẩn UTF-8 cho SMAS/VnEdu/Azota",
      "10 công cụ xử lý PDF Pro: ghép, tách, nén, đóng dấu Watermark & xuất ảnh HD gửi Zalo",
      "11 công cụ soạn giảng, xử lý văn bản và hỗ trợ nhận xét học sinh theo TT 27 & TT 22",
      "Tích hợp Tiện Ích Lớp Học Số cùng 15 công cụ xử lý ảnh Pro & quản lý file hàng loạt",
      "Hệ thống giao diện Luxury Theme Engine với 8 bảng màu hiện đại, hoạt động 100% offline",
      "Siêu gọn nhẹ (< 1 MB), khởi động tức thì, dữ liệu bảo mật hoàn toàn trên máy cá nhân",
    ],
    screenshots: [
      {
        src: "/screenshots/converter-studio-pro-1.webp",
        caption: "Giao diện Converter Studio Pro v15.1 — Chuyển đổi tài liệu, PDF Pro & tiện ích giáo viên",
      },
    ],
    faq: [
      {
        q: "Chuyển đổi file có bị đẩy tài liệu lên mạng không?",
        a: "Không. 100% thao tác chuyển đổi Word/Excel/PDF, xử lý ảnh và soạn giảng chạy trực tiếp trên máy tính cá nhân của bạn, an toàn tuyệt đối cho giáo án và đề thi.",
      },
      {
        q: "Xuất CSV từ Excel cho SMAS / VnEdu / Azota có bị lỗi font tiếng Việt không?",
        a: "Công cụ Excel ↔ CSV trong Converter Studio Pro tự động chuẩn hóa bảng mã UTF-8 có BOM, giúp nhập danh sách học sinh lên SMAS/VnEdu/Azota không bao giờ bị vỡ font.",
      },
      {
        q: "Máy có cần cài Microsoft Office trước không?",
        a: "Các công cụ PDF, Ảnh, CSV và Tiện ích chạy độc lập không cần Office; riêng chuyển đổi Word/Excel/PowerPoint ↔ PDF giữ nguyên bố cục sẽ tận dụng Microsoft Office có sẵn trên máy.",
      },
    ],
    relatedSlugs: ["personal-office", "classt"],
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
    platform: "Web • Offline",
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
    screenshots: [
      {
        src: "/screenshots/personal-office-1.webp",
        caption: "Soạn thảo Word (.docx) — Đầy đủ định dạng, chèn bảng/ảnh, tự động lưu cục bộ và in ra PDF",
      },
      {
        src: "/screenshots/personal-office-2.webp",
        caption: "Bảng tính Excel (.xlsx) — Hỗ trợ công thức SUM/VLOOKUP/IF, nhiều sheet, sắp xếp & xuất file .xlsx",
      },
      {
        src: "/screenshots/personal-office-3.webp",
        caption: "Trình chiếu PowerPoint (.pptx) — Kéo thả khung chữ/ảnh/biểu đồ, ghi chú diễn giả & trình chiếu toàn màn hình",
      },
    ],
    faq: [
      {
        q: "Tài liệu tôi soạn được lưu ở đâu? Có bị lộ ra ngoài không?",
        a: "Mọi tài liệu được tự động lưu ngay trong bộ nhớ trình duyệt trên thiết bị của bạn (LocalStorage/IndexedDB), không gửi lên máy chủ nào và vẫn mở lại được khi mất mạng.",
      },
      {
        q: "File xuất ra có mở được bằng Microsoft Office bình thường không?",
        a: "Có. Ứng dụng hỗ trợ xuất trực tiếp định dạng chuẩn .docx, .xlsx, .pptx và in ra PDF chỉ bằng 1 bấm.",
      },
      {
        q: "Có cần cài đặt hay đăng ký tài khoản không?",
        a: "Không cần. Bấm Mở dùng ngay là vào thẳng trình soạn thảo trên Chrome, Edge, Safari hoặc Firefox.",
      },
    ],
    relatedSlugs: ["converter-studio-pro", "edugame"],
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
  {
    slug: "edugame",
    name: "QuannSoft EduGame",
    tagline: "16 trò chơi học tập tương tác Multiplayer Realtime & Giao bài về nhà",
    description:
      "Nền tảng tổ chức trò chơi trắc nghiệm trực tiếp cho cả lớp 40–50 học sinh bằng mã QR với 16 chế độ chơi sinh động dùng chung 1 bộ đề (Đào Kho Báu, Thủ Thành Tri Thức, Đua Phi Thuyền, Kéo Co 2 Đội, Ai Là Triệu Phú, Câu Cá, Nông Trại, Đua Thuyền Rồng...). Hỗ trợ soạn đề, import Excel (.xlsx) và xuất báo cáo thống kê câu sai nhiều nhất.",
    category: "webapp",
    platform: "Web • Realtime",
    version: "1.0.0",
    fileSize: "Web App",
    badge: "16 chế độ chơi",
    downloadUrl: "",
    liveUrl: "/edugame",
    githubRepo: "",
    sha256: "",
    virustotalUrl: "",
    requirements: "Trình duyệt hiện đại trên máy tính, máy chiếu và điện thoại học sinh",
    features: [
      "Tổ chức phòng chơi Multiplayer Realtime 40–50 học sinh bằng mã 6 ký tự & mã QR (không cần tài khoản)",
      "16 chế độ trò chơi đồ họa sinh động dùng chung 1 bộ đề: Đào Kho Báu, Thủ Thành, Đua Phi Thuyền, Kéo Co, Ai Là Triệu Phú, Câu Cá, Đua Thuyền Rồng, Nông Trại...",
      "Hỗ trợ cả 2 hình thức: Thi đấu trực tiếp trên máy chiếu (Live) & Giao bài về nhà tự động nộp điểm",
      "Soạn câu hỏi, dán nhanh nhiều câu, import từ file Excel (.xlsx) có sẵn file mẫu & xuất/nhập JSON",
      "Báo cáo tự động điểm từng học sinh, Top câu hỏi sai nhiều nhất và xuất file Excel (.xlsx) 1 bấm",
      "Tích hợp sẵn 2 bộ đề mẫu (Tin học & Tiếng Anh) cùng chế độ Demo Local dùng thử ngay",
    ],
    screenshots: [
      {
        src: "/screenshots/edugame-1.webp",
        caption: "Trang chủ EduGame — 16 chế độ trò chơi Chibi dùng chung 1 bộ đề, nhập mã 6 ký tự vào phòng ngay",
      },
      {
        src: "/screenshots/edugame-4.webp",
        caption: "Khu vực Giáo viên — Quản lý kho đề, tải file mẫu Excel (.xlsx) và mở phòng Live hoặc Giao bài về nhà",
      },
      {
        src: "/screenshots/edugame-5.webp",
        caption: "Chọn chế độ chơi Live (11 trò) — Chọn thời lượng 3–10 phút rồi bấm Tạo phòng & Chiếu QR cho cả lớp",
      },
      {
        src: "/screenshots/edugame-2.webp",
        caption: "Đang thi Đào Kho Báu — Trả lời đúng mở 1 trong 3 rương vàng (cộng điểm, x2 hoặc lật kèo bạn cùng lớp)",
      },
      {
        src: "/screenshots/edugame-3.webp",
        caption: "Đang chơi Thủ Thành Tri Thức — Trả lời câu hỏi kiếm vàng xây Tháp Laser & Tháp Băng chặn 5 đợt quái",
      },
    ],
    faq: [
      {
        q: "Học sinh có cần tạo tài khoản hay tải app để tham gia phòng chơi không?",
        a: "Không. Học sinh chỉ cần quét mã QR trên máy chiếu hoặc nhập mã phòng 6 ký tự cùng Họ tên + Lớp là vào chơi ngay trên điện thoại hoặc máy tính.",
      },
      {
        q: "Giáo viên nhập bộ câu hỏi có mất nhiều thời gian không?",
        a: "Không. Bạn có thể tải file Excel mẫu (.xlsx) điền sẵn câu hỏi rồi import 1 bấm, dán nhanh văn bản, hoặc dùng ngay 2 bộ đề mẫu Tin học & Tiếng Anh.",
      },
      {
        q: "Khác nhau giữa Đào Kho Báu và Thủ Thành Tri Thức là gì?",
        a: "Đào Kho Báu tối ưu cho thi đấu trực tiếp cả lớp 40–50 bạn trên máy chiếu với màn mở rương lật kèo kịch tính; Thủ Thành Tri Thức tối ưu cho giao bài về nhà để học sinh tự cày vượt ải và nộp điểm tự động.",
      },
    ],
    relatedSlugs: ["classt", "boctham"],
    changelog: [
      {
        version: "1.0.0",
        date: "2026-12-27",
        notes: [
          "Ra mắt v1.0 với trọn bộ 16 chế độ trò chơi tương tác kèm bộ hình minh họa nhân vật mới",
          "Hỗ trợ đồng bộ Realtime (Supabase Live / Demo Local), nhập xuất Excel và báo cáo thống kê lớp học",
        ],
      },
    ],
    downloads: 0,
    published: true,
    updatedAt: "2026-12-26T09:00:00.000Z",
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
