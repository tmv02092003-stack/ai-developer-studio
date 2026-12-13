# AI Developer Studio — MVP

Website chat với AI để phân tích yêu cầu và viết code. Người dùng xem lại, sao chép hoặc xuất hội thoại. Bản MVP chưa tự chạy code, chưa tự ghi GitHub và chưa tự triển khai dự án.

## Thành phần
- `index.html`: giao diện web tối ưu cho điện thoại.
- `worker.js`: Cloudflare Worker làm API proxy; giữ Gemini API key ở phía máy chủ.
- `wrangler.toml`: cấu hình Worker.

## Triển khai API trên Cloudflare
1. Mở Cloudflare Dashboard → Workers & Pages.
2. Tạo Worker mới tên `ai-developer-studio-api`.
3. Dán nội dung `worker.js` vào editor, lưu và Deploy.
4. Vào Settings → Variables and Secrets, thêm secret:
   - Name: `GEMINI_API_KEY`
   - Value: API key tạo từ Google AI Studio.
5. Nếu cần, đặt biến `GEMINI_MODEL` thành model Gemini mà tài khoản của bạn được phép gọi.
6. Mở `https://TEN-WORKER.TEN-TAI-KHOAN.workers.dev/api/health`. Kết quả đúng có `ok: true`.

Không gửi API key vào khung chat hoặc đưa vào file website. Chỉ lưu trong Worker Secret. API free tier có hạn mức và có thể thay đổi; không bật billing nếu không muốn phát sinh chi phí.

## Đưa website lên Cloudflare Pages
1. Tạo Pages project và kết nối repository này.
2. Chọn framework preset: None; Build command để trống; Output directory là `/`.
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
