import { ResumeItem, AISettings } from '../types';
import { DEFAULT_PROMPT_TEMPLATE } from './constants';

const KEYS = {
  RESUMES: 'cover_letter_resumes',
  SELECTED_RESUME_ID: 'cover_letter_selected_resume_id',
  PROMPT_TEMPLATE: 'cover_letter_prompt_template',
  THEME_MODE: 'cover_letter_theme_mode',
  AI_SETTINGS: 'cover_letter_ai_settings',
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'chrome-builtin',
  model: 'built-in',
  apiKey: '',
  isConfigured: false,
};

const hasChromeStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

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

export async function getPromptTemplate(): Promise<string> {
  if (hasChromeStorage) {
    return new Promise<string>((resolve) => {
      chrome.storage.local.get([KEYS.PROMPT_TEMPLATE], (result: Record<string, any>) => {
        resolve(result[KEYS.PROMPT_TEMPLATE] || DEFAULT_PROMPT_TEMPLATE);
      });
    });
  } else {
    return localStorage.getItem(KEYS.PROMPT_TEMPLATE) || DEFAULT_PROMPT_TEMPLATE;
  }
}

export async function savePromptTemplate(template: string): Promise<void> {
  if (hasChromeStorage) {
    return new Promise<void>((resolve) => {
      chrome.storage.local.set({ [KEYS.PROMPT_TEMPLATE]: template }, () => resolve());
    });
  } else {
    localStorage.setItem(KEYS.PROMPT_TEMPLATE, template);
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

