# Sổ Tay Gia Sư - Chấm Công

Ứng dụng quản lý chấm công và thu nhập cho gia sư, được xây dựng với React + Vite và deploy trên Cloudflare Pages.

## Tính năng

- ✅ Quản lý học sinh với đơn giá riêng
- ✅ Chấm công buổi dạy với thời gian và số tiền
- ✅ Lịch học định kỳ theo tuần
- ✅ Calendar view với màu sắc phân biệt học sinh
- ✅ Báo cáo thu nhập theo tháng
- ✅ Xem chi tiết buổi dạy theo từng học sinh
- ✅ Quản lý người dùng (Admin)
- ✅ Đăng nhập/Đăng ký/Quên mật khẩu

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Cloudflare Pages Functions
- **Database**: Cloudflare D1 (SQLite)
- **Deploy**: Cloudflare Pages

## Cài đặt

```bash
npm install
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

Xem file [DEPLOY.md](./DEPLOY.md) để biết chi tiết cách deploy.

### Quick Deploy

```bash
npm run deploy
```

## Database Migration

Sau khi deploy, cần chạy migration để thêm cột `color`:

```bash
wrangler d1 execute chamcong-db --file=./migrations/add_color_to_students.sql
```

Hoặc chạy SQL trực tiếp trong Cloudflare Dashboard:

```sql
ALTER TABLE students ADD COLUMN color TEXT DEFAULT '#3B82F6';
```

## Domain

- Production: https://chamcong.pages.dev

## License

MIT


