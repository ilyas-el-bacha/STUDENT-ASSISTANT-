import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 20;
const MIN_EXTRACTED_LETTERS = 40;

export interface PdfExtractionResult {
  fileName: string;
  pageCount: number;
  text: string;
  characterCount: number;
  wordCount: number;
  detectedLanguageHint: string;
}

export class PdfValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfValidationError';
  }
}

export function detectLanguageHint(text: string): string {
  const sample = text.slice(0, 4000);
  const arabicMatches = sample.match(/[\u0600-\u06FF]/g);
  if (arabicMatches && arabicMatches.length > Math.max(12, sample.length * 0.08)) {
    return 'Arabic';
  }

  const lower = ` ${sample.toLowerCase()} `;
  const frenchMarkers = [' le ', ' la ', ' les ', ' des ', ' une ', ' est ', ' dans ', ' pour ', ' que ', ' avec ', ' sont ', ' cette ', ' nous '];
  const spanishMarkers = [' el ', ' los ', ' las ', ' una ', ' es ', ' para ', ' por ', ' con ', ' que ', ' del ', ' está ', ' sobre ', ' como '];
  const englishMarkers = [' the ', ' and ', ' of ', ' to ', ' in ', ' is ', ' that ', ' for ', ' with ', ' are ', ' this ', ' from ', ' as '];

  const countHits = (markers: string[]) =>
    markers.reduce((sum, token) => sum + (lower.split(token).length - 1), 0);

  const frScore = countHits(frenchMarkers) + (sample.match(/[éèêëàâùûçîïôœ]/gi)?.length ?? 0) * 0.5;
  const esScore = countHits(spanishMarkers) + (sample.match(/[áéíóúñ¿¡]/gi)?.length ?? 0) * 0.8;
  const enScore = countHits(englishMarkers);

  if (frScore > esScore && frScore > enScore && frScore > 2) return 'French';
  if (esScore > frScore && esScore > enScore && esScore > 2) return 'Spanish';
  if (enScore > 0) return 'English';
  return 'Auto-detect';
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export async function extractTextFromPdfFile(file: File): Promise<PdfExtractionResult> {
  const lowerName = file.name.toLowerCase();
  const isPdfMime =
    file.type === 'application/pdf' ||
    file.type === 'application/x-pdf' ||
    file.type === '';
  if (!lowerName.endsWith('.pdf') || !isPdfMime) {
    throw new PdfValidationError(
      'Unsupported file type. Please upload a valid text-based PDF document (.pdf).',
    );
  }

  if (file.size === 0) {
    throw new PdfValidationError(
      'This PDF file appears to be empty. Please choose another document.',
    );
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new PdfValidationError(
      `This file is ${sizeMb} MB, which exceeds the 10 MB maximum limit.`,
    );
  }

  let pdfDocument: pdfjsLib.PDFDocumentProxy;
  let loadingTask: pdfjsLib.PDFDocumentLoadingTask;
  try {
    const arrayBuffer = await file.arrayBuffer();
    loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true,
    });
    pdfDocument = await loadingTask.promise;
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : '';
    if (message.includes('password')) {
      throw new PdfValidationError(
        'This PDF is password-protected. Please upload an unlocked copy.',
      );
    }
    throw new PdfValidationError(
      'Could not read this PDF file. Please verify the file is not corrupted or try pasting the text manually.',
    );
  }

  try {
    const pageCount = pdfDocument.numPages;

    if (pageCount === 0) {
      throw new PdfValidationError('This PDF document contains no pages.');
    }

    if (pageCount > MAX_PDF_PAGES) {
      throw new PdfValidationError(
        `This PDF has ${pageCount} pages, which exceeds the 20-page maximum limit. Please upload a shorter document or paste the key sections.`,
      );
    }

    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter((s) => s.length > 0);
      const joined = strings.join(' ').replace(/\s+/g, ' ').trim();
      if (joined) {
        pageTexts.push(joined);
      }
    }

    const fullText = pageTexts.join('\n\n').trim();
    const letterCount = (fullText.match(/[\p{L}\p{N}]/gu) ?? []).length;

    if (fullText.length === 0) {
      throw new PdfValidationError(
        'No readable text was found in this PDF. It appears to be empty or a scanned image-only document. Please upload a text-based PDF or paste the lesson text manually.',
      );
    }

    if (
      letterCount < MIN_EXTRACTED_LETTERS ||
      (pageCount > 1 && letterCount / pageCount < 20)
    ) {
      throw new PdfValidationError(
        'This PDF appears to be a scanned or image-based document with almost no selectable text. Please upload a text-based PDF or paste your lesson text manually.',
      );
    }

    return {
      fileName: file.name,
      pageCount,
      text: fullText,
      characterCount: fullText.length,
      wordCount: countWords(fullText),
      detectedLanguageHint: detectLanguageHint(fullText),
    };
  } finally {
    await loadingTask.destroy();
  }
}
