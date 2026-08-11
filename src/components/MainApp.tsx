import React, { useState, useEffect } from 'react';
import { Sparkles, Bot, FileText, X, Moon, Sun, Monitor, History } from 'lucide-react';
import { MascotLogo } from './MascotLogo';
import { TabRecommendGo } from './TabRecommendGo';
import { TabAISettings } from './TabAISettings';
import { TabResumeManager } from './TabResumeManager';
import { TabHistory } from './TabHistory';
import { ResumePreviewModal } from './ResumePreviewModal';
import { ActiveTab, ResumeItem, LLMStatus, ThemeMode, AISettings, SavedCoverLetter } from '../types';
import { testAISettings } from '../utils/llm';
import { getJobDescription } from '../utils/scraper';
import {
  getStoredResumes,
  saveStoredResumes,
  getSelectedResumeId,
  saveSelectedResumeId,
  getStoredThemeMode,
  saveStoredThemeMode,
  getAISettings,
  saveAISettings,
  DEFAULT_AI_SETTINGS,
  getStoredCoverLetters,
  deleteStoredCoverLetter,
  clearAllStoredCoverLetters,
} from '../utils/storage';

interface MainAppProps {
  onClose?: () => void;
  isOverlay?: boolean;
}

export const MainApp: React.FC<MainAppProps> = ({ onClose, isOverlay = false }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('recommend');
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [aiSettings, setAiSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [llmStatus, setLlmStatus] = useState<LLMStatus>({
    ok: false,
    status: 'checking',
    message: '正在初始化 AI 設定...',
  });
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeIdState] = useState<string>('');
  const [jobDescriptionText, setJobDescriptionText] = useState<string>('');
  const [jobSourceUrl, setJobSourceUrl] = useState<string>('');
  const [savedLetters, setSavedLetters] = useState<SavedCoverLetter[]>([]);
  const [previewResume, setPreviewResume] = useState<ResumeItem | null>(null);

  // Initialize data on mount
  useEffect(() => {
    initApp();
  }, []);

  const reloadSavedLetters = async () => {
    const letters = await getStoredCoverLetters();
    setSavedLetters(letters);
  };

  const initApp = async () => {
    // 1. Load stored AI Settings
    const storedAISettings = await getAISettings();
    setAiSettings(storedAISettings);

    // Rule: "首頁只要有設定過，就不會再跑初始化的測試"
    if (storedAISettings.isConfigured) {
      setLlmStatus({
        ok: true,
        status: 'ready',
        message: `當前模式：${storedAISettings.provider === 'google' ? 'Google Gemini API' : '瀏覽器內建 AI'} (${storedAISettings.model})`,
      });
    } else {
      // Run initial check if not explicitly configured yet
      const status = await testAISettings(storedAISettings);
      setLlmStatus(status);
    }

    // 2. Load stored theme
    const mode = await getStoredThemeMode();
    setThemeMode(mode);

    // 3. Load stored Resumes & Selected ID
    const storedResumes = await getStoredResumes();
    setResumes(storedResumes);

    const storedSelectedId = await getSelectedResumeId();
    if (storedSelectedId && storedResumes.some(r => r.id === storedSelectedId)) {
      setSelectedResumeIdState(storedSelectedId);
    } else if (storedResumes.length > 0) {
      setSelectedResumeIdState(storedResumes[0].id);
      saveSelectedResumeId(storedResumes[0].id);
    }

    // 4. Load Saved Cover Letters History
    const letters = await getStoredCoverLetters();
    setSavedLetters(letters);

    // 5. Detect Job Description from current page
    try {
      const jd = getJobDescription();
      setJobDescriptionText(jd);
      if (typeof window !== 'undefined') {
        setJobSourceUrl(window.location.href);
      }
    } catch (e) {
      console.warn('Job description detection error:', e);
    }
  };

  const handleDeleteSavedLetter = async (id: string) => {
    await deleteStoredCoverLetter(id);
    await reloadSavedLetters();
  };

  const handleClearAllSavedLetters = async () => {
    await clearAllStoredCoverLetters();
    await reloadSavedLetters();
  };

  const handleToggleTheme = async () => {
    const nextMode: ThemeMode = 
      themeMode === 'system' ? 'light' : 
      themeMode === 'light' ? 'dark' : 'system';
    setThemeMode(nextMode);
    await saveStoredThemeMode(nextMode);
  };

  const handleSaveAISettings = async (newSettings: AISettings, status: LLMStatus) => {
    setAiSettings(newSettings);
    setLlmStatus(status);
    await saveAISettings(newSettings);
  };

  const handleSelectResume = async (id: string) => {
    setSelectedResumeIdState(id);
    await saveSelectedResumeId(id);
  };

  const fetchResumeFromBackground = async (url: string): Promise<string> => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ action: 'FETCH_RESUME', url }, (res: any) => {
          if (chrome.runtime.lastError) {
            fetch(url)
              .then(r => r.text())
              .then(text => resolve(text))
              .catch(err => reject(err));
          } else if (res && res.success) {
            resolve(res.data.content);
          } else {
            reject(new Error(res?.error || '抓取失敗'));
          }
        });
      });
    } else {
      const res = await fetch(url);
      return await res.text();
    }
  };

  const handleAddResume = async (name: string, url: string) => {
    const id = Date.now().toString();
    const newResume: ResumeItem = {
      id,
      name,
      url,
      content: '',
      fetching: true,
    };

    const updated = [...resumes, newResume];
    setResumes(updated);
    await saveStoredResumes(updated);

    try {
      const content = await fetchResumeFromBackground(url);
      const finalResumes = updated.map(r => 
        r.id === id 
          ? { ...r, content, lastFetchedAt: new Date().toISOString(), fetching: false }
          : r
      );
      setResumes(finalResumes);
      await saveStoredResumes(finalResumes);
      if (!selectedResumeId) {
        handleSelectResume(id);
      }
    } catch (err: any) {
      const failedResumes = updated.map(r => 
        r.id === id ? { ...r, fetching: false, error: err.message } : r
      );
      setResumes(failedResumes);
      await saveStoredResumes(failedResumes);
      throw err;
    }
  };

  const handleFetchResume = async (id: string, url: string) => {
    const content = await fetchResumeFromBackground(url);
    const updated = resumes.map(r =>
      r.id === id
        ? { ...r, content, lastFetchedAt: new Date().toISOString(), fetching: false }
        : r
    );
    setResumes(updated);
    await saveStoredResumes(updated);
  };

  const handleDeleteResume = async (id: string) => {
    const updated = resumes.filter(r => r.id !== id);
    setResumes(updated);
    await saveStoredResumes(updated);
    if (selectedResumeId === id) {
      const newSelected = updated.length > 0 ? updated[0].id : '';
      setSelectedResumeIdState(newSelected);
      await saveSelectedResumeId(newSelected);
    }
  };

  const handleUpdateResume = async (id: string, updates: Partial<ResumeItem>) => {
    const updated = resumes.map(r =>
      r.id === id ? { ...r, ...updates } : r
    );
    setResumes(updated);
    await saveStoredResumes(updated);
  };

  return (
    <div className="tuijian-app-wrapper" data-theme={themeMode}>
      
      {/* App Header */}
      <header className="app-header">
        <div className="brand-section">
          <MascotLogo size={32} animated={true} />
          <div className="brand-title">
            <span>推薦Go</span>
            <span className="brand-tag">AI 應徵神器</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* Theme Toggle Button: System -> Light -> Dark */}
          <button
            className="btn-icon"
            onClick={handleToggleTheme}
            title={
              themeMode === 'system' ? '當前：跟隨系統 (點擊切換為亮色模式)' :
              themeMode === 'light' ? '當前：亮色模式 (點擊切換為深色模式)' :
              '當前：深色模式 (點擊切換為跟隨系統)'
            }
          >
            {themeMode === 'system' && <Monitor size={18} />}
            {themeMode === 'light' && <Sun size={18} style={{ color: '#f59e0b' }} />}
            {themeMode === 'dark' && <Moon size={18} style={{ color: '#818cf8' }} />}
          </button>

          {isOverlay && onClose && (
            <button className="btn-icon" onClick={onClose} title="關閉">
              <X size={20} />
            </button>
          )}
        </div>
      </header>

      {/* Tabs Navigation */}
      <nav className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'recommend' ? 'active' : ''}`}
          onClick={() => setActiveTab('recommend')}
        >
          <Sparkles size={16} />
          <span>推薦Go</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} />
          <span>歷史紀錄</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'resumes' ? 'active' : ''}`}
          onClick={() => setActiveTab('resumes')}
        >
          <FileText size={16} />
          <span>履歷維護</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'ai-settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai-settings')}
        >
          <Bot size={16} />
          <span>AI 設定</span>
        </button>
      </nav>

      {/* Tab Content */}
      <main className="tab-content-area">
        {activeTab === 'recommend' && (
          <TabRecommendGo
            llmStatus={llmStatus}
            aiSettings={aiSettings}
            onGoToAISettings={() => setActiveTab('ai-settings')}
            resumes={resumes}
            selectedResumeId={selectedResumeId}
            onSelectResume={handleSelectResume}
            jobDescriptionText={jobDescriptionText}
            jobSourceUrl={jobSourceUrl}
            onGoToHistory={() => setActiveTab('history')}
            onCoverLetterSaved={reloadSavedLetters}
          />
        )}

        {activeTab === 'history' && (
          <TabHistory
            savedLetters={savedLetters}
            onDelete={handleDeleteSavedLetter}
            onClearAll={handleClearAllSavedLetters}
          />
        )}

        {activeTab === 'ai-settings' && (
          <TabAISettings
            aiSettings={aiSettings}
            onSaveAISettings={handleSaveAISettings}
          />
        )}

        {activeTab === 'resumes' && (
          <TabResumeManager
            resumes={resumes}
            aiSettings={aiSettings}
            onAddResume={handleAddResume}
            onFetchResume={handleFetchResume}
            onDeleteResume={handleDeleteResume}
            onPreviewResume={(r) => setPreviewResume(r)}
            onUpdateResume={handleUpdateResume}
          />
        )}
      </main>

      {/* Resume Preview Modal */}
      <ResumePreviewModal
        resume={previewResume}
        onClose={() => setPreviewResume(null)}
      />

    </div>
  );
};

