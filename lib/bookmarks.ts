import type { BookmarkedQuestion } from "@/types/quiz";

const KEY = "korail_bookmarks";

export function getBookmarks(): BookmarkedQuestion[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function save(items: BookmarkedQuestion[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

function isSame(a: BookmarkedQuestion, subjectId: string, examId: string, questionNumber: number) {
  return a.subjectId === subjectId && a.examId === examId && a.question.number === questionNumber;
}

export function isBookmarked(subjectId: string, examId: string, questionNumber: number): boolean {
  return getBookmarks().some((b) => isSame(b, subjectId, examId, questionNumber));
}

export function addBookmark(item: BookmarkedQuestion): void {
  const list = getBookmarks();
  if (!list.some((b) => isSame(b, item.subjectId, item.examId, item.question.number))) {
    save([...list, item]);
  }
}

export function removeBookmark(subjectId: string, examId: string, questionNumber: number): void {
  save(getBookmarks().filter((b) => !isSame(b, subjectId, examId, questionNumber)));
}

export function toggleBookmark(item: BookmarkedQuestion): void {
  if (isBookmarked(item.subjectId, item.examId, item.question.number)) {
    removeBookmark(item.subjectId, item.examId, item.question.number);
  } else {
    addBookmark(item);
  }
}
