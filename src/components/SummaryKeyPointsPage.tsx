import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  LessonAnalysis,
  LessonDocument,
  SummaryLength,
  TargetLanguage,
} from '../types/study.ts';
import {
  exportKeyPointsPdf,
  exportSummaryPdf,
  formatKeyPointsAsPlainText,
  formatSummaryAsPlainText,
} from '../utils/exportPdf.ts';
import { VerificationNotice } from './VerificationNotice.tsx';

interface SummaryKeyPointsPageProps {
  lesson: LessonDocument;
  analysis: LessonAnalysis;
  targetLanguage: TargetLanguage;
  onChangeTargetLanguage: (lang: TargetLanguage) => void;
  summaryLength: SummaryLength;
  onRegenerate: (length: SummaryLength, lang: TargetLanguage) => Promise<void>;
  isRegenerating: boolean;
  onProceedToQuiz: () => void;
  error: string | null;
}

export function SummaryKeyPointsPage({
  lesson,
  analysis,
  targetLanguage,
  onChangeTargetLanguage,
  summaryLength,
  onRegenerate,
  isRegenerating,
  onProceedToQuiz,
  error,
}: SummaryKeyPointsPageProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'keypoints'>('summary');
  const [copied, setCopied] = useState(false);
  const [exportingType, setExportingType] = useState<'summary' | 'keypoints' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const isRtl = analysis.isRtl;
  const kp = analysis.keyPoints;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatSummaryAsPlainText(analysis));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError('Could not copy to clipboard. Please select and copy manually.');
    }
  };

  const handleCopyKeyPoints = async () => {
    try {
      await navigator.clipboard.writeText(formatKeyPointsAsPlainText(analysis));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError('Could not copy to clipboard. Please select and copy manually.');
    }
  };

  const handleExportSummary = async () => {
    setExportError(null);
    setExportingType('summary');
    try {
      await exportSummaryPdf(analysis);
    } catch {
      setExportError('PDF export failed. You can also use your browser Print dialog (Save as PDF).');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportKeyPoints = async () => {
    setExportError(null);
    setExportingType('keypoints');
    try {
      await exportKeyPointsPdf(analysis);
    } catch {
      setExportError('Key points PDF export failed. Please try again.');
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Metadata */}
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div dir={isRtl ? 'rtl' : 'ltr'} className="min-w-0 flex-1">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {analysis.subject} · Detected: {analysis.detectedLanguage} · Output: {analysis.outputLanguage}
            {lesson.fileName ? ` · ${lesson.fileName}` : ''}
            {lesson.pageCount ? ` (${lesson.pageCount} pages)` : ''}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {analysis.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onProceedToQuiz}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <span>Configure Quiz</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Controls Toolbar: Tabs, Length, Language, Export */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'summary'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Lesson Summary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('keypoints')}
            className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'keypoints'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Key Points
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Length selector for regenerating */}
          <select
            aria-label="Summary length"
            value={summaryLength}
            disabled={isRegenerating}
            onChange={(e) => {
              const nextLen = e.target.value as SummaryLength;
              void onRegenerate(nextLen, targetLanguage);
            }}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="short">Short summary</option>
            <option value="medium">Medium summary</option>
            <option value="detailed">Detailed summary</option>
          </select>

          {/* Language selector for regenerating */}
          <select
            aria-label="Output language"
            value={targetLanguage}
            disabled={isRegenerating}
            onChange={(e) => {
              const nextLang = e.target.value as TargetLanguage;
              onChangeTargetLanguage(nextLang);
              void onRegenerate(summaryLength, nextLang);
            }}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="auto">Auto ({analysis.detectedLanguage})</option>
            <option value="English">English</option>
            <option value="French">Français</option>
            <option value="Arabic">العربية</option>
            <option value="Spanish">Español</option>
          </select>

          {activeTab === 'summary' ? (
            <>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportSummary()}
                disabled={exportingType !== null}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {exportingType === 'summary' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Download PDF</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void handleCopyKeyPoints()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportKeyPoints()}
                disabled={exportingType !== null}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {exportingType === 'keypoints' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Download Key Points</span>
              </button>
            </>
          )}
        </div>
      </div>

      {(error || exportError) && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
        >
          {error || exportError}
        </div>
      )}

      {/* Main Content Card */}
      <div className="relative mt-6 print-container">
        {isRegenerating && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/75 backdrop-blur-[2px] dark:bg-slate-950/75">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              <RefreshCw className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span>Updating summary...</span>
            </div>
          </div>
        )}

        {activeTab === 'summary' ? (
          <article
            dir={isRtl ? 'rtl' : 'ltr'}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Overview */}
            <div className="rounded-xl bg-indigo-50/60 p-5 dark:bg-indigo-950/30">
              <h2 className="text-xs font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
                {isRtl ? 'نظرة عامة' : 'Overview'}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                {analysis.summary.overview}
              </p>
            </div>

            {/* Structured Sections */}
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {analysis.summary.sections.map((section, idx) => (
                <section key={`${section.heading}-${idx}`} className="py-6 first:pt-2 last:pb-0">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {section.heading}
                  </h3>
                  {section.content && (
                    <p className="mt-2.5 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {section.content}
                    </p>
                  )}
                  {section.bullets.length > 0 && (
                    <ul
                      className={`mt-3 space-y-1.5 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 ${
                        isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                      }`}
                    >
                      {section.bullets.map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </article>
        ) : (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="grid gap-5 md:grid-cols-2"
          >
            {/* Important Concepts */}
            {kp.concepts.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-indigo-700 dark:text-indigo-300">
                  {isRtl ? 'المفاهيم المهمة' : 'Important Concepts'}
                </h2>
                <ul
                  className={`mt-3 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
                    isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                  }`}
                >
                  {kp.concepts.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Essential Definitions */}
            {kp.definitions.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-violet-700 dark:text-violet-300">
                  {isRtl ? 'التعريفات الأساسية' : 'Essential Definitions'}
                </h2>
                <dl className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {kp.definitions.map((def, i) => (
                    <div key={i} className="py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                        {def.term}
                      </dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {def.definition}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Formulas and Rules */}
            {kp.formulas.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-indigo-700 dark:text-indigo-300">
                  {isRtl ? 'القوانين والصيغ' : 'Formulas & Rules'}
                </h2>
                <div className="mt-3 space-y-3">
                  {kp.formulas.map((f, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950/70"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {f.name}
                      </p>
                      <p
                        dir="ltr"
                        className="mt-1.5 font-mono text-sm font-medium text-indigo-700 dark:text-indigo-300"
                      >
                        {f.expression}
                      </p>
                      {f.explanation && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {f.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Important Dates */}
            {kp.dates.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-violet-700 dark:text-violet-300">
                  {isRtl ? 'التواريخ المهمة' : 'Important Dates'}
                </h2>
                <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {kp.dates.map((d, i) => (
                    <div key={i} className="flex gap-3 py-2.5 first:pt-0 last:pb-0 text-sm">
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-indigo-700 pt-0.5 dark:text-indigo-300">
                        {d.date}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{d.event}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Important Information to Memorize */}
            {kp.memorize.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-indigo-700 dark:text-indigo-300">
                  {isRtl ? 'معلومات مهمة للحفظ' : 'Information to Memorize'}
                </h2>
                <ul
                  className={`mt-3 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
                    isRtl ? 'list-disc pr-5' : 'list-disc pl-5'
                  }`}
                >
                  {kp.memorize.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Keywords */}
            {kp.keywords.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-violet-700 dark:text-violet-300">
                  {isRtl ? 'الكلمات المفتاحية' : 'Keywords'}
                </h2>
                <p className="mt-3 text-sm leading-loose text-slate-700 dark:text-slate-300">
                  {kp.keywords.join(' · ')}
                </p>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Bottom Notice & Quiz CTA */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <VerificationNotice isRtl={isRtl} className="sm:max-w-xl" />
        <button
          type="button"
          onClick={onProceedToQuiz}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0 dark:bg-violet-500 dark:hover:bg-violet-400"
        >
          <span>Test Your Knowledge</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
