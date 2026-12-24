import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

let envLoaded = false;
let loadedEnvFiles: string[] = [];

const PLACEHOLDER_PATTERNS = [
  'my_gemini_api_key',
  'your_gemini_api_key',
  'your_api_key',
  'paste_your',
  'replace_with',
  'insert_your',
  'changeme',
  'example',
];

function stripBomAndQuotes(value: string): string {
  let cleaned = value.replace(/^\uFEFF/, '').trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

/**
 * Loads local .env and .env.local files from the project root regardless of
 * the terminal's current working directory, without overwriting variables
 * already injected by the host environment (such as Google AI Studio Secrets).
 */
export function loadLocalEnv(): string[] {
  if (envLoaded) {
    return loadedEnvFiles;
  }
  envLoaded = true;
  loadedEnvFiles = [];

  for (const fileName of ['.env', '.env.local']) {
    const filePath = path.join(PROJECT_ROOT, fileName);
    if (fs.existsSync(filePath)) {
      const result = dotenv.config({ path: filePath, override: false });
      if (!result.error) {
        loadedEnvFiles.push(fileName);
      }
    }
  }

  // Normalize GEMINI_API_KEY in case Windows Notepad added a BOM or extra spaces
  if (typeof process.env.GEMINI_API_KEY === 'string') {
    process.env.GEMINI_API_KEY = stripBomAndQuotes(process.env.GEMINI_API_KEY);
  }
  if (typeof process.env.GEMINI_MODEL === 'string') {
    process.env.GEMINI_MODEL = stripBomAndQuotes(process.env.GEMINI_MODEL);
  }

  return loadedEnvFiles;
}

export function getApiKeyState(): {
  status: 'ok' | 'missing' | 'placeholder';
  key: string | null;
} {
  loadLocalEnv();
  const raw = process.env.GEMINI_API_KEY;
  if (!raw || raw.trim().length === 0) {
    return { status: 'missing', key: null };
  }
  const key = stripBomAndQuotes(raw);
  if (!key) {
    return { status: 'missing', key: null };
  }
  const lower = key.toLowerCase();
  if (PLACEHOLDER_PATTERNS.some((p) => lower.includes(p))) {
    return { status: 'placeholder', key: null };
  }
  return { status: 'ok', key };
}

export function isApiKeyConfigured(): boolean {
  return getApiKeyState().status === 'ok';
}
