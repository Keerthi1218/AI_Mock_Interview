import { z } from "zod";

export const startSchema = z.object({
  studentName: z.string().trim().min(1).max(80),
  skills: z.string().trim().min(2).max(500),
  targetRole: z.string().trim().min(2).max(100),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"])
});

export const answerSchema = z.object({
  questionId: z.string().min(1),
  answer: z.string().trim().min(1).max(5000)
});
