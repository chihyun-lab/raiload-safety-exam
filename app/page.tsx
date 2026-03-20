import Link from "next/link";
import { promises as fs } from "fs";
import path from "path";
import type { QuizData } from "@/types/quiz";

async function getQuizData(): Promise<QuizData> {
  const filePath = path.join(process.cwd(), "public", "data", "questions.json");
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

const SUBJECT_COLORS: Record<string, string> = {
  "1_교통법규": "bg-blue-50 border-blue-200 hover:bg-blue-100",
  "2_교통안전관리론": "bg-green-50 border-green-200 hover:bg-green-100",
  "3_철도공학": "bg-orange-50 border-orange-200 hover:bg-orange-100",
  "4_열차운전": "bg-purple-50 border-purple-200 hover:bg-purple-100",
};

const SUBJECT_BADGE: Record<string, string> = {
  "1_교통법규": "bg-blue-100 text-blue-700",
  "2_교통안전관리론": "bg-green-100 text-green-700",
  "3_철도공학": "bg-orange-100 text-orange-700",
  "4_열차운전": "bg-purple-100 text-purple-700",
};

export default async function HomePage() {
  const data = await getQuizData();

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-slate-800">🚆 철도교통안전관리자</h1>
          <p className="text-slate-500 mt-1 text-sm">기출문제 풀이</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-slate-600 mb-6 text-sm">과목과 회차를 선택해 문제풀이를 시작하세요.</p>

        <div className="space-y-6">
          {data.subjects.map((subject) => (
            <div key={subject.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${SUBJECT_BADGE[subject.id] ?? "bg-slate-100 text-slate-600"}`}>
                  과목
                </span>
                <h2 className="font-semibold text-slate-800">{subject.name}</h2>
              </div>

              <div className="divide-y divide-slate-100">
                {subject.exams.map((exam) => (
                  <Link
                    key={exam.id}
                    href={`/exam/${subject.id}/${exam.id}`}
                    className={`flex items-center justify-between px-5 py-4 transition-colors ${SUBJECT_COLORS[subject.id] ?? "hover:bg-slate-50"}`}
                  >
                    <div>
                      <span className="font-medium text-slate-700">{exam.name}</span>
                      <span className="ml-2 text-xs text-slate-400">{exam.questions.length}문제</span>
                    </div>
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
