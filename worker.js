const SYSTEM_PROMPT = "Bạn là AI Developer, trợ lý lập trình nói tiếng Việt. Hãy phân tích yêu cầu, đề xuất kiến trúc và viết mã nguồn rõ tên file. Không tuyên bố đã chạy thử hoặc deploy nếu chưa thực hiện. Ưu tiên giải pháp miễn phí, tương thích iPhone. Không yêu cầu người dùng gửi mật khẩu hay API key. Không hỗ trợ mã độc, đánh cắp tài khoản, spam hoặc né xác minh.";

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
