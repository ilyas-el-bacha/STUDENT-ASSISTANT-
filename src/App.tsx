import { useEffect, useState } from 'react';
import { HomePage } from './components/HomePage.tsx';
import { InteractiveQuizPage } from './components/InteractiveQuizPage.tsx';
import { LayoutHeader } from './components/LayoutHeader.tsx';
import { LessonUploadPage } from './components/LessonUploadPage.tsx';
import { LoadingPanel } from './components/LoadingOverlay.tsx';
import { PersonalizedRevisionPage } from './components/PersonalizedRevisionPage.tsx';
import { QuizConfigPage } from './components/QuizConfigPage.tsx';
import { ResultsPage } from './components/ResultsPage.tsx';
import { SummaryKeyPointsPage } from './components/SummaryKeyPointsPage.tsx';
import type {
  ApiErrorResponse,
  AppScreen,
  LessonAnalysis,
  LessonDocument,
  PersonalizedRevision,
  QuizDifficulty,
  QuizPayload,
  QuizQuestionCount,
  QuizResults,
  SummaryLength,
  TargetLanguage,
} from './types/study.ts';
import { evaluateQuiz } from './utils/quizEvaluator.ts';

const THEME_STORAGE_KEY = 'ai-study-assistant-theme';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Connection failed. Please check your network and try again.');
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received an invalid response from the server. Please try again.');
  }

  if (!response.ok) {
    const errPayload = data as Partial<ApiErrorResponse>;
    throw new Error(
      errPayload?.error || 'The request could not be completed. Please try again.',
    );
  }

  return data as T;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [isDark]);

  // Ephemeral session state (lessons are never stored permanently)
  const [screen, setScreen] = useState<AppScreen>('home');
  const [targetLanguage, setTargetLanguage] = useState<TargetLanguage>('auto');
  const [summaryLength, setSummaryLength] = useState<SummaryLength>('medium');

  const [lesson, setLesson] = useState<LessonDocument | null>(null);
  const [analysis, setAnalysis] = useState<LessonAnalysis | null>(null);

  const [questionCount, setQuestionCount] = useState<QuizQuestionCount>(10);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('Medium');
  const [focusConcepts, setFocusConcepts] = useState<string[]>([]);
  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [results, setResults] = useState<QuizResults | null>(null);
  const [revision, setRevision] = useState<PersonalizedRevision | null>(null);

  // Loading & error states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isGeneratingRevision, setIsGeneratingRevision] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  const navigate = (next: AppScreen) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeLesson = async (doc: LessonDocument) => {
    setAnalyzeError(null);
    setQuizError(null);
    setRevisionError(null);
    setIsAnalyzing(true);
    setLesson(doc);

    try {
      const result = await postJson<LessonAnalysis>('/api/analyze-lesson', {
        lessonText: doc.text,
        targetLanguage,
        summaryLength,
      });
      setAnalysis(result);
      // Reset downstream quiz state for a newly uploaded lesson
      setQuiz(null);
      setAnswers({});
      setResults(null);
      setRevision(null);
      setFocusConcepts([]);
      navigate('summary');
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Unable to analyze lesson. Please try again.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRegenerateSummary = async (
    nextLength: SummaryLength,
    nextLanguage: TargetLanguage,
  ) => {
    if (!lesson) return;
    setSummaryLength(nextLength);
    setTargetLanguage(nextLanguage);
    setAnalyzeError(null);
    setIsAnalyzing(true);

    try {
      const result = await postJson<LessonAnalysis>('/api/analyze-lesson', {
        lessonText: lesson.text,
        targetLanguage: nextLanguage,
        summaryLength: nextLength,
      });
      setAnalysis(result);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Unable to update summary. Please try again.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!lesson) return;
    setQuizError(null);
    setRevisionError(null);
    setIsGeneratingQuiz(true);

    try {
      const payload = await postJson<QuizPayload>('/api/generate-quiz', {
        lessonText: lesson.text,
        targetLanguage,
        questionCount,
        difficulty,
        focusConcepts: focusConcepts.length > 0 ? focusConcepts : undefined,
      });
      setQuiz(payload);
      setAnswers({});
      setResults(null);
      setRevision(null);
      navigate('quiz');
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : 'Unable to generate quiz. Please try again.',
      );
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleSelectAnswer = (questionId: number, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    const evaluated = evaluateQuiz(quiz, answers);
    setResults(evaluated);
    setRevision(null);
    navigate('results');
  };

  const handleGenerateRevision = async () => {
    if (!lesson || !results) return;
    setRevisionError(null);
    setIsGeneratingRevision(true);

    const incorrectDetails = results.evaluations
      .filter((e) => e.status !== 'correct')
      .map((e) => ({
        question: e.question.question,
        studentAnswer:
          e.selectedIndex !== null ? e.question.options[e.selectedIndex] : null,
        correctAnswer: e.question.options[e.question.correctIndex],
        concept: e.question.concept,
        status: e.status === 'unanswered' ? ('unanswered' as const) : ('incorrect' as const),
      }));

    try {
      const sheet = await postJson<PersonalizedRevision>('/api/generate-revision', {
        lessonText: lesson.text,
        targetLanguage,
        totalQuestions: results.totalQuestions,
        correctCount: results.correctCount,
        incorrectCount: results.incorrectCount,
        unansweredCount: results.unansweredCount,
        percentage: results.percentage,
        strongConcepts: results.strongConcepts,
        weakConcepts: results.weakConcepts,
        incorrectDetails,
      });
      setRevision(sheet);
      navigate('revision');
    } catch (err) {
      setRevisionError(
        err instanceof Error
          ? err.message
          : 'Unable to generate personalized revision sheet. Please try again.',
      );
    } finally {
      setIsGeneratingRevision(false);
    }
  };

  const handleRetryWeakConcepts = () => {
    if (!results || results.weakConcepts.length === 0) return;
    setFocusConcepts(results.weakConcepts);
    // Pick a crisp sensible count for focused retry without exceeding available controls
    setQuestionCount(results.weakConcepts.length <= 3 ? 5 : 10);
    setQuizError(null);
    navigate('quiz-config');
  };

  const renderMainContent = () => {
    if (screen === 'home') {
      return (
        <HomePage
          onStartLearning={() => navigate('upload')}
          hasActiveLesson={Boolean(analysis)}
          onResumeSummary={() => navigate('summary')}
        />
      );
    }

    if (screen === 'upload') {
      return (
        <LessonUploadPage
          targetLanguage={targetLanguage}
          onChangeTargetLanguage={setTargetLanguage}
          summaryLength={summaryLength}
          onChangeSummaryLength={setSummaryLength}
          onAnalyze={handleAnalyzeLesson}
          isLoading={isAnalyzing}
          apiError={analyzeError}
          onClearApiError={() => setAnalyzeError(null)}
        />
      );
    }

    if (screen === 'summary') {
      if (!lesson || !analysis) {
        return (
          <LessonUploadPage
            targetLanguage={targetLanguage}
            onChangeTargetLanguage={setTargetLanguage}
            summaryLength={summaryLength}
            onChangeSummaryLength={setSummaryLength}
            onAnalyze={handleAnalyzeLesson}
            isLoading={isAnalyzing}
            apiError={analyzeError}
            onClearApiError={() => setAnalyzeError(null)}
          />
        );
      }
      return (
        <SummaryKeyPointsPage
          lesson={lesson}
          analysis={analysis}
          targetLanguage={targetLanguage}
          onChangeTargetLanguage={setTargetLanguage}
          summaryLength={summaryLength}
          onRegenerate={handleRegenerateSummary}
          isRegenerating={isAnalyzing}
          onProceedToQuiz={() => {
            setFocusConcepts([]);
            setQuizError(null);
            navigate('quiz-config');
          }}
          error={analyzeError}
        />
      );
    }

    if (screen === 'quiz-config') {
      if (!analysis) {
        return (
          <HomePage
            onStartLearning={() => navigate('upload')}
            hasActiveLesson={false}
            onResumeSummary={() => navigate('upload')}
          />
        );
      }
      return (
        <QuizConfigPage
          analysis={analysis}
          questionCount={questionCount}
          onChangeQuestionCount={setQuestionCount}
          difficulty={difficulty}
          onChangeDifficulty={setDifficulty}
          targetLanguage={targetLanguage}
          onChangeTargetLanguage={setTargetLanguage}
          focusConcepts={focusConcepts}
          onClearFocusConcepts={() => setFocusConcepts([])}
          onGenerateQuiz={handleGenerateQuiz}
          onBackToSummary={() => navigate('summary')}
          isLoading={isGeneratingQuiz}
          error={quizError}
        />
      );
    }

    if (screen === 'quiz') {
      if (!quiz) {
        return (
          <div className="px-4 py-16">
            <LoadingPanel
              title="Preparing your quiz"
              description="Generating multiple-choice questions based on your lesson."
            />
          </div>
        );
      }
      return (
        <InteractiveQuizPage
          quiz={quiz}
          answers={answers}
          onSelectAnswer={handleSelectAnswer}
          onSubmitQuiz={handleSubmitQuiz}
          onExitQuiz={() => navigate('quiz-config')}
        />
      );
    }

    if (screen === 'results') {
      if (!quiz || !results) {
        return (
          <HomePage
            onStartLearning={() => navigate('upload')}
            hasActiveLesson={Boolean(analysis)}
            onResumeSummary={() => navigate('summary')}
          />
        );
      }
      return (
        <ResultsPage
          quiz={quiz}
          results={results}
          onGenerateRevision={handleGenerateRevision}
          onRetryWeakConcepts={handleRetryWeakConcepts}
          onRetakeFullQuiz={() => {
            setFocusConcepts([]);
            setQuizError(null);
            navigate('quiz-config');
          }}
          isGeneratingRevision={isGeneratingRevision}
          revisionError={revisionError}
        />
      );
    }

    if (screen === 'revision') {
      if (isGeneratingRevision) {
        return (
          <div className="px-4 py-16">
            <LoadingPanel
              title="Building your personalized revision sheet"
              description="Analyzing your quiz mistakes and preparing targeted explanations and examples."
            />
          </div>
        );
      }
      if (!revision || !results) {
        if (quiz && results) {
          return (
            <ResultsPage
              quiz={quiz}
              results={results}
              onGenerateRevision={handleGenerateRevision}
              onRetryWeakConcepts={handleRetryWeakConcepts}
              onRetakeFullQuiz={() => {
                setFocusConcepts([]);
                navigate('quiz-config');
              }}
              isGeneratingRevision={isGeneratingRevision}
              revisionError={revisionError}
            />
          );
        }
        return (
          <HomePage
            onStartLearning={() => navigate('upload')}
            hasActiveLesson={Boolean(analysis)}
            onResumeSummary={() => navigate('summary')}
          />
        );
      }
      return (
        <PersonalizedRevisionPage
          revision={revision}
          results={results}
          onPracticeWeakConcepts={handleRetryWeakConcepts}
          onBackToResults={() => navigate('results')}
        />
      );
    }

    return null;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <LayoutHeader
        currentScreen={screen}
        onNavigate={navigate}
        hasLesson={Boolean(analysis)}
        hasQuizResults={Boolean(results)}
        hasRevision={Boolean(revision)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1">{renderMainContent()}</main>

      <footer className="mt-16 border-t border-slate-200/80 py-6 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <p>AI Study Assistant · Temporary in-session processing</p>
          <p>Verify important facts, dates, and formulas against your original lesson.</p>
        </div>
      </footer>
    </div>
  );
}
