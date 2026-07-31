import React, { useState } from 'react';
import { Check, X, Loader2, Sparkles, Copy, RotateCcw, AlertTriangle, FileText, Settings } from 'lucide-react';
import { ResumeItem, LLMStatus, AISettings } from '../types';

interface TabRecommendGoProps {
  llmStatus: LLMStatus;
  aiSettings: AISettings;
  onGoToAISettings: () => void;
  resumes: ResumeItem[];
  selectedResumeId: string;
  onSelectResume: (id: string) => void;
  jobDescriptionText: string;
  jobSourceUrl?: string;
  promptTemplate: string;
  onGenerate: (resume: ResumeItem, jdText: string) => Promise<void>;
  isGenerating: boolean;
  generatedResult: string;
}

export const TabRecommendGo: React.FC<TabRecommendGoProps> = ({
  llmStatus,
  aiSettings,
  onGoToAISettings,
  resumes,
  selectedResumeId,
  onSelectResume,
  jobDescriptionText,
  onGenerate,
  isGenerating,
  generatedResult,
}) => {
  const [copied, setCopied] = useState(false);

  const selectedResume = resumes.find(r => r.id === selectedResumeId) || null;
  const isLLMReady = llmStatus.ok;
  const isResumeSelected = !!selectedResume && !!selectedResume.content.trim();
  const isJDDetected = !!jobDescriptionText && jobDescriptionText.trim().length > 10;

  const canGenerate = isLLMReady && isResumeSelected && isJDDetected;

  const handleCopy = () => {
    if (!generatedResult) return;
    navigator.clipboard.writeText(generatedResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerateClick = () => {
    if (selectedResume && canGenerate) {
      onGenerate(selectedResume, jobDescriptionText);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Verification Checklist Card */}
      <div className="card-panel">
        <div className="card-title">
          <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} />
          <span>狀態檢核清單</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          
          {/* Check 1: AI Provider & LLM Status */}
          <div className="checklist-item">
            <div className="checklist-info" style={{ flex: 1 }}>
              <span className={`status-badge ${llmStatus.ok ? 'ok' : llmStatus.status === 'downloading' ? 'loading' : 'fail'}`}>
                {llmStatus.ok ? <Check size={14} /> : llmStatus.status === 'downloading' ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 600 }}>
                    AI 引擎：{aiSettings.provider === 'google' ? 'Google Gemini API' : '瀏覽器內建 AI'}
                  </div>
                  <button
                    type="button"
                    onClick={onGoToAISettings}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent-primary)',
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '2px',
                      padding: 0
                    }}
                  >
                    <Settings size={12} />
                    <span>設定</span>
                  </button>
                </div>
                <div style={{ fontSize: '11px', color: llmStatus.ok ? 'var(--success)' : 'var(--text-muted)' }}>
                  {llmStatus.message}
                </div>
              </div>
            </div>
          </div>

          {/* Check 2: Resume Selection */}
          <div className="checklist-item">
            <div className="checklist-info" style={{ flex: 1 }}>
              <span className={`status-badge ${isResumeSelected ? 'ok' : 'fail'}`}>
                {isResumeSelected ? <Check size={14} /> : <X size={14} />}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>選擇履歷</div>
                {resumes.length > 0 ? (
                  <select 
                    className="form-select" 
                    value={selectedResumeId} 
                    onChange={(e) => onSelectResume(e.target.value)}
                    style={{ marginTop: '4px', padding: '6px 10px', fontSize: '12px' }}
                  >
                    <option value="">-- 請選擇履歷 --</option>
                    {resumes.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.content ? `${r.content.length} 字` : '未抓取'})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ fontSize: '11px', color: 'var(--danger)', marginTop: '2px' }}>
                    尚未建立履歷，請切換至「履歷維護」頁籤新增
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Check 3: Job Description Detection */}
          <div className="checklist-item">
            <div className="checklist-info">
              <span className={`status-badge ${isJDDetected ? 'ok' : 'fail'}`}>
                {isJDDetected ? <Check size={14} /> : <X size={14} />}
              </span>
              <div>
                <div style={{ fontWeight: 600 }}>偵測當前網頁工作內容</div>
                <div style={{ fontSize: '11px', color: isJDDetected ? 'var(--success)' : 'var(--text-muted)' }}>
                  {isJDDetected ? `已偵測到職缺說明 (${jobDescriptionText.length} 字)` : '未偵測到工作內容（請在 104/Cake/LinkedIn 職缺頁使用）'}
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Warning Banner if LLM not available */}
        {!llmStatus.ok && (
          <div style={{ 
            background: 'var(--warning-bg)', 
            border: '1px solid rgba(245, 158, 11, 0.3)', 
            borderRadius: 'var(--radius-sm)', 
            padding: '10px 12px', 
            fontSize: '12px', 
            color: '#fcd34d',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start'
          }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>AI 服務尚未就緒：</strong> {llmStatus.message}。
              <div style={{ fontSize: '11px', marginTop: '4px', opacity: 0.9 }}>
                💡 建議切換至 
                <button
                  type="button"
                  onClick={onGoToAISettings}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#60a5fa',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: '0 2px',
                    fontWeight: 600
                  }}
                >
                  AI 設定
                </button> 
                切換成 Google Gemini API 獲得更快速的回應體驗。
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Generate Action Button */}
      <button
        className="btn-primary"
        disabled={!canGenerate || isGenerating}
        onClick={handleGenerateClick}
      >
        {isGenerating ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            <span>AI 思考與撰寫中...</span>
          </>
        ) : (
          <>
            <Sparkles size={18} />
            <span>生成求職信 / 自我介紹</span>
          </>
        )}
      </button>

      {/* Generation Result Section */}
      {(generatedResult || isGenerating) && (
        <div className="card-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title">
              <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>生成結果</span>
            </div>
            
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={handleCopy}
                disabled={!generatedResult || isGenerating}
              >
                {copied ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Copy size={14} />}
                <span>{copied ? '已複製！' : '一鍵複製'}</span>
              </button>
              
              <button 
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={handleGenerateClick}
                disabled={!canGenerate || isGenerating}
              >
                <RotateCcw size={14} />
                <span>重新生成</span>
              </button>
            </div>
          </div>

          <div style={{
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '14px',
            minHeight: '140px',
            maxHeight: '260px',
            overflowY: 'auto',
            whiteSpace: 'pre-wrap',
            fontSize: '13px',
            lineHeight: 1.6,
            color: 'var(--text-primary)'
          }}>
            {generatedResult ? generatedResult : (
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={16} className="animate-spin" />
                正在為您比對職缺關鍵字與履歷經歷，生成最佳自我介紹文案...
              </span>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
