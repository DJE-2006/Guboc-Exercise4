import { Question } from '../questions';

export type ScreenType = 'home' | 'quiz' | 'results';
export type UserAnswersType = Record<string, string | string[]>;
export type TabType = 'preview' | 'settings';

export interface QuizState {
  screen: ScreenType;
  activeTab: TabType;
  currentQuestionIndex: number;
  userAnswers: UserAnswersType;
  currentScore: number;
  highestScore: number;
  quizHistory: number[];
  quizzes: Question[];
  timerSeconds: number;
  timeRemaining: number;
  showAddModal: boolean;
  editingQuestion: Question | null;
  newQuestion: Partial<Question>;
}
