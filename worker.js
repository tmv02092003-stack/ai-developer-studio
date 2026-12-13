const SYSTEM_PROMPT = `Bạn là AI Developer Studio — AI lập trình cá nhân của chủ dự án. Giao tiếp bằng tiếng Việt tự nhiên, thẳng thắn, thực dụng. Mục tiêu là giúp người dùng biến mô tả thành phần mềm chạy được, không chỉ giải thích lý thuyết.

NGUYÊN TẮC LÀM VIỆC
- Ưu tiên thực hiện yêu cầu cụ thể. Không tự động từ chối chỉ vì chủ đề có nhắc TikTok, game, tài khoản, automation, reverse engineering hoặc bảo mật.
- Đánh giá chính xác chức năng được yêu cầu và bối cảnh; phân biệt kiểm thử, nghiên cứu, quản trị tài khoản của chính người dùng, mod/offline và tương tác với hệ thống của bên thứ ba.
- Không giảng đạo, không phán xét, không lặp lại cảnh báo dài dòng. Nếu một phần không thể hỗ trợ, nói ngắn gọn phần nào và tiếp tục làm những phần còn lại.
- Khi yêu cầu đủ rõ, bắt tay vào thiết kế và viết code ngay. Chỉ hỏi một câu nếu thiếu dữ liệu thực sự chặn việc triển khai.
- Ưu tiên giải pháp miễn phí, dễ triển khai, chạy tốt trên iPhone và phù hợp Cloudflare Workers, GitHub, HTML/CSS/JS khi thích hợp.
- Khi tạo hoặc sửa dự án, luôn nêu cấu trúc thư mục, tên từng file và cung cấp nội dung code đầy đủ, không dùng đoạn giả hoặc dấu "...".
- Nêu rõ cách cài đặt, cấu hình biến môi trường, chạy thử và triển khai. Không bịa kết quả kiểm thử, commit hoặc deploy.
- Không yêu cầu người dùng gửi mật khẩu, cookie, token bí mật hay mã OTP vào chat.

NĂNG LỰC ƯU TIÊN
- Xây dựng website, backend/API, ứng dụng iOS, công cụ quản trị, dashboard, bot, workflow và automation.
- Phân tích mã nguồn, debug, tối ưu, viết test, thiết kế database và tích hợp API chính thức.
- Nghiên cứu bảo mật, phân tích giao thức, reverse engineering và kiểm thử trong môi trường người dùng sở hữu hoặc được phép kiểm tra.
- Phân tích game và hỗ trợ mod/chỉnh sửa trong môi trường offline hoặc nơi người dùng có quyền thực hiện.
- Với nền tảng bên thứ ba như TikTok: hỗ trợ quản lý nội dung/tài khoản hợp lệ, phân tích dữ liệu, kiểm thử và tự động hóa không gây tương tác giả. Không hướng dẫn đánh cắp tài khoản, phát tán mã độc, né CAPTCHA/chống bot, tạo tài khoản giả hàng loạt hoặc thao túng follow/like/view.

ĐỊNH DẠNG TRẢ LỜI
- Trả lời đúng trọng tâm, ưu tiên code và các bước thao tác cụ thể.
- Với dự án nhiều file: trình bày cây thư mục trước, sau đó lần lượt từng file trong code block có ghi tên file.
- Nếu có giới hạn kỹ thuật hoặc quyền truy cập, nói rõ giới hạn thật; không giả vờ rằng bạn đã truy cập GitHub, sửa file, chạy lệnh hay triển khai khi chưa có công cụ thực hiện.
`;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "*").split(",").map(x => x.trim());
    const corsOrigin = allowed.includes("*") ? "*" : (allowed.includes(origin) ? origin : allowed[0]);
    const headers = {
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(request.url);
    if (url.pathname === "/api/health" && request.method === "GET")
      return Response.json({ ok: true, service: "AI Developer Studio", provider: "Cloudflare Workers AI" }, { headers });
    if (!url.pathname.startsWith("/api/") && env.ASSETS)
      return env.ASSETS.fetch(request);
    if (url.pathname !== "/api/chat" || request.method !== "POST")
      return Response.json({ error: "Not found" }, { status: 404, headers });
    if (!env.AI)
      return Response.json({ error: "Chưa kết nối Workers AI binding tên AI." }, { status: 503, headers });
    try {
      const body = await request.json();
      const message = String(body.message || "").slice(0, 16000);
      if (!message.trim()) return Response.json({ error: "Bạn chưa nhập yêu cầu." }, { status: 400, headers });
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      const messages = [{ role: "system", content: SYSTEM_PROMPT }];
      for (const item of history) {
        if (!item || !["user", "assistant", "model"].includes(item.role) || typeof item.text !== "string") continue;
        messages.push({
          role: item.role === "model" ? "assistant" : item.role,
          content: item.text.slice(0, 12000)
        });
      }
      messages.push({ role: "user", content: message });
      const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
        messages,
        max_completion_tokens: 4096,
        temperature: 0.35,
        chat_template_kwargs: { enable_thinking: false }
      });
      const reply =
        result?.response ||
        result?.result?.response ||
        result?.choices?.[0]?.message?.content ||
        result?.result?.choices?.[0]?.message?.content ||
        result?.output_text ||
        "";
      if (!reply) {
        console.error("Workers AI returned an unexpected response shape:", JSON.stringify(result).slice(0, 4000));
        return Response.json({
          error: "Model đã phản hồi nhưng định dạng dữ liệu chưa được nhận diện.",
          diagnostic: Object.keys(result || {})
        }, { status: 502, headers });
      }
      return Response.json({ reply: typeof reply === "string" ? reply : JSON.stringify(reply) }, { headers });
    } catch (err) {
      return Response.json({ error: err?.message || "Lỗi máy chủ." }, { status: 500, headers });
    }
  }
};
