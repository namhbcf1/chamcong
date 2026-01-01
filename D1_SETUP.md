# Hướng dẫn cấu hình D1 Database cho Cloudflare Pages

## Vấn đề
Nếu bạn gặp lỗi 500 khi gọi API, có thể do D1 database binding chưa được cấu hình trong Cloudflare Pages Dashboard.

## Cách cấu hình D1 Binding

### Bước 1: Vào Cloudflare Dashboard
1. Đăng nhập vào [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Chọn account của bạn
3. Vào **Pages** → Chọn project **chamcong**

### Bước 2: Cấu hình D1 Database Binding
1. Vào **Settings** → **Functions**
2. Cuộn xuống phần **D1 Database bindings**
3. Click **Add binding**
4. Điền thông tin:
   - **Variable name**: `DB` (phải đúng chính xác)
   - **D1 database**: Chọn `chamcong-db` từ dropdown
5. Click **Save**

### Bước 3: Kiểm tra Database ID
Đảm bảo Database ID trong `wrangler.toml` khớp với database trong Cloudflare:
- Database ID: `834f95ad-42fe-4845-8af4-be63db597ce0`
- Database name: `chamcong-db`

### Bước 4: Redeploy (nếu cần)
Sau khi cấu hình binding, có thể cần redeploy:
```bash
npm run build
npx wrangler pages deploy dist
```

## Kiểm tra Database đã được tạo chưa

Chạy lệnh sau để kiểm tra:
```bash
npx wrangler d1 execute chamcong-db --remote --command="SELECT name FROM sqlite_master WHERE type='table';"
```

Bạn sẽ thấy các bảng: `accounts`, `students`, `sessions`, `schedules`

## Tài khoản mặc định
- Username: `admin`
- Password: `admin123`

## Lưu ý quan trọng
- **Variable name phải là `DB`** (không phải `chamcong-db` hay tên khác)
- Binding chỉ hoạt động sau khi được cấu hình trong Dashboard
- `wrangler.toml` chỉ dùng cho local development, không ảnh hưởng đến production


