import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MinusCircle,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { QuizPayload, QuizResults } from '../types/study.ts';

interface ResultsPageProps {
  quiz: QuizPayload;
  results: QuizResults;
  onGenerateRevision: () => Promise<void>;
  onRetryWeakConcepts: () => void;
  onRetakeFullQuiz: () => void;
  isGeneratingRevision: boolean;
  revisionError: string | null;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ResultsPage({
  quiz,
  results,
  onGenerateRevision,
  onRetryWeakConcepts,
  onRetakeFullQuiz,
  isGeneratingRevision,
  revisionError,
}: ResultsPageProps) {
  const defaultFilter =
    results.incorrectCount > 0 || results.unansweredCount > 0 ? 'missed' : 'all';
  const [filter, setFilter] = useState<'missed' | 'all' | 'correct'>(defaultFilter);

  const isRtl = quiz.isRtl;

  const pieData = [
    { name: 'Correct', value: results.correctCount, color: '#059669' },
    { name: 'Incorrect', value: results.incorrectCount, color: '#DC2626' },
    { name: 'Unanswered', value: results.unansweredCount, color: '#94A3B8' },
  ].filter((d) => d.value > 0);

  const conceptChartData = results.conceptPerformance.slice(0, 8).map((c) => ({
    concept: c.concept.length > 22 ? `${c.concept.slice(0, 20)}…` : c.concept,
    fullConcept: c.concept,
    accuracy: c.accuracy,
  }));

  const filteredEvaluations = results.evaluations.filter((ev) => {
    if (filter === 'missed') return ev.status !== 'correct';
    if (filter === 'correct') return ev.status === 'correct';
    return true;
  });

  const performanceTone =
    results.percentage >= 80
      ? 'Strong mastery'
      : results.percentage >= 50
        ? 'Solid progress'
        : 'Needs targeted review';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Quiz evaluation · {performanceTone} · {quiz.difficulty} difficulty
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Results & correction
          </h1>
          <p dir={isRtl ? 'rtl' : 'ltr'} className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {quiz.title}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {results.weakConcepts.length > 0 && (
            <button
              type="button"
              onClick={onRetryWeakConcepts}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Target className="h-4 w-4" />
              <span>Retry Weak Concepts</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onGenerateRevision()}
            disabled={isGeneratingRevision}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {isGeneratingRevision ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Building Revision Sheet...</span>
              </>
            ) : (
              <>
                <span>Personalized Revision Sheet</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {revisionError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <p>{revisionError}</p>
        </div>
      )}

      {/* Deterministic KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Final Score</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {results.correctCount} / {results.totalQuestions}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Success Rate</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {results.percentage}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Correct</p>
          <p className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <span>{results.correctCount}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Incorrect</p>
          <p className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
            <XCircle className="h-5 w-5" />
            <span>{results.incorrectCount}</span>
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Unanswered</p>
          <p className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-slate-600 dark:text-slate-300">
            <MinusCircle className="h-5 w-5" />
            <span>{results.unansweredCount}</span>
          </p>
        </div>
      </div>

      {/* Visual Performance Charts */}
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Answer distribution
          </h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} question(s)`, 'Count']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
              Correct ({results.correctCount})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-600" />
              Incorrect ({results.incorrectCount})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
              Unanswered ({results.unansweredCount})
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Accuracy by lesson concept
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={conceptChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
              >
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="concept"
                  width={108}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Accuracy']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {conceptChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.accuracy >= 70
                          ? '#4F46E5'
                          : entry.accuracy > 0
                            ? '#7C3AED'
                            : '#DC2626'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Question-by-Question Review */}
      <section className="mt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Detailed correction
          </h2>
          <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setFilter('missed')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === 'missed'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Incorrect & Unanswered ({results.incorrectCount + results.unansweredCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All ({results.totalQuestions})
            </button>
            <button
              type="button"
              onClick={() => setFilter('correct')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === 'correct'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Correct ({results.correctCount})
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {filteredEvaluations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {filter === 'missed'
                ? 'Great work—you answered every question correctly!'
                : 'No questions match this filter.'}
            </div>
          ) : (
            filteredEvaluations.map((ev) => {
              const q = ev.question;
              const isCorrect = ev.status === 'correct';
              const isUnanswered = ev.status === 'unanswered';

              return (
                <article
                  key={q.id}
                  dir={isRtl ? 'rtl' : 'ltr'}
                  className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-violet-700 dark:text-violet-300">
                      Q{q.id} · {q.concept}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isUnanswered
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Correct</span>
                        </>
                      ) : isUnanswered ? (
                        <>
                          <MinusCircle className="h-3.5 w-3.5" />
                          <span>Unanswered</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-white">
                    {q.question}
                  </h3>

                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {!isCorrect && (
                      <div className="rounded-xl border border-red-200/80 bg-red-50/70 p-3.5 text-sm dark:border-red-900/60 dark:bg-red-950/30">
                        <p className="text-xs font-medium text-red-700 dark:text-red-300">
                          {isRtl ? 'إجابتك' : 'Your answer'}
                        </p>
                        <p className="mt-1 text-slate-900 dark:text-slate-100">
                          {ev.selectedIndex !== null
                            ? `${OPTION_LETTERS[ev.selectedIndex]}. ${q.options[ev.selectedIndex]}`
                            : isRtl
                              ? 'لم تتم الإجابة'
                              : 'Not answered'}
                        </p>
                      </div>
                    )}
                    <div
                      className={`rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-sm dark:border-emerald-900/60 dark:bg-emerald-950/30 ${
                        isCorrect ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        {isRtl ? 'الإجابة الصحيحة' : 'Correct answer'}
                      </p>
                      <p className="mt-1 text-slate-900 dark:text-slate-100">
                        {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {isRtl ? 'الشرح: ' : 'Explanation: '}
                    </span>
                    {q.explanation}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Footer Actions */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
        <button
          type="button"
          onClick={onRetakeFullQuiz}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Configure New Quiz</span>
        </button>

        <button
          type="button"
          onClick={() => void onGenerateRevision()}
          disabled={isGeneratingRevision}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-60 dark:bg-violet-500 dark:hover:bg-violet-400"
        >
          {isGeneratingRevision ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Building Revision Sheet...</span>
            </>
          ) : (
            <>
              <span>Generate Personalized Revision</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
