import { Info } from 'lucide-react';

interface VerificationNoticeProps {
  isRtl?: boolean;
  className?: string;
}

export function VerificationNotice({ isRtl = false, className = '' }: VerificationNoticeProps) {
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 ${className}`}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
      <p>
        {isRtl
          ? 'قد يحتوي المحتوى التعليمي المُنشأ بالذكاء الاصطناعي على أخطاء. يرجى دائماً التحقق من المعلومات المهمة والتواريخ والقوانين مقارنةً بالدرس الأصلي.'
          : 'AI-generated educational content may contain mistakes. Always verify important facts, dates, and formulas against your original lesson.'}
      </p>
    </div>
  );
}
