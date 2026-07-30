/**
 * Scrapes job description from target DOM or current window
 */
export function getJobDescription(): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  const hostname = window.location.hostname;

  // 104 人力銀行
  if (hostname.includes("104.com.tw")) {
    const jobDescriptionEl = document.querySelector(".job-description__content") ||
                             document.querySelector(".job-description") ||
                             document.querySelector("[data-qa-id='job-description']");
    if (jobDescriptionEl && (jobDescriptionEl as HTMLElement).innerText.trim()) {
      return (jobDescriptionEl as HTMLElement).innerText.trim();
    }
  }

  // LinkedIn
  if (hostname.includes("linkedin.com")) {
    const jobDescriptionEl = document.querySelector("#job-details") ||
                             document.querySelector(".jobs-description") ||
                             document.querySelector(".jobs-box__html-content");
    if (jobDescriptionEl && (jobDescriptionEl as HTMLElement).innerText.trim()) {
      return (jobDescriptionEl as HTMLElement).innerText.trim();
    }
  }

  // CakeResume
  if (hostname.includes("cakeresume.com")) {
    const jobDescriptionEl = document.querySelector('[class*="JobDescription_description"]') ||
                             document.querySelector('[class*="JobDescription_wrapper"]') ||
                             document.querySelector('.job-description');
    if (jobDescriptionEl && (jobDescriptionEl as HTMLElement).innerText.trim()) {
      return (jobDescriptionEl as HTMLElement).innerText.trim();
    }
  }

  // Fallback: 回歸通用內文清理演算法
  return getCleanMainText();
}

/**
 * Fallback main text clean extraction algorithm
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
 * Parses raw HTML content string (for background resume scraper)
 */
export function parseResumeFromHtml(html: string, url: string): string {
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
      return cleanText((resumeEl as HTMLElement).innerText);
    }
  }

  // 104 resume parser
  if (hostname.includes("104.com.tw")) {
    const resumeEl = doc.querySelector('.resume-container') ||
                     doc.querySelector('.main-content') ||
                     doc.querySelector('.profile-content');
    if (resumeEl && (resumeEl as HTMLElement).innerText.trim()) {
      return cleanText((resumeEl as HTMLElement).innerText);
    }
  }

  // LinkedIn resume parser
  if (hostname.includes("linkedin.com")) {
    const resumeEl = doc.querySelector('.pv-top-card') ||
                     doc.querySelector('.profile-detail') ||
                     doc.querySelector('.main-content');
    if (resumeEl && (resumeEl as HTMLElement).innerText.trim()) {
      return cleanText((resumeEl as HTMLElement).innerText);
    }
  }

  // Fallback parser
  return getCleanMainText(doc);
}

function cleanText(text: string): string {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}
