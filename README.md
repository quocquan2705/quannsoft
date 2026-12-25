# QuannSoft

Cổng phân phối phần mềm miễn phí cho giáo viên & văn phòng (ClassT, Bốc Thăm – Sơ đồ thi đấu, Converter Studio Pro, Bộ Office Cá Nhân), kèm trang quản trị `/admin` và Auto-Update API.

## Chạy trên máy cục bộ

```bash
npm install
npm run dev
```

- Trang chủ: `http://localhost:3000`
- Trang quản trị: `http://localhost:3000/admin` (mật khẩu mặc định khi chạy local: `quannsoft-admin`)
- Bộ Office Cá Nhân chạy trực tiếp: `http://localhost:3000/office/index.html`

## Đưa lên mạng miễn phí (Vercel + Supabase + GitHub Releases)

1. Đẩy thư mục này lên 1 repository GitHub.
2. Tạo dự án miễn phí tại [Supabase](https://supabase.com), mở **SQL Editor** và chạy file `supabase/schema.sql`.
3. Tạo dự án tại [Vercel](https://vercel.com) (hoặc Cloudflare Pages), nối với repo GitHub và khai báo các biến môi trường trong `.env.example` (`ADMIN_PASSWORD`, `ADMIN_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
4. Đăng file cài đặt (`.exe`/`.zip`) lên **GitHub Releases**, sau đó vào `/admin` dán link tải (hoặc điền `username/repo` để web tự đồng bộ phiên bản mới nhất), mã `SHA-256` và link `VirusTotal`.
