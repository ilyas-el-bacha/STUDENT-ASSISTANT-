import { AlertCircle, ArrowLeft, ArrowRight, Globe, Loader2, Target } from 'lucide-react';
import type {
  LessonAnalysis,
  QuizDifficulty,
  QuizQuestionCount,
  TargetLanguage,
} from '../types/study.ts';

interface QuizConfigPageProps {
  analysis: LessonAnalysis;
  questionCount: QuizQuestionCount;
  onChangeQuestionCount: (count: QuizQuestionCount) => void;
  difficulty: QuizDifficulty;
  onChangeDifficulty: (diff: QuizDifficulty) => void;
  targetLanguage: TargetLanguage;
  onChangeTargetLanguage: (lang: TargetLanguage) => void;
  focusConcepts: string[];
  onClearFocusConcepts: () => void;
  onGenerateQuiz: () => Promise<void>;
  onBackToSummary: () => void;
  isLoading: boolean;
  error: string | null;
}

const QUESTION_COUNTS: QuizQuestionCount[] = [5, 10, 15, 20];

const DIFFICULTIES: Array<{ value: QuizDifficulty; label: string; desc: string }> = [
  { value: 'Easy', label: 'Easy', desc: 'Foundational facts and clear definitions' },
  { value: 'Medium', label: 'Medium', desc: 'Understanding, comparisons, and concepts' },
  { value: 'Hard', label: 'Hard', desc: 'Deep analysis, nuance, and application' },
];

export function QuizConfigPage({
  analysis,
  questionCount,
  onChangeQuestionCount,
  difficulty,
  onChangeDifficulty,
  targetLanguage,
  onChangeTargetLanguage,
  focusConcepts,
  onClearFocusConcepts,
  onGenerateQuiz,
  onBackToSummary,
  isLoading,
  error,
}: QuizConfigPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBackToSummary}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Summary</span>
      </button>

      <div className="mt-5">
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          {analysis.subject} · {analysis.title}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configure your quiz
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Choose how many multiple-choice questions you want to answer and your preferred difficulty level. Correct answers stay hidden until you submit.
        </p>
      </div>

      {/* Targeted Weak Concepts Banner */}
      {focusConcepts.length > 0 && (
        <div
          dir={analysis.isRtl ? 'rtl' : 'ltr'}
          className="mt-6 rounded-2xl border border-violet-200 bg-violet-50/70 p-5 dark:border-violet-900/70 dark:bg-violet-950/30"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <Target className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-sm font-semibold text-violet-900 dark:text-violet-200">
                  Focused practice on concepts to revise
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-violet-800 dark:text-violet-300">
                  {focusConcepts.join(' · ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearFocusConcepts}
              className="shrink-0 cursor-pointer text-xs font-medium text-violet-700 underline underline-offset-2 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-100"
            >
              Cover full lesson instead
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        {/* Number of Questions */}
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Number of questions
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUESTION_COUNTS.map((count) => {
              const active = questionCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangeQuestionCount(count)}
                  className={`cursor-pointer rounded-xl border px-4 py-3.5 text-center transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="font-display text-xl font-bold tabular-nums">{count}</div>
                  <div className="mt-0.5 text-xs opacity-75">questions</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty */}
        <div className="border-t border-slate-200/80 pt-6 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Difficulty level
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {DIFFICULTIES.map((opt) => {
              const active = difficulty === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeDifficulty(opt.value)}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-violet-600 bg-violet-50 text-violet-900 dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="mt-1 text-xs opacity-80">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Language */}
        <div className="border-t border-slate-200/80 pt-6 dark:border-slate-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Globe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Quiz language</span>
            </div>
            <select
              aria-label="Quiz language"
              value={targetLanguage}
              onChange={(e) => onChangeTargetLanguage(e.target.value as TargetLanguage)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="auto">Automatic ({analysis.detectedLanguage})</option>
              <option value="English">English</option>
              <option value="French">Français</option>
              <option value="Arabic">العربية (RTL)</option>
              <option value="Spanish">Español</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <p>{error}</p>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => void onGenerateQuiz()}
          disabled={isLoading}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating Quiz...</span>
            </>
          ) : (
            <>
              <span>Generate Quiz</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
