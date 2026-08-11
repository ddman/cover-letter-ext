import React, { useState, useEffect } from 'react';
import {
  Check, X, Loader2, Sparkles, Copy, AlertTriangle,
  FileText, Settings, BarChart3, ChevronDown, ChevronUp,
  Bookmark, History, CheckCheck
} from 'lucide-react';
import { ResumeItem, LLMStatus, AISettings, AnalysisResult, AnalysisStep, JobStructuredData, SavedCoverLetter } from '../types';
import { analyzeJobDescription, generateMatchAndCoverLetter } from '../utils/llm';
import { getCoverLetterByUrl, saveCoverLetterForUrl } from '../utils/storage';

interface TabRecommendGoProps {
  llmStatus: LLMStatus;
  aiSettings: AISettings;
  onGoToAISettings: () => void;
  resumes: ResumeItem[];
  selectedResumeId: string;
  onSelectResume: (id: string) => void;
  jobDescriptionText: string;
  jobSourceUrl?: string;
  onGoToHistory?: () => void;
  onCoverLetterSaved?: () => void;
}

export const TabRecommendGo: React.FC<TabRecommendGoProps> = ({
  llmStatus,
  aiSettings,
  onGoToAISettings,
  resumes,
  selectedResumeId,
  onSelectResume,
  jobDescriptionText,
  jobSourceUrl,
  onGoToHistory,
  onCoverLetterSaved,
}) => {
  const [analysisStep, setAnalysisStep] = useState<AnalysisStep>('idle');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [expandedDim, setExpandedDim] = useState<number | null>(null);
  const [streamingText, setStreamingText] = useState<string>('');
  const [existingSavedLetter, setExistingSavedLetter] = useState<SavedCoverLetter | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (jobSourceUrl) {
      checkSavedLetter();
    }
  }, [jobSourceUrl]);

  const checkSavedLetter = async () => {
    if (!jobSourceUrl) return;
    try {
      const saved = await getCoverLetterByUrl(jobSourceUrl);
      setExistingSavedLetter(saved);
    } catch (e) {
      console.warn('Check saved letter error:', e);
    }
  };

  const handleLoadSavedLetter = () => {
    if (!existingSavedLetter) return;
    setAnalysisResult(existingSavedLetter.result);
    setAnalysisStep('done');
  };

  const selectedResume = resumes.find(r => r.id === selectedResumeId) || null;
  const isLLMReady = llmStatus.ok;
  const isResumeReady = !!selectedResume && !!selectedResume.structuredData;
  const isJDDetected = !!jobDescriptionText && jobDescriptionText.trim().length > 10;

  const canGenerate = isLLMReady && isResumeReady && isJDDetected;

  const handleCopyCoverLetter = () => {
    if (!analysisResult?.cover_letter?.content) return;
    navigator.clipboard.writeText(analysisResult.cover_letter.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerate = async () => {
    if (!selectedResume?.structuredData || !canGenerate) return;

    setAnalysisResult(null);
    setErrorMessage('');
    setStreamingText('');

    try {
      // Step B: Analyze JD
      setAnalysisStep('analyzing-jd');
      let jobData: JobStructuredData;
      try {
        jobData = await analyzeJobDescription(jobDescriptionText, aiSettings);
      } catch (err: any) {
        throw new Error(`職缺分析失敗：${err?.message || err}`);
      }

      // Step C+D: Match & Generate Cover Letter
      setAnalysisStep('matching');
      let result: AnalysisResult;
      try {
        result = await generateMatchAndCoverLetter(
          selectedResume.structuredData,
          jobData,
          aiSettings,
          (chunk) => setStreamingText(chunk)
        );
      } catch (err: any) {
        throw new Error(`匹配評分與推薦信生成失敗：${err?.message || err}`);
      }

      setAnalysisResult(result);
      setAnalysisStep('done');
      setStreamingText('');

      // Auto save recommendation letter by URL
      if (jobSourceUrl) {
        try {
          const savedItem = await saveCoverLetterForUrl({
            url: jobSourceUrl,
            jobTitle: result.cover_letter.title || '職缺推薦信',
            resumeId: selectedResume.id,
            resumeName: selectedResume.name,
            result: result,
          });
          setExistingSavedLetter(savedItem);
          setJustSaved(true);
          setTimeout(() => setJustSaved(false), 4000);
          if (onCoverLetterSaved) {
            onCoverLetterSaved();
          }
        } catch (e) {
          console.error('Failed to auto save cover letter:', e);
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || String(err));
      setAnalysisStep('error');
      setStreamingText('');
    }
  };


  const isProcessing = analysisStep === 'analyzing-jd' || analysisStep === 'matching';

  const getScoreColor = (score: number): string => {
    if (score >= 5) return 'var(--success)';
    if (score >= 4) return '#22d3ee';
    if (score >= 3) return 'var(--warning)';
    return 'var(--danger)';
  };

  const getTotalScoreLabel = (total: number, max: number): string => {
    const pct = total / max;
    if (pct >= 0.9) return '完美匹配';
    if (pct >= 0.75) return '高度匹配';
    if (pct >= 0.6) return '部分匹配';
    return '落差較大';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Existing Saved Cover Letter Notice Banner */}
      {existingSavedLetter && analysisStep === 'idle' && (
        <div style={{
          background: 'rgba(99, 102, 241, 0.12)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 14px',
          fontSize: '12px',
          color: 'var(--text-primary)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: '#818cf8' }}>
              <Bookmark size={16} />
              <span>偵測到此網址已於先前生成過推薦信 ({existingSavedLetter.result.match_evaluation.total_score}/{existingSavedLetter.result.match_evaluation.max_score} 分)</span>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            避免重複生成：您可以直接一鍵載入先前儲存的推薦信，毋須重新消耗 AI 額度！
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '6px 12px', fontSize: '12px', flex: 1 }}
              onClick={handleLoadSavedLetter}
            >
              <Sparkles size={14} />
              <span>載入已儲存推薦信</span>
            </button>

            {onGoToHistory && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={onGoToHistory}
              >
                <History size={14} />
                <span>歷史紀錄</span>
              </button>
            )}
          </div>
        </div>
      )}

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

          {/* Check 2: Resume Selection (must be structured) */}
          <div className="checklist-item">
            <div className="checklist-info" style={{ flex: 1 }}>
              <span className={`status-badge ${isResumeReady ? 'ok' : 'fail'}`}>
                {isResumeReady ? <Check size={14} /> : <X size={14} />}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>選擇履歷（需已完成 AI 解析）</div>
                {resumes.length > 0 ? (
                  <>
                    <select 
                      className="form-select" 
                      value={selectedResumeId} 
                      onChange={(e) => onSelectResume(e.target.value)}
                      style={{ marginTop: '4px', padding: '6px 10px', fontSize: '12px' }}
                    >
                      <option value="">-- 請選擇履歷 --</option>
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.name} {r.structuredData ? '✅ 已解析' : '⚠️ 未解析'}
                        </option>
                      ))}
                    </select>
                    {selectedResume && !selectedResume.structuredData && (
                      <div style={{ fontSize: '11px', color: 'var(--warning)', marginTop: '4px' }}>
                        ⚠️ 此履歷尚未進行 AI 結構化分析。請至「履歷維護」執行解析。
                      </div>
                    )}
                  </>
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

        {/* Warning Banner */}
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
                <button type="button" onClick={onGoToAISettings} style={{ background: 'none', border: 'none', color: '#60a5fa', textDecoration: 'underline', cursor: 'pointer', padding: '0 2px', fontWeight: 600 }}>
                  AI 設定
                </button> 
                切換成 Google Gemini API 獲得更快速的回應體驗。
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Progress Indicator (during processing) */}
      {isProcessing && (
        <div className="card-panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="card-title">
              <Loader2 size={16} className="animate-spin" style={{ color: 'var(--accent-primary)' }} />
              <span>AI 分析進行中...</span>
            </div>
            
            {/* Progress Steps */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {/* Step B */}
              <div style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '12px',
                fontWeight: 600,
                textAlign: 'center',
                background: analysisStep === 'analyzing-jd' ? 'rgba(99, 102, 241, 0.2)' : (analysisStep === 'matching' ? 'var(--success-bg)' : 'var(--bg-item)'),
                color: analysisStep === 'analyzing-jd' ? 'var(--accent-primary)' : (analysisStep === 'matching' ? 'var(--success)' : 'var(--text-muted)'),
                border: `1px solid ${analysisStep === 'analyzing-jd' ? 'rgba(99, 102, 241, 0.4)' : 'var(--border-color)'}`,
                transition: 'all 0.3s ease'
              }}>
                {analysisStep === 'analyzing-jd' ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Loader2 size={12} className="animate-spin" /> 分析職缺...
                  </span>
                ) : analysisStep === 'matching' ? '✅ 職缺分析完成' : '① 分析職缺'}
              </div>

              {/* Step C+D */}
              <div style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '12px',
                fontWeight: 600,
                textAlign: 'center',
                background: analysisStep === 'matching' ? 'rgba(99, 102, 241, 0.2)' : 'var(--bg-item)',
                color: analysisStep === 'matching' ? 'var(--accent-primary)' : 'var(--text-muted)',
                border: `1px solid ${analysisStep === 'matching' ? 'rgba(99, 102, 241, 0.4)' : 'var(--border-color)'}`,
                transition: 'all 0.3s ease'
              }}>
                {analysisStep === 'matching' ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <Loader2 size={12} className="animate-spin" /> 評分與生成中...
                  </span>
                ) : '② 匹配評分 + 推薦信'}
              </div>
            </div>

            {/* Streaming preview */}
            {streamingText && (
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px',
                maxHeight: '120px',
                overflowY: 'auto',
                fontSize: '11px',
                color: 'var(--text-muted)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.5
              }}>
                {streamingText.substring(0, 500)}...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Generate Action Button */}
      <button
        className="btn-primary"
        disabled={!canGenerate || isProcessing}
        onClick={handleGenerate}
      >
        {isProcessing ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            <span>{analysisStep === 'analyzing-jd' ? '正在分析職缺內容...' : '正在匹配評分並生成推薦信...'}</span>
          </>
        ) : (
          <>
            <Sparkles size={18} />
            <span>一鍵生成匹配分析與推薦信</span>
          </>
        )}
      </button>

      {/* Error Message */}
      {analysisStep === 'error' && errorMessage && (
        <div style={{
          background: 'var(--danger-bg)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 12px',
          fontSize: '12px',
          color: 'var(--danger)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px'
        }}>
          <X size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>分析失敗：</strong>
            <div style={{ marginTop: '2px' }}>{errorMessage}</div>
          </div>
        </div>
      )}

      {/* Analysis Result */}
      {analysisResult && analysisStep === 'done' && (
        <>
          {/* Match Evaluation Card */}
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">
                <BarChart3 size={16} style={{ color: 'var(--accent-primary)' }} />
                <span>匹配評分報告</span>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 12px',
                borderRadius: '20px',
                background: 'var(--accent-gradient)',
                color: '#fff',
                fontSize: '13px',
                fontWeight: 700
              }}>
                <span>{analysisResult.match_evaluation.total_score}</span>
                <span style={{ fontSize: '11px', opacity: 0.8 }}>/ {analysisResult.match_evaluation.max_score}</span>
                <span style={{ fontSize: '10px', opacity: 0.7 }}>
                  {getTotalScoreLabel(analysisResult.match_evaluation.total_score, analysisResult.match_evaluation.max_score)}
                </span>
              </div>
            </div>

            {/* Overall Summary */}
            <div style={{
              background: 'var(--bg-item)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 12px',
              fontSize: '12px',
              lineHeight: 1.6,
              color: 'var(--text-secondary)'
            }}>
              {analysisResult.match_evaluation.overall_summary}
            </div>

            {/* Dimension Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {analysisResult.match_evaluation.dimensions.map((dim, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {/* Dimension Header (clickable) */}
                  <button
                    type="button"
                    onClick={() => setExpandedDim(expandedDim === idx ? null : idx)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: 'var(--bg-item)',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                      fontSize: '13px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: `${getScoreColor(dim.score)}20`,
                        color: getScoreColor(dim.score),
                        fontWeight: 700,
                        fontSize: '14px',
                        border: `2px solid ${getScoreColor(dim.score)}50`
                      }}>
                        {dim.score}
                      </span>
                      <span style={{ fontWeight: 600 }}>{dim.dimension_name}</span>
                    </div>
                    {expandedDim === idx ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {/* Dimension Detail (expanded) */}
                  {expandedDim === idx && (
                    <div style={{
                      padding: '10px 12px',
                      background: 'rgba(15, 23, 42, 0.4)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontSize: '12px',
                      lineHeight: 1.6,
                      borderTop: '1px solid var(--border-color)'
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px', fontSize: '11px' }}>📋 履歷現狀</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{dim.resume_summary}</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px', fontSize: '11px' }}>🎯 職缺要求</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{dim.job_requirement}</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px', fontSize: '11px' }}>🔍 評估分析</div>
                        <div style={{ color: 'var(--text-primary)' }}>{dim.gap_analysis}</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Cover Letter Card */}
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">
                <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
                <span>{analysisResult.cover_letter.title || '推薦信'}</span>
              </div>
              <button
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={handleCopyCoverLetter}
              >
                {copied ? <Check size={14} style={{ color: 'var(--success)' }} /> : <Copy size={14} />}
                <span>{copied ? '已複製！' : '一鍵複製'}</span>
              </button>
            </div>

            {/* Saved Notification Indicator */}
            {(justSaved || existingSavedLetter) && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--success-bg)',
                color: 'var(--success)',
                fontSize: '11px',
                fontWeight: 600
              }}>
                <CheckCheck size={14} />
                <span>{justSaved ? '已自動依當前網址儲存至歷史紀錄！' : '已於歷史紀錄中同步儲存此推薦信'}</span>
              </div>
            )}


            {/* Cover Letter Content */}
            <div style={{
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '16px',
              whiteSpace: 'pre-wrap',
              fontSize: '13px',
              lineHeight: 1.8,
              color: 'var(--text-primary)',
              maxHeight: '300px',
              overflowY: 'auto'
            }}>
              {analysisResult.cover_letter.content}
            </div>

            {/* Highlight Bullets */}
            {analysisResult.cover_letter.highlight_bullets.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>🌟 核心亮點</div>
                {analysisResult.cover_letter.highlight_bullets.map((bullet, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      padding: '6px 10px',
                      background: 'rgba(99, 102, 241, 0.08)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5
                    }}
                  >
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700, flexShrink: 0 }}>•</span>
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

    </div>
  );
};
