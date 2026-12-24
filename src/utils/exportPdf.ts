import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { LessonAnalysis, PersonalizedRevision } from '../types/study.ts';

type PdfLangKey = 'en' | 'fr' | 'es' | 'ar';

function resolvePdfLang(outputLanguage: string, isRtl: boolean): PdfLangKey {
  if (isRtl) return 'ar';
  const lower = outputLanguage.toLowerCase();
  if (lower.includes('french') || lower.includes('français') || lower.includes('francais')) {
    return 'fr';
  }
  if (lower.includes('spanish') || lower.includes('español') || lower.includes('espanol')) {
    return 'es';
  }
  return 'en';
}

const PDF_LABELS: Record<
  PdfLangKey,
  {
    summaryKicker: string;
    keyPointsKicker: string;
    revisionKicker: string;
    overview: string;
    concepts: string;
    definitions: string;
    dates: string;
    formulas: string;
    memorize: string;
    keywords: string;
    understood: string;
    toRevise: string;
    misunderstood: string;
    whyMistake: string;
    examples: string;
    recommendations: string;
    scoreLabel: string;
    summaryType: Record<'short' | 'medium' | 'detailed', string>;
    notice: string;
  }
> = {
  en: {
    summaryKicker: 'AI Study Assistant · Lesson Summary',
    keyPointsKicker: 'AI Study Assistant · Key Points',
    revisionKicker: 'AI Study Assistant · Personalized Revision Sheet',
    overview: 'Overview',
    concepts: 'Important Concepts',
    definitions: 'Essential Definitions',
    dates: 'Important Dates',
    formulas: 'Formulas & Rules',
    memorize: 'Important Information to Memorize',
    keywords: 'Keywords',
    understood: 'Concepts You Understand Well',
    toRevise: 'Concepts to Revise',
    misunderstood: 'Explanations of Misunderstood Concepts',
    whyMistake: 'Why this mistake happens:',
    examples: 'Helpful Examples',
    recommendations: 'Personalized Revision Recommendations',
    scoreLabel: 'Score',
    summaryType: {
      short: 'Short summary',
      medium: 'Medium summary',
      detailed: 'Detailed summary',
    },
    notice:
      'Note: AI-generated educational content may contain mistakes. Verify important information against your original lesson.',
  },
  fr: {
    summaryKicker: 'AI Study Assistant · Résumé du cours',
    keyPointsKicker: 'AI Study Assistant · Points clés',
    revisionKicker: 'AI Study Assistant · Fiche de révision personnalisée',
    overview: 'Vue d’ensemble',
    concepts: 'Concepts importants',
    definitions: 'Définitions essentielles',
    dates: 'Dates importantes',
    formulas: 'Formules et règles',
    memorize: 'Informations importantes à mémoriser',
    keywords: 'Mots-clés',
    understood: 'Concepts bien maîtrisés',
    toRevise: 'Concepts à revoir',
    misunderstood: 'Explications des concepts mal compris',
    whyMistake: 'Pourquoi cette erreur arrive :',
    examples: 'Exemples utiles',
    recommendations: 'Recommandations de révision personnalisées',
    scoreLabel: 'Score',
    summaryType: {
      short: 'Résumé court',
      medium: 'Résumé moyen',
      detailed: 'Résumé détaillé',
    },
    notice:
      'Remarque : le contenu éducatif généré par l’IA peut contenir des erreurs. Vérifiez les informations importantes avec votre cours original.',
  },
  es: {
    summaryKicker: 'AI Study Assistant · Resumen de la lección',
    keyPointsKicker: 'AI Study Assistant · Puntos clave',
    revisionKicker: 'AI Study Assistant · Hoja de repaso personalizada',
    overview: 'Resumen general',
    concepts: 'Conceptos importantes',
    definitions: 'Definiciones esenciales',
    dates: 'Fechas importantes',
    formulas: 'Fórmulas y reglas',
    memorize: 'Información importante para memorizar',
    keywords: 'Palabras clave',
    understood: 'Conceptos que comprendes bien',
    toRevise: 'Conceptos para repasar',
    misunderstood: 'Explicación de conceptos mal entendidos',
    whyMistake: 'Por qué ocurre este error:',
    examples: 'Ejemplos útiles',
    recommendations: 'Recomendaciones de repaso personalizadas',
    scoreLabel: 'Puntuación',
    summaryType: {
      short: 'Resumen corto',
      medium: 'Resumen medio',
      detailed: 'Resumen detallado',
    },
    notice:
      'Nota: el contenido educativo generado por IA puede contener errores. Verifica la información importante con tu lección original.',
  },
  ar: {
    summaryKicker: 'AI Study Assistant · ملخص الدرس',
    keyPointsKicker: 'AI Study Assistant · النقاط الأساسية',
    revisionKicker: 'AI Study Assistant · ورقة المراجعة المخصصة',
    overview: 'نظرة عامة',
    concepts: 'المفاهيم المهمة',
    definitions: 'التعريفات الأساسية',
    dates: 'التواريخ المهمة',
    formulas: 'القوانين والصيغ',
    memorize: 'معلومات مهمة للحفظ',
    keywords: 'الكلمات المفتاحية',
    understood: 'المفاهيم التي تتقنها جيداً',
    toRevise: 'المفاهيم التي تحتاج إلى مراجعة',
    misunderstood: 'توضيح المفاهيم غير المفهومة',
    whyMistake: 'سبب الخطأ المحتمل:',
    examples: 'أمثلة توضيحية',
    recommendations: 'توصيات مراجعة مخصصة',
    scoreLabel: 'النتيجة',
    summaryType: {
      short: 'ملخص قصير',
      medium: 'ملخص متوسط',
      detailed: 'ملخص مفصل',
    },
    notice:
      'ملاحظة: قد يحتوي المحتوى التعليمي المُنشأ بالذكاء الاصطناعي على أخطاء. يرجى التحقق من المعلومات المهمة مقارنةً بالدرس الأصلي.',
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\-_]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'study-document'
  );
}

export function formatSummaryAsPlainText(analysis: LessonAnalysis): string {
  const labels = PDF_LABELS[resolvePdfLang(analysis.outputLanguage, analysis.isRtl)];
  const lines: string[] = [
    analysis.title,
    `${analysis.subject} · ${analysis.outputLanguage} · ${labels.summaryType[analysis.summaryLength]}`,
    '',
    labels.overview.toUpperCase(),
    analysis.summary.overview,
    '',
  ];

  for (const section of analysis.summary.sections) {
    lines.push(section.heading);
    if (section.content) lines.push(section.content);
    for (const bullet of section.bullets) {
      lines.push(`• ${bullet}`);
    }
    lines.push('');
  }

  lines.push(labels.notice);
  return lines.join('\n');
}

export function formatKeyPointsAsPlainText(analysis: LessonAnalysis): string {
  const labels = PDF_LABELS[resolvePdfLang(analysis.outputLanguage, analysis.isRtl)];
  const kp = analysis.keyPoints;
  const lines: string[] = [
    analysis.title,
    `${analysis.subject} · ${analysis.outputLanguage}`,
    '',
  ];

  if (kp.concepts.length > 0) {
    lines.push(labels.concepts);
    kp.concepts.forEach((c) => lines.push(`• ${c}`));
    lines.push('');
  }
  if (kp.definitions.length > 0) {
    lines.push(labels.definitions);
    kp.definitions.forEach((d) => lines.push(`• ${d.term}: ${d.definition}`));
    lines.push('');
  }
  if (kp.dates.length > 0) {
    lines.push(labels.dates);
    kp.dates.forEach((d) => lines.push(`• ${d.date} — ${d.event}`));
    lines.push('');
  }
  if (kp.formulas.length > 0) {
    lines.push(labels.formulas);
    kp.formulas.forEach((f) => lines.push(`• ${f.name}: ${f.expression} (${f.explanation})`));
    lines.push('');
  }
  if (kp.memorize.length > 0) {
    lines.push(labels.memorize);
    kp.memorize.forEach((m) => lines.push(`• ${m}`));
    lines.push('');
  }
  if (kp.keywords.length > 0) {
    lines.push(labels.keywords);
    lines.push(kp.keywords.join(' · '));
    lines.push('');
  }

  lines.push(labels.notice);
  return lines.join('\n');
}

export function formatRevisionAsPlainText(revision: PersonalizedRevision): string {
  const labels = PDF_LABELS[resolvePdfLang(revision.outputLanguage, revision.isRtl)];
  const lines: string[] = [
    revision.title,
    revision.outputLanguage,
    '',
    revision.encouragement,
    '',
  ];

  if (revision.understoodConcepts.length) {
    lines.push(labels.understood);
    revision.understoodConcepts.forEach((c) => lines.push(`• ${c}`));
    lines.push('');
  }
  if (revision.conceptsToRevise.length) {
    lines.push(labels.toRevise);
    revision.conceptsToRevise.forEach((c) => lines.push(`• ${c}`));
    lines.push('');
  }
  if (revision.misunderstoodExplanations.length) {
    lines.push(labels.misunderstood);
    revision.misunderstoodExplanations.forEach((m) => {
      lines.push(m.concept);
      lines.push(`${labels.whyMistake} ${m.whyMistakeHappens}`);
      lines.push(m.clearExplanation);
      lines.push('');
    });
  }
  if (revision.factsToMemorize.length) {
    lines.push(labels.memorize);
    revision.factsToMemorize.forEach((f) => lines.push(`• ${f}`));
    lines.push('');
  }
  if (revision.helpfulExamples.length) {
    lines.push(labels.examples);
    revision.helpfulExamples.forEach((e) => lines.push(`${e.concept}: ${e.example}`));
    lines.push('');
  }
  if (revision.recommendations.length) {
    lines.push(labels.recommendations);
    revision.recommendations.forEach((r) => lines.push(`• ${r}`));
    lines.push('');
  }

  lines.push(labels.notice);
  return lines.join('\n');
}

function buildPrintContainer(htmlBody: string, isRtl: boolean): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '794px';
  wrapper.style.background = '#ffffff';
  wrapper.style.color = '#0f172a';
  wrapper.style.padding = '36px 50px';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.fontFamily = isRtl
    ? '"IBM Plex Sans Arabic", "DM Sans", sans-serif'
    : '"DM Sans", "IBM Plex Sans Arabic", sans-serif';
  wrapper.style.lineHeight = '1.65';
  wrapper.style.fontSize = '13.5px';
  wrapper.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
  wrapper.innerHTML = htmlBody;
  document.body.appendChild(wrapper);
  return wrapper;
}

/**
 * Finds the nearest pure-white horizontal scanline above targetY so multi-page
 * PDF splits land cleanly between lines/blocks instead of slicing through text.
 */
function findCleanBreakY(
  ctx: CanvasRenderingContext2D,
  width: number,
  targetY: number,
  minY: number,
): number {
  const scanRange = Math.min(220, targetY - minY);
  if (scanRange <= 20) return targetY;

  const startY = Math.max(minY, targetY - scanRange);
  const imageData = ctx.getImageData(0, startY, width, targetY - startY);
  const data = imageData.data;

  // Walk upward from targetY to find the first row with near-white pixels across content
  for (let row = targetY - startY - 1; row >= 0; row--) {
    let isWhiteRow = true;
    const rowOffset = row * width * 4;
    for (let x = 24; x < width - 24; x += 6) {
      const idx = rowOffset + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (r < 248 || g < 248 || b < 248) {
        isWhiteRow = false;
        break;
      }
    }
    if (isWhiteRow) {
      return startY + row;
    }
  }

  return targetY;
}

async function renderHtmlToPdf(htmlBody: string, isRtl: boolean, fileName: string): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const container = buildPrintContainer(htmlBody, isRtl);

  try {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const dataUrl = await toPng(container, {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
    });

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load rendered document image.'));
      img.src = dataUrl;
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 595.28 pt
    const pageHeight = pdf.internal.pageSize.getHeight(); // 841.89 pt
    const verticalMarginPt = 28;
    const usableHeightPt = pageHeight - verticalMarginPt * 2;
    const maxSlicePx = Math.floor((usableHeightPt / pageWidth) * img.width);

    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = img.width;
    sourceCanvas.height = img.height;
    const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx) throw new Error('Canvas context unavailable');
    sCtx.drawImage(img, 0, 0);

    let cursorY = 0;
    let pageIndex = 0;

    while (cursorY < img.height) {
      if (pageIndex > 0) pdf.addPage();
      let endY = Math.min(img.height, cursorY + maxSlicePx);
      if (endY < img.height) {
        const cleanY = findCleanBreakY(sCtx, img.width, endY, cursorY + Math.floor(maxSlicePx * 0.55));
        if (cleanY > cursorY + 80) {
          endY = cleanY;
        }
      }

      const sliceH = Math.max(1, endY - cursorY);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = img.width;
      pageCanvas.height = sliceH;
      const pCtx = pageCanvas.getContext('2d');
      if (pCtx) {
        pCtx.fillStyle = '#ffffff';
        pCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        pCtx.drawImage(sourceCanvas, 0, cursorY, img.width, sliceH, 0, 0, img.width, sliceH);
        const sliceHeightPt = (sliceH * pageWidth) / img.width;
        pdf.addImage(
          pageCanvas.toDataURL('image/png'),
          'PNG',
          0,
          verticalMarginPt,
          pageWidth,
          Math.min(sliceHeightPt, usableHeightPt),
        );
      }

      cursorY = endY;
      pageIndex += 1;
    }

    pdf.save(`${sanitizeFileName(fileName)}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

function pdfHeaderHtml(kicker: string, title: string, meta: string, isRtl: boolean): string {
  const align = isRtl ? 'right' : 'left';
  return `
    <div style="border-bottom: 1px solid #cbd5e1; padding-bottom: 16px; margin-bottom: 22px; text-align: ${align};">
      <div style="font-size: 11px; color: #4f46e5; font-weight: 600; margin-bottom: 6px;">
        ${escapeHtml(kicker)}
      </div>
      <h1 style="font-family: ${isRtl ? '"IBM Plex Sans Arabic"' : '"Plus Jakarta Sans"'}, sans-serif; font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 8px 0; line-height: 1.3;">
        ${escapeHtml(title)}
      </h1>
      <div style="font-size: 12px; color: #64748b;">
        ${escapeHtml(meta)}
      </div>
    </div>
  `;
}

function pdfFooterNotice(notice: string, isRtl: boolean): string {
  const align = isRtl ? 'right' : 'left';
  return `
    <div style="margin-top: 26px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: ${align};">
      ${escapeHtml(notice)}
    </div>
  `;
}

export async function exportSummaryPdf(analysis: LessonAnalysis): Promise<void> {
  const isRtl = analysis.isRtl;
  const labels = PDF_LABELS[resolvePdfLang(analysis.outputLanguage, isRtl)];
  const align = isRtl ? 'right' : 'left';
  const padSide = isRtl ? 'padding-right: 18px;' : 'padding-left: 18px;';

  const sectionsHtml = analysis.summary.sections
    .map(
      (section) => `
      <div style="margin-bottom: 20px; text-align: ${align};">
        <h2 style="font-size: 15.5px; font-weight: 700; color: #1e293b; margin: 0 0 8px 0;">
          ${escapeHtml(section.heading)}
        </h2>
        ${
          section.content
            ? `<p style="margin: 0 0 8px 0; color: #334155;">${escapeHtml(section.content)}</p>`
            : ''
        }
        ${
          section.bullets.length > 0
            ? `<ul style="margin: 0; ${padSide} color: #334155;">${section.bullets
                .map((b) => `<li style="margin-bottom: 4px;">${escapeHtml(b)}</li>`)
                .join('')}</ul>`
            : ''
        }
      </div>
    `,
    )
    .join('');

  const html = `
    ${pdfHeaderHtml(
      labels.summaryKicker,
      analysis.title,
      `${analysis.subject} · ${analysis.outputLanguage} · ${labels.summaryType[analysis.summaryLength]}`,
      isRtl,
    )}
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 18px; margin-bottom: 24px; text-align: ${align};">
      <div style="font-size: 11.5px; font-weight: 600; color: #4f46e5; margin-bottom: 6px;">
        ${escapeHtml(labels.overview)}
      </div>
      <p style="margin: 0; color: #1e293b;">${escapeHtml(analysis.summary.overview)}</p>
    </div>
    ${sectionsHtml}
    ${pdfFooterNotice(labels.notice, isRtl)}
  `;

  await renderHtmlToPdf(html, isRtl, `${analysis.title}-summary`);
}

export async function exportKeyPointsPdf(analysis: LessonAnalysis): Promise<void> {
  const isRtl = analysis.isRtl;
  const labels = PDF_LABELS[resolvePdfLang(analysis.outputLanguage, isRtl)];
  const align = isRtl ? 'right' : 'left';
  const padSide = isRtl ? 'padding-right: 18px;' : 'padding-left: 18px;';
  const kp = analysis.keyPoints;

  const block = (title: string, inner: string) =>
    `<div style="margin-bottom: 20px; text-align: ${align};">
      <h2 style="font-size: 14.5px; font-weight: 700; color: #4f46e5; margin: 0 0 8px 0; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        ${escapeHtml(title)}
      </h2>
      ${inner}
    </div>`;

  const parts: string[] = [];

  if (kp.concepts.length > 0) {
    parts.push(
      block(
        labels.concepts,
        `<ul style="margin: 0; ${padSide} color: #1e293b;">${kp.concepts
          .map((c) => `<li style="margin-bottom: 4px;">${escapeHtml(c)}</li>`)
          .join('')}</ul>`,
      ),
    );
  }

  if (kp.definitions.length > 0) {
    parts.push(
      block(
        labels.definitions,
        kp.definitions
          .map(
            (d) =>
              `<div style="margin-bottom: 8px; padding: 8px 12px; background: #f8fafc; border-radius: 6px;">
                <strong style="color: #0f172a;">${escapeHtml(d.term)}:</strong>
                <span style="color: #334155;"> ${escapeHtml(d.definition)}</span>
              </div>`,
          )
          .join(''),
      ),
    );
  }

  if (kp.dates.length > 0) {
    parts.push(
      block(
        labels.dates,
        kp.dates
          .map(
            (d) =>
              `<div style="margin-bottom: 6px; color: #334155;">
                <strong style="color: #0f172a;">${escapeHtml(d.date)}</strong> — ${escapeHtml(d.event)}
              </div>`,
          )
          .join(''),
      ),
    );
  }

  if (kp.formulas.length > 0) {
    parts.push(
      block(
        labels.formulas,
        kp.formulas
          .map(
            (f) =>
              `<div style="margin-bottom: 10px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 6px;">
                <div style="font-weight: 600; color: #0f172a; margin-bottom: 2px;">${escapeHtml(f.name)}</div>
                <div style="font-family: 'IBM Plex Mono', monospace; font-size: 13px; color: #4f46e5; margin-bottom: 4px;" dir="ltr">${escapeHtml(f.expression)}</div>
                <div style="color: #475569; font-size: 12.5px;">${escapeHtml(f.explanation)}</div>
              </div>`,
          )
          .join(''),
      ),
    );
  }

  if (kp.memorize.length > 0) {
    parts.push(
      block(
        labels.memorize,
        `<ul style="margin: 0; ${padSide} color: #1e293b;">${kp.memorize
          .map((m) => `<li style="margin-bottom: 4px;">${escapeHtml(m)}</li>`)
          .join('')}</ul>`,
      ),
    );
  }

  if (kp.keywords.length > 0) {
    parts.push(
      block(
        labels.keywords,
        `<div style="color: #334155;">${kp.keywords.map(escapeHtml).join(' · ')}</div>`,
      ),
    );
  }

  const html = `
    ${pdfHeaderHtml(
      labels.keyPointsKicker,
      analysis.title,
      `${analysis.subject} · ${analysis.outputLanguage}`,
      isRtl,
    )}
    ${parts.join('')}
    ${pdfFooterNotice(labels.notice, isRtl)}
  `;

  await renderHtmlToPdf(html, isRtl, `${analysis.title}-key-points`);
}

export async function exportRevisionPdf(
  revision: PersonalizedRevision,
  scoreMeta?: { score: number; total: number; percentage: number },
): Promise<void> {
  const isRtl = revision.isRtl;
  const labels = PDF_LABELS[resolvePdfLang(revision.outputLanguage, isRtl)];
  const align = isRtl ? 'right' : 'left';
  const padSide = isRtl ? 'padding-right: 18px;' : 'padding-left: 18px;';

  const metaParts = [revision.outputLanguage];
  if (scoreMeta) {
    metaParts.push(`${labels.scoreLabel}: ${scoreMeta.score}/${scoreMeta.total} (${scoreMeta.percentage}%)`);
  }

  const section = (title: string, inner: string, accent = '#4f46e5') =>
    `<div style="margin-bottom: 20px; text-align: ${align};">
      <h2 style="font-size: 14.5px; font-weight: 700; color: ${accent}; margin: 0 0 8px 0; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
        ${escapeHtml(title)}
      </h2>
      ${inner}
    </div>`;

  const blocks: string[] = [];

  if (revision.understoodConcepts.length > 0) {
    blocks.push(
      section(
        labels.understood,
        `<ul style="margin: 0; ${padSide} color: #1e293b;">${revision.understoodConcepts
          .map((c) => `<li style="margin-bottom: 4px;">${escapeHtml(c)}</li>`)
          .join('')}</ul>`,
        '#059669',
      ),
    );
  }

  if (revision.conceptsToRevise.length > 0) {
    blocks.push(
      section(
        labels.toRevise,
        `<ul style="margin: 0; ${padSide} color: #1e293b;">${revision.conceptsToRevise
          .map((c) => `<li style="margin-bottom: 4px;">${escapeHtml(c)}</li>`)
          .join('')}</ul>`,
        '#7c3aed',
      ),
    );
  }

  if (revision.misunderstoodExplanations.length > 0) {
    blocks.push(
      section(
        labels.misunderstood,
        revision.misunderstoodExplanations
          .map(
            (item) => `
            <div style="margin-bottom: 12px; padding: 12px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
              <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">${escapeHtml(item.concept)}</div>
              <div style="font-size: 12.5px; color: #64748b; margin-bottom: 6px;">${escapeHtml(labels.whyMistake)} ${escapeHtml(item.whyMistakeHappens)}</div>
              <div style="color: #1e293b;">${escapeHtml(item.clearExplanation)}</div>
            </div>`,
          )
          .join(''),
      ),
    );
  }

  if (revision.factsToMemorize.length > 0) {
    blocks.push(
      section(
        labels.memorize,
        `<ul style="margin: 0; ${padSide} color: #1e293b;">${revision.factsToMemorize
          .map((f) => `<li style="margin-bottom: 4px;">${escapeHtml(f)}</li>`)
          .join('')}</ul>`,
      ),
    );
  }

  if (revision.helpfulExamples.length > 0) {
    blocks.push(
      section(
        labels.examples,
        revision.helpfulExamples
          .map(
            (ex) => `
            <div style="margin-bottom: 8px; padding: 8px 12px; border: 1px solid #e2e8f0; border-radius: 6px;">
              <strong style="color: #0f172a;">${escapeHtml(ex.concept)}:</strong>
              <span style="color: #334155;"> ${escapeHtml(ex.example)}</span>
            </div>`,
          )
          .join(''),
      ),
    );
  }

  if (revision.recommendations.length > 0) {
    blocks.push(
      section(
        labels.recommendations,
        `<ol style="margin: 0; ${padSide} color: #1e293b;">${revision.recommendations
          .map((r) => `<li style="margin-bottom: 6px;">${escapeHtml(r)}</li>`)
          .join('')}</ol>`,
      ),
    );
  }

  const html = `
    ${pdfHeaderHtml(labels.revisionKicker, revision.title, metaParts.join(' · '), isRtl)}
    <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 10px; padding: 14px 18px; margin-bottom: 22px; text-align: ${align}; color: #1e1b4b;">
      ${escapeHtml(revision.encouragement)}
    </div>
    ${blocks.join('')}
    ${pdfFooterNotice(labels.notice, isRtl)}
  `;

  await renderHtmlToPdf(html, isRtl, `${revision.title}-revision-sheet`);
}
