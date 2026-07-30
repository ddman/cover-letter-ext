import React, { useState } from 'react';
import { RefreshCw, Eye, Trash2, Plus, FileText, Loader2, AlertCircle } from 'lucide-react';
import { ResumeItem } from '../types';

interface TabResumeManagerProps {
  resumes: ResumeItem[];
  onAddResume: (name: string, url: string) => Promise<void>;
  onFetchResume: (id: string, url: string) => Promise<void>;
  onDeleteResume: (id: string) => Promise<void>;
  onPreviewResume: (resume: ResumeItem) => void;
}

export const TabResumeManager: React.FC<TabResumeManagerProps> = ({
  resumes,
  onAddResume,
  onFetchResume,
  onDeleteResume,
  onPreviewResume,
}) => {
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [fetchingId, setFetchingId] = useState<string | null>(null);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      <div className="card-panel">
        <div className="card-title">
          <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
          <span>履歷清單維護</span>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
          支援貼上 104、CakeResume 或 LinkedIn 公開履歷網址，即可抓取豐富履歷內文。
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

        {/* Resume Table / List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {resumes.map(r => (
            <div 
              key={r.id} 
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                gap: '8px'
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
                  {r.content ? (
                    <span style={{ fontSize: '10px', background: 'var(--success-bg)', color: 'var(--success)', padding: '1px 6px', borderRadius: '10px' }}>
                      {r.content.length} 字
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

              {/* Actions: 抓取 | 預覽 | 刪除 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  className="btn-icon"
                  title="抓取線上履歷內容"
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
