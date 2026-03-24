"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Question } from "@/types/quiz";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Bookmark } from "lucide-react";
import {
  addBookmark,
  removeBookmark,
  isBookmarked,
} from "@/lib/bookmarks";
import { useAtom } from "jotai";
import { quizProgressAtom } from "@/lib/quizStore";

interface Props {
  subjectId: string;
  subjectName: string;
  examId: string;
  examName: string;
  questions: Question[];
}

const CHOICE_LABELS = ["①", "②", "③", "④"];

export default function QuizClient({
  subjectId,
  subjectName,
  examId,
  examName,
  questions,
}: Props) {
  const [progress, setProgress] = useAtom(quizProgressAtom);

  // 전역 상태에서 복원하거나 초기화
  const isSameExam =
    progress?.subjectId === subjectId && progress?.examId === examId;

  const [current, setCurrent] = useState(
    isSameExam ? progress.current : 0
  );
  const [selected, setSelected] = useState<number[]>(
    isSameExam ? progress.selected : Array(questions.length).fill(0)
  );
  const [confirmed, setConfirmed] = useState<boolean[]>(
    isSameExam ? progress.confirmed : Array(questions.length).fill(false)
  );
  const [showResult, setShowResult] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [bookmarked, setBookmarked] = useState<boolean[]>(
    Array(questions.length).fill(false)
  );

  // 북마크 상태 localStorage에서 동기화
  useEffect(() => {
    setBookmarked(
      questions.map((q) => isBookmarked(subjectId, examId, q.number))
    );
  }, [subjectId, examId, questions]);

  // 진행 상태를 전역으로 동기화
  useEffect(() => {
    setProgress({ subjectId, examId, current, selected, confirmed });
  }, [subjectId, examId, current, selected, confirmed, setProgress]);

  const q = questions[current];
  const sel = selected[current];
  const isConfirmed = confirmed[current];
  const isCorrect = sel === q.answer;

  function select(idx: number) {
    if (isConfirmed) return;
    setSelected((prev) => {
      const next = [...prev];
      next[current] = idx;
      return next;
    });
  }

  function confirm() {
    if (sel === 0) return;
    setConfirmed((prev) => {
      const next = [...prev];
      next[current] = true;
      return next;
    });

    const correct = sel === q.answer;
    if (!correct) {
      // 오답이면 북마크 추가
      addBookmark({
        subjectId,
        subjectName,
        examId,
        examName,
        question: q,
        userAnswer: sel,
      });
      setBookmarked((prev) => {
        const next = [...prev];
        next[current] = true;
        return next;
      });
    } else {
      // 맞으면 북마크 해제
      removeBookmark(subjectId, examId, q.number);
      setBookmarked((prev) => {
        const next = [...prev];
        next[current] = false;
        return next;
      });
    }
  }

  function goTo(idx: number) {
    setShowResult(false);
    setCurrent(idx);
  }

  function prev() {
    if (current > 0) goTo(current - 1);
  }

  function handleViewResult() {
    const unanswered = questions.filter((_, i) => !confirmed[i]).length;
    if (unanswered > 0) {
      setShowDialog(true);
    } else {
      setShowResult(true);
    }
  }

  function next() {
    if (current < questions.length - 1) {
      goTo(current + 1);
    } else {
      handleViewResult();
    }
  }

  function toggleBookmarkCurrent() {
    const bm = {
      subjectId,
      subjectName,
      examId,
      examName,
      question: q,
      userAnswer: sel,
    };
    if (bookmarked[current]) {
      removeBookmark(subjectId, examId, q.number);
    } else {
      addBookmark(bm);
    }
    setBookmarked((prev) => {
      const next = [...prev];
      next[current] = !next[current];
      return next;
    });
  }

  const answeredCount = selected.filter((s) => s !== 0).length;
  const correctCount = questions.filter(
    (_, i) => confirmed[i] && selected[i] === questions[i].answer
  ).length;
  const confirmedCount = confirmed.filter(Boolean).length;
  const unansweredCount = questions.filter((_, i) => !confirmed[i]).length;

  if (showResult) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header subjectName={subjectName} examName={examName} />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-sm w-full text-center">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">풀이 완료!</h2>
            <p className="text-slate-500 text-sm mb-6">{examName} 기출문제</p>
            <div className="bg-slate-50 rounded-xl p-5 mb-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">확인한 문제</span>
                <span className="font-semibold text-slate-700">
                  {confirmedCount} / {questions.length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">정답</span>
                <span className="font-semibold text-green-600">{correctCount}문제</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">오답</span>
                <span className="font-semibold text-red-500">
                  {confirmedCount - correctCount}문제
                </span>
              </div>
              {confirmedCount > 0 && (
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-2xl font-bold text-slate-800">
                    {Math.round((correctCount / confirmedCount) * 100)}점
                  </div>
                  <div className="text-xs text-slate-400">확인한 문제 기준</div>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  setCurrent(0);
                  setSelected(Array(questions.length).fill(0));
                  setConfirmed(Array(questions.length).fill(false));
                  setShowResult(false);
                }}
                className="w-full py-3 bg-slate-800 text-white rounded-xl font-medium hover:bg-slate-700 transition-colors"
              >
                처음부터 다시 풀기
              </button>
              <Link
                href="/"
                className="w-full py-3 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition-colors text-center"
              >
                과목 선택으로
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>풀지 않은 문제가 있습니다</AlertDialogTitle>
            <AlertDialogDescription>
              아직 확인하지 않은 문제가 {unansweredCount}개 있습니다. 그래도
              결과를 확인하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-slate-800 text-white hover:bg-slate-700"
              onClick={() => {
                setShowDialog(false);
                setShowResult(true);
              }}
            >
              결과 보기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header subjectName={subjectName} examName={examName} />

        {/* Progress bar */}
        <div className="bg-white border-b border-slate-100">
          <div className="max-w-2xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>{answeredCount}/{questions.length} 선택됨</span>
              <span>문제 {current + 1}/{questions.length}</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-700 rounded-full transition-all"
                style={{ width: `${((current + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Question number dots */}
        <div className="bg-white border-b border-slate-100">
          <div className="max-w-2xl mx-auto px-4 py-3 flex flex-wrap gap-1.5">
            {questions.map((_, i) => {
              let cls =
                "w-7 h-7 rounded-full text-xs font-medium flex items-center justify-center transition-all cursor-pointer ";
              if (i === current) cls += "bg-slate-800 text-white";
              else if (confirmed[i]) {
                cls +=
                  selected[i] === questions[i].answer
                    ? "bg-green-100 text-green-700 border border-green-300"
                    : "bg-red-100 text-red-600 border border-red-300";
              } else if (selected[i] !== 0) {
                cls += "bg-slate-200 text-slate-700";
              } else {
                cls += "bg-slate-100 text-slate-400";
              }
              return (
                <button key={i} className={cls} onClick={() => goTo(i)}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question */}
        <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-4">
            <div className="flex items-start gap-3">
              <span className="shrink-0 w-8 h-8 bg-slate-800 text-white rounded-full flex items-center justify-center text-sm font-bold">
                {current + 1}
              </span>
              <p className="flex-1 text-slate-800 font-medium leading-relaxed pt-1">
                {q.text}
              </p>
              <button
                onClick={toggleBookmarkCurrent}
                className="shrink-0 ml-1 mt-0.5 text-slate-300 hover:text-amber-400 transition-colors"
                aria-label={bookmarked[current] ? "북마크 해제" : "북마크 추가"}
              >
                <Bookmark
                  className={`w-5 h-5 ${bookmarked[current] ? "fill-amber-400 stroke-amber-400" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* Choices */}
          <div className="space-y-3 mb-6">
            {q.choices.map((choice, i) => {
              const choiceNum = i + 1;
              let cls =
                "w-full text-left px-5 py-4 rounded-xl border-2 transition-all flex items-start gap-3 ";

              if (!isConfirmed) {
                cls +=
                  sel === choiceNum
                    ? "border-slate-700 bg-slate-50 text-slate-800"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50";
              } else {
                if (choiceNum === q.answer) {
                  cls += "border-green-400 bg-green-50 text-green-800";
                } else if (choiceNum === sel && sel !== q.answer) {
                  cls += "border-red-400 bg-red-50 text-red-700";
                } else {
                  cls += "border-slate-100 bg-white text-slate-400";
                }
              }

              return (
                <button key={i} className={cls} onClick={() => select(choiceNum)}>
                  <span className="shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
                    {CHOICE_LABELS[i]}
                  </span>
                  <span className="leading-relaxed text-sm">{choice}</span>
                  {isConfirmed && choiceNum === q.answer && (
                    <span className="ml-auto shrink-0 text-green-500">✓</span>
                  )}
                  {isConfirmed && choiceNum === sel && sel !== q.answer && (
                    <span className="ml-auto shrink-0 text-red-400">✗</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Answer feedback */}
          {isConfirmed && (
            <div
              className={`rounded-xl px-5 py-3 mb-4 text-sm font-medium ${
                isCorrect
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}
            >
              {isCorrect ? (
                <>
                  ✅ 정답입니다!
                  {q.description && (
                    <div className="mt-2 font-normal text-green-600">{q.description}</div>
                  )}
                </>
              ) : (
                <>
                  {`❌ 오답입니다. 정답: ${CHOICE_LABELS[q.answer - 1]}`}
                  {q.description && (
                    <div className="mt-2 font-normal text-red-600">{q.description}</div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={prev}
              disabled={current === 0}
              className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-600 font-medium disabled:opacity-30 hover:bg-slate-50 transition-colors"
            >
              ← 이전
            </button>

            {!isConfirmed ? (
              <button
                onClick={confirm}
                disabled={sel === 0}
                className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-medium disabled:opacity-30 hover:bg-slate-700 transition-colors"
              >
                정답 확인
              </button>
            ) : (
              <button
                onClick={next}
                className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-medium hover:bg-slate-700 transition-colors"
              >
                {current < questions.length - 1 ? "다음 →" : "결과 보기"}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Header({ subjectName, examName }: { subjectName: string; examName: string }) {
  return (
    <div className="bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
        <Link href="/" className="text-slate-400 hover:text-slate-600 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <div className="text-xs text-slate-400">{subjectName}</div>
          <div className="font-semibold text-slate-800 text-sm">{examName}</div>
        </div>
      </div>
    </div>
  );
}
