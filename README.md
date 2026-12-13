# AI Developer Studio — MVP

Website chat với AI để phân tích yêu cầu và viết code. Người dùng xem lại, sao chép hoặc xuất hội thoại. Bản MVP chưa tự chạy code, chưa tự ghi GitHub và chưa tự triển khai dự án.

## Thành phần
- `index.html`: giao diện web tối ưu cho điện thoại.
- `worker.js`: Cloudflare Worker API sử dụng Cloudflare Workers AI qua binding `AI`.
- `wrangler.toml`: cấu hình triển khai Worker, gồm binding Workers AI.

## Triển khai API trên Cloudflare
1. Mở Worker đã tạo trong Cloudflare Dashboard.
2. Trong Settings → Bindings, thêm **Workers AI** với variable name `AI`.
3. Kết nối repository này trong phần Builds của Worker.
4. Đảm bảo cấu hình Wrangler trỏ đúng tên Worker hiện có trong Dashboard.
5. Đẩy một commit lên nhánh `main` để kích hoạt build.
6. Kiểm tra endpoint `/api/health`; kết quả đúng có `ok: true`.

Không cần Gemini API key. Mô hình được gọi từ phía Worker qua binding Workers AI. Hạn mức và khả năng sử dụng phụ thuộc gói Cloudflare và model đang khả dụng.

## Đưa website lên Cloudflare Pages
1. Tạo Pages project riêng và kết nối repository này.
2. Chọn framework preset: None; Build command để trống; Output directory là `.`.
3. Deploy. Trang chính là `index.html`.
4. Trên website, mở **Kết nối AI**, nhập địa chỉ Worker (không thêm `/api/chat`), rồi gửi yêu cầu thử.

## Giới hạn và an toàn
- Lịch sử chỉ lưu trong localStorage của trình duyệt hiện tại.
- Chưa có đăng nhập, đồng bộ đa thiết bị, GitHub commit, sandbox chạy code hoặc tự deploy.
- Trước khi công khai cần bổ sung xác thực, giới hạn lượt gọi và chống lạm dụng.
- Không gửi mật khẩu, token hay dữ liệu riêng tư vào hội thoại.

## Cấu trúc
```
index.html
worker.js
wrangler.toml
README.md
```
