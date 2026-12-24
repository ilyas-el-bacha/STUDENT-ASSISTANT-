import { z } from 'zod';
import { AppApiError, generateStructuredJson } from './gemini.ts';
import type {
  LessonAnalysis,
  PersonalizedRevision,
  QuizDifficulty,
  QuizPayload,
  QuizQuestionCount,
  SummaryLength,
  TargetLanguage,
} from '../src/types/study.ts';

const CHUNK_SIZE_CHARS = 18000;
const CHUNK_OVERLAP_CHARS = 600;
const MAX_CHUNKS = 8;

export function chunkLessonText(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= CHUNK_SIZE_CHARS) {
    return [normalized];
  }

  const paragraphs = normalized.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (current.length + para.length + 2 <= CHUNK_SIZE_CHARS) {
      current = current ? `${current}\n\n${para}` : para;
      continue;
    }

    if (current) {
      chunks.push(current);
      if (chunks.length >= MAX_CHUNKS) {
        return chunks;
      }
      const tail = current.slice(-CHUNK_OVERLAP_CHARS);
      current = `${tail}\n\n${para}`;
      if (current.length <= CHUNK_SIZE_CHARS) {
        continue;
      }
    }

    // Handle very large single paragraphs by splitting on sentence/space boundaries
    let remaining = para;
    while (remaining.length > CHUNK_SIZE_CHARS) {
      let splitIdx = remaining.lastIndexOf('. ', CHUNK_SIZE_CHARS);
      if (splitIdx < CHUNK_SIZE_CHARS * 0.5) {
        splitIdx = remaining.lastIndexOf(' ', CHUNK_SIZE_CHARS);
      }
      if (splitIdx < CHUNK_SIZE_CHARS * 0.3) {
        splitIdx = CHUNK_SIZE_CHARS;
      }
      chunks.push(remaining.slice(0, splitIdx).trim());
      if (chunks.length >= MAX_CHUNKS) {
        return chunks;
      }
      remaining = remaining.slice(Math.max(0, splitIdx - CHUNK_OVERLAP_CHARS)).trim();
    }
    current = remaining;
  }

  if (current.trim() && chunks.length < MAX_CHUNKS) {
    chunks.push(current.trim());
  }

  return chunks;
}

function isArabicLanguage(languageName: string): boolean {
  const lower = languageName.toLowerCase();
  return (
    lower.includes('arabic') ||
    lower.includes('عربي') ||
    lower.includes('العربية') ||
    lower.includes('arabe')
  );
}

function languageInstruction(targetLanguage: TargetLanguage): string {
  if (targetLanguage === 'auto') {
    return 'Detect the primary language of the lesson text and write ALL generated output values strictly in that exact same language (for example, English if the lesson is English, French if French, Arabic if Arabic, Spanish if Spanish).';
  }
  return `Write ALL generated output values (title, subject, summary, headings, bullets, concepts, definitions, dates, formulas, keywords, memorize notes, questions, options, explanations, revision recommendations) strictly in ${targetLanguage}, even if the source lesson is in a different language. Preserve scientific formulas, symbols, proper nouns, and mathematical notation accurately.`;
}

const chunkNoteSchema = {
  type: 'object',
  properties: {
    detectedLanguage: { type: 'string' },
    mainPoints: { type: 'array', items: { type: 'string' } },
    definitions: { type: 'array', items: { type: 'string' } },
    dates: { type: 'array', items: { type: 'string' } },
    formulasAndRules: { type: 'array', items: { type: 'string' } },
    keywords: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'detectedLanguage',
    'mainPoints',
    'definitions',
    'dates',
    'formulasAndRules',
    'keywords',
  ],
};

const chunkNoteValidator = z.object({
  detectedLanguage: z.string().min(1),
  mainPoints: z.array(z.string()).default([]),
  definitions: z.array(z.string()).default([]),
  dates: z.array(z.string()).default([]),
  formulasAndRules: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
});

const lessonAnalysisSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Concise descriptive title for the lesson.' },
    subject: { type: 'string', description: 'Academic subject area (e.g., Biology, History, Physics, Literature).' },
    detectedLanguage: { type: 'string', description: 'Detected language of the source lesson in English (e.g., English, French, Arabic, Spanish).' },
    outputLanguage: { type: 'string', description: 'Language of the generated output in English (e.g., English, French, Arabic, Spanish).' },
    summary: {
      type: 'object',
      properties: {
        overview: { type: 'string', description: 'Clear introductory paragraph summarizing the entire lesson.' },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              content: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['heading', 'content', 'bullets'],
          },
        },
      },
      required: ['overview', 'sections'],
    },
    keyPoints: {
      type: 'object',
      properties: {
        concepts: { type: 'array', items: { type: 'string' } },
        definitions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              term: { type: 'string' },
              definition: { type: 'string' },
            },
            required: ['term', 'definition'],
          },
        },
        dates: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string' },
              event: { type: 'string' },
            },
            required: ['date', 'event'],
          },
        },
        formulas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              expression: { type: 'string' },
              explanation: { type: 'string' },
            },
            required: ['name', 'expression', 'explanation'],
          },
        },
        keywords: { type: 'array', items: { type: 'string' } },
        memorize: { type: 'array', items: { type: 'string' } },
      },
      required: ['concepts', 'definitions', 'dates', 'formulas', 'keywords', 'memorize'],
    },
  },
  required: ['title', 'subject', 'detectedLanguage', 'outputLanguage', 'summary', 'keyPoints'],
};

const lessonAnalysisValidator = z.object({
  title: z.string().min(1),
  subject: z.string().min(1),
  detectedLanguage: z.string().min(1),
  outputLanguage: z.string().min(1),
  summary: z.object({
    overview: z.string().min(1),
    sections: z
      .array(
        z.object({
          heading: z.string().min(1),
          content: z.string(),
          bullets: z.array(z.string()),
        }),
      )
      .min(1),
  }),
  keyPoints: z.object({
    concepts: z.array(z.string()),
    definitions: z.array(z.object({ term: z.string(), definition: z.string() })),
    dates: z.array(z.object({ date: z.string(), event: z.string() })),
    formulas: z.array(
      z.object({ name: z.string(), expression: z.string(), explanation: z.string() }),
    ),
    keywords: z.array(z.string()),
    memorize: z.array(z.string()),
  }),
});

export async function analyzeLessonContent(params: {
  lessonText: string;
  targetLanguage: TargetLanguage;
  summaryLength: SummaryLength;
}): Promise<LessonAnalysis> {
  const chunks = chunkLessonText(params.lessonText);
  let sourceForSynthesis = params.lessonText.trim();
  let chunkDetectedLanguage: string | null = null;

  if (chunks.length > 1) {
    const chunkNotes: string[] = [];
    for (let i = 0; i < chunks.length; i++) {
      const rawChunkResult = await generateStructuredJson({
        systemInstruction:
          'You are an accurate academic study parser. Extract ONLY facts, definitions, dates, formulas, rules, and keywords directly supported by the provided lesson excerpt. Never invent facts.',
        prompt: `Analyze excerpt ${i + 1} of ${chunks.length} from a student's lesson.\nExtract key factual notes while preserving scientific, historical, and technical accuracy.\n\nEXCERPT:\n${chunks[i]}`,
        schema: chunkNoteSchema,
        thinkingLevel: 'minimal',
      });
      const parsedChunk = chunkNoteValidator.parse(rawChunkResult);
      if (!chunkDetectedLanguage) {
        chunkDetectedLanguage = parsedChunk.detectedLanguage;
      }
      chunkNotes.push(
        [
          `=== PART ${i + 1} OF ${chunks.length} ===`,
          parsedChunk.mainPoints.length ? `Main points:\n- ${parsedChunk.mainPoints.join('\n- ')}` : '',
          parsedChunk.definitions.length ? `Definitions:\n- ${parsedChunk.definitions.join('\n- ')}` : '',
          parsedChunk.dates.length ? `Dates:\n- ${parsedChunk.dates.join('\n- ')}` : '',
          parsedChunk.formulasAndRules.length ? `Formulas/Rules:\n- ${parsedChunk.formulasAndRules.join('\n- ')}` : '',
          parsedChunk.keywords.length ? `Keywords: ${parsedChunk.keywords.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      );
    }
    sourceForSynthesis = chunkNotes.join('\n\n');
  }

  const lengthGuidance: Record<SummaryLength, string> = {
    short:
      'Write a SHORT summary: a crisp 2-3 sentence overview and 2-3 concise sections, each with 1 short paragraph and 2-3 tight bullet points capturing only the core ideas.',
    medium:
      'Write a MEDIUM summary: a clear 3-4 sentence overview and 3-5 balanced sections, each with 1 informative paragraph and 3-4 clear bullet points explaining the main ideas and relationships.',
    detailed:
      'Write a DETAILED summary: a thorough 4-6 sentence overview and 4-7 well-organized sections, each with detailed explanatory paragraphs and 4-6 bullet points preserving important scientific, technical, and conceptual nuances.',
  };

  const rawResult = await generateStructuredJson({
    systemInstruction: `You are an expert educational content designer helping students master academic lessons without fabricating facts.
Rules:
1. Base EVERY statement, definition, date, formula, and concept strictly on the provided lesson content.
2. NEVER invent dates, formulas, laws, or definitions that are absent from the lesson. If the lesson has no dates, return an empty array for "dates". If it has no formulas or rules, return an empty array for "formulas".
3. Use clear, accessible language while preserving exact scientific, mathematical, and technical terminology.
4. Keep "detectedLanguage" and "outputLanguage" as standard English language names (e.g., "English", "French", "Arabic", "Spanish") so the application can handle text direction correctly.
5. ${languageInstruction(params.targetLanguage)}`,
    prompt: `${lengthGuidance[params.summaryLength]}
${chunkDetectedLanguage ? `Note: the detected language of the original source lesson is ${chunkDetectedLanguage}.` : ''}

Produce a structured summary and adaptive key points strictly grounded in the lesson below.

LESSON CONTENT:
${sourceForSynthesis}`,
    schema: lessonAnalysisSchema,
    thinkingLevel: 'minimal',
  });

  const validated = lessonAnalysisValidator.safeParse(rawResult);
  if (!validated.success) {
    throw new AppApiError(
      'The AI returned an incomplete summary structure. Please try again.',
      502,
      'INVALID_SUMMARY_STRUCTURE',
    );
  }

  const data = validated.data;
  const finalOutputLang =
    params.targetLanguage === 'auto' ? data.outputLanguage : params.targetLanguage;

  return {
    title: data.title.trim(),
    subject: data.subject.trim(),
    detectedLanguage: chunkDetectedLanguage || data.detectedLanguage.trim(),
    outputLanguage: finalOutputLang.trim(),
    isRtl: isArabicLanguage(finalOutputLang),
    summaryLength: params.summaryLength,
    summary: {
      overview: data.summary.overview.trim(),
      sections: data.summary.sections.map((s) => ({
        heading: s.heading.trim(),
        content: s.content.trim(),
        bullets: s.bullets.map((b) => b.trim()).filter(Boolean),
      })),
    },
    keyPoints: {
      concepts: data.keyPoints.concepts.map((c) => c.trim()).filter(Boolean),
      definitions: data.keyPoints.definitions.filter((d) => d.term.trim() && d.definition.trim()),
      dates: data.keyPoints.dates.filter((d) => d.date.trim() && d.event.trim()),
      formulas: data.keyPoints.formulas.filter((f) => f.expression.trim() || f.name.trim()),
      keywords: data.keyPoints.keywords.map((k) => k.trim()).filter(Boolean),
      memorize: data.keyPoints.memorize.map((m) => m.trim()).filter(Boolean),
    },
    chunkCount: chunks.length,
  };
}

const quizSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    outputLanguage: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exactly 4 distinct plausible answer choices.',
          },
          correctIndex: {
            type: 'integer',
            description: '0-based index (0, 1, 2, or 3) of the single correct option.',
          },
          explanation: {
            type: 'string',
            description: 'Simple clear explanation stating why the correct option is right AND briefly clarifying the key distinction that makes common wrong choices incorrect.',
          },
          concept: {
            type: 'string',
            description: 'Short label for the specific lesson concept tested by this question.',
          },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'concept'],
      },
    },
  },
  required: ['title', 'outputLanguage', 'questions'],
};

const quizQuestionValidator = z.object({
  question: z.string().min(3),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(3),
  concept: z.string().min(1),
});

const quizValidator = z.object({
  title: z.string().min(1),
  outputLanguage: z.string().min(1),
  questions: z.array(quizQuestionValidator).min(1),
});

export async function generateQuizFromLesson(params: {
  lessonText: string;
  targetLanguage: TargetLanguage;
  questionCount: QuizQuestionCount;
  difficulty: QuizDifficulty;
  focusConcepts?: string[];
}): Promise<QuizPayload> {
  // Trim extremely long raw lessons thoughtfully by keeping representative chunks
  const chunks = chunkLessonText(params.lessonText);
  const condensedText =
    chunks.length === 1
      ? chunks[0]
      : chunks
          .map((c, idx) => `[Section ${idx + 1}]\n${c.slice(0, Math.floor(24000 / chunks.length))}`)
          .join('\n\n');

  const focusBlock =
    params.focusConcepts && params.focusConcepts.length > 0
      ? `IMPORTANT FOCUS: Create questions specifically targeting these weak concepts from the student's previous attempt: ${params.focusConcepts.join('; ')}. Use fresh phrasing and test genuine understanding of each concept.`
      : 'Cover the most important concepts across the entire lesson proportionally.';

  const difficultyGuide: Record<QuizDifficulty, string> = {
    Easy: 'Focus on foundational recall, clear definitions, and direct facts stated in the lesson. Keep distractors clearly distinct.',
    Medium: 'Mix core understanding, cause-and-effect relationships, comparisons, and straightforward applications of lesson concepts.',
    Hard: 'Test deep comprehension, multi-step reasoning, subtle distinctions, problem-solving, and applying concepts or formulas to realistic scenarios grounded in the lesson.',
  };

  const buildPrompt = (needed: number, avoidQuestions: string[]) => `Generate EXACTLY ${needed} unique multiple-choice questions based strictly on the lesson below.
Difficulty: ${params.difficulty} — ${difficultyGuide[params.difficulty]}
${focusBlock}
${avoidQuestions.length > 0 ? `Do NOT repeat these existing questions:\n- ${avoidQuestions.join('\n- ')}` : ''}

Strict requirements:
- Each question must have EXACTLY 4 distinct options.
- Exactly ONE option is unambiguously correct.
- Set "correctIndex" accurately as an integer 0, 1, 2, or 3 matching the index of the correct option in "options".
- Vary the position of correct answers across 0, 1, 2, and 3.
- Every question, option, explanation, and concept label must be supported by the lesson content.
- Keep "outputLanguage" as the standard English name of the output language (e.g., "English", "French", "Arabic", "Spanish").

LESSON CONTENT:
${condensedText}`;

  const collected: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
    concept: string;
  }> = [];

  let quizTitle = 'Lesson Quiz';
  let outputLanguage: string =
    params.targetLanguage === 'auto' ? 'English' : params.targetLanguage;

  for (let pass = 0; pass < 3 && collected.length < params.questionCount; pass++) {
    const needed = params.questionCount - collected.length;
    const raw = await generateStructuredJson({
      systemInstruction: `You are an expert academic assessment writer creating high-quality multiple-choice questions strictly grounded in the provided lesson.
${languageInstruction(params.targetLanguage)}
Do not invent facts not present in the lesson.`,
      prompt: buildPrompt(
        needed,
        collected.map((q) => q.question),
      ),
      schema: quizSchema,
      thinkingLevel: 'minimal',
    });

    const parsed = quizValidator.safeParse(raw);
    if (!parsed.success) {
      if (collected.length > 0) break;
      throw new AppApiError(
        'The AI returned an invalid quiz format. Please try again.',
        502,
        'INVALID_QUIZ_FORMAT',
      );
    }

    if (pass === 0) {
      quizTitle = parsed.data.title.trim();
      outputLanguage =
        params.targetLanguage === 'auto'
          ? parsed.data.outputLanguage.trim()
          : params.targetLanguage;
    }

    const existingSet = new Set(collected.map((q) => q.question.toLowerCase().trim()));
    for (const q of parsed.data.questions) {
      const normalizedPrompt = q.question.toLowerCase().trim();
      const uniqueOptions = new Set(q.options.map((o) => o.toLowerCase().trim()));
      if (existingSet.has(normalizedPrompt) || uniqueOptions.size < 4) {
        continue;
      }
      existingSet.add(normalizedPrompt);
      collected.push({
        question: q.question.trim(),
        options: [
          q.options[0].trim(),
          q.options[1].trim(),
          q.options[2].trim(),
          q.options[3].trim(),
        ],
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim(),
        concept: q.concept.trim(),
      });
      if (collected.length >= params.questionCount) {
        break;
      }
    }
  }

  if (collected.length === 0) {
    throw new AppApiError(
      'Unable to generate valid quiz questions from this lesson. Please try again.',
      502,
      'EMPTY_QUIZ_GENERATION',
    );
  }

  return {
    title: quizTitle,
    outputLanguage,
    isRtl: isArabicLanguage(outputLanguage),
    difficulty: params.difficulty,
    focusConcepts: params.focusConcepts ?? [],
    questions: collected.map((q, index) => ({
      id: index + 1,
      ...q,
    })),
  };
}

const revisionSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    outputLanguage: { type: 'string' },
    encouragement: { type: 'string' },
    understoodConcepts: { type: 'array', items: { type: 'string' } },
    conceptsToRevise: { type: 'array', items: { type: 'string' } },
    misunderstoodExplanations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          concept: { type: 'string' },
          whyMistakeHappens: { type: 'string' },
          clearExplanation: { type: 'string' },
        },
        required: ['concept', 'whyMistakeHappens', 'clearExplanation'],
      },
    },
    factsToMemorize: { type: 'array', items: { type: 'string' } },
    helpfulExamples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          concept: { type: 'string' },
          example: { type: 'string' },
        },
        required: ['concept', 'example'],
      },
    },
    recommendations: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'title',
    'outputLanguage',
    'encouragement',
    'understoodConcepts',
    'conceptsToRevise',
    'misunderstoodExplanations',
    'factsToMemorize',
    'helpfulExamples',
    'recommendations',
  ],
};

const revisionValidator = z.object({
  title: z.string().min(1),
  outputLanguage: z.string().min(1),
  encouragement: z.string().min(1),
  understoodConcepts: z.array(z.string()),
  conceptsToRevise: z.array(z.string()),
  misunderstoodExplanations: z.array(
    z.object({
      concept: z.string(),
      whyMistakeHappens: z.string(),
      clearExplanation: z.string(),
    }),
  ),
  factsToMemorize: z.array(z.string()),
  helpfulExamples: z.array(
    z.object({
      concept: z.string(),
      example: z.string(),
    }),
  ),
  recommendations: z.array(z.string()),
});

export interface RevisionInput {
  lessonText: string;
  targetLanguage: TargetLanguage;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  strongConcepts: string[];
  weakConcepts: string[];
  incorrectDetails: Array<{
    question: string;
    studentAnswer: string | null;
    correctAnswer: string;
    concept: string;
    status: 'incorrect' | 'unanswered';
  }>;
}

export async function generatePersonalizedRevision(
  params: RevisionInput,
): Promise<PersonalizedRevision> {
  const chunks = chunkLessonText(params.lessonText);
  const lessonExcerpt =
    chunks.length === 1 ? chunks[0] : chunks.map((c) => c.slice(0, 6000)).join('\n\n');

  const mistakesSummary =
    params.incorrectDetails.length > 0
      ? params.incorrectDetails
          .map(
            (m, i) =>
              `${i + 1}. Concept: "${m.concept}" | Status: ${m.status} | Question: "${m.question}" | Student chose: ${
                m.studentAnswer ? `"${m.studentAnswer}"` : '(Unanswered)'
              } | Correct answer: "${m.correctAnswer}"`,
          )
          .join('\n')
      : 'None — the student answered every single question correctly!';

  const raw = await generateStructuredJson({
    systemInstruction: `You are an empathetic, precise academic tutor creating a personalized revision sheet based strictly on a student's actual quiz answers and the original lesson content.
Rules:
1. Analyze the student's specific wrong and unanswered questions directly—never give vague boilerplate advice.
2. Praise mastered concepts honestly using "strongConcepts".
3. For every weak/missed concept, clearly explain what confusion caused the mistake and teach the concept simply using facts from the lesson.
4. Provide concrete, memorable examples when useful to clarify misunderstood concepts.
5. Do not invent facts outside the lesson.
6. ${languageInstruction(params.targetLanguage)}
7. Return "outputLanguage" as a standard English language name (e.g., "English", "French", "Arabic", "Spanish").`,
    prompt: `STUDENT PERFORMANCE DATA (deterministically calculated):
- Total questions: ${params.totalQuestions}
- Correct: ${params.correctCount}
- Incorrect: ${params.incorrectCount}
- Unanswered: ${params.unansweredCount}
- Score: ${params.percentage}%
- Strong concepts: ${params.strongConcepts.join(', ') || 'None yet'}
- Concepts needing revision: ${params.weakConcepts.join(', ') || 'None — perfect score!'}

DETAILED MISTAKES & UNANSWERED QUESTIONS:
${mistakesSummary}

ORIGINAL LESSON REFERENCE:
${lessonExcerpt}

Generate a deeply personalized revision sheet tailored strictly to this student's actual performance.`,
    schema: revisionSchema,
    thinkingLevel: 'minimal',
  });

  const validated = revisionValidator.safeParse(raw);
  if (!validated.success) {
    throw new AppApiError(
      'The AI returned an incomplete revision sheet. Please try again.',
      502,
      'INVALID_REVISION_STRUCTURE',
    );
  }

  const data = validated.data;
  const outputLanguage =
    params.targetLanguage === 'auto' ? data.outputLanguage.trim() : params.targetLanguage;

  return {
    title: data.title.trim(),
    outputLanguage,
    isRtl: isArabicLanguage(outputLanguage),
    encouragement: data.encouragement.trim(),
    understoodConcepts: data.understoodConcepts.map((c) => c.trim()).filter(Boolean),
    conceptsToRevise: data.conceptsToRevise.map((c) => c.trim()).filter(Boolean),
    misunderstoodExplanations: data.misunderstoodExplanations.filter(
      (m) => m.concept.trim() && m.clearExplanation.trim(),
    ),
    factsToMemorize: data.factsToMemorize.map((f) => f.trim()).filter(Boolean),
    helpfulExamples: data.helpfulExamples.filter((e) => e.concept.trim() && e.example.trim()),
    recommendations: data.recommendations.map((r) => r.trim()).filter(Boolean),
  };
}
