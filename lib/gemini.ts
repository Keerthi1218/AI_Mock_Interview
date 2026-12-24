type GeminiContent = { role?: string; parts: { text: string }[] };

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function extractJson(text: string) {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Gemini returned invalid JSON.");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function askGemini<T>(prompt: string): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing. Add it to .env.local.");
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS || 30000);
  const retries = Math.max(0, Number(process.env.GEMINI_MAX_RETRIES || 2));
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${API_BASE}/${model}:generateContent?key=${key}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] } satisfies GeminiContent],
          generationConfig: { temperature: 0.4, responseMimeType: "application/json" }
        })
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data?.error?.message || `Gemini request failed (${response.status})`;
        if (response.status === 429 || response.status >= 500) throw new Error(message);
        throw new Error(message);
      }
      const output = data?.candidates?.[0]?.content?.parts?.map((p: {text?: string}) => p.text || "").join("");
      if (!output) throw new Error("Gemini returned an empty response.");
      return extractJson(output) as T;
    } catch (error) {
      lastError = error;
      if (attempt === retries) break;
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI request failed.");
}

export type GeneratedQuestion = { question: string; difficulty: string };

export async function generateQuestion(input: {
  skills: string; role: string; difficulty: string; previousQuestion?: string; previousAnswer?: string;
  score?: number;
}) {
  const adaptive = input.previousAnswer
    ? `Previous question: ${input.previousQuestion}\nStudent answer: ${input.previousAnswer}\nEvaluation score out of 100: ${input.score ?? 0}.
       If score is 70 or above, ask a deeper/harder follow-up. Otherwise ask a simpler clarifying/foundation question.`
    : "Generate a suitable opening technical interview question.";
  return askGemini<GeneratedQuestion>(`
You are a professional technical interviewer. Return JSON only with keys "question" and "difficulty".
Candidate skills: ${input.skills}. Target role: ${input.role}. Starting difficulty: ${input.difficulty}.
${adaptive}
Ask exactly ONE clear, role-relevant question. Do not include the answer.
Difficulty must be BEGINNER, INTERMEDIATE, or ADVANCED.
`);
}

export type Evaluation = {
  correctness: number; depth: number; relevance: number; totalScore: number; feedback: string;
  strengths: string[]; improvements: string[];
};

export async function evaluateAnswer(input: {
  role: string; skills: string; question: string; answer: string;
}) {
  return askGemini<Evaluation>(`
Evaluate this mock interview answer fairly. Return valid JSON with:
correctness, depth, relevance, totalScore (integers 0-100), feedback (short string),
strengths (array of strings), improvements (array of strings).
Score correctness, depth, and relevance separately. totalScore should be their rounded average.
Do not reward irrelevant or fabricated claims. Be constructive and concise.
Role: ${input.role}
Skills: ${input.skills}
Question: ${input.question}
Student answer: ${input.answer}
`);
}
