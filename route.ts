import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "OPENAI_API_KEY is not configured on the server." }, { status: 500 });

    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const language = body.language === "en" ? "English" : "Persian";
    if (text.length < 80) return NextResponse.json({ error: "Please provide at least 80 characters of study material." }, { status: 400 });
    if (text.length > 30000) return NextResponse.json({ error: "For this first version, keep the text under 30,000 characters." }, { status: 400 });

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a careful educational assessment writer. Create exactly 5 multiple-choice questions in ${language} based ONLY on the supplied source text. Do not use outside knowledge. If a fact is not stated or reasonably inferable from the source, do not ask it. Mix recall and understanding. Each question must have exactly 4 plausible options, exactly one correct answer, and a concise explanation grounded in the source. Return JSON only in this shape: {"questions":[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"..."}]}. correctIndex must be 0-3.`
        },
        { role: "user", content: `SOURCE MATERIAL:\n\n${text}` }
      ]
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("The AI returned an empty response.");
    const parsed = JSON.parse(raw);
    const questions: Question[] = parsed.questions;

    if (!Array.isArray(questions) || questions.length !== 5) throw new Error("AI did not return exactly five questions.");
    for (const q of questions) {
      if (typeof q.question !== "string" || !Array.isArray(q.options) || q.options.length !== 4 ||
          !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3 ||
          typeof q.explanation !== "string") {
        throw new Error("AI returned an invalid question format. Please try again.");
      }
    }
    return NextResponse.json({ questions });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Unexpected server error." }, { status: 500 });
  }
}
