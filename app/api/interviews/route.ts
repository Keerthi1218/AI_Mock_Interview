import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startSchema } from "@/lib/validation";
import { generateQuestion } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const parsed = startSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Please provide valid name, skills, role and difficulty." }, { status: 400 });

    const input = parsed.data;
    const generated = await generateQuestion({ skills: input.skills, role: input.targetRole, difficulty: input.difficulty });
    if (!generated.question?.trim()) throw new Error("AI did not generate a question.");

    const session = await prisma.interviewSession.create({
      data: {
        studentName: input.studentName, skills: input.skills, targetRole: input.targetRole,
        difficulty: input.difficulty,
        questions: { create: { questionText: generated.question, difficulty: generated.difficulty || input.difficulty } }
      },
      include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    console.error("Create interview error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create interview." }, { status: 500 });
  }
}
