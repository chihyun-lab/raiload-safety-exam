export interface Question {
  number: number;
  text: string;
  choices: string[];
  answer: number; // 1-indexed
  description?: string;
}

export interface Exam {
  id: string;
  name: string;
  questions: Question[];
}

export interface Subject {
  id: string;
  name: string;
  exams: Exam[];
}

export interface QuizData {
  subjects: Subject[];
}

export interface BookmarkedQuestion {
  subjectId: string;
  subjectName: string;
  examId: string;
  examName: string;
  question: Question;
  userAnswer: number; // 1-indexed, the wrong answer user picked
}
