import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { answerSchema } from "@/lib/validation";
import { evaluateAnswer, generateQuestion } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const parsed = answerSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "A valid question ID and answer are required." }, { status: 400 });

    const session = await prisma.interviewSession.findUnique({
      where: { id }, include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    if (!session) return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
    if (session.status !== "IN_PROGRESS") return NextResponse.json({ error: "This interview is already completed." }, { status: 409 });

    const question = session.questions.find(q => q.id === parsed.data.questionId);
    if (!question) return NextResponse.json({ error: "Question does not belong to this session." }, { status: 404 });
    if (question.answerText) return NextResponse.json({ error: "This question has already been answered." }, { status: 409 });

    const evaluation = await evaluateAnswer({
      role: session.targetRole, skills: session.skills,
      question: question.questionText, answer: parsed.data.answer
    });
    const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    const correctness = clamp(evaluation.correctness);
    const depth = clamp(evaluation.depth);
    const relevance = clamp(evaluation.relevance);
    const totalScore = clamp(evaluation.totalScore ?? (correctness + depth + relevance) / 3);

    await prisma.interviewQuestion.update({
      where: { id: question.id },
      data: {
        answerText: parsed.data.answer, correctness, depth, relevance, totalScore,
        feedback: String(evaluation.feedback || "Keep practising and make your answer more structured."),
        strengthsJson: JSON.stringify(Array.isArray(evaluation.strengths) ? evaluation.strengths : []),
        improvementsJson: JSON.stringify(Array.isArray(evaluation.improvements) ? evaluation.improvements : [])
      }
    });

    const next = await generateQuestion({
      skills: session.skills, role: session.targetRole, difficulty: question.difficulty,
      previousQuestion: question.questionText, previousAnswer: parsed.data.answer, score: totalScore
    });
    if (!next.question?.trim()) throw new Error("AI did not generate the next question.");

    const updated = await prisma.interviewSession.update({
      where: { id },
      data: { questions: { create: { questionText: next.question, difficulty: next.difficulty || question.difficulty } } },
      include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    return NextResponse.json({ evaluation: { ...evaluation, correctness, depth, relevance, totalScore }, session: updated });
  } catch (error) {
    console.error("Submit answer error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to evaluate answer. Please retry." }, { status: 500 });
  }
}
