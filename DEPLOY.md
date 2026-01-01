# Hướng dẫn Deploy lên Cloudflare Pages

## Cách 1: Auto Deploy với GitHub Actions (Khuyến nghị)

### Bước 1: Setup GitHub Repository Secrets

1. Vào GitHub repository → Settings → Secrets and variables → Actions
2. Thêm các secrets sau:

   - `CLOUDFLARE_API_TOKEN`: API Token từ Cloudflare
     - Vào Cloudflare Dashboard → My Profile → API Tokens
     - Tạo token mới với quyền: `Cloudflare Pages:Edit`
   
   - `CLOUDFLARE_ACCOUNT_ID`: Account ID (đã được cấu hình sẵn: `11a7658618c7a737f41bb9a28e55fadc`)
     - Nếu cần thay đổi, lấy từ URL: `https://dash.cloudflare.com/{ACCOUNT_ID}/...`

### Bước 2: Push code lên GitHub

```bash
git add .
git commit -m "Setup auto deploy"
git push origin main
```

Workflow sẽ tự động chạy và deploy lên Cloudflare Pages khi push code lên branch `main` hoặc `master`.

## Cách 2: Deploy thủ công với Wrangler

### Bước 1: Cài đặt Wrangler

```bash
npm install -g wrangler
# hoặc
npm install --save-dev wrangler
```

### Bước 2: Login Cloudflare

```bash
wrangler login
```

### Bước 3: Build và Deploy

```bash
npm run build
wrangler pages deploy dist --project-name=chamcong
```

Hoặc dùng script có sẵn:

```bash
npm run deploy
```

## Cách 3: Deploy qua Cloudflare Dashboard

1. Vào [Cloudflare Pages Dashboard](https://dash.cloudflare.com/11a7658618c7a737f41bb9a28e55fadc/pages/view/chamcong)
2. Chọn "Upload assets"
3. Upload folder `dist` sau khi build

## Setup Database Migration

Sau khi deploy, cần chạy migration SQL để thêm cột `color`:

1. Vào Cloudflare Dashboard → D1 Database
2. Chọn database `chamcong-db`
3. Chạy SQL:

```sql
ALTER TABLE students ADD COLUMN color TEXT DEFAULT '#3B82F6';
```

Hoặc dùng Wrangler CLI:

```bash
wrangler d1 execute chamcong-db --file=./migrations/add_color_to_students.sql
```

## Domain

Ứng dụng sẽ được deploy tại:
- **Production**: https://chamcong.pages.dev

## Lưu ý

- Đảm bảo D1 Database binding đã được cấu hình trong Cloudflare Pages
- Kiểm tra `wrangler.toml` để đảm bảo database ID đúng
- Sau khi deploy, kiểm tra Functions trong Cloudflare Pages Settings

