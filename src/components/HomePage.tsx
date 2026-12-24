import { ArrowRight, BookOpen, CheckSquare, FileText, Target } from 'lucide-react';

interface HomePageProps {
  onStartLearning: () => void;
  hasActiveLesson: boolean;
  onResumeSummary: () => void;
}

const FEATURES = [
  {
    icon: FileText,
    title: 'Structured Summaries',
    description:
      'Turn lengthy PDFs or pasted notes into clear Short, Medium, or Detailed summaries organized with headings and bullet points.',
  },
  {
    icon: BookOpen,
    title: 'Key Points Extraction',
    description:
      'Automatically pull out essential definitions, concepts, dates, formulas, and core keywords directly grounded in your lesson.',
  },
  {
    icon: CheckSquare,
    title: 'Intelligent Quizzes',
    description:
      'Practice with 5 to 20 multiple-choice questions calibrated to Easy, Medium, or Hard difficulty with deterministic scoring.',
  },
  {
    icon: Target,
    title: 'Personalized Revision',
    description:
      'Receive targeted explanations based on the exact questions you missed, then retry a focused quiz on your weak concepts.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Import your lesson',
    detail: 'Upload a text-based PDF (up to 10 MB, 20 pages) or paste your study text in any language.',
  },
  {
    step: '02',
    title: 'Review summary & key points',
    detail: 'Read structured notes in English, French, Arabic (with RTL), or Spanish and export to PDF.',
  },
  {
    step: '03',
    title: 'Test & get scored',
    detail: 'Answer interactive multiple-choice questions and inspect visual performance charts.',
  },
  {
    step: '04',
    title: 'Master weak concepts',
    detail: 'Study a personalized revision sheet built from your actual answers and retry tough topics.',
  },
];

export function HomePage({
  onStartLearning,
  hasActiveLesson,
  onResumeSummary,
}: HomePageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
      {/* Split Editorial Hero */}
      <section className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
            Multilingual academic study companion · English · Français · العربية · Español
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-white">
            Study Smarter with AI.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            AI Study Assistant helps you understand complex lessons, prepare confidently for exams, test your knowledge with adaptive quizzes, and turn your mistakes into a personalized revision plan—without creating an account or chatting with a bot.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartLearning}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-[#0B1120]"
            >
              <span>Start Learning</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {hasActiveLesson && (
              <button
                type="button"
                onClick={onResumeSummary}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Resume Current Lesson</span>
              </button>
            )}
          </div>
          <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
            No sign-up required · Temporary session storage · PDF export with Arabic RTL support
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-indigo-950 dark:border-slate-800">
            <img
              src="/src/assets/images/hero_study_workspace_1798134568025.jpg"
              alt="Clean modern university study desk with open textbook, handwritten notes, laptop, and indigo notebook"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <p className="text-sm font-semibold">Built for focused exam preparation</p>
              <p className="mt-1 text-xs text-slate-200">
                Upload a chapter, learn across languages, and concentrate on the exact concepts you need to master.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mt-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Everything you need to move from raw notes to exam readiness
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Works across biology, history, physics, literature, economics, computer science, and more—grounded directly in the document you provide.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="mt-20 grid items-stretch gap-8 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="p-8 sm:p-10 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            A clear four-step study loop
          </h2>
          <div className="mt-6 divide-y divide-slate-200/80 dark:divide-slate-800">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <span className="font-mono text-sm font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                  {item.step}.
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <button
              type="button"
              onClick={onStartLearning}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:bg-violet-500 dark:hover:bg-violet-400"
            >
              <span>Import Your First Lesson</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="relative min-h-[220px] lg:col-span-5">
          <img
            src="/src/assets/images/study_notes_banner_1798134567118.jpg"
            alt="Minimalist flat-lay of study notebooks, index cards, and royal blue and violet pens"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>
    </div>
  );
}
