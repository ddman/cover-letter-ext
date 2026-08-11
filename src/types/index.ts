export type AIProvider = 'google' | 'chrome-builtin';

export interface GoogleModelOption {
  value: string;
  label: string;
  description?: string;
  isDefault?: boolean;
}

export interface AISettings {
  provider: AIProvider;
  model: string;
  apiKey: string;
  isConfigured: boolean;
}

export interface ResumeStructuredData {
  hard_skills: {
    core: string[];
    secondary: string[];
  };
  soft_skills: string[];
  education_background: string;
  suitable_roles: string[];
}

export interface ResumeItem {
  id: string;
  name: string;
  url: string;
  content: string;
  structuredData?: ResumeStructuredData;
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

export interface JobStructuredData {
  job_title: string;
  hard_skills_required: {
    must_have: string[];
    nice_to_have: string[];
  };
  soft_skills_required: string[];
  education_and_exp_required: string;
}

export interface MatchDimension {
  dimension_name: string;
  score: number;
  resume_summary: string;
  job_requirement: string;
  gap_analysis: string;
}

export interface MatchEvaluation {
  total_score: number;
  max_score: number;
  overall_summary: string;
  dimensions: MatchDimension[];
}

export interface CoverLetterResult {
  title: string;
  content: string;
  highlight_bullets: string[];
}

export interface AnalysisResult {
  match_evaluation: MatchEvaluation;
  cover_letter: CoverLetterResult;
}

export type AnalysisStep = 'idle' | 'analyzing-jd' | 'matching' | 'done' | 'error';

export interface SiteSelectorConfig {
  hostname: string;
  siteName: string;
  selectors: {
    title?: string;
    description?: string;
    requirement?: string;
    other?: string;
  };
}

export interface SavedCoverLetter {
  id: string;
  url: string;
  normalizedUrl: string;
  jobTitle?: string;
  resumeId: string;
  resumeName?: string;
  result: AnalysisResult;
  createdAt: string;
  updatedAt?: string;
}

export type ActiveTab = 'recommend' | 'history' | 'ai-settings' | 'resumes';

export type ThemeMode = 'system' | 'light' | 'dark';

