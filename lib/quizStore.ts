import { atom } from "jotai";

export interface QuizProgress {
  subjectId: string;
  examId: string;
  current: number;
  selected: number[];
  confirmed: boolean[];
}

// 현재 진행 중인 퀴즈 상태 (시험 모드)
export const quizProgressAtom = atom<QuizProgress | null>(null);

// 리뷰 모드 진행 상태
export interface ReviewProgress {
  current: number;
  selected: number[];
  confirmed: boolean[];
}

export const reviewProgressAtom = atom<ReviewProgress | null>(null);
