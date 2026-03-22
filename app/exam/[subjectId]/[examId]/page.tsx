import { promises as fs } from "fs";
import path from "path";
import { notFound } from "next/navigation";
import type { QuizData } from "@/types/quiz";
import QuizClient from "./QuizClient";

async function getQuizData(): Promise<QuizData> {
  const filePath = path.join(process.cwd(), "public", "data", "questions.json");
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

export async function generateStaticParams() {
  const data = await getQuizData();
  return data.subjects.flatMap((subject) =>
    subject.exams.map((exam) => ({
      subjectId: subject.id,
      examId: exam.id,
    }))
  );
}

export default async function ExamPage({
  params,
}: {
  params: Promise<{ subjectId: string; examId: string }>;
}) {
  const raw = await params;
  const subjectId = decodeURIComponent(raw.subjectId);
  const examId = decodeURIComponent(raw.examId);
  const data = await getQuizData();

  const subject = data.subjects.find((s) => s.id === subjectId);
  if (!subject) notFound();

  const exam = subject.exams.find((e) => e.id === examId);
  if (!exam) notFound();

  return (
    <QuizClient
      subjectId={subjectId}
      subjectName={subject.name}
      examId={examId}
      examName={exam.name}
      questions={exam.questions}
    />
  );
}
