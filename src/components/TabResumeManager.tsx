import React, { useState } from 'react';
import { RefreshCw, Eye, Trash2, Plus, FileText, Loader2, AlertCircle, Brain, Check } from 'lucide-react';
import { ResumeItem, AISettings, ResumeStructuredData } from '../types';
import { analyzeResumeStructure } from '../utils/llm';

interface TabResumeManagerProps {
  resumes: ResumeItem[];
  aiSettings: AISettings;
  onAddResume: (name: string, url: string) => Promise<void>;
  onFetchResume: (id: string, url: string) => Promise<void>;
  onDeleteResume: (id: string) => Promise<void>;
  onPreviewResume: (resume: ResumeItem) => void;
  onUpdateResume: (id: string, updates: Partial<ResumeItem>) => Promise<void>;
}

export const TabResumeManager: React.FC<TabResumeManagerProps> = ({
  resumes,
  aiSettings,
  onAddResume,
  onFetchResume,
  onDeleteResume,
  onPreviewResume,
  onUpdateResume,
}) => {
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [fetchingId, setFetchingId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) {
      setErrorMessage('請填寫履歷名稱與公開網址');
      return;
    }
    setErrorMessage(null);
    setIsAdding(true);
    try {
      await onAddResume(newName.trim(), newUrl.trim());
      setNewName('');
      setNewUrl('');
    } catch (err: any) {
      setErrorMessage(String(err?.message || err));
    } finally {
      setIsAdding(false);
    }
  };

  const handleFetchClick = async (id: string, url: string) => {
    setFetchingId(id);
    setErrorMessage(null);
    try {
      await onFetchResume(id, url);
    } catch (err: any) {
      setErrorMessage(`抓取失敗: ${err?.message || err}`);
    } finally {
      setFetchingId(null);
    }
  };

  const handleAnalyze = async (resume: ResumeItem) => {
    if (!resume.content || resume.content.length < 20) {
      setErrorMessage('履歷內容不足，請先抓取線上履歷內容');
      return;
    }
    if (!aiSettings.isConfigured) {
      setErrorMessage('請先至「AI 設定」頁籤完成 AI 服務設定');
      return;
    }
    setAnalyzingId(resume.id);
    setErrorMessage(null);
    try {
      const structuredData = await analyzeResumeStructure(resume.content, aiSettings);
      await onUpdateResume(resume.id, { structuredData });
    } catch (err: any) {
      setErrorMessage(`AI 解析失敗: ${err?.message || err}`);
    } finally {
      setAnalyzingId(null);
    }
  };

  const renderStructuredPreview = (data: ResumeStructuredData) => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      padding: '8px 10px',
      background: 'rgba(99, 102, 241, 0.06)',
      borderRadius: 'var(--radius-sm)',
      fontSize: '11px',
      marginTop: '6px',
      border: '1px solid rgba(99, 102, 241, 0.15)'
    }}>
      <div>
        <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>核心技能：</span>
        <span style={{ color: 'var(--text-secondary)' }}>{data.hard_skills.core.join('、')}</span>
      </div>
      {data.hard_skills.secondary.length > 0 && (
        <div>
          <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>輔助技能：</span>
          <span style={{ color: 'var(--text-secondary)' }}>{data.hard_skills.secondary.join('、')}</span>
        </div>
      )}
      {data.soft_skills.length > 0 && (
        <div>
          <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>軟實力：</span>
          <span style={{ color: 'var(--text-secondary)' }}>{data.soft_skills.join('、')}</span>
        </div>
      )}
      <div>
        <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>背景：</span>
        <span style={{ color: 'var(--text-secondary)' }}>{data.education_background}</span>
      </div>
      <div>
        <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>適合職稱：</span>
        <span style={{ color: 'var(--text-secondary)' }}>{data.suitable_roles.join('、')}</span>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      <div className="card-panel">
        <div className="card-title">
          <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
          <span>履歷清單維護</span>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
          支援貼上 104、CakeResume 或 LinkedIn 公開履歷網址，即可抓取豐富履歷內文。
          抓取後可使用 AI 進行結構化解析。
        </p>

        {errorMessage && (
          <div style={{
            background: 'var(--danger-bg)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 12px',
            fontSize: '12px',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <AlertCircle size={14} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Resume List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {resumes.map(r => (
            <div 
              key={r.id} 
              style={{
                padding: '10px 12px',
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
                    {r.structuredData ? (
                      <span style={{ fontSize: '10px', background: 'var(--success-bg)', color: 'var(--success)', padding: '1px 6px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <Check size={10} /> 已解析
                      </span>
                    ) : r.content ? (
                      <span style={{ fontSize: '10px', background: 'var(--warning-bg)', color: 'var(--warning)', padding: '1px 6px', borderRadius: '10px' }}>
                        {r.content.length} 字 · 待解析
                      </span>
                    ) : (
                      <span style={{ fontSize: '10px', background: 'var(--warning-bg)', color: 'var(--warning)', padding: '1px 6px', borderRadius: '10px' }}>
                        未抓取
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.url}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {/* AI Analyze Button */}
                  <button
                    className="btn-icon"
                    title="AI 結構化解析履歷"
                    disabled={!r.content || analyzingId === r.id}
                    onClick={() => handleAnalyze(r)}
                    style={{ color: r.structuredData ? 'var(--success)' : undefined }}
                  >
                    {analyzingId === r.id ? (
                      <Loader2 size={16} className="animate-spin" style={{ color: 'var(--accent-primary)' }} />
                    ) : (
                      <Brain size={16} />
                    )}
                  </button>

                  <button
                    className="btn-icon"
                    title="重新抓取線上履歷內容"
                    disabled={fetchingId === r.id}
                    onClick={() => handleFetchClick(r.id, r.url)}
                  >
                    {fetchingId === r.id ? (
                      <Loader2 size={16} className="animate-spin" style={{ color: 'var(--accent-primary)' }} />
                    ) : (
                      <RefreshCw size={16} />
                    )}
                  </button>

                  <button
                    className="btn-icon"
                    title="預覽履歷內文"
                    onClick={() => onPreviewResume(r)}
                    disabled={!r.content}
                  >
                    <Eye size={16} />
                  </button>

                  <button
                    className="btn-icon danger"
                    title="刪除履歷"
                    onClick={() => onDeleteResume(r.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Structured Data Preview */}
              {r.structuredData && renderStructuredPreview(r.structuredData)}
            </div>
          ))}

          {/* Add New Resume Row */}
          <form 
            onSubmit={handleAdd}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '12px',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px stroke var(--accent-primary)',
              borderRadius: 'var(--radius-sm)',
              marginTop: '4px'
            }}
          >
            <div style={{ fontWeight: 600, fontSize: '12px', color: '#818cf8', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Plus size={14} />
              <span>新增線上履歷</span>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="履歷名稱 (例：CakeResume 主履歷)"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                style={{ flex: '1' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="url"
                className="form-input"
                placeholder="履歷公開網址 (104 / CakeResume / LinkedIn)"
                value={newUrl}
                onChange={e => setNewUrl(e.target.value)}
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={isAdding || !newName || !newUrl}
                style={{ width: 'auto', padding: '8px 14px', whiteSpace: 'nowrap' }}
              >
                {isAdding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                <span>抓取並新增</span>
              </button>
            </div>
          </form>
        </div>

      </div>

    </div>
  );
};
