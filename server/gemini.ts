import { GoogleGenAI } from '@google/genai';

const DEFAULT_FREE_TIER_MODEL = 'gemini-3.5-flash-lite';

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_FREE_TIER_MODEL;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppApiError(
      'The AI service key is not configured. Please check the Settings > Secrets panel and try again.',
      500,
      'MISSING_API_KEY',
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export class AppApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppApiError';
    this.status = status;
    this.code = code;
  }
}

interface StructuredCallOptions {
  prompt: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  maxRetries?: number;
}

function extractRawErrorStatus(err: unknown): { status?: number; message: string } {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    const status =
      typeof record.status === 'number'
        ? record.status
        : typeof record.statusCode === 'number'
          ? record.statusCode
          : undefined;
    const message =
      typeof record.message === 'string' ? record.message : String(err);
    return { status, message };
  }
  return { message: String(err) };
}

function mapGeminiError(err: unknown): AppApiError {
  if (err instanceof AppApiError) {
    return err;
  }

  const { status, message } = extractRawErrorStatus(err);
  const lower = message.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid api key')
  ) {
    return new AppApiError(
      'The AI service rejected the API key. Please check your key in the Settings > Secrets panel.',
      403,
      'INVALID_API_KEY',
    );
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  ) {
    return new AppApiError(
      'Too many requests right now. Please wait a moment and try again.',
      429,
      'RATE_LIMITED',
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('network')
  ) {
    return new AppApiError(
      'Unable to reach the AI service due to a connection timeout. Please try again.',
      503,
      'CONNECTION_ERROR',
    );
  }

  if (status === 400 && lower.includes('token')) {
    return new AppApiError(
      'The lesson content is too large to process in one step. Please try splitting it into smaller sections.',
      400,
      'CONTENT_TOO_LARGE',
    );
  }

  return new AppApiError(
    'The AI service could not complete this request. Please try again.',
    502,
    'AI_SERVICE_ERROR',
  );
}

function isRetryable(err: unknown): boolean {
  if (err instanceof AppApiError) {
    return err.status === 429 || err.status === 503 || err.status === 502;
  }
  const { status, message } = extractRawErrorStatus(err);
  const lower = message.toLowerCase();
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('temporarily unavailable')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

export async function generateStructuredJson(
  options: StructuredCallOptions,
): Promise<unknown> {
  const ai = getGeminiClient();
  const maxRetries = options.maxRetries ?? 2;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: getGeminiModel(),
        input: options.prompt,
        system_instruction: options.systemInstruction,
        generation_config: options.thinkingLevel
          ? { thinking_level: options.thinkingLevel }
          : undefined,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: options.schema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new AppApiError(
          'The AI returned an empty response. Please try again.',
          502,
          'EMPTY_AI_RESPONSE',
        );
      }

      const cleaned = stripMarkdownFences(rawText);
      try {
        return JSON.parse(cleaned);
      } catch {
        // Attempt to extract outer JSON object if extra text surrounded it
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
          return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
        }
        throw new AppApiError(
          'The AI returned an unexpected response format. Please try again.',
          502,
          'INVALID_JSON_RESPONSE',
        );
      }
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isRetryable(err)) {
        const delayMs = 750 * Math.pow(2, attempt);
        await sleep(delayMs);
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
}
