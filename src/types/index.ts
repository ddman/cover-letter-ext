export interface ResumeItem {
  id: string;
  name: string;
  url: string;
  content: string;
  lastFetchedAt?: string;
  fetching?: boolean;
  error?: string;
}

export interface PromptTemplate {
  template: string;
}

export interface LLMStatus {
  ok: boolean;
  status: 'ready' | 'downloading' | 'unavailable' | 'error' | 'checking';
  message: string;
}

export interface JobDescriptionData {
  text: string;
  title?: string;
  sourceUrl: string;
  hostname: string;
}

export type ActiveTab = 'recommend' | 'resumes' | 'prompt';

export type ThemeMode = 'system' | 'light' | 'dark';
