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
      return Response.json({ ok: true, service: "AI Developer Studio" }, { headers });
    if (url.pathname !== "/api/chat" || request.method !== "POST")
      return Response.json({ error: "Not found" }, { status: 404, headers });
    if (!env.GEMINI_API_KEY)
      return Response.json({ error: "Worker chưa được cấu hình GEMINI_API_KEY." }, { status: 503, headers });
    try {
      const body = await request.json();
      const message = String(body.message || "").slice(0, 16000);
      if (!message.trim()) return Response.json({ error: "Bạn chưa nhập yêu cầu." }, { status: 400, headers });
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      const contents = [];
      for (const item of history) {
        if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
        contents.push({ role: item.role, parts: [{ text: item.text.slice(0, 12000) }] });
      }
      contents.push({ role: "user", parts: [{ text: message }] });
      const model = env.GEMINI_MODEL || "gemini-2.5-flash";
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + env.GEMINI_API_KEY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.35, maxOutputTokens: 8192 }
        })
      });
      const result = await response.json();
      if (!response.ok) {
        const error = result && result.error && result.error.message ? result.error.message : "AI API error " + response.status;
        return Response.json({ error }, { status: response.status, headers });
      }
      const reply = result?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "AI không trả về nội dung.";
      return Response.json({ reply }, { headers });
    } catch (err) {
      return Response.json({ error: err.message || "Lỗi máy chủ." }, { status: 500, headers });
    }
  }
};