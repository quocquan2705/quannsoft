import { Quiz } from "./types";

export const SAMPLE_QUIZZES: Quiz[] = [
  {
    id: "sample-tin-hoc",
    title: "Tin học THPT — Mạng máy tính & An toàn thông tin",
    subject: "Tin học",
    description:
      "10 câu hỏi trọng tâm về giao thức mạng, địa chỉ IP, bảo mật mật khẩu và phòng chống lừa đảo trực tuyến.",
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    questions: [
      {
        id: "it-1",
        prompt: "Giao thức nào được sử dụng để truyền tải trang web có mã hóa an toàn trên Internet?",
        options: ["HTTP", "HTTPS", "FTP", "SMTP"],
        correctIndex: 1,
        explanation:
          "HTTPS (HTTP Secure) sử dụng TLS/SSL để mã hóa dữ liệu trao đổi giữa trình duyệt và máy chủ.",
        timeLimitSec: 20,
      },
      {
        id: "it-2",
        prompt: "Thiết bị nào có chức năng định tuyến gói tin giữa các mạng khác nhau (ví dụ mạng LAN và Internet)?",
        options: ["Switch", "Hub", "Router", "Repeater"],
        correctIndex: 2,
        explanation:
          "Router (bộ định tuyến) đọc địa chỉ IP đích và chuyển tiếp gói tin giữa các mạng khác nhau.",
        timeLimitSec: 20,
      },
      {
        id: "it-3",
        prompt: "Hệ thống DNS trên Internet có vai trò chính là gì?",
        options: [
          "Chặn virus và phần mềm độc hại",
          "Phân giải tên miền thành địa chỉ IP",
          "Cấp phát địa chỉ MAC cho thiết bị",
          "Nén dữ liệu trước khi gửi qua mạng",
        ],
        correctIndex: 1,
        explanation:
          "DNS (Domain Name System) dịch tên miền dễ nhớ như quannsoft.vercel.app thành địa chỉ IP số.",
        timeLimitSec: 20,
      },
      {
        id: "it-4",
        prompt: "Hình thức tấn công giả mạo email/trang web ngân hàng để đánh cắp mật khẩu được gọi là gì?",
        options: ["DDoS", "Phishing", "Brute Force", "SQL Injection"],
        correctIndex: 1,
        explanation:
          "Phishing (tấn công lừa đảo) giả mạo tổ chức uy tín nhằm lừa người dùng tự nhập thông tin nhạy cảm.",
        timeLimitSec: 20,
      },
      {
        id: "it-5",
        prompt: "Mật khẩu nào dưới đây có độ an toàn cao nhất?",
        options: ["12345678", "nguyenvana2009", "MatKhau123", "K9#mP2!vQ8@xL"],
        correctIndex: 3,
        explanation:
          "Mật khẩu mạnh nên dài từ 12 ký tự trở lên, kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt ngẫu nhiên.",
        timeLimitSec: 20,
      },
      {
        id: "it-6",
        prompt: "Xác thực hai yếu tố (2FA) giúp tăng cường bảo mật bằng cách nào?",
        options: [
          "Yêu cầu nhập mật khẩu hai lần giống nhau",
          "Kết hợp mật khẩu với một yếu tố thứ hai như mã OTP hoặc khóa bảo mật",
          "Tự động đổi mật khẩu mỗi ngày",
          "Chỉ cho phép đăng nhập trên một trình duyệt duy nhất",
        ],
        correctIndex: 1,
        explanation:
          "Ngay cả khi kẻ xấu lộ mật khẩu, chúng vẫn không thể đăng nhập nếu thiếu mã OTP hoặc thiết bị xác thực thứ hai.",
        timeLimitSec: 25,
      },
      {
        id: "it-7",
        prompt: "Mạng cục bộ kết nối các máy tính trong phạm vi một phòng học hoặc tòa nhà gọi là gì?",
        options: ["WAN", "LAN", "MAN", "PAN"],
        correctIndex: 1,
        explanation:
          "LAN (Local Area Network) là mạng cục bộ trong phạm vi địa lý nhỏ như nhà ở, trường học, văn phòng.",
        timeLimitSec: 15,
      },
      {
        id: "it-8",
        prompt: "Đơn vị đo tốc độ truyền dữ liệu mạng phổ biến hiện nay là gì?",
        options: ["MB (Megabyte)", "Mbps (Megabit mỗi giây)", "GHz (Gigahertz)", "DPI (Dots per inch)"],
        correctIndex: 1,
        explanation:
          "Tốc độ mạng đo bằng số bit truyền được trong 1 giây: Kbps, Mbps hoặc Gbps.",
        timeLimitSec: 20,
      },
      {
        id: "it-9",
        prompt: "Phần mềm độc hại mã hóa toàn bộ tập tin của nạn nhân và đòi tiền chuộc được gọi là gì?",
        options: ["Spyware", "Adware", "Ransomware", "Worm"],
        correctIndex: 2,
        explanation:
          "Ransomware (mã độc tống tiền) khóa/mã hóa dữ liệu và yêu cầu trả tiền chuộc để giải mã.",
        timeLimitSec: 20,
      },
      {
        id: "it-10",
        prompt: "Biện pháp tốt nhất để không mất dữ liệu quan trọng khi máy tính bị hỏng ổ cứng hoặc dính mã độc là gì?",
        options: [
          "Tắt màn hình khi không sử dụng",
          "Sao lưu (backup) định kỳ theo quy tắc 3-2-1",
          "Xóa lịch sử trình duyệt hàng tuần",
          "Cài nhiều phần mềm dọn rác cùng lúc",
        ],
        correctIndex: 1,
        explanation:
          "Quy tắc 3-2-1: giữ 3 bản sao dữ liệu trên 2 loại thiết bị lưu trữ khác nhau, trong đó có 1 bản lưu ngoài vị trí chính (cloud/ổ rời).",
        timeLimitSec: 25,
      },
    ],
  },
  {
    id: "sample-tieng-anh",
    title: "Tiếng Anh — Giao tiếp & Ngữ pháp cơ bản",
    subject: "Tiếng Anh",
    description:
      "10 câu hỏi trắc nghiệm chọn nhanh về thì cơ bản, giới từ, từ vựng lớp học và mẫu câu giao tiếp thông dụng.",
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    questions: [
      {
        id: "en-1",
        prompt: "She _____ to school by bicycle every morning.",
        options: ["go", "goes", "going", "went"],
        correctIndex: 1,
        explanation:
          "Thì hiện tại đơn (every morning) với chủ ngữ ngôi thứ ba số ít 'She' → thêm '-es': goes.",
        timeLimitSec: 15,
      },
      {
        id: "en-2",
        prompt: "We have lived in this city _____ 2020.",
        options: ["for", "since", "in", "from"],
        correctIndex: 1,
        explanation:
          "Dùng 'since' trước mốc thời gian (since 2020) trong thì hiện tại hoàn thành; dùng 'for' trước khoảng thời gian.",
        timeLimitSec: 20,
      },
      {
        id: "en-3",
        prompt: "What is the opposite meaning of the word 'ancient'?",
        options: ["old", "modern", "famous", "historic"],
        correctIndex: 1,
        explanation: "'Ancient' nghĩa là cổ xưa; trái nghĩa với nó là 'modern' (hiện đại).",
        timeLimitSec: 20,
      },
      {
        id: "en-4",
        prompt: "My brother is very interested _____ learning artificial intelligence.",
        options: ["on", "at", "in", "with"],
        correctIndex: 2,
        explanation: "Cấu trúc cố định: 'be interested in + V-ing / N' (hứng thú với việc gì).",
        timeLimitSec: 15,
      },
      {
        id: "en-5",
        prompt: "If it _____ tomorrow, we will stay at home and play board games.",
        options: ["rain", "rains", "rained", "will rain"],
        correctIndex: 1,
        explanation:
          "Câu điều kiện loại 1: If + S + V (hiện tại đơn), S + will + V → 'If it rains'.",
        timeLimitSec: 20,
      },
      {
        id: "en-6",
        prompt: "Choose the most polite response: 'Would you mind opening the window?'",
        options: [
          "Yes, I do.",
          "Not at all. I'll do it right away.",
          "No, I don't open it.",
          "You're welcome.",
        ],
        correctIndex: 1,
        explanation:
          "Khi đồng ý giúp đỡ với câu hỏi 'Would you mind...?', ta đáp 'Not at all' (Không phiền chút nào).",
        timeLimitSec: 20,
      },
      {
        id: "en-7",
        prompt: "Look! The students _____ a science experiment in the lab right now.",
        options: ["do", "did", "are doing", "have done"],
        correctIndex: 2,
        explanation:
          "Dấu hiệu 'Look!' và 'right now' diễn tả hành động đang diễn ra → thì hiện tại tiếp diễn: 'are doing'.",
        timeLimitSec: 15,
      },
      {
        id: "en-8",
        prompt: "This laptop is much _____ than the one I used last year.",
        options: ["fast", "faster", "fastest", "more fast"],
        correctIndex: 1,
        explanation:
          "So sánh hơn với tính từ ngắn 'fast' + 'than' → 'faster' (có 'much' để nhấn mạnh).",
        timeLimitSec: 15,
      },
      {
        id: "en-9",
        prompt: "The new library _____ by the local community in 2024.",
        options: ["built", "was built", "is building", "has built"],
        correctIndex: 1,
        explanation:
          "Câu bị động ở thì quá khứ đơn (in 2024) với chủ ngữ số ít 'The new library' → 'was built'.",
        timeLimitSec: 20,
      },
      {
        id: "en-10",
        prompt: "You should _____ a break after studying for two hours straight.",
        options: ["make", "do", "take", "give"],
        correctIndex: 2,
        explanation: "Cụm từ tự nhiên (collocation): 'take a break' (nghỉ giải lao).",
        timeLimitSec: 15,
      },
    ],
  },
];
