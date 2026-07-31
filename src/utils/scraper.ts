import { SITE_SELECTOR_CONFIGS } from './constants';

export interface JobDescriptionParts {
  title: string;
  description: string;
  requirement: string;
  other: string;
}

/**
 * Extracts text from a DOM element using a comma-separated selector string.
 * Tries each selector in order, returns the first match.
 */
function extractBySelectorList(selectorList: string): string {
  if (typeof document === 'undefined') return '';
  const selectors = selectorList.split(',').map(s => s.trim());
  for (const selector of selectors) {
    try {
      const el = document.querySelector(selector);
      if (el && (el as HTMLElement).innerText.trim()) {
        return (el as HTMLElement).innerText.trim();
      }
    } catch (e) {
      // Ignore invalid selectors
    }
  }
  return '';
}

/**
 * Scrapes structured job description parts from the current page DOM.
 * Uses configurable site selectors from SITE_SELECTOR_CONFIGS.
 */
export function getJobDescriptionParts(): JobDescriptionParts {
  const result: JobDescriptionParts = { title: '', description: '', requirement: '', other: '' };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return result;
  }

  const hostname = window.location.hostname;

  // Find matching site config
  const siteConfig = SITE_SELECTOR_CONFIGS.find(cfg => hostname.includes(cfg.hostname));

  if (siteConfig) {
    if (siteConfig.selectors.title) {
      result.title = extractBySelectorList(siteConfig.selectors.title);
    }
    if (siteConfig.selectors.description) {
      result.description = extractBySelectorList(siteConfig.selectors.description);
    }
    if (siteConfig.selectors.requirement) {
      result.requirement = extractBySelectorList(siteConfig.selectors.requirement);
    }
    if (siteConfig.selectors.other) {
      result.other = extractBySelectorList(siteConfig.selectors.other);
    }
  }

  // Fallback: if no description was found via selectors, use generic extraction
  if (!result.description || result.description.trim().length < 10) {
    result.description = getCleanMainText();
  }

  // Fallback title from document.title
  if (!result.title) {
    result.title = document.title || '';
  }

  return result;
}

/**
 * Returns combined raw text of all job description parts.
 * Backward-compatible replacement for the old getJobDescription().
 */
export function getJobDescription(): string {
  const parts = getJobDescriptionParts();
  const sections: string[] = [];
  if (parts.title) sections.push(`職缺名稱：${parts.title}`);
  if (parts.description) sections.push(`工作說明：\n${parts.description}`);
  if (parts.requirement) sections.push(`條件要求：\n${parts.requirement}`);
  if (parts.other) sections.push(`其他條件：\n${parts.other}`);
  return sections.join('\n\n') || '';
}

/**
 * Fallback main text clean extraction algorithm for DOM context
 */
export function getCleanMainText(doc: Document = document): string {
  const clone = doc.cloneNode(true) as Document;

  // Remove script, style, iframe, nav, footer, header, svg elements
  const tagsToRemove = ['script', 'style', 'noscript', 'iframe', 'svg', 'nav', 'header', 'footer'];
  tagsToRemove.forEach(tag => {
    clone.querySelectorAll(tag).forEach(el => el.remove());
  });

  // Target main containers if present
  const mainEl = clone.querySelector('main, article, #content, .content, #main, .main');
  if (mainEl && (mainEl as HTMLElement).innerText.trim().length > 100) {
    return cleanText((mainEl as HTMLElement).innerText);
  }

  // Fallback to body text
  return cleanText(clone.body ? clone.body.innerText : '');
}

/**
 * Parses raw HTML content string safely across both DOM and ServiceWorker environments
 */
export function parseResumeFromHtml(html: string, url: string): string {
  let resultText = '';

  // 1. Try DOMParser if available (DOM window context)
  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const hostname = new URL(url).hostname;

      // CakeResume resume parser
      if (hostname.includes("cakeresume.com")) {
        const resumeEl = doc.querySelector('[class*="Resume_content"]') ||
                         doc.querySelector('.resume-content') ||
                         doc.querySelector('.page-content') ||
                         doc.querySelector('[class*="Profile_container"]');
        if (resumeEl && (resumeEl as HTMLElement).innerText.trim()) {
          resultText = cleanText((resumeEl as HTMLElement).innerText);
        }
      }

      // 104 resume parser
      if (!resultText && hostname.includes("104.com.tw")) {
        const resumeEl = doc.querySelector('.resume-container') ||
                         doc.querySelector('.main-content') ||
                         doc.querySelector('.profile-content');
        if (resumeEl && (resumeEl as HTMLElement).innerText.trim()) {
          resultText = cleanText((resumeEl as HTMLElement).innerText);
        }
      }

      // LinkedIn resume parser
      if (!resultText && hostname.includes("linkedin.com")) {
        const resumeEl = doc.querySelector('.pv-top-card') ||
                         doc.querySelector('.profile-detail') ||
                         doc.querySelector('.main-content');
        if (resumeEl && (resumeEl as HTMLElement).innerText.trim()) {
          resultText = cleanText((resumeEl as HTMLElement).innerText);
        }
      }

      if (!resultText) {
        resultText = getCleanMainText(doc);
      }
    } catch (e) {
      console.warn('[推薦Go] DOMParser parse error, falling back to string parsing:', e);
    }
  }

  // 2. Fallback to pure string HTML tag stripper if DOMParser failed or produced sparse text
  if (!resultText || resultText.length < 20) {
    resultText = parseHtmlStringWithoutDOM(html);
  }

  // 3. Fallback to JSON State Extractor (__NEXT_DATA__, JSON-LD, __INITIAL_STATE__)
  if (!resultText || resultText.length < 20) {
    const jsonExtractedText = extractTextFromJsonState(html);
    if (jsonExtractedText && jsonExtractedText.length > resultText.length) {
      resultText = jsonExtractedText;
    }
  }

  return resultText;
}

/**
 * Pure string-based HTML to text parser (Works in Service Worker)
 */
export function parseHtmlStringWithoutDOM(html: string): string {
  if (!html) return '';

  // 1. Remove non-content elements
  let cleanHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, ' ');

  // 2. Convert block boundaries & breaks to newlines
  cleanHtml = cleanHtml
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6|tr|section|article|header|footer)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n');

  // 3. Remove all remaining HTML tags
  let text = cleanHtml.replace(/<[^>]+>/g, ' ');

  // 4. Decode HTML entities
  text = decodeHtmlEntities(text);

  // 5. Clean whitespace & newlines
  return cleanText(text);
}

/**
 * Extracts readable text embedded inside JSON scripts (__NEXT_DATA__, JSON-LD, __INITIAL_STATE__)
 */
export function extractTextFromJsonState(html: string): string {
  const jsonBlocks: string[] = [];

  // Next.js __NEXT_DATA__
  const nextDataMatches = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/gi);
  if (nextDataMatches) {
    nextDataMatches.forEach(m => {
      const content = m.replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '');
      jsonBlocks.push(content);
    });
  }

  // JSON-LD scripts
  const ldJsonMatches = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
  if (ldJsonMatches) {
    ldJsonMatches.forEach(m => {
      const content = m.replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '');
      jsonBlocks.push(content);
    });
  }

  // window.__INITIAL_STATE__ or window.PAGE_DATA
  const varMatches = html.match(/window\.(?:__INITIAL_STATE__|PAGE_DATA|__NUXT__|__PRELOADED_STATE__)\s*=\s*(\{[\s\S]*?\});/gi);
  if (varMatches) {
    varMatches.forEach(m => {
      const jsonStr = m.replace(/^window\.[a-zA-Z0-9_]+\s*=\s*/, '').replace(/;$/, '');
      jsonBlocks.push(jsonStr);
    });
  }

  const textPieces: string[] = [];

  jsonBlocks.forEach(jsonStr => {
    try {
      const parsed = JSON.parse(jsonStr);
      collectStringsFromObject(parsed, textPieces);
    } catch (e) {
      // Ignore JSON parse errors
    }
  });

  return cleanText(textPieces.join('\n'));
}

function collectStringsFromObject(obj: any, results: string[], depth = 0) {
  if (!obj || depth > 12) return;

  if (typeof obj === 'string') {
    const trimmed = obj.trim();
    if (
      trimmed.length > 2 &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('data:') &&
      !trimmed.startsWith('/') &&
      !trimmed.includes('<svg') &&
      !trimmed.includes('{')
    ) {
      results.push(trimmed);
    }
    return;
  }

  if (Array.isArray(obj)) {
    obj.forEach(item => collectStringsFromObject(item, results, depth + 1));
    return;
  }

  if (typeof obj === 'object') {
    const priorityKeys = [
      'name', 'title', 'summary', 'description', 'about', 'experience', 'experiences',
      'education', 'skills', 'biography', 'content', 'headline', 'companyName', 'jobTitle'
    ];
    for (const key of priorityKeys) {
      if (key in obj) {
        collectStringsFromObject(obj[key], results, depth + 1);
      }
    }
    for (const key in obj) {
      if (!priorityKeys.includes(key)) {
        collectStringsFromObject(obj[key], results, depth + 1);
      }
    }
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&#([0-9]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 10)));
}

function cleanText(text: string): string {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}
