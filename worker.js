// Worker cầu nối đa hãng cho tooltranslator (triển khai 1 lần duy nhất).
// KHÔNG chứa logic chọn model cứng — provider/model/max_tokens/extra nhận từ models.config.json trên UI.
// Secrets trên Cloudflare Worker (khuyến nghị đặt tại Workers & Pages -> Settings -> Variables and Secrets):
//   - GROQ_API_KEY
//   - GEMINI_API_KEY
//   - OPENROUTER_API_KEY
//   - MISTRAL_API_KEY
// Tùy chọn bảo mật:
//   - ALLOWED_ORIGIN (vd: https://trinhhg.github.io — bỏ trống = *)
//   - TRANSLATOR_TOKEN (nếu đặt, UI phải nhập cùng token)

const PROVIDERS = {
  groq: {
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    secretKey: "GROQ_API_KEY",
    defaultModel: "openai/gpt-oss-120b",
    type: "openai"
  },
  openrouter: {
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    secretKey: "OPENROUTER_API_KEY",
    defaultModel: "qwen/qwen3-235b-a22b:free",
    type: "openai"
  },
  mistral: {
    endpoint: "https://api.mistral.ai/v1/chat/completions",
    secretKey: "MISTRAL_API_KEY",
    defaultModel: "mistral-small-latest",
    type: "openai"
  },
  gemini: {
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models",
    secretKey: "GEMINI_API_KEY",
    defaultModel: "gemini-2.5-flash",
    type: "gemini"
  }
};

function parseRateHeaders(r) {
  const num = (k) => {
    const v = r.headers.get(k);
    return v !== null && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : null;
  };
  return {
    remainingTokens: num("x-ratelimit-remaining-tokens") ?? num("x-ratelimit-remaining-tokens-minute"),
    resetTokens: r.headers.get("x-ratelimit-reset-tokens") || null,
    remainingRequests: num("x-ratelimit-remaining-requests") ?? num("x-ratelimit-remaining-req-minute")
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allow = env.ALLOWED_ORIGIN || "*";
    const CORS = {
      "Access-Control-Allow-Origin": allow === "*" ? "*" : allow,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,X-Token,X-Provider-Key",
      "Vary": "Origin"
    };

    const J = (d, s = 200) => new Response(JSON.stringify(d), {
      status: s,
      headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" }
    });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (allow !== "*" && origin && origin !== allow) return J({ ok: false, error: "Origin không được phép" }, 403);

    const url = new URL(request.url);
    if (request.method === "GET") {
      const secrets = {};
      for (const [name, p] of Object.entries(PROVIDERS)) {
        secrets[name] = !!env[p.secretKey];
      }
      return J({
        ok: true,
        bridge: "multi-provider-v3",
        model: env.GROQ_MODEL || PROVIDERS.groq.defaultModel,
        hasKey: !!env.GROQ_API_KEY,
        secrets,
        needToken: !!env.TRANSLATOR_TOKEN
      });
    }

    if (request.method !== "POST" || url.pathname !== "/chat") {
      return J({ ok: false, error: "Not found" }, 404);
    }
    if (env.TRANSLATOR_TOKEN && request.headers.get("X-Token") !== env.TRANSLATOR_TOKEN) {
      return J({ ok: false, error: "Sai TRANSLATOR_TOKEN" }, 401);
    }

    let b;
    try { b = await request.json(); }
    catch { return J({ ok: false, error: "Body không phải JSON" }, 400); }

    const providerId = String(b.provider || "groq").toLowerCase().trim();
    const prov = PROVIDERS[providerId];
    if (!prov) return J({ ok: false, error: `Provider không hỗ trợ: ${providerId}` }, 400);

    // Ưu tiên API key tạm từ UI (nếu người dùng nhập ở localStorage để đổi nhanh), fallback về Secret trên Worker
    const headerKey = String(request.headers.get("X-Provider-Key") || "").trim();
    const apiKey = headerKey || String(env[prov.secretKey] || "").trim();
    if (!apiKey) {
      return J({
        ok: false,
        status: 400,
        error: `Thiếu API key cho ${providerId}. Đặt secret ${prov.secretKey} trên Worker hoặc nhập key dự phòng ở mục Model & Hạn mức.`
      }, 400);
    }

    const system = String(b.system || "");
    const user = String(b.user || "");
    if (!user || system.length + user.length > 160000) {
      return J({ ok: false, error: "Nội dung rỗng hoặc quá dài (>160KB)" }, 400);
    }

    const model = String(b.model || env.GROQ_MODEL || prov.defaultModel).trim();
    const maxTok = Math.max(1200, Math.min(Number(b.max_tokens) || 3200, 16384));
    const extra = (b.extra && typeof b.extra === "object" && !Array.isArray(b.extra)) ? b.extra : {};

    // 1. GOOGLE GEMINI / GEMMA API
    if (prov.type === "gemini") {
      const isGemma = /^gemma-/i.test(model);
      const bodyPayload = {
        contents: [
          {
            role: "user",
            parts: [{ text: isGemma && system ? `${system}\n\n${user}` : user }]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: maxTok,
          ...(isGemma ? {} : { responseMimeType: "application/json" }),
          ...extra
        }
      };
      if (!isGemma && system) {
        bodyPayload.systemInstruction = { parts: [{ text: system }] };
      }

      let r;
      try {
        r = await fetch(`${prov.endpoint}/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify(bodyPayload)
        });
      } catch (e) {
        return J({ ok: false, status: 0, error: "Không gọi được Gemini API: " + (e && e.message || e) });
      }

      const retryAfter = r.headers.get("retry-after") ? Number(r.headers.get("retry-after")) : 0;
      const rl = parseRateHeaders(r);
      const j = await r.json().catch(() => null);

      if (!r.ok) {
        const errMsg = (j && j.error && j.error.message) || ("Gemini HTTP " + r.status);
        return J({ ok: false, status: r.status, retryAfter, rl, error: errMsg });
      }

      const cand = j && j.candidates && j.candidates[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const content = parts.map((p) => p && p.text ? p.text : "").join("");
      const um = j && j.usageMetadata;
      const usage = um ? {
        prompt_tokens: um.promptTokenCount || 0,
        completion_tokens: um.candidatesTokenCount || 0,
        total_tokens: um.totalTokenCount || ((um.promptTokenCount || 0) + (um.candidatesTokenCount || 0))
      } : null;

      return J({
        ok: true,
        status: 200,
        provider: providerId,
        model,
        content,
        finish_reason: (cand && cand.finishReason || "STOP").toLowerCase(),
        usage,
        rl
      });
    }

    // 2. OPENAI-COMPATIBLE (GROQ, OPENROUTER, MISTRAL)
    const headers = {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + apiKey
    };
    if (providerId === "openrouter") {
      headers["HTTP-Referer"] = origin || "https://github.com/trinhhg/tooltranslator";
      headers["X-Title"] = "VPNTrinhHg Translator";
    }

    const payload = {
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      temperature: 0.1,
      ...(providerId === "groq" ? { max_completion_tokens: maxTok } : { max_tokens: maxTok }),
      ...(providerId === "openrouter" ? {} : { response_format: { type: "json_object" } }),
      ...extra
    };

    let r;
    try {
      r = await fetch(prov.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
    } catch (e) {
      return J({ ok: false, status: 0, error: `Không gọi được ${providerId}: ` + (e && e.message || e) });
    }

    const retryAfter = r.headers.get("retry-after") ? Number(r.headers.get("retry-after")) : 0;
    const rl = parseRateHeaders(r);
    const j = await r.json().catch(() => null);

    if (!r.ok) {
      let errMsg = (j && j.error && j.error.message) || (`${providerId} HTTP ` + r.status);
      if (j && j.error && j.error.failed_generation) {
        errMsg += " [failed_generation: " + String(j.error.failed_generation).slice(0, 150) + "...]";
      }
      return J({ ok: false, status: r.status, retryAfter, rl, error: errMsg });
    }

    const msg = (j && j.choices && j.choices[0] && j.choices[0].message) || {};
    return J({
      ok: true,
      status: 200,
      provider: providerId,
      model,
      content: msg.content || "",
      hasReasoning: !!(msg.reasoning || msg.reasoning_content),
      finish_reason: j && j.choices && j.choices[0] && j.choices[0].finish_reason,
      usage: (j && j.usage) || null,
      rl
    });
  }
};
