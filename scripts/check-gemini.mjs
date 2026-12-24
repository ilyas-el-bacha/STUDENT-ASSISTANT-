import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

for (const fileName of ['.env', '.env.local']) {
  const filePath = path.join(projectRoot, fileName);
  if (fs.existsSync(filePath)) {
    dotenv.config({ path: filePath, override: false });
  }
}

function cleanValue(raw) {
  let val = (raw ?? '').replace(/^\uFEFF/, '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

const apiKey = cleanValue(process.env.GEMINI_API_KEY);
if (!apiKey) {
  console.log('PROBE_RESULT:MISSING');
  process.exit(2);
}

const lowerKey = apiKey.toLowerCase();
const placeholders = [
  'my_gemini_api_key',
  'your_gemini_api_key',
  'your_api_key',
  'paste_your',
  'replace_with',
  'insert_your',
  'changeme',
  'example',
];
if (placeholders.some((p) => lowerKey.includes(p))) {
  console.log('PROBE_RESULT:PLACEHOLDER');
  process.exit(2);
}

const rawModel = cleanValue(process.env.GEMINI_MODEL);
const model = /^gemini-[a-z0-9.-]+$/i.test(rawModel) ? rawModel : 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

try {
  await ai.interactions.create({
    model,
    input: 'Reply with OK',
    store: false,
    generation_config: { thinking_level: 'minimal' },
  });
  console.log(`PROBE_RESULT:OK:${model}`);
  process.exit(0);
} catch (err) {
  const body = typeof err?.body === 'string' ? err.body : '';
  const message = `${err?.message ?? ''} ${body}`.toLowerCase();
  const status = err?.status ?? err?.statusCode ?? 0;

  if (
    status === 401 ||
    message.includes('api_key_invalid') ||
    message.includes('api key not valid') ||
    message.includes('invalid api key')
  ) {
    console.log(`PROBE_RESULT:INVALID_KEY:${model}`);
    process.exit(3);
  }
  if (status === 403 || message.includes('permission_denied')) {
    console.log(`PROBE_RESULT:PERMISSION_DENIED:${model}`);
    process.exit(4);
  }
  if (status === 429 || message.includes('resource_exhausted') || message.includes('quota')) {
    console.log(`PROBE_RESULT:QUOTA:${model}`);
    process.exit(5);
  }
  if (status === 404 || message.includes('not found')) {
    console.log(`PROBE_RESULT:MODEL_NOT_FOUND:${model}`);
    process.exit(6);
  }
  console.log(`PROBE_RESULT:NETWORK_OR_OTHER:${model}`);
  process.exit(7);
}
