export interface Question {
  number: number;
  text: string;
  choices: string[];
  answer: number; // 1-indexed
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
