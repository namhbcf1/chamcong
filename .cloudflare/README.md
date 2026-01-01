# Cloudflare Configuration

File này chứa các cấu hình cho Cloudflare Pages.

## Files quan trọng:

- `_redirects` trong thư mục `public/` - Đảm bảo routing SPA hoạt động đúng
- `wrangler.toml` - Cấu hình cho Wrangler CLI (nếu dùng)

## Lưu ý về Data Storage:

Hiện tại app sử dụng:
- **LocalStorage** - Lưu trữ chính trên trình duyệt
- **IndexedDB** - Backup tự động (nếu trình duyệt hỗ trợ)

Để data persistent trên cloud và sync giữa các thiết bị, cần setup Cloudflare D1 database (xem DEPLOY.md).

