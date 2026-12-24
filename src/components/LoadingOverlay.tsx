import { Loader2 } from 'lucide-react';

interface LoadingPanelProps {
  title: string;
  description: string;
}

export function LoadingPanel({ title, description }: LoadingPanelProps) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-8 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}
