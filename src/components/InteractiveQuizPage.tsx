import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { QuizPayload } from '../types/study.ts';

interface InteractiveQuizPageProps {
  quiz: QuizPayload;
  answers: Record<number, number | null>;
  onSelectAnswer: (questionId: number, optionIndex: number) => void;
  onSubmitQuiz: () => void;
  onExitQuiz: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function InteractiveQuizPage({
  quiz,
  answers,
  onSelectAnswer,
  onSubmitQuiz,
  onExitQuiz,
}: InteractiveQuizPageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmingIncomplete, setConfirmingIncomplete] = useState(false);

  const isRtl = quiz.isRtl;
  const total = quiz.questions.length;
  const currentQuestion = quiz.questions[currentIndex];
  const answeredCount = quiz.questions.filter(
    (q) => typeof answers[q.id] === 'number',
  ).length;
  const unansweredCount = total - answeredCount;
  const progressPercent = Math.round(((currentIndex + 1) / total) * 100);
  const selectedOption = answers[currentQuestion.id] ?? null;

  const handleSubmitAttempt = () => {
    if (unansweredCount > 0 && !confirmingIncomplete) {
      setConfirmingIncomplete(true);
      return;
    }
    setConfirmingIncomplete(false);
    onSubmitQuiz();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Quiz Metadata & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {quiz.difficulty} difficulty · {quiz.outputLanguage}
            {quiz.focusConcepts.length > 0 ? ' · Focused revision quiz' : ''}
          </p>
          <h1
            dir={isRtl ? 'rtl' : 'ltr'}
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {quiz.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={onExitQuiz}
          className="cursor-pointer text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          Change settings
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mt-6">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
          <span>
            Question {currentIndex + 1} of {total}
          </span>
          <span>
            {answeredCount} / {total} answered
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-[width] duration-200 dark:bg-indigo-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
          {currentQuestion.concept}
        </p>
        <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900 sm:text-xl dark:text-white">
          {currentQuestion.question}
        </h2>

        <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer choices">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectAnswer(currentQuestion.id, idx);
                  setConfirmingIncomplete(false);
                }}
                className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/80 text-slate-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="pt-0.5 text-sm leading-relaxed">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unanswered Warning Drawer (in-UI confirmation, no window.confirm) */}
      {confirmingIncomplete && (
        <div
          role="alert"
          className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/70 dark:bg-amber-950/40"
        >
          <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              You still have {unansweredCount} unanswered{' '}
              {unansweredCount === 1 ? 'question' : 'questions'}. Submit anyway?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingIncomplete(false)}
              className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100/60 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
            >
              Review Quiz
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingIncomplete(false);
                onSubmitQuiz();
              }}
              className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Submit Now
            </button>
          </div>
        </div>
      )}

      {/* Navigation Controls */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        {currentIndex < total - 1 ? (
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => Math.min(total - 1, prev + 1))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmitAttempt}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Submit Quiz</span>
          </button>
        )}
      </div>

      {/* Question Jump Navigator */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Jump to question
          </span>
          <button
            type="button"
            onClick={handleSubmitAttempt}
            className="cursor-pointer text-xs font-semibold text-violet-600 hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300"
          >
            Finish & Submit Quiz
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {quiz.questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = typeof answers[q.id] === 'number';
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ' (unanswered)'}`}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                  isCurrent
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : isAnswered
                      ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
