"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Trash2 } from "lucide-react";
import type { BookmarkedQuestion } from "@/types/quiz";
import { getBookmarks, removeBookmark } from "@/lib/bookmarks";

export default function BookmarksPage() {
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>([]);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const bms = getBookmarks();
    setBookmarks(bms);
    setChecked(new Set(bms.map(key)));
  }, []);

  function key(b: BookmarkedQuestion) {
    return `${b.subjectId}__${b.examId}__${b.question.number}`;
  }

  function toggleCheck(k: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }

  function handleDelete(b: BookmarkedQuestion) {
    removeBookmark(b.subjectId, b.examId, b.question.number);
    const updated = getBookmarks();
    setBookmarks(updated);
    setChecked((prev) => {
      const next = new Set(prev);
      next.delete(key(b));
      return next;
    });
  }

  function handleReview() {
    const selected = bookmarks.filter((b) => checked.has(key(b)));
    if (selected.length === 0) return;
    sessionStorage.setItem("review_questions", JSON.stringify(selected));
    router.push("/review");
  }

  // Group by subject
  const grouped = bookmarks.reduce<Record<string, BookmarkedQuestion[]>>((acc, b) => {
    const gKey = b.subjectName;
    if (!acc[gKey]) acc[gKey] = [];
    acc[gKey].push(b);
    return acc;
  }, {});

  const selectedCount = bookmarks.filter((b) => checked.has(key(b))).length;

  const CHOICE_LABELS = ["①", "②", "③", "④"];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-amber-400 fill-amber-400" />
            <h1 className="font-bold text-slate-800">북마크</h1>
          </div>
          {bookmarks.length > 0 && (
            <button
              onClick={handleReview}
              disabled={selectedCount === 0}
              className="px-4 py-2 bg-slate-800 text-white text-sm rounded-xl font-medium disabled:opacity-30 hover:bg-slate-700 transition-colors"
            >
              틀린 문제 다시 풀기 ({selectedCount})
            </button>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {bookmarks.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Bookmark className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">북마크된 문제가 없습니다.</p>
            <p className="text-xs mt-1">오답 문제는 자동으로 저장됩니다.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([subjectName, items]) => (
              <div key={subjectName}>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 px-1">
                  {subjectName}
                </div>
                <div className="space-y-3">
                  {items.map((b) => {
                    const k = key(b);
                    const isChecked = checked.has(k);
                    return (
                      <div
                        key={k}
                        className={`bg-white rounded-xl border-2 p-4 transition-all ${
                          isChecked ? "border-slate-300" : "border-slate-100 opacity-60"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCheck(k)}
                            className="mt-1 w-4 h-4 accent-slate-700 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs text-slate-400 mb-1">{b.examName} · {b.question.number}번</div>
                            <p className="text-sm text-slate-800 font-medium leading-relaxed mb-2">
                              {b.question.text}
                            </p>
                            <div className="space-y-1">
                              {b.question.choices.map((choice, i) => {
                                const choiceNum = i + 1;
                                let cls = "text-xs px-3 py-1.5 rounded-lg flex items-center gap-2 ";
                                if (choiceNum === b.question.answer) {
                                  cls += "bg-green-50 text-green-700";
                                } else if (choiceNum === b.userAnswer && b.userAnswer !== b.question.answer) {
                                  cls += "bg-red-50 text-red-600";
                                } else {
                                  cls += "text-slate-400";
                                }
                                return (
                                  <div key={i} className={cls}>
                                    <span className="shrink-0 font-bold">{CHOICE_LABELS[i]}</span>
                                    <span>{choice}</span>
                                    {choiceNum === b.question.answer && (
                                      <span className="ml-auto text-green-500">✓ 정답</span>
                                    )}
                                    {choiceNum === b.userAnswer && b.userAnswer !== b.question.answer && (
                                      <span className="ml-auto text-red-400">✗ 선택</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDelete(b)}
                            className="shrink-0 text-slate-300 hover:text-red-400 transition-colors"
                            aria-label="북마크 삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
