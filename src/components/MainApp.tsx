import React, { useState, useEffect } from 'react';
import { Sparkles, FileText, Settings2, X } from 'lucide-react';
import { MascotLogo } from './MascotLogo';
import { TabRecommendGo } from './TabRecommendGo';
import { TabResumeManager } from './TabResumeManager';
import { TabPromptEditor } from './TabPromptEditor';
import { ResumePreviewModal } from './ResumePreviewModal';
import { ActiveTab, ResumeItem, LLMStatus } from '../types';
import { testLLMAvailability, generateWithLLM } from '../utils/llm';
import { getJobDescription } from '../utils/scraper';
import {
  getStoredResumes,
  saveStoredResumes,
  getSelectedResumeId,
  saveSelectedResumeId,
  getPromptTemplate,
  savePromptTemplate,
} from '../utils/storage';

interface MainAppProps {
  onClose?: () => void;
  isOverlay?: boolean;
}

export const MainApp: React.FC<MainAppProps> = ({ onClose, isOverlay = false }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('recommend');
  const [llmStatus, setLlmStatus] = useState<LLMStatus>({
    ok: false,
    status: 'checking',
    message: '正在檢查本地語言模型...',
  });
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeIdState] = useState<string>('');
  const [jobDescriptionText, setJobDescriptionText] = useState<string>('');
  const [jobSourceUrl, setJobSourceUrl] = useState<string>('');
  const [promptTemplate, setPromptTemplateState] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedResult, setGeneratedResult] = useState<string>('');
  const [previewResume, setPreviewResume] = useState<ResumeItem | null>(null);

  // Initialize data on mount
  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    // 1. Test LLM Availability according to Rule 1
    const status = await testLLMAvailability();
    setLlmStatus(status);

    // 2. Load stored Resumes & Selected ID & Prompt
    const storedResumes = await getStoredResumes();
    setResumes(storedResumes);

    const storedSelectedId = await getSelectedResumeId();
    if (storedSelectedId && storedResumes.some(r => r.id === storedSelectedId)) {
      setSelectedResumeIdState(storedSelectedId);
    } else if (storedResumes.length > 0) {
      setSelectedResumeIdState(storedResumes[0].id);
      saveSelectedResumeId(storedResumes[0].id);
    }

    const template = await getPromptTemplate();
    setPromptTemplateState(template);

    // 3. Detect Job Description from current page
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

  const handleSelectResume = async (id: string) => {
    setSelectedResumeIdState(id);
    await saveSelectedResumeId(id);
  };

  const handleSavePrompt = async (newTemplate: string) => {
    setPromptTemplateState(newTemplate);
    await savePromptTemplate(newTemplate);
  };

  // Cross-origin fetch helper using chrome.runtime message or direct fetch fallback
  const fetchResumeFromBackground = async (url: string): Promise<string> => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ action: 'FETCH_RESUME', url }, (res: any) => {
          if (chrome.runtime.lastError) {
            // Fallback to direct fetch if extension background is not available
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

  const handleGenerate = async (resume: ResumeItem, jdText: string) => {
    setIsGenerating(true);
    setGeneratedResult('');
    try {
      await generateWithLLM(
        promptTemplate,
        jdText,
        resume.content,
        (chunk) => setGeneratedResult(chunk)
      );
    } catch (err: any) {
      setGeneratedResult(`❌ 生成失敗：${err?.message || err}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="tuijian-app-wrapper">
      
      {/* App Header */}
      <header className="app-header">
        <div className="brand-section">
          <MascotLogo size={32} animated={true} />
          <div className="brand-title">
            <span>推薦Go</span>
            <span className="brand-tag">AI 應徵神器</span>
          </div>
        </div>

        {isOverlay && onClose && (
          <button className="btn-icon" onClick={onClose} title="關閉">
            <X size={20} />
          </button>
        )}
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
          className={`tab-btn ${activeTab === 'resumes' ? 'active' : ''}`}
          onClick={() => setActiveTab('resumes')}
        >
          <FileText size={16} />
          <span>履歷維護</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'prompt' ? 'active' : ''}`}
          onClick={() => setActiveTab('prompt')}
        >
          <Settings2 size={16} />
          <span>提示文案</span>
        </button>
      </nav>

      {/* Tab Content */}
      <main className="tab-content-area">
        {activeTab === 'recommend' && (
          <TabRecommendGo
            llmStatus={llmStatus}
            resumes={resumes}
            selectedResumeId={selectedResumeId}
            onSelectResume={handleSelectResume}
            jobDescriptionText={jobDescriptionText}
            jobSourceUrl={jobSourceUrl}
            promptTemplate={promptTemplate}
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
            generatedResult={generatedResult}
          />
        )}

        {activeTab === 'resumes' && (
          <TabResumeManager
            resumes={resumes}
            onAddResume={handleAddResume}
            onFetchResume={handleFetchResume}
            onDeleteResume={handleDeleteResume}
            onPreviewResume={(r) => setPreviewResume(r)}
          />
        )}

        {activeTab === 'prompt' && (
          <TabPromptEditor
            promptTemplate={promptTemplate}
            onSavePrompt={handleSavePrompt}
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
