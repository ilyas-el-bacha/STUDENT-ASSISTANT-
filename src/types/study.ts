export type AppScreen =
  | 'home'
  | 'upload'
  | 'summary'
  | 'quiz-config'
  | 'quiz'
  | 'results'
  | 'revision';

export type TargetLanguage = 'auto' | 'English' | 'French' | 'Arabic' | 'Spanish';

export type SummaryLength = 'short' | 'medium' | 'detailed';

export type QuizDifficulty = 'Easy' | 'Medium' | 'Hard';

export type QuizQuestionCount = 5 | 10 | 15 | 20;

export interface LessonDocument {
  id: string;
  sourceType: 'pdf' | 'text';
  fileName?: string;
  pageCount?: number;
  text: string;
  characterCount: number;
  wordCount: number;
  detectedLanguageHint: string;
}

export interface SummarySection {
  heading: string;
  content: string;
  bullets: string[];
}

export interface DefinitionItem {
  term: string;
  definition: string;
}

export interface DateItem {
  date: string;
  event: string;
}

export interface FormulaItem {
  name: string;
  expression: string;
  explanation: string;
}

export interface LessonKeyPoints {
  concepts: string[];
  definitions: DefinitionItem[];
  dates: DateItem[];
  formulas: FormulaItem[];
  keywords: string[];
  memorize: string[];
}

export interface LessonAnalysis {
  title: string;
  subject: string;
  detectedLanguage: string;
  outputLanguage: string;
  isRtl: boolean;
  summaryLength: SummaryLength;
  summary: {
    overview: string;
    sections: SummarySection[];
  };
  keyPoints: LessonKeyPoints;
  chunkCount?: number;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface QuizConfig {
  questionCount: QuizQuestionCount;
  difficulty: QuizDifficulty;
  focusConcepts: string[];
}

export interface QuizPayload {
  title: string;
  outputLanguage: string;
  isRtl: boolean;
  difficulty: QuizDifficulty;
  focusConcepts: string[];
  questions: QuizQuestion[];
}

export interface QuestionEvaluation {
  question: QuizQuestion;
  selectedIndex: number | null;
  status: 'correct' | 'incorrect' | 'unanswered';
}

export interface ConceptPerformance {
  concept: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number;
}

export interface QuizResults {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  evaluations: QuestionEvaluation[];
  conceptPerformance: ConceptPerformance[];
  strongConcepts: string[];
  weakConcepts: string[];
}

export interface MisunderstoodItem {
  concept: string;
  whyMistakeHappens: string;
  clearExplanation: string;
}

export interface ExampleItem {
  concept: string;
  example: string;
}

export interface PersonalizedRevision {
  title: string;
  outputLanguage: string;
  isRtl: boolean;
  encouragement: string;
  understoodConcepts: string[];
  conceptsToRevise: string[];
  misunderstoodExplanations: MisunderstoodItem[];
  factsToMemorize: string[];
  helpfulExamples: ExampleItem[];
  recommendations: string[];
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
}
