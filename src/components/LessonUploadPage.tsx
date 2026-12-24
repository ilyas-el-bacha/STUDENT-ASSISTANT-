import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Globe,
  Loader2,
  Trash2,
} from 'lucide-react';
import type {
  LessonDocument,
  SummaryLength,
  TargetLanguage,
} from '../types/study.ts';
import {
  countWords,
  detectLanguageHint,
  extractTextFromPdfFile,
  PdfValidationError,
} from '../utils/pdfExtractor.ts';
import { SAMPLE_LESSONS } from '../utils/sampleLessons.ts';
import { VerificationNotice } from './VerificationNotice.tsx';

interface LessonUploadPageProps {
  targetLanguage: TargetLanguage;
  onChangeTargetLanguage: (lang: TargetLanguage) => void;
  summaryLength: SummaryLength;
  onChangeSummaryLength: (len: SummaryLength) => void;
  onAnalyze: (doc: LessonDocument) => Promise<void>;
  isLoading: boolean;
  apiError: string | null;
  onClearApiError: () => void;
}

const LANGUAGE_OPTIONS: Array<{ value: TargetLanguage; label: string; sub: string }> = [
  { value: 'auto', label: 'Automatic', sub: 'Same as lesson' },
  { value: 'English', label: 'English', sub: 'LTR' },
  { value: 'French', label: 'Français', sub: 'LTR' },
  { value: 'Arabic', label: 'العربية', sub: 'RTL' },
  { value: 'Spanish', label: 'Español', sub: 'LTR' },
];

const LENGTH_OPTIONS: Array<{ value: SummaryLength; label: string; desc: string }> = [
  { value: 'short', label: 'Short', desc: 'Quick overview' },
  { value: 'medium', label: 'Medium', desc: 'Balanced study notes' },
  { value: 'detailed', label: 'Detailed', desc: 'Deep coverage' },
];

export function LessonUploadPage({
  targetLanguage,
  onChangeTargetLanguage,
  summaryLength,
  onChangeSummaryLength,
  onAnalyze,
  isLoading,
  apiError,
  onClearApiError,
}: LessonUploadPageProps) {
  const [inputMode, setInputMode] = useState<'pdf' | 'text'>('pdf');
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<LessonDocument | null>(null);
  const [manualText, setManualText] = useState('');
  const [manualTitleHint, setManualTitleHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const detectedManualLang = manualText.trim().length >= 20 ? detectLanguageHint(manualText) : null;
  const manualWordCount = countWords(manualText);
  const isManualRtl = detectedManualLang === 'Arabic';

  const activeDoc: LessonDocument | null =
    inputMode === 'pdf'
      ? pdfDoc
      : manualText.trim().length >= 40
        ? {
            id: `text-${Date.now()}`,
            sourceType: 'text',
            fileName: manualTitleHint ?? undefined,
            text: manualText.trim(),
            characterCount: manualText.trim().length,
            wordCount: manualWordCount,
            detectedLanguageHint: detectedManualLang ?? 'Auto-detect',
          }
        : null;

  const processPdfFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onClearApiError();
    setFileError(null);

    if (files.length > 1) {
      setFileError('Please upload only one PDF document at a time.');
      return;
    }

    const file = files[0];
    setIsExtracting(true);
    setPdfDoc(null);

    try {
      const result = await extractTextFromPdfFile(file);
      setPdfDoc({
        id: `pdf-${Date.now()}`,
        sourceType: 'pdf',
        fileName: result.fileName,
        pageCount: result.pageCount,
        text: result.text,
        characterCount: result.characterCount,
        wordCount: result.wordCount,
        detectedLanguageHint: result.detectedLanguageHint,
      });
    } catch (err) {
      if (err instanceof PdfValidationError) {
        setFileError(err.message);
      } else {
        setFileError('Could not process this PDF file. Please try another document or paste the text manually.');
      }
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_LESSONS.find((s) => s.id === sampleId);
    if (!sample) return;
    onClearApiError();
    setFileError(null);
    setInputMode('text');
    setManualText(sample.text);
    setManualTitleHint(sample.title);
  };

  const handleSubmit = async () => {
    if (!activeDoc) {
      if (inputMode === 'pdf') {
        setFileError('Please upload a valid text-based PDF document before continuing.');
      } else {
        setFileError('Please enter at least 40 characters of lesson content before continuing.');
      }
      return;
    }
    setFileError(null);
    onClearApiError();
    await onAnalyze(activeDoc);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Import your lesson
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Upload a text-based PDF or paste your study notes below. Your lesson stays in memory for this session only and is never stored permanently.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mt-8 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setInputMode('pdf');
            setFileError(null);
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            inputMode === 'pdf'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <FileUp className="h-4 w-4" />
          <span>Upload PDF</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setInputMode('text');
            setFileError(null);
          }}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            inputMode === 'text'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Paste Text</span>
        </button>
      </div>

      {/* Upload / Text Input Surface */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        {inputMode === 'pdf' ? (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => void processPdfFile(e.target.files)}
              className="hidden"
              aria-label="Upload PDF document"
            />

            {!pdfDoc ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void processPdfFile(e.dataTransfer.files);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/30'
                    : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-indigo-600'
                }`}
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                      Validating and extracting text from PDF...
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Checking file limits and reading each page locally in your browser.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400">
                      <FileUp className="h-6 w-6" />
                    </div>
                    <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                      Drop your PDF here, or click to browse
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      Text-based PDF only · Max 10 MB · Max 20 pages · 1 file at a time
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/70 dark:bg-emerald-950/30">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {pdfDoc.fileName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {pdfDoc.pageCount} {pdfDoc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                        {pdfDoc.wordCount.toLocaleString()} words · Detected: {pdfDoc.detectedLanguageHint}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPdfDoc(null);
                      setFileError(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Extracted text preview
                  </p>
                  <div
                    dir={pdfDoc.detectedLanguageHint === 'Arabic' ? 'rtl' : 'ltr'}
                    className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
                  >
                    {pdfDoc.text.slice(0, 900)}
                    {pdfDoc.text.length > 900 ? '…' : ''}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between gap-4">
              <label
                htmlFor="manual-lesson-textarea"
                className="text-sm font-medium text-slate-900 dark:text-white"
              >
                Lesson text
              </label>
              <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {manualWordCount.toLocaleString()} words
                {detectedManualLang ? ` · Detected: ${detectedManualLang}` : ''}
              </span>
            </div>
            <textarea
              id="manual-lesson-textarea"
              value={manualText}
              onChange={(e) => {
                setManualText(e.target.value);
                setManualTitleHint(null);
                setFileError(null);
                onClearApiError();
              }}
              dir={isManualRtl ? 'rtl' : 'ltr'}
              rows={9}
              placeholder="Paste your lecture notes, textbook chapter, or study outline here (English, French, Arabic, Spanish, or any language)..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
            />
            {manualText && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setManualText('');
                    setManualTitleHint(null);
                  }}
                  className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  Clear text
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quick Sample Lessons */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">Try a sample lesson:</span>
          {SAMPLE_LESSONS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleLoadSample(sample.id)}
              className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Generation Options */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Globe className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Output language</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generate summaries, quizzes, and revision notes in any supported language.
          </p>
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = targetLanguage === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeTargetLanguage(opt.value)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] opacity-75">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Summary length
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose how concise or thorough your lesson summary should be.
          </p>
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {LENGTH_OPTIONS.map((opt) => {
              const selected = summaryLength === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeSummaryLength(opt.value)}
                  className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-[11px] opacity-75">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Validation / API Error Banner */}
      {(fileError || apiError) && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <p>{fileError || apiError}</p>
        </div>
      )}

      {/* Primary Action */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <VerificationNotice className="sm:max-w-lg" />
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isLoading || isExtracting}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating Summary...</span>
            </>
          ) : (
            <>
              <span>Generate Summary & Key Points</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
