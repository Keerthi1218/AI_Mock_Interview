import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await prisma.interviewSession.findUnique({
      where: { id }, include: { questions: { orderBy: { createdAt: "asc" } } }
    });
    if (!session) return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
    return NextResponse.json({ session });
  } catch (error) {
    console.error("Get interview error:", error);
    return NextResponse.json({ error: "Unable to fetch interview." }, { status: 500 });
  }
}
