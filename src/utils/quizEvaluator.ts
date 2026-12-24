import type {
  ConceptPerformance,
  QuestionEvaluation,
  QuizPayload,
  QuizResults,
} from '../types/study.ts';

/**
 * Deterministically evaluates quiz responses without relying on AI for scoring.
 */
export function evaluateQuiz(
  quiz: QuizPayload,
  answers: Record<number, number | null>,
): QuizResults {
  const evaluations: QuestionEvaluation[] = quiz.questions.map((question) => {
    const rawSelection = answers[question.id];
    const selectedIndex =
      typeof rawSelection === 'number' && rawSelection >= 0 && rawSelection <= 3
        ? rawSelection
        : null;

    let status: QuestionEvaluation['status'];
    if (selectedIndex === null) {
      status = 'unanswered';
    } else if (selectedIndex === question.correctIndex) {
      status = 'correct';
    } else {
      status = 'incorrect';
    }

    return {
      question,
      selectedIndex,
      status,
    };
  });

  const totalQuestions = evaluations.length;
  const correctCount = evaluations.filter((e) => e.status === 'correct').length;
  const incorrectCount = evaluations.filter((e) => e.status === 'incorrect').length;
  const unansweredCount = evaluations.filter((e) => e.status === 'unanswered').length;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const conceptMap = new Map<
    string,
    { total: number; correct: number; incorrect: number; unanswered: number }
  >();

  for (const ev of evaluations) {
    const conceptKey = ev.question.concept.trim() || 'General';
    const existing = conceptMap.get(conceptKey) ?? {
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
    };
    existing.total += 1;
    if (ev.status === 'correct') existing.correct += 1;
    else if (ev.status === 'incorrect') existing.incorrect += 1;
    else existing.unanswered += 1;
    conceptMap.set(conceptKey, existing);
  }

  const conceptPerformance: ConceptPerformance[] = Array.from(conceptMap.entries())
    .map(([concept, stats]) => ({
      concept,
      total: stats.total,
      correct: stats.correct,
      incorrect: stats.incorrect,
      unanswered: stats.unanswered,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect);

  const strongConcepts = conceptPerformance
    .filter((c) => c.accuracy >= 70 && c.incorrect === 0 && c.unanswered === 0)
    .map((c) => c.concept);

  const weakConcepts = conceptPerformance
    .filter((c) => c.incorrect > 0 || c.unanswered > 0 || c.accuracy < 70)
    .map((c) => c.concept);

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage,
    evaluations,
    conceptPerformance,
    strongConcepts,
    weakConcepts,
  };
}
