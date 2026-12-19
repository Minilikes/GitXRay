import { AppError } from "@/lib/errors";
import type { ChatMessage } from "@/lib/types";

export async function gemini(system: string, messages: ChatMessage[]) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "your_gemini_api_key_here") {
    throw new AppError(
      "GEMINI_API_KEY is missing. Add it to the root .env.local file.",
      503
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
      }),
      signal: AbortSignal.timeout(45000),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new AppError(
      data?.error?.message || "The AI service returned an error.",
      response.status === 429 ? 429 : 502
    );
  }
  const text = (data.candidates?.[0]?.content?.parts || [])
    .map((part: { text?: string }) => part.text || "")
    .join("")
    .trim();
  if (!text) throw new AppError("The AI service returned an empty response.", 502);
  return text;
}
