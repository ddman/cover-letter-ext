import { ResumeItem, AISettings, SavedCoverLetter, AnalysisResult } from '../types';

const KEYS = {
  RESUMES: 'cover_letter_resumes',
  SELECTED_RESUME_ID: 'cover_letter_selected_resume_id',
  THEME_MODE: 'cover_letter_theme_mode',
  AI_SETTINGS: 'cover_letter_ai_settings',
  SAVED_COVER_LETTERS: 'cover_letter_saved_history',
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'chrome-builtin',
  model: 'built-in',
  apiKey: '',
  isConfigured: false,
};

const hasChromeStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export function normalizeUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = '';
    const paramsToKeep = new URLSearchParams();
    const trackingKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'jobsource', 'ref', 'fbclid', 'gclid', 'spm'];
    parsed.searchParams.forEach((val, key) => {
      if (!trackingKeys.includes(key.toLowerCase())) {
        paramsToKeep.append(key, val);
      }
    });
    parsed.search = paramsToKeep.toString() ? `?${paramsToKeep.toString()}` : '';
    let pathname = parsed.pathname;
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    return `${parsed.protocol}//${parsed.host}${pathname}${parsed.search}`.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase().split('#')[0];
  }
}

export async function getStoredResumes(): Promise<ResumeItem[]> {
  if (hasChromeStorage) {
    return new Promise<ResumeItem[]>((resolve) => {
      chrome.storage.local.get([KEYS.RESUMES], (result: Record<string, any>) => {
        resolve(result[KEYS.RESUMES] || []);
      });
    });
  } else {
    try {
      const data = localStorage.getItem(KEYS.RESUMES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }
}

export async function saveStoredResumes(resumes: ResumeItem[]): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.RESUMES]: resumes }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.RESUMES, JSON.stringify(resumes));
  }
}

export async function getSelectedResumeId(): Promise<string> {
  if (hasChromeStorage) {
    return new Promise<string>((resolve) => {
      chrome.storage.local.get([KEYS.SELECTED_RESUME_ID], (result: Record<string, any>) => {
        resolve(result[KEYS.SELECTED_RESUME_ID] || '');
      });
    });
  } else {
    return localStorage.getItem(KEYS.SELECTED_RESUME_ID) || '';
  }
}

export async function saveSelectedResumeId(id: string): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.SELECTED_RESUME_ID]: id }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.SELECTED_RESUME_ID, id);
  }
}

export async function getStoredThemeMode(): Promise<'system' | 'light' | 'dark'> {
  if (hasChromeStorage) {
    return new Promise<'system' | 'light' | 'dark'>((resolve) => {
      chrome.storage.local.get([KEYS.THEME_MODE], (result: Record<string, any>) => {
        resolve(result[KEYS.THEME_MODE] || 'system');
      });
    });
  } else {
    return (localStorage.getItem(KEYS.THEME_MODE) as any) || 'system';
  }
}

export async function saveStoredThemeMode(mode: 'system' | 'light' | 'dark'): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.THEME_MODE]: mode }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.THEME_MODE, mode);
  }
}

export async function getAISettings(): Promise<AISettings> {
  if (hasChromeStorage) {
    return new Promise<AISettings>((resolve) => {
      chrome.storage.local.get([KEYS.AI_SETTINGS], (result: Record<string, any>) => {
        resolve(result[KEYS.AI_SETTINGS] || DEFAULT_AI_SETTINGS);
      });
    });
  } else {
    try {
      const data = localStorage.getItem(KEYS.AI_SETTINGS);
      return data ? JSON.parse(data) : DEFAULT_AI_SETTINGS;
    } catch {
      return DEFAULT_AI_SETTINGS;
    }
  }
}

export async function saveAISettings(settings: AISettings): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.AI_SETTINGS]: settings }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.AI_SETTINGS, JSON.stringify(settings));
  }
}

export async function getStoredCoverLetters(): Promise<SavedCoverLetter[]> {
  if (hasChromeStorage) {
    return new Promise<SavedCoverLetter[]>((resolve) => {
      chrome.storage.local.get([KEYS.SAVED_COVER_LETTERS], (result: Record<string, any>) => {
        resolve(result[KEYS.SAVED_COVER_LETTERS] || []);
      });
    });
  } else {
    try {
      const data = localStorage.getItem(KEYS.SAVED_COVER_LETTERS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }
}

export async function saveStoredCoverLetters(letters: SavedCoverLetter[]): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.SAVED_COVER_LETTERS]: letters }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.SAVED_COVER_LETTERS, JSON.stringify(letters));
  }
}

export async function getCoverLetterByUrl(url: string): Promise<SavedCoverLetter | null> {
  if (!url) return null;
  const normalized = normalizeUrl(url);
  const letters = await getStoredCoverLetters();
  return letters.find(item => item.normalizedUrl === normalized || item.url === url) || null;
}

export async function saveCoverLetterForUrl(item: {
  url: string;
  jobTitle?: string;
  resumeId: string;
  resumeName?: string;
  result: AnalysisResult;
}): Promise<SavedCoverLetter> {
  const letters = await getStoredCoverLetters();
  const normalized = normalizeUrl(item.url);
  const now = new Date().toISOString();

  const existingIndex = letters.findIndex(l => l.normalizedUrl === normalized || l.url === item.url);
  let savedItem: SavedCoverLetter;

  if (existingIndex >= 0) {
    savedItem = {
      ...letters[existingIndex],
      ...item,
      normalizedUrl: normalized,
      updatedAt: now,
    };
    letters[existingIndex] = savedItem;
  } else {
    savedItem = {
      id: Date.now().toString(),
      ...item,
      normalizedUrl: normalized,
      createdAt: now,
    };
    letters.unshift(savedItem);
  }

  await saveStoredCoverLetters(letters);
  return savedItem;
}

export async function deleteStoredCoverLetter(id: string): Promise<void> {
  const letters = await getStoredCoverLetters();
  const updated = letters.filter(l => l.id !== id);
  await saveStoredCoverLetters(updated);
}

export async function clearAllStoredCoverLetters(): Promise<void> {
  await saveStoredCoverLetters([]);
}

