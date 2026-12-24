import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await prisma.interviewSession.findUnique({
      where: { id }, include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    if (!session) return NextResponse.json({ error: "Interview session not found." }, { status: 404 });

    const answered = session.questions.filter(q => q.totalScore !== null);
    const score = answered.length
      ? answered.reduce((sum, q) => sum + (q.totalScore || 0), 0) / answered.length
      : 0;
    const strengths = [...new Set(answered.flatMap(q => {
      try { return JSON.parse(q.strengthsJson || "[]") as string[]; } catch { return []; }
    }))];
    const improvements = [...new Set(answered.flatMap(q => {
      try { return JSON.parse(q.improvementsJson || "[]") as string[]; } catch { return []; }
    }))];

    const updated = await prisma.interviewSession.update({
      where: { id }, data: { status: "COMPLETED", overallScore: Math.round(score) },
      include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    return NextResponse.json({
      session: updated,
      report: {
        overallScore: Math.round(score),
        strengths: strengths.slice(0, 8),
        weakAreas: improvements.slice(0, 8),
        suggestions: improvements.slice(0, 8)
      }
    });
  } catch (error) {
    console.error("Finish interview error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to finish interview." }, { status: 500 });
  }
}
