import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { getApiKeyState, loadLocalEnv } from './server/env.ts';
import { AppApiError, getGeminiModel } from './server/gemini.ts';
import {
  analyzeLessonContent,
  generatePersonalizedRevision,
  generateQuizFromLesson,
} from './server/studyService.ts';

// Load local .env / .env.local relative to project root before anything else
const loadedEnvFiles = loadLocalEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distPath = path.resolve(__dirname, 'dist');
const hasProductionBuild = fs.existsSync(path.join(distPath, 'index.html'));
const useProductionStatic = process.env.NODE_ENV === 'production' && hasProductionBuild;

const analyzeRequestSchema = z.object({
  lessonText: z
    .string()
    .trim()
    .min(40, 'Lesson text is too short. Please provide at least 40 characters of content.')
    .max(250000, 'Lesson text exceeds the maximum supported length.'),
  targetLanguage: z.enum(['auto', 'English', 'French', 'Arabic', 'Spanish']).default('auto'),
  summaryLength: z.enum(['short', 'medium', 'detailed']).default('medium'),
});

const quizRequestSchema = z.object({
  lessonText: z
    .string()
    .trim()
    .min(40, 'Lesson text is too short. Please provide at least 40 characters of content.')
    .max(250000),
  targetLanguage: z.enum(['auto', 'English', 'French', 'Arabic', 'Spanish']).default('auto'),
  questionCount: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]).default(10),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium'),
  focusConcepts: z.array(z.string().trim().min(1)).max(20).optional(),
});

const revisionRequestSchema = z.object({
  lessonText: z
    .string()
    .trim()
    .min(40, 'Lesson text is too short. Please provide at least 40 characters of content.')
    .max(250000),
  targetLanguage: z.enum(['auto', 'English', 'French', 'Arabic', 'Spanish']).default('auto'),
  totalQuestions: z.number().int().min(1).max(30),
  correctCount: z.number().int().min(0).max(30),
  incorrectCount: z.number().int().min(0).max(30),
  unansweredCount: z.number().int().min(0).max(30),
  percentage: z.number().min(0).max(100),
  strongConcepts: z.array(z.string()).max(40),
  weakConcepts: z.array(z.string()).max(40),
  incorrectDetails: z
    .array(
      z.object({
        question: z.string(),
        studentAnswer: z.string().nullable(),
        correctAnswer: z.string(),
        concept: z.string(),
        status: z.enum(['incorrect', 'unanswered']),
      }),
    )
    .max(30),
});

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const keyState = getApiKeyState();
    res.json({
      status: 'ok',
      apiKeyConfigured: keyState.status === 'ok',
      apiKeyStatus: keyState.status,
      model: getGeminiModel(),
    });
  });

  app.post('/api/analyze-lesson', async (req, res) => {
    const parsed = analyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid lesson input.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    try {
      const analysis = await analyzeLessonContent(parsed.data);
      res.json(analysis);
    } catch (err) {
      if (err instanceof AppApiError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error('Error in /api/analyze-lesson:', err);
      res.status(500).json({
        error: 'An unexpected error occurred while analyzing the lesson.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  app.post('/api/generate-quiz', async (req, res) => {
    const parsed = quizRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid quiz configuration.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    try {
      const quiz = await generateQuizFromLesson(parsed.data);
      res.json(quiz);
    } catch (err) {
      if (err instanceof AppApiError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error('Error in /api/generate-quiz:', err);
      res.status(500).json({
        error: 'An unexpected error occurred while generating the quiz.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  app.post('/api/generate-revision', async (req, res) => {
    const parsed = revisionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid quiz results payload.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    try {
      const revision = await generatePersonalizedRevision(parsed.data);
      res.json(revision);
    } catch (err) {
      if (err instanceof AppApiError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      console.error('Error in /api/generate-revision:', err);
      res.status(500).json({
        error: 'An unexpected error occurred while generating the revision sheet.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  if (!useProductionStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const keyState = getApiKeyState();
    const envSource = loadedEnvFiles.length > 0 ? loadedEnvFiles.join(', ') : 'process environment';
    console.log('');
    console.log(`AI Study Assistant running at http://localhost:${PORT}`);
    console.log(`Model: ${getGeminiModel()} | Env source: ${envSource}`);
    if (keyState.status === 'missing') {
      console.warn('WARNING: GEMINI_API_KEY is not set. Copy .env.example to .env and add your key.');
    } else if (keyState.status === 'placeholder') {
      console.warn('WARNING: GEMINI_API_KEY is still set to a placeholder in .env. Replace it with your real key.');
    } else {
      console.log('GEMINI_API_KEY detected.');
    }
    console.log('');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
