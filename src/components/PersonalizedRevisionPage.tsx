import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Target,
} from 'lucide-react';
import type { PersonalizedRevision, QuizResults } from '../types/study.ts';
import {
  exportRevisionPdf,
  formatRevisionAsPlainText,
} from '../utils/exportPdf.ts';
import { VerificationNotice } from './VerificationNotice.tsx';

interface PersonalizedRevisionPageProps {
  revision: PersonalizedRevision;
  results: QuizResults;
  onPracticeWeakConcepts: () => void;
  onBackToResults: () => void;
}

export function PersonalizedRevisionPage({
  revision,
  results,
  onPracticeWeakConcepts,
  onBackToResults,
}: PersonalizedRevisionPageProps) {
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const isRtl = revision.isRtl;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatRevisionAsPlainText(revision));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError('Could not copy to clipboard. Please copy the text manually.');
    }
  };

  const handleDownloadPdf = async () => {
    setExportError(null);
    setIsExporting(true);
    try {
      await exportRevisionPdf(revision, {
        score: results.correctCount,
        total: results.totalQuestions,
        percentage: results.percentage,
      });
    } catch {
      setExportError('Failed to export PDF. Please try again or use browser Print > Save as PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBackToResults}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Results</span>
      </button>

      {/* Header */}
      <div className="mt-5 flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div dir={isRtl ? 'rtl' : 'ltr'}>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Personalized revision sheet · Score: {results.correctCount}/{results.totalQuestions} ({results.percentage}%) · {revision.outputLanguage}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {revision.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={isExporting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Download Revision PDF</span>
          </button>
          {results.weakConcepts.length > 0 && (
            <button
              type="button"
              onClick={onPracticeWeakConcepts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Target className="h-3.5 w-3.5" />
              <span>Retry Weak Concepts</span>
            </button>
          )}
        </div>
      </div>

      {exportError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
        >
          {exportError}
        </div>
      )}

      <div dir={isRtl ? 'rtl' : 'ltr'} className="mt-6 space-y-6 print-container">
        {/* Personalized Summary Callout */}
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 text-[15px] leading-relaxed text-indigo-950 dark:border-indigo-900/70 dark:bg-indigo-950/35 dark:text-indigo-100">
          {revision.encouragement}
        </div>

        {/* Understood vs Needs Revision */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isRtl ? 'المفاهيم التي تتقنها جيداً' : 'Concepts you understand well'}
              </span>
            </h2>
            {revision.understoodConcepts.length > 0 ? (
              <ul
                className={`mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300 ${
                  isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                }`}
              >
                {revision.understoodConcepts.map((concept, i) => (
                  <li key={i}>{concept}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isRtl
                  ? 'ابدأ بمراجعة المفاهيم الأساسية أدناه ثم أعد المحاولة.'
                  : 'Review the core concepts below and retry the quiz to lock in your understanding.'}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-violet-700 dark:text-violet-400">
              <Target className="h-4 w-4" />
              <span>
                {isRtl ? 'مفاهيم تحتاج إلى مراجعة إضافية' : 'Concepts requiring further revision'}
              </span>
            </h2>
            {revision.conceptsToRevise.length > 0 ? (
              <ul
                className={`mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300 ${
                  isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                }`}
              >
                {revision.conceptsToRevise.map((concept, i) => (
                  <li key={i}>{concept}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isRtl
                  ? 'أداء ممتاز! لم تظهر مفاهيم ضعيفة في هذا الاختبار.'
                  : 'Strong result—no weak concepts were flagged in this attempt.'}
              </p>
            )}
          </section>
        </div>

        {/* Explanations of Misunderstood Concepts */}
        {revision.misunderstoodExplanations.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {isRtl ? 'توضيح المفاهيم التي أخطأت فيها' : 'Clear explanations of misunderstood concepts'}
            </h2>
            <div className="mt-5 divide-y divide-slate-200/80 dark:divide-slate-800">
              {revision.misunderstoodExplanations.map((item, i) => (
                <div key={i} className="py-5 first:pt-0 last:pb-0">
                  <h3 className="text-base font-semibold text-indigo-700 dark:text-indigo-300">
                    {item.concept}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {isRtl ? 'سبب الخطأ المحتمل: ' : 'Why this mistake happens: '}
                    </span>
                    {item.whyMistakeHappens}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {item.clearExplanation}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Facts to Memorize & Helpful Examples */}
        <div className="grid gap-5 md:grid-cols-2">
          {revision.factsToMemorize.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {isRtl ? 'معلومات مهمة للحفظ' : 'Important information to memorize'}
              </h2>
              <ul
                className={`mt-3 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
                  isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                }`}
              >
                {revision.factsToMemorize.map((fact, i) => (
                  <li key={i}>{fact}</li>
                ))}
              </ul>
            </section>
          )}

          {revision.helpfulExamples.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {isRtl ? 'أمثلة عملية تساعد على الفهم' : 'Relevant examples'}
              </h2>
              <div className="mt-3 space-y-3">
                {revision.helpfulExamples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-950/60"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">{ex.concept}</p>
                    <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                      {ex.example}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Personalized Recommendations */}
        {revision.recommendations.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {isRtl ? 'خطة المراجعة المخصصة لك' : 'Personalized revision recommendations'}
            </h2>
            <ol
              className={`mt-3 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
                isRtl ? 'list-decimal pr-5' : 'list-decimal pl-5'
              }`}
            >
              {revision.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ol>
          </section>
        )}
      </div>

      {/* Bottom Notice & Focused Retry CTA */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <VerificationNotice isRtl={isRtl} className="sm:max-w-xl" />
        {results.weakConcepts.length > 0 && (
          <button
            type="button"
            onClick={onPracticeWeakConcepts}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0 dark:bg-violet-500 dark:hover:bg-violet-400"
          >
            <Target className="h-4 w-4" />
            <span>Practice Weak Concepts</span>
          </button>
        )}
      </div>
    </div>
  );
}
