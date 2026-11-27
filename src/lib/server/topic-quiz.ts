import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { QuizTarget } from "@/lib/quiz-builder";
import type { Grade, Question, Quiz } from "@/lib/study";
import { ApiError } from "./database";

export type TopicQuiz = Quiz & { grade: Grade; chapterId: string; courseId?: string; scope?: string; selection?: QuizTarget[]; questions: (Question & { targetIndex?: number })[] };

function key() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new ApiError(503, "Topic quizzes are unavailable until the study backend is configured.");
  return createHmac("sha256", secret).update("mindraze/topic-quiz/v1").digest();
}

export function sealTopicQuiz(owner: string, quiz: TopicQuiz, submissionId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(owner));
  const payload = deflateRawSync(JSON.stringify({ expiresAt: Date.now() + 86_400_000, quiz, submissionId }));
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from([1]), payload])), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function openTopicQuiz(owner: string, ticket: unknown, quizId: string, submissionId: string): TopicQuiz {
  if (typeof ticket !== "string" || ticket.length > 380000 || !/^[\w-]+$/.test(ticket)) throw new ApiError(400, "Start a fresh topic quiz.");
  try {
    const bytes = Buffer.from(ticket, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
    cipher.setAAD(Buffer.from(owner));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const payload = Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]);
    const json = payload[0] === 1 ? inflateRawSync(payload.subarray(1), { maxOutputLength: 500000 }) : payload;
    const data = JSON.parse(json.toString()) as { expiresAt: number; quiz: TopicQuiz; submissionId?: string };
    const { quiz } = data;
    if (data.expiresAt <= Date.now() || quiz.id !== quizId || (data.submissionId ?? quizId.slice("topic-".length)) !== submissionId) throw new Error();
    return quiz;
  } catch { throw new ApiError(400, "This topic quiz expired or is unavailable. Start a fresh quiz."); }
}
