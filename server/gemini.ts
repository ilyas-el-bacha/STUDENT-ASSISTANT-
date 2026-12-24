import { GoogleGenAI } from '@google/genai';
import { getApiKeyState, loadLocalEnv } from './env.ts';

const DEFAULT_FREE_TIER_MODEL = 'gemini-3.5-flash-lite';
const VALID_MODEL_PATTERN = /^gemini-[a-z0-9.-]+$/i;

export function getGeminiModel(): string {
  loadLocalEnv();
  const configured = process.env.GEMINI_MODEL?.trim();
  if (configured && VALID_MODEL_PATTERN.test(configured)) {
    return configured;
  }
  return DEFAULT_FREE_TIER_MODEL;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function getGeminiClient(): GoogleGenAI {
  const keyState = getApiKeyState();

  if (keyState.status === 'missing') {
    throw new AppApiError(
      'GEMINI_API_KEY is missing. For local VS Code setup, copy .env.example to .env, add your Gemini API key, and restart npm run dev. In Google AI Studio, set it in Settings > Secrets.',
      500,
      'MISSING_API_KEY',
    );
  }

  if (keyState.status === 'placeholder' || !keyState.key) {
    throw new AppApiError(
      'GEMINI_API_KEY is still set to a placeholder value. Open your .env file, replace MY_GEMINI_API_KEY with your real Google AI Studio API key, save the file, and restart npm run dev.',
      500,
      'PLACEHOLDER_API_KEY',
    );
  }

  const apiKey = keyState.key;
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

interface ParsedErrorDetails {
  status?: number;
  rpcStatus: string;
  reasons: string[];
  message: string;
}

function scrubSecrets(text: string): string {
  return text.replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED_KEY]');
}

function extractErrorDetails(err: unknown): ParsedErrorDetails {
  let status: number | undefined;
  let rpcStatus = '';
  const reasons: string[] = [];
  const messageParts: string[] = [];

  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.status === 'number') status = rec.status;
    else if (typeof rec.statusCode === 'number') status = rec.statusCode;

    if (typeof rec.message === 'string' && rec.message.trim()) {
      messageParts.push(rec.message);
    }

    // Parse @google/genai HTTP error body (often a JSON array: [{ error: { ... } }])
    const rawBody = rec.body;
    if (typeof rawBody === 'string' && rawBody.trim()) {
      try {
        const parsed = JSON.parse(rawBody);
        const candidates = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of candidates) {
          const inner = item?.error ?? item;
          if (inner && typeof inner === 'object') {
            if (!status && typeof inner.code === 'number') status = inner.code;
            if (typeof inner.status === 'string') rpcStatus = inner.status;
            if (typeof inner.message === 'string' && inner.message.trim()) {
              messageParts.push(inner.message);
            }
            if (Array.isArray(inner.details)) {
              for (const detail of inner.details) {
                if (detail && typeof detail.reason === 'string') {
                  reasons.push(detail.reason);
                }
              }
            }
          }
        }
      } catch {
        messageParts.push(rawBody.slice(0, 400));
      }
    }

    if (rec.cause && typeof rec.cause === 'object') {
      const causeRec = rec.cause as Record<string, unknown>;
      if (typeof causeRec.message === 'string' && causeRec.message.trim()) {
        messageParts.push(causeRec.message);
      }
      if (typeof causeRec.code === 'string' && causeRec.code.trim()) {
        reasons.push(causeRec.code);
      }
    }
  } else {
    messageParts.push(String(err));
  }

  return {
    status,
    rpcStatus,
    reasons,
    message: scrubSecrets(messageParts.join(' | ')),
  };
}

function mapGeminiError(err: unknown): AppApiError {
  if (err instanceof AppApiError) {
    return err;
  }

  const details = extractErrorDetails(err);
  const combined = `${details.rpcStatus} ${details.reasons.join(' ')} ${details.message}`.toLowerCase();
  const activeModel = getGeminiModel();

  console.error('[Gemini API error]', {
    model: activeModel,
    status: details.status,
    rpcStatus: details.rpcStatus || undefined,
    reasons: details.reasons.length ? details.reasons : undefined,
    message: details.message.slice(0, 300),
  });

  if (
    details.reasons.includes('API_KEY_INVALID') ||
    details.reasons.includes('API_KEY_EXPIRED') ||
    details.reasons.includes('API_KEY_SERVICE_BLOCKED') ||
    combined.includes('api key not valid') ||
    combined.includes('invalid api key') ||
    combined.includes('api_key_invalid') ||
    details.status === 401
  ) {
    return new AppApiError(
      'Your Gemini API key is invalid or expired. Check GEMINI_API_KEY in your local .env file (or in Settings > Secrets inside AI Studio), save, and restart npm run dev.',
      401,
      'INVALID_API_KEY',
    );
  }

  if (
    details.status === 403 ||
    details.rpcStatus === 'PERMISSION_DENIED' ||
    combined.includes('permission_denied') ||
    combined.includes('api_key_http_referrer_blocked')
  ) {
    return new AppApiError(
      `Access to the Gemini API was denied for this API key (model: ${activeModel}). Verify that the key has access to the Gemini API in Google AI Studio and has no restrictive app restrictions.`,
      403,
      'PERMISSION_DENIED',
    );
  }

  if (
    details.status === 429 ||
    details.rpcStatus === 'RESOURCE_EXHAUSTED' ||
    combined.includes('resource_exhausted') ||
    combined.includes('quota') ||
    combined.includes('rate limit')
  ) {
    return new AppApiError(
      `Gemini API quota or rate limit exceeded for model "${activeModel}". If you are on the free tier, wait 60 seconds and try again (or check your daily quota in Google AI Studio).`,
      429,
      'QUOTA_EXCEEDED',
    );
  }

  if (
    details.status === 404 ||
    details.rpcStatus === 'NOT_FOUND' ||
    combined.includes('model not found') ||
    combined.includes('is not found')
  ) {
    return new AppApiError(
      `The configured Gemini model "${activeModel}" was not found or is not available for your API key. Remove custom GEMINI_MODEL overrides or set GEMINI_MODEL=gemini-3.5-flash-lite in .env.`,
      404,
      'MODEL_NOT_FOUND',
    );
  }

  if (
    combined.includes('fetch failed') ||
    combined.includes('enotfound') ||
    combined.includes('econnreset') ||
    combined.includes('econnrefused') ||
    combined.includes('etimedout') ||
    combined.includes('timeout') ||
    combined.includes('aborted') ||
    combined.includes('network') ||
    combined.includes('certificate')
  ) {
    return new AppApiError(
      'Unable to reach the Gemini API due to a network or connection error. Check your internet connection, firewall, or VPN and try again.',
      503,
      'CONNECTION_ERROR',
    );
  }

  if (details.status === 400 && combined.includes('token')) {
    return new AppApiError(
      'The lesson content is too large to process in one step. Please try splitting it into smaller sections.',
      400,
      'CONTENT_TOO_LARGE',
    );
  }

  return new AppApiError(
    `The AI service could not complete this request (model: ${activeModel}). Check the terminal running npm run dev for details and try again.`,
    502,
    'AI_SERVICE_ERROR',
  );
}

function isRetryable(err: unknown): boolean {
  if (err instanceof AppApiError) {
    return err.status === 429 || err.status === 503 || err.status === 502;
  }
  const details = extractErrorDetails(err);
  const combined = `${details.rpcStatus} ${details.reasons.join(' ')} ${details.message}`.toLowerCase();

  // Never retry permanent client errors (invalid key, permission denied, model not found)
  if (
    details.status === 400 ||
    details.status === 401 ||
    details.status === 403 ||
    details.status === 404
  ) {
    return false;
  }

  // Do not retry daily quota exhaustion
  if (combined.includes('perday') || combined.includes('daily')) {
    return false;
  }

  if (details.status === 429 || details.status === 500 || details.status === 502 || details.status === 503 || details.status === 504) {
    return true;
  }

  return (
    combined.includes('econnreset') ||
    combined.includes('etimedout') ||
    combined.includes('temporarily unavailable')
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
  const model = getGeminiModel();
  const maxRetries = options.maxRetries ?? 2;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model,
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
